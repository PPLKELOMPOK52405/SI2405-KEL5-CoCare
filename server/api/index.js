import express, { Router } from 'express';
import { db, STATE_KEYS, nextId } from '../db.js';
import { collectionRouter, HttpError } from '../lib/crud.js';
import { createPartnersRouter } from './partners.js';
import { createWorkspaceTasksRouter } from './tasks.js';
import { createWorkspaceBudgetRouter } from './budget.js';
import { createInterestRouter } from './interests.js';
import { createWorkspaceDisbursementsRouter } from './disbursements.js';
import { createWorkspaceExpensesRouter } from './expenses.js';
import { createWorkspaceRouter } from './workspaces.js';
import { createProgramsMysqlRouter } from './programs-mysql.js';
import { createTrustSafetyReportsRouter } from './trustSafetyReports.js';
import { createModerationCasesRouter } from './moderationCases.js';
import { createAdminUsersRouter, sanitizeUser } from './adminUsers.js';
import { createOrganizationVerificationsRouter } from './organizationVerifications.js';
import { createReportReviewRouter } from './reportReviews.js';
import { createEsgReportsRouter } from './esgReports.js';
import {
  authenticateRequest,
  issueSession,
  publicUser,
  requireAuth,
  requireRoles,
  revokeSession,
} from '../lib/auth.js';

const WORKSPACE_COLLECTIONS = [
  'documents', // PBI-12
  'meetings', // PBI-13
  'messages', // PBI-14
  // 'tasks' - handled by custom router (PBI-15)
  // 'budgetItems' - handled by custom router (PBI-16)
  // 'disbursements' - handled by custom router (PBI-17)
  'proofs', // PBI-18
  'progressReports', // PBI-19
  'impactMetrics', // PBI-20
];

