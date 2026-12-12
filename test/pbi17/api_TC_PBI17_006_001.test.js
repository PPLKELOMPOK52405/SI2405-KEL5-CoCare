import test from 'node:test';
import { assert, createTermin, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.006.001 - Membatalkan termin yang telah diproses (Negative)', async () => {
  const approved = await createTermin({
    termin: 'Termin disetujui',
    status: 'Disetujui',
    amount: 100000000,
  });
  const disbursed = await createTermin({
    termin: 'Termin dicairkan',
    amount: 200000000,
    status: 'Dicairkan',
  });

  for (const termin of [approved, disbursed]) {
    const permanentDelete = await request(
      `/workspace/disbursements/${termin.id}?permanent=true`,
      { method: 'DELETE' },
    );
    assert.equal(permanentDelete.response.status, 400);
    assert.match(permanentDelete.data.error, /tidak dapat dihapus permanen/i);

    const correctionWithoutReason = await request(`/workspace/disbursements/${termin.id}/correct`, {
      method: 'POST',
      body: { newAmount: 120000000 },
    });
    assert.equal(correctionWithoutReason.response.status, 400);

    const cancellationWithoutReason = await request(`/workspace/disbursements/${termin.id}`, {
      method: 'DELETE',
      body: {},
    });
    assert.equal(cancellationWithoutReason.response.status, 400);
  }

  const correction = await request(`/workspace/disbursements/${disbursed.id}/correct`, {
    method: 'POST',
    body: { newAmount: 225000000, reason: 'Penyesuaian hasil verifikasi' },
    actorName: 'PIC Anggaran',
  });
  assert.equal(correction.response.status, 200);

  const cancellation = await request(`/workspace/disbursements/${approved.id}`, {
    method: 'DELETE',
    body: { reason: 'Perubahan jadwal proyek', actorName: 'PIC Anggaran' },
  });
  assert.equal(cancellation.response.status, 200);
  assert.equal(cancellation.data.result.status, 'Dibatalkan');

  const { response: correctionAuditResponse, data: correctionLogs } = await request(
    `/workspace/disbursements/${disbursed.id}/audit`,
  );
  assert.equal(correctionAuditResponse.status, 200);
  const correctionLog = correctionLogs.find((log) => log.action === 'CORRECTION');
  assert.equal(correctionLog.reason, 'Penyesuaian hasil verifikasi');
  assert.equal(correctionLog.oldValues.amount, 200000000);
  assert.equal(correctionLog.newValues.amount, 225000000);

  const { response: cancellationAuditResponse, data: cancellationLogs } = await request(
    `/workspace/disbursements/${approved.id}/audit`,
  );
  assert.equal(cancellationAuditResponse.status, 200);
  const cancellationLog = cancellationLogs.find((log) => log.action === 'CANCEL');
  assert.equal(cancellationLog.reason, 'Perubahan jadwal proyek');
  assert.equal(cancellationLog.actorName, 'PIC Anggaran');
});
