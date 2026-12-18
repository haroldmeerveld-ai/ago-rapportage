import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import chatHandler from './api/chat';

// Laat /api/chat ook lokaal werken met `npm run dev` (op Vercel draait api/chat.ts zelf).
const lokaleApi = (): Plugin => ({
  name: 'lokale-api-chat',
  configureServer(server) {
    server.middlewares.use('/api/chat', (req, res) => {
      let ruw = '';
      req.on('data', (chunk) => (ruw += chunk));
      req.on('end', async () => {
        let body: unknown = {};
        try { body = JSON.parse(ruw || '{}'); } catch { /* leeg laten */ }
        const antwoord = Object.assign(res, {
          status(code: number) { res.statusCode = code; return antwoord; },
          json(data: unknown) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          },
        });
        await chatHandler({ method: req.method, body }, antwoord);
      });
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  if (env.GEMINI_MODEL) process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react(), lokaleApi()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
