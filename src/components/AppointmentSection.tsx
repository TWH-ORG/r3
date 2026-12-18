import { useState, type FormEvent } from 'react';
import { Calendar, Plus, Trash2, X } from 'lucide-react';
import type { Appointment } from '../types/care';
import { formatAppointmentDate, formatTime12Hour } from '../utils/format';

interface AppointmentSectionProps {
  appointments: Appointment[];
  loading: boolean;
  onAddAppointment: (payload: {
    doctor_name: string;
    specialty: string;
    clinic_name: string;
    appointment_date: string;
    appointment_time: string;
    notes: string;
  }) => Promise<void>;
  onDeleteAppointment: (id: number) => Promise<void>;
}

function getDefaultDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
}

export function AppointmentSection({
  appointments,
  loading,
  onAddAppointment,
  onDeleteAppointment,
}: AppointmentSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [date, setDate] = useState(getDefaultDate);
  const [time, setTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await onAddAppointment({
        doctor_name: doctorName.trim(),
        specialty: specialty.trim(),
        clinic_name: clinicName.trim(),
        appointment_date: date,
        appointment_time: time,
        notes: notes.trim(),
      });
      setDoctorName('');
      setSpecialty('');
      setClinicName('');
      setNotes('');
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="appointments-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2
            id="appointments-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
          >
            Upcoming Doctor Appointments
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Visits, lab pickups, and documents to bring along.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Visit
            </>
          )}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="appt-doctor"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Doctor / Service *
              </label>
              <input
                id="appt-doctor"
                type="text"
                required
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="e.g., Dr. Anil Deshmukh"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="appt-specialty"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Specialty / Purpose *
              </label>
              <input
                id="appt-specialty"
                type="text"
                required
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g., Cardiology Follow-up"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="appt-clinic"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Clinic or Hospital *
              </label>
              <input
                id="appt-clinic"
                type="text"
                required
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g., Apollo Clinic, Koramangala"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="appt-date"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Date *
              </label>
              <input
                id="appt-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="appt-time"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Time *
              </label>
              <input
                id="appt-time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="appt-notes"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Prep Notes (Optional)
              </label>
              <input
                id="appt-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Fasting required, carry old ECG report"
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
              onClick={() => setShowForm(false)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {submitting ? 'Saving…' : 'Save Appointment'}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          <div className="space-y-3 p-5">
            <div className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <Calendar className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              No upcoming appointments scheduled.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add doctor visits or home lab collections so the whole family stays prepared.
            </p>
          </div>
        ) : (
          appointments.map((appt) => (
            <article
              key={appt.id}
              className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {appt.doctor_name}
                  </h3>
                  <span className="font-mono text-xs font-medium text-amber-800 tabular-nums whitespace-nowrap dark:text-amber-300">
                    {formatAppointmentDate(appt.appointment_date)} · {formatTime12Hour(appt.appointment_time)}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {appt.specialty} · {appt.clinic_name}
                </p>
                {appt.notes && (
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Prep: {appt.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDeleteAppointment(appt.id)}
                aria-label={`Remove appointment with ${appt.doctor_name}`}
                title="Remove appointment"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer dark:text-slate-500 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
