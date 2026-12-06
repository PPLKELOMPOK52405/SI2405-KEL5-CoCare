import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const databaseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'cocare-partner-profile-'));
const databaseFile = path.join(databaseDirectory, 'db.json');
const legalDocumentDirectory = path.join(databaseDirectory, 'legal-documents');
process.env.DB_FILE = databaseFile;
process.env.LEGAL_DOCUMENT_UPLOAD_DIR = legalDocumentDirectory;

const { db } = await import('../../server/db.js');
const { issueSession } = await import('../../server/lib/auth.js');
const { default: partnerProfilesRouter } = await import('../../server/api/partnerProfiles.js');

const mitraEmail = 'siti@hutanlestari.org';
const secondMitraEmail = 'arif.mne@gmail.com';
const thirdMitraEmail = 'hutanlestari@org.id';
const validProfile = {
  visi: 'Mewujudkan masyarakat tangguh dan lestari.',
  misi: 'Mengembangkan program sosial berbasis kebutuhan warga.',
  pengalaman: 'Melaksanakan program konservasi dan pemberdayaan warga sejak 2018.',
  portofolio: 'Restorasi pesisir dan pelatihan ekonomi lokal.',
  informasiLegalitas: 'Akta yayasan AHU-0014298.AH.01.04 Tahun 2018.',
};

let server;
let baseUrl;

