import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('PBI-05 (Program CSR & Proposal) & PBI-06 (Target Penerima Manfaat)', () => {
  test('PBI-05 AC-1: Validasi menolak penambahan program jika field wajib kosong', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
  });

  test('PBI-05 AC-1: Validasi menolak jika budget <= 0', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Program Uji Validasi Budget',
        partner_id: 1,
        category: 'Lingkungan',
        location: 'Semarang',
        budget: -500000,
        timeline: '2026',
        objectives: 'Tujuan uji',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /budget|anggaran/i);
  });

  test('PBI-06 AC-3: Validasi menolak target penerima manfaat jika target_count <= 0', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Petani Tambak',
        target_count: 0,
        unit: 'KK',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /angka lebih dari 0/i);
  });

  test('PBI-06 AC-3: Validasi menolak target penerima manfaat jika satuan (unit) kosong', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Petani Tambak',
        target_count: 100,
        unit: '',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /satuan/i);
  });
});
