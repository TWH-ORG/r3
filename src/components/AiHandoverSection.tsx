import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  RefreshCw,
} from 'lucide-react';
import type { HandoverSummaryResponse } from '../types/care';
import { formatTimestamp } from '../utils/format';

interface AiHandoverSectionProps {
  summary: HandoverSummaryResponse | null;
  generating: boolean;
  error: string | null;
  aiConfigured: boolean;
  onGenerate: () => Promise<void>;
  onCopySuccess: () => void;
  onCopyError: () => void;
}

export function AiHandoverSection({
  summary,
  generating,
  error,
  aiConfigured,
  onGenerate,
  onCopySuccess,
  onCopyError,
}: AiHandoverSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyWhatsApp = async () => {
    if (!summary?.whatsapp_message) return;
    try {
      await navigator.clipboard.writeText(summary.whatsapp_message);
      setCopied(true);
      onCopySuccess();
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onCopyError();
    }
  };

  const riskLevel = summary?.risk_alert.level;
  const riskStyles =
    riskLevel === 'high'
      ? 'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100'
      : riskLevel === 'moderate'
        ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100'
        : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100';

  return (
    <section
      aria-labelledby="ai-handover-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2
            id="ai-handover-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
          >
            AI Shift Handover Brief
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            4-bullet handoff summary &amp; missed-task risk alert for the next caregiver.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <RefreshCw
            className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {generating ? 'Preparing Brief…' : summary ? 'Refresh Brief' : 'Generate Brief'}
        </button>
      </div>

      <div className="px-5 py-4">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {!summary && !generating ? (
          <div className="py-5 text-center">
            <FileText className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
              Ready to summarize today&apos;s care routine and recent notes.
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {aiConfigured
                ? 'Personal identifiers (name, phone, address) are stripped before calling Gemini.'
                : 'Runs with a safe local handover summary when no Gemini API key is configured.'}
            </p>
          </div>
        ) : generating ? (
          <div className="space-y-2.5 py-2" aria-busy="true">
            <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-10/12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-9/12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="mt-4 h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (
          summary && (
            <div className="space-y-4">
              {/* 4-bullet handover summary */}
              <ul className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {summary.handover_bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 font-mono text-xs font-semibold text-teal-700 tabular-nums shrink-0 dark:text-teal-400">
                      0{idx + 1}.
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              {/* Missed-Task Risk Alert */}
              <div className={`rounded-lg border px-4 py-3 ${riskStyles}`}>
                <div className="flex items-start gap-2.5">
                  {riskLevel === 'low' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">
                      Missed-Task Risk Alert ·{' '}
                      {summary.risk_alert.level.charAt(0).toUpperCase() +
                        summary.risk_alert.level.slice(1)}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {summary.risk_alert.headline}
                    </p>
                    {summary.risk_alert.action_items.length > 0 && (
                      <ul className="mt-1.5 space-y-1 text-xs opacity-90">
                        {summary.risk_alert.action_items.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions + Privacy footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      Copied for WhatsApp
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy for WhatsApp
                    </>
                  )}
                </button>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {summary.source === 'gemini'
                    ? `Gemini summary · ${formatTimestamp(summary.generated_at)}`
                    : `Local summary · ${formatTimestamp(summary.generated_at)}`}
                </span>
              </div>

              <p className="flex items-start gap-1.5 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>{summary.privacy_note}</span>
              </p>
            </div>
          )
        )}
      </div>
    </section>
  );
}
