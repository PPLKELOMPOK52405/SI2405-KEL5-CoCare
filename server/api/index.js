import express, { Router } from 'express';
import { db, STATE_KEYS } from '../db.js';
import { collectionRouter, HttpError } from '../lib/crud.js';
import pool from '../lib/mysql.js';

const WORKSPACE_COLLECTIONS = [
  'members', // PBI-11
  'documents', // PBI-12
  'meetings', // PBI-13
  'messages', // PBI-14
  'tasks', // PBI-15
  'budgetItems', // PBI-16
  'disbursements', // PBI-17
  'proofs', // PBI-18
  'progressReports', // PBI-19
  'impactMetrics', // PBI-20
];

const ADMIN_COLLECTIONS = [
  'verifications', // PBI-26
  'abuseReports', // PBI-23, PBI-24
  'auditLogs', // PBI-27
];

function filterPrograms(list, { q, category, location, status, sort }) {
  let out = list;
  if (q) {
    const needle = String(q).toLowerCase();
    out = out.filter((p) =>
      [p.title, p.partner, p.desc, p.location].some((f) => f?.toLowerCase().includes(needle)),
    );
  }
  if (category) out = out.filter((p) => p.category === category);
  if (status) out = out.filter((p) => p.status === status);
  if (location) {
    const loc = String(location).toLowerCase();
    out = out.filter((p) => p.location?.toLowerCase().includes(loc));
  }
  const sorters = {
    match: (a, b) => b.matchScore - a.matchScore,
    'budget-asc': (a, b) => a.budget - b.budget,
    'budget-desc': (a, b) => b.budget - a.budget,
    beneficiaries: (a, b) => b.beneficiariesCount - a.beneficiariesCount,
  };
  if (sorters[sort]) out = [...out].sort(sorters[sort]);
  return out;
}

export function createApiRouter() {
  const api = Router();
  api.use(express.json({ limit: '5mb' }));

  api.get('/health', async (req, res) => {
    let dbStatus = 'disconnected';
    try {
      const conn = await pool.getConnection();
      conn.release();
      dbStatus = 'connected';
    } catch (err) {
      dbStatus = `error: ${err.message}`;
    }

    res.json({
      status: 'ok',
      uptime: process.uptime(),
      mysql: dbStatus,
    });
  });

  // --- Full state snapshot: the static UI hydrates from here and syncs back ---
  api.get('/state', (req, res) => {
    const data = db.data;
    res.json(Object.fromEntries(STATE_KEYS.map((k) => [k, data[k]])));
  });

  api.put('/state', (req, res) => {
    const incoming = req.body ?? {};
    const keys = STATE_KEYS.filter((k) => k in incoming);
    if (keys.length === 0) throw new HttpError(400, 'Tidak ada data state yang valid');
    db.update((data) => {
      for (const k of keys) data[k] = incoming[k];
    });
    res.json({ saved: keys });
  });

  api.post('/state/reset', (req, res) => {
    db.reset();
    res.json({ reset: true });
  });

  // --- PBI-05/06/07: programs ---
  api.use('/programs', collectionRouter((d) => d.programs, { filter: filterPrograms }));

  // --- PBI-01/02/04: partner organisations ---
  api.use('/partners', collectionRouter((d) => d.partners));

  // --- PBI-08: shortlist ---
  api.get('/shortlist', (req, res) => {
    const { programs, savedProgramIds } = db.data;
    res.json(programs.filter((p) => savedProgramIds.includes(p.id)));
  });
  api.post('/shortlist', (req, res) => {
    const programId = Number(req.body?.programId);
    if (!db.data.programs.some((p) => p.id === programId)) {
      throw new HttpError(404, 'Program tidak ditemukan');
    }
    const ids = db.update((d) => {
      if (!d.savedProgramIds.includes(programId)) d.savedProgramIds.push(programId);
      return d.savedProgramIds;
    });
    res.status(201).json(ids);
  });
  api.delete('/shortlist/:programId', (req, res) => {
    const programId = Number(req.params.programId);
    const ids = db.update((d) => {
      d.savedProgramIds = d.savedProgramIds.filter((id) => id !== programId);
      return d.savedProgramIds;
    });
    res.json(ids);
  });

  // --- PBI-09: interests & mutual match ---
  api.use('/interests', collectionRouter((d) => d.interests));

  // --- PBI-10..20: collaboration workspace ---
  api.get('/workspace', (req, res) => res.json(db.data.workspaceData));
  api.patch('/workspace', (req, res) => {
    const ws = db.update((d) => {
      const { projectName, company, partner, progressPercent, status } = req.body ?? {};
      Object.assign(
        d.workspaceData,
        Object.fromEntries(
          Object.entries({ projectName, company, partner, progressPercent, status }).filter(
            ([, v]) => v !== undefined,
          ),
        ),
      );
      return d.workspaceData;
    });
    res.json(ws);
  });
  for (const name of WORKSPACE_COLLECTIONS) {
    api.use(`/workspace/${name}`, collectionRouter((d) => d.workspaceData[name]));
  }

  // --- PBI-21..28: admin ---
  for (const name of ADMIN_COLLECTIONS) {
    api.use(`/admin/${name}`, collectionRouter((d) => d.adminData[name]));
  }
  api.get('/admin/config', (req, res) => res.json(db.data.adminData.systemConfig));
  api.patch('/admin/config', (req, res) => {
    const cfg = db.update((d) => Object.assign(d.adminData.systemConfig, req.body ?? {}));
    res.json(cfg);
  });
  api.get('/admin/backup', (req, res) => {
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="cocare-backup-${stamp}.json"`);
    res.json(db.data);
  });

  api.use((req, res) => {
    res.status(404).json({ error: `Endpoint ${req.method} ${req.originalUrl} tidak ada` });
  });

  // eslint-disable-next-line no-unused-vars
  api.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: err.message || 'Terjadi kesalahan server' });
  });

  return api;
}
