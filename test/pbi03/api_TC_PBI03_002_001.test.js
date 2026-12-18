import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.002.001 — menolak prioritas CSR dengan data tidak valid', () => runApiCase('002'));
