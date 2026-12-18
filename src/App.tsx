/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AiHandoverSection } from './components/AiHandoverSection';
import { AppointmentSection } from './components/AppointmentSection';
import { ConfirmDialog } from './components/ConfirmDialog';
import { EmergencyContactsCard } from './components/EmergencyContactsCard';
import { HandoverLogSection } from './components/HandoverLogSection';
import { Header } from './components/Header';
import { MetricsStrip } from './components/MetricsStrip';
import { PatientStrip } from './components/PatientStrip';
import { TaskSection } from './components/TaskSection';
import { Toast, type ToastMessage } from './components/Toast';
import { careApi } from './services/api';
import {
  CAREGIVER_OPTIONS,
  type Appointment,
  type CaregiverName,
  type CareProfile,
  type CareTask,
  type DashboardStats,
  type EmergencyContact,
  type HandoverLog,
  type HandoverSummaryResponse,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from './types/care';

const EMPTY_STATS: DashboardStats = {
  completed: 0,
  pending: 0,
  overdue: 0,
  total_tasks: 0,
  total_logs: 0,
  high_priority_open: 0,
};

function readInitialCaregiver(): CaregiverName {
  const saved = window.localStorage.getItem('carebridge_caregiver');
  if (saved && (CAREGIVER_OPTIONS as readonly string[]).includes(saved)) {
    return saved as CaregiverName;
  }
  return 'Rahul (Son)';
}

function readInitialTheme(): boolean {
  const saved = window.localStorage.getItem('carebridge_theme');
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function readInitialLargeText(): boolean {
  return window.localStorage.getItem('carebridge_large_text') === 'true';
}

export default function App() {
  const [activeCaregiver, setActiveCaregiver] =
    useState<CaregiverName>(readInitialCaregiver);
  const [isDark, setIsDark] = useState<boolean>(readInitialTheme);
  const [isLargeText, setIsLargeText] = useState<boolean>(readInitialLargeText);

  const [profile, setProfile] = useState<CareProfile | null>(null);
  const [tasks, setTasks] = useState<CareTask[]>([]);
  const [logs, setLogs] = useState<HandoverLog[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [summary, setSummary] = useState<HandoverSummaryResponse | null>(null);
  const [generatingAi, setGeneratingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [resetDialogOpen, setResetDialogOpen] = useState<boolean>(false);
  const [resetting, setResetting] = useState<boolean>(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('carebridge_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Sync accessible text scaling class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('text-large', isLargeText);
    window.localStorage.setItem('carebridge_large_text', String(isLargeText));
  }, [isLargeText]);

  const handleCaregiverChange = (next: CaregiverName) => {
    setActiveCaregiver(next);
    window.localStorage.setItem('carebridge_caregiver', next);
    showToast(`Active shift switched to ${next}.`);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await careApi.getBootstrap();
      setProfile(data.profile);
      setTasks(data.tasks);
      setLogs(data.logs);
      setAppointments(data.appointments);
      setContacts(data.contacts);
      setStats(data.stats);
      setAiConfigured(data.aiConfigured);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load local CareBridge records.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const refreshLogsAndStats = useCallback(async () => {
    const data = await careApi.getLogs();
    setLogs(data.logs);
    setStats(data.stats);
  }, []);

  const handleAddTask = async (payload: {
    title: string;
    category: TaskCategory;
    scheduled_time: string;
    priority: TaskPriority;
    status: TaskStatus;
    dosage_note: string;
  }) => {
    await careApi.createTask({
      ...payload,
      caregiver: activeCaregiver,
    });
    const [taskRes, logRes] = await Promise.all([
      careApi.getTasks(),
      careApi.getLogs(),
    ]);
    setTasks(taskRes.tasks);
    setLogs(logRes.logs);
    setStats(taskRes.stats);
    showToast(`Added "${payload.title}" to today's routine.`);
  };

  const handleToggleTask = async (id: number) => {
    try {
      const res = await careApi.toggleTask(id, activeCaregiver);
      const taskRes = await careApi.getTasks();
      setTasks(taskRes.tasks);
      setStats(res.stats);
      await refreshLogsAndStats();
      showToast(
        res.task.status === 'Done'
          ? `Marked "${res.task.title}" done.`
          : `Reopened "${res.task.title}".`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not update task status.',
        'error',
      );
    }
  };

  const handleDeleteTask = async (id: number) => {
    try {
      await careApi.deleteTask(id, activeCaregiver);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      await refreshLogsAndStats();
      showToast('Routine task removed and logged.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not delete task.',
        'error',
      );
    }
  };

  const handleAddLog = async (message: string, entryType: 'note' | 'alert') => {
    const res = await careApi.createLog({
      message,
      author: activeCaregiver,
      entry_type: entryType,
    });
    setLogs((prev) => [res.log, ...prev]);
    setStats(res.stats);
    showToast(
      entryType === 'alert'
        ? 'Urgent flag added to handover log.'
        : 'Shift note saved locally.',
    );
  };

  const handleAddAppointment = async (payload: {
    doctor_name: string;
    specialty: string;
    clinic_name: string;
    appointment_date: string;
    appointment_time: string;
    notes: string;
  }) => {
    await careApi.createAppointment({
      ...payload,
      caregiver: activeCaregiver,
    });
    const apptRes = await careApi.getAppointments();
    setAppointments(apptRes.appointments);
    await refreshLogsAndStats();
    showToast(`Added appointment with ${payload.doctor_name}.`);
  };

  const handleDeleteAppointment = async (id: number) => {
    try {
      await careApi.deleteAppointment(id, activeCaregiver);
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      await refreshLogsAndStats();
      showToast('Appointment removed.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not remove appointment.',
        'error',
      );
    }
  };

  const handleGenerateHandover = async () => {
    setGeneratingAi(true);
    setAiError(null);
    try {
      const result = await careApi.generateHandoverSummary(activeCaregiver);
      setSummary(result);
      showToast(
        result.source === 'gemini'
          ? 'Gemini handover brief updated.'
          : 'Local handover brief generated.',
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate shift handover brief.';
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetDialogOpen(false);
    setResetting(true);
    try {
      const data = await careApi.resetDemo();
      setProfile(data.profile);
      setTasks(data.tasks);
      setLogs(data.logs);
      setAppointments(data.appointments);
      setContacts(data.contacts);
      setStats(data.stats);
      setSummary(null);
      setAiError(null);
      showToast('Demo data reset to fresh Indian household schedule.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to reset demo data.',
        'error',
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f7] text-slate-900 dark:bg-[#0b1117] dark:text-slate-100">
      <Header
        activeCaregiver={activeCaregiver}
        onCaregiverChange={handleCaregiverChange}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        isLargeText={isLargeText}
        onToggleTextSize={() => setIsLargeText((prev) => !prev)}
        onRequestReset={() => setResetDialogOpen(true)}
        resetting={resetting}
      />

      <main className="mx-auto max-w-[1320px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-5 py-3.5 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="h-9 rounded-lg bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        )}

        <PatientStrip profile={profile} activeCaregiver={activeCaregiver} />

        <MetricsStrip stats={stats} loading={loading} />

        {/* Primary 2-Column Care Coordination Layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left column: Daily Care Routine & Medicines + Upcoming Appointments */}
          <div className="space-y-5 lg:col-span-7">
            <TaskSection
              tasks={tasks}
              loading={loading}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />

            <AppointmentSection
              appointments={appointments}
              loading={loading}
              onAddAppointment={handleAddAppointment}
              onDeleteAppointment={handleDeleteAppointment}
            />
          </div>

          {/* Right column: AI Shift Handover Brief + Family Handover Log + Emergency Contacts */}
          <div className="space-y-5 lg:col-span-5">
            <AiHandoverSection
              summary={summary}
              generating={generatingAi}
              error={aiError}
              aiConfigured={aiConfigured}
              onGenerate={handleGenerateHandover}
              onCopySuccess={() =>
                showToast('Handover summary copied — paste directly into WhatsApp.')
              }
              onCopyError={() =>
                showToast('Clipboard access blocked. Please select and copy manually.', 'error')
              }
            />

            <HandoverLogSection
              logs={logs}
              activeCaregiver={activeCaregiver}
              loading={loading}
              onAddLog={handleAddLog}
            />

            <EmergencyContactsCard contacts={contacts} loading={loading} />
          </div>
        </div>
      </main>

      <footer className="mx-auto max-w-[1320px] px-4 pb-8 pt-2 text-xs text-slate-500 sm:px-6 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <span>
            CareBridge · Privacy-Conscious Local Storage (SQLite on this machine)
          </span>
          <span>TECHNEX-26 Hackathon · Problem Statement ID: R3</span>
        </div>
      </footer>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset Demo Data?"
        description="This restores the default Indian elder-care schedule, overdue afternoon alerts, handover notes, and Dr. Mehta's appointment in your local SQLite database."
        confirmLabel="Reset Demo Data"
        onConfirm={() => void handleConfirmReset()}
        onCancel={() => setResetDialogOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
