import { getDb } from '../db/database.ts';
import { seedDemoData } from '../db/seed.ts';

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

export interface TaskRow {
  id: number;
  title: string;
  category: 'Medication' | 'Meal' | 'Walk' | 'Vitals' | 'Hygiene';
  scheduled_time: string;
  priority: 'Normal' | 'High';
  status: 'Pending' | 'Done' | 'Overdue';
  was_overdue: number;
  dosage_note: string;
  completed_by: string | null;
  completed_at: string | null;
  created_by: string;
  created_at: string;
}

export interface HandoverLogRow {
  id: number;
  message: string;
  author: string;
  entry_type: 'note' | 'auto' | 'alert';
  related_task_id: number | null;
  created_at: string;
}

export interface AppointmentRow {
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

export interface EmergencyContactRow {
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

export const careModel = {
  getCareProfile(): CareProfile | undefined {
    return getDb()
      .prepare('SELECT * FROM care_profile WHERE id = 1')
      .get() as CareProfile | undefined;
  },

  listTasks(): TaskRow[] {
    return getDb()
      .prepare(
        `SELECT * FROM tasks
         ORDER BY
           CASE status
             WHEN 'Overdue' THEN 0
             WHEN 'Pending' THEN 1
             ELSE 2
           END,
           scheduled_time ASC,
           id ASC`,
      )
      .all() as unknown as TaskRow[];
  },

  getTaskById(id: number): TaskRow | undefined {
    return getDb()
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(id) as TaskRow | undefined;
  },

  createTask(data: {
    title: string;
    category: string;
    scheduled_time: string;
    priority: string;
    status: string;
    dosage_note: string;
    created_by: string;
  }): TaskRow {
    const db = getDb();
    const now = new Date().toISOString();
    const isDone = data.status === 'Done';
    const isOverdue = data.status === 'Overdue';

    const result = db
      .prepare(
        `INSERT INTO tasks (
          title, category, scheduled_time, priority, status, was_overdue, dosage_note,
          completed_by, completed_at, created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.title,
        data.category,
        data.scheduled_time,
        data.priority,
        data.status,
        isOverdue ? 1 : 0,
        data.dosage_note,
        isDone ? data.created_by : null,
        isDone ? now : null,
        data.created_by,
        now,
      );

    const newId = Number(result.lastInsertRowid);

    this.createLog({
      message: `Added ${data.category.toLowerCase()} task: ${data.title} (${data.scheduled_time}, ${data.priority} priority).`,
      author: data.created_by,
      entry_type: 'auto',
      related_task_id: newId,
    });

    return this.getTaskById(newId)!;
  },

  toggleTask(id: number, caregiver: string): TaskRow | null {
    const db = getDb();
    const existing = this.getTaskById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const nextStatus =
      existing.status === 'Done'
        ? existing.was_overdue === 1
          ? 'Overdue'
          : 'Pending'
        : 'Done';

    db.prepare(
      `UPDATE tasks
       SET status = ?, completed_by = ?, completed_at = ?
       WHERE id = ?`,
    ).run(
      nextStatus,
      nextStatus === 'Done' ? caregiver : null,
      nextStatus === 'Done' ? now : null,
      id,
    );

    const actionMessage =
      nextStatus === 'Done'
        ? `Completed: ${existing.title} (${existing.category}, scheduled ${existing.scheduled_time}).`
        : `Reopened task as ${nextStatus}: ${existing.title}.`;

    this.createLog({
      message: actionMessage,
      author: caregiver,
      entry_type: 'auto',
      related_task_id: id,
    });

    return this.getTaskById(id)!;
  },

  deleteTask(id: number, caregiver: string): boolean {
    const db = getDb();
    const existing = this.getTaskById(id);
    if (!existing) return false;

    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);

    this.createLog({
      message: `Removed routine task: ${existing.title} (${existing.category}).`,
      author: caregiver,
      entry_type: 'auto',
      related_task_id: null,
    });

    return true;
  },

  listLogs(limit = 50): HandoverLogRow[] {
    return getDb()
      .prepare('SELECT * FROM handover_logs ORDER BY created_at DESC, id DESC LIMIT ?')
      .all(limit) as unknown as HandoverLogRow[];
  },

  createLog(data: {
    message: string;
    author: string;
    entry_type: 'note' | 'auto' | 'alert';
    related_task_id?: number | null;
  }): HandoverLogRow {
    const db = getDb();
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO handover_logs (message, author, entry_type, related_task_id, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(data.message, data.author, data.entry_type, data.related_task_id ?? null, now);

    return db
      .prepare('SELECT * FROM handover_logs WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as HandoverLogRow;
  },

  listAppointments(): AppointmentRow[] {
    return getDb()
      .prepare(
        'SELECT * FROM appointments ORDER BY appointment_date ASC, appointment_time ASC, id ASC',
      )
      .all() as unknown as AppointmentRow[];
  },

  createAppointment(data: {
    doctor_name: string;
    specialty: string;
    clinic_name: string;
    appointment_date: string;
    appointment_time: string;
    notes: string;
    created_by: string;
  }): AppointmentRow {
    const db = getDb();
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO appointments (
          doctor_name, specialty, clinic_name, appointment_date, appointment_time, notes, created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.doctor_name,
        data.specialty,
        data.clinic_name,
        data.appointment_date,
        data.appointment_time,
        data.notes,
        data.created_by,
        now,
      );

    const newId = Number(result.lastInsertRowid);

    this.createLog({
      message: `Scheduled appointment with ${data.doctor_name} (${data.specialty}) on ${data.appointment_date} at ${data.appointment_time}.`,
      author: data.created_by,
      entry_type: 'auto',
      related_task_id: null,
    });

    return db
      .prepare('SELECT * FROM appointments WHERE id = ?')
      .get(newId) as unknown as AppointmentRow;
  },

  deleteAppointment(id: number, caregiver: string): boolean {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM appointments WHERE id = ?')
      .get(id) as AppointmentRow | undefined;
    if (!existing) return false;

    db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
    this.createLog({
      message: `Cancelled appointment: ${existing.doctor_name} (${existing.appointment_date}).`,
      author: caregiver,
      entry_type: 'auto',
      related_task_id: null,
    });
    return true;
  },

  listContacts(): EmergencyContactRow[] {
    return getDb()
      .prepare('SELECT * FROM emergency_contacts ORDER BY sort_order ASC, id ASC')
      .all() as unknown as EmergencyContactRow[];
  },

  getStats(): DashboardStats {
    const db = getDb();
    const counts = db
      .prepare(
        `SELECT
           COUNT(*) as total_tasks,
           SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) as completed,
           SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
           SUM(CASE WHEN status = 'Overdue' THEN 1 ELSE 0 END) as overdue,
           SUM(CASE WHEN status != 'Done' AND priority = 'High' THEN 1 ELSE 0 END) as high_priority_open
         FROM tasks`,
      )
      .get() as {
        total_tasks: number;
        completed: number | null;
        pending: number | null;
        overdue: number | null;
        high_priority_open: number | null;
      };

    const logs = db
      .prepare('SELECT COUNT(*) as total_logs FROM handover_logs')
      .get() as { total_logs: number };

    return {
      completed: Number(counts.completed ?? 0),
      pending: Number(counts.pending ?? 0),
      overdue: Number(counts.overdue ?? 0),
      total_tasks: Number(counts.total_tasks ?? 0),
      total_logs: Number(logs.total_logs ?? 0),
      high_priority_open: Number(counts.high_priority_open ?? 0),
    };
  },

  resetDemoData(): void {
    seedDemoData(getDb(), true);
  },
};
