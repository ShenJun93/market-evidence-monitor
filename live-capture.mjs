import {createHash} from 'node:crypto';
import {rpcObservation,geckoObservation} from './pipeline.mjs';
import {evaluate,verify} from './replay.mjs';import {checkHTTP} from './provider-budget.mjs';
export function validMint(mint){
 if(typeof mint!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint))return false;
 const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=0n;for(const c of mint)n=n*58n+BigInt(alphabet.indexOf(c));
 let bytes=0;while(n){bytes++;n>>=8n;}
 return bytes+mint.match(/^1*/)[0].length===32;
}
export async function capturePublic(mint,{fetchImpl=fetch,now=Date.now}={}){
 if(!validMint(mint))throw Error('Invalid Solana mint');
 async function read(url,options={}){const res=await fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});checkHTTP(res,'Upstream');const raw=await res.text();return {raw,receivedAt:now(),sha256:createHash('sha256').update(raw).digest('hex')};}
 const [rpc,gecko]=await Promise.all([read('https://api.mainnet-beta.solana.com',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTokenSupply',params:[mint,{commitment:'finalized'}]})}),read('https://api.geckoterminal.com/api/v2/networks/solana/tokens/'+mint)]);
 const r=rpcObservation(JSON.parse(rpc.raw),mint,rpc.receivedAt),g=geckoObservation(JSON.parse(gecko.raw),mint,gecko.receivedAt),t=now();
 const result=evaluate(r,g,t);
 if(!['unverified_comparability','not_comparable'].includes(result.status))throw Error('Invalid or stale observations');
 const x={capturedAt:new Date(t).toISOString(),r,g,result,raw:{rpc,gecko}};
 if(!verify(x).ok)throw Error('Receipt replay failed');return x;
}
