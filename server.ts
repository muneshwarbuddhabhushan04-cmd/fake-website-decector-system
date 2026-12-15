import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import analysisRouter from './server/routes/analysis.ts';
import chatRouter from './server/routes/chat.ts';
import recommendationsRouter from './server/routes/recommendations.ts';
import tryonRouter from './server/routes/tryon.ts';
import uploadsRouter from './server/routes/uploads.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT ?? 3000);

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ai-fitystyle-api',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      vtonWorkerConfigured: Boolean(process.env.VTON_PROVIDER_URL?.trim()),
    });
  });

  app.use('/api/v1/uploads', uploadsRouter);
  app.use('/api/v1/analysis', analysisRouter);
  app.use('/api/v1/recommendations', recommendationsRouter);
  app.use('/api/v1/tryon', tryonRouter);
  app.use('/api/v1/chat', chatRouter);

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI FITYSTYLE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AI FITYSTYLE server:', err);
  process.exit(1);
});
