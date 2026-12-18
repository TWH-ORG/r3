import { GoogleGenAI } from '@google/genai';
import type { NextFunction, Request, Response } from 'express';
import {
  careModel,
  type AppointmentRow,
  type HandoverLogRow,
  type TaskRow,
} from '../models/careModel.ts';
import { normalizeCaregiver } from '../utils/validation.ts';

interface HandoverSummaryPayload {
  handover_bullets: string[];
  risk_alert: {
    level: 'low' | 'moderate' | 'high';
    headline: string;
    action_items: string[];
  };
  whatsapp_message: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function toDeidentifiedRole(caregiverLabel: string): string {
  const match = caregiverLabel.match(/\(([^)]+)\)/);
  if (match?.[1]) return match[1].trim();
  if (/nurse/i.test(caregiverLabel)) return 'Home Nurse';
  return 'Family Caregiver';
}

function sanitizePersonalText(text: string, profileName?: string): string {
  let clean = text;
  if (profileName) {
    const first = profileName.split(' ')[0];
    if (first && first.length >= 3) {
      clean = clean.replaceAll(profileName, 'the elder');
      clean = clean.replace(new RegExp(`\\b${first}\\b`, 'gi'), 'the elder');
    }
  }
  // Remove phone numbers and emails defensively before sending to external API
  clean = clean.replace(/(\+?\d[\d\s\-()]{7,}\d)/g, '[phone redacted]');
  clean = clean.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email redacted]');
  return clean;
}

function buildLocalFallbackSummary(
  tasks: TaskRow[],
  logs: HandoverLogRow[],
  appointments: AppointmentRow[],
  activeCaregiver: string,
): HandoverSummaryPayload {
  const completed = tasks.filter((t) => t.status === 'Done');
  const overdue = tasks.filter((t) => t.status === 'Overdue');
  const pending = tasks.filter((t) => t.status === 'Pending');
  const highPriorityOpen = [...overdue, ...pending].filter((t) => t.priority === 'High');

  const completedNames =
    completed.length > 0
      ? completed.map((t) => `${t.title} (${t.scheduled_time})`).join(', ')
      : 'No tasks logged as completed yet today';

  const latestNote = logs.find((l) => l.entry_type === 'note' || l.entry_type === 'alert');
  const nextAppt = appointments[0];

  const overdueText =
    overdue.length > 0
      ? `${overdue.length} overdue item(s) need immediate attention: ${overdue.map((t) => `${t.title} (${t.scheduled_time})`).join(', ')}.`
      : 'No overdue routine items right now.';

  const pendingText =
    pending.length > 0
      ? `Next scheduled: ${pending.slice(0, 2).map((t) => `${t.title} at ${t.scheduled_time}`).join('; ')}.`
      : 'All remaining scheduled items for today are complete.';

  const noteText = latestNote
    ? `Latest shift observation (${toDeidentifiedRole(latestNote.author)}): ${latestNote.message}`
    : 'No manual shift observations logged yet.';

  const apptText = nextAppt
    ? `Upcoming visit: ${nextAppt.specialty} on ${nextAppt.appointment_date} at ${nextAppt.appointment_time}.`
    : 'No upcoming doctor appointments scheduled.';

  const handoverBullets = [
    `Completed today (${completed.length}/${tasks.length}): ${completedNames}.`,
    overdueText,
    `${pendingText} ${apptText}`.trim(),
    noteText,
  ];

  let level: 'low' | 'moderate' | 'high' = 'low';
  let headline = 'Routine is on track — no urgent missed doses.';
  let actionItems: string[] = ['Continue scheduled evening checks and log dinner/vitals.'];

  if (overdue.some((t) => t.category === 'Medication' || t.priority === 'High')) {
    level = 'high';
    headline = `${overdue.length} priority care item(s) overdue — immediate caregiver follow-up advised.`;
    actionItems = overdue.map(
      (t) => `Verify and complete "${t.title}" (due ${t.scheduled_time})${t.dosage_note ? ` — ${t.dosage_note}` : ''}.`,
    );
  } else if (overdue.length > 0 || highPriorityOpen.length > 0) {
    level = 'moderate';
    headline = `${overdue.length} overdue and ${highPriorityOpen.length} high-priority upcoming item(s) remain today.`;
    actionItems = [
      ...overdue.map((t) => `Follow up on "${t.title}" (${t.scheduled_time}).`),
      ...highPriorityOpen.slice(0, 2).map((t) => `Prepare for "${t.title}" at ${t.scheduled_time}.`),
    ];
  }

  const whatsappLines = [
    `*CareBridge Shift Handover*`,
    `Handed over by: ${activeCaregiver}`,
    `Progress: ${completed.length} done · ${pending.length} pending · ${overdue.length} overdue`,
    '',
    ...handoverBullets.map((b) => `• ${b}`),
    '',
    `*Alert (${level.toUpperCase()}):* ${headline}`,
  ];

  return {
    handover_bullets: handoverBullets,
    risk_alert: {
      level,
      headline,
      action_items: actionItems,
    },
    whatsapp_message: whatsappLines.join('\n'),
  };
}

