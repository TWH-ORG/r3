import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import type { CaregiverName, HandoverLog } from '../types/care';
import { formatTimestamp } from '../utils/format';

interface HandoverLogSectionProps {
  logs: HandoverLog[];
  activeCaregiver: CaregiverName;
  loading: boolean;
  onAddLog: (message: string, entryType: 'note' | 'alert') => Promise<void>;
}

export function HandoverLogSection({
  logs,
  activeCaregiver,
  loading,
  onAddLog,
}: HandoverLogSectionProps) {
  const [message, setMessage] = useState('');
  const [entryType, setEntryType] = useState<'note' | 'alert'>('note');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!message.trim()) {
      setFormError('Please write a brief observation before posting.');
      return;
    }
    setSubmitting(true);
    try {
      await onAddLog(message.trim(), entryType);
      setMessage('');
      setEntryType('note');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="handover-log-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2
          id="handover-log-heading"
          className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
        >
          Family Handover Log
        </h2>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Manual shift notes and automatic care audit trail.
        </p>
      </div>

      {/* Add Manual Note */}
      <form
        onSubmit={handleSubmit}
        className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/35"
      >
        <label
          htmlFor="handover-note-input"
          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          Add note as {activeCaregiver}
        </label>
        <textarea
          id="handover-note-input"
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder='e.g., "Dinner finished, BP was 125/82, slight knee soreness."'
          className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />

        {formError && (
          <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
            {formError}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setEntryType('note')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                entryType === 'note'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Shift Note
            </button>
            <button
              type="button"
              onClick={() => setEntryType('alert')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                entryType === 'alert'
                  ? 'bg-red-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Urgent Flag
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 cursor-pointer dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {submitting ? 'Posting…' : 'Post Note'}
          </button>
        </div>
      </form>

      {/* Log Stream */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          <div className="space-y-3 p-5">
            <div className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : logs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No handover entries recorded yet.
          </p>
        ) : (
          logs.map((entry) => (
            <article
              key={entry.id}
              className={`px-5 py-3.5 ${
                entry.entry_type === 'alert' ? 'bg-red-50/60 dark:bg-red-950/20' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {entry.author}
                  <span className="mx-1.5 font-normal text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={
                      entry.entry_type === 'alert'
                        ? 'font-semibold text-red-700 dark:text-red-300'
                        : entry.entry_type === 'auto'
                          ? 'font-normal text-slate-500 dark:text-slate-400'
                          : 'font-medium text-teal-800 dark:text-teal-300'
                    }
                  >
                    {entry.entry_type === 'alert'
                      ? 'Urgent reminder'
                      : entry.entry_type === 'auto'
                        ? 'Auto audit'
                        : 'Family note'}
                  </span>
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap">
                  {formatTimestamp(entry.created_at)}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {entry.message}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
