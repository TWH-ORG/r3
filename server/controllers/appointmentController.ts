import type { NextFunction, Request, Response } from 'express';
import { careModel } from '../models/careModel.ts';
import {
  normalizeCaregiver,
  parsePositiveIntId,
  validateAppointmentInput,
} from '../utils/validation.ts';

export function getAppointments(_req: Request, res: Response, next: NextFunction): void {
  try {
    const appointments = careModel.listAppointments();
    res.json({ appointments });
  } catch (err) {
    next(err);
  }
}

export function createAppointment(req: Request, res: Response, next: NextFunction): void {
  try {
    const input = validateAppointmentInput((req.body ?? {}) as Record<string, unknown>);
    const appointment = careModel.createAppointment(input);
    res.status(201).json({ appointment, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function deleteAppointment(req: Request, res: Response, next: NextFunction): void {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    const caregiver = normalizeCaregiver(
      req.query.caregiver ?? req.body?.caregiver ?? req.headers['x-caregiver'],
    );
    const removed = careModel.deleteAppointment(id, caregiver);
    if (!removed) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    res.json({ deleted: true, id, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}
