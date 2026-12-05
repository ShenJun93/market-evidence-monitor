import {test} from 'node:test';
import assert from 'node:assert/strict';
import {captureDiscovery,verifyDiscovery,query} from './analyst-discovery.mjs';
const address=n=>'1'.repeat(31)+'123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[n];
const row=(mint,pool,reserve='5000',extra={})=>({id:'solana_'+pool,type:'pool',attributes:{address:pool,reserve_in_usd:reserve,fdv_usd:'50000',volume_usd:{h24:'2000'}},relationships:{network:{data:{id:'solana'}},base_token:{data:{id:'solana_'+mint}}},...extra});
const key='mock-credential-never-real';
const sample=[
 [row(address(1),address(21)),row(address(1),address(22)),row(address(2),address(23),'10000'),row(address(3),address(24),'4999',{type:'token'})],
 [row(address(4),address(25)),row(address(5),address(26),'1')],
 [row(address(1),address(27),'20000'),row(address(2),address(28),'10000')],
 [row(address(6),address(29),'100000'),row(address(7),address(30),'100000.01')]
];
async function fixture(){let i=0;return captureDiscovery({key,now:()=>1796430000000,fetchImpl:async(url,opt)=>{assert.equal(url,query(i<2?'A':'B',i%2+1));assert.equal(opt.headers['x-cg-pro-api-key'],key);assert.equal(opt.redirect,'error');return new Response(JSON.stringify({data:sample[i++]}));}});}
test('fixed requests, exact bands, rejection counts and global mint deduplication',async()=>{const x=await fixture();assert.equal(verifyDiscovery(x),true);assert.deepEqual(x.result.selected.map(r=>[r.group,r.mint]),[['A',address(1)],['A',address(4)],['B',address(2)],['B',address(6)]]);assert.deepEqual(x.result.stats.map(s=>[s.returned,s.selected,s.invalid,s.outside,s.duplicate]),[[6,2,1,2,1],[4,2,0,1,1]]);assert.ok(!JSON.stringify(x).includes(key));});
test('page hash, query and selection modifications rejected',async()=>{const x=await fixture();for(const mutation of [a=>a.pages[0].raw+=' ',a=>a.pages[0].url+='&page=9',a=>a.result.selected.pop(),a=>a.pages[0].receivedAt=Date.parse(a.capturedAt)+1]){const y=structuredClone(x);mutation(y);assert.equal(verifyDiscovery(y),false);}});
test('missing key makes no calls',async()=>{let calls=0;await assert.rejects(captureDiscovery({key:'',fetchImpl:async()=>{calls++}}),/key required/);assert.equal(calls,0);});
test('429 stops discovery without retries or fallback',async()=>{let calls=0;await assert.rejects(captureDiscovery({key,fetchImpl:async()=>{calls++;return new Response('',{status:429})}}),/HTTP 429/);assert.equal(calls,1);});
test('echoed key rejected before parsing',async()=>assert.rejects(captureDiscovery({key,fetchImpl:async()=>new Response('{"secret":"'+key)}),/response rejected/));
test('page size and malformed JSON fail closed',async()=>{for(const body of ['{',JSON.stringify({data:Array(21).fill(sample[0][0])})])await assert.rejects(captureDiscovery({key,fetchImpl:async()=>new Response(body)}));});
test('caps selection at ten unique mints per band',async()=>{let i=0;const x=await captureDiscovery({key,fetchImpl:async()=>{const band=i++<2?'A':'B';return new Response(JSON.stringify({data:Array.from({length:20},(_,j)=>row(address(j+1),address(j+31),band==='A'?'5000':'20000'))}));}});assert.equal(x.result.selected.length,20);assert.deepEqual(x.result.stats.map(s=>s.selected),[10,10]);});
