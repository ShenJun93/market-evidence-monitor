import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
const scale=10n**18n;
function usd(v){if(typeof v!=='string'||!/^\d+(?:\.\d{1,18})?$/.test(v)||v.length>80)return null;const [a,b='']=v.split('.');return BigInt(a)*scale+BigInt(b.padEnd(18,'0'));}
function fmt(v){const a=v/scale,b=(v%scale).toString().padStart(18,'0').replace(/0+$/,'');return a.toString()+(b?'.'+b:'');}
function ratio(n,d){return d>0n?((n*10000n+d/2n)/d).toString():null;}
export function analyzePools(raw,mint){
 if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)||!Array.isArray(raw?.data))throw Error('Invalid pool response');
 const seen=new Set(),dex=new Map();let reserve=0n,volume=0n,pairedReserve=0n,pairedVolume=0n,missingReserve=0,missingVolume=0,paired=0,rejected=0;
 for(const row of raw.data){const a=row?.attributes,r=row?.relationships,base=r?.base_token?.data?.id,quote=r?.quote_token?.data?.id,d=r?.dex?.data?.id,id=row?.id;
 if(typeof a?.address!=='string'||id!=='solana_'+a.address||seen.has(id)||![base,quote].includes('solana_'+mint)||typeof d!=='string'||!d){rejected++;continue;}seen.add(id);
 const s=usd(a.reserve_in_usd),v=usd(a.volume_usd?.h24);if(s===null)missingReserve++;else{reserve+=s;dex.set(d,(dex.get(d)??0n)+s);}if(v===null)missingVolume++;else volume+=v;
 if(s!==null&&v!==null&&s>0n){paired++;pairedReserve+=s;pairedVolume+=v;}
 }
 return {scope:'single_ranked_page_not_market_total',returned:raw.data.length,accepted:seen.size,rejected,missingReserve,missingVolume,reserveUsd:fmt(reserve),volume24hUsd:fmt(volume),pairedPools:paired,pairedVolumeToReserveBps:ratio(pairedVolume,pairedReserve),dexShares:[...dex].sort((a,b)=>a[1]===b[1]?a[0].localeCompare(b[0]):a[1]>b[1]?-1:1).map(([name,n])=>({name,reserveUsd:fmt(n),shareBps:ratio(n,reserve)}))};
}
export function verifyPools(x){try{if(x.source!=='geckoterminal_public'||x.page!==1||x.url!=='https://api.geckoterminal.com/api/v2/networks/solana/tokens/'+x.mint+'/pools?page=1'||!Number.isFinite(Date.parse(x.capturedAt)))return false;if(createHash('sha256').update(x.raw).digest('hex')!==x.sha256)return false;return isDeepStrictEqual(analyzePools(JSON.parse(x.raw),x.mint),x.result);}catch{return false;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const mint=process.argv[2]??'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
 if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint))throw Error('Invalid mint');
 const url='https://api.geckoterminal.com/api/v2/networks/solana/tokens/'+mint+'/pools?page=1',res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Pool HTTP '+res.status);
 const raw=await res.text(),x={source:'geckoterminal_public',mint,page:1,url,capturedAt:new Date().toISOString(),raw,sha256:createHash('sha256').update(raw).digest('hex'),result:analyzePools(JSON.parse(raw),mint)};
 if(!verifyPools(x))throw Error('Replay failed');const file='receipt-'+Date.now()+'-pools.json';await writeFile(file,JSON.stringify(x,null,2),{flag:'wx'});console.log(JSON.stringify({file,replay:true,...x.result},null,2));
}
