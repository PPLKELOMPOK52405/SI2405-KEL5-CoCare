import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

export const ALLOWED_USER_ROLES = ['Perusahaan', 'Mitra', 'Admin', 'Pengunjung'];
export const ALLOWED_USER_STATUSES = ['Aktif', 'Menunggu Review', 'Nonaktif'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Menghitung ketergantungan akun pada proyek, transaksi, dokumen, profil, dan audit trail
 * untuk menentukan apakah akun boleh dihapus permanen atau wajib dinonaktifkan/dianonimisasi.
 */
export function getUserDependencies(user, data) {
  const uid = String(user.id);
  const emailLower = String(user.email || '').toLowerCase();
  const nameLower = String(user.name || '').toLowerCase();

  const workspaces = (data.workspaces || []).filter(
    (w) =>
      String(w.companyId) === uid ||
      String(w.partnerId) === uid ||
      String(w.createdBy || '').toLowerCase() === emailLower
  ).length;

  const members = (data.workspaceData?.members || []).filter(
    (m) =>
      String(m.userId || '') === uid ||
      String(m.email || '').toLowerCase() === emailLower
  ).length;

  const interests = (data.interests || []).filter(
    (i) => String(i.companyId) === uid
  ).length;

  const shortlist = (data.shortlist || []).filter(
    (s) => String(s.companyId) === uid
  ).length;

  const documents = (data.workspaceData?.documents || []).filter((doc) => {
    const uploader = String(doc.uploadedBy || '').toLowerCase();
    return uploader === emailLower || (nameLower && uploader === nameLower);
  }).length;

  const auditLogs = (data.adminData?.auditLogs || []).filter(
    (log) => String(log.user || '').toLowerCase() === emailLower
  ).length;

  const profiles =
    (data.csrProfiles || []).filter(
      (p) => String(p.userId || '') === uid || String(p.email || '').toLowerCase() === emailLower
    ).length +
    (data.partnerProfiles || []).filter(
      (p) => String(p.userId || '') === uid || String(p.email || '').toLowerCase() === emailLower
    ).length;

  const total = workspaces + members + interests + shortlist + documents + auditLogs + profiles;

  return {
    hasDependencies: total > 0,
    total,
    breakdown: {
      workspaces,
      members,
      interests,
      shortlist,
      documents,
      auditLogs,
      profiles,
    },
  };
}

/**
 * Menghapus field sensitif (password) dan melampirkan ringkasan ketergantungan akun.
 */
export function sanitizeUser(user, data) {
  const { password: _omitted, ...safeFields } = user;
  return {
    ...safeFields,
    dependencies: data ? getUserDependencies(user, data) : undefined,
  };
}

function appendAuditLog(data, actorEmail, action) {
  if (!data.adminData) data.adminData = {};
  if (!Array.isArray(data.adminData.auditLogs)) data.adminData.auditLogs = [];
  data.adminData.auditLogs.unshift({
    id: nextId(data.adminData.auditLogs),
    user: actorEmail || 'admin@cocare.id',
    action,
    time: `${new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB`,
    ip: '127.0.0.1',
  });
}

function isLastActiveAdmin(users, targetUser) {
  if (targetUser.role !== 'Admin' || targetUser.status !== 'Aktif') return false;
  const activeAdmins = users.filter((u) => u.role === 'Admin' && u.status === 'Aktif');
  return activeAdmins.length <= 1;
}

export function createAdminUsersRouter({ resolveAuthUser }) {
  const router = Router();

  function requireAdmin(req) {
    const { user, role, email } = resolveAuthUser(req);
    if (!user && !role) {
      throw new HttpError(401, 'Autentikasi diperlukan: Silakan masuk sebagai Admin Platform.');
    }
    if (role !== 'Admin') {
      throw new HttpError(
        403,
        `Akses ditolak: Hanya Admin Platform yang berwenang mengelola akun pengguna (Peran Anda: ${role || 'Pengunjung'}).`
      );
    }
    if (user && user.status !== 'Aktif') {
      throw new HttpError(
        403,
        `Akses ditolak: Akun Admin Anda berstatus '${user.status}'.`
      );
    }
    return { adminUser: user, adminEmail: email || user?.email || 'admin@cocare.id' };
  }

  // GET /api/admin/users — Cari & lihat daftar akun, role, status, dan ringkasan
  router.get('/', (req, res) => {
    requireAdmin(req);
    const { q, role, status } = req.query;
    const data = db.data;
    const allUsers = data.users || [];

    let filtered = allUsers;
    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          String(u.name || '').toLowerCase().includes(needle) ||
          String(u.email || '').toLowerCase().includes(needle) ||
          String(u.org || '').toLowerCase().includes(needle)
      );
    }
    if (role && role !== 'Semua') {
      filtered = filtered.filter((u) => u.role === role);
    }
    if (status && status !== 'Semua') {
      filtered = filtered.filter((u) => u.status === status);
    }

    const sysConfig = data.adminData?.systemConfig || {};
    res.json({
      users: filtered.map((u) => sanitizeUser(u, data)),
      summary: {
        total: allUsers.length,
        active: allUsers.filter((u) => u.status === 'Aktif').length,
        pending: allUsers.filter((u) => u.status === 'Menunggu Review').length,
        inactive: allUsers.filter((u) => u.status === 'Nonaktif').length,
        byRole: {
          Perusahaan: allUsers.filter((u) => u.role === 'Perusahaan').length,
          Mitra: allUsers.filter((u) => u.role === 'Mitra').length,
          Admin: allUsers.filter((u) => u.role === 'Admin').length,
          Pengunjung: allUsers.filter((u) => u.role === 'Pengunjung').length,
        },
      },
      config: {
        allowManualAccountCreation: sysConfig.allowManualAccountCreation !== false,
        selfRegistrationEnabled: sysConfig.selfRegistrationEnabled !== false,
      },
    });
  });

  // GET /api/admin/users/:id — Detail akun pengguna beserta ketergantungan
  router.get('/:id', (req, res) => {
    requireAdmin(req);
    const data = db.data;
    const user = (data.users || []).find((u) => String(u.id) === String(req.params.id));
    if (!user) {
      throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
    }
    res.json(sanitizeUser(user, data));
  });

  // POST /api/admin/users — Buat akun manual jika diizinkan kebijakan & cegah duplikat
  router.post('/', (req, res) => {
    const { adminEmail } = requireAdmin(req);
    const sysConfig = db.data.adminData?.systemConfig || {};
    if (sysConfig.allowManualAccountCreation === false) {
      throw new HttpError(
        403,
        'Pembuatan akun manual dinonaktifkan. Sistem saat ini hanya mengizinkan registrasi mandiri untuk mencegah duplikasi akun.'
      );
    }

    const { name, email, password, role, org, phone, status } = req.body ?? {};
    if (!name || !String(name).trim()) {
      throw new HttpError(400, 'Nama lengkap pengguna wajib diisi.');
    }
    if (!email || !String(email).trim()) {
      throw new HttpError(400, 'Email pengguna wajib diisi.');
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new HttpError(400, 'Format email tidak valid.');
    }
    if (!password || String(password).trim().length < 6) {
      throw new HttpError(400, 'Password minimal 6 karakter wajib diisi.');
    }

    const cleanRole = String(role || 'Perusahaan').trim();
    if (!ALLOWED_USER_ROLES.includes(cleanRole)) {
      throw new HttpError(400, `Role tidak valid. Pilihan: ${ALLOWED_USER_ROLES.join(', ')}.`);
    }

    const cleanStatus = String(status || 'Aktif').trim();
    if (!ALLOWED_USER_STATUSES.includes(cleanStatus)) {
      throw new HttpError(400, `Status akun tidak valid. Pilihan: ${ALLOWED_USER_STATUSES.join(', ')}.`);
    }

    if (!org || !String(org).trim()) {
      throw new HttpError(400, 'Nama organisasi atau instansi wajib diisi.');
    }

    const existing = (db.data.users || []).find(
      (u) => String(u.email || '').toLowerCase() === cleanEmail
    );
    if (existing) {
      throw new HttpError(
        409,
        `Akun dengan email '${cleanEmail}' sudah terdaftar (termasuk via registrasi mandiri). Duplikasi akun tidak diizinkan.`
      );
    }

    const result = db.update((d) => {
      const created = {
        id: nextId(d.users),
        name: String(name).trim(),
        email: cleanEmail,
        password: String(password).trim(),
        role: cleanRole,
        org: String(org).trim(),
        phone: phone ? String(phone).trim() : '',
        status: cleanStatus,
        createdBy: adminEmail,
        createdAt: new Date().toISOString(),
      };
      d.users.push(created);
      appendAuditLog(
        d,
        adminEmail,
        `Membuat akun pengguna baru: ${created.email} (Role: ${created.role}, Status: ${created.status})`
      );
      return sanitizeUser(created, d);
    });

    res.status(201).json({
      success: true,
      message: `Akun '${result.email}' berhasil dibuat.`,
      user: result,
    });
  });

  // PATCH/PUT /api/admin/users/:id — Ubah role, status, atau metadata akun
  const handleUpdateUser = (req, res) => {
    const { adminUser, adminEmail } = requireAdmin(req);
    const { role, status, name, org, phone, reason } = req.body ?? {};

    if (role !== undefined && !ALLOWED_USER_ROLES.includes(String(role).trim())) {
      throw new HttpError(400, `Role tidak valid. Pilihan: ${ALLOWED_USER_ROLES.join(', ')}.`);
    }
    if (status !== undefined && !ALLOWED_USER_STATUSES.includes(String(status).trim())) {
      throw new HttpError(400, `Status tidak valid. Pilihan: ${ALLOWED_USER_STATUSES.join(', ')}.`);
    }

    const updated = db.update((d) => {
      const target = (d.users || []).find((u) => String(u.id) === String(req.params.id));
      if (!target) {
        throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
      }
      if (target.anonymized) {
        throw new HttpError(400, 'Akun yang sudah dianonimisasi tidak dapat diubah lagi.');
      }

      const nextRole = role !== undefined ? String(role).trim() : target.role;
      const nextStatus = status !== undefined ? String(status).trim() : target.status;

      const isSelf = adminUser && String(adminUser.id) === String(target.id);
      if (isSelf && (nextRole !== 'Admin' || nextStatus !== 'Aktif')) {
        throw new HttpError(
          400,
          'Admin tidak dapat menonaktifkan atau menurunkan role akunnya sendiri.'
        );
      }

      if (
        (nextRole !== 'Admin' || nextStatus !== 'Aktif') &&
        isLastActiveAdmin(d.users, target)
      ) {
        throw new HttpError(
          400,
          'Tidak dapat menonaktifkan atau mengubah role Admin aktif terakhir di platform.'
        );
      }

      const prevRole = target.role;
      const prevStatus = target.status;

      if (name !== undefined && String(name).trim()) target.name = String(name).trim();
      if (org !== undefined && String(org).trim()) target.org = String(org).trim();
      if (phone !== undefined) target.phone = String(phone).trim();
      target.role = nextRole;
      target.status = nextStatus;
      target.updatedAt = new Date().toISOString();

      if (nextStatus === 'Nonaktif') {
        target.deactivatedAt = new Date().toISOString();
        target.deactivationReason = reason ? String(reason).trim() : 'Dinonaktifkan oleh Admin Platform';
      } else if (prevStatus === 'Nonaktif' && nextStatus === 'Aktif') {
        target.deactivatedAt = null;
        target.deactivationReason = null;
      }

      const changes = [];
      if (prevRole !== nextRole) changes.push(`Role: ${prevRole} → ${nextRole}`);
      if (prevStatus !== nextStatus) changes.push(`Status: ${prevStatus} → ${nextStatus}`);
      if (changes.length === 0) changes.push('Pembaruan metadata profil akun');

      appendAuditLog(
        d,
        adminEmail,
        `Memperbarui akun ${target.email} (${changes.join(', ')})${reason ? ` — Alasan: ${String(reason).trim()}` : ''}`
      );

      return sanitizeUser(target, d);
    });

    res.json({
      success: true,
      message: `Akun '${updated.email}' berhasil diperbarui (Role: ${updated.role}, Status: ${updated.status}).`,
      user: updated,
    });
  };

  router.patch('/:id', handleUpdateUser);
  router.put('/:id', handleUpdateUser);

  // DELETE /api/admin/users/:id — Proteksi relasi proyek/transaksi/audit: nonaktifkan atau anonimisasi
  router.delete('/:id', (req, res) => {
    const { adminUser, adminEmail } = requireAdmin(req);
    const requestedAction = String(req.query.action || req.body?.action || '').trim().toLowerCase();
    const forcePermanent = req.query.permanent === 'true' || requestedAction === 'permanent';
    const reason = req.body?.reason || req.query.reason || '';

    const outcome = db.update((d) => {
      const idx = (d.users || []).findIndex((u) => String(u.id) === String(req.params.id));
      if (idx === -1) {
        throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
      }

      const target = d.users[idx];
      if (adminUser && String(adminUser.id) === String(target.id)) {
        throw new HttpError(400, 'Admin tidak dapat menghapus atau menonaktifkan akunnya sendiri.');
      }
      if (isLastActiveAdmin(d.users, target)) {
        throw new HttpError(400, 'Tidak dapat menghapus atau menonaktifkan Admin aktif terakhir.');
      }

      const deps = getUserDependencies(target, d);

      if (deps.hasDependencies && forcePermanent) {
        throw new HttpError(
          409,
          'Akun memiliki riwayat proyek, transaksi, atau jejak audit sehingga tidak dapat dihapus permanen. Gunakan penonaktifan atau anonimisasi.'
        );
      }

      if (requestedAction === 'anonymize') {
        const oldEmail = target.email;
        target.name = `Pengguna Teranonimisasi #${target.id}`;
        target.email = `anonymized_${target.id}@deleted.cocare.local`;
        target.org = 'Organisasi Teranonimisasi';
        target.phone = '';
        target.password = '';
        target.status = 'Nonaktif';
        target.anonymized = true;
        target.anonymizedAt = new Date().toISOString();
        target.deactivatedAt = target.anonymizedAt;
        target.deactivationReason = reason
          ? String(reason).trim()
          : 'Dianonimisasi oleh Admin sesuai kebijakan retensi data';

        appendAuditLog(
          d,
          adminEmail,
          `Menganonimisasi akun #${target.id} (${oldEmail}) karena memiliki ${deps.total} relasi data/audit`
        );

        return {
          success: true,
          mode: 'anonymized',
          message: `Akun #${target.id} berhasil dianonimisasi dan dinonaktifkan agar jejak proyek/audit tetap utuh.`,
          user: sanitizeUser(target, d),
        };
      }

      if (deps.hasDependencies || requestedAction === 'deactivate') {
        target.status = 'Nonaktif';
        target.deactivatedAt = new Date().toISOString();
        target.deactivationReason = reason
          ? String(reason).trim()
          : 'Dinonaktifkan oleh Admin (akun memiliki riwayat proyek/transaksi/audit)';

        appendAuditLog(
          d,
          adminEmail,
          `Menonaktifkan akun ${target.email} (memiliki ${deps.total} relasi proyek/transaksi/audit)`
        );

        return {
          success: true,
          mode: 'deactivated',
          message: `Akun '${target.email}' dinonaktifkan karena memiliki riwayat proyek/transaksi/audit dan tidak dihapus permanen.`,
          user: sanitizeUser(target, d),
        };
      }

      const [removed] = d.users.splice(idx, 1);
      appendAuditLog(d, adminEmail, `Menghapus permanen akun tanpa relasi: ${removed.email}`);
      return {
        success: true,
        mode: 'deleted',
        deletedId: removed.id,
        message: `Akun '${removed.email}' berhasil dihapus permanen.`,
      };
    });

    res.json(outcome);
  });

  return router;
}
