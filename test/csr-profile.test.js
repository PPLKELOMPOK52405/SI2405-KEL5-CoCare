import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';

const databaseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'cocare-csr-test-'));
const databaseFile = path.join(databaseDirectory, 'db.json');
process.env.DB_FILE = databaseFile;

const { db } = await import('../server/db.js');
const { default: csrProfileRouter } = await import('../server/api/csrProfile.js');

let server;
let baseUrl;

const profileInput = {
  fokusCsr: 'Pendidikan inklusif',
  pilarSdgs: '4',
  rentangAnggaran: 'Rp 10 jt - Rp 100 jt',
  wilayahPrioritas: 'Jawa Barat',
};

async function request(method, body) {
  return fetch(baseUrl, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('CSR profile API', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api', csrProfileRouter);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api/csr-profile`;
  });

  beforeEach(() => {
    db.reset();
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(databaseDirectory, { recursive: true, force: true });
  });

  test('returns an empty result and rejects update when no profile exists', async () => {
    const getResponse = await request('GET');
    assert.equal(getResponse.status, 200);
    assert.deepEqual(await getResponse.json(), { data: null });

    const putResponse = await request('PUT', profileInput);
    assert.equal(putResponse.status, 404);
    assert.equal((await putResponse.json()).code, 'PROFILE_NOT_FOUND');
  });

  test('creates, reads, and updates a profile while preserving createdAt', async () => {
    const createResponse = await request('POST', profileInput);
    assert.equal(createResponse.status, 201);
    const created = (await createResponse.json()).data;
    assert.equal(created.temaSDGsLabel, 'SDG 4: Pendidikan Berkualitas');
    assert.equal(created.fokusCsr, profileInput.fokusCsr);
    assert.equal(created.pilarSdgs, profileInput.pilarSdgs);
    assert.equal(created.organizationId, 'ORG-001');
    assert.equal(created.organizationName, 'PT Pertiwi Nusantara Tbk');
    assert.equal(created.minBudget, 10_000_000);
    assert.equal(created.maxBudget, 100_000_000);
    const savedProfile = JSON.parse(fs.readFileSync(databaseFile, 'utf8')).csrProfile;
    assert.equal(savedProfile.fokusCsr, profileInput.fokusCsr);
    assert.equal(savedProfile.organizationId, 'ORG-001');
    assert.equal(savedProfile.minBudget, 10_000_000);
    assert.equal(savedProfile.maxBudget, 100_000_000);

    const getResponse = await request('GET');
    assert.equal((await getResponse.json()).data.fokusCsr, profileInput.fokusCsr);

    const updateResponse = await request('PUT', { ...profileInput, fokusCsr: 'Literasi digital' });
    assert.equal(updateResponse.status, 200);
    const updated = (await updateResponse.json()).data;
    assert.equal(updated.fokusCsr, 'Literasi digital');
    assert.equal(updated.organizationId, created.organizationId);
    assert.equal(updated.organizationName, created.organizationName);
    assert.equal(updated.minBudget, 10_000_000);
    assert.equal(updated.maxBudget, 100_000_000);
    assert.equal(updated.createdAt, created.createdAt);
    assert.ok(updated.updatedAt);
    assert.equal(JSON.parse(fs.readFileSync(databaseFile, 'utf8')).csrProfile.fokusCsr, 'Literasi digital');
  });

  test('allows deletion when demo interests are not linked to the CSR profile', async () => {
    await request('POST', profileInput);

    const deleteResponse = await request('DELETE');
    assert.equal(deleteResponse.status, 200);
    assert.deepEqual((await (await request('GET')).json()).data, null);
    assert.equal(JSON.parse(fs.readFileSync(databaseFile, 'utf8')).csrProfile, null);
  });

  test('rejects malformed body and missing, blank, or default required values with 400', async () => {
    const invalidBodyResponse = await request('POST', ['not', 'an', 'object']);
    assert.equal(invalidBodyResponse.status, 400);
    assert.match((await invalidBodyResponse.json()).message, /objek JSON/);

    const invalidInputs = [
      { ...profileInput, fokusCsr: '' },
      { ...profileInput, fokusCsr: '   ' },
      { ...profileInput, pilarSdgs: '   ' },
      { ...profileInput, pilarSdgs: '' },
      { ...profileInput, pilarSdgs: '-- Pilih Target SDGs Utama --' },
      { ...profileInput, pilarSdgs: '18' },
      { ...profileInput, pilarSdgs: 'SDG 4: Pendidikan Berkualitas' },
      { ...profileInput, rentangAnggaran: '' },
      { ...profileInput, rentangAnggaran: '   ' },
      { ...profileInput, wilayahPrioritas: '' },
      { ...profileInput, wilayahPrioritas: '   ' },
      { ...profileInput, fokusCsr: { value: 'Pendidikan' } },
    ];

    for (const invalidInput of invalidInputs) {
      const response = await request('POST', invalidInput);
      assert.equal(response.status, 400);
    }
  });

  test('accepts and labels every official SDG pillar', async () => {
    const expectedLabels = [
      'SDG 1: Tanpa Kemiskinan',
      'SDG 2: Tanpa Kelaparan',
      'SDG 3: Kehidupan Sehat dan Sejahtera',
      'SDG 4: Pendidikan Berkualitas',
      'SDG 5: Kesetaraan Gender',
      'SDG 6: Air Bersih dan Sanitasi Layak',
      'SDG 7: Energi Bersih dan Terjangkau',
      'SDG 8: Pekerjaan Layak dan Pertumbuhan Ekonomi',
      'SDG 9: Industri, Inovasi, dan Infrastruktur',
      'SDG 10: Berkurangnya Kesenjangan',
      'SDG 11: Kota dan Permukiman yang Berkelanjutan',
      'SDG 12: Konsumsi dan Produksi yang Bertanggung Jawab',
      'SDG 13: Penanganan Perubahan Iklim',
      'SDG 14: Ekosistem Lautan',
      'SDG 15: Ekosistem Daratan',
      'SDG 16: Perdamaian, Keadilan, dan Kelembagaan yang Tangguh',
      'SDG 17: Kemitraan untuk Mencapai Tujuan',
    ];

    for (const [index, label] of expectedLabels.entries()) {
      db.reset();
      const pilarSdgs = String(index + 1);
      const response = await request('POST', { ...profileInput, pilarSdgs });
      assert.equal(response.status, 201, label);
      const { data } = await response.json();
      assert.equal(data.pilarSdgs, pilarSdgs);
      assert.equal(data.temaSDGsLabel, label);
    }
  });

  test('blocks deletion only when the CSR profile has an explicit active matching simulation', async () => {
    await request('POST', profileInput);
    db.update((data) => {
      data.csrProfile.hasActiveMatching = true;
    });

    const blockedResponse = await request('DELETE');
    assert.equal(blockedResponse.status, 400);
    const blockedBody = await blockedResponse.json();
    assert.equal(blockedBody.code, 'ACTIVE_MATCHING');
    assert.match(blockedBody.message, /matching aktif/);
    assert.ok(db.data.csrProfile);

    db.update((data) => {
      data.csrProfile.hasActiveMatching = false;
    });
    const deleteResponse = await request('DELETE');
    assert.equal(deleteResponse.status, 200);
    assert.deepEqual((await (await request('GET')).json()).data, null);
  });

  test('enforces budget BVA and accepts inclusive minimum and maximum', async () => {
    const cases = [
      ['Rp 10.000.000', 201],
      ['Rp 100 M', 201],
      ['Rp 9.999.999', 400],
      ['Rp 100.000.000.001', 400],
      ['Rp 0', 400],
      ['-Rp 10 jt', 400],
      ['Rp 500 jt - Rp -10 jt', 400],
      ['anggaran fleksibel', 400],
      ['Rp 500 jt - Rp 100 jt', 400],
      ['Rp 10 jt - Rp 100 jt', 201],
    ];

    for (const [rentangAnggaran, expectedStatus] of cases) {
      db.reset();
      const response = await request('POST', { ...profileInput, rentangAnggaran });
      assert.equal(response.status, expectedStatus, rentangAnggaran);
      if (expectedStatus === 400) {
        assert.ok((await response.json()).message);
      }
    }
  });
});