async function request(pathname, { method = 'GET', body, email = mitraEmail } = {}) {
  const user = db.data.users.find((account) => account.email === email);
  const token = issueSession(user.id).token;
  return fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function createProfile(body = validProfile, email = mitraEmail) {
  return request('/', { method: 'POST', body, email });
}

describe('Partner profile API', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/partner-profiles', partnerProfilesRouter);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api/partner-profiles`;
  });

  beforeEach(() => {
    db.reset();
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(databaseDirectory, { recursive: true, force: true });
  });

  test('creates a Pending profile, reads the current Mitra profile, and persists JSON', async () => {
    const createResponse = await createProfile();
    assert.equal(createResponse.status, 201);
    const created = (await createResponse.json()).data;
    assert.equal(created.organizationName, 'Yayasan Hutan Lestari');
    assert.equal(created.organizationId, 'ORG-002');
    assert.equal(created.verificationStatus, 'Pending');
    assert.equal(created.hasActiveProject, false);
    assert.equal(created.visi, validProfile.visi);

    const savedProfile = JSON.parse(fs.readFileSync(databaseFile, 'utf8')).partnerProfiles[0];
    assert.equal(savedProfile.id, created.id);
    assert.equal(savedProfile.informasiLegalitas, validProfile.informasiLegalitas);

    const meResponse = await request('/me');
    assert.equal(meResponse.status, 200);
    assert.equal((await meResponse.json()).data.id, created.id);
  });

  test('updates an owned profile without changing its identity or active-project flag', async () => {
    const created = (await (await createProfile()).json()).data;
    db.update((data) => {
      data.partnerProfiles[0].hasActiveProject = true;
    });

    const updatedResponse = await request(`/${created.id}`, {
      method: 'PUT',
      body: {
        ...validProfile,
        visi: 'Membangun masyarakat mandiri dengan lingkungan yang lestari.',
        verificationStatus: 'Verified',
      },
    });

    assert.equal(updatedResponse.status, 200);
    const updated = (await updatedResponse.json()).data;
    assert.equal(updated.visi, 'Membangun masyarakat mandiri dengan lingkungan yang lestari.');
    assert.equal(updated.verificationStatus, 'Pending');
    assert.equal(updated.organizationId, created.organizationId);
    assert.equal(updated.userId, created.userId);
    assert.equal(updated.hasActiveProject, true);
    assert.ok(updated.updatedAt);
  });

  test('verifiedOnly returns Verified profiles and omits Pending profiles', async () => {
    const pendingResponse = await createProfile();
    assert.equal(pendingResponse.status, 201);
    const verifiedResponse = await createProfile(
      { ...validProfile, verificationStatus: 'Verified' },
      secondMitraEmail,
    );
    assert.equal(verifiedResponse.status, 201);
    const rejectedResponse = await createProfile(
      { ...validProfile, verificationStatus: 'Rejected' },
      thirdMitraEmail,
    );
    assert.equal(rejectedResponse.status, 201);

    db.update((data) => {
      data.partnerProfiles[1].verificationStatus = 'Verified';
      data.partnerProfiles[2].verificationStatus = 'Rejected';
    });

    const publicResponse = await request('/?verifiedOnly=true');
    assert.equal(publicResponse.status, 200);
    const publicProfiles = (await publicResponse.json()).data;
    assert.equal(publicProfiles.length, 1);
    assert.equal(publicProfiles[0].verificationStatus, 'Verified');

    const allResponse = await request('/', { email: 'admin@cocare.id' });
    const allProfiles = (await allResponse.json()).data;
    assert.equal(allProfiles.length, 3);
    assert.deepEqual(
      allProfiles.map((profile) => profile.verificationStatus).sort(),
      ['Pending', 'Rejected', 'Verified'],
    );
  });

  test('rejects empty required fields and values outside the inclusive 20-1000 character bounds', async () => {
    const invalidProfiles = [
      { ...validProfile, visi: '' },
      { ...validProfile, visi: '   ' },
      { ...validProfile, misi: ' ' },
      { ...validProfile, pengalaman: '' },
      { ...validProfile, informasiLegalitas: '' },
      { ...validProfile, informasiLegalitas: '   ' },
      { ...validProfile, informasiLegalitas: '12' },
      { ...validProfile, visi: 'v'.repeat(19) },
      { ...validProfile, visi: 'v'.repeat(1001) },
      { ...validProfile, pengalaman: 'e'.repeat(19) },
      { ...validProfile, pengalaman: 'e'.repeat(1001) },
      { ...validProfile, portofolio: { detail: 'not text' } },
      { ...validProfile, verificationStatus: 'Disetujui' },
    ];

    for (const profile of invalidProfiles) {
      const response = await createProfile(profile);
      assert.equal(response.status, 400, JSON.stringify(profile));
      assert.ok((await response.json()).message);
    }

    for (const profile of [
      { ...validProfile, visi: 'v'.repeat(20) },
      { ...validProfile, visi: 'v'.repeat(1000) },
      { ...validProfile, pengalaman: 'e'.repeat(20) },
      { ...validProfile, pengalaman: 'e'.repeat(1000) },
      { ...validProfile, informasiLegalitas: '12345', verificationStatus: 'Rejected' },
    ]) {
      db.reset();
      const response = await createProfile(profile);
      assert.equal(response.status, 201);
    }
  });

  test('blocks deletion for active projects and deletes inactive profiles', async () => {
    const created = (await (await createProfile()).json()).data;
    db.update((data) => {
      data.partnerProfiles[0].hasActiveProject = true;
    });

    const blockedResponse = await request(`/${created.id}`, { method: 'DELETE' });
    assert.equal(blockedResponse.status, 400);
    assert.equal(
      (await blockedResponse.json()).message,
      'Profil mitra tidak dapat dihapus karena masih terikat pada proyek aktif.',
    );
    assert.equal(db.data.partnerProfiles.length, 1);

    db.update((data) => {
      data.partnerProfiles[0].hasActiveProject = false;
    });
    const deleteResponse = await request(`/${created.id}`, { method: 'DELETE' });
    assert.equal(deleteResponse.status, 200);
    assert.equal(db.data.partnerProfiles.length, 0);
  });

  test('requires an active Mitra account for the private profile endpoint', async () => {
    const noIdentityResponse = await fetch(`${baseUrl}/me`);
    assert.equal(noIdentityResponse.status, 401);

    const companyResponse = await request('/me', {
      email: 'bambang@pertiwi.co.id',
    });
    assert.equal(companyResponse.status, 403);
  });

  test('stores real legal files and requires a session to view them', async () => {
    const created = (await (await createProfile()).json()).data;
    const token = issueSession(db.data.users.find((user) => user.email === mitraEmail).id).token;
    const form = new FormData();
    form.append('name', 'Akta Yayasan');
    form.append('type', 'Akta');
    form.append('documentNumber', 'AHU-001');
    form.append('file', new Blob(['berkas legal asli']), 'akta.pdf');

    const uploaded = await fetch(`${baseUrl}/${created.id}/documents`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
    });
    assert.equal(uploaded.status, 201);
    const document = (await uploaded.json()).data;
    assert.ok(document.storedName);

    const noSession = await fetch(`${baseUrl}/${created.id}/documents/${document.id}/file`, {
      headers: { 'x-user-email': mitraEmail },
    });
    assert.equal(noSession.status, 401);

    const downloaded = await fetch(`${baseUrl}/${created.id}/documents/${document.id}/file`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(downloaded.status, 200);
    assert.equal(await downloaded.text(), 'berkas legal asli');

    const changedStatus = await request(`/${created.id}`, {
      method: 'PUT', body: { ...validProfile, verificationStatus: 'Verified' },
    });
    assert.equal(changedStatus.status, 200);
    assert.equal((await changedStatus.json()).data.verificationStatus, 'Pending');
  });
});
