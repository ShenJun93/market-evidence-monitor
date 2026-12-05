import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {rpcObservation,geckoObservation} from './pipeline.mjs';
import {evaluate,verify,NATIVE} from './replay.mjs';
import {derive,requests,verifyMint} from './mint-evidence.mjs';
import {analyzePools,verifyPools} from './pool-evidence.mjs';
const a='11111111111111111111111111111112',b='11111111111111111111111111111113',t=Date.UTC(2026,0,1);
const hash=x=>createHash('sha256').update(x).digest('hex');
const raw=(v,receivedAt)=>{const s=JSON.stringify(v);return {raw:s,receivedAt,sha256:hash(s)};};
const iso=x=>new Date(x).toISOString();
async function save(file,x,check){if(!check(x))throw Error('Fixture replay failed');await writeFile(file,JSON.stringify(x,null,2)+'\n',{flag:'wx'});}
async function supply(file,mint,amount,market,decimals,slot,time){
 const rpc=raw({result:{context:{slot},value:{amount,decimals}}},time);
 const gecko=raw({data:{id:'solana_'+mint,attributes:{address:mint,total_supply:market+'.0',decimals}}},time);
 const r=rpcObservation(JSON.parse(rpc.raw),mint,time),g=geckoObservation(JSON.parse(gecko.raw),mint,time);
 await save(file,{synthetic:true,capturedAt:iso(time),r,g,result:evaluate(r,g,time),raw:{rpc,gecko}},x=>verify(x).ok);
}
await supply('synthetic-supply-a1.json',a,'1000000000','900000000',6,100,t);
await supply('synthetic-supply-a2.json',a,'990000000','910000000',6,101,t+1000);
await supply('synthetic-supply-a3.json',a,'980000000','1000000000',6,102,t+2000);
await supply('synthetic-supply-b.json',b,'100000000','100002000',6,101,t+1000);
await supply('synthetic-native.json',NATIVE,'0','3000000000',9,101,t+1000);
const time=t+3000,slot=103,program='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const mintRaw=JSON.stringify([{id:1,result:{context:{slot},value:{owner:program,executable:false,data:{program:'spl-token',parsed:{type:'mint',info:{isInitialized:true,decimals:6,supply:'980000000',mintAuthority:null,freezeAuthority:null}}}}}},{id:2,result:{context:{slot},value:{amount:'980000000',decimals:6}}}]);
await save('synthetic-mint.json',{synthetic:true,source:'solana_rpc',endpoint:'https://api.mainnet-beta.solana.com',mint:a,request:requests(a),receivedAt:time,capturedAt:iso(time),raw:mintRaw,sha256:hash(mintRaw),result:derive(JSON.parse(mintRaw),a,time)},verifyMint);
function pool(address,dex,reserve,volume){return {id:'solana_'+address,attributes:{address,reserve_in_usd:reserve,volume_usd:{h24:volume}},relationships:{base_token:{data:{id:'solana_'+b}},quote_token:{data:{id:'solana_'+a}},dex:{data:{id:dex}}}};}
const poolRaw=JSON.stringify({data:[pool('demo-pool-a','demo-dex-a','7500','15000'),pool('demo-pool-b','demo-dex-b','2500','5000')]});
await save('synthetic-pools.json',{synthetic:true,source:'geckoterminal_public',mint:b,page:1,url:'https://api.geckoterminal.com/api/v2/networks/solana/tokens/'+b+'/pools?page=1',capturedAt:iso(time),raw:poolRaw,sha256:hash(poolRaw),result:analyzePools(JSON.parse(poolRaw),b)},verifyPools);
console.log('Generated seven synthetic fixtures, no upstream calls');
