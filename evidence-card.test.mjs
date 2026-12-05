import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {evidenceCard} from './evidence-card.mjs';
const r=JSON.parse(await readFile('synthetic-supply-a3.json','utf8'));
test('synthetic card has precise delta, source and limits',()=>{const s=evidenceCard(r);assert.match(s,/SYNTHETIC EXAMPLE/);assert.match(s,/-20\.000000 token units/);assert.match(s,/origin authenticity/);assert.ok(!s.includes(r.raw.rpc.raw));assert.ok(!s.includes(r.raw.gecko.raw));});
test('non-synthetic card is restricted to local research',()=>assert.match(evidenceCard({...r,synthetic:false}),/LOCAL RESEARCH ONLY/));
test('tampered observation never becomes card',()=>assert.throws(()=>evidenceCard({...r,result:{...r.result,deltaAtomic:'0'}}),/replay failed/));
