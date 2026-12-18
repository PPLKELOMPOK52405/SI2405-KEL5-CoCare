import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.003.001 — membaca prioritas CSR perusahaan', () => runApiCase('003'));
