import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `cocare-pbi18-${process.pid}-`));
export const tempDbFile = path.join(tempDir, 'db.json');
process.env.DB_FILE = tempDbFile;

const [{ createApiRouter }, { db }] = await Promise.all([
  import('../../server/api/index.js'),
  import('../../server/db.js'),
]);

const uploadDirectory = path.resolve('public', 'uploads', 'expenses');
const createdFiles = new Set();
const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'ascii');
const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

let server;
let baseUrl;
let origin;

export const validPdf = {
  name: 'bukti.pdf',
  type: 'application/pdf',
  content: pdfBytes,
};

export const validPng = {
  name: 'bukti.png',
  type: 'image/png',
  content: pngBytes,
};

export const validJpeg = {
  name: 'bukti.jpg',
  type: 'image/jpeg',
  content: jpegBytes,
};

export function resetApiTestState() {
  db.reset();
  db.update((data) => {
    data.workspaceData.expenses = [];
  });
}

async function startServer() {
  resetApiTestState();
  const app = express();
  app.use(express.json());
  app.use(express.static(path.resolve('public')));
  app.use('/api', createApiRouter());

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
  baseUrl = `${origin}/api`;
}

function trackResponseFiles(data) {
  if (data?.file?.storedName) createdFiles.add(data.file.storedName);
}

export async function request(endpoint, {
  method = 'GET',
  body,
  file,
  multipart = false,
  role = 'Perusahaan',
  actorName = 'QA PBI-18',
} = {}) {
  const headers = { 'x-user-role': role, 'x-user-name': actorName };
  let requestBody;
  if (file || multipart) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(body || {})) {
      if (value !== undefined && value !== null) formData.append(key, String(value));
    }
    if (file) formData.append('file', new Blob([file.content], { type: file.type }), file.name);
    requestBody = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    ...(requestBody === undefined ? {} : { body: requestBody }),
  });
  const data = response.status === 204 ? null : await response.json();
  trackResponseFiles(data);
  return { response, data };
}

export async function requestPublic(fileUrl) {
  return fetch(`${origin}${fileUrl}`);
}

export async function createExpense(values = {}, file = validPdf) {
  return request('/workspace/expenses', {
    method: 'POST',
    body: {
      description: 'Bukti pengeluaran uji PBI-18',
      amount: 10000000,
      date: '2026-03-10',
      budgetItemId: 1,
      disbursementId: 1,
      ...values,
    },
    file,
    multipart: true,
  });
}

export function registerApiTestHooks() {
  test.before(startServer);
  test.beforeEach(resetApiTestState);
  test.afterEach(() => {
    for (const filename of createdFiles) {
      fs.rmSync(path.join(uploadDirectory, filename), { force: true });
    }
    createdFiles.clear();
  });
  test.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
}

export { assert, db, pdfBytes, pngBytes };
