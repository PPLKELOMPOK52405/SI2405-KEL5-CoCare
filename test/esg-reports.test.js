import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createEsgReportsRouter } from '../server/api/esgReports.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

const HEADERS_COMPANY = {
  'Content-Type': 'application/json',
  'x-user-role': 'Perusahaan',
  'x-user-email': 'bambang@pertiwi.co.id',
  'x-user-name': 'Bambang Sudiro',
};

const HEADERS_OTHER_COMPANY = {
  'Content-Type': 'application/json',
  'x-user-role': 'Perusahaan',
  'x-user-email': 'other.company@example.co.id',
  'x-user-name': 'Perusahaan Lain',
};

const HEADERS_MITRA = {
  'Content-Type': 'application/json',
  'x-user-role': 'Mitra',
  'x-user-email': 'siti@hutanlestari.org',
  'x-user-name': 'Siti Rahmawati',
};

test.before(async () => {
  db.reset();
  const app = express();
  app.use(express.json());
  app.use('/api/esg-reports', createEsgReportsRouter());
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/esg-reports`;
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

test('PBI-22 Role Access: Mitra dan Pengunjung ditolak (403), Perusahaan diizinkan', async () => {
  const resGuest = await fetch(baseUrl, { headers: { 'x-user-role': 'Pengunjung' } });
  assert.equal(resGuest.status, 403);

  const resMitra = await fetch(baseUrl, { headers: HEADERS_MITRA });
  assert.equal(resMitra.status, 403);

  const resCompany = await fetch(baseUrl, { headers: HEADERS_COMPANY });
  assert.equal(resCompany.status, 200);
  const list = await resCompany.json();
  assert.ok(Array.isArray(list));
  assert.ok(list.length >= 2);
});

test('PBI-22 AC-1 & AC-2: Perusahaan dapat membuat snapshot dengan periode, perusahaan, cakupan program, sumber data, status review, dan waktu pembaruan', async () => {
  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      title: 'Snapshot Uji Coba Q2 2026',
      period: 'Q2 2026 (Apr - Jun)',
      companyName: 'PT Pertiwi Nusantara',
      programIds: [1],
      status: 'DRAFT',
      notes: 'Uji AC-1 dan AC-2',
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.title, 'Snapshot Uji Coba Q2 2026');
  assert.equal(created.period, 'Q2 2026 (Apr - Jun)');
  assert.equal(created.companyName, 'PT Pertiwi Nusantara');
  assert.equal(created.status, 'DRAFT');
  assert.equal(created.version, 'v1.0');
  assert.ok(created.updatedAt);
  assert.ok(created.reviewStatusSummary);
  assert.ok(Array.isArray(created.dataSources));
  assert.ok(created.dataSources.length >= 4);
  assert.ok(Array.isArray(created.programScope));
  assert.equal(created.programScope.length, 1);
});

test('PBI-22 AC-3: Draft laporan dapat diperbarui/dibuat ulang saat data sumber berubah; versi, angka, dan waktu pembaruan terlihat', async () => {
  const resCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      title: 'Draft Regenerate Test',
      period: 'Q2 2026 (Apr - Jun)',
      programIds: [1],
      status: 'DRAFT',
    }),
  });
  const draft = await resCreate.json();
  const initialBudget = draft.summaryMetrics.actualRealizedBudget;
  const initialUpdatedAt = draft.updatedAt;

  // Simulasikan perubahan data sumber di database
  db.update((d) => {
    if (d.workspaceData?.budgetItems?.[0]) {
      d.workspaceData.budgetItems[0].realized = Number(d.workspaceData.budgetItems[0].realized || 0) + 5000000;
    }
  });

  await new Promise((r) => setTimeout(r, 15));

  const resPatch = await fetch(`${baseUrl}/${draft.id}`, {
    method: 'PATCH',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({ regenerate: true }),
  });
  assert.equal(resPatch.status, 200);
  const updated = await resPatch.json();

  assert.equal(updated.version, 'v1.1');
  assert.equal(updated.summaryMetrics.actualRealizedBudget, initialBudget + 5000000);
  assert.notEqual(updated.updatedAt, initialUpdatedAt);
  assert.ok(updated.versionHistory.length >= 2);
});

test('PBI-22 AC-4a: Data sumber yang belum tersedia ditandai Belum tersedia / Belum dilaporkan dan tidak dihitung sebagai nilai aktual', async () => {
  // Program ID 2 tidak memiliki data budgetItems workspace ataupun impactMetrics
  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      title: 'Snapshot Sumber Parsial',
      period: 'Q3 2026 (Jul - Sep)',
      programIds: [2],
      status: 'DRAFT',
    }),
  });

  assert.equal(res.status, 201);
  const report = await res.json();
  assert.equal(report.summaryMetrics.actualRealizedBudget, null);
  const budgetSource = report.dataSources.find((s) => s.key === 'budget');
  assert.equal(budgetSource.available, false);
  assert.equal(budgetSource.valueText, 'Belum tersedia / Belum dilaporkan');
  assert.ok(report.summaryMetrics.unavailableCount >= 1);
});

test('PBI-22 AC-4b & AC-4c: Draft dapat dihapus, Final dipertahankan & hanya bisa dibuat versi koreksi, serta validasi kepemilikan', async () => {
  // 1. Buat draft lalu cek perusahaan lain tidak boleh menghapus/mengubah (403)
  const resDraft = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      title: 'Draft Untuk Hapus & Kepemilikan',
      period: 'Q4 2026 (Okt - Des)',
      programIds: [1],
      status: 'DRAFT',
    }),
  });
  const draft = await resDraft.json();

  const resOtherDelete = await fetch(`${baseUrl}/${draft.id}`, {
    method: 'DELETE',
    headers: HEADERS_OTHER_COMPANY,
  });
  assert.equal(resOtherDelete.status, 403);

  const resDeleteDraft = await fetch(`${baseUrl}/${draft.id}`, {
    method: 'DELETE',
    headers: HEADERS_COMPANY,
  });
  assert.equal(resDeleteDraft.status, 200);

  // 2. Buat laporan FINAL -> tidak dapat dihapus (400), tetapi dapat dibuat versi koreksi
  const resFinal = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      title: 'Laporan Final Audit 2026',
      period: 'Tahunan 2026',
      programIds: [1],
      status: 'FINAL',
    }),
  });
  assert.equal(resFinal.status, 201);
  const finalReport = await resFinal.json();

  const resDeleteFinal = await fetch(`${baseUrl}/${finalReport.id}`, {
    method: 'DELETE',
    headers: HEADERS_COMPANY,
  });
  assert.equal(resDeleteFinal.status, 400);

  const resCorrection = await fetch(`${baseUrl}/${finalReport.id}/correction`, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      notes: 'Koreksi penyesuaian angka realisasi Q4',
      regenerate: true,
    }),
  });
  assert.equal(resCorrection.status, 201);
  const correction = await resCorrection.json();
  assert.equal(correction.status, 'DRAFT');
  assert.equal(correction.isCorrection, true);
  assert.equal(correction.parentReportId, finalReport.id);
  assert.equal(correction.version, 'v2.0');
});

