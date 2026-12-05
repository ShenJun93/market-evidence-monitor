import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {verify,evaluate,NATIVE} from './replay.mjs';
const x=JSON.parse(await readFile('synthetic-supply-a1.json','utf8'));
test('synthetic receipt replays',()=>assert.equal(verify(x).ok,true));
test('changed raw bytes rejected',()=>{const a=structuredClone(x);a.raw.rpc.raw+=' ';assert.equal(verify(a).ok,false);});
test('changed normalized amount rejected',()=>{const a=structuredClone(x);a.r.amount='0';assert.equal(verify(a).ok,false);});
test('changed decision rejected',()=>{const a=structuredClone(x);a.result.status='match';assert.equal(verify(a).ok,false);});
test('future receive time rejected',()=>{const a=structuredClone(x);a.raw.rpc.receivedAt=Date.parse(a.capturedAt)+1;assert.equal(verify(a).ok,false);});
test('native mint excluded',()=>assert.equal(evaluate({mint:NATIVE},{mint:NATIVE},0).status,'not_comparable'));