const ADMIN_COLLECTIONS = [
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

    const session = issueSession(user.id);
    res.json({
      success: true,
      message: `Login berhasil. Selamat datang, ${user.name}!`,
      token: session.token,
      expiresAt: session.expiresAt,
      user: publicUser(user),
    });
  });

  router.post('/register', (req, res) => {
    const { name, email, password, role, org, phone } = req.body ?? {};

    if (!name || !String(name).trim()) {
      throw new HttpError(400, 'Nama lengkap penanggung jawab wajib diisi.');
    }
    if (!email || !String(email).trim()) {
      throw new HttpError(400, 'Email resmi wajib diisi.');
    }
    if (!password || String(password).trim().length < 6) {
      throw new HttpError(400, 'Password wajib diisi minimal 6 karakter.');
    }
    const cleanRole = String(role || 'Perusahaan').trim();
    if (!['Perusahaan', 'Mitra'].includes(cleanRole)) {
      throw new HttpError(400, 'Role registrasi hanya diperbolehkan untuk Perusahaan atau Mitra.');
    }
    if (!org || !String(org).trim()) {
      throw new HttpError(400, 'Nama perusahaan atau organisasi pelaksana wajib diisi.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new HttpError(400, 'Format email tidak valid.');
    }

    const users = db.data.users || [];
    const existing = users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new HttpError(409, `Email '${cleanEmail}' sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.`);
    }

    const newUser = db.update((d) => {
      const list = d.users;
      const created = {
        id: nextId(list),
        name: String(name).trim(),
        email: cleanEmail,
        password: String(password).trim(),
        role: cleanRole,
        org: String(org).trim(),
        phone: phone ? String(phone).trim() : '',
        status: 'Aktif',
        createdAt: new Date().toISOString(),
      };
      list.push(created);
      return created;
    });

    const session = issueSession(newUser.id);
    res.status(201).json({
      success: true,
      message: `Pendaftaran berhasil! Selamat datang di platform Co-Care, ${newUser.name}.`,
      token: session.token,
      expiresAt: session.expiresAt,
      user: publicUser(newUser),
    });
  });

  router.get('/me', (req, res) => {
    const user = authenticateRequest(req);
    res.json({ user: publicUser(user) });
  });

  router.post('/logout', (req, res) => {
    revokeSession(req);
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

  // PUT/PATCH /api/workspace/members/:id (PBI-11 AC-3: Update member role based on permission matrix)
  const updateMember = (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
    const allowedRoles = ['Perusahaan', 'Mitra', 'Admin'];

    if (requesterRole && !allowedRoles.includes(requesterRole)) {
      throw new HttpError(403, 'Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengubah peran anggota.');
    }

    const { role } = req.body ?? {};
    if (!role || !String(role).trim()) {
      throw new HttpError(400, 'Peran (role) baru wajib ditentukan.');
    }

    const VALID_ROLES = [
      'Project Sponsor',
      'Field Project Lead',
      'CSR Finance PIC',
      'M&E Specialist',
      'Project Coordinator',
      'Field Officer',
      'ESG Reporting Specialist',
    ];
    if (!VALID_ROLES.includes(String(role).trim())) {
      throw new HttpError(400, `Peran "${role}" tidak valid. Pilih dari matriks peran yang tersedia.`);
    }

    const updated = db.update((d) => {
      const list = d.workspaceData.members;
      const item = list.find((m) => String(m.id) === String(req.params.id));
      if (!item) throw new HttpError(404, `Anggota dengan id ${req.params.id} tidak ditemukan`);

      // Business rule: If target is the last primary project lead/sponsor, prevent changing them into a non-lead role if needed
      const primaryLeadRoles = ['Project Sponsor', 'Field Project Lead'];
      if (primaryLeadRoles.includes(item.role) && !primaryLeadRoles.includes(String(role).trim())) {
        const remainingLeads = list.filter(
          (m) => String(m.id) !== String(item.id) && primaryLeadRoles.includes(m.role)
        );
        if (remainingLeads.length === 0) {
          throw new HttpError(
            400,
            `Tidak dapat mengubah peran "${item.name}". Proyek wajib memiliki minimal satu pengelola utama (${primaryLeadRoles.join(' / ')}).`
          );
        }
      }

      item.role = String(role).trim();
      if (req.body.org) item.org = String(req.body.org).trim();
      return item;
    });

    res.json(updated);
  };
  router.put('/:id', updateMember);
  router.patch('/:id', updateMember);

  // DELETE /api/workspace/members/:id (PBI-11 AC-4: Remove member & prevent deleting last project lead)
  router.delete('/:id', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.query?.role;
    const allowedRoles = ['Perusahaan', 'Mitra', 'Admin'];

    if (requesterRole && !allowedRoles.includes(requesterRole)) {
      throw new HttpError(403, 'Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengeluarkan anggota.');
    }

    db.update((d) => {
      const list = d.workspaceData.members;
      const idx = list.findIndex((m) => String(m.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Anggota dengan id ${req.params.id} tidak ditemukan`);

      const targetMember = list[idx];

      // Rule AC-4: Prevent deleting the last primary manager/lead who is required to manage the project
      const primaryLeadRoles = ['Project Sponsor', 'Field Project Lead'];
      if (primaryLeadRoles.includes(targetMember.role)) {
        const remainingLeads = list.filter(
          (m) => String(m.id) !== String(targetMember.id) && primaryLeadRoles.includes(m.role)
        );
        if (remainingLeads.length === 0) {
          throw new HttpError(
            400,
            `Sistem mencegah pengeluaran anggota: "${targetMember.name}" adalah satu-satunya pengelola proyek tersisa (${targetMember.role}). Workspace wajib memiliki minimal satu pengelola proyek aktif.`
          );
        }
      }

      // Also prevent deleting if total active members is 1
      if (list.length <= 1) {
        throw new HttpError(400, 'Sistem mencegah pengeluaran anggota: Proyek wajib memiliki minimal satu anggota aktif.');
      }

      list.splice(idx, 1);
    });

    res.status(200).json({ success: true, message: 'Anggota berhasil dikeluarkan dari proyek.' });
  });

  return router;
}

// --- PBI-12: Dedicated Workspace Documents & MoU Router (AC-1, AC-2, AC-3, AC-4) ---
function createWorkspaceDocumentsRouter() {
  const router = Router();

  // GET /api/workspace/documents - Read documents with optional filter/search (AC-2)
  router.get('/', (req, res) => {
    const { q, category, status } = req.query ?? {};
    let list = db.data.workspaceData.documents || [];

    if (q) {
      const needle = String(q).toLowerCase();
      list = list.filter((d) =>
        [d.name, d.type, d.category, d.docNumber, d.uploadedBy].some((f) =>
          f?.toLowerCase().includes(needle)
        )
      );
    }
    if (category && category !== 'Semua') {
      list = list.filter((d) => d.type === category || d.category === category);
    }
    if (status && status !== 'Semua') {
      list = list.filter((d) => d.status === status);
    }

    res.json(list);
  });

  // GET /api/workspace/documents/:id - Read detail of single document
  router.get('/:id', (req, res) => {
    const list = db.data.workspaceData.documents || [];
    const doc = list.find((d) => String(d.id) === String(req.params.id));
    if (!doc) throw new HttpError(404, `Dokumen dengan id ${req.params.id} tidak ditemukan`);
    res.json(doc);
  });

  // GET /api/workspace/documents/:id/versions - Trace version history & audit trail (AC-3, AC-4)
  router.get('/:id/versions', (req, res) => {
    const list = db.data.workspaceData.documents || [];
    const doc = list.find((d) => String(d.id) === String(req.params.id));
    if (!doc) throw new HttpError(404, `Dokumen dengan id ${req.params.id} tidak ditemukan`);
    res.json({
      id: doc.id,
      name: doc.name,
      currentVersion: doc.version || 'v1.0',
      status: doc.status,
      history: doc.versionHistory || [],
      auditTrail: doc.auditTrail || [],
    });
  });

  // POST /api/workspace/documents - Upload document (AC-1)
  router.post('/', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
    if (requesterRole === 'Pengunjung') {
      throw new HttpError(403, 'Akses ditolak: Hanya anggota proyek berwenang (Perusahaan/Mitra) atau Admin yang dapat mengunggah dokumen.');
    }

    const { name, type, category, docNumber, size, sizeBytes, uploadedBy, description } = req.body ?? {};

    if (!name || !String(name).trim()) {
      throw new HttpError(400, 'Nama dokumen kerja sama/MoU wajib diisi.');
    }

    const cleanName = String(name).trim();

    // Validasi format file (hanya .pdf dan .docx diizinkan)
    const ext = cleanName.split('.').pop()?.toLowerCase();
    const allowedExts = ['pdf', 'docx', 'doc'];
    if (ext && !allowedExts.includes(ext)) {
      throw new HttpError(400, 'Format file tidak diizinkan! Hanya file dokumen (.pdf, .docx) yang diterima.');
    }

    // Validasi ukuran batas maksimum 10MB (BVA test)
    const maxBytes = 10 * 1024 * 1024;
    if (sizeBytes && Number(sizeBytes) > maxBytes) {
      throw new HttpError(400, 'Ukuran file melebihi batas maksimum 10MB!');
    }

    const created = db.update((d) => {
      const list = d.workspaceData.documents;
      const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      const docCat = category || type || 'MoU Bersama';
      const uploader = uploadedBy || req.headers['x-user-name'] || 'Bambang Sudiro (PT Pertiwi Nusantara)';
      const docNum = docNumber || `MOU/COCARE/${Date.now().toString().slice(-4)}`;
      const fileName = cleanName.includes('.') ? cleanName : `${cleanName}.pdf`;

      const newDoc = {
        id: nextId(list),
        name: fileName,
        type: docCat,
        category: docCat,
        docNumber: docNum,
        date: today,
        version: 'v1.0',
        status: 'Aktif (E-Signed)',
        uploadedBy: uploader,
        size: size || '2.4 MB',
        description: description || 'Dokumen kerja sama resmi proyek yang diunggah ke workspace.',
        versionHistory: [
          {
            version: 'v1.0',
            date: today,
            uploadedBy: uploader,
            notes: 'Versi awal dokumen kerja sama resmi disetujui dan diunggah.',
            fileName: fileName,
          },
        ],
        auditTrail: [
          {
            action: 'UNGGAH_DOKUMEN',
            actionBy: uploader,
            timestamp: new Date().toISOString(),
            reason: 'Pengunggahan dokumen legalitas/MoU awal proyek ke ruang kolaborasi.',
          },
        ],
      };

      list.push(newDoc);
      return newDoc;
    });

    res.status(201).json(created);
  });

  // PATCH /api/workspace/documents/:id - Update version & metadata (AC-3)
  router.patch('/:id', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
    if (requesterRole === 'Pengunjung') {
      throw new HttpError(403, 'Akses ditolak: Hanya pengelola proyek berwenang yang dapat mengganti versi atau metadata dokumen.');
    }

    const { name, type, category, version, notes, changeNotes, updatedBy, docNumber } = req.body ?? {};

    const updated = db.update((d) => {
      const list = d.workspaceData.documents;
      const item = list.find((doc) => String(doc.id) === String(req.params.id));
      if (!item) throw new HttpError(404, `Dokumen dengan id ${req.params.id} tidak ditemukan`);

      const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      const actor = updatedBy || req.headers['x-user-name'] || 'Pengelola Proyek';
      const newVersion = version ? String(version).trim() : null;

      item.versionHistory = item.versionHistory || [];
      item.auditTrail = item.auditTrail || [];

      // Jika versi diubah, arsipkan versi sebelumnya ke versionHistory
      if (newVersion && newVersion !== item.version) {
        item.versionHistory.unshift({
          version: item.version || 'v1.0',
          date: item.date || today,
          uploadedBy: item.uploadedBy || actor,
          notes: item.lastChangeNotes || 'Versi sebelumnya yang telah diarsipkan.',
          fileName: item.name,
        });

        item.auditTrail.push({
          action: 'PERBARUI_VERSI',
          actionBy: actor,
          timestamp: new Date().toISOString(),
          reason: changeNotes || notes || `Pembaruan versi dokumen dari ${item.version || 'v1.0'} ke ${newVersion}`,
        });

        item.version = newVersion;
        item.lastChangeNotes = changeNotes || notes || `Pembaruan versi ${newVersion}`;
      }

      if (name && String(name).trim()) item.name = String(name).trim();
      if (type || category) {
        item.type = type || category;
        item.category = type || category;
      }
      if (docNumber) item.docNumber = docNumber;
      item.date = today;

      return item;
    });

    res.json(updated);
  });

  // DELETE /api/workspace/documents/:id - Revoke or delete with mandatory audit reason (AC-4)
  router.delete('/:id', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
    if (requesterRole === 'Pengunjung') {
      throw new HttpError(403, 'Akses ditolak: Hanya pihak berwenang yang dapat menghapus atau mencabut dokumen.');
    }

    const reason = req.body?.reason || req.query?.reason;
    if (!reason || !String(reason).trim()) {
      throw new HttpError(400, 'Alasan pencabutan atau penandaan tidak berlaku wajib diisi untuk jejak audit.');
    }

    const isPermanent = req.query?.permanent === 'true' || req.body?.permanent === true;
    const actor = req.body?.revokedBy || req.headers['x-user-name'] || 'Pengelola Proyek';

    let resultDoc = null;

    db.update((d) => {
      const list = d.workspaceData.documents;
      const idx = list.findIndex((doc) => String(doc.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Dokumen dengan id ${req.params.id} tidak ditemukan`);

      const target = list[idx];
      target.auditTrail = target.auditTrail || [];

      target.auditTrail.push({
        action: 'PENCABUTAN_DOKUMEN',
        actionBy: actor,
        timestamp: new Date().toISOString(),
        reason: String(reason).trim(),
      });

      if (isPermanent) {
        list.splice(idx, 1);
        resultDoc = { deleted: true, id: req.params.id };
      } else {
        target.status = 'Tidak Berlaku (Dicabut)';
        target.revokedReason = String(reason).trim();
        target.revokedAt = new Date().toISOString();
        target.revokedBy = actor;
        resultDoc = target;
      }
    });

    res.json({
      success: true,
      message: 'Dokumen berhasil dicabut dan dicatat ke dalam audit trail legalitas proyek.',
      document: resultDoc,
    });
  });

  return router;
}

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
  } else if (roleHeader) {
    user = users.find((u) => u.role === roleHeader);
  }

  const role = user?.role || roleHeader;
  const email = emailHeader || user?.email;
  const userId = user?.id || null;

  return { user, role, email, userId };
}

