import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

export function createPartnersRouter() {
  const router = Router();

  // Helper to extract caller role and user id from headers or body
  function getCallerInfo(req) {
    const role = req.headers['x-user-role'] || req.body?._currentRole || req.query.role || 'Pengunjung';
    const userId = Number(req.headers['x-user-id'] || req.body?._currentUserId || req.query.userId) || 0;
    const userEmail = req.headers['x-user-email'] || req.body?._currentUserEmail || req.query.userEmail || '';
    return { role, userId, userEmail };
  }

  // GET /api/partners - Filter by q, status, userId
  router.get('/', (req, res) => {
    let list = db.data.partners;
    const { q, status, userId } = req.query;

    if (q) {
      const needle = String(q).toLowerCase();
      list = list.filter((p) =>
        [p.name, p.focus, p.location, p.desc, p.ownerName, p.ownerEmail].some((f) =>
          f?.toLowerCase().includes(needle),
        ),
      );
    }

    if (status && status !== 'all') {
      list = list.filter((p) => (p.status || 'active') === status);
    }

    if (userId) {
      list = list.filter((p) => String(p.userId) === String(userId));
    }

    res.json(list);
  });

  // GET /api/partners/:id - Single partner with active relation details
  router.get('/:id', (req, res) => {
    const partner = db.data.partners.find((p) => String(p.id) === String(req.params.id));
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${req.params.id} tidak ditemukan`);

    const activePrograms = db.data.programs.filter(
      (p) =>
        (p.partnerId === partner.id || p.partner === partner.name) &&
        p.status !== 'Selesai',
    );

    const hasActiveWorkspace =
      db.data.workspaceData.partner === partner.name &&
      db.data.workspaceData.status === 'Sedang Berjalan';

    res.json({
      ...partner,
      _meta: {
        activeProgramsCount: activePrograms.length,
        activePrograms: activePrograms.map((p) => ({ id: p.id, title: p.title, status: p.status })),
        hasActiveWorkspace,
        workspaceProject: hasActiveWorkspace ? db.data.workspaceData.projectName : null,
        canDelete: activePrograms.length === 0 && !hasActiveWorkspace,
      },
    });
  });

  // POST /api/partners - Create partner with strict validation
  router.post('/', (req, res) => {
    const { role, userId, userEmail } = getCallerInfo(req);

    // Permission check: only authorized users (Mitra or Admin)
    if (role !== 'Mitra' && role !== 'Admin') {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya pengguna dengan peran Mitra atau Admin yang berwenang menambahkan profil organisasi.',
      });
    }

    const {
      name,
      focus,
      location,
      desc,
      npwp,
      kemenkumham,
      ownerName,
      ownerEmail,
      contactPhone,
      experienceYears,
      logo,
    } = req.body ?? {};

    const errors = {};
    if (!name || String(name).trim().length < 3) {
      errors.name = 'Nama organisasi wajib diisi minimal 3 karakter';
    }
    if (!focus || !String(focus).trim()) {
      errors.focus = 'Bidang fokus organisasi wajib dipilih atau diisi';
    }
    if (!location || !String(location).trim()) {
      errors.location = 'Wilayah/lokasi operasional organisasi wajib diisi';
    }
    if (!desc || String(desc).trim().length < 10) {
      errors.desc = 'Deskripsi organisasi wajib diisi minimal 10 karakter';
    }
    if (!npwp || !String(npwp).trim()) {
      errors.npwp = 'Nomor Pokok Wajib Pajak (NPWP) wajib diisi';
    }
    if (!kemenkumham || !String(kemenkumham).trim()) {
      errors.kemenkumham = 'SK Pengesahan Kemenkumham / Legalitas NIB wajib diisi';
    }
    const finalOwnerEmail = String(ownerEmail || userEmail).trim().toLowerCase();
    if (!finalOwnerEmail || !/^\S+@\S+\.\S+$/.test(finalOwnerEmail)) {
      errors.ownerEmail = 'Email perwakilan resmi tidak valid';
    }
    const finalOwnerName = String(ownerName || (role === 'Mitra' ? 'Siti Rahmawati, S.Hut' : 'Administrator')).trim();
    if (!finalOwnerName) {
      errors.ownerName = 'Nama perwakilan (PIC) organisasi wajib diisi';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Validasi form profil organisasi gagal', details: errors });
    }

    const created = db.update((data) => {
      const newPartner = {
        id: nextId(data.partners),
        name: String(name).trim(),
        focus: String(focus).trim(),
        location: String(location).trim(),
        experienceYears: Number(experienceYears) || 0,
        programsCount: 0,
        verifiedBadge: role === 'Admin' ? 'Gold Verified' : 'Pending Verification',
        legalStatus: role === 'Admin' ? 'Terverifikasi Kemenkumham & NIB Lengkap' : 'Menunggu Verifikasi Kemenkumham',
        logo:
          logo ||
          'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80',
        desc: String(desc).trim(),
        npwp: String(npwp).trim(),
        kemenkumham: String(kemenkumham).trim(),
        reputationScore: 85,
        userId: userId || (role === 'Mitra' ? 2 : 999),
        ownerName: finalOwnerName,
        ownerEmail: finalOwnerEmail,
        contactPhone: contactPhone ? String(contactPhone).trim() : '+62 812-3456-7890',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      data.partners.push(newPartner);

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: newPartner.ownerEmail,
          action: `Menambahkan profil organisasi: ${newPartner.name}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return newPartner;
    });

    res.status(201).json(created);
  });

  // PUT / PATCH /api/partners/:id - Update partner
  const handleUpdate = (req, res) => {
    const id = Number(req.params.id);
    const existing = db.data.partners.find((p) => p.id === id);
    if (!existing) throw new HttpError(404, `Organisasi dengan id ${id} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);

    // Permission check: Owner or Admin only
    const isOwner =
      (userId && Number(existing.userId) === Number(userId)) ||
      (userEmail && existing.ownerEmail?.toLowerCase() === userEmail.toLowerCase()) ||
      (role === 'Mitra' && Number(existing.userId) === 2); // Default Mitra user is ID 2
    const isAdmin = role === 'Admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda hanya berwenang mengubah profil organisasi yang menjadi tanggung jawab Anda.',
      });
    }

    const {
      name,
      focus,
      location,
      desc,
      experienceYears,
      npwp,
      kemenkumham,
      ownerName,
      ownerEmail: updateOwnerEmail,
      contactPhone,
      logo,
      status,
      verifiedBadge,
      legalStatus,
    } = req.body ?? {};

    if (name !== undefined && String(name).trim().length < 3) {
      return res.status(400).json({ error: 'Nama organisasi minimal 3 karakter' });
    }
    if (desc !== undefined && String(desc).trim().length < 10) {
      return res.status(400).json({ error: 'Deskripsi organisasi minimal 10 karakter' });
    }
    if (updateOwnerEmail !== undefined && !/^\S+@\S+\.\S+$/.test(String(updateOwnerEmail).trim())) {
      return res.status(400).json({ error: 'Format email perwakilan tidak valid' });
    }

    const updated = db.update((data) => {
      const p = data.partners.find((x) => x.id === id);
      const oldName = p.name;

      if (name !== undefined) p.name = String(name).trim();
      if (focus !== undefined) p.focus = String(focus).trim();
      if (location !== undefined) p.location = String(location).trim();
      if (desc !== undefined) p.desc = String(desc).trim();
      if (experienceYears !== undefined) p.experienceYears = Number(experienceYears) || 0;
      if (npwp !== undefined) p.npwp = String(npwp).trim();
      if (kemenkumham !== undefined) p.kemenkumham = String(kemenkumham).trim();
      if (ownerName !== undefined) p.ownerName = String(ownerName).trim();
      if (updateOwnerEmail !== undefined) p.ownerEmail = String(updateOwnerEmail).trim().toLowerCase();
      if (contactPhone !== undefined) p.contactPhone = String(contactPhone).trim();
      if (logo !== undefined) p.logo = logo;
      if (status !== undefined) p.status = status;
      if (isAdmin && verifiedBadge !== undefined) p.verifiedBadge = verifiedBadge;
      if (isAdmin && legalStatus !== undefined) p.legalStatus = legalStatus;
      p.updatedAt = new Date().toISOString();

      // Referential consistency update in programs & workspace
      if (name && oldName !== p.name) {
        data.programs.forEach((prog) => {
          if (prog.partnerId === id || prog.partner === oldName) {
            prog.partner = p.name;
          }
        });
        if (data.workspaceData.partner === oldName) {
          data.workspaceData.partner = p.name;
        }
      }

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: p.ownerEmail || 'user@co-care.id',
          action: `Mengubah data profil organisasi: ${p.name}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return p;
    });

    res.json(updated);
  };

  router.put('/:id', handleUpdate);
  router.patch('/:id', handleUpdate);

  // DELETE /api/partners/:id - Delete partner with active relation checks
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.data.partners.find((p) => p.id === id);
    if (!existing) throw new HttpError(404, `Organisasi dengan id ${id} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);

    const isOwner =
      (userId && Number(existing.userId) === Number(userId)) ||
      (userEmail && existing.ownerEmail?.toLowerCase() === userEmail.toLowerCase()) ||
      (role === 'Mitra' && Number(existing.userId) === 2);
    const isAdmin = role === 'Admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda hanya berwenang menghapus profil organisasi yang menjadi tanggung jawab Anda.',
      });
    }

    // RELATIONAL INTEGRITY CHECK:
    // 1. Check active programs
    const activePrograms = db.data.programs.filter(
      (p) =>
        (p.partnerId === id || p.partner === existing.name) &&
        p.status !== 'Selesai',
    );

    // 2. Check collaboration workspace
    const hasActiveWorkspace =
      db.data.workspaceData.partner === existing.name &&
      db.data.workspaceData.status === 'Sedang Berjalan';

    if (activePrograms.length > 0 || hasActiveWorkspace) {
      return res.status(409).json({
        error: 'Penghapusan ditolak: Profil organisasi tidak dapat dihapus karena masih terhubung dengan transaksi atau proyek aktif.',
        code: 'ACTIVE_RELATIONS_EXIST',
        partnerId: existing.id,
        partnerName: existing.name,
        activeRelations: {
          activePrograms: activePrograms.map((p) => ({ id: p.id, title: p.title, status: p.status })),
          workspaceProject: hasActiveWorkspace ? db.data.workspaceData.projectName : null,
          reason: 'Menghapus profil organisasi yang memiliki program/proyek aktif akan merusak integritas pelaporan, bukti pencairan dana, dan MoU kolaborasi.',
        },
        suggestion: 'Untuk menjaga keutuhan riwayat CSR, gunakan opsi Nonaktifkan Profil organisasi.',
      });
    }

    // Safe to delete
    db.update((data) => {
      const idx = data.partners.findIndex((p) => p.id === id);
      if (idx !== -1) {
        const [removed] = data.partners.splice(idx, 1);
        if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
          data.adminData.auditLogs.unshift({
            id: nextId(data.adminData.auditLogs),
            user: removed.ownerEmail || 'user@co-care.id',
            action: `Menghapus profil organisasi: ${removed.name}`,
            time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
            ip: req.ip || '127.0.0.1',
          });
        }
      }
    });

    res.json({ message: `Profil organisasi "${existing.name}" berhasil dihapus secara permanen.` });
  });

  // POST /api/partners/:id/toggle-status - Deactivate or Reactivate
  router.post('/:id/toggle-status', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.data.partners.find((p) => p.id === id);
    if (!existing) throw new HttpError(404, `Organisasi dengan id ${id} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const isOwner =
      (userId && Number(existing.userId) === Number(userId)) ||
      (userEmail && existing.ownerEmail?.toLowerCase() === userEmail.toLowerCase()) ||
      (role === 'Mitra' && Number(existing.userId) === 2);
    const isAdmin = role === 'Admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda hanya berwenang mengubah status profil organisasi yang menjadi tanggung jawab Anda.',
      });
    }

    const updated = db.update((data) => {
      const p = data.partners.find((x) => x.id === id);
      const newStatus = p.status === 'inactive' ? 'active' : 'inactive';
      p.status = newStatus;
      p.updatedAt = new Date().toISOString();

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: p.ownerEmail || 'user@co-care.id',
          action: `${newStatus === 'inactive' ? 'Menonaktifkan' : 'Mengaktifkan kembali'} profil organisasi: ${p.name}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return p;
    });

    res.json(updated);
  });

  return router;
}

