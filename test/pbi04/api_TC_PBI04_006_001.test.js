import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.006.001 — mencegah penghapusan profil yang terikat proyek aktif', () => runApiCase('006'));
