import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {makeServer} from './live-server.mjs';import {validMint,capturePublic} from './live-capture.mjs';
const fixture=JSON.parse(await readFile('synthetic-supply-a2.json','utf8')),mint=fixture.r.mint;
test('validates actual 32-byte base58 addresses',()=>{assert.ok(validMint(mint));assert.ok(validMint('1'.repeat(32)));assert.ok(!validMint('1'.repeat(44)));assert.ok(!validMint('../'));});
test('public capture replays with mocked upstream',async()=>{const x=await capturePublic(mint,{now:()=>Date.parse(fixture.capturedAt),fetchImpl:async(url)=>new Response(url.includes('solana.com')?fixture.raw.rpc.raw:fixture.raw.gecko.raw)});assert.equal(x.g.source,'geckoterminal_public');assert.equal(x.result.deltaAtomic,fixture.result.deltaAtomic);});
test('localhost API contract and fail-closed source handling',async()=>{let calls=0;const s=makeServer({publicCapture:async()=>{calls++;return fixture;},analystEnabled:false,cooldownMs:10000});await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;const post=(x,headers={})=>fetch(base+'/api/capture',{method:'POST',headers:{'Content-Type':'application/json','X-Evidence-Client':'local-ui',Origin:base,...headers},body:JSON.stringify(x)});try{
 assert.equal((await fetch(base)).status,200);
 assert.equal((await fetch(base+'/api/status').then(r=>r.json())).analystEnabled,false);
 assert.equal((await post({mint,source:'public'},{Origin:'http://evil.example'})).status,403);
 assert.equal((await post({mint:'bad',source:'public'})).status,400);
 assert.equal((await post({mint,source:'analyst'})).status,503);
 assert.equal(calls,0);
 const good=await post({mint,source:'public'});assert.equal(good.status,200);assert.equal((await good.json()).replay,true);
 assert.equal((await post({mint,source:'public'})).status,429);assert.equal(calls,1);
 }finally{await new Promise(r=>s.close(r));}});
test('mismatched returned source never published',async()=>{const s=makeServer({analystEnabled:true,analystCapture:async()=>fixture});await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;try{assert.equal((await fetch(base+'/api/capture',{method:'POST',headers:{'Content-Type':'application/json','X-Evidence-Client':'local-ui',Origin:base},body:JSON.stringify({mint,source:'analyst'})})).status,502);}finally{await new Promise(r=>s.close(r));}});
