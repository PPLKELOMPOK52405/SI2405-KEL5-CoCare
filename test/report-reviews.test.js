import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createReportReviewRouter } from '../server/api/reportReviews.js';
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
  'x-user-email': 'nadia.esg@pertiwi.co.id',
  'x-user-name': 'Nadia Eka Putri, S.T.',
};

const HEADERS_MITRA = {
  'Content-Type': 'application/json',
  'x-user-role': 'Mitra',
  'x-user-email': 'siti@hutanlestari.org',
  'x-user-name': 'Siti Rahmawati, S.Hut',
};

test.before(async () => {
  db.reset();
  const app = express();
  app.use(express.json());
  app.use('/api/workspace/report-reviews', createReportReviewRouter());
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/workspace/report-reviews`;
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

test('PBI-21 AC-2: Perusahaan dan Mitra melihat status & catatan review sesuai hak akses, termasuk periode', async () => {
  // Pengunjung ditolak (403)
  const resGuest = await fetch(`${baseUrl}/reports`, {
    headers: { 'x-user-role': 'Pengunjung' },
  });
  assert.equal(resGuest.status, 403);

  // Perusahaan melihat laporan beserta DRAFT dan FINAL review
  const resComp = await fetch(`${baseUrl}/reports`, { headers: HEADERS_COMPANY });
  assert.equal(resComp.status, 200);
  const compReports = await resComp.json();
  assert.ok(compReports.length >= 2);
  const rep2Comp = compReports.find((r) => r.id === 2);
  assert.ok(rep2Comp.period, 'Periode laporan wajib tampil');
  assert.ok(rep2Comp.reviews.some((rev) => rev.status === 'DRAFT'), 'Perusahaan dapat melihat catatan DRAFT');

  // Mitra melihat status & periode, tetapi DRAFT disembunyikan
  const resMitra = await fetch(`${baseUrl}/reports`, { headers: HEADERS_MITRA });
  assert.equal(resMitra.status, 200);
  const mitraReports = await resMitra.json();
  const rep2Mitra = mitraReports.find((r) => r.id === 2);
  assert.ok(rep2Mitra.period);
  assert.equal(
    rep2Mitra.reviews.some((rev) => rev.status === 'DRAFT'),
    false,
    'Mitra tidak boleh melihat catatan DRAFT',
  );
});

test('PBI-21 AC-1 & AC-4: Perusahaan menambah, mengedit, dan menghapus catatan review DRAFT; pengguna lain ditolak', async () => {
  // Mitra ditolak membuat review (403)
  const resMitraPost = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_MITRA,
    body: JSON.stringify({ reportId: 2, note: 'Mitra mencoba review', isDraft: true }),
  });
  assert.equal(resMitraPost.status, 403);

  // Perusahaan membuat draft review baru
  const resCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      reportId: 2,
      note: 'Draft awal pengecekan nota bibit kloter 2.',
      decision: 'Catatan',
      isDraft: true,
    }),
  });
  assert.equal(resCreate.status, 201);
  const created = await resCreate.json();
  assert.equal(created.review.status, 'DRAFT');
  const draftId = created.review.id;

  // Pembuat lain tidak berwenang menghapus draft milik Bambang (403)
  const resOtherDel = await fetch(`${baseUrl}/${draftId}`, {
    method: 'DELETE',
    headers: HEADERS_OTHER_COMPANY,
  });
  assert.equal(resOtherDel.status, 403);

  // Pembuat berwenang dapat mengedit draft (PATCH)
  const resPatch = await fetch(`${baseUrl}/${draftId}`, {
    method: 'PATCH',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({ note: 'Draft diperbarui setelah cek lampiran.', isDraft: true }),
  });
  assert.equal(resPatch.status, 200);
  const patched = await resPatch.json();
  assert.equal(patched.review.note, 'Draft diperbarui setelah cek lampiran.');

  // Pembuat berwenang dapat menghapus draft (DELETE)
  const resDel = await fetch(`${baseUrl}/${draftId}`, {
    method: 'DELETE',
    headers: HEADERS_COMPANY,
  });
  assert.equal(resDel.status, 200);
  const delJson = await resDel.json();
  assert.equal(delJson.success, true);
});

test('PBI-21 AC-3: Menetapkan Disetujui/Perlu Revisi dengan catatan, validasi bukti wajib, dan pencatatan riwayat', async () => {
  // Report ID 3 tidak punya doc & evidence -> Disetujui wajib ditolak (400)
  const resIncomplete = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      reportId: 3,
      note: 'Mencoba menyetujui laporan tanpa bukti.',
      decision: 'Disetujui',
      isDraft: false,
    }),
  });
  assert.equal(resIncomplete.status, 400);
  const incompleteData = await resIncomplete.json();
  assert.ok(incompleteData.error.includes('belum lengkap'));

  // Report ID 2 punya data & bukti lengkap -> Perlu Revisi lalu Disetujui
  const resRev = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      reportId: 2,
      note: 'Mohon lengkapi rincian jumlah peserta pelatihan pada halaman 3.',
      decision: 'Perlu Revisi',
      isDraft: false,
    }),
  });
  assert.equal(resRev.status, 201);
  const revData = await resRev.json();
  assert.equal(revData.report.status, 'Perlu Revisi');
  assert.ok(revData.report.lastReviewedAt);
  assert.equal(revData.report.decisionHistory.length, 1);
  assert.equal(revData.report.decisionHistory[0].to, 'Perlu Revisi');

  const finalReviewId = revData.review.id;

  // Keputusan final tidak boleh dihapus permanen (400)
  const resDelFinal = await fetch(`${baseUrl}/${finalReviewId}`, {
    method: 'DELETE',
    headers: HEADERS_COMPANY,
  });
  assert.equal(resDelFinal.status, 400);

  // Koreksi keputusan final dilakukan melalui catatan lanjutan
  const resCorrection = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_COMPANY,
    body: JSON.stringify({
      reportId: 2,
      note: 'Revisi telah dipenuhi mitra, laporan kini disetujui.',
      decision: 'Disetujui',
      isDraft: false,
    }),
  });
  assert.equal(resCorrection.status, 201);
  const corrData = await resCorrection.json();
  assert.equal(corrData.review.isCorrection, true);
  assert.equal(corrData.review.previousDecision, 'Perlu Revisi');
  assert.equal(corrData.report.status, 'Disetujui');
  assert.equal(corrData.report.decisionHistory.length, 2);
});

test('PBI-21 Role Differentiation: Admin hanya bisa menambah catatan audit, tidak bisa menetapkan Disetujui/Perlu Revisi', async () => {
  const HEADERS_ADMIN = {
    'Content-Type': 'application/json',
    'x-user-role': 'Admin',
    'x-user-email': 'admin@cocare.id',
    'x-user-name': 'Super Admin Co-Care',
  };

  // Admin ditolak menetapkan Disetujui (403)
  const resAdminApprove = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_ADMIN,
    body: JSON.stringify({
      reportId: 2,
      note: 'Admin mencoba menyetujui langsung.',
      decision: 'Disetujui',
      isDraft: false,
    }),
  });
  assert.equal(resAdminApprove.status, 403);

  // Admin dapat menambahkan catatan audit (Catatan)
  const resAdminAudit = await fetch(baseUrl, {
    method: 'POST',
    headers: HEADERS_ADMIN,
    body: JSON.stringify({
      reportId: 2,
      note: 'Catatan Audit Governance: Dokumen telah sesuai standar pelaporan.',
      decision: 'Catatan',
      isDraft: false,
    }),
  });
  assert.equal(resAdminAudit.status, 201);
  const auditData = await resAdminAudit.json();
  assert.equal(auditData.review.authorRole, 'Admin');
  assert.equal(auditData.review.decision, 'Catatan');
});
