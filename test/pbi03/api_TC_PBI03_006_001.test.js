import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI03.006.001 — equivalence partitioning field wajib dan SDGs', () => runApiCase('006'));
