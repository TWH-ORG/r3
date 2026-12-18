import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
} from 'lucide-react';
import type { DashboardStats } from '../types/care';

interface MetricsStripProps {
  stats: DashboardStats;
  loading: boolean;
}

export function MetricsStrip({ stats, loading }: MetricsStripProps) {
  const completionPct =
    stats.total_tasks > 0
      ? Math.round((stats.completed / stats.total_tasks) * 100)
      : 0;

  const hasOverdue = stats.overdue > 0;

  const cards = [
    {
      label: 'Completed Today',
      value: stats.completed,
      detail: `${completionPct}% of ${stats.total_tasks} daily items`,
      icon: CheckCircle2,
      valueClass: 'text-emerald-700 dark:text-emerald-400',
      iconClass: 'text-emerald-700 dark:text-emerald-400',
      containerClass:
        'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
    },
    {
      label: 'Pending Routine',
      value: stats.pending,
      detail: 'Upcoming scheduled care tasks',
      icon: Clock,
      valueClass: 'text-slate-900 dark:text-slate-50',
      iconClass: 'text-slate-600 dark:text-slate-400',
      containerClass:
        'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
    },
    {
      label: 'Priority / Overdue',
      value: stats.overdue,
      detail:
        stats.overdue > 0
          ? `${stats.high_priority_open} high-priority open right now`
          : `${stats.high_priority_open} high-priority upcoming`,
      icon: AlertTriangle,
      valueClass: hasOverdue
        ? 'text-red-700 dark:text-red-400'
        : 'text-slate-900 dark:text-slate-50',
      iconClass: hasOverdue
        ? 'text-red-700 dark:text-red-400'
        : 'text-amber-700 dark:text-amber-400',
      containerClass: hasOverdue
        ? 'border-red-200 bg-red-50/70 dark:border-red-900/70 dark:bg-red-950/30'
        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
    },
    {
      label: 'Handover Logs',
      value: stats.total_logs,
      detail: 'Automatic & family shift entries',
      icon: ClipboardList,
      valueClass: 'text-teal-800 dark:text-teal-300',
      iconClass: 'text-teal-700 dark:text-teal-400',
      containerClass:
        'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
    },
  ];

  return (
    <section
      aria-label="Daily care summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-xl border p-4 sm:p-5 transition-colors ${card.containerClass}`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {card.label}
              </p>
              <Icon className={`h-5 w-5 shrink-0 ${card.iconClass}`} aria-hidden="true" />
            </div>
            <p
              className={`mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums ${card.valueClass}`}
            >
              {loading ? '—' : card.value}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {loading ? 'Loading local records…' : card.detail}
            </p>
          </div>
        );
      })}
    </section>
  );
}
