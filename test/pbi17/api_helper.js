import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `cocare-pbi17-${process.pid}-`));
const isolatedDbFile = path.join(tempDir, 'db.json');
process.env.DB_FILE = isolatedDbFile;

const [{ createApiRouter }, { db }] = await Promise.all([
  import('../../server/api/index.js'),
  import('../../server/db.js'),
]);

let server;
let baseUrl;

export function resetApiTestState() {
  db.reset();
  db.update((data) => {
    data.workspaceData.disbursements = [];
  });
}

export async function startApiTestServer() {
  resetApiTestState();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
}

export function registerApiTestHooks() {
  test.before(startApiTestServer);
  test.beforeEach(resetApiTestState);
  test.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
}

export async function request(endpoint, {
  method = 'GET',
  body,
  role = 'Perusahaan',
  actorName = 'QA PBI-17',
} = {}) {
  const headers = { 'x-user-name': actorName };
  if (role) headers['x-user-role'] = role;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { response, data: await response.json() };
}

export async function createTermin(values = {}) {
  const { response, data } = await request('/workspace/disbursements', {
    method: 'POST',
    body: {
      termin: 'Termin Uji',
      amount: 100000000,
      plannedDate: '2026-08-01',
      status: 'Draft',
      ...values,
    },
  });
  assert.equal(response.status, 201, data.error);
  return data;
}

export { assert, db };
