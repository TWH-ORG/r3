import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  TASK_CATEGORIES,
  type CareTask,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from '../types/care';
import { formatTime12Hour, formatTimestamp } from '../utils/format';

interface TaskSectionProps {
  tasks: CareTask[];
  loading: boolean;
  onAddTask: (payload: {
    title: string;
    category: TaskCategory;
    scheduled_time: string;
    priority: TaskPriority;
    status: TaskStatus;
    dosage_note: string;
  }) => Promise<void>;
  onToggleTask: (id: number) => Promise<void>;
  onDeleteTask: (id: number) => Promise<void>;
}

type StatusFilter = 'All' | 'Overdue' | 'Pending' | 'Done';

export function TaskSection({
  tasks,
  loading,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: TaskSectionProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Medication');
  const [scheduledTime, setScheduledTime] = useState('18:00');
  const [priority, setPriority] = useState<TaskPriority>('Normal');
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [dosageNote, setDosageNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  const filteredTasks = tasks.filter((task) => {
    if (statusFilter !== 'All' && task.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        task.title.toLowerCase().includes(q) ||
        task.dosage_note.toLowerCase().includes(q) ||
        task.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError('Please enter a task or medicine name.');
      return;
    }
    setSubmitting(true);
    try {
      await onAddTask({
        title: title.trim(),
        category,
        scheduled_time: scheduledTime,
        priority,
        status,
        dosage_note: dosageNote.trim(),
      });
      setTitle('');
      setDosageNote('');
      setPriority('Normal');
      setStatus('Pending');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id: number) => {
    setBusyTaskId(id);
    try {
      await onToggleTask(id);
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyTaskId(id);
    try {
      await onDeleteTask(id);
    } finally {
      setBusyTaskId(null);
    }
  };

  const statusTabs: { label: string; value: StatusFilter }[] = [
    { label: 'All', value: 'All' },
    { label: 'Overdue', value: 'Overdue' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Done', value: 'Done' },
  ];

  return (
    <section
      aria-labelledby="routine-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2
            id="routine-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
          >
            Daily Care Routine &amp; Medicines
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Check off completed doses and tasks — every update logs automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Routine Task
            </>
          )}
        </button>
      </div>

      {/* Add Task Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="task-title"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Task or Medicine Name *
              </label>
              <input
                id="task-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Evening Telmisartan 40mg or Warm Turmeric Milk"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="task-category"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                {TASK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-time"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Scheduled Time
              </label>
              <input
                id="task-time"
                type="time"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-status"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Initial Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue (Needs Attention)</option>
                <option value="Done">Already Done</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="task-note"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Dosage / Care Instruction (Optional)
              </label>
              <input
                id="task-note"
                type="text"
                maxLength={240}
                value={dosageNote}
                onChange={(e) => setDosageNote(e.target.value)}
                placeholder="e.g., After dinner with a glass of warm water"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {formError && (
            <p className="mt-3 text-sm font-medium text-red-700 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="mt-4 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {submitting ? 'Saving…' : 'Save Routine Task'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div
          role="tablist"
          aria-label="Filter tasks by status"
          className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto dark:bg-slate-800"
        >
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-44 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search routine…"
              aria-label="Search routine tasks"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Categories</option>
            {TASK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
              />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No care tasks match this filter.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try switching status filters or add a new medicine or routine item.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setCategoryFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Show All Tasks
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isDone = task.status === 'Done';
            const isOverdue = task.status === 'Overdue';
            const isBusy = busyTaskId === task.id;

            return (
              <article
                key={task.id}
                className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${
                  isOverdue
                    ? 'bg-red-50/75 dark:bg-red-950/25'
                    : isDone
                      ? 'bg-slate-50/50 dark:bg-slate-900/50'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/35'
                }`}
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleToggle(task.id)}
                  aria-label={isDone ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
                  aria-pressed={isDone}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer disabled:opacity-50 ${
                    isDone
                      ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-600'
                      : isOverdue
                        ? 'border-red-600 bg-white hover:bg-red-100 dark:border-red-400 dark:bg-slate-900 dark:hover:bg-red-950'
                        : 'border-slate-400 bg-white hover:border-teal-700 dark:border-slate-500 dark:bg-slate-900 dark:hover:border-teal-400'
                  }`}
                >
                  {isDone && <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3
                      className={`text-base font-semibold leading-snug ${
                        isDone
                          ? 'text-slate-500 line-through dark:text-slate-400'
                          : isOverdue
                            ? 'text-red-950 dark:text-red-100'
                            : 'text-slate-900 dark:text-slate-50'
                      }`}
                    >
                      {task.title}
                    </h3>
                    <span
                      className={`font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                        isOverdue
                          ? 'text-red-700 dark:text-red-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {formatTime12Hour(task.scheduled_time)}
                    </span>
                  </div>

                  {/* Clean unboxed typographic metadata */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {task.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isOverdue
                          ? 'inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-300'
                          : isDone
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : task.priority === 'High'
                              ? 'font-semibold text-amber-700 dark:text-amber-400'
                              : ''
                      }
                    >
                      {isOverdue && (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      {isOverdue
                        ? 'Overdue'
                        : isDone
                          ? 'Done'
                          : task.priority === 'High'
                            ? 'High Priority'
                            : 'Pending'}
                    </span>
                    {task.priority === 'High' && isOverdue && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-red-700 dark:text-red-300">
                          High Priority
                        </span>
                      </>
                    )}
                    {isDone && task.completed_by && task.completed_at && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Done by {task.completed_by} ({formatTimestamp(task.completed_at)})
                        </span>
                      </>
                    )}
                  </div>

                  {task.dosage_note && (
                    <p
                      className={`mt-1.5 text-sm leading-relaxed ${
                        isDone
                          ? 'text-slate-500 dark:text-slate-500'
                          : isOverdue
                            ? 'text-red-900/90 dark:text-red-200/90'
                            : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {task.dosage_note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDelete(task.id)}
                  aria-label={`Delete ${task.title}`}
                  title="Delete task"
                  className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-40 cursor-pointer dark:text-slate-500 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
