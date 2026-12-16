import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';
import { requireAuth, requireRoles } from '../lib/auth.js';

const STATUSES = ['Pending', 'Verified', 'Rejected'];

function list(data) {
  data.adminData.verifications = Array.isArray(data.adminData.verifications)
    ? data.adminData.verifications
    : [];
  return data.adminData.verifications;
}

function appendAudit(data, actor, action) {
  data.adminData.auditLogs = Array.isArray(data.adminData.auditLogs)
    ? data.adminData.auditLogs
    : [];
  data.adminData.auditLogs.unshift({
    id: nextId(data.adminData.auditLogs),
    user: actor.email,
    action,
    time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
    ip: 'server',
  });
}

function documentsFor(profile) {
  return Array.isArray(profile.legalDocuments) ? profile.legalDocuments : [];
}

function isComplete(documents) {
  return documents.length > 0 && documents.every((document) =>
    ['name', 'type', 'documentNumber', 'fileName'].every((key) =>
      String(document?.[key] || '').trim(),
    ),
  ) && documents.every((document) => String(document?.storedName || '').trim());
}

function withOrganization(record, data) {
  const profile = data.partnerProfiles.find(
    (item) => String(item.id) === String(record.profileId),
  );
  return {
    ...record,
    organization: profile
      ? {
          id: profile.id,
          name: profile.organizationName,
          ownerId: profile.userId,
          documents: documentsFor(profile),
          verificationStatus: profile.verificationStatus || 'Pending',
          verificationReason: profile.verificationReason || '',
        }
      : null,
  };
}

