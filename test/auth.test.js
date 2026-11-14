import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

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

describe('Sistem Autentikasi dan Login Multi-Role Co-Care', () => {
  test('GET /api/auth/demo-accounts mengembalikan 4 role akun demo utama', async () => {
    const res = await fetch(`${baseUrl}/auth/demo-accounts`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(Array.isArray(data), true);
    assert.equal(data.length, 4);

    const roles = data.map((d) => d.role);
    assert.ok(roles.includes('Perusahaan'));
    assert.ok(roles.includes('Mitra'));
    assert.ok(roles.includes('Admin'));
    assert.ok(roles.includes('Pengunjung'));
  });

  test('POST /api/auth/login berhasil untuk role Perusahaan (PT Pertiwi Nusantara)', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bambang@pertiwi.co.id',
        password: 'password123',
        role: 'Perusahaan',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.email, 'bambang@pertiwi.co.id');
    assert.equal(body.user.role, 'Perusahaan');
    assert.ok(body.token);
  });

  test('POST /api/auth/login berhasil untuk role Mitra (Yayasan Hutan Lestari)', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'siti@hutanlestari.org',
        password: 'password123',
        role: 'Mitra',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.role, 'Mitra');
  });

  test('POST /api/auth/login berhasil untuk role Admin', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@cocare.id',
        password: 'password123',
        role: 'Admin',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.role, 'Admin');
  });

  test('POST /api/auth/login berhasil untuk role Pengunjung', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'pengunjung@demo.id',
        password: 'password123',
        role: 'Pengunjung',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.role, 'Pengunjung');
  });

  test('Validasi menolak email yang tidak terdaftar dengan 401', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unknown@tidakada.com',
        password: 'password123',
      }),
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.ok(body.error.includes('tidak terdaftar'));
  });

  test('Validasi menolak password yang salah dengan 401', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bambang@pertiwi.co.id',
        password: 'wrong_password_xyz',
      }),
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.ok(body.error.includes('Password yang Anda masukkan salah'));
  });

  test('Validasi menolak akun dengan status tidak aktif (Menunggu Review) dengan 403', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'pending@mitra.org',
        password: 'password123',
      }),
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.ok(body.error.includes('Menunggu Review'));
  });

  test('POST /api/auth/logout berhasil mengembalikan pesan sukses', async () => {
    const res = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
  });
});
