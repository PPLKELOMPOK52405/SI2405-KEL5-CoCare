import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

// Dokumen Wajib untuk syarat kelayakan PBI-26
export const MANDATORY_LEGAL_DOC_TYPES = ['akta', 'kemenkumham', 'npwp', 'nib'];

export const ALLOWED_DOC_TYPES = {
  akta: 'Akta Pendirian Organisasi / Yayasan',
  kemenkumham: 'SK Pengesahan Kemenkumham',
  npwp: 'Nomor Pokok Wajib Pajak (NPWP)',
  nib: 'Nomor Induk Berusaha (NIB)',
  domisili: 'Surat Keterangan Domisili Organisasi',
  rekening: 'Buku Rekening Bank Resmi Yayasan / Lembaga',
  laporan_keuangan: 'Laporan Keuangan Audit Terakhir',
  lainnya: 'Dokumen Legalitas Pendukung Lainnya'
};

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png'
];

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function createPartnersRouter() {
  const router = Router();

  // Helper to extract caller role and user id from headers or body
  function getCallerInfo(req) {
    const role = req.headers?.['x-user-role'] || req.body?._currentRole || req.query?.role || 'Pengunjung';
    const userId = Number(req.headers?.['x-user-id'] || req.body?._currentUserId || req.query?.userId) || 0;
    const userEmail = req.headers?.['x-user-email'] || req.body?._currentUserEmail || req.query?.userEmail || '';
    return { role, userId, userEmail };
  }

  // Helper to check ownership or admin rights
  function checkPartnerAccess(partner, role, userId, userEmail) {
    const isOwner =
      (userId && Number(partner.userId) === Number(userId)) ||
      (userEmail && partner.ownerEmail?.toLowerCase() === userEmail.toLowerCase()) ||
      (role === 'Mitra' && Number(partner.userId) === 2);
    const isAdmin = role === 'Admin';
    return { isOwner, isAdmin, canManage: isOwner || isAdmin };
  }

  // Helper to calculate PBI-26 verification compliance for a partner
  function checkVerificationReadiness(partner) {
    const docs = partner.legalDocuments || [];
    const uploadedTypes = new Set(docs.map((d) => d.type));
    const verifiedTypes = new Set(docs.filter((d) => d.status === 'verified').map((d) => d.type));

    const missingMandatory = MANDATORY_LEGAL_DOC_TYPES.filter((t) => !uploadedTypes.has(t));
    const unverifiedMandatory = MANDATORY_LEGAL_DOC_TYPES.filter((t) => !verifiedTypes.has(t));
    const hasInReviewDocs = docs.some((d) => d.status === 'in_review');

    const isComplete = missingMandatory.length === 0;
    const isAllMandatoryVerified = unverifiedMandatory.length === 0;
    const canBeVerified = isComplete && isAllMandatoryVerified;

    return {
      mandatoryTypes: MANDATORY_LEGAL_DOC_TYPES,
      totalUploaded: docs.length,
      uploadedTypes: Array.from(uploadedTypes),
      verifiedTypes: Array.from(verifiedTypes),
      missingMandatory,
      unverifiedMandatory,
      hasInReviewDocs,
      isComplete,
      isAllMandatoryVerified,
      canBeVerified,
      readinessText: canBeVerified
        ? 'Dokumen Wajib Lengkap & Terverifikasi'
        : isComplete
        ? 'Dokumen Wajib Lengkap (Menunggu Verifikasi Final Admin)'
        : `Belum Lengkap (${MANDATORY_LEGAL_DOC_TYPES.length - missingMandatory.length}/${MANDATORY_LEGAL_DOC_TYPES.length} Wajib)`,
    };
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

    // Attach verification summary to each partner
    const decorated = list.map((p) => ({
      ...p,
      legalDocuments: p.legalDocuments || [],
      _verification: checkVerificationReadiness(p),
    }));

    res.json(decorated);
  });

  // GET /api/partners/:id - Single partner with active relation details & full legal docs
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

    const verification = checkVerificationReadiness(partner);

    res.json({
      ...partner,
      legalDocuments: partner.legalDocuments || [],
      _verification: verification,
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
      errors.location = 'Lokasi operasional/wilayah kerja wajib diisi';
    }
    if (!desc || String(desc).trim().length < 10) {
      errors.desc = 'Deskripsi profil organisasi wajib diisi minimal 10 karakter';
    }
    if (!npwp || String(npwp).trim().length < 5) {
      errors.npwp = 'Nomor Pokok Wajib Pajak (NPWP) resmi organisasi wajib diisi';
    }
    if (!kemenkumham || String(kemenkumham).trim().length < 5) {
      errors.kemenkumham = 'Nomor SK Pengesahan Kemenkumham atau NIB wajib diisi';
    }
    if (!ownerName || String(ownerName).trim().length < 2) {
      errors.ownerName = 'Nama perwakilan resmi (PIC) organisasi wajib diisi';
    }
    if (!ownerEmail || !String(ownerEmail).includes('@')) {
      errors.ownerEmail = 'Email akun perwakilan resmi tidak valid';
    }
    if (!contactPhone || String(contactPhone).trim().length < 8) {
      errors.contactPhone = 'Nomor telepon/kontak perwakilan wajib diisi minimal 8 digit';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: 'Validasi gagal: Mohon lengkapi seluruh field wajib dengan benar.',
        details: errors,
      });
    }

    const duplicate = db.data.partners.find(
      (p) => p.name.trim().toLowerCase() === String(name).trim().toLowerCase(),
    );
    if (duplicate) {
      return res.status(409).json({
        error: `Organisasi dengan nama "${name}" sudah terdaftar dalam sistem.`,
      });
    }

    const newPartner = db.update((data) => {
      const assignedUserId = role === 'Admin' && req.body.userId ? Number(req.body.userId) : (userId || 2);
      const partnerItem = {
        id: nextId(data.partners),
        name: String(name).trim(),
        focus: String(focus).trim(),
        location: String(location).trim(),
        experienceYears: Number(experienceYears) || 0,
        programsCount: 0,
        verifiedBadge: 'Menunggu Verifikasi Dokumen',
        legalStatus: 'Dokumen Legalitas Sedang Dilengkapi',
        logo:
          logo && String(logo).trim()
            ? String(logo).trim()
            : 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80',
        desc: String(desc).trim(),
        npwp: String(npwp).trim(),
        kemenkumham: String(kemenkumham).trim(),
        reputationScore: 80,
        userId: assignedUserId,
        ownerName: String(ownerName).trim(),
        ownerEmail: String(ownerEmail).trim(),
        contactPhone: String(contactPhone).trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
        legalDocuments: [],
      };

      data.partners.push(partnerItem);

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || partnerItem.ownerEmail,
          action: `Menambahkan profil organisasi baru: ${partnerItem.name} (PIC: ${partnerItem.ownerName})`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return partnerItem;
    });

    res.status(201).json(newPartner);
  });

  // PUT & PATCH /api/partners/:id - Update partner profile
  const handleUpdate = (req, res) => {
    const id = Number(req.params.id);
    const existing = db.data.partners.find((p) => p.id === id);
    if (!existing) throw new HttpError(404, `Organisasi dengan id ${id} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { canManage } = checkPartnerAccess(existing, role, userId, userEmail);

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda hanya berwenang mengubah data profil organisasi yang menjadi tanggung jawab Anda.',
      });
    }

    const body = req.body ?? {};

    if (body.name && String(body.name).trim().length < 3) {
      return res.status(400).json({ error: 'Nama organisasi minimal 3 karakter' });
    }
    if (body.desc && String(body.desc).trim().length < 10) {
      return res.status(400).json({ error: 'Deskripsi organisasi minimal 10 karakter' });
    }

    const updated = db.update((data) => {
      const p = data.partners.find((x) => x.id === id);
      const allowedFields = [
        'name',
        'focus',
        'location',
        'experienceYears',
        'logo',
        'desc',
        'npwp',
        'kemenkumham',
        'ownerName',
        'ownerEmail',
        'contactPhone',
      ];

      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          p[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
        }
      }

      p.updatedAt = new Date().toISOString();

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || p.ownerEmail,
          action: `Memperbarui data profil organisasi: ${p.name}`,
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

  // DELETE /api/partners/:id - Delete partner with relation safety check
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.data.partners.find((p) => p.id === id);
    if (!existing) throw new HttpError(404, `Organisasi dengan id ${id} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { canManage } = checkPartnerAccess(existing, role, userId, userEmail);

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda hanya berwenang menghapus profil organisasi yang menjadi tanggung jawab Anda.',
      });
    }

    const activePrograms = db.data.programs.filter(
      (p) =>
        (p.partnerId === existing.id || p.partner === existing.name) &&
        p.status !== 'Selesai',
    );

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
    const { canManage } = checkPartnerAccess(existing, role, userId, userEmail);

    if (!canManage) {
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

  // ==========================================================================
  // PBI-02: SUB-ROUTER DOKUMEN LEGALITAS ORGANISASI (CRUD)
  // ==========================================================================

  // 1. READ: GET /api/partners/:id/documents - List legal docs for partner
  router.get('/:id/documents', (req, res) => {
    const partnerId = Number(req.params.id);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { isOwner, isAdmin } = checkPartnerAccess(partner, role, userId, userEmail);

    // Filter or allow view: Owners & Admins see full details; others see verified public summary
    const allDocs = partner.legalDocuments || [];
    const docs = isOwner || isAdmin ? allDocs : allDocs.filter((d) => d.status === 'verified');
    const verification = checkVerificationReadiness(partner);

    res.json({
      partnerId: partner.id,
      partnerName: partner.name,
      documents: docs,
      verification,
      canManage: isOwner || isAdmin,
    });
  });

  // 2. READ SINGLE: GET /api/partners/:id/documents/:docId
  router.get('/:id/documents/:docId', (req, res) => {
    const partnerId = Number(req.params.id);
    const docId = Number(req.params.docId);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const doc = (partner.legalDocuments || []).find((d) => d.id === docId);
    if (!doc) throw new HttpError(404, `Dokumen legalitas dengan id ${docId} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { isOwner, isAdmin } = checkPartnerAccess(partner, role, userId, userEmail);
    if (doc.status !== 'verified' && !isOwner && !isAdmin) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin untuk melihat atau mengunduh dokumen yang belum terverifikasi.',
      });
    }

    res.json(doc);
  });

  // 3. CREATE / UPLOAD: POST /api/partners/:id/documents
  // Criterion 1: Format/ukuran diizinkan (PDF, JPG, PNG <= 5MB)
  // Criterion 5: Validasi field wajib
  router.post('/:id/documents', (req, res) => {
    const partnerId = Number(req.params.id);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { canManage } = checkPartnerAccess(partner, role, userId, userEmail);

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki wewenang untuk mengunggah dokumen legalitas organisasi ini.',
      });
    }

    const {
      type,
      title,
      fileName,
      fileSize,
      fileType,
      fileUrl,
      fileData,
      docNumber,
      expiryDate,
      notes,
    } = req.body ?? {};

    // Validations
    const errors = {};
    if (!type || !ALLOWED_DOC_TYPES[type]) {
      errors.type = `Jenis dokumen wajib dipilih: ${Object.keys(ALLOWED_DOC_TYPES).join(', ')}`;
    }
    if (!title || String(title).trim().length < 3) {
      errors.title = 'Judul dokumen legalitas wajib diisi minimal 3 karakter';
    }
    if (!fileName || !String(fileName).trim()) {
      errors.fileName = 'Nama berkas dokumen wajib ada';
    }

    // Validate mime type & extension
    const mime = (fileType || '').toLowerCase();
    const ext = (fileName || '').split('.').pop().toLowerCase();
    const isValidExt = ['pdf', 'jpg', 'jpeg', 'png'].includes(ext);
    const isValidMime = ALLOWED_MIME_TYPES.includes(mime) || isValidExt;

    if (!isValidMime) {
      errors.fileType = 'Format file tidak diizinkan. Sistem hanya menerima berkas bertipe PDF, JPG, JPEG, atau PNG.';
    }

    // Validate size (max 5MB)
    const size = Number(fileSize) || 0;
    if (size > MAX_FILE_SIZE_BYTES) {
      errors.fileSize = `Ukuran file melebihi batas maksimal 5 MB (ukuran file Anda: ${(size / 1024 / 1024).toFixed(2)} MB).`;
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: 'Unggah dokumen legalitas gagal karena validasi tidak terpenuhi.',
        details: errors,
      });
    }

    // Check duplicate document type if already verified
    const existingSameType = (partner.legalDocuments || []).find(
      (d) => d.type === type && d.status === 'verified',
    );
    if (existingSameType) {
      return res.status(409).json({
        error: `Dokumen jenis "${ALLOWED_DOC_TYPES[type]}" sudah terdaftar dan terverifikasi. Gunakan opsi Ganti Dokumen untuk memperbarui versi dokumen.`,
      });
    }

    const newDoc = db.update((data) => {
      const p = data.partners.find((x) => x.id === partnerId);
      if (!Array.isArray(p.legalDocuments)) p.legalDocuments = [];

      const docItem = {
        id: nextId(p.legalDocuments),
        type,
        typeName: ALLOWED_DOC_TYPES[type],
        title: String(title).trim(),
        fileName: String(fileName).trim(),
        fileSize: size || 1024 * 1024,
        fileType: mime || `application/${ext === 'pdf' ? 'pdf' : 'image'}`,
        fileUrl: fileUrl || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileData: fileData || null,
        docNumber: docNumber ? String(docNumber).trim() : '',
        expiryDate: expiryDate ? String(expiryDate).trim() : null,
        notes: notes ? String(notes).trim() : '',
        status: 'in_review', // Status default saat baru diunggah
        version: 1,
        uploadedAt: new Date().toISOString(),
        uploadedBy: userEmail || p.ownerName || 'Perwakilan Organisasi',
        history: [],
      };

      p.legalDocuments.push(docItem);

      // Audit log
      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || p.ownerEmail,
          action: `Mengunggah dokumen legalitas baru: ${docItem.title} (${docItem.typeName}) untuk organisasi ${p.name}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return docItem;
    });

    res.status(201).json(newDoc);
  });

  // 4. UPDATE / REPLACE: PUT /api/partners/:id/documents/:docId
  // Criterion 3: Pengguna dapat mengganti dokumen; versi/waktu perubahan tercatat dalam history
  router.put('/:id/documents/:docId', (req, res) => {
    const partnerId = Number(req.params.id);
    const docId = Number(req.params.docId);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { canManage } = checkPartnerAccess(partner, role, userId, userEmail);

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki wewenang untuk mengubah dokumen legalitas organisasi ini.',
      });
    }

    const docIndex = (partner.legalDocuments || []).findIndex((d) => d.id === docId);
    if (docIndex === -1) {
      throw new HttpError(404, `Dokumen dengan id ${docId} tidak ditemukan`);
    }

    const oldDoc = partner.legalDocuments[docIndex];
    const {
      title,
      fileName,
      fileSize,
      fileType,
      fileUrl,
      fileData,
      docNumber,
      expiryDate,
      notes,
      changeReason,
    } = req.body ?? {};

    // Validate size if replacement file is sent
    const size = Number(fileSize) || oldDoc.fileSize;
    if (size > MAX_FILE_SIZE_BYTES) {
      return res.status(400).json({
        error: `Ukuran berkas baru melebihi batas 5 MB (ukuran berkas: ${(size / 1024 / 1024).toFixed(2)} MB).`,
      });
    }

    // Validate file extension/mime if replaced
    if (fileName) {
      const ext = fileName.split('.').pop().toLowerCase();
      if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
        return res.status(400).json({
          error: 'Format berkas baru tidak diizinkan. Hanya menerima PDF, JPG, JPEG, atau PNG.',
        });
      }
    }

    const updatedDoc = db.update((data) => {
      const p = data.partners.find((x) => x.id === partnerId);
      const targetDoc = p.legalDocuments[docIndex];

      // Save previous snapshot in history (Criterion 3: Versi & waktu perubahan tercatat)
      if (!Array.isArray(targetDoc.history)) targetDoc.history = [];
      targetDoc.history.push({
        version: targetDoc.version || 1,
        fileName: targetDoc.fileName,
        fileSize: targetDoc.fileSize,
        fileUrl: targetDoc.fileUrl,
        docNumber: targetDoc.docNumber,
        status: targetDoc.status,
        archivedAt: new Date().toISOString(),
        archivedBy: userEmail || p.ownerName,
        changeReason: changeReason || 'Pembaruan berkas dokumen legalitas oleh perwakilan organisasi',
      });

      // Update fields
      targetDoc.version = (targetDoc.version || 1) + 1;
      if (title) targetDoc.title = String(title).trim();
      if (fileName) targetDoc.fileName = String(fileName).trim();
      if (fileSize) targetDoc.fileSize = Number(fileSize);
      if (fileType) targetDoc.fileType = String(fileType).trim();
      if (fileUrl) targetDoc.fileUrl = String(fileUrl).trim();
      if (fileData !== undefined) targetDoc.fileData = fileData;
      if (docNumber !== undefined) targetDoc.docNumber = String(docNumber).trim();
      if (expiryDate !== undefined) targetDoc.expiryDate = expiryDate;
      if (notes !== undefined) targetDoc.notes = String(notes).trim();

      // Replacement sends document back to review if was previously rejected or verified
      targetDoc.status = 'in_review';
      targetDoc.updatedAt = new Date().toISOString();
      targetDoc.updatedBy = userEmail || p.ownerName;

      // Audit log
      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || p.ownerEmail,
          action: `Memperbarui dokumen legalitas ${targetDoc.title} ke Versi ${targetDoc.version} pada organisasi ${p.name}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return targetDoc;
    });

    res.json(updatedDoc);
  });

  // 5. DELETE: DELETE /api/partners/:id/documents/:docId
  // Criterion 4: Pengguna berwenang dapat menghapus dokumen yang belum menjadi bukti verifikasi final;
  // Ditolak / dibatasi jika sedang dalam proses review aktif atau sudah final verified
  router.delete('/:id/documents/:docId', (req, res) => {
    const partnerId = Number(req.params.id);
    const docId = Number(req.params.docId);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userId, userEmail } = getCallerInfo(req);
    const { isOwner, isAdmin, canManage } = checkPartnerAccess(partner, role, userId, userEmail);

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki wewenang untuk menghapus dokumen legalitas organisasi ini.',
      });
    }

    const doc = (partner.legalDocuments || []).find((d) => d.id === docId);
    if (!doc) throw new HttpError(404, `Dokumen legalitas dengan id ${docId} tidak ditemukan`);

    // Criterion 4 constraint:
    // If doc.status === 'verified', it is final verification proof -> deletion is strictly blocked unless Super Admin explicitly forces it
    if (doc.status === 'verified' && !isAdmin) {
      return res.status(409).json({
        error: 'Penghapusan ditolak: Dokumen legalitas ini telah disetujui sebagai bukti verifikasi resmi (Final Verified) dan tidak dapat dihapus sembarangan. Hubungi Admin Verifikator atau gunakan opsi Ganti Dokumen.',
        code: 'FINAL_VERIFIED_DOCUMENT',
        documentId: doc.id,
        documentTitle: doc.title,
        status: doc.status,
      });
    }

    if (doc.status === 'in_review' && !isAdmin && req.query.confirmed !== 'true') {
      return res.status(409).json({
        error: 'Peringatan proses: Dokumen ini sedang dalam antrean verifikasi aktif oleh Admin. Jika Anda yakin ingin membatalkan dan menghapusnya, konfirmasikan aksi ini.',
        code: 'DOCUMENT_IN_REVIEW',
        requiresConfirmation: true,
      });
    }

    // Safe delete
    db.update((data) => {
      const p = data.partners.find((x) => x.id === partnerId);
      const idx = (p.legalDocuments || []).findIndex((d) => d.id === docId);
      if (idx !== -1) {
        const [removed] = p.legalDocuments.splice(idx, 1);

        if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
          data.adminData.auditLogs.unshift({
            id: nextId(data.adminData.auditLogs),
            user: userEmail || p.ownerEmail,
            action: `Menghapus berkas dokumen legalitas: ${removed.title} (${removed.fileName}) dari organisasi ${p.name}`,
            time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
            ip: req.ip || '127.0.0.1',
          });
        }
      }
    });

    res.json({
      message: `Dokumen "${doc.title}" berhasil dihapus dari data legalitas organisasi.`,
      deletedId: docId,
    });
  });

  // 6. VERIFIKASI ADMIN: POST /api/partners/:id/documents/:docId/verify (PBI-26 Foundation)
  // Criterion 5: Admin verifikasi dapat menyetujui / menolak dokumen legalitas
  router.post('/:id/documents/:docId/verify', (req, res) => {
    const partnerId = Number(req.params.id);
    const docId = Number(req.params.docId);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userEmail } = getCallerInfo(req);
    if (role !== 'Admin') {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya Admin Verifikator yang berwenang memvalidasi dokumen legalitas.',
      });
    }

    const { status, notes } = req.body ?? {};
    if (!['verified', 'rejected', 'in_review'].includes(status)) {
      return res.status(400).json({
        error: "Status verifikasi tidak valid. Pilihan yang diizinkan: 'verified', 'rejected', 'in_review'",
      });
    }

    const updated = db.update((data) => {
      const p = data.partners.find((x) => x.id === partnerId);
      const d = (p.legalDocuments || []).find((x) => x.id === docId);
      if (!d) throw new HttpError(404, `Dokumen dengan id ${docId} tidak ditemukan`);

      d.status = status;
      d.verifiedAt = status === 'verified' ? new Date().toISOString() : null;
      d.verifiedBy = userEmail || 'Super Admin Co-Care';
      d.adminNotes = notes ? String(notes).trim() : '';

      // Check overall partner verification readiness
      const compliance = checkVerificationReadiness(p);
      if (compliance.canBeVerified) {
        p.verifiedBadge = 'Gold Verified';
        p.legalStatus = 'Terverifikasi Kemenkumham & NIB Lengkap';
      } else if (p.verifiedBadge === 'Gold Verified') {
        p.verifiedBadge = 'Silver Verified';
        p.legalStatus = 'Dokumen Wajib Sebagian Terverifikasi';
      }

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || 'admin@co-care.id',
          action: `Verifikasi dokumen ${d.title} organisasi ${p.name} -> Status: ${status}`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return { doc: d, partnerCompliance: compliance };
    });

    res.json(updated);
  });

  // 7. VERIFIKASI ORGANISASI FINAL (PBI-26): POST /api/partners/:id/verify
  // Organisasi tidak dapat dinyatakan Verified jika dokumen wajib (akta, kemenkumham, npwp, nib) belum lengkap & valid
  router.post('/:id/verify', (req, res) => {
    const partnerId = Number(req.params.id);
    const partner = db.data.partners.find((p) => p.id === partnerId);
    if (!partner) throw new HttpError(404, `Organisasi dengan id ${partnerId} tidak ditemukan`);

    const { role, userEmail } = getCallerInfo(req);
    if (role !== 'Admin') {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya Admin Verifikator yang berwenang memverifikasi organisasi.',
      });
    }

    const { action = 'approve', notes } = req.body ?? {};
    const compliance = checkVerificationReadiness(partner);

    if (action === 'approve' && !compliance.canBeVerified) {
      return res.status(409).json({
        error: `Organisasi tidak dapat dinyatakan Verified (PBI-26): ${compliance.readinessText}. Pastikan seluruh 4 dokumen wajib (Akta, SK Kemenkumham, NPWP, NIB) sudah diunggah dan disetujui.`,
        code: 'INCOMPLETE_OR_UNVERIFIED_DOCS',
        compliance,
      });
    }

    const updatedPartner = db.update((data) => {
      const p = data.partners.find((x) => x.id === partnerId);
      if (action === 'approve') {
        p.verifiedBadge = 'Gold Verified';
        p.legalStatus = 'Terverifikasi Kemenkumham & NIB Lengkap';
        p.isVerified = true;
        p.verifiedAt = new Date().toISOString();
      } else {
        p.verifiedBadge = 'Verifikasi Ditolak';
        p.legalStatus = notes ? `Ditolak: ${String(notes).trim()}` : 'Verifikasi Ditolak oleh Admin';
        p.isVerified = false;
      }

      if (data.adminData && Array.isArray(data.adminData.auditLogs)) {
        data.adminData.auditLogs.unshift({
          id: nextId(data.adminData.auditLogs),
          user: userEmail || 'admin@co-care.id',
          action: `${action === 'approve' ? 'Menyetujui' : 'Menolak'} verifikasi final organisasi ${p.name} (PBI-26)`,
          time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
          ip: req.ip || '127.0.0.1',
        });
      }

      return { ...p, _verification: checkVerificationReadiness(p) };
    });

    res.json(updatedPartner);
  });

  return router;
}
