import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {poolSection,poolFixture} from './pool-report.mjs';import {render} from './report.mjs';
const x=JSON.parse(await readFile(poolFixture,'utf8'));
test('synthetic receipt produces scoped pool metrics',()=>{const h=poolSection(x);assert.ok(h.includes('$10,000'));assert.ok(h.includes('75.00%'));assert.ok(h.includes('2.0000×'));assert.ok(h.includes('Single ranked page'));assert.ok(h.includes('Pool replay: PASS'));});
test('modified pool receipt rejected without metrics',()=>{const h=poolSection({...x,result:{...x.result,reserveUsd:'1000'}});assert.ok(h.includes('Pool evidence rejected'));assert.ok(!h.includes('Pool replay: PASS'));});
test('unified report includes pool view',()=>assert.ok(render([],x).includes('id="liquidity"')));
test('supply-only report remains supported',()=>assert.ok(!render([]).includes('id="liquidity"')));
