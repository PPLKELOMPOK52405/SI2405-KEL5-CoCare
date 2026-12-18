import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.005.001 — menyembunyikan profil Pending dan Rejected dari katalog verified', () => runApiCase('005'));
