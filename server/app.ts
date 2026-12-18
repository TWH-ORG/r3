import express, { type NextFunction, type Request, type Response } from 'express';
import { apiRouter } from './routes/apiRoutes.ts';
import { ValidationError } from './utils/validation.ts';

export function createApiApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Minimal API health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'carebridge-local-api' });
  });

  app.use('/api', apiRouter);

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized error handler (never leaks stack traces to clients)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    console.error('[CareBridge API Error]', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
