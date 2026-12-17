import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import express from 'express';

fs.mkdirSync('data', { recursive: true });
const directory = fs.mkdtempSync(path.resolve('data/collaboration-test-'));
process.env.DB_FILE = path.join(directory, 'db.json');
process.env.COLLAB_UPLOAD_DIR = path.join(directory, 'uploads');
const { db } = await import('../server/db.js');
const { createApiRouter } = await import('../server/api/index.js');
const { collaborationStore, migrateCollaboration } = await import('../server/lib/collaboration.js');
const { issueSession } = await import('../server/lib/auth.js');
let server, base;
let company, partner, member, outsider;
const tokens = {};
const tomorrow = () => new Date(Date.now() + 86400000).toISOString();
const later = () => new Date(Date.now() + 90000000).toISOString();

async function request(url, { user = company, method = 'GET', body, token } = {}) {
  return fetch(`${base}${url}`, {
    method, headers: {
      ...(token !== null ? { Authorization: `Bearer ${token || tokens[user?.id]}` } : {}),
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
}
async function json(url, options, status = 200) {
  const response = await request(url, options);
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  return result;
}
const meetingBody = () => ({ agenda: 'Koordinasi penanaman', startsAt: tomorrow(), endsAt: later(), participantIds: [company.id, partner.id] });
const createMeeting = (user = company, body = meetingBody()) => json('/workspaces/1/meetings', { method: 'POST', user, body }, 201);
const createMessage = (user = company, text = 'Koordinasi lapangan') => json('/workspaces/1/messages', { method: 'POST', user, body: { text } }, 201);
function attachment(bytes = '%PDF-1.4\n%%EOF', type = 'application/pdf', name = 'laporan.pdf') {
  const body = new FormData();
  body.append('text', 'Dokumen koordinasi');
  body.append('attachments', new Blob([bytes], { type }), name);
  return body;
}

before(async () => {
  db.reset();
  const app = express();
  app.use('/api', createApiRouter());
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
beforeEach(() => {
  db.reset();
  const users = db.data.users;
  company = users.find((u) => u.email === 'bambang@pertiwi.co.id');
  partner = users.find((u) => u.email === 'siti@hutanlestari.org');
  member = users.find((u) => u.email === 'dewi.fin@pertiwi.co.id');
  outsider = users.find((u) => u.email === 'nadia.esg@pertiwi.co.id');
  collaborationStore();
  for (const user of [company, partner, member, outsider]) tokens[user.id] = issueSession(user.id).token;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(directory, { recursive: true, force: true });
});

test('PBI-13: create/read/update/cancel visible to participant, with history and persistence', async () => {
  const meeting = await createMeeting();
  assert.equal(meeting.createdBy, company.id);
  assert.equal(meeting.version, 1);
  const listing = await json('/workspaces/1/meetings', { user: partner });
  assert.equal(listing.items[0].agenda, meeting.agenda);
  const changed = await json(`/workspaces/1/meetings/${meeting.id}`, { method: 'PATCH', body: {
    version: 1, agenda: 'Agenda diperbarui', participantIds: [member.id],
  } });
  assert.equal(changed.version, 2);
  assert.equal(changed.participants[0].id, member.id);
  const cancel = await json(`/workspaces/1/meetings/${meeting.id}/cancel`, {
    method: 'POST', user: partner, body: { version: 2, reason: 'Cuaca buruk' },
  });
  assert.equal(cancel.status, 'CANCELLED');
  const visible = await json(`/workspaces/1/meetings/${meeting.id}`, { user: member });
  assert.equal(visible.cancellationReason, 'Cuaca buruk');
  const history = await json(`/workspaces/1/meetings/${meeting.id}/history`);
  assert.deepEqual(history.map((h) => h.action), ['CREATED', 'UPDATED', 'CANCELLED']);
  assert.equal(history[1].before.agenda, meeting.agenda);
  const disk = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e',
    "import { db } from './server/db.js'; console.log(JSON.stringify(db.data.collaboration.meetings));",
  ], { env: process.env, encoding: 'utf8' }));
  assert.equal(disk[0].status, 'CANCELLED');
});

test('PBI-13: server validates time, agenda, participants and links', async () => {
  const bad = [
    { agenda: '' }, { startsAt: 'bad' }, { endsAt: new Date(0).toISOString() },
    { startsAt: new Date(0).toISOString() }, { participantIds: [] },
    { participantIds: [outsider.id] }, { participantIds: [company.id, company.id] },
    { link: 'javascript:alert(1)' }, { agenda: 'x'.repeat(2001) },
  ];
  for (const fields of bad) await json('/workspaces/1/meetings', { method: 'POST', body: { ...meetingBody(), ...fields } }, 400);
  assert.equal(db.data.collaboration.meetings.length, 0);
});

test('PBI-13: members can create; only creator/manager can modify; stale version rejected', async () => {
  const meeting = await createMeeting(member);
  await json(`/workspaces/1/meetings/${meeting.id}`, { method: 'PATCH', user: member, body: { version: 1, agenda: 'Perubahan anggota' } });
  await json(`/workspaces/1/meetings/${meeting.id}`, { method: 'PATCH', body: { version: 1, agenda: 'Konflik' } }, 409);
  const managerMeeting = await createMeeting();
  await json(`/workspaces/1/meetings/${managerMeeting.id}`, { method: 'PATCH', user: member, body: { version: 1, agenda: 'Tanpa izin' } }, 403);
  await json(`/workspaces/1/meetings/${managerMeeting.id}/cancel`, { method: 'POST', body: { version: 1, reason: '' } }, 400);
  await json(`/workspaces/1/meetings/${managerMeeting.id}/cancel`, { method: 'POST', body: { version: 1, reason: 'Ditunda' } });
  await json(`/workspaces/1/meetings/${managerMeeting.id}`, { method: 'PATCH', body: { version: 2, agenda: 'Ubah batal' } }, 409);
});

test('PBI-13/14: authentication, workspace isolation, removed members and archive restrictions', async () => {
  for (const endpoint of ['meetings', 'messages', 'members']) {
    await json(`/workspaces/1/${endpoint}`, { token: null }, 401);
    await json(`/workspaces/1/${endpoint}`, { user: outsider }, 403);
  }
  const meeting = await createMeeting();
  const message = await createMessage();
  db.update((d) => {
    d.workspaces.push({ id: 99, name: 'Proyek lain', status: 'ACTIVE' });
    d.collaboration.members.push({ id: 'other', workspaceId: 99, userId: company.id, role: 'Project Sponsor', active: true });
  });
  await json(`/workspaces/99/meetings/${meeting.id}`, {}, 404);
  await json(`/workspaces/99/messages/${message.id}`, { method: 'PATCH', body: { version: 1, text: 'Cross project' } }, 404);
  assert.equal((await json('/workspaces/99/messages')).items.length, 0);
  const membership = db.data.collaboration.members.find((m) => m.userId === member.id);
  await json(`/workspaces/1/members/${membership.id}`, { method: 'DELETE' });
  await json('/workspaces/1/messages', { user: member }, 403);
  await json('/workspaces/1', { method: 'PATCH', body: { status: 'ARCHIVED' } });
  await json('/workspaces/1/messages', { method: 'POST', body: { text: 'Read only' } }, 409);
  await json(`/workspaces/1/meetings/${meeting.id}`, { method: 'PATCH', body: { version: 1, agenda: 'Read only' } }, 409);
  assert.equal((await json('/workspaces/1/meetings')).canWrite, false);
});

test('PBI-14: send, ordered read, edit, soft delete and immutable audit', async () => {
  const first = await createMessage(member, 'Pesan awal');
  const second = await createMessage(partner, 'Balasan mitra');
  const list = await json('/workspaces/1/messages');
  assert.equal(list.items.length, 2);
  assert.ok(list.items.some((m) => m.senderId === member.id && m.senderName === member.name));
  assert.ok(list.items.every((m, i) => !i || m.createdAt >= list.items[i - 1].createdAt));
  const edited = await json(`/workspaces/1/messages/${first.id}`, { method: 'PATCH', user: member, body: { version: 1, text: 'Pesan diperbarui' } });
  assert.equal(edited.edited, true);
  await json(`/workspaces/1/messages/${first.id}`, { method: 'PATCH', body: { version: 2, text: 'Manager tidak boleh edit' } }, 403);
  await json(`/workspaces/1/messages/${first.id}`, { method: 'PATCH', user: member, body: { version: 1, text: 'Stale' } }, 409);
  await json(`/workspaces/1/messages/${second.id}`, { method: 'DELETE', user: member, body: { version: 1, reason: 'Tidak boleh' } }, 403);
  const senderView = (await json('/workspaces/1/messages', { user: member })).items.find((m) => m.id === first.id);
  assert.equal(senderView.canDelete, false);
  const managerView = (await json('/workspaces/1/messages', { user: company })).items.find((m) => m.id === first.id);
  assert.equal(managerView.canDelete, true);
  await json(`/workspaces/1/messages/${first.id}`, { method: 'DELETE', user: member, body: { version: 2, reason: 'Kirim ulang' } }, 403);
  await json(`/workspaces/1/messages/${first.id}`, { method: 'DELETE', body: { version: 2, reason: '' } }, 400);
  await json(`/workspaces/1/messages/${first.id}`, { method: 'DELETE', body: { version: 2, reason: 'Pesan salah' } });
  const removed = (await json('/workspaces/1/messages', { user: partner })).items.find((m) => m.id === first.id);
  assert.equal(removed.text, '');
  assert.equal(removed.status, 'DELETED');
  const history = await json(`/workspaces/1/messages/${first.id}/history`, { user: member });
  assert.equal(history[1].before.text, 'Pesan awal');
  assert.equal(history[2].before.text, 'Pesan diperbarui');
  assert.equal(db.data.collaboration.messages.find((m) => m.id === first.id).text, 'Pesan diperbarui');
});

test('PBI-14: edit window, empty message, length and sender spoofing', async () => {
  await json('/workspaces/1/messages', { method: 'POST', body: { text: '   ' } }, 400);
  await json('/workspaces/1/messages', { method: 'POST', body: { text: 'a'.repeat(5001) } }, 400);
  const message = await json('/workspaces/1/messages', { method: 'POST', body: { text: 'Uji identitas', senderId: partner.id, senderName: 'Palsu' } }, 201);
  assert.equal(message.senderId, company.id);
  db.update((d) => { d.collaboration.messages[0].createdAt = new Date(Date.now() - 16 * 60000).toISOString(); });
  await json(`/workspaces/1/messages/${message.id}`, { method: 'PATCH', body: { version: 1, text: 'Terlambat' } }, 409);
  await json(`/workspaces/1/messages/${message.id}/history`, { user: member }, 403);
});

test('PBI-14: real private upload/download, signature validation and cleanup', async () => {
  const message = await json('/workspaces/1/messages', { method: 'POST', body: attachment() }, 201);
  const file = message.attachments[0];
  assert.equal(file.storedName, undefined);
  const endpoint = `/workspaces/1/messages/${message.id}/attachments/${file.id}`;
  const download = await request(endpoint, { user: partner });
  assert.equal(download.status, 200);
  assert.equal(await download.text(), '%PDF-1.4\n%%EOF');
  assert.match(download.headers.get('content-disposition'), /attachment/);
  await json(endpoint, { user: outsider }, 403);
  await json(endpoint, { token: null }, 401);
  const filesBefore = fs.readdirSync(process.env.COLLAB_UPLOAD_DIR).length;
  await json('/workspaces/1/messages', { method: 'POST', body: attachment('<script>bad</script>') }, 400);
  await json('/workspaces/1/messages', { method: 'POST', body: attachment('bad', 'text/html', 'page.html') }, 400);
  assert.equal(fs.readdirSync(process.env.COLLAB_UPLOAD_DIR).length, filesBefore);
  await json(`/workspaces/1/messages/${message.id}`, { method: 'DELETE', body: { version: 1, reason: 'Tarik berkas' } });
  await json(endpoint, {}, 404);
  assert.equal(fs.readdirSync(process.env.COLLAB_UPLOAD_DIR).length, filesBefore, 'Audit retains original bytes');
});

test('PBI-14: file size/count limits and attachment-only message', async () => {
  await json('/workspaces/1/messages', { method: 'POST', body: attachment(Buffer.alloc(10 * 1024 * 1024 + 1)) }, 400);
  const body = attachment();
  for (let i = 0; i < 5; i++) body.append('attachments', new Blob(['%PDF-1.4'], { type: 'application/pdf' }), `${i}.pdf`);
  await json('/workspaces/1/messages', { method: 'POST', body }, 400);
  const onlyFile = attachment(); onlyFile.delete('text');
  const sent = await json('/workspaces/1/messages', { method: 'POST', body: onlyFile }, 201);
  assert.equal(sent.text, '');
  assert.equal(sent.attachments.length, 1);
});

test('PBI-14: pagination has stable cursor, no duplicated messages', async () => {
  for (let i = 0; i < 52; i++) await createMessage(company, `Pesan ${i}`);
  const page = await json('/workspaces/1/messages');
  assert.equal(page.items.length, 50);
  const previous = await json(`/workspaces/1/messages?before=${page.nextCursor}`);
  assert.equal(previous.items.length, 2);
  assert.equal(new Set([...page.items, ...previous.items].map((m) => m.id)).size, 52);
});

test('Legacy state cannot read/overwrite collaboration or inject project members', async () => {
  const meeting = await createMeeting();
  const message = await createMessage();
  const state = await json('/state', { token: null });
  assert.equal(state.collaboration, undefined);
  assert.equal(state.workspaceData.messages, undefined);
  assert.equal(state.workspaceData.meetings, undefined);
  const old = await json('/workspace', { token: null });
  assert.equal(old.messages, undefined);
  await json('/workspace/messages', { method: 'POST', body: { text: 'Bypass' }, token: null }, 410);
  await json('/workspace/meetings', { token: null }, 410);
  await json('/state/reset', { method: 'POST', token: null }, 401);
  await json('/state', { method: 'PUT', token: null, body: {
    workspaceData: { ...old, members: [{ userId: outsider.id, role: 'Project Sponsor' }], meetings: [], messages: [] },
    collaboration: { members: [] },
  } });
  assert.equal((await json('/workspaces/1/meetings')).items[0].id, meeting.id);
  assert.equal((await json('/workspaces/1/messages')).items[0].id, message.id);
  await json('/workspaces/1/meetings', { user: outsider }, 403);
  assert.equal(migrateCollaboration(db.data), false);
});

test('Scoped membership management and workspace deletion protect relationships', async () => {
  await json('/workspaces/1/members', { method: 'POST', user: member, body: { email: outsider.email, role: 'Field Officer' } }, 403);
  const invited = await json('/workspaces/1/members', { method: 'POST', body: { email: outsider.email, role: 'Field Officer' } }, 201);
  assert.equal((await json('/workspaces/1/messages', { user: outsider })).items.length, 0);
  await json('/workspaces/1/members', { method: 'POST', body: { email: outsider.email, role: 'Field Officer' } }, 409);
  await json(`/workspaces/1/members/${invited.id}`, { method: 'DELETE' });
  await json('/workspaces/1/messages', { user: outsider }, 403);
  await createMessage();
  db.update((d) => { Object.assign(d.workspaces[0], { hasDocuments: false, hasBudgets: false, hasReports: false }); });
  await json('/workspaces/1', { method: 'DELETE' }, 400);
});
