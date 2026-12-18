import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.001.001 — membuat prioritas CSR dan menghubungkan organisasi', () => runApiCase('001'));
