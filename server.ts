import express from 'express';
import http from 'http';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { ENV } from './server/src/config/env.js';
import { initDatabase, isUsingMySQL } from './server/src/config/database.js';
import { ensureKeysExist } from './scripts/generate_keys.js';

import authRoutes from './server/src/routes/authRoutes.js';
import reportRoutes from './server/src/routes/reportRoutes.js';
import sharingRoutes from './server/src/routes/sharingRoutes.js';
import adminRoutes from './server/src/routes/adminRoutes.js';
import tamperingRoutes from './server/src/routes/tamperingRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log('------------------------------------------------------------');
  console.log(' MedCrypt EHR - Secure Medical Report Sharing & Verification');
  console.log(' Academic Cryptography & Network Security Prototype');
  console.log('------------------------------------------------------------');

  // 1. Ensure KMS RSA Master Keys exist
  ensureKeysExist();

  // 2. Initialize Database (MySQL or fallback Embedded Relational Store)
  await initDatabase();

  const app = express();
  const server = http.createServer(app);

  // Trust first proxy in containerized / reverse proxy environments (e.g. Cloud Run, GFE)
  app.set('trust proxy', 1);

  // Security middlewares
  app.use(
    helmet({
      contentSecurityPolicy: false, // Permit Vite dev scripts
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/sharing', sharingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/tampering', tamperingRoutes);

  // Health and System Info endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'HEALTHY',
      service: 'MedCrypt EHR Cryptographic Server',
      timestamp: new Date().toISOString(),
      database: isUsingMySQL() ? 'MySQL 8.0 Live' : 'Embedded Relational SQL (Dual-Mode Active)',
      crypto: {
        file_encryption: 'AES-256-GCM (Authenticated Encryption)',
        key_protection: 'RSA-OAEP-2048 with SHA-256 (Envelope Encryption)',
        integrity_verification: 'SHA-256 Cryptographic Hash',
        metadata_authentication: 'HMAC-SHA-256 (Constant-Time Verification)',
      },
    });
  });

  // Mount Vite or static dist
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Dev] Vite middleware mounted for React SPA');
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    console.log('[Prod] Serving production static assets from dist/');
  }

  const PORT = ENV.PORT || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[MedCrypt] Server actively listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[MedCrypt] Fatal startup error:', err);
  process.exit(1);
});
