import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;
let adminToken;
let companyToken;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

});

beforeEach(async () => {
  db.reset();
  for (const account of [
    ['admin@cocare.id', 'Admin'],
    ['bambang@pertiwi.co.id', 'Perusahaan'],
  ]) {
    const response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account[0], password: 'password123', role: account[1] }),
    });
    const data = await response.json();
    if (account[1] === 'Admin') adminToken = data.token;
    else companyToken = data.token;
  }
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  db.reset();
});

function headers(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

function addProfile(documents = []) {
  return db.update((data) => {
    const profile = {
      id: 88,
      userId: 11,
      organizationName: 'Yayasan Uji Verifikasi',
      legalDocuments: documents,
      verificationStatus: 'Pending',
    };
    data.partnerProfiles.push(profile);
    return profile;
  });
}

async function createReview(token = adminToken) {
  return fetch(`${baseUrl}/admin/verifications`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ profileId: 88 }),
  });
}

describe('PBI-26: pemeriksaan verifikasi organisasi', () => {
  test('API menolak akun tanpa sesi Admin walau header role dipalsukan', async () => {
    const unauthenticated = await fetch(`${baseUrl}/admin/verifications`, {
      headers: { 'x-user-role': 'Admin' },
    });
    assert.equal(unauthenticated.status, 401);

    const company = await fetch(`${baseUrl}/admin/verifications`, {
      headers: headers(companyToken),
    });
    assert.equal(company.status, 403);
  });

  test('Admin membuat draft dari dokumen, mencegah duplikat, dan dapat membatalkannya', async () => {
    addProfile([{ id: 'doc-1', name: 'Akta', type: 'Akta', documentNumber: 'AHU-1', fileName: 'akta.pdf', storedName: 'akta-storage.pdf' }]);
    const created = await createReview();
    assert.equal(created.status, 201);
    const record = await created.json();
    assert.equal(record.status, 'Pending');
    assert.equal(record.documents.length, 1);

    assert.equal((await createReview()).status, 409);
    assert.equal((await fetch(`${baseUrl}/admin/verifications/${record.id}`, {
      method: 'DELETE', headers: headers(adminToken),
    })).status, 204);
    assert.equal(db.data.adminData.verifications.find((item) => item.id === record.id).cancelledAt !== undefined, true);
  });

  test('dokumen tidak lengkap tetap Pending dan keputusan final dikoreksi dengan riwayat', async () => {
    addProfile([]);
    const created = await createReview();
    const record = await created.json();

    const incomplete = await fetch(`${baseUrl}/admin/verifications/${record.id}`, {
      method: 'PATCH',
      headers: headers(adminToken),
      body: JSON.stringify({ status: 'Verified', reason: 'Dokumen sudah diperiksa dengan teliti.' }),
    });
    assert.equal(incomplete.status, 422);
    assert.equal(db.data.partnerProfiles[0].verificationStatus, 'Pending');
    assert.equal(db.data.adminData.verifications.find((item) => item.id === record.id).status, 'Pending');

    db.update((data) => {
      data.partnerProfiles[0].legalDocuments = [
        { id: 'doc-1', name: 'Akta', type: 'Akta', documentNumber: 'AHU-1', fileName: 'akta.pdf', storedName: 'akta-storage.pdf' },
      ];
    });
    db.update((data) => {
      data.adminData.verifications.find((item) => item.id === record.id).documents = data.partnerProfiles[0].legalDocuments;
    });

    const verified = await fetch(`${baseUrl}/admin/verifications/${record.id}`, {
      method: 'PATCH',
      headers: headers(adminToken),
      body: JSON.stringify({ status: 'Verified', reason: 'Akta dan identitas legalitas telah sesuai.' }),
    });
    assert.equal(verified.status, 200);
    assert.equal(db.data.partnerProfiles[0].verificationStatus, 'Verified');

    const rejected = await fetch(`${baseUrl}/admin/verifications/${record.id}`, {
      method: 'PATCH',
      headers: headers(adminToken),
      body: JSON.stringify({ status: 'Rejected', reason: 'Nomor legalitas perlu dikonfirmasi kembali.' }),
    });
    assert.equal(rejected.status, 200);
    const corrected = await rejected.json();
    assert.equal(corrected.history.length, 4);
    assert.equal(corrected.history.at(-1).previousStatus, 'Verified');
    const organizations = await fetch(`${baseUrl}/admin/verifications`, {
      headers: headers(adminToken),
    });
    assert.equal((await organizations.json()).organizations[0].canStartReview, false);
    assert.equal((await fetch(`${baseUrl}/admin/verifications/${record.id}`, {
      method: 'DELETE', headers: headers(adminToken),
    })).status, 409);
  });
});
