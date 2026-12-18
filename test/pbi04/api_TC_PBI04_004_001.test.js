import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.004.001 — memperbarui pengalaman dan portofolio profil mitra', () => runApiCase('004'));
