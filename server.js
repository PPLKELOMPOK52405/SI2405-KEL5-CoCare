import 'dotenv/config';
import express from 'express';
import csrProfileRouter from './server/api/csrProfile.js'; 
import partnerProfilesRouter from './server/api/partnerProfiles.js';
import progressReportsRouter from './server/api/progressReports.js';
import impactMetricsRouter from './server/api/impactMetrics.js';
import { testConnection } from './server/lib/mysql.js';

const prod = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
process.env.NODE_ENV = prod ? 'production' : 'development';

// Imported after NODE_ENV is set so Next.js picks the right mode.
const { default: next } = await import('next');
const { createApiRouter } = await import('./server/api/index.js');

const port = Number(process.env.PORT) || 3000;
const app = next({ dev: !prod });
const handle = app.getRequestHandler();

await app.prepare();

const server = express();
server.disable('x-powered-by');

// Middleware untuk parsing JSON (Biar backend bisa baca req.body)
server.use(express.json()); // 

server.use('/api', csrProfileRouter);
server.use('/api/partner-profiles', partnerProfilesRouter);
server.use('/api/workspace/progressReports', progressReportsRouter);
server.use('/api/workspace/impactMetrics', impactMetricsRouter);
server.use('/api', createApiRouter());
 

// Everything that isn't /api goes to Next.js (pages, /_next assets, /public files).
server.all('/{*splat}', (req, res) => handle(req, res));

// Server entry point for Next.js + Express
server.listen(port, async () => {
  console.log(`> Co-Care berjalan di http://localhost:${port} (${process.env.NODE_ENV})`);
  console.log(`> API tersedia di http://localhost:${port}/api`);
  await testConnection();
});
