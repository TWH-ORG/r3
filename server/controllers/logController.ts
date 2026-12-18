import type { NextFunction, Request, Response } from 'express';
import { careModel } from '../models/careModel.ts';
import { validateLogInput } from '../utils/validation.ts';

export function getLogs(_req: Request, res: Response, next: NextFunction): void {
  try {
    const logs = careModel.listLogs(60);
    res.json({ logs, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}

export function createLog(req: Request, res: Response, next: NextFunction): void {
  try {
    const input = validateLogInput((req.body ?? {}) as Record<string, unknown>);
    const log = careModel.createLog(input);
    res.status(201).json({ log, stats: careModel.getStats() });
  } catch (err) {
    next(err);
  }
}
