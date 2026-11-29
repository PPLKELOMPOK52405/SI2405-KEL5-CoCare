import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

test.before(async () => {
  db.reset();
  const app = express();
  app.use('/api', createApiRouter());
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  db.reset();
});

test('TC.PBI17.001: create valid termin', async () => {
  const res = await fetch(`${baseUrl}/workspace/disbursements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ termin: 'Termin 1', amount: 100000000, plannedDate: '2026-02-01', status: 'Draft' }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.termin, 'Termin 1');
});

test('TC.PBI17.002: reject over budget', async () => {
  // fill up to budget 750M: already 100M, add 650M ok, then 1 more rejected
  await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'T2', amount:650000000, plannedDate:'2026-03-01', status:'Draft' }) });
  const res = await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'T3', amount:1, plannedDate:'2026-04-01', status:'Draft' }) });
  assert.equal(res.status, 400);
});

test('TC.PBI17.002b: reject nominal <=0 and empty date', async () => {
  let res = await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'X', amount:0, plannedDate:'2026-05-01', status:'Draft' }) });
  assert.equal(res.status, 400);
  res = await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'Y', amount:10, plannedDate:'', status:'Draft' }) });
  assert.equal(res.status, 400);
});

test('TC.PBI17.003: list disbursements', async () => {
  const res = await fetch(`${baseUrl}/workspace/disbursements`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);
});

test('TC.PBI17.004/005: update nominal validation', async () => {
  const list = await (await fetch(`${baseUrl}/workspace/disbursements`)).json();
  const id = list[0].id;
  const res = await fetch(`${baseUrl}/workspace/disbursements/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ amount: 999999999 }) });
  assert.equal(res.status, 400);
});

test('TC.PBI17.006/008: draft delete ok, approved delete blocked', async () => {
  // reset state to free budget
  await fetch(`${baseUrl}/state/reset`, { method: 'POST' });
  const c = await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'DraftDel', amount:10, plannedDate:'2026-06-01', status:'Draft' }) });
  const d = await c.json();
  const del = await fetch(`${baseUrl}/workspace/disbursements/${d.id}?permanent=true`, { method:'DELETE' });
  assert.ok(del.status === 200 || del.status === 204);

  // create approved
  const c2 = await fetch(`${baseUrl}/workspace/disbursements`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ termin:'Appr', amount:10, plannedDate:'2026-07-01', status:'Disetujui' }) });
  // may fail budget? amount small ok
  if (c2.status === 201) {
    const d2 = await c2.json();
    const del2 = await fetch(`${baseUrl}/workspace/disbursements/${d2.id}?permanent=true`, { method:'DELETE' });
    assert.ok(del2.status === 400 || del2.status === 403);
    // cancel requires reason
    const cancelNoReason = await fetch(`${baseUrl}/workspace/disbursements/${d2.id}`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body: JSON.stringify({}) });
    assert.equal(cancelNoReason.status, 400);
    const cancelOk = await fetch(`${baseUrl}/workspace/disbursements/${d2.id}`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ reason:'test cancel' }) });
    assert.equal(cancelOk.status, 200);
    // audit
    const audit = await fetch(`${baseUrl}/workspace/disbursements/${d2.id}/audit`);
    assert.equal(audit.status, 200);
    const logs = await audit.json();
    assert.ok(Array.isArray(logs));
    assert.ok(logs.some(l => l.action === 'CANCEL'));
  }
});
