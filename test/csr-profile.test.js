import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';

const databaseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'cocare-csr-test-'));
process.env.DB_FILE = path.join(databaseDirectory, 'db.json');

const { db } = await import('../server/db.js');
const { default: csrProfileRouter } = await import('../server/api/csrProfile.js');

let server;
let baseUrl;

const profileInput = {
  fokusCSR: 'Pendidikan inklusif',
  temaSDGs: '4',
  rentangAnggaran: 'Rp 100 jt - Rp 250 jt',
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
    assert.equal(created.temaSDGsLabel, 'SDG 4 — Pendidikan Bermutu');

    const getResponse = await request('GET');
    assert.equal((await getResponse.json()).data.fokusCSR, profileInput.fokusCSR);

    const updateResponse = await request('PUT', { ...profileInput, fokusCSR: 'Literasi digital' });
    assert.equal(updateResponse.status, 200);
    const updated = (await updateResponse.json()).data;
    assert.equal(updated.fokusCSR, 'Literasi digital');
    assert.equal(updated.createdAt, created.createdAt);
    assert.notEqual(updated.updatedAt, created.updatedAt);
  });

  test('allows deletion when demo interests are not linked to the CSR profile', async () => {
    await request('POST', profileInput);

    const deleteResponse = await request('DELETE');
    assert.equal(deleteResponse.status, 200);
    assert.deepEqual((await (await request('GET')).json()).data, null);
  });

  test('blocks deletion only when the CSR profile has an explicit active matching simulation', async () => {
    await request('POST', profileInput);
    db.update((data) => {
      data.csrProfileMatching = { status: 'Mutual Match' };
    });

    const blockedResponse = await request('DELETE');
    assert.equal(blockedResponse.status, 409);
    assert.equal((await blockedResponse.json()).code, 'ACTIVE_MATCHING');
    assert.ok(db.data.csrProfile);

    db.update((data) => {
      data.csrProfileMatching.status = 'Selesai';
    });
    const deleteResponse = await request('DELETE');
    assert.equal(deleteResponse.status, 200);
    assert.deepEqual((await (await request('GET')).json()).data, null);
  });
});
