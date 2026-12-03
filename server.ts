import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createKnowledgeRouter } from './server/knowledge/router.ts';

const PORT = Number(process.env.PORT || 3000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createServerApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  // Server-side Knowledge Center & Gemini File Search API
  app.use('/api/knowledge', createKnowledgeRouter());

  // Explicit 404 for unknown API routes so SPA fallback never swallows /api/*
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Nieznany punkt końcowy API.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  }

  return app;
}

const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry && process.env.MILVITA_NO_LISTEN !== '1') {
  createServerApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`[MILVITA SERVER] Running on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('[MILVITA SERVER] Startup error:', err);
      process.exit(1);
    });
}
