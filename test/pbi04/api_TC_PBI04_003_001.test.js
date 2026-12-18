import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.003.001 — hanya menampilkan profil Verified pada direktori publik', () => runApiCase('003'));
