import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';
import { trustSafetyUploadDirectory } from '../server/api/trustSafetyReports.js';

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use('/api', createApiRouter());
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

beforeEach(() => {
  db.reset();
  if (fs.existsSync(trustSafetyUploadDirectory)) {
    for (const name of fs.readdirSync(trustSafetyUploadDirectory)) {
      const target = `${trustSafetyUploadDirectory}/${name}`;
      if (fs.statSync(target).isFile()) fs.unlinkSync(target);
    }
  }
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function login(email, role) {
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123', role }),
  });
  assert.equal(response.status, 200);
  return response.json();
}

async function createReport(token, overrides = {}) {
  const response = await fetch(`${baseUrl}/trust-safety/reports`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      targetType: 'PROGRAM',
      targetId: 2,
      category: 'MISLEADING_INFORMATION',
      description:
        'Informasi target dampak program tidak sesuai dengan dokumen pendukung yang kami terima.',
      ...overrides,
    }),
  });
  const body = await response.json();
  assert.equal(response.status, 201, body.error);
  return body.data;
}

describe('PBI-23 — Trust & Safety Reports', () => {
  test('autentikasi wajib dan header role palsu tidak dapat membuat laporan', async () => {
    const response = await fetch(`${baseUrl}/trust-safety/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'Admin',
      },
      body: JSON.stringify({
        targetType: 'PROGRAM',
        targetId: 1,
        category: 'FRAUD',
        description: 'Deskripsi laporan yang valid dan lebih panjang dari dua puluh karakter.',
      }),
    });
    assert.equal(response.status, 401);
  });

  test('pelapor membuat, melihat, dan mengisolasi laporan berdasarkan ownership', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const report = await createReport(company.token);
    assert.equal(report.status, 'SUBMITTED');
    assert.equal(report.reporterId, company.user.id);
    assert.ok(report.history.some((item) => item.action === 'REPORT_SUBMITTED'));

    const ownList = await fetch(`${baseUrl}/trust-safety/reports`, {
      headers: { Authorization: `Bearer ${company.token}` },
    });
    const ownBody = await ownList.json();
    assert.equal(ownList.status, 200);
    assert.ok(ownBody.data.some((item) => item.id === report.id));

    const partner = await login('siti@hutanlestari.org', 'Mitra');
    const forbidden = await fetch(`${baseUrl}/trust-safety/reports/${report.id}`, {
      headers: { Authorization: `Bearer ${partner.token}` },
    });
    assert.equal(forbidden.status, 404);
  });

  test('pelapor menambah informasi lalu menarik laporan tanpa hard delete', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const report = await createReport(company.token);

    const additionResponse = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}/additions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${company.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: 'Dokumen pembanding berasal dari publikasi resmi bulan September 2026.',
        }),
      },
    );
    const additionBody = await additionResponse.json();
    assert.equal(additionResponse.status, 201, additionBody.error);
    assert.equal(additionBody.data.additions.length, 1);

    const withdrawResponse = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}/withdraw`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${company.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: 'Laporan ditarik karena objek program ternyata telah diperbarui.',
        }),
      },
    );
    const withdrawn = await withdrawResponse.json();
    assert.equal(withdrawResponse.status, 200, withdrawn.error);
    assert.equal(withdrawn.data.status, 'WITHDRAWN');
    assert.ok(withdrawn.data.history.some((item) => item.action === 'REPORT_WITHDRAWN'));

    const deleteResponse = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${company.token}` },
      },
    );
    assert.equal(deleteResponse.status, 405);

    const detailResponse = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}`,
      { headers: { Authorization: `Bearer ${company.token}` } },
    );
    assert.equal(detailResponse.status, 200);
  });

  test('bukti aktual diunggah dan hanya dapat diunduh pengguna berwenang', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const form = new FormData();
    form.append('targetType', 'PROGRAM');
    form.append('targetId', '2');
    form.append('category', 'FRAUD');
    form.append(
      'description',
      'Terdapat indikasi ketidaksesuaian informasi keuangan pada dokumen program.',
    );
    form.append(
      'evidence',
      new Blob(['bukti pengujian'], { type: 'application/pdf' }),
      'bukti-audit.pdf',
    );

    const response = await fetch(`${baseUrl}/trust-safety/reports`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${company.token}` },
      body: form,
    });
    const body = await response.json();
    assert.equal(response.status, 201, body.error);
    assert.equal(body.data.evidence.length, 1);

    const download = await fetch(
      `${baseUrl}${body.data.evidence[0].downloadUrl.replace('/api', '')}`,
      { headers: { Authorization: `Bearer ${company.token}` } },
    );
    assert.equal(download.status, 200);
    assert.match(download.headers.get('cache-control') || '', /no-store/);
    assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(await download.text(), 'bukti pengujian');

    const admin = await login('admin@cocare.id', 'Admin');
    const adminDownload = await fetch(
      `${baseUrl}${body.data.evidence[0].downloadUrl.replace('/api', '')}`,
      { headers: { Authorization: `Bearer ${admin.token}` } },
    );
    assert.equal(adminDownload.status, 200);
    assert.equal(await adminDownload.text(), 'bukti pengujian');

    const partner = await login('siti@hutanlestari.org', 'Mitra');
    const forbidden = await fetch(
      `${baseUrl}${body.data.evidence[0].downloadUrl.replace('/api', '')}`,
      { headers: { Authorization: `Bearer ${partner.token}` } },
    );
    assert.equal(forbidden.status, 404);
  });
});

describe('PBI-24 — Moderation Cases', () => {
  test('hanya admin dapat membuat kasus dari laporan dan aktor/waktu tercatat', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const report = await createReport(company.token);

    const forbidden = await fetch(`${baseUrl}/admin/moderation-cases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${company.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reportId: report.id }),
    });
    assert.equal(forbidden.status, 403);

    const admin = await login('admin@cocare.id', 'Admin');
    const createResponse = await fetch(`${baseUrl}/admin/moderation-cases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reportId: report.id, priority: 'HIGH' }),
    });
    const created = await createResponse.json();
    assert.equal(createResponse.status, 201, created.error);
    assert.equal(created.data.status, 'OPEN');
    assert.equal(created.data.createdBy.id, admin.user.id);
    assert.ok(created.data.createdAt);

    const duplicate = await fetch(`${baseUrl}/admin/moderation-cases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reportId: report.id }),
    });
    assert.equal(duplicate.status, 409);
  });

  test('admin mencatat tindak lanjut, status, keputusan, dan menolak hard delete', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const report = await createReport(company.token);
    const admin = await login('admin@cocare.id', 'Admin');

    const createdResponse = await fetch(`${baseUrl}/admin/moderation-cases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reportId: report.id }),
    });
    const created = (await createdResponse.json()).data;

    const reviewResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${created.id}/follow-ups`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actionType: 'INVESTIGATION',
          note: 'Kasus masuk tahap penyelidikan dan pemeriksaan bukti awal.',
          visibility: 'REPORTER',
          nextStatus: 'IN_REVIEW',
        }),
      },
    );
    assert.equal(reviewResponse.status, 201);

    const followUpResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${created.id}/follow-ups`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actionType: 'WARNING',
          note: 'Peringatan resmi diberikan setelah bukti dan klarifikasi selesai ditinjau.',
          visibility: 'REPORTER',
          nextStatus: 'RESOLVED',
          decision: 'Peringatan resmi diterbitkan',
        }),
      },
    );
    const updated = await followUpResponse.json();
    assert.equal(followUpResponse.status, 201, updated.error);
    assert.equal(updated.data.status, 'RESOLVED');
    assert.equal(updated.data.followUps.length, 2);
    assert.equal(updated.data.followUps[1].actor.id, admin.user.id);

    const deleteResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${created.id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${admin.token}` },
      },
    );
    assert.equal(deleteResponse.status, 405);
  });

  test('catatan dan keputusan internal admin tidak bocor kepada pelapor', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const report = await createReport(company.token);
    const admin = await login('admin@cocare.id', 'Admin');
    const privateInitialNote =
      'CATATAN AWAL RAHASIA: cocokkan identitas pihak terlapor dengan data internal.';

    const createResponse = await fetch(`${baseUrl}/admin/moderation-cases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reportId: report.id,
        initialNote: privateInitialNote,
      }),
    });
    const moderationCase = (await createResponse.json()).data;

    const privateNote =
      'CATATAN RAHASIA: verifikasi identitas pihak terlapor melalui kanal internal.';
    const privateDecision = 'Keputusan sementara internal';
    const followUpResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${moderationCase.id}/follow-ups`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actionType: 'INVESTIGATION',
          note: privateNote,
          visibility: 'INTERNAL',
          nextStatus: 'IN_REVIEW',
          decision: privateDecision,
        }),
      },
    );
    assert.equal(followUpResponse.status, 201);

    const reporterResponse = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}`,
      { headers: { Authorization: `Bearer ${company.token}` } },
    );
    const reporterPayload = await reporterResponse.json();
    assert.equal(reporterResponse.status, 200);
    assert.equal(reporterPayload.data.linkedCase.decision, '');
    assert.equal(reporterPayload.data.linkedCase.followUps.length, 0);
    assert.equal(JSON.stringify(reporterPayload).includes(privateNote), false);
    assert.equal(JSON.stringify(reporterPayload).includes(privateDecision), false);
    assert.equal(JSON.stringify(reporterPayload).includes(privateInitialNote), false);

    const publicFollowUp = await fetch(
      `${baseUrl}/admin/moderation-cases/${moderationCase.id}/follow-ups`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actionType: 'INVESTIGATION',
          note: 'Pemeriksaan bukti sedang berjalan dan status kasus tetap dalam peninjauan.',
          visibility: 'REPORTER',
          nextStatus: 'IN_REVIEW',
        }),
      },
    );
    assert.equal(publicFollowUp.status, 201);

    const reporterAfterPublicUpdate = await fetch(
      `${baseUrl}/trust-safety/reports/${report.id}`,
      { headers: { Authorization: `Bearer ${company.token}` } },
    );
    const reporterAfterPublicPayload = await reporterAfterPublicUpdate.json();
    assert.equal(reporterAfterPublicUpdate.status, 200);
    assert.equal(reporterAfterPublicPayload.data.linkedCase.decision, '');
    assert.equal(reporterAfterPublicPayload.data.linkedCase.followUps.length, 1);
    assert.equal(JSON.stringify(reporterAfterPublicPayload).includes(privateNote), false);
    assert.equal(JSON.stringify(reporterAfterPublicPayload).includes(privateDecision), false);
    assert.equal(JSON.stringify(reporterAfterPublicPayload).includes(privateInitialNote), false);

    const adminResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${moderationCase.id}`,
      { headers: { Authorization: `Bearer ${admin.token}` } },
    );
    const adminPayload = await adminResponse.json();
    assert.equal(adminResponse.status, 200);
    assert.equal(adminPayload.data.decision, privateDecision);
    assert.equal(adminPayload.data.followUps[0].note, privateNote);
    assert.ok(
      adminPayload.data.history.some(
        (item) =>
          item.action === 'CASE_INITIAL_NOTE_ADDED' &&
          item.details.note === privateInitialNote &&
          item.visibility === 'INTERNAL',
      ),
    );
  });

  test('kasus duplikat digabung tanpa menghilangkan kasus sumber dan riwayat', async () => {
    const company = await login('bambang@pertiwi.co.id', 'Perusahaan');
    const reportA = await createReport(company.token);
    const reportB = await createReport(company.token, {
      targetId: 4,
      description:
        'Laporan kedua berkaitan dengan pola dokumen yang sama dan perlu digabungkan.',
    });
    const admin = await login('admin@cocare.id', 'Admin');

    async function createCase(reportId) {
      const response = await fetch(`${baseUrl}/admin/moderation-cases`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reportId }),
      });
      const payload = await response.json();
      assert.equal(response.status, 201, payload.error);
      return payload.data;
    }

    const target = await createCase(reportA.id);
    const source = await createCase(reportB.id);
    const mergeResponse = await fetch(
      `${baseUrl}/admin/moderation-cases/${source.id}/merge`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${admin.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetCaseId: target.id,
          reason: 'Objek, kronologi, dan pola bukti menunjukkan kedua kasus identik.',
        }),
      },
    );
    const merged = await mergeResponse.json();
    assert.equal(mergeResponse.status, 200, merged.error);
    assert.equal(merged.data.source.status, 'MERGED');
    assert.equal(merged.data.source.mergedIntoCaseId, target.id);
    assert.equal(merged.data.target.reportIds.length, 2);

    const sourceDetail = await fetch(
      `${baseUrl}/admin/moderation-cases/${source.id}`,
      { headers: { Authorization: `Bearer ${admin.token}` } },
    );
    assert.equal(sourceDetail.status, 200);
    const sourceBody = await sourceDetail.json();
    assert.ok(sourceBody.data.history.some((item) => item.action === 'CASE_MERGED'));
  });
});
