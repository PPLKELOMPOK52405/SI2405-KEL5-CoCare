import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.002.001 — menolak profil mitra dengan data wajib tidak valid', () => runApiCase('002'));
