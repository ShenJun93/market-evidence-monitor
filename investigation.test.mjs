import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {investigate,investigationSection,mintFixture} from './investigation.mjs';import {historyFixtures} from './history.mjs';import {poolFixture} from './pool-report.mjs';
const load=async f=>JSON.parse(await readFile(f,'utf8'));
const history=await Promise.all(historyFixtures.map(load)),mint=await load(mintFixture),pool=await load(poolFixture);
test('synthetic investigation preserves unresolved causality',()=>{const x=investigate(history,mint,pool);assert.equal(x.conclusion,'Cause unresolved');assert.equal(x.checks.find(c=>c.name==='RPC internal consistency').state,'same_slot_consistent');assert.equal(x.checks.find(c=>c.name==='Alignment with market observation').state,'not_established');});
test('unrelated liquidity not used as supply evidence',()=>assert.equal(investigate(history,mint,pool).checks.at(-1).state,'separate_token_sample'));
test('tampered mint receipt rejected',()=>{const x=structuredClone(mint);x.result.account.amount='0';assert.throws(()=>investigate(history,x,pool),/Invalid mint/);});
test('tampered pool rejected',()=>assert.throws(()=>investigate(history,mint,{...pool,sha256:'invalid'}),/Invalid pool/));
test('investigation exposes limitations and receipt',()=>{const h=investigationSection(history,mint,pool);assert.ok(h.includes('Cause unresolved'));assert.ok(h.includes('Mint capture replay: PASS'));assert.ok(h.includes('different mint'));assert.ok(h.includes('not establish a contradiction'));});
test('invalid evidence does not display PASS',()=>assert.ok(!investigationSection(history,{},pool).includes('Mint capture replay: PASS')));
