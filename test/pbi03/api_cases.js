import fs from 'node:fs';
import { assert, db, request } from './api_helper.js';

export const validCsrProfile = {
  fokusCsr: 'Pendidikan inklusif',
  pilarSdgs: '4',
  rentangAnggaran: 'Rp 10 jt - Rp 100 jt',
  wilayahPrioritas: 'Jawa Barat',
};

async function create(body = validCsrProfile) {
  return request('/csr-profile', { method: 'POST', body });
}

export async function runApiCase(caseNumber) {
  switch (caseNumber) {
    case '001': {
      const { response, data } = await create();
      assert.equal(response.status, 201);
      assert.equal(data.data.organizationId, 'ORG-001');
      assert.equal(data.data.organizationName, 'PT Pertiwi Nusantara Tbk');
      assert.equal(data.data.minBudget, 10_000_000);
      assert.equal(data.data.maxBudget, 100_000_000);
      const saved = JSON.parse(fs.readFileSync(process.env.DB_FILE, 'utf8')).csrProfile;
      assert.equal(saved.fokusCsr, validCsrProfile.fokusCsr);
      assert.equal(saved.organizationId, 'ORG-001');
      break;
    }
    case '002': {
      for (const body of [
        { ...validCsrProfile, fokusCsr: '' },
        { ...validCsrProfile, pilarSdgs: '' },
        { ...validCsrProfile, wilayahPrioritas: '' },
        { ...validCsrProfile, rentangAnggaran: 'Rp 100 jt - Rp 10 jt' },
      ]) {
        const { response, data } = await create(body);
        assert.equal(response.status, 400);
        assert.ok(data.message);
        assert.equal(db.data.csrProfile ?? null, null);
      }
      break;
    }
    case '003': {
      const created = await create();
      assert.equal(created.response.status, 201);
      const { response, data } = await request('/csr-profile');
      assert.equal(response.status, 200);
      assert.equal(data.data.fokusCsr, validCsrProfile.fokusCsr);
      assert.equal(data.data.pilarSdgs, '4');
      assert.equal(data.data.rentangAnggaran, validCsrProfile.rentangAnggaran);
      assert.equal(data.data.wilayahPrioritas, validCsrProfile.wilayahPrioritas);
      break;
    }
    case '004': {
      const created = await create();
      const updatedInput = {
        fokusCsr: 'Literasi digital',
        pilarSdgs: '9',
        rentangAnggaran: 'Rp 25 jt - Rp 250 jt',
        wilayahPrioritas: 'Jawa Tengah',
      };
      const { response, data } = await request('/csr-profile', {
        method: 'PUT',
        body: updatedInput,
      });
      assert.equal(created.response.status, 201);
      assert.equal(response.status, 200);
      assert.equal(data.data.fokusCsr, updatedInput.fokusCsr);
      assert.equal(data.data.pilarSdgs, updatedInput.pilarSdgs);
      assert.equal(data.data.minBudget, 25_000_000);
      assert.equal(data.data.maxBudget, 250_000_000);
      assert.equal(data.data.organizationId, 'ORG-001');
      assert.equal(data.data.createdAt, created.data.data.createdAt);
      break;
    }
    case '005': {
      await create();
      db.update((data) => {
        data.csrProfile.hasActiveMatching = true;
      });
      const { response, data } = await request('/csr-profile', { method: 'DELETE' });
      assert.equal(response.status, 400);
      assert.equal(data.code, 'ACTIVE_MATCHING');
      assert.match(data.message, /matching aktif/i);
      assert.ok(db.data.csrProfile);
      break;
    }
    case '006': {
      assert.equal((await create()).response.status, 201);
      db.reset();
      for (const body of [
        { ...validCsrProfile, pilarSdgs: '' },
        { ...validCsrProfile, fokusCsr: ' ' },
      ]) {
        const { response, data } = await create(body);
        assert.equal(response.status, 400);
        assert.ok(data.message);
        assert.equal(db.data.csrProfile ?? null, null);
      }
      break;
    }
    case '007': {
      for (const [range, expectedStatus] of [
        ['Rp 10 jt', 201],
        ['Rp 100 M', 201],
        ['Rp 0', 400],
        ['-Rp 10 jt', 400],
        ['Rp 9.999.999', 400],
        ['Rp 100.000.000.001', 400],
      ]) {
        db.reset();
        const { response, data } = await create({ ...validCsrProfile, rentangAnggaran: range });
        assert.equal(response.status, expectedStatus, range);
        if (expectedStatus === 400) assert.ok(data.message);
      }
      break;
    }
    default:
      throw new Error(`Unknown PBI-03 case ${caseNumber}`);
  }
}
