import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

test.before(async () => {
  db.reset();
  const app = express();
  app.use('/api', createApiRouter());
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.reset();
});

test('PBI-16: Pihak proyek berwenang dapat melihat anggaran, realisasi, sisa dana, dan periode yang berlaku, sedangkan role tidak berwenang ditolak (403)', async () => {
  const forbiddenRes = await fetch(`${baseUrl}/workspace/budgetItems`, {
    headers: { 'x-user-role': 'Pengunjung' },
  });
  assert.equal(forbiddenRes.status, 403);

  const listRes = await fetch(`${baseUrl}/workspace/budgetItems`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(listRes.status, 200);
  const items = await listRes.json();
  assert.ok(Array.isArray(items));
  assert.equal(items.length, 4);

  const item3 = items.find((i) => i.id === 3);
  assert.ok(item3);
  assert.equal(item3.plan, 150000000);
  assert.equal(item3.realized, 75000000);
  assert.equal(item3.remaining, 75000000);
  assert.equal(item3.period, 'Apr - Okt 2026');
  assert.equal(item3.category, 'Pemberdayaan Masyarakat');

  const summaryRes = await fetch(`${baseUrl}/workspace/budgetItems/summary`, {
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(summaryRes.status, 200);
  const summary = await summaryRes.json();
  assert.equal(summary.totalPlan, 750000000);
  assert.equal(summary.totalRealized, 600000000);
  assert.equal(summary.totalRemaining, 150000000);
  assert.equal(summary.totalDisbursementPlan, 750000000);
  assert.ok(Array.isArray(summary.activePeriods) && summary.activePeriods.length > 0);
});

test('PBI-16: Pengelola berwenang dapat menetapkan anggaran proyek yang disetujui beserta kategori dan periode', async () => {
  const forbidden = await fetch(`${baseUrl}/workspace/budgetItems`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Pengunjung',
    },
    body: JSON.stringify({
      pos: 'Pos Ilegal',
      category: 'Operasional Lapangan',
      period: 'Nov - Des 2026',
      plan: 10000000,
    }),
  });
  assert.equal(forbidden.status, 403);

  const res = await fetch(`${baseUrl}/workspace/budgetItems`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-name': 'Bambang Sudiro',
    },
    body: JSON.stringify({
      pos: 'Publikasi & Dokumentasi Dampak',
      category: 'Monitoring & Pelaporan ESG',
      period: 'Okt - Des 2026',
      plan: 50000000,
      realized: 10000000,
      approvalStatus: 'Disetujui',
      reason: 'Penambahan pos dokumentasi video dampak CSR',
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.pos, 'Publikasi & Dokumentasi Dampak');
  assert.equal(created.category, 'Monitoring & Pelaporan ESG');
  assert.equal(created.period, 'Okt - Des 2026');
  assert.equal(created.plan, 50000000);
  assert.equal(created.realized, 10000000);
  assert.equal(created.remaining, 40000000);
  assert.equal(created.approvalStatus, 'Disetujui');
  assert.equal(created.history.length, 1);
});

test('PBI-16: Perubahan anggaran/realisasi mewajibkan alasan, menolak realisasi negatif, dan mencatat riwayat', async () => {
  // Tanpa alasan -> 400
  const noReasonRes = await fetch(`${baseUrl}/workspace/budgetItems/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      realized: 90000000,
    }),
  });
  assert.equal(noReasonRes.status, 400);

  // Realisasi negatif -> 400
  const negativeRes = await fetch(`${baseUrl}/workspace/budgetItems/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      realized: -500000,
      reason: 'Koreksi realisasi',
    }),
  });
  assert.equal(negativeRes.status, 400);

  // Perubahan valid dengan alasan -> 200 & history bertambah
  const validRes = await fetch(`${baseUrl}/workspace/budgetItems/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-name': 'Siti Rahmawati, S.Hut',
    },
    body: JSON.stringify({
      realized: 100000000,
      reason: 'Pencairan pelatihan tahap 2 kelompok nelayan',
    }),
  });
  assert.equal(validRes.status, 200);
  const updated = await validRes.json();
  assert.equal(updated.realized, 100000000);
  assert.equal(updated.remaining, 50000000);
  assert.ok(updated.history.length >= 2);
  const lastHistory = updated.history[updated.history.length - 1];
  assert.equal(lastHistory.reason, 'Pencairan pelatihan tahap 2 kelompok nelayan');
  assert.equal(lastHistory.previousRealized, 75000000);
  assert.equal(lastHistory.newRealized, 100000000);
});

test('PBI-16: Penurunan anggaran ditolak jika total termin rencana melebihinya, dan berhasil setelah termin disesuaikan', async () => {
  // Saat ini total plan = 750jt + 50jt (item 5) = 800jt, total termin = 750jt.
  // Jika item 4 (100jt) diturunkan ke 20jt -> total plan menjadi 720jt < 750jt -> DITOLAK (400)
  const rejectedRes = await fetch(`${baseUrl}/workspace/budgetItems/4`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      plan: 20000000,
      reason: 'Efisiensi anggaran monitoring',
    }),
  });
  assert.equal(rejectedRes.status, 400);
  const errBody = await rejectedRes.json();
  assert.match(errBody.error, /termin/i);

  // Sesuaikan termin 3 dari 150jt menjadi 100jt (total termin menjadi 700jt)
  const adjustTerminRes = await fetch(`${baseUrl}/workspace/disbursements/3`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 'Rp 100.000.000' }),
  });
  assert.equal(adjustTerminRes.status, 200);

  // Sekarang menurunkan item 4 ke 20jt (total plan menjadi 720jt >= 700jt) -> BERHASIL (200)
  const acceptedRes = await fetch(`${baseUrl}/workspace/budgetItems/4`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      plan: 20000000,
      reason: 'Efisiensi anggaran monitoring setelah penyesuaian termin 3',
    }),
  });
  assert.equal(acceptedRes.status, 200);
  const updated = await acceptedRes.json();
  assert.equal(updated.plan, 20000000);
});

test('PBI-16: Draft anggaran belum disetujui dapat dihapus permanen; anggaran disetujui atau tereferensi transaksi direvisi dengan jejak audit', async () => {
  // 1. Buat draft baru
  const createDraftRes = await fetch(`${baseUrl}/workspace/budgetItems`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      pos: 'Draft Cadangan Logistik',
      category: 'Operasional Lapangan',
      period: 'Nov - Des 2026',
      plan: 25000000,
      approvalStatus: 'Draft',
    }),
  });
  assert.equal(createDraftRes.status, 201);
  const draft = await createDraftRes.json();
  assert.equal(draft.canDeletePermanently, true);

  // Hapus draft -> dihapus permanen
  const delDraftRes = await fetch(`${baseUrl}/workspace/budgetItems/${draft.id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(delDraftRes.status, 200);
  const delDraftBody = await delDraftRes.json();
  assert.equal(delDraftBody.action, 'deleted');

  const getDeletedRes = await fetch(`${baseUrl}/workspace/budgetItems/${draft.id}`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(getDeletedRes.status, 404);

  // 2. Hapus item 1 (sudah disetujui & direferensikan oleh transaksi proofs) -> tidak dihapus permanen, melainkan direvisi dengan jejak audit
  const delApprovedRes = await fetch(`${baseUrl}/workspace/budgetItems/1`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-name': 'Bambang Sudiro',
    },
    body: JSON.stringify({
      reason: 'Permintaan penutupan pos bibit setelah audit selesai',
    }),
  });
  assert.equal(delApprovedRes.status, 200);
  const delApprovedBody = await delApprovedRes.json();
  assert.equal(delApprovedBody.action, 'revised');
  assert.equal(delApprovedBody.item.approvalStatus, 'Direvisi');
  assert.equal(delApprovedBody.item.isReferencedInTransaction, true);

  // Pastikan item masih ada dan auditLog tercatat
  const getItem1Res = await fetch(`${baseUrl}/workspace/budgetItems/1`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(getItem1Res.status, 200);

  const auditRes = await fetch(`${baseUrl}/admin/auditLogs`);
  assert.equal(auditRes.status, 200);
  const logs = await auditRes.json();
  assert.ok(logs.some((l) => l.action.includes('jejak audit')));
});
