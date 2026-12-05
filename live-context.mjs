import {createHash} from 'node:crypto';
import {validMint} from './live-capture.mjs';
import {requests,derive,verifyMint} from './mint-evidence.mjs';
import {analyzePools,verifyPools} from './pool-evidence.mjs';
import {verify} from './replay.mjs';import {checkHTTP,failureCode} from './provider-budget.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const endpoint='https://api.mainnet-beta.solana.com';
export async function captureMint(mint,{fetchImpl=fetch,now=Date.now}={}){
 if(!validMint(mint))throw Error('Invalid mint');
 const request=requests(mint),res=await fetchImpl(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(12000)});
 checkHTTP(res,'Mint upstream');
 const raw=await res.text(),receivedAt=now(),x={source:'solana_rpc',endpoint,mint,request,receivedAt,capturedAt:new Date(receivedAt).toISOString(),raw,sha256:hash(raw),result:derive(JSON.parse(raw),mint,receivedAt)};
 if(!verifyMint(x))throw Error('Mint replay failed');return x;
}
export async function capturePools(mint,{fetchImpl=fetch,now=Date.now}={}){
 if(!validMint(mint))throw Error('Invalid mint');
 const url='https://api.geckoterminal.com/api/v2/networks/solana/tokens/'+mint+'/pools?page=1',res=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(12000)});
 checkHTTP(res,'Pool upstream');
 const raw=await res.text(),x={source:'geckoterminal_public',mint,page:1,url,capturedAt:new Date(now()).toISOString(),raw,sha256:hash(raw),result:analyzePools(JSON.parse(raw),mint)};
 if(!verifyPools(x))throw Error('Pool replay failed');return x;
}
export async function captureContext(receipt,{mintCapture=captureMint,poolCapture=capturePools}={}){
 if(!verify(receipt).ok)throw Error('Invalid supply receipt');
 const mint=receipt.r.mint;
 const checked=async(fn,verifier)=>{try{const x=await fn(mint);if(x.mint!==mint||!verifier(x))throw Error('Invalid context');return {status:'captured',receipt:x};}catch(e){return {status:'unavailable',reason:failureCode(e)};}};
 const [mintEvidence,poolEvidence]=await Promise.all([checked(mintCapture,verifyMint),checked(poolCapture,verifyPools)]);
 const alignment=mintEvidence.status==='captured'?(mintEvidence.receipt.result.account.slot===receipt.r.slot&&mintEvidence.receipt.result.supply.slot===receipt.r.slot?'same_rpc_slot':'not_established'):'unavailable';
 return {mint,mintEvidence,poolEvidence,alignment,conclusion:'cause_unresolved'};
}
