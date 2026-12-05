import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {decimal,render,fixtures} from './report.mjs';
const rows=await Promise.all(fixtures.map(async(f,i)=>({label:['USDC','JUP','WSOL'][i],receipt:JSON.parse(await readFile(f,'utf8'))})));
test('atomic precision and negative amount',()=>assert.equal(decimal('-1665',6),'-0.001665'));
test('large amounts exact',()=>assert.equal(decimal('90071992547409931',6),'90,071,992,547.409931'));
test('all captured observations rendered',()=>{const h=render(rows);assert.ok(h.includes('80.000000'));assert.ok(h.includes('-0.002000'));assert.ok(h.includes('Native wrapped SOL'));assert.equal(h.match(/Local replay: PASS/g).length,3);});
test('reject modified receipt',()=>{const x=structuredClone(rows[0]);x.receipt.r.amount='0';assert.ok(render([x]).includes('Receipt rejected'));assert.ok(!render([x]).includes('Local replay: PASS'));});
test('label escaped',()=>assert.ok(render([{...rows[0],label:'<script>alert(1)</script>'}]).includes('&lt;script&gt;')));
