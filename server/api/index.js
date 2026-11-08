import express, { Router } from 'express';
import { db, STATE_KEYS, nextId } from '../db.js';
import { collectionRouter, HttpError } from '../lib/crud.js';

const WORKSPACE_COLLECTIONS = [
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

function createAuthRouter() {
  const router = Router();

  const DEMO_ACCOUNTS = [
    {
      role: 'Perusahaan',
      name: 'Bambang Sudiro',
      email: 'bambang@pertiwi.co.id',
      org: 'PT Pertiwi Nusantara Tbk',
      password: 'password123',
      description: 'Sponsor CSR, Kelola Anggaran & Pantau Kolaborasi',
      badgeClass: 'badge-green',
      icon: 'fa-building',
    },
    {
      role: 'Mitra',
      name: 'Siti Rahmawati, S.Hut',
      email: 'siti@hutanlestari.org',
      org: 'Yayasan Hutan Lestari',
      password: 'password123',
      description: 'Mitra Pelaksana, Unggah Laporan Progres & Kelola Tim',
      badgeClass: 'badge-green',
      icon: 'fa-handshake',
    },
    {
      role: 'Admin',
      name: 'Super Admin Co-Care',
      email: 'admin@cocare.id',
      org: 'Co-Care Platform Governance',
      password: 'password123',
      description: 'Verifikasi Dokumen Legal, Moderasi & Audit Trail',
      badgeClass: 'badge-sand',
      icon: 'fa-shield-halved',
    },
    {
      role: 'Pengunjung',
      name: 'Rizky Ramadhan (Publik)',
      email: 'pengunjung@demo.id',
      org: 'Masyarakat Umum',
      password: 'password123',
      description: 'Akses Publik, Jelajahi Katalog Program & Mitra',
      badgeClass: 'badge-sand',
      icon: 'fa-user',
    },
  ];

  router.get('/demo-accounts', (req, res) => {
    res.json(DEMO_ACCOUNTS);
  });

  router.post('/login', (req, res) => {
    const { email, password, role } = req.body ?? {};

    if (!email || !String(email).trim()) {
      throw new HttpError(400, 'Email wajib diisi.');
    }
    if (!password || !String(password).trim()) {
      throw new HttpError(400, 'Password wajib diisi.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const users = db.data.users || [];
    const user = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      throw new HttpError(401, 'Email tidak terdaftar dalam direktori akun Co-Care.');
    }

    if (user.status !== 'Aktif') {
      throw new HttpError(
        403,
        `Akun Anda saat ini berstatus '${user.status}'. Hanya akun aktif yang dapat masuk ke platform.`
      );
    }

    if (role && role !== 'Semua' && user.role.toLowerCase() !== role.toLowerCase()) {
      throw new HttpError(
        400,
        `Akun '${user.name}' terdaftar sebagai role '${user.role}', tidak sesuai dengan role yang dipilih '${role}'.`
      );
    }

    const expectedPassword = user.password || 'password123';
    if (String(password).trim() !== expectedPassword) {
      throw new HttpError(401, 'Password yang Anda masukkan salah.');
    }

    const token = `cocare_token_${user.id}_${Date.now()}`;
    res.json({
      success: true,
      message: `Login berhasil. Selamat datang, ${user.name}!`,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org: user.org,
        status: user.status,
      },
    });
  });

  router.get('/me', (req, res) => {
    const authHeader = req.headers.authorization;
    const emailHeader = req.headers['x-user-email'];

    if (!authHeader && !emailHeader) {
      return res.status(401).json({ error: 'Sesi belum terautentikasi' });
    }

    const users = db.data.users || [];
    let user = null;

    if (emailHeader) {
      user = users.find((u) => u.email.toLowerCase() === emailHeader.toLowerCase());
    } else if (authHeader && authHeader.startsWith('Bearer cocare_token_')) {
      const parts = authHeader.replace('Bearer ', '').split('_');
      const userId = parts[2];
      user = users.find((u) => String(u.id) === String(userId));
    }

    if (!user) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org: user.org,
        status: user.status,
      },
    });
  });

  router.post('/logout', (req, res) => {
    res.json({ success: true, message: 'Logout berhasil. Sesi telah diakhiri.' });
  });

  return router;
}