function calculateProgramMatch(program, criteriaList = [], partner = null) {
  let score = 60;
  const reasons = [];

  const isVerified = Boolean(program.verified || partner?.verified);
  if (isVerified) {
    score += 10;
    reasons.push('Mitra pengelola telah diverifikasi resmi oleh Governance Co-Care.');
  }

  if (program.status === 'Membuka Mitra') {
    score += 8;
    reasons.push('Program sedang aktif membuka peluang kemitraan CSR.');
  } else if (program.status === 'Sedang Berjalan') {
    score += 6;
    reasons.push('Program sedang aktif berjalan dengan dampak terukur di lapangan.');
  }

  // Inter-PBI Integration: Use CSR Profile (PBI-03) if explicit criteriaList is not provided
  let activeCriteria = Array.isArray(criteriaList) && criteriaList.length > 0 ? criteriaList : [];
  if (activeCriteria.length === 0 && db.data.csrProfile) {
    const cp = db.data.csrProfile;
    const sdgStr = String(cp.pilarSdgs || cp.temaSDGs || '');
    const locStr = String(cp.wilayahPrioritas || '');
    activeCriteria = [{
      sdgs: sdgStr ? [sdgStr] : [],
      locations: locStr ? locStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
    }];
  }

  if (Array.isArray(activeCriteria) && activeCriteria.length > 0) {
    let bestCriterion = activeCriteria[0];
    let maxOverlap = -1;

    for (const c of activeCriteria) {
      let overlap = 0;
      if (Array.isArray(c.sdgs) && Array.isArray(program.sdgs)) {
        const matchingSdgs = program.sdgs.filter((ps) =>
          c.sdgs.some((cs) => {
            const psLower = ps.toLowerCase();
            const csLower = cs.toLowerCase();
            return psLower.includes(csLower) || csLower.includes(psLower);
          })
        );
        overlap += matchingSdgs.length * 15;
      }
      if (Array.isArray(c.locations) && program.location) {
        if (c.locations.some((loc) => program.location.toLowerCase().includes(loc.toLowerCase()))) {
          overlap += 10;
        }
      }
      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        bestCriterion = c;
      }
    }

    // 1. SDG match
    if (Array.isArray(bestCriterion.sdgs) && Array.isArray(program.sdgs)) {
      const matchedSdgs = program.sdgs.filter((ps) =>
        bestCriterion.sdgs.some((cs) => {
          const psLower = ps.toLowerCase();
          const csLower = cs.toLowerCase();
          return psLower.includes(csLower) || csLower.includes(psLower);
        })
      );
      if (matchedSdgs.length > 0) {
        score += Math.min(20, matchedSdgs.length * 10);
        reasons.push(`Fokus SDGs program (${matchedSdgs.join(', ')}) sejalan dengan prioritas CSR perusahaan.`);
      }
    }

    // 2. Location match
    if (Array.isArray(bestCriterion.locations) && program.location) {
      const matchedLocs = bestCriterion.locations.filter((loc) =>
        program.location.toLowerCase().includes(loc.toLowerCase())
      );
      if (matchedLocs.length > 0) {
        score += 12;
        reasons.push(`Wilayah operasional (${program.location}) mencakup target lokasi kolaborasi CSR Anda (${matchedLocs.join(', ')}).`);
      }
    }

    // 3. Budget match
    if (bestCriterion.budgetMin !== undefined && bestCriterion.budgetMax !== undefined && program.budget) {
      if (program.budget >= bestCriterion.budgetMin && program.budget <= bestCriterion.budgetMax) {
        score += 10;
        reasons.push(`Anggaran program (${program.budgetFormatted || 'Rp ' + program.budget.toLocaleString('id-ID')}) berada dalam rentang pagu CSR yang dialokasikan.`);
      } else if (program.budget < bestCriterion.budgetMin) {
        score += 5;
        reasons.push(`Anggaran program sangat efisien di bawah pagu minimum kriteria.`);
      }
    }
  } else {
    if (Array.isArray(program.sdgs) && program.sdgs.length > 0) {
      score += 10;
      reasons.push(`Mendukung target pencapaian SDGs: ${program.sdgs.join(', ')}.`);
    }
    if (program.beneficiaries) {
      score += 8;
      reasons.push(`Target penerima manfaat jelas: ${program.beneficiaries}.`);
    }
  }

  if (reasons.length === 0) {
    reasons.push('Program memenuhi standar tata kelola dan kelayakan kolaborasi CSR Co-Care.');
  }

  const finalScore = Math.min(99, Math.max(65, score));
  return { score: finalScore, reasons };
}

