import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../config/env.ts';

export class ValidationError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

export function cleanText(value: unknown, fieldName: string, maxLen = 200, required = true): string {
  if (typeof value !== 'string') {
    if (!required && (value === undefined || value === null)) {
      return '';
    }
    throw new ValidationError(`${fieldName} must be a valid text string.`);
  }
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (required && trimmed.length === 0) {
    throw new ValidationError(`${fieldName} is required.`);
  }
  if (trimmed.length > maxLen) {
    throw new ValidationError(`${fieldName} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

export function parsePositiveIntId(raw: string): number {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ValidationError('Invalid record ID.');
  }
  return parsed;
}

export function validateEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fieldName: string,
  fallback?: T,
): T {
  if ((value === undefined || value === null || value === '') && fallback) {
    return fallback;
  }
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  throw new ValidationError(`${fieldName} must be one of: ${allowed.join(', ')}.`);
}

export function validateTimeHHMM(value: unknown): string {
  const str = cleanText(value, 'Scheduled time', 10, true);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(str)) {
    throw new ValidationError('Time must use HH:MM 24-hour format (e.g., 08:30).');
  }
  return str;
}

export function validateDateISO(value: unknown): string {
  const str = cleanText(value, 'Appointment date', 16, true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    throw new ValidationError('Date must use YYYY-MM-DD format.');
  }
  const dateObj = new Date(`${str}T00:00:00`);
  if (Number.isNaN(dateObj.getTime())) {
    throw new ValidationError('Appointment date is not a valid calendar date.');
  }
  return str;
}

export function normalizeCaregiver(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return 'Family Caregiver';
  }
  return value.trim().slice(0, 60);
}

export function validateTaskInput(body: Record<string, unknown>) {
  return {
    title: cleanText(body.title, 'Task title', 120, true),
    category: validateEnum(body.category, TASK_CATEGORIES, 'Category'),
    scheduled_time: validateTimeHHMM(body.scheduled_time),
    priority: validateEnum(body.priority, TASK_PRIORITIES, 'Priority', 'Normal'),
    status: validateEnum(body.status, TASK_STATUSES, 'Status', 'Pending'),
    dosage_note: cleanText(body.dosage_note ?? '', 'Note', 240, false),
    created_by: normalizeCaregiver(body.created_by ?? body.caregiver),
  };
}

export function validateLogInput(body: Record<string, unknown>) {
  return {
    message: cleanText(body.message, 'Handover note', 500, true),
    author: normalizeCaregiver(body.author ?? body.caregiver),
    entry_type: validateEnum(body.entry_type, ['note', 'auto', 'alert'] as const, 'Entry type', 'note'),
  };
}

export function validateAppointmentInput(body: Record<string, unknown>) {
  return {
    doctor_name: cleanText(body.doctor_name, 'Doctor or service name', 100, true),
    specialty: cleanText(body.specialty, 'Specialty / purpose', 100, true),
    clinic_name: cleanText(body.clinic_name, 'Clinic or hospital', 120, true),
    appointment_date: validateDateISO(body.appointment_date),
    appointment_time: validateTimeHHMM(body.appointment_time),
    notes: cleanText(body.notes ?? '', 'Preparation notes', 300, false),
    created_by: normalizeCaregiver(body.created_by ?? body.caregiver),
  };
}