function createWorkspaceMembersRouter() {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(db.data.workspaceData?.members || []);
  });

  router.get('/:id', (req, res) => {
    const list = db.data.workspaceData?.members || [];
    const item = list.find((m) => String(m.id) === String(req.params.id));
    if (!item) throw new HttpError(404, `Anggota dengan id ${req.params.id} tidak ditemukan`);
    res.json(item);
  });

  // POST /api/workspace/members (PBI-11: Add project member)
  router.post('/', (req, res) => {
    // 1. Role permission check (Only Perusahaan, Mitra, and Admin can manage project members)
    const requesterRole = req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
    const allowedRoles = ['Perusahaan', 'Mitra', 'Admin'];
    if (requesterRole && !allowedRoles.includes(requesterRole)) {
      throw new HttpError(403, 'Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat menambahkan anggota.');
    }

    // 2. Validate input fields
    const { email, role, name, org } = req.body ?? {};
    if (!email || !String(email).trim()) {
      throw new HttpError(400, 'Email anggota wajib diisi.');
    }
    if (!role || !String(role).trim()) {
      throw new HttpError(400, 'Peran (role) anggota dalam proyek wajib ditentukan.');
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    // 3. Registered user check: must be a registered account in system
    const registeredUsers = db.data.users || [];
    const user = registeredUsers.find((u) => u.email && u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      throw new HttpError(400, `Pengguna dengan email "${email}" tidak terdaftar dalam sistem Co-Care.`);
    }

    // 4. Account validity / status check: only active accounts can be added
    if (user.status !== 'Aktif') {
      throw new HttpError(400, `Akun pengguna "${user.name}" (${user.email}) belum aktif (status: ${user.status}). Hanya akun aktif yang dapat ditambahkan.`);
    }

    // 5. Duplicate membership check in the workspace
    const membersList = db.data.workspaceData?.members || [];
    const isDuplicate = membersList.some(
      (m) => m.email && m.email.toLowerCase() === normalizedEmail,
    );
    if (isDuplicate) {
      throw new HttpError(409, `Pengguna "${user.name}" (${user.email}) sudah menjadi anggota dalam workspace proyek ini.`);
    }

    // 6. Save member relation to workspace
    const created = db.update((d) => {
      const list = d.workspaceData.members;
      const newMember = {
        id: nextId(list),
        userId: user.id,
        name: (name && String(name).trim()) || user.name,
        role: String(role).trim(),
        org: (org && String(org).trim()) || user.org,
        email: user.email,
        joinedAt: new Date().toISOString(),
      };
      list.push(newMember);
      return newMember;
    });

    res.status(201).json(created);
  });

  const patch = (req, res) => {
    const updated = db.update((d) => {
      const list = d.workspaceData.members;
      const item = list.find((m) => String(m.id) === String(req.params.id));
      if (!item) throw new HttpError(404, `Anggota dengan id ${req.params.id} tidak ditemukan`);
      Object.assign(item, req.body, { id: item.id });
      return item;
    });
    res.json(updated);
  };
  router.put('/:id', patch);
  router.patch('/:id', patch);

  router.delete('/:id', (req, res) => {
    db.update((d) => {
      const list = d.workspaceData.members;
      const idx = list.findIndex((m) => String(m.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Anggota dengan id ${req.params.id} tidak ditemukan`);
      list.splice(idx, 1);
    });
    res.status(204).end();
  });

  return router;
}

function createMatchingCriteriaRouter() {
  const router = Router();

  function resolveAuthUser(req) {
    const authHeader = req.headers.authorization;
    const emailHeader = req.headers['x-user-email'] || req.body?.userEmail || req.query?.userEmail;
    const roleHeader = req.headers['x-user-role'] || req.body?.userRole || req.query?.userRole;

    const users = db.data.users || [];
    let user = null;

    if (authHeader && authHeader.startsWith('Bearer cocare_token_')) {
      const parts = authHeader.replace('Bearer ', '').split('_');
      const userId = parts[2];
      user = users.find((u) => String(u.id) === String(userId));
    } else if (emailHeader) {
      user = users.find((u) => u.email?.toLowerCase() === String(emailHeader).trim().toLowerCase());
    }

    return { user, role: user?.role || roleHeader, email: user?.email || emailHeader };
  }

  router.get('/', (req, res) => {
    let list = db.data.matchingCriteria || [];
    const { userId, userEmail } = req.query ?? {};
    if (userId) {
      list = list.filter((item) => String(item.userId) === String(userId));
    }
    if (userEmail) {
      const email = String(userEmail).toLowerCase();
      list = list.filter((item) => item.userEmail?.toLowerCase() === email);
    }
    res.json(list);
  });

  router.get('/:id', (req, res) => {
    const list = db.data.matchingCriteria || [];
    const item = list.find((m) => String(m.id) === String(req.params.id));
    if (!item) throw new HttpError(404, `Kriteria matching dengan id ${req.params.id} tidak ditemukan`);
    res.json(item);
  });

  // POST /api/matching-criteria (PBI-07: Save matching criteria)
  router.post('/', (req, res) => {
    const { user, role } = resolveAuthUser(req);

    // 1. Auth check
    if (!role && !user) {
      throw new HttpError(401, 'Autentikasi diperlukan: Silakan masuk sebagai akun Perusahaan.');
    }

    // 2. Role authorization (Only Perusahaan or Admin)
    const allowedRoles = ['Perusahaan', 'Admin'];
    if (!allowedRoles.includes(role)) {
      throw new HttpError(
        403,
        `Akses ditolak: Hanya pengguna dengan peran Perusahaan yang berwenang menetapkan dan menyimpan kriteria matching (Peran Anda: ${role || 'Pengunjung'}).`
      );
    }

    // 3. Status check if user account is found
    if (user && user.status !== 'Aktif') {
      throw new HttpError(
        403,
        `Akses ditolak: Akun perusahaan Anda berstatus '${user.status}'. Hanya akun yang berstatus Aktif yang dapat menyimpan kriteria matching.`
      );
    }

    // 4. Validate input fields
    const {
      title,
      sdgs,
      locations,
      location,
      budgetMin,
      budgetMax,
      category,
      notes,
    } = req.body ?? {};

    // Validate SDGs
    let parsedSdgs = [];
    if (Array.isArray(sdgs)) {
      parsedSdgs = sdgs.filter((s) => Boolean(s && String(s).trim()));
    } else if (typeof sdgs === 'string' && sdgs.trim()) {
      parsedSdgs = [sdgs.trim()];
    }

    if (parsedSdgs.length === 0) {
      throw new HttpError(400, 'Pilihan SDGs wajib dipilih minimal 1.');
    }

    // Validate Location
    let parsedLocations = [];
    if (Array.isArray(locations)) {
      parsedLocations = locations.filter((l) => Boolean(l && String(l).trim()));
    } else if (typeof locations === 'string' && locations.trim()) {
      parsedLocations = locations.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (typeof location === 'string' && location.trim()) {
      parsedLocations = location.split(',').map((s) => s.trim()).filter(Boolean);
    }

    if (parsedLocations.length === 0) {
      throw new HttpError(400, 'Lokasi target kolaborasi wajib diisi.');
    }

    const locationStr = (location && String(location).trim()) || parsedLocations.join(', ');

    // Validate Budget
    const numBudgetMin = Number(budgetMin);
    const numBudgetMax = Number(budgetMax);

    if (isNaN(numBudgetMin) || numBudgetMin < 0) {
      throw new HttpError(400, 'Anggaran minimum harus berupa angka positif atau 0.');
    }

    if (isNaN(numBudgetMax) || numBudgetMax <= 0) {
      throw new HttpError(400, 'Anggaran maksimum harus berupa angka yang lebih besar dari 0.');
    }

    if (numBudgetMin > numBudgetMax) {
      throw new HttpError(400, 'Rentang anggaran tidak valid: Anggaran minimum tidak boleh melebihi anggaran maksimum.');
    }

    // Format budget
    const budgetFormatted = `Rp ${numBudgetMin.toLocaleString('id-ID')} - Rp ${numBudgetMax.toLocaleString('id-ID')}`;

    // Resolve company and user details
    const resolvedUser = user || (db.data.users || []).find((u) => u.role === 'Perusahaan' && u.status === 'Aktif');
    const companyName = resolvedUser?.org || req.body?.companyName || 'PT Pertiwi Nusantara';
    const userId = resolvedUser?.id || req.body?.userId || 1;
    const userEmail = resolvedUser?.email || req.body?.userEmail || 'bambang@pertiwi.co.id';

    const newCriteria = db.update((d) => {
      d.matchingCriteria = d.matchingCriteria || [];
      const item = {
        id: nextId(d.matchingCriteria),
        companyName,
        userId,
        userEmail,
        title: (title && String(title).trim()) || `Kriteria Matching ${parsedSdgs[0] || 'CSR'}`,
        sdgs: parsedSdgs,
        locations: parsedLocations,
        location: locationStr,
        budgetMin: numBudgetMin,
        budgetMax: numBudgetMax,
        budgetFormatted,
        category: (category && String(category).trim()) || parsedSdgs[0]?.split('-')?.[1]?.trim() || 'Umum',
        notes: (notes && String(notes).trim()) || '',
        createdAt: new Date().toISOString(),
      };
      d.matchingCriteria.unshift(item);
      return item;
    });

    res.status(201).json(newCriteria);
  });

  router.delete('/:id', (req, res) => {
    db.update((d) => {
      const list = d.matchingCriteria || [];
      const idx = list.findIndex((m) => String(m.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Kriteria matching dengan id ${req.params.id} tidak ditemukan`);
      list.splice(idx, 1);
    });
    res.status(204).end();
  });

  return router;
}

export function createApiRouter() {
  const api = Router();
  api.use(express.json({ limit: '5mb' }));

  api.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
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

  // --- PBI-11: Workspace Members & Roles ---
  api.use('/workspace/members', createWorkspaceMembersRouter());

  for (const name of WORKSPACE_COLLECTIONS) {
    api.use(`/workspace/${name}`, collectionRouter((d) => d.workspaceData[name]));
  }

  // --- PBI-07: Matching Criteria ---
  api.use('/matching-criteria', createMatchingCriteriaRouter());

  // --- Authentication System ---
  api.use('/auth', createAuthRouter());

  // --- Registered Users Collection ---
  api.use('/users', collectionRouter((d) => d.users));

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
