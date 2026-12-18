import test from 'node:test';
import { registerApiTestHooks } from './api_helper.js';
import { runApiCase } from './api_cases.js';

registerApiTestHooks();
test('TC.PBI04.008.001 — decision table status verifikasi dan legalitas profil', () => runApiCase('008'));
