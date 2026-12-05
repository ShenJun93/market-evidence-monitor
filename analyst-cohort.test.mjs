import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {planWaves,runCohort} from './analyst-cohort.mjs';
import {verifyBundle} from './bundle.mjs';
const address=n=>'1'.repeat(31)+'123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[n];
const selection=Array.from({length:20},(_,i)=>({mint:address(i+1),group:i<10?'A':'B'}));
test('cohort retains selection and stays within conservative budgets',()=>{const waves=planWaves(selection),items=waves.flat();assert.deepEqual(items.map(x=>x.mint),selection.map(x=>x.mint));assert.equal(items.filter(x=>x.context).length,4);assert.ok(waves.every(w=>w.length<=4&&w.reduce((s,x)=>s+(x.context?3:1),0)<=8));});
test('cohort handles uneven band size without exceeding budget',()=>{const waves=planWaves(selection.slice(9));assert.equal(waves.flat().length,11);assert.equal(waves.flat().filter(x=>x.context).length,3);assert.ok(waves.every(w=>w.length<=4&&w.reduce((s,x)=>s+(x.context?3:1),0)<=8));});
test('mock transport: real verifier, private plan and failure denominator',async()=>{
 const root=await mkdtemp(join(tmpdir(),'mem-cohort-')),key='fixture-key-never-real';
 try{
 let discoveries=0,marketCalls=0;
 const fetchImpl=async(url,opt)=>{
  if(url.includes('/megafilter?')){
   discoveries++;const a=discoveries<=2,mint=address(a?1:2),pool=address(a?21:22);
   return new Response(JSON.stringify({data:(a?[mint]:[mint,address(3)]).map((m,i)=>{const p=i?address(23):pool;return {id:'solana_'+p,type:'pool',attributes:{address:p,reserve_in_usd:a?'5000':'20000',fdv_usd:'50000',volume_usd:{h24:'2000'}},relationships:{network:{data:{id:'solana'}},base_token:{data:{id:'solana_'+m}}}}})}));
  }
  if(url.includes('pro-api.coingecko.com')){
   marketCalls++;if(marketCalls===2)return new Response('',{status:429});
   const mint=url.split('/').at(-1);return new Response(JSON.stringify({data:{id:'solana_'+mint,attributes:{address:mint,total_supply:'123000000',decimals:6}}}));
  }
  if(url.includes('api.mainnet-beta.solana.com')){
   const body=JSON.parse(opt.body);
   if(Array.isArray(body))return new Response('',{status:503});
   return new Response(JSON.stringify({result:{context:{slot:123},value:{amount:'123000000',decimals:6}}}));
  }
  return new Response('',{status:503});
 };
 const r=await runCohort({key,fetchImpl,pause:async()=>{},root,now:()=>1796430000000});
 assert.equal(r.selected,3);assert.equal(r.captured,1);assert.equal(r.failed,1);assert.equal(r.notAttempted,1);
 const x=JSON.parse(await readFile(join(r.directory,address(1)+'-bundle.json'),'utf8'));
 assert.ok(verifyBundle(x).ok);assert.equal(x.receipt.g.source,'coingecko_analyst');
 const files=await readdir(r.directory);for(const f of files)assert.ok(!(await readFile(join(r.directory,f),'utf8')).includes(key));
 const summary=JSON.parse(await readFile(join(r.directory,'summary.json'),'utf8'));assert.equal(summary.rows[1].reason,'rate_limited');assert.equal(summary.rows[2].status,'not_attempted');
 assert.equal(discoveries,4);assert.equal(marketCalls,2);
 }finally{await rm(root,{recursive:true,force:true});}
});
