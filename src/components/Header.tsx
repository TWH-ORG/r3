import {
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { CAREGIVER_OPTIONS, type CaregiverName } from '../types/care';

interface HeaderProps {
  activeCaregiver: CaregiverName;
  onCaregiverChange: (caregiver: CaregiverName) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isLargeText: boolean;
  onToggleTextSize: () => void;
  onRequestReset: () => void;
  resetting: boolean;
}

export function Header({
  activeCaregiver,
  onCaregiverChange,
  isDark,
  onToggleTheme,
  isLargeText,
  onToggleTextSize,
  onRequestReset,
  resetting,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto max-w-[1320px] px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand + required hackathon / privacy context */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-50 whitespace-nowrap">
              CareBridge — Elder Care Coordination
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="border border-slate-200 bg-slate-50 px-2 py-0.5 rounded font-mono text-[11px] text-slate-700 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                TECHNEX-26 | PS ID: R3
              </span>
              <span className="inline-flex items-center gap-1.5 text-teal-800 whitespace-nowrap dark:text-teal-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Local-Only Privacy
              </span>
            </div>
          </div>

          {/* Right workspace controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              <UserCheck className="h-4 w-4 text-teal-700 shrink-0 dark:text-teal-400" aria-hidden="true" />
              <span className="hidden sm:inline whitespace-nowrap">Active Shift:</span>
              <select
                aria-label="Active caregiver role"
                value={activeCaregiver}
                onChange={(e) => onCaregiverChange(e.target.value as CaregiverName)}
                className="bg-transparent text-sm font-semibold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded cursor-pointer dark:text-slate-100"
              >
                {CAREGIVER_OPTIONS.map((role) => (
                  <option
                    key={role}
                    value={role}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onToggleTextSize}
              aria-pressed={isLargeText}
              title="Toggle larger readable font size"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isLargeText ? 'A− Normal' : 'A+ Larger'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onRequestReset}
              disabled={resetting}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {resetting ? 'Resetting…' : 'Reset Demo Data'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
