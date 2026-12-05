import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {validMint} from './live-capture.mjs';
import {checkHTTP,createBudgetFetch} from './provider-budget.mjs';
export const endpoint='https://pro-api.coingecko.com/api/v3/onchain/pools/megafilter';
export const protocol='mem-long-tail-v1';
const excluded=new Set(['So11111111111111111111111111111111111111112','EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN']);
const groups=[{id:'A',min:1000,max:10000},{id:'B',min:10000,max:100000}];
const sha=s=>createHash('sha256').update(s).digest('hex');
export function query(group,page){
 const g=groups.find(x=>x.id===group);
 if(!g||![1,2].includes(page))throw Error('Invalid discovery query');
 return endpoint+'?'+new URLSearchParams({networks:'solana',page:String(page),sort:'h24_volume_usd_desc',fdv_usd_min:'10000',fdv_usd_max:'1000000',reserve_in_usd_min:String(g.min),reserve_in_usd_max:String(g.max),h24_volume_usd_min:'1000'});
}
function numeric(x){
 if(typeof x!=='string'||!/^\d{1,20}(\.\d{1,18})?$/.test(x))return null;
 const [a,b='']=x.split('.');
 return BigInt(a)*10n**18n+BigInt(b.padEnd(18,'0'));
}
const usd=x=>BigInt(x)*10n**18n;
export function deriveDiscovery(pages){
 if(!Array.isArray(pages)||pages.length!==4)throw Error('Four fixed discovery pages required');
 const selected=[],stats=[],seen=new Set(),poolSeen=new Set();
 for(const [i,g] of groups.entries()){
  let count=0;
  const summary={group:g.id,returned:0,selected:0,invalid:0,outside:0,excluded:0,duplicate:0,overTarget:0};
  for(let page=1;page<=2;page++){
   const p=pages[i*2+page-1];
   if(p.group!==g.id||p.page!==page||p.url!==query(g.id,page)||!Number.isSafeInteger(p.receivedAt)||p.receivedAt<0||typeof p.raw!=='string'||sha(p.raw)!==p.sha256)throw Error('Invalid discovery page');
   const rows=JSON.parse(p.raw).data;
   if(!Array.isArray(rows)||rows.length>20)throw Error('Invalid pool list');
   summary.returned+=rows.length;
   for(const [index,row] of rows.entries()){
    const a=row?.attributes,rel=row?.relationships,base=rel?.base_token?.data?.id;
    const mint=typeof base==='string'&&base.startsWith('solana_')?base.slice(7):'';
    const pool=a?.address;
    const reserve=numeric(a?.reserve_in_usd),fdv=numeric(a?.fdv_usd),volume=numeric(a?.volume_usd?.h24);
    if(row?.type!=='pool'||rel?.network?.data?.id!=='solana'||!validMint(pool)||row.id!=='solana_'+pool||!validMint(mint)||reserve===null||fdv===null||volume===null){summary.invalid++;continue;}
    if(reserve<usd(g.min)||reserve>usd(g.max)||(g.id==='A'&&reserve===usd(g.max))||fdv<usd(10000)||fdv>usd(1000000)||volume<usd(1000)){summary.outside++;continue;}
    if(excluded.has(mint)){summary.excluded++;continue;}
    if(seen.has(mint)||poolSeen.has(pool)){summary.duplicate++;continue;}
    if(count>=10){summary.overTarget++;continue;}
    seen.add(mint);poolSeen.add(pool);count++;summary.selected++;
    selected.push({group:g.id,page,rank:index+1,mint,pool,reserveUsd:a.reserve_in_usd,fdvUsd:a.fdv_usd,volume24hUsd:a.volume_usd.h24});
   }
  }
  stats.push(summary);
 }
 return {protocol,scope:'ranked_pool_convenience_sample_not_market_representative',selected,stats};
}
export function verifyDiscovery(x){
 try{return x?.source==='coingecko_analyst_megafilter'&&Number.isFinite(Date.parse(x.capturedAt))&&x.pages.every(p=>p.receivedAt<=Date.parse(x.capturedAt))&&isDeepStrictEqual(deriveDiscovery(x.pages),x.result);}catch{return false;}
}
export async function captureDiscovery({key=process.env.COINGECKO_API_KEY,fetchImpl=createBudgetFetch(),now=Date.now}={}){
 if(typeof key!=='string'||!key.trim())throw Error('Analyst key required');
 const pages=[];
 for(const g of groups)for(let page=1;page<=2;page++){
  const url=query(g.id,page);
  let res;try{res=await fetchImpl(url,{headers:{'x-cg-pro-api-key':key,accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(12000)});}catch{throw Error('Discovery transport or budget failure');}
  checkHTTP(res,'Discovery');
  let raw;try{raw=await res.text();}catch{throw Error('Discovery response unavailable');}
  if(raw.includes(key)||Buffer.byteLength(raw)>1048576)throw Error('Discovery response rejected');
  pages.push({group:g.id,page,url,receivedAt:now(),raw,sha256:sha(raw)});
 }
 const x={source:'coingecko_analyst_megafilter',capturedAt:new Date(now()).toISOString(),pages,result:deriveDiscovery(pages)};
 if(!verifyDiscovery(x)||JSON.stringify(x).includes(key))throw Error('Discovery verification failed');
 return x;
}
