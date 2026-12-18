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
        const antwoord = await chatHandler(
          new Request('http://localhost/api/chat', {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: req.method === 'POST' ? ruw : undefined,
          })
        );
        res.statusCode = antwoord.status;
        antwoord.headers.forEach((v, k) => res.setHeader(k, v));
        if (!antwoord.body) return res.end();
        const reader = antwoord.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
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
