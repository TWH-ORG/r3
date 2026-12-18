import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './server/app.ts';
import { APP_PORT } from './server/config/env.ts';
import { closeDb, getDb } from './server/db/database.ts';
import { seedDemoData } from './server/db/seed.ts';

async function startServer(): Promise<void> {
  // Initialize local SQLite database and seed demo data on first run
  const db = getDb();
  seedDemoData(db, false);

  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(APP_PORT, '0.0.0.0', () => {
    console.log(`CareBridge server listening on http://localhost:${APP_PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start CareBridge server:', err);
  process.exit(1);
});
