import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.007.001 — boundary value anggaran prioritas CSR', () => runApiCase('007'));
