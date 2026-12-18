import { Router } from 'express';
import { generateHandoverSummary } from '../controllers/aiController.ts';
import {
  createAppointment,
  deleteAppointment,
  getAppointments,
} from '../controllers/appointmentController.ts';
import { createLog, getLogs } from '../controllers/logController.ts';
import {
  getBootstrap,
  getContacts,
  getStats,
  resetDemo,
} from '../controllers/metaController.ts';
import {
  createTask,
  deleteTask,
  getTasks,
  toggleTask,
} from '../controllers/taskController.ts';

export const apiRouter = Router();

// Combined bootstrap & metadata
apiRouter.get('/bootstrap', getBootstrap);
apiRouter.get('/contacts', getContacts);
apiRouter.get('/stats', getStats);
apiRouter.post('/reset', resetDemo);

// Tasks CRUD
apiRouter.get('/tasks', getTasks);
apiRouter.post('/tasks', createTask);
apiRouter.patch('/tasks/:id/toggle', toggleTask);
apiRouter.delete('/tasks/:id', deleteTask);

// Handover Logs
apiRouter.get('/logs', getLogs);
apiRouter.post('/logs', createLog);

// Doctor Appointments
apiRouter.get('/appointments', getAppointments);
apiRouter.post('/appointments', createAppointment);
apiRouter.delete('/appointments/:id', deleteAppointment);

// AI Shift Handover Assistant
apiRouter.post('/ai/handover-summary', generateHandoverSummary);