function createMatchingCriteriaRouter() {
  const router = Router();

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

function createShortlistRouter() {
  const router = Router();

  function checkCompanyAuth(req) {
    const { user, role, email, userId } = resolveAuthUser(req);

    if (!role && !user) {
      throw new HttpError(401, 'Autentikasi diperlukan: Silakan masuk sebagai akun Perusahaan.');
    }

    const allowedRoles = ['Perusahaan', 'Admin'];
    if (!allowedRoles.includes(role)) {
      throw new HttpError(
        403,
        `Akses ditolak: Hanya pengguna dengan peran Perusahaan yang berwenang mengakses fitur Shortlist dan Rekomendasi Mitra (Peran Anda: ${role || 'Pengunjung'}).`
      );
    }

    if (user && user.status !== 'Aktif') {
      throw new HttpError(
        403,
        `Akses ditolak: Akun perusahaan Anda berstatus '${user.status}'. Hanya akun yang berstatus Aktif yang dapat menggunakan fitur Shortlist.`
      );
    }

    return { user, role, email, userId };
  }

  // 1. GET /api/shortlist/recommendations (PBI-08: Smart partner & program recommendations)
  router.get('/recommendations', (req, res) => {
    const { user, email, userId } = checkCompanyAuth(req);

    const targetUserId = userId || user?.id || 1;
    const targetEmail = email || user?.email || 'bambang@pertiwi.co.id';

    const companyCriteria = (db.data.matchingCriteria || []).filter(
      (c) =>
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );

    const userShortlists = (db.data.shortlists || []).filter(
      (s) =>
        (targetUserId && s.userId === targetUserId) ||
        (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );
    const shortlistedProgramIds = new Set(userShortlists.map((s) => s.programId));

    // Filter eligible programs according to business rules:
    // Candidate must be active ('Sedang Berjalan' or 'Membuka Mitra') and from verified partner/program,
    // and must have required matching data.
    const eligiblePrograms = (db.data.programs || []).filter((prog) => {
      if (prog.status === 'Selesai' || prog.status === 'Ditutup') return false;
      const partner = (db.data.partners || []).find((p) => p.id === prog.partnerId || p.name === prog.partner);
      const isVerified = Boolean(prog.verified || partner?.verified);
      if (!isVerified) return false;
      if (!prog.sdgs || prog.sdgs.length === 0 || !prog.location || !prog.budget) return false;
      return true;
    });

    const recommendations = eligiblePrograms.map((prog) => {
      const partner = (db.data.partners || []).find((p) => p.id === prog.partnerId || p.name === prog.partner);
      const { score, reasons } = calculateProgramMatch(prog, companyCriteria, partner);
      const existingShortlist = userShortlists.find((s) => s.programId === prog.id);
      return {
        ...prog,
        matchScore: score,
        matchReasons: reasons,
        isShortlisted: shortlistedProgramIds.has(prog.id),
        shortlistId: existingShortlist?.id || null,
        partnerVerified: Boolean(prog.verified || partner?.verified),
      };
    });

    // Sort descending by matchScore
    recommendations.sort((a, b) => b.matchScore - a.matchScore);

    res.json(recommendations);
  });

  // 2. GET /api/shortlist/compare (PBI-08: Compare 2+ candidates side-by-side)
  router.get('/compare', (req, res) => {
    const { user, email, userId } = checkCompanyAuth(req);

    const targetUserId = userId || user?.id || 1;
    const targetEmail = email || user?.email || 'bambang@pertiwi.co.id';

    const idsParam = req.query.ids;
    if (!idsParam || !String(idsParam).trim()) {
      throw new HttpError(400, 'Parameter ids wajib diisi (minimal 2 kandidat untuk dibandingkan). Contoh: ?ids=1,2');
    }

    const rawIds = String(idsParam)
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !isNaN(n));

    if (rawIds.length < 2) {
      throw new HttpError(400, 'Minimal 2 kandidat program diperlukan untuk perbandingan komparatif.');
    }

    const companyCriteria = (db.data.matchingCriteria || []).filter(
      (c) =>
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );

    const userShortlists = (db.data.shortlists || []).filter(
      (s) =>
        (targetUserId && s.userId === targetUserId) ||
        (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );

    const candidates = [];
    for (const rawId of rawIds) {
      let prog = (db.data.programs || []).find((p) => p.id === rawId);
      const shortlistItem = userShortlists.find((s) => s.programId === rawId || s.id === rawId);

      if (!prog && shortlistItem) {
        prog = (db.data.programs || []).find((p) => p.id === shortlistItem.programId);
      }

      if (prog && !candidates.some((c) => c.id === prog.id)) {
        const partner = (db.data.partners || []).find((p) => p.id === prog.partnerId || p.name === prog.partner);
        const { score, reasons } = calculateProgramMatch(prog, companyCriteria, partner);
        candidates.push({
          ...prog,
          programId: prog.id,
          shortlistId: shortlistItem?.id || null,
          shortlistNotes: shortlistItem?.notes || '',
          shortlistOrder: shortlistItem?.order || null,
          matchScore: score,
          matchReasons: reasons,
          partnerVerified: Boolean(prog.verified || partner?.verified),
        });
      }
    }

    if (candidates.length < 2) {
      throw new HttpError(404, 'Kurang dari 2 kandidat valid ditemukan dari parameter yang diberikan.');
    }

    res.json({
      candidates,
      comparedCount: candidates.length,
      comparedAt: new Date().toISOString(),
    });
  });

  // 3. GET /api/shortlist (PBI-08: List company private shortlist)
  router.get('/', (req, res) => {
    const { user, role, email, userId } = checkCompanyAuth(req);

    const targetUserId = req.query.userId ? Number(req.query.userId) : (userId || user?.id || 1);
    const targetEmail = req.query.userEmail || email || user?.email;

    const allShortlists = db.data.shortlists || [];
    const userItems = allShortlists.filter((s) => {
      if (role === 'Admin' && !req.query.userId && !req.query.userEmail) return true;
      return (
        (targetUserId && s.userId === targetUserId) ||
        (targetEmail && s.userEmail?.toLowerCase() === String(targetEmail).toLowerCase())
      );
    });

    userItems.sort((a, b) => (a.order || 0) - (b.order || 0) || new Date(a.createdAt) - new Date(b.createdAt));

    const companyCriteria = (db.data.matchingCriteria || []).filter(
      (c) =>
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.userEmail?.toLowerCase() === String(targetEmail).toLowerCase())
    );

    const enriched = userItems
      .map((s) => {
        const prog = (db.data.programs || []).find((p) => p.id === s.programId);
        if (!prog) return null;
        const partner = (db.data.partners || []).find((p) => p.id === prog.partnerId || p.name === prog.partner);
        const { score, reasons } = calculateProgramMatch(prog, companyCriteria, partner);

        return {
          ...prog,
          ...s,
          id: s.id,
          shortlistId: s.id,
          programId: prog.id,
          matchScore: score,
          matchReasons: reasons,
          partnerVerified: Boolean(prog.verified || partner?.verified),
        };
      })
      .filter(Boolean);

    res.json(enriched);
  });

  // 4. POST /api/shortlist (PBI-08: Add candidate to private shortlist)
  router.post('/', (req, res) => {
    const { user, email, userId } = checkCompanyAuth(req);

    const { programId, notes, order } = req.body ?? {};
    const pId = Number(programId);

    if (!pId || isNaN(pId)) {
      throw new HttpError(400, 'ID Program wajib diisi dengan format angka yang valid.');
    }

    const prog = (db.data.programs || []).find((p) => p.id === pId);
    if (!prog) {
      throw new HttpError(404, 'Program tidak ditemukan.');
    }

    // Business validation 1: Must be active
    if (prog.status === 'Selesai' || prog.status === 'Ditutup') {
      throw new HttpError(
        400,
        'Program tidak dapat ditambahkan ke shortlist karena status program sudah selesai atau ditutup. Hanya program aktif yang dapat dimasukkan ke shortlist.'
      );
    }

    // Business validation 2: Organization must be Verified
    const partner = (db.data.partners || []).find((p) => p.id === prog.partnerId || p.name === prog.partner);
    const isVerified = Boolean(prog.verified || partner?.verified);
    if (!isVerified) {
      throw new HttpError(
        400,
        'Program tidak dapat ditambahkan ke shortlist karena organisasi mitra pengelola belum berstatus Terverifikasi (Verified).'
      );
    }

    const targetUserId = userId || user?.id || 1;
    const targetEmail = email || user?.email || 'bambang@pertiwi.co.id';
    const companyName = user?.org || req.body?.companyName || 'PT Pertiwi Nusantara';

    // Duplicate check in user's private shortlist
    const isDuplicate = (db.data.shortlists || []).some(
      (s) =>
        ((targetUserId && s.userId === targetUserId) ||
          (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase())) &&
        s.programId === pId
    );

    if (isDuplicate) {
      throw new HttpError(
        409,
        `Program "${prog.title}" sudah ada di dalam shortlist privat perusahaan Anda.`
      );
    }

    const created = db.update((d) => {
      d.shortlists = d.shortlists || [];
      d.savedProgramIds = d.savedProgramIds || [];

      const userItems = d.shortlists.filter(
        (s) =>
          (targetUserId && s.userId === targetUserId) ||
          (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase())
      );
      const nextOrder =
        order !== undefined && !isNaN(Number(order))
          ? Number(order)
          : userItems.length > 0
            ? Math.max(...userItems.map((s) => s.order || 0)) + 1
            : 1;

      const record = {
        id: nextId(d.shortlists),
        userId: targetUserId,
        userEmail: targetEmail,
        companyName,
        programId: prog.id,
        notes: (notes && String(notes).trim()) || '',
        order: nextOrder,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      d.shortlists.push(record);
      if (!d.savedProgramIds.includes(prog.id)) {
        d.savedProgramIds.push(prog.id);
      }
      return record;
    });

    const companyCriteria = (db.data.matchingCriteria || []).filter(
      (c) =>
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );
    const { score, reasons } = calculateProgramMatch(prog, companyCriteria, partner);

    res.status(201).json({
      ...prog,
      ...created,
      id: created.id,
      shortlistId: created.id,
      programId: prog.id,
      matchScore: score,
      matchReasons: reasons,
      partnerVerified: isVerified,
    });
  });

  // 5. POST /api/shortlist/reorder (PBI-08: Batch reorder shortlist candidates)
  router.post('/reorder', (req, res) => {
    const { user, email, userId } = checkCompanyAuth(req);

    const { orderedIds } = req.body ?? {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new HttpError(400, 'Daftar orderedIds wajib disertakan dalam bentuk array ID.');
    }

    const targetUserId = userId || user?.id || 1;
    const targetEmail = email || user?.email || 'bambang@pertiwi.co.id';

    const updatedList = db.update((d) => {
      d.shortlists = d.shortlists || [];
      orderedIds.forEach((rawId, index) => {
        const idNum = Number(rawId);
        const item = d.shortlists.find(
          (s) =>
            (s.id === idNum || s.programId === idNum) &&
            ((targetUserId && s.userId === targetUserId) ||
              (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase()))
        );
        if (item) {
          item.order = index + 1;
          item.updatedAt = new Date().toISOString();
        }
      });
      return d.shortlists.filter(
        (s) =>
          (targetUserId && s.userId === targetUserId) ||
          (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase())
      );
    });

    res.json({
      success: true,
      message: 'Urutan prioritas shortlist berhasil diperbarui.',
      shortlists: updatedList,
    });
  });

  // 6. PATCH /api/shortlist/:id (PBI-08: Update notes or priority order)
  router.patch('/:id', (req, res) => {
    const { user, role, email, userId } = checkCompanyAuth(req);

    const idParam = Number(req.params.id);
    const shortlists = db.data.shortlists || [];

    const targetUserId = userId || user?.id;
    const targetEmail = email || user?.email;

    let item = shortlists.find(
      (s) =>
        s.programId === idParam &&
        ((targetUserId && s.userId === targetUserId) ||
          (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase()))
    );

    if (!item) {
      item = shortlists.find(
        (s) =>
          s.id === idParam &&
          ((targetUserId && s.userId === targetUserId) ||
            (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase()))
      );
    }

    if (!item) {
      item = shortlists.find((s) => s.id === idParam || s.programId === idParam);
    }

    if (!item) {
      throw new HttpError(404, `Item shortlist dengan id ${req.params.id} tidak ditemukan.`);
    }

    const isOwner =
      (targetUserId && item.userId === targetUserId) ||
      (targetEmail && item.userEmail?.toLowerCase() === targetEmail.toLowerCase());

    if (!isOwner && role !== 'Admin') {
      throw new HttpError(
        403,
        'Akses ditolak: Anda tidak memiliki izin untuk memperbarui catatan atau urutan shortlist milik perusahaan lain.'
      );
    }

    const { notes, order } = req.body ?? {};

    const updated = db.update((d) => {
      const target = d.shortlists.find((s) => s.id === item.id);
      if (!target) throw new HttpError(404, 'Item shortlist tidak ditemukan.');

      if (notes !== undefined) {
        target.notes = String(notes).trim();
      }
      if (order !== undefined) {
        const numOrder = Number(order);
        if (!isNaN(numOrder)) target.order = numOrder;
      }
      target.updatedAt = new Date().toISOString();
      return target;
    });

    const prog = (db.data.programs || []).find((p) => p.id === updated.programId);
    const partner = (db.data.partners || []).find((p) => p.id === prog?.partnerId || p.name === prog?.partner);
    const companyCriteria = (db.data.matchingCriteria || []).filter(
      (c) =>
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.userEmail?.toLowerCase() === targetEmail.toLowerCase())
    );
    const { score, reasons } = calculateProgramMatch(prog, companyCriteria, partner);

    res.json({
      ...(prog || {}),
      ...updated,
      id: updated.id,
      shortlistId: updated.id,
      programId: updated.programId,
      matchScore: score,
      matchReasons: reasons,
      partnerVerified: Boolean(prog?.verified || partner?.verified),
    });
  });

  // 7. DELETE /api/shortlist/:id (PBI-08: Delete candidate from private shortlist)
  router.delete('/:id', (req, res) => {
    const { user, role, email, userId } = checkCompanyAuth(req);

    const idParam = Number(req.params.id);
    const shortlists = db.data.shortlists || [];

    const targetUserId = userId || user?.id;
    const targetEmail = email || user?.email;

    let item = shortlists.find(
      (s) =>
        s.programId === idParam &&
        ((targetUserId && s.userId === targetUserId) ||
          (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase()))
    );

    if (!item) {
      item = shortlists.find(
        (s) =>
          s.id === idParam &&
          ((targetUserId && s.userId === targetUserId) ||
            (targetEmail && s.userEmail?.toLowerCase() === targetEmail.toLowerCase()))
      );
    }

    if (!item) {
      item = shortlists.find((s) => s.id === idParam || s.programId === idParam);
    }

    if (!item) {
      throw new HttpError(404, `Item shortlist dengan id ${req.params.id} tidak ditemukan.`);
    }

    const isOwner =
      (targetUserId && item.userId === targetUserId) ||
      (targetEmail && item.userEmail?.toLowerCase() === targetEmail.toLowerCase());

    if (!isOwner && role !== 'Admin') {
      throw new HttpError(
        403,
        'Akses ditolak: Anda tidak memiliki izin untuk menghapus kandidat dari shortlist milik perusahaan lain.'
      );
    }

    const removedProgramId = item.programId;
    const removedId = item.id;

    db.update((d) => {
      d.shortlists = (d.shortlists || []).filter((s) => s.id !== item.id);
      const stillShortlisted = d.shortlists.some((s) => s.programId === removedProgramId);
      if (!stillShortlisted) {
        d.savedProgramIds = (d.savedProgramIds || []).filter((id) => id !== removedProgramId);
      }
    });

    res.json({
      success: true,
      message: 'Kandidat berhasil dihapus dari shortlist privat perusahaan Anda.',
      deletedId: removedId,
      programId: removedProgramId,
    });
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
    const authUser = authenticateRequest(req, { optional: true });
    const safeState = Object.fromEntries(
      STATE_KEYS
        .filter((key) => key !== 'adminData')
        .map((key) => [
          key,
          key === 'users'
            ? (data.users || []).map((user) => publicUser(user))
            : data[key],
        ]),
    );
    if (authUser?.role === 'Admin') {
      safeState.adminData = data.adminData;
    }
    res.json(safeState);
  });

  api.put('/state', (req, res) => {
    const incoming = req.body ?? {};
    const protectedKeys = new Set(['users', 'adminData']);
    const keys = STATE_KEYS.filter((k) => k in incoming && !protectedKeys.has(k));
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

  // --- PBI-05 & PBI-06: Program CSR & Target Penerima Manfaat (MySQL) ---
  api.use(createProgramsMysqlRouter());
  api.use('/mysql', createProgramsMysqlRouter());

  // --- PBI-05/06/07: programs (In-memory Fallback for static mock dev/test) ---
  api.use('/programs', collectionRouter((d) => d.programs, { filter: filterPrograms }));

  // --- PBI-01/02/04: partner organisations ---
  api.use('/partners', collectionRouter((d) => d.partners));

  // --- PBI-08: shortlist & recommendations ---
  api.use('/shortlist', createShortlistRouter());

  // --- PBI-09: interests & mutual match (custom router with duplicate validation) ---
  api.use('/interests', createInterestRouter());

  // --- PBI: CRUD Ruang Proyek Kolaborasi (Workspaces) ---
  api.use('/workspaces', createWorkspaceRouter());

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

  // --- PBI-12: Workspace Documents & MoU ---
  api.use('/workspace/documents', createWorkspaceDocumentsRouter());
  // --- PBI-15: Workspace Milestones & Tasks ---
  api.use('/workspace/tasks', createWorkspaceTasksRouter());

  // --- PBI-16: Workspace Budget Plan & Realization ---
  api.use('/workspace/budgetItems', createWorkspaceBudgetRouter());

  // --- PBI-17: Workspace Disbursements (Custom Router) ---
  api.use('/workspace/disbursements', createWorkspaceDisbursementsRouter());

  // --- PBI-18: Workspace Expense Evidence ---
  api.use('/workspace/expenses', createWorkspaceExpensesRouter());

  // --- PBI-21: Report Review (Perusahaan & Mitra) ---
  api.use('/workspace/report-reviews', createReportReviewRouter());

  // --- PBI-22: CSR & ESG Reports (Perusahaan) ---
  api.use('/esg-reports', createEsgReportsRouter());

  for (const name of WORKSPACE_COLLECTIONS) {
    const route = `/workspace/${name}`;
    const router = collectionRouter((d) => d.workspaceData[name]);
    if (name === 'budgetItems') {
      api.use(route, (req, res, next) => {
        if (!['POST', 'PUT', 'PATCH'].includes(req.method) || req.body?.plan === undefined) {
          return next();
        }

        const plan = Number(req.body.plan);
        if (req.body.plan === '' || req.body.plan === null || !Number.isFinite(plan) || plan < 0) {
          return next(new HttpError(400, 'Nominal rencana anggaran harus berupa angka nol atau lebih.'));
        }

        const items = db.data.workspaceData?.budgetItems || [];
        const itemId = req.path.split('/').filter(Boolean)[0];
        const projectedBudget = items.reduce((sum, item) => {
          if (itemId && String(item.id) === String(itemId)) return sum + plan;
          return sum + (Number(item.plan) || 0);
        }, itemId ? 0 : plan);
        const allocated = (db.data.workspaceData?.disbursements || [])
          .filter((item) => item.status !== 'Dibatalkan')
          .reduce((sum, item) => {
            const rawAmount = item.amountNum ?? item.amount ?? 0;
            const amount = Number(typeof rawAmount === 'string' ? rawAmount.replace(/[^\d-]/g, '') : rawAmount);
            return sum + (Number.isFinite(amount) ? amount : 0);
          }, 0);

        if (projectedBudget < allocated) {
          return next(new HttpError(
            400,
            `Total anggaran baru (Rp ${projectedBudget.toLocaleString('id-ID')}) tidak dapat lebih rendah dari total termin yang telah dialokasikan (Rp ${allocated.toLocaleString('id-ID')}).`
          ));
        }
        return next();
      }, router);
    } else {
      api.use(route, router);
    }
  }

  // --- PBI-07: Matching Criteria ---
  api.use('/matching-criteria', createMatchingCriteriaRouter());

  // --- Authentication System ---
  api.use('/auth', createAuthRouter());

  // --- PBI-23: Trust & Safety Reports ---
  api.use('/trust-safety', createTrustSafetyReportsRouter());

  // --- Registered Users Collection (sanitized read-only for internal lookups) ---
  api.get('/users', (req, res) => {
    const users = (db.data.users || []).map((u) => sanitizeUser(u));
    res.json(users);
  });
  api.get('/users/:id', (req, res) => {
    const user = (db.data.users || []).find((u) => String(u.id) === String(req.params.id));
    if (!user) throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
    res.json(sanitizeUser(user));
  });

  // --- PBI-25: Admin User Administration (Protected RBAC) ---
  api.use('/admin/users', createAdminUsersRouter({ resolveAuthUser: (req) => {
    const sessionUser = authenticateRequest(req, { optional: true });
    if (sessionUser) {
      return { user: sessionUser, role: sessionUser.role, email: sessionUser.email, userId: sessionUser.id };
    }
    return resolveAuthUser(req);
  } }));

  // --- PBI-21..28: admin ---
  api.use('/admin/moderation-cases', createModerationCasesRouter());
  api.use('/admin/verifications', createOrganizationVerificationsRouter());
  api.use('/admin', requireAuth, requireRoles('Admin'));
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

  api.use((err, req, res, next) => {
    void next;
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
      error: err.message || 'Terjadi kesalahan server',
      ...(err.code ? { code: err.code } : {}),
      ...(err.fields ? { fields: err.fields } : {}),
    });
  });

  return api;
}




