import { Phone } from 'lucide-react';
import type { EmergencyContact } from '../types/care';
import { toTelHref } from '../utils/format';

interface EmergencyContactsCardProps {
  contacts: EmergencyContact[];
  loading: boolean;
}

export function EmergencyContactsCard({
  contacts,
  loading,
}: EmergencyContactsCardProps) {
  return (
    <section
      aria-labelledby="emergency-contacts-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2
          id="emergency-contacts-heading"
          className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
        >
          Emergency Contacts
        </h2>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          One-tap phone numbers for urgent escalation.
        </p>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          <div className="space-y-2.5 p-5">
            <div className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (
          contacts.map((contact) => {
            const isAmbulance = /ambulance/i.test(contact.label);
            return (
              <div
                key={contact.id}
                className={`flex items-center justify-between gap-3 px-5 py-3.5 ${
                  isAmbulance ? 'bg-red-50/70 dark:bg-red-950/25' : ''
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-xs font-semibold ${
                      isAmbulance
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {contact.label}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 truncate dark:text-slate-50">
                    {contact.name}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {contact.detail}
                  </p>
                </div>

                <a
                  href={toTelHref(contact.phone)}
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                    isAmbulance
                      ? 'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-600 dark:bg-red-600 dark:hover:bg-red-500'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {contact.phone}
                </a>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
