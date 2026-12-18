import fs from 'node:fs';
import { assert, db, request } from './api_helper.js';

export const validPartnerProfile = {
  visi: 'Mewujudkan masyarakat tangguh dan lestari.',
  misi: 'Mengembangkan program sosial berbasis kebutuhan warga.',
  pengalaman: 'Melaksanakan program konservasi dan pemberdayaan warga sejak 2018.',
  portofolio: 'Restorasi pesisir dan pelatihan ekonomi lokal.',
  informasiLegalitas: 'Akta yayasan AHU-0014298.AH.01.04 Tahun 2018.',
};

async function create(body = validPartnerProfile, email = 'siti@hutanlestari.org') {
  return request('/', { method: 'POST', body, email });
}

export async function runApiCase(caseNumber) {
  switch (caseNumber) {
    case '001': {
      const { response, data } = await create();
      assert.equal(response.status, 201);
      assert.equal(data.data.organizationId, 'ORG-002');
      assert.equal(data.data.organizationName, 'Yayasan Hutan Lestari');
      assert.equal(data.data.verificationStatus, 'Pending');
      assert.equal(data.data.hasActiveProject, false);
      const saved = JSON.parse(fs.readFileSync(process.env.DB_FILE, 'utf8')).partnerProfiles[0];
      assert.equal(saved.id, data.data.id);
      assert.equal(saved.informasiLegalitas, validPartnerProfile.informasiLegalitas);
      const current = await request('/me');
      assert.equal(current.response.status, 200);
      assert.equal(current.data.data.id, data.data.id);
      break;
    }
    case '002': {
      for (const body of [
        { ...validPartnerProfile, visi: '' },
        { ...validPartnerProfile, misi: ' ' },
        { ...validPartnerProfile, informasiLegalitas: '' },
        { ...validPartnerProfile, informasiLegalitas: '12' },
      ]) {
        const { response, data } = await create(body);
        assert.equal(response.status, 400);
        assert.ok(data.message);
        assert.equal(db.data.partnerProfiles.length, 0);
      }
      break;
    }
    case '003': {
      const profileIds = [];
      for (const email of [
        'siti@hutanlestari.org',
        'arif.mne@gmail.com',
        'hutanlestari@org.id',
      ]) {
        const result = await create(validPartnerProfile, email);
        assert.equal(result.response.status, 201);
        profileIds.push(result.data.data.id);
      }
      for (const [id, verificationStatus] of [
        [profileIds[1], 'Verified'],
        [profileIds[2], 'Rejected'],
      ]) {
        const updated = await request(`/${id}/status`, {
          method: 'PATCH',
          body: { verificationStatus },
          email: 'admin@cocare.id',
        });
        assert.equal(updated.response.status, 200);
      }
      const { response, data } = await request('/?verifiedOnly=true');
      assert.equal(response.status, 200);
      assert.equal(data.data.length, 1);
      assert.equal(data.data[0].verificationStatus, 'Verified');
      assert.equal(data.data[0].organizationName, 'Independen Konsultan');
      break;
    }
    case '004': {
      const created = await create();
      const updatedInput = {
        ...validPartnerProfile,
        pengalaman: 'Melaksanakan program pemberdayaan ekonomi dan konservasi pesisir sejak tahun 2016.',
        portofolio: 'Program mangrove, ekonomi lokal, dan literasi digital.',
      };
      const { response, data } = await request(`/${created.data.data.id}`, {
        method: 'PUT',
        body: updatedInput,
      });
      assert.equal(created.response.status, 201);
      assert.equal(response.status, 200);
      assert.equal(data.data.pengalaman, updatedInput.pengalaman);
      assert.equal(data.data.portofolio, updatedInput.portofolio);
      assert.equal(data.data.organizationId, created.data.data.organizationId);
      const persisted = JSON.parse(fs.readFileSync(process.env.DB_FILE, 'utf8')).partnerProfiles[0];
      assert.equal(persisted.portofolio, updatedInput.portofolio);
      break;
    }
    case '005': {
      const pending = await create(validPartnerProfile, 'siti@hutanlestari.org');
      const rejected = await create(validPartnerProfile, 'hutanlestari@org.id');
      assert.equal(pending.response.status, 201);
      assert.equal(rejected.response.status, 201);
      for (const [id, verificationStatus] of [
        [pending.data.data.id, 'Pending'],
        [rejected.data.data.id, 'Rejected'],
      ]) {
        const result = await request(`/${id}/status`, {
          method: 'PATCH',
          body: { verificationStatus },
          email: 'admin@cocare.id',
        });
        assert.equal(result.response.status, 200);
      }
      const { response, data } = await request('/?verifiedOnly=true');
      assert.equal(response.status, 200);
      assert.deepEqual(data.data, []);
      break;
    }
    case '006': {
      const created = await create();
      const profileId = created.data.data.id;
      db.update((data) => {
        data.partnerProfiles[0].hasActiveProject = true;
      });
      const blocked = await request(`/${profileId}`, { method: 'DELETE' });
      assert.equal(blocked.response.status, 400);
      assert.match(blocked.data.message, /proyek aktif/i);
      assert.equal(db.data.partnerProfiles.length, 1);
      db.update((data) => {
        data.partnerProfiles[0].hasActiveProject = false;
      });
      assert.equal((await request(`/${profileId}`, { method: 'DELETE' })).response.status, 200);
      assert.equal(db.data.partnerProfiles.length, 0);
      break;
    }
    case '007': {
      assert.equal((await create()).response.status, 201);
      db.reset();
      for (const body of [
        { ...validPartnerProfile, visi: '' },
        { ...validPartnerProfile, misi: '' },
        { ...validPartnerProfile, informasiLegalitas: 'abc' },
        { ...validPartnerProfile, portofolio: { url: 'https://invalid.test' } },
      ]) {
        const { response, data } = await create(body);
        assert.equal(response.status, 400);
        assert.ok(data.message);
        assert.equal(db.data.partnerProfiles.length, 0);
      }
      break;
    }
    case '008': {
      const incomplete = await create({ ...validPartnerProfile, informasiLegalitas: '' });
      assert.equal(incomplete.response.status, 400);
      assert.equal(db.data.partnerProfiles.length, 0);

      const accepted = await create(validPartnerProfile);
      assert.equal(accepted.response.status, 201);
      assert.equal(accepted.data.data.verificationStatus, 'Pending');
      const verified = await request(`/${accepted.data.data.id}/status`, {
        method: 'PATCH',
        body: { verificationStatus: 'Verified' },
        email: 'admin@cocare.id',
      });
      assert.equal(verified.response.status, 200);
      assert.equal(verified.data.data.verificationStatus, 'Verified');

      const inactive = await create(validPartnerProfile, 'pending@mitra.org');
      assert.equal(inactive.response.status, 403);
      assert.match(inactive.data.message, /belum aktif/i);
      break;
    }
    default:
      throw new Error(`Unknown PBI-04 case ${caseNumber}`);
  }
}
