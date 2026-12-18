import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.005.001 — memblokir penghapusan saat matching aktif', () => runApiCase('005'));
