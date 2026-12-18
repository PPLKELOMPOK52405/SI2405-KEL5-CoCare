import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.007.001 — equivalence partitioning validasi profil mitra', () => runApiCase('007'));
