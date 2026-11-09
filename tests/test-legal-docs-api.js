import assert from 'node:assert';
import { db } from '../server/db.js';
import { createPartnersRouter } from '../server/api/partners.js';

// Reset db to clean seed
db.reset();

console.log('--- Testing PBI-02: Dokumen Legalitas Organisasi API ---');

const router = createPartnersRouter();

function mockReqRes(options) {
  const req = {
    method: options.method || 'GET',
    url: options.url || '/',
    headers: options.headers || {},
    body: options.body || {},
    query: options.query || {},
    params: options.params || {},
    ip: '127.0.0.1'
  };

  let statusCode = 200;
  let responseData = null;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      responseData = data;
      return res;
    }
  };

  return { req, res, getStatus: () => statusCode, getData: () => responseData };
}

async function dispatch(router, method, url, { headers = {}, body = {}, query = {} } = {}) {
  // Find matching route handler in express router stack
  for (const layer of router.stack) {
    if (layer.route) {
      const routePath = layer.route.path;
      const routeMethod = Object.keys(layer.route.methods)[0]?.toUpperCase();
      
      // Basic regex matcher for express route params
      const paramNames = [];
      const regexStr = '^' + routePath.replace(/:([a-zA-Z0-9_]+)/g, (_, name) => {
        paramNames.push(name);
        return '([^/]+)';
      }) + '$';
      const regex = new RegExp(regexStr);
      const match = url.split('?')[0].match(regex);

      if (match && routeMethod === method.toUpperCase()) {
        const params = {};
        paramNames.forEach((name, i) => {
          params[name] = match[i + 1];
        });

        const { req, res, getStatus, getData } = mockReqRes({
          method,
          url,
          headers,
          body,
          query,
          params
        });

        // Execute handlers in route
        for (const handle of layer.route.stack) {
          await new Promise((resolve) => {
            const next = (err) => resolve(err);
            try {
              handle.handle(req, res, next);
              if (getData() !== null) resolve();
            } catch (err) {
              resolve(err);
            }
          });
        }

        return { status: getStatus(), data: getData() };
      }
    }
  }
  throw new Error(`Route not found in test dispatcher: ${method} ${url}`);
}

