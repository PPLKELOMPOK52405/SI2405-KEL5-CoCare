import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { requireAuth } from '../lib/auth.js';
import { HttpError } from '../lib/crud.js';
import { accessWorkspace, findRecord, requireVersion, textField, audit, sameId, publicMembers } from '../lib/collaboration.js';

function validateMeeting(body, access, previous) {
  const agenda = textField(body.agenda, 'Agenda', 2000);
  const start = Date.parse(body.startsAt);
  const end = Date.parse(body.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new HttpError(400, 'Waktu selesai harus setelah waktu mulai yang valid.');
  }
  if ((!previous || previous.startsAt !== new Date(start).toISOString()) && start <= Date.now()) {
    throw new HttpError(400, 'Jadwal baru harus berada di masa depan.');
  }
  const participants = body.participantIds;
  const members = publicMembers(access);
  if (!Array.isArray(participants) || !participants.length ||
    new Set(participants.map(String)).size !== participants.length ||
    participants.some((id) => !members.some((m) => sameId(m.userId, id)))) {
    throw new HttpError(400, 'Pilih minimal satu peserta aktif dari proyek ini tanpa duplikasi.');
  }
  const location = textField(body.location ?? '', 'Lokasi', 250, false);
  const link = textField(body.link ?? '', 'Tautan', 1000, false);
  if (link) {
    let url;
    try { url = new URL(link); } catch { throw new HttpError(400, 'Tautan pertemuan tidak valid.'); }
    if (!['http:', 'https:'].includes(url.protocol)) throw new HttpError(400, 'Gunakan tautan HTTP atau HTTPS.');
  }
  return { agenda, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(),
    participantIds: participants, location, link };
}

function present(item, req, access) {
  const rest = { ...item };
  delete rest.history;
  return { ...rest,
    hasEnded: Date.parse(item.endsAt) <= Date.now(),
    participants: item.participantIds.map((id) => {
      const u = (db.data.users || []).find((u) => sameId(u.id, id));
      return { id, name: u?.name || 'Anggota tidak aktif' };
    }),
    canManage: access.workspace.status === 'ACTIVE' && item.status === 'SCHEDULED' &&
      (sameId(item.createdBy, req.authUser.id) || access.manager),
  };
}

export function createMeetingsRouter() {
  const router = Router({ mergeParams: true });
  router.use(requireAuth);
  router.get('/', (req, res) => {
    const access = accessWorkspace(req);
    const items = access.store.meetings.filter((m) => sameId(m.workspaceId, access.workspace.id))
      .filter((m) => !req.query.status || m.status === req.query.status)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((m) => present(m, req, access));
    res.json({ items, members: publicMembers(access), canWrite: access.workspace.status === 'ACTIVE' });
  });
  router.post('/', (req, res) => {
    const access = accessWorkspace(req, true);
    const fields = validateMeeting(req.body || {}, access);
    const now = new Date().toISOString();
    const meeting = { ...fields, id: randomUUID(), workspaceId: access.workspace.id,
      createdBy: req.authUser.id, creatorName: req.authUser.name, createdAt: now, updatedAt: now,
      status: 'SCHEDULED', version: 1, history: [] };
    audit(meeting, req.authUser, 'CREATED');
    db.update(() => access.store.meetings.push(meeting));
    res.status(201).json(present(meeting, req, access));
  });
  router.get('/:id', (req, res) => {
    const access = accessWorkspace(req);
    res.json(present(findRecord(access.store.meetings, req), req, access));
  });
  router.get('/:id/history', (req, res) => {
    const access = accessWorkspace(req);
    res.json(findRecord(access.store.meetings, req).history);
  });
  const change = (cancel) => (req, res) => {
    const access = accessWorkspace(req, true);
    const item = findRecord(access.store.meetings, req);
    if (!sameId(item.createdBy, req.authUser.id) && !access.manager) throw new HttpError(403, 'Hanya pembuat atau pengelola yang dapat mengubah jadwal.');
    requireVersion(item, req.body);
    if (item.status !== 'SCHEDULED') throw new HttpError(409, 'Pertemuan sudah dibatalkan.');
    const fields = cancel ? { status: 'CANCELLED', cancellationReason: textField(req.body.reason, 'Alasan pembatalan', 1000) }
      : validateMeeting({ ...item, ...req.body }, access, item);
    const before = { ...item };
    delete before.history;
    db.update(() => {
      audit(item, req.authUser, cancel ? 'CANCELLED' : 'UPDATED', before);
      Object.assign(item, fields, { version: item.version + 1, updatedAt: new Date().toISOString() });
    });
    res.json(present(item, req, access));
  };
  router.patch('/:id', change(false));
  router.post('/:id/cancel', change(true));
  return router;
}
