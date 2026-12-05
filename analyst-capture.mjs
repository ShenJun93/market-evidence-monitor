import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {analystToken} from './analyst.mjs';
import {rpcObservation} from './pipeline.mjs';
import {evaluate,verify} from './replay.mjs';import {EvidenceFailure,checkHTTP} from './provider-budget.mjs';
function parseResponse(raw){try{return JSON.parse(raw);}catch{throw Error('Invalid RPC JSON');}}
export async function captureAnalyst(mint,{key=process.env.COINGECKO_API_KEY,fetchImpl=fetch,now=Date.now}={}){
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint))throw Error('Invalid Solana mint');
  if(typeof key!=='string'||!key.trim())throw Error('COINGECKO_API_KEY missing');
  const rpcTask=async()=>{let res;try{res=await fetchImpl('https://api.mainnet-beta.solana.com',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTokenSupply',params:[mint,{commitment:'finalized'}]}),redirect:'error',signal:AbortSignal.timeout(10000)});}catch(e){if(e instanceof EvidenceFailure)throw new EvidenceFailure(e.code,'RPC request failed');throw Error('RPC request failed');}checkHTTP(res,'RPC');let raw;try{raw=await res.text();}catch{throw Error('RPC response read failed');}if(raw.includes(key))throw Error('Credential detected in response');return {raw,receivedAt:now(),sha256:createHash('sha256').update(raw).digest('hex')};};
  const [rpc,market]=await Promise.all([rpcTask(),analystToken(mint,{key,fetchImpl,now})]);
  const r=rpcObservation(parseResponse(rpc.raw),mint,rpc.receivedAt),g=market.observation,t=now();
  const x={capturedAt:new Date(t).toISOString(),r,g,result:evaluate(r,g,t),raw:{rpc,gecko:market.evidence}};
  if(JSON.stringify(x).includes(key))throw Error('Credential detected in receipt');
  const checked=verify(x);if(!checked.ok)throw Error('Receipt replay failed');
  return x;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{const x=await captureAnalyst(process.argv[2]??'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');const file='receipt-'+Date.now()+'-analyst.json';await writeFile(file,JSON.stringify(x,null,2),{flag:'wx'});console.log(JSON.stringify({file,source:x.g.source,result:x.result,replay:verify(x)}));}catch(e){console.error('Analyst capture failed. Check credential configuration and provider availability.');process.exitCode=1;}
}
