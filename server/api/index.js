import express, { Router } from 'express';
import { db, STATE_KEYS, nextId } from '../db.js';
import { collectionRouter, HttpError } from '../lib/crud.js';
import { createPartnersRouter } from './partners.js';

const WORKSPACE_COLLECTIONS = [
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

    const token = `cocare_token_${newUser.id}_${Date.now()}`;
    res.status(201).json({
      success: true,
      message: `Pendaftaran berhasil! Selamat datang di platform Co-Care, ${newUser.name}.`,
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        org: newUser.org,
        status: newUser.status,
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

  // GET /api/workspace/members (PBI-11: Read project members with role-based access control)
  router.get('/', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.query?.role;
    const allowedRoles = ['Perusahaan', 'Mitra', 'Admin'];

    if (requesterRole && !allowedRoles.includes(requesterRole)) {
      throw new HttpError(403, 'Akses ditolak: Hanya anggota proyek (Perusahaan/Mitra) atau Admin yang dapat melihat data anggota workspace.');
    }

    const members = db.data.workspaceData?.members || [];
    res.json(members);
  });

  router.get('/:id', (req, res) => {
    const requesterRole = req.headers['x-user-role'] || req.query?.role;
    const allowedRoles = ['Perusahaan', 'Mitra', 'Admin'];

    if (requesterRole && !allowedRoles.includes(requesterRole)) {
      throw new HttpError(403, 'Akses ditolak: Hanya anggota proyek (Perusahaan/Mitra) atau Admin yang dapat melihat data anggota workspace.');
    }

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
  api.use('/partners', createPartnersRouter());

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

  // --- PBI-12: Workspace Documents & MoU ---
  api.use('/workspace/documents', createWorkspaceDocumentsRouter());

  for (const name of WORKSPACE_COLLECTIONS) {
    api.use(`/workspace/${name}`, collectionRouter((d) => d.workspaceData[name]));
  }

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
