import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `cocare-pbi04-${process.pid}-`));
export const tempDbFile = path.join(tempDir, 'db.json');
process.env.DB_FILE = tempDbFile;

const [{ default: partnerProfilesRouter }, { createApiRouter }, { db }] = await Promise.all([
  import('../../server/api/partnerProfiles.js'),
  import('../../server/api/index.js'),
  import('../../server/db.js'),
]);

let server;
let baseUrl;

export function resetApiTestState() {
  db.reset();
  db.update((data) => {
    data.partnerProfiles = [];
  });
}

async function startServer() {
  resetApiTestState();
  const app = express();
  app.use(express.json());
  app.use('/api/partner-profiles', partnerProfilesRouter);
  app.use('/api', createApiRouter());
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/partner-profiles`;
}

export function registerApiTestHooks() {
  test.before(startServer);
  test.beforeEach(resetApiTestState);
  test.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
}

export async function request(endpoint, {
  method = 'GET',
  body,
  email = 'siti@hutanlestari.org',
} = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      'x-user-email': email,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { response, data: await response.json() };
}

export { assert, db };
