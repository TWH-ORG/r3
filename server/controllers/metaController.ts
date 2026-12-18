import type { NextFunction, Request, Response } from 'express';
import { careModel } from '../models/careModel.ts';

export function getBootstrap(_req: Request, res: Response, next: NextFunction): void {
  try {
    res.json({
      profile: careModel.getCareProfile(),
      tasks: careModel.listTasks(),
      logs: careModel.listLogs(60),
      appointments: careModel.listAppointments(),
      contacts: careModel.listContacts(),
      stats: careModel.getStats(),
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY.trim().length > 0 &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      ),
    });
  } catch (err) {
    next(err);
  }
}

export function getContacts(_req: Request, res: Response, next: NextFunction): void {
  try {
    res.json({ contacts: careModel.listContacts() });
  } catch (err) {
    next(err);
  }
}

export function getStats(_req: Request, res: Response, next: NextFunction): void {
  try {
    res.json({ stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function resetDemo(_req: Request, res: Response, next: NextFunction): void {
  try {
    careModel.resetDemoData();
    res.json({
      reset: true,
      profile: careModel.getCareProfile(),
      tasks: careModel.listTasks(),
      logs: careModel.listLogs(60),
      appointments: careModel.listAppointments(),
      contacts: careModel.listContacts(),
      stats: careModel.getStats(),
    });
  } catch (err) {
    next(err);
  }
}