async function runTests() {
  // Test 1: GET /1/documents - Partner 1 has initial verified documents
  {
    const res = await dispatch(router, 'GET', '/1/documents', {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.partnerId, 1);
    assert.strictEqual(res.data.documents.length, 4);
    assert.strictEqual(res.data.verification.canBeVerified, true);
    console.log('Test 1 (GET /1/documents): PASS');
  }

  // Test 2: Upload validation: format or size invalid rejected with 400
  {
    const res = await dispatch(router, 'POST', '/1/documents', {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' },
      body: {
        type: 'domisili',
        title: 'Surat Domisili',
        fileName: 'berkas_ilegal.exe', // invalid extension
        fileSize: 1000
      }
    });
    assert.strictEqual(res.status, 400);
    assert(res.data.details.fileType.includes('Format file tidak diizinkan'));
    console.log('Test 2 (POST invalid file format -> 400): PASS');
  }

  // Test 3: Upload validation: size exceeding 5MB rejected with 400
  {
    const res = await dispatch(router, 'POST', '/1/documents', {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' },
      body: {
        type: 'domisili',
        title: 'Surat Domisili Besar',
        fileName: 'domisili_large.pdf',
        fileSize: 6 * 1024 * 1024 // 6MB
      }
    });
    assert.strictEqual(res.status, 400);
    assert(res.data.details.fileSize.includes('melebihi batas maksimal 5 MB'));
    console.log('Test 3 (POST file > 5MB -> 400): PASS');
  }

  // Test 4: Upload unauthorized user (Pengunjung) rejected with 403
  {
    const res = await dispatch(router, 'POST', '/1/documents', {
      headers: { 'x-user-role': 'Pengunjung', 'x-user-id': '99' },
      body: {
        type: 'domisili',
        title: 'Surat Domisili Asli',
        fileName: 'domisili.pdf',
        fileSize: 500000
      }
    });
    assert.strictEqual(res.status, 403);
    console.log('Test 4 (POST unauthorized role Pengunjung -> 403): PASS');
  }

  // Test 5: Upload valid document by Owner (Mitra id=2) -> 201 Created
  let newDocId;
  {
    const res = await dispatch(router, 'POST', '/1/documents', {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' },
      body: {
        type: 'domisili',
        title: 'Surat Keterangan Domisili Organisasi 2026',
        fileName: 'SK_Domisili_Semarang_2026.pdf',
        fileSize: 1250000,
        fileType: 'application/pdf',
        docNumber: '503/DOM/SMG/2026',
        notes: 'Diterbitkan Kelurahan setempat'
      }
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.status, 'in_review');
    assert.strictEqual(res.data.version, 1);
    newDocId = res.data.id;
    console.log('Test 5 (POST valid doc by Owner -> 201 created): PASS');
  }

  // Test 6: Update / Replace document: updates version to 2 and logs history
  {
    const res = await dispatch(router, 'PUT', `/1/documents/${newDocId}`, {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' },
      body: {
        title: 'Surat Keterangan Domisili Organisasi 2026 (Revisi)',
        fileName: 'SK_Domisili_Semarang_2026_Rev.pdf',
        fileSize: 1300000,
        changeReason: 'Penyesuaian stempel kelurahan baru'
      }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.version, 2);
    assert.strictEqual(res.data.history.length, 1);
    assert.strictEqual(res.data.history[0].version, 1);
    console.log('Test 6 (PUT replace document -> version 2 with history): PASS');
  }

  // Test 7: Delete protected: final verified document cannot be deleted by Mitra -> 409
  {
    const res = await dispatch(router, 'DELETE', '/1/documents/1', { // Doc 1 is verified
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' }
    });
    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.data.code, 'FINAL_VERIFIED_DOCUMENT');
    console.log('Test 7 (DELETE verified final doc rejected with 409): PASS');
  }

  // Test 8: Delete in_review doc without confirmation prompt -> 409 requires confirmation
  {
    const res = await dispatch(router, 'DELETE', `/1/documents/${newDocId}`, {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' }
    });
    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.data.code, 'DOCUMENT_IN_REVIEW');
    assert.strictEqual(res.data.requiresConfirmation, true);
    console.log('Test 8 (DELETE in_review doc prompts confirmation -> 409): PASS');
  }

  // Test 9: Delete in_review doc WITH confirmation -> 200 success
  {
    const res = await dispatch(router, 'DELETE', `/1/documents/${newDocId}`, {
      headers: { 'x-user-role': 'Mitra', 'x-user-id': '2' },
      query: { confirmed: 'true' }
    });
    assert.strictEqual(res.status, 200);
    assert(res.data.message.includes('berhasil dihapus'));
    console.log('Test 9 (DELETE in_review doc with confirmation -> 200): PASS');
  }

  // Test 10: Admin verifies partner document (PBI-26 basis) -> updates status & partner readiness
  {
    // Upload a new in_review doc on partner 7
    const uploadRes = await dispatch(router, 'POST', '/7/documents', {
      headers: { 'x-user-role': 'Admin' },
      body: {
        type: 'akta',
        title: 'Akta Pendirian Bina Swadaya',
        fileName: 'akta_bina_swadaya.pdf',
        fileSize: 1500000
      }
    });
    const docId = uploadRes.data.id;

    // Admin verifies it
    const verifyRes = await dispatch(router, 'POST', `/7/documents/${docId}/verify`, {
      headers: { 'x-user-role': 'Admin' },
      body: {
        status: 'verified',
        notes: 'Dokumen absah terdaftar di notaris.'
      }
    });
    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.doc.status, 'verified');
    console.log('Test 10 (POST /:id/documents/:docId/verify by Admin -> 200): PASS');
  }

  console.log('\n>>> ALL 10 TESTS FOR PBI-02 PASSED FLAWLESSLY! <<<');
}

runTests().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
