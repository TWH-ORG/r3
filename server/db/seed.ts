import type { DatabaseSync } from 'node:sqlite';

function formatIsoOffset(minutesOffset: number): string {
  return new Date(Date.now() + minutesOffset * 60_000).toISOString();
}

function futureDateIso(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

export function seedDemoData(db: DatabaseSync, forceReset = false): void {
  const taskCountRow = db
    .prepare('SELECT COUNT(*) as count FROM tasks')
    .get() as { count: number };

  if (!forceReset && taskCountRow.count > 0) {
    return;
  }

  db.exec('BEGIN TRANSACTION;');
  try {
    if (forceReset) {
      db.exec('DELETE FROM tasks;');
      db.exec('DELETE FROM handover_logs;');
      db.exec('DELETE FROM appointments;');
      db.exec('DELETE FROM emergency_contacts;');
      db.exec('DELETE FROM care_profile;');
      db.exec("DELETE FROM sqlite_sequence WHERE name IN ('tasks', 'handover_logs', 'appointments', 'emergency_contacts');");
    }

    // 1. Care recipient profile (realistic Indian household demo data)
    db.prepare(`
      INSERT INTO care_profile (
        id, display_name, relation_label, age, blood_group, conditions, allergies, primary_language, deidentified_summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'Rajesh Sharma',
      'Dada ji (Grandfather)',
      76,
      'B+',
      'Hypertension, Type 2 Diabetes, Mild Osteoarthritis',
      'Penicillin',
      'Hindi & English',
      '76-year-old male managing hypertension, Type 2 diabetes, and mild osteoarthritis. Known allergy: Penicillin.',
    );

    // 2. Daily Routine & Medication tasks
    const insertTask = db.prepare(`
      INSERT INTO tasks (
        title, category, scheduled_time, priority, status, was_overdue, dosage_note,
        completed_by, completed_at, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedTasks = [
      {
        title: 'Morning BP Medicine (Amlodipine 5mg)',
        category: 'Medication',
        scheduled_time: '07:30',
        priority: 'High',
        status: 'Done',
        was_overdue: 0,
        dosage_note: '1 tablet with lukewarm water before breakfast',
        completed_by: 'Rahul (Son)',
        completed_at: formatIsoOffset(-340),
        created_by: 'Priya (Daughter)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Fasting Blood Sugar Check',
        category: 'Vitals',
        scheduled_time: '08:00',
        priority: 'High',
        status: 'Done',
        was_overdue: 0,
        dosage_note: 'Recorded 118 mg/dL (within target range)',
        completed_by: 'Rahul (Son)',
        completed_at: formatIsoOffset(-310),
        created_by: 'Rahul (Son)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Warm Breakfast (Oats & Moong Dal Chilla)',
        category: 'Meal',
        scheduled_time: '08:45',
        priority: 'Normal',
        status: 'Done',
        was_overdue: 0,
        dosage_note: 'Low-salt, no refined sugar; had full glass of water',
        completed_by: 'Home Nurse',
        completed_at: formatIsoOffset(-265),
        created_by: 'Priya (Daughter)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Afternoon Vitamin D3 & Calcium',
        category: 'Medication',
        scheduled_time: '13:30',
        priority: 'High',
        status: 'Overdue',
        was_overdue: 1,
        dosage_note: 'Take immediately after lunch with water',
        completed_by: null,
        completed_at: null,
        created_by: 'Priya (Daughter)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Mid-Afternoon Hydration Check (500ml)',
        category: 'Meal',
        scheduled_time: '15:00',
        priority: 'High',
        status: 'Overdue',
        was_overdue: 1,
        dosage_note: 'Warm water or unsweetened jeera chaas',
        completed_by: null,
        completed_at: null,
        created_by: 'Home Nurse',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Evening Walk (20 min Garden Loop)',
        category: 'Walk',
        scheduled_time: '17:30',
        priority: 'Normal',
        status: 'Pending',
        was_overdue: 0,
        dosage_note: 'Use walking stick; steady pace on level path',
        completed_by: null,
        completed_at: null,
        created_by: 'Amit (Brother)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Evening BP & SpO2 Reading',
        category: 'Vitals',
        scheduled_time: '19:00',
        priority: 'Normal',
        status: 'Pending',
        was_overdue: 0,
        dosage_note: 'Rest 5 minutes seated before taking reading',
        completed_by: null,
        completed_at: null,
        created_by: 'Rahul (Son)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Dinner & Metformin 500mg',
        category: 'Medication',
        scheduled_time: '20:15',
        priority: 'High',
        status: 'Pending',
        was_overdue: 0,
        dosage_note: '2 phulkas, lauki sabzi, dal; tablet right after meal',
        completed_by: null,
        completed_at: null,
        created_by: 'Priya (Daughter)',
        created_at: formatIsoOffset(-600),
      },
      {
        title: 'Night Foot Care & Warm Compress',
        category: 'Hygiene',
        scheduled_time: '21:15',
        priority: 'Normal',
        status: 'Pending',
        was_overdue: 0,
        dosage_note: 'Check skin dryness around heels; gentle moisturizer',
        completed_by: null,
        completed_at: null,
        created_by: 'Home Nurse',
        created_at: formatIsoOffset(-600),
      },
    ];

    for (const t of seedTasks) {
      insertTask.run(
        t.title,
        t.category,
        t.scheduled_time,
        t.priority,
        t.status,
        t.was_overdue,
        t.dosage_note,
        t.completed_by,
        t.completed_at,
        t.created_by,
        t.created_at,
      );
    }

    // 3. Handover audit logs
    const insertLog = db.prepare(`
      INSERT INTO handover_logs (message, author, entry_type, related_task_id, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const seedLogs = [
      {
        message: 'Completed: Morning BP Medicine (Amlodipine 5mg) — taken on time with warm water.',
        author: 'Rahul (Son)',
        entry_type: 'auto',
        related_task_id: 1,
        created_at: formatIsoOffset(-340),
      },
      {
        message: 'Fasting sugar checked at 118 mg/dL. Dada ji slept well (~7 hrs) and felt energetic.',
        author: 'Rahul (Son)',
        entry_type: 'note',
        related_task_id: 2,
        created_at: formatIsoOffset(-305),
      },
      {
        message: 'Completed: Warm Breakfast (Oats & Moong Dal Chilla). Slight mild stiffness in right knee, eased after gentle stretch.',
        author: 'Home Nurse',
        entry_type: 'note',
        related_task_id: 3,
        created_at: formatIsoOffset(-260),
      },
      {
        message: 'Reminder: Lunch was finished at 1:15 PM, please give Afternoon Vitamin D3 & Calcium and verify hydration during handover.',
        author: 'Priya (Daughter)',
        entry_type: 'alert',
        related_task_id: 4,
        created_at: formatIsoOffset(-85),
      },
      {
        message: 'Latest midday BP reading was 126/82 mmHg, pulse 74 bpm. Leaving prescription folder on the dining table for Dr. Mehta visit.',
        author: 'Amit (Brother)',
        entry_type: 'note',
        related_task_id: null,
        created_at: formatIsoOffset(-42),
      },
    ];

    for (const log of seedLogs) {
      insertLog.run(log.message, log.author, log.entry_type, log.related_task_id, log.created_at);
    }

    // 4. Upcoming Doctor Appointments
    const insertAppt = db.prepare(`
      INSERT INTO appointments (
        doctor_name, specialty, clinic_name, appointment_date, appointment_time, notes, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertAppt.run(
      'Dr. Rajesh Mehta',
      'Internal Medicine & Geriatrics',
      'Fortis Care Clinic, Indiranagar',
      futureDateIso(2),
      '10:30',
      'Bring 7-day BP diary, glucometer log, and current prescription strip.',
      'Priya (Daughter)',
      formatIsoOffset(-1440),
    );

    insertAppt.run(
      'Dr. Kavita Iyer',
      'Ophthalmology (Routine Check)',
      'Sankara Eye Centre',
      futureDateIso(9),
      '15:00',
      'Annual diabetic retina screening — arrange cab & sunglasses.',
      'Rahul (Son)',
      formatIsoOffset(-2880),
    );

    insertAppt.run(
      'Lab Home Collection',
      'HbA1c & Lipid Profile',
      'Dr. Lal PathLabs (Home Visit)',
      futureDateIso(5),
      '07:00',
      '10–12 hr fasting required; water is fine before sample pickup.',
      'Home Nurse',
      formatIsoOffset(-720),
    );

    // 5. Emergency Contacts
    const insertContact = db.prepare(`
      INSERT INTO emergency_contacts (label, name, phone, detail, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertContact.run(
      'Emergency Ambulance',
      'National Emergency Service',
      '108',
      'Alternate: 112 · Free 24×7 dispatch',
      1,
    );
    insertContact.run(
      'Family Doctor',
      'Dr. Rajesh Mehta',
      '+91 98201 44210',
      'Fortis Care Clinic · Call before ER',
      2,
    );
    insertContact.run(
      'Nearest Hospital',
      'Manipal Hospital ER',
      '+91 80 2502 4444',
      '4.2 km away (~12 min drive)',
      3,
    );
    insertContact.run(
      'Primary Caregiver',
      'Rahul Sharma (Son)',
      '+91 98450 77891',
      'Available on call & WhatsApp',
      4,
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}
