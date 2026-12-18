export const CAREGIVER_OPTIONS = [
  'Rahul (Son)',
  'Priya (Daughter)',
  'Amit (Brother)',
  'Home Nurse',
] as const;

export type CaregiverName = (typeof CAREGIVER_OPTIONS)[number];

export const TASK_CATEGORIES = [
  'Medication',
  'Meal',
  'Walk',
  'Vitals',
  'Hygiene',
] as const;

export type TaskCategory = (typeof TASK_CATEGORIES)[number];
export type TaskPriority = 'Normal' | 'High';
export type TaskStatus = 'Pending' | 'Done' | 'Overdue';

export interface CareProfile {
  id: number;
  display_name: string;
  relation_label: string;
  age: number;
  blood_group: string;
  conditions: string;
  allergies: string;
  primary_language: string;
  deidentified_summary: string;
}

export interface CareTask {
  id: number;
  title: string;
  category: TaskCategory;
  scheduled_time: string;
  priority: TaskPriority;
  status: TaskStatus;
  was_overdue: number;
  dosage_note: string;
  completed_by: string | null;
  completed_at: string | null;
  created_by: string;
  created_at: string;
}

export interface HandoverLog {
  id: number;
  message: string;
  author: string;
  entry_type: 'note' | 'auto' | 'alert';
  related_task_id: number | null;
  created_at: string;
}

export interface Appointment {
  id: number;
  doctor_name: string;
  specialty: string;
  clinic_name: string;
  appointment_date: string;
  appointment_time: string;
  notes: string;
  created_by: string;
  created_at: string;
}

export interface EmergencyContact {
  id: number;
  label: string;
  name: string;
  phone: string;
  detail: string;
  sort_order: number;
}

export interface DashboardStats {
  completed: number;
  pending: number;
  overdue: number;
  total_tasks: number;
  total_logs: number;
  high_priority_open: number;
}

export interface BootstrapResponse {
  profile: CareProfile;
  tasks: CareTask[];
  logs: HandoverLog[];
  appointments: Appointment[];
  contacts: EmergencyContact[];
  stats: DashboardStats;
  aiConfigured: boolean;
}

export interface HandoverSummaryResponse {
  handover_bullets: string[];
  risk_alert: {
    level: 'low' | 'moderate' | 'high';
    headline: string;
    action_items: string[];
  };
  whatsapp_message: string;
  source: 'gemini' | 'local-fallback';
  model: string;
  privacy_note: string;
  generated_at: string;
}
