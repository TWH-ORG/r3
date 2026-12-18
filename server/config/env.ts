import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const APP_PORT = Number(process.env.PORT) || 3000;

export const DEFAULT_DB_PATH = path.resolve(
  process.cwd(),
  process.env.SQLITE_DB_PATH || './data/carebridge.sqlite',
);

export const CAREGIVER_ROLES = [
  'Rahul (Son)',
  'Priya (Daughter)',
  'Amit (Brother)',
  'Home Nurse',
] as const;

export const TASK_CATEGORIES = [
  'Medication',
  'Meal',
  'Walk',
  'Vitals',
  'Hygiene',
] as const;

export const TASK_PRIORITIES = ['Normal', 'High'] as const;

export const TASK_STATUSES = ['Pending', 'Done', 'Overdue'] as const;