export async function generateHandoverSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const activeCaregiver = normalizeCaregiver(
      req.body?.caregiver ?? req.headers['x-caregiver'],
    );
    const profile = careModel.getCareProfile();
    const tasks = careModel.listTasks();
    const logs = careModel.listLogs(12);
    const appointments = careModel.listAppointments().slice(0, 3);

    const ai = getGeminiClient();
    const generatedAt = new Date().toISOString();

    if (!ai) {
      const summary = buildLocalFallbackSummary(tasks, logs, appointments, activeCaregiver);
      res.json({
        ...summary,
        source: 'local-fallback',
        model: 'local-rule-summary',
        privacy_note: 'No data left this device. Set GEMINI_API_KEY for live AI summarization.',
        generated_at: generatedAt,
      });
      return;
    }

    // Build strictly de-identified payload (no full name, no phone, no street address)
    const deidentifiedContext = {
      care_recipient: profile?.deidentified_summary ?? '76-year-old elder managing chronic conditions.',
      handover_from_role: toDeidentifiedRole(activeCaregiver),
      tasks: {
        completed: tasks
          .filter((t) => t.status === 'Done')
          .map((t) => ({
            title: sanitizePersonalText(t.title, profile?.display_name),
            category: t.category,
            time: t.scheduled_time,
            priority: t.priority,
            note: sanitizePersonalText(t.dosage_note, profile?.display_name),
          })),
        overdue: tasks
          .filter((t) => t.status === 'Overdue')
          .map((t) => ({
            title: sanitizePersonalText(t.title, profile?.display_name),
            category: t.category,
            time: t.scheduled_time,
            priority: t.priority,
            note: sanitizePersonalText(t.dosage_note, profile?.display_name),
          })),
        pending: tasks
          .filter((t) => t.status === 'Pending')
          .map((t) => ({
            title: sanitizePersonalText(t.title, profile?.display_name),
            category: t.category,
            time: t.scheduled_time,
            priority: t.priority,
            note: sanitizePersonalText(t.dosage_note, profile?.display_name),
          })),
      },
      recent_logs: logs.slice(0, 8).map((l) => ({
        role: toDeidentifiedRole(l.author),
        type: l.entry_type,
        note: sanitizePersonalText(l.message, profile?.display_name),
      })),
      upcoming_appointments: appointments.map((a) => ({
        purpose: sanitizePersonalText(a.specialty, profile?.display_name),
        date: a.appointment_date,
        time: a.appointment_time,
        prep: sanitizePersonalText(a.notes, profile?.display_name),
      })),
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are CareBridge, a concise, empathetic home elder-care handover assistant. ' +
        'Produce practical, calm, clinically careful shift handover briefs for family caregivers. ' +
        'Never invent vitals, doses, or events that are not in the input. ' +
        'Return EXACTLY 4 crisp handover_bullets covering completed care, overdue/urgent items, upcoming schedule/visits, and recent vitals or observations. ' +
        'Set risk_alert.level to "high" if any high-priority or medication task is overdue, "moderate" if non-medication tasks are overdue or high-priority tasks remain open, otherwise "low". ' +
        'Format whatsapp_message so a family member can paste it directly into a family WhatsApp group (short lines, plain clear formatting, no medical claims beyond input).',
      input:
        'Generate the shift handover brief and missed-task risk alert from this de-identified daily care snapshot:\n' +
        JSON.stringify(deidentifiedContext),
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            handover_bullets: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exactly 4 concise shift handover bullet points.',
            },
            risk_alert: {
              type: 'object',
              properties: {
                level: { type: 'string', enum: ['low', 'moderate', 'high'] },
                headline: { type: 'string' },
                action_items: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: ['level', 'headline', 'action_items'],
            },
            whatsapp_message: {
              type: 'string',
              description: 'Ready-to-paste WhatsApp handover message.',
            },
          },
          required: ['handover_bullets', 'risk_alert', 'whatsapp_message'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as HandoverSummaryPayload;

    res.json({
      handover_bullets: Array.isArray(parsed.handover_bullets)
        ? parsed.handover_bullets.slice(0, 4)
        : [],
      risk_alert: parsed.risk_alert,
      whatsapp_message: parsed.whatsapp_message,
      source: 'gemini',
      model: 'gemini-4-hydrogen',
      privacy_note:
        'Only de-identified task titles, roles, and shift notes were sent (names, phones, and addresses excluded; store=false).',
      generated_at: generatedAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate AI handover brief.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
      res.status(502).json({
        error:
          'Gemini API key could not be authenticated. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
      res.status(502).json({
        error: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      });
      return;
    }
    next(err);
  }
}
