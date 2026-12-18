import type { NextFunction, Request, Response } from 'express';
import { careModel } from '../models/careModel.ts';
import {
  normalizeCaregiver,
  parsePositiveIntId,
  validateTaskInput,
} from '../utils/validation.ts';

export function getTasks(_req: Request, res: Response, next: NextFunction): void {
  try {
    const tasks = careModel.listTasks();
    res.json({ tasks, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function createTask(req: Request, res: Response, next: NextFunction): void {
  try {
    const input = validateTaskInput((req.body ?? {}) as Record<string, unknown>);
    const task = careModel.createTask(input);
    res.status(201).json({ task, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function toggleTask(req: Request, res: Response, next: NextFunction): void {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    const caregiver = normalizeCaregiver(
      req.body?.caregiver ?? req.headers['x-caregiver'],
    );
    const updated = careModel.toggleTask(id, caregiver);
    if (!updated) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ task: updated, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function deleteTask(req: Request, res: Response, next: NextFunction): void {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    const caregiver = normalizeCaregiver(
      req.query.caregiver ?? req.body?.caregiver ?? req.headers['x-caregiver'],
    );
    const removed = careModel.deleteTask(id, caregiver);
    if (!removed) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ deleted: true, id, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}
