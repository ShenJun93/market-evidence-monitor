import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {captureContext,captureMint,capturePools} from './live-context.mjs';
const load=async f=>JSON.parse(await readFile(f,'utf8'));
const supply=await load('synthetic-supply-a3.json'),mint=await load('synthetic-mint.json'),pool=await load('synthetic-pools.json');
test('mint live adapter replays mocked raw batch',async()=>{const x=await captureMint(mint.mint,{now:()=>mint.receivedAt,fetchImpl:async(u,o)=>{assert.deepEqual(JSON.parse(o.body),mint.request);return new Response(mint.raw);}});assert.deepEqual(x.result,mint.result);});
test('pool live adapter replays mocked response',async()=>{const x=await capturePools(pool.mint,{now:()=>Date.parse(pool.capturedAt),fetchImpl:async u=>{assert.equal(u,pool.url);return new Response(pool.raw);}});assert.deepEqual(x.result,pool.result);});
test('different mint context excluded and alignment not invented',async()=>{const x=await captureContext(supply,{mintCapture:async()=>mint,poolCapture:async()=>pool});assert.equal(x.mintEvidence.status,'captured');assert.equal(x.poolEvidence.status,'unavailable');assert.equal(x.alignment,'not_established');assert.equal(x.conclusion,'cause_unresolved');});
test('one upstream failure does not erase valid evidence',async()=>{const x=await captureContext(supply,{mintCapture:async()=>mint,poolCapture:async()=>{throw Error('429');}});assert.equal(x.mintEvidence.status,'captured');assert.equal(x.poolEvidence.status,'unavailable');});
test('tampered context not surfaced',async()=>{const x=await captureContext(supply,{mintCapture:async()=>({...mint,sha256:'wrong'}),poolCapture:async()=>pool});assert.equal(x.mintEvidence.status,'unavailable');assert.equal(x.alignment,'unavailable');});
