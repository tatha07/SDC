import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import joinHandler from './api/join.js';

function createApiMiddleware() {
  return async (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname !== '/api/join') {
      return next();
    }

    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks).toString('utf8');

    const wrappedReq = Object.assign(req, { body: rawBody });
    const wrappedRes = {
      setHeader: (name, value) => res.setHeader(name, value),
      status: (code) => {
        res.statusCode = code;
        return wrappedRes;
      },
      json: (payload) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(payload));
        return wrappedRes;
      },
    };

    try {
      await joinHandler(wrappedReq, wrappedRes);
    } catch (err) {
      console.error('[api/join] unhandled error:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Internal server error.' }));
      }
    }
  };
}

function apiPlugin() {
  return {
    name: 'sdc-api-middleware',
    configureServer(server) {
      server.middlewares.use(createApiMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createApiMiddleware());
    },
  };
}

export default defineConfig({
  plugins: [react(), apiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
