import { useState } from 'react';
import { HardDrive, User } from 'lucide-react';
import type { CareProfile, CaregiverName } from '../types/care';

interface PatientStripProps {
  profile: CareProfile | null;
  activeCaregiver: CaregiverName;
}

const PORTRAIT_URL = '/src/assets/images/elder_care_profile_1797615847132.jpg';

export function PatientStrip({ profile, activeCaregiver }: PatientStripProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!profile) {
    return null;
  }

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section
      aria-label="Care recipient summary"
      className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center gap-4 min-w-0">
        {!imageFailed ? (
          <img
            src={PORTRAIT_URL}
            alt={`Portrait of ${profile.display_name}`}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-14 w-14 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-teal-50 text-teal-800 dark:border-slate-700 dark:bg-teal-950/60 dark:text-teal-300">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              {profile.display_name}
            </h2>
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {profile.relation_label} · {profile.age} yrs · Blood Group {profile.blood_group}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            {profile.conditions}
            <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">
              |
            </span>
            <span className="font-medium text-red-700 dark:text-red-400">
              Allergy: {profile.allergies}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-col items-start sm:items-end gap-1 text-xs text-slate-500 shrink-0 dark:text-slate-400">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {todayFormatted}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <HardDrive className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          Logging as <strong className="font-semibold text-slate-800 dark:text-slate-100">{activeCaregiver}</strong> · SQLite local DB
        </span>
      </div>
    </section>
  );
}
