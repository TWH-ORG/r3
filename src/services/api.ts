import type {
  Appointment,
  BootstrapResponse,
  CareTask,
  DashboardStats,
  HandoverLog,
  HandoverSummaryResponse,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types/care';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg =
      typeof data === 'object' && data && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const careApi = {
  getBootstrap: () => requestJson<BootstrapResponse>('/api/bootstrap'),

  getTasks: () => requestJson<{ tasks: CareTask[]; stats: DashboardStats }>('/api/tasks'),

  createTask: (payload: {
    title: string;
    category: TaskCategory;
    scheduled_time: string;
    priority: TaskPriority;
    status: TaskStatus;
    dosage_note: string;
    caregiver: string;
  }) =>
    requestJson<{ task: CareTask; stats: DashboardStats }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleTask: (id: number, caregiver: string) =>
    requestJson<{ task: CareTask; stats: DashboardStats }>(`/api/tasks/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ caregiver }),
    }),

  deleteTask: (id: number, caregiver: string) =>
    requestJson<{ deleted: boolean; id: number; stats: DashboardStats }>(
      `/api/tasks/${id}?caregiver=${encodeURIComponent(caregiver)}`,
      { method: 'DELETE' },
    ),

  getLogs: () => requestJson<{ logs: HandoverLog[]; stats: DashboardStats }>('/api/logs'),

  createLog: (payload: {
    message: string;
    author: string;
    entry_type?: 'note' | 'alert';
  }) =>
    requestJson<{ log: HandoverLog; stats: DashboardStats }>('/api/logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAppointments: () =>
    requestJson<{ appointments: Appointment[] }>('/api/appointments'),

  createAppointment: (payload: {
    doctor_name: string;
    specialty: string;
    clinic_name: string;
    appointment_date: string;
    appointment_time: string;
    notes: string;
    caregiver: string;
  }) =>
    requestJson<{ appointment: Appointment; stats: DashboardStats }>(
      '/api/appointments',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  deleteAppointment: (id: number, caregiver: string) =>
    requestJson<{ deleted: boolean; id: number; stats: DashboardStats }>(
      `/api/appointments/${id}?caregiver=${encodeURIComponent(caregiver)}`,
      { method: 'DELETE' },
    ),

  generateHandoverSummary: (caregiver: string) =>
    requestJson<HandoverSummaryResponse>('/api/ai/handover-summary', {
      method: 'POST',
      body: JSON.stringify({ caregiver }),
    }),

  resetDemo: () => requestJson<BootstrapResponse>('/api/reset', { method: 'POST' }),
};