export function createOrganizationVerificationsRouter() {
  const router = Router();
  router.use(requireAuth, requireRoles('Admin'));

  router.get('/', (req, res) => {
    const data = db.data;
    const records = list(data)
      .filter((record) => record.profileId !== undefined)
      .map((record) => withOrganization(record, data));
    const reviewedProfileIds = new Set(records
      .filter((record) => record.cancelledAt === undefined)
      .map((record) => String(record.profileId)));
    const organizations = (data.partnerProfiles || []).map((profile) => ({
      id: profile.id,
      name: profile.organizationName,
      status: profile.verificationStatus || 'Pending',
      documents: documentsFor(profile),
      canStartReview: !reviewedProfileIds.has(String(profile.id)),
    }));
    res.json({ records, organizations });
  });

  router.get('/:id', (req, res) => {
    const data = db.data;
    const record = list(data).find((item) => String(item.id) === String(req.params.id));
    if (!record || record.profileId === undefined) throw new HttpError(404, 'Catatan pemeriksaan tidak ditemukan.');
    res.json(withOrganization(record, data));
  });

  router.post('/', (req, res) => {
    const profile = (db.data.partnerProfiles || []).find(
      (item) => String(item.id) === String(req.body?.profileId),
    );
    if (!profile) throw new HttpError(404, 'Profil organisasi tidak ditemukan.');
    const existing = list(db.data).find((item) =>
      String(item.profileId) === String(profile.id)
        && item.cancelledAt === undefined,
    );
    if (existing) throw new HttpError(409, 'Catatan pemeriksaan untuk organisasi ini sudah ada.');

    const record = db.update((data) => {
      const records = list(data);
      const now = new Date().toISOString();
      const created = {
        id: nextId(records),
        profileId: profile.id,
        orgName: profile.organizationName,
        type: profile.type || 'Organisasi',
        status: 'Pending',
        reason: '',
        documents: documentsFor(profile).map((document) => ({ ...document })),
        isDraft: true,
        history: [{ status: 'Pending', reason: '', actor: req.authUser.email, at: now }],
        createdAt: now,
        updatedAt: now,
      };
      records.push(created);
      appendAudit(data, req.authUser, `Membuat catatan pemeriksaan organisasi ${created.orgName}`);
      return created;
    });
    res.status(201).json(withOrganization(record, db.data));
  });

  router.patch('/:id', (req, res) => {
    const status = String(req.body?.status || '');
    const reason = String(req.body?.reason || '').trim();
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Status harus Pending, Verified, atau Rejected.');
    if (reason.length < 8) throw new HttpError(400, 'Alasan keputusan wajib diisi minimal 8 karakter.');
    if (reason.length > 1000) throw new HttpError(400, 'Alasan keputusan maksimal 1000 karakter.');

    const existing = list(db.data).find((item) => String(item.id) === String(req.params.id));
    if (!existing || existing.profileId === undefined) throw new HttpError(404, 'Catatan pemeriksaan tidak ditemukan.');
    const currentProfile = (db.data.partnerProfiles || []).find(
      (item) => String(item.id) === String(existing.profileId),
    );
    const currentDocuments = currentProfile ? documentsFor(currentProfile) : [];
    if (status === 'Verified' && !isComplete(currentDocuments)) {
      const pendingReason = 'Dokumen legalitas belum lengkap. Lengkapi dokumen sebelum menetapkan Verified.';
      db.update((data) => {
        const record = list(data).find((item) => String(item.id) === String(req.params.id));
        const profile = (data.partnerProfiles || []).find(
          (item) => String(item.id) === String(record.profileId),
        );
        const now = new Date().toISOString();
        const previousStatus = record.status;
        record.status = 'Pending';
        record.reason = pendingReason;
        record.documents = documentsFor(profile || {}).map((document) => ({ ...document }));
        record.isDraft = false;
        record.updatedAt = now;
        record.history = Array.isArray(record.history) ? record.history : [];
        record.history.push({ status: 'Pending', reason: pendingReason, previousStatus, actor: req.authUser.email, at: now });
        if (profile) {
          profile.verificationStatus = 'Pending';
          profile.verificationReason = pendingReason;
          profile.updatedAt = now;
        }
        appendAudit(data, req.authUser, `Menahan verifikasi ${record.orgName} karena dokumen belum lengkap`);
      });
      throw new HttpError(422, pendingReason);
    }

    const updated = db.update((data) => {
      const record = list(data).find((item) => String(item.id) === String(req.params.id));
      if (!record || record.profileId === undefined) throw new HttpError(404, 'Catatan pemeriksaan tidak ditemukan.');
      const profile = (data.partnerProfiles || []).find(
        (item) => String(item.id) === String(record.profileId),
      );
      if (!profile) throw new HttpError(404, 'Profil organisasi tidak ditemukan.');
      const previousStatus = record.status;
      const now = new Date().toISOString();
      record.status = status;
      record.reason = reason;
      record.documents = documentsFor(profile).map((document) => ({ ...document }));
      record.isDraft = false;
      record.updatedAt = now;
      record.history = Array.isArray(record.history) ? record.history : [];
      record.history.push({ status, reason, previousStatus, actor: req.authUser.email, at: now });
      profile.verificationStatus = status;
      profile.verificationReason = reason;
      profile.updatedAt = now;
      appendAudit(data, req.authUser, `Mengubah verifikasi ${record.orgName}: ${previousStatus} menjadi ${status}`);
      return record;
    });
    res.json(withOrganization(updated, db.data));
  });

  router.delete('/:id', (req, res) => {
    db.update((data) => {
      const record = list(data).find((item) => String(item.id) === String(req.params.id));
      if (!record || record.profileId === undefined) throw new HttpError(404, 'Catatan pemeriksaan tidak ditemukan.');
      if (!record.isDraft || record.status !== 'Pending') {
        throw new HttpError(409, 'Keputusan pemeriksaan tidak dapat dihapus. Koreksi keputusan dengan catatan riwayat.');
      }
      const now = new Date().toISOString();
      record.cancelledAt = now;
      record.cancelledBy = req.authUser.email;
      record.isDraft = false;
      record.history.push({ action: 'CANCELLED', actor: req.authUser.email, at: now });
      appendAudit(data, req.authUser, `Membatalkan draft pemeriksaan organisasi ${record.orgName}`);
    });
    res.status(204).end();
  });

  return router;
}
