import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

let ADMIN_HEADERS = {
  'Content-Type': 'application/json',
  'x-user-email': 'admin@cocare.id',
  'x-user-role': 'Admin',
};

const COMPANY_HEADERS = {
  'Content-Type': 'application/json',
  'x-user-email': 'bambang@pertiwi.co.id',
  'x-user-role': 'Perusahaan',
};

before(async () => {
  db.reset();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@cocare.id', password: 'password123', role: 'Admin' }),
  });
  const loginData = await loginRes.json();
  ADMIN_HEADERS = {
    ...ADMIN_HEADERS,
    Authorization: `Bearer ${loginData.token}`,
  };
});

after(async () => {
  db.reset();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('PBI-25: Admin User Administration (Akun dan Status Pengguna)', () => {
  test('Menolak akses tanpa autentikasi (401) dan role non-Admin (403)', async () => {
    const resUnauth = await fetch(`${baseUrl}/admin/users`);
    assert.equal(resUnauth.status, 401);

    const resCompany = await fetch(`${baseUrl}/admin/users`, { headers: COMPANY_HEADERS });
    assert.equal(resCompany.status, 403);
  });

  test('Admin dapat mencari dan memfilter akun berdasarkan kata kunci, role, dan status', async () => {
    const resAll = await fetch(`${baseUrl}/admin/users`, { headers: ADMIN_HEADERS });
    assert.equal(resAll.status, 200);
    const bodyAll = await resAll.json();
    assert.ok(Array.isArray(bodyAll.users));
    assert.ok(bodyAll.users.length >= 10);
    assert.equal(bodyAll.users[0].password, undefined, 'Password tidak boleh terekspos');

    const resSearch = await fetch(
      `${baseUrl}/admin/users?q=pertiwi&role=Perusahaan&status=Aktif`,
      { headers: ADMIN_HEADERS }
    );
    assert.equal(resSearch.status, 200);
    const bodySearch = await resSearch.json();
    assert.ok(bodySearch.users.length > 0);
    assert.ok(bodySearch.users.every((u) => u.role === 'Perusahaan' && u.status === 'Aktif'));
  });

  test('Admin dapat membuat akun manual bila diizinkan dan mencegah duplikasi dengan registrasi mandiri', async () => {
    // 1. Registrasi mandiri akun baru
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sari Registrasi Mandiri',
        email: 'sari.mandiri@csr.co.id',
        password: 'password123',
        role: 'Perusahaan',
        org: 'PT Mandiri Sejahtera',
      }),
    });
    assert.equal(regRes.status, 201);

    // 2. Admin mencoba membuat akun duplikat dengan email yang sama -> ditolak 409
    const dupRes = await fetch(`${baseUrl}/admin/users`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        name: 'Duplikat Sari',
        email: 'sari.mandiri@csr.co.id',
        password: 'password123',
        role: 'Perusahaan',
        org: 'PT Mandiri Sejahtera',
      }),
    });
    assert.equal(dupRes.status, 409);

    // 3. Admin membuat akun manual baru yang unik -> berhasil 201
    const createRes = await fetch(`${baseUrl}/admin/users`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        name: 'Raka Baru',
        email: 'raka.baru@mitra.org',
        password: 'password123',
        role: 'Mitra',
        org: 'Yayasan Raka Peduli',
        status: 'Aktif',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(createdBody.user.email, 'raka.baru@mitra.org');

    // 4. Jika pembuatan akun manual dinonaktifkan (mode registrasi mandiri), admin ditolak 403
    const cfgOff = await fetch(`${baseUrl}/admin/config`, {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ allowManualAccountCreation: false }),
    });
    assert.equal(cfgOff.status, 200);

    const blockedCreate = await fetch(`${baseUrl}/admin/users`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        name: 'Ditolak Manual',
        email: 'ditolak.manual@mitra.org',
        password: 'password123',
        role: 'Mitra',
        org: 'Yayasan Uji',
      }),
    });
    assert.equal(blockedCreate.status, 403);

    // Kembalikan config ke true
    await fetch(`${baseUrl}/admin/config`, {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ allowManualAccountCreation: true }),
    });
  });

  test('Admin dapat mengubah role/status; penonaktifan memblokir login dan /api/auth/me', async () => {
    // Pastikan login berhasil saat Aktif
    const loginOk = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'raka.baru@mitra.org', password: 'password123' }),
    });
    assert.equal(loginOk.status, 200);
    const { token, user } = await loginOk.json();

    // Admin menonaktifkan akun dan mengubah role
    const patchRes = await fetch(`${baseUrl}/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        role: 'Perusahaan',
        status: 'Nonaktif',
        reason: 'Audit kepatuhan sementara',
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.user.role, 'Perusahaan');
    assert.equal(patched.user.status, 'Nonaktif');

    // Login diblokir (403)
    const loginBlocked = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'raka.baru@mitra.org', password: 'password123' }),
    });
    assert.equal(loginBlocked.status, 403);

    // Sesi aktif /api/auth/me juga diblokir (403)
    const meBlocked = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(meBlocked.status, 403);
  });

  test('Admin tidak dapat menonaktifkan akun sendiri atau Admin aktif terakhir', async () => {
    const resList = await fetch(`${baseUrl}/admin/users?role=Admin`, { headers: ADMIN_HEADERS });
    const { users } = await resList.json();
    const admin = users.find((u) => u.email === 'admin@cocare.id');
    assert.ok(admin);

    const selfDeactivate = await fetch(`${baseUrl}/admin/users/${admin.id}`, {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ status: 'Nonaktif' }),
    });
    assert.equal(selfDeactivate.status, 400);
  });

  test('Akun berelasi proyek/transaksi/audit tidak dihapus permanen melainkan dinonaktifkan/dianonimisasi', async () => {
    // Bambang (id=1) memiliki workspaces, interests, shortlist, members
    const forceDelRes = await fetch(`${baseUrl}/admin/users/1?action=permanent`, {
      method: 'DELETE',
      headers: ADMIN_HEADERS,
    });
    assert.equal(forceDelRes.status, 409);

    // Anonimisasi akun berelasi (misal id=8 nadia.esg@pertiwi.co.id atau id=4 dewi)
    const anonRes = await fetch(`${baseUrl}/admin/users/8?action=anonymize`, {
      method: 'DELETE',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ reason: 'Permintaan penghapusan PDP' }),
    });
    assert.equal(anonRes.status, 200);
    const anonBody = await anonRes.json();
    assert.equal(anonBody.mode, 'anonymized');
    assert.equal(anonBody.user.status, 'Nonaktif');
    assert.equal(anonBody.user.anonymized, true);
    assert.ok(anonBody.user.email.includes('anonymized_8@'));

    // Akun tanpa relasi (raka.baru@mitra.org) boleh dihapus permanen
    const resList = await fetch(`${baseUrl}/admin/users?q=raka.baru@mitra.org`, {
      headers: ADMIN_HEADERS,
    });
    const { users } = await resList.json();
    const raka = users[0];
    assert.ok(raka);

    const delCleanRes = await fetch(`${baseUrl}/admin/users/${raka.id}?action=permanent`, {
      method: 'DELETE',
      headers: ADMIN_HEADERS,
    });
    assert.equal(delCleanRes.status, 200);
    const delCleanBody = await delCleanRes.json();
    assert.equal(delCleanBody.mode, 'deleted');
  });
});
