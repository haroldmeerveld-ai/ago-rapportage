import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import chatHandler from './api/chat';
import transcribeHandler from './api/transcribe';

// Laat /api/chat en /api/transcribe ook lokaal werken met `npm run dev` (op Vercel draaien de api-bestanden zelf).
const lokaleApi = (): Plugin => ({
  name: 'lokale-api',
  configureServer(server) {
    const routes: Record<string, (req: Request) => Promise<Response>> = {
      '/api/chat': chatHandler,
      '/api/transcribe': transcribeHandler,
    };
    for (const [pad, handler] of Object.entries(routes)) {
      server.middlewares.use(pad, (req, res) => {
        const delen: Buffer[] = [];
        req.on('data', (chunk) => delen.push(chunk));
        req.on('end', async () => {
          const antwoord = await handler(
            new Request('http://localhost' + pad, {
              method: req.method,
              headers: { 'Content-Type': String(req.headers['content-type'] || 'application/json') },
              body: req.method === 'POST' ? Buffer.concat(delen) : undefined,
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
    }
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
