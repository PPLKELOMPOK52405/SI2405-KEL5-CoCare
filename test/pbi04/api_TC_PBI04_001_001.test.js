import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.001.001 — membuat profil mitra dan menyimpan dokumen legalitas', () => runApiCase('001'));
