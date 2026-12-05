import {createHash} from 'node:crypto';
import {isDeepStrictEqual as eq} from 'node:util';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {rpcObservation,atomic} from './pipeline.mjs';
import {NATIVE} from './replay.mjs';import {EvidenceFailure} from './provider-budget.mjs';
const endpoint='https://api.mainnet-beta.solana.com';
const address=s=>typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const program='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const program2022='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const hash=s=>createHash('sha256').update(s).digest('hex');
export function parseMint(raw,mint){
 const slot=raw?.result?.context?.slot,v=raw?.result?.value,p=v?.data?.parsed,i=p?.info;
 if(!v)throw new EvidenceFailure('invalid_response','Missing mint account');
 if(![program,program2022].includes(v.owner))throw new EvidenceFailure('unsupported_program','Unsupported or invalid SPL mint account');
 const is2022=v.owner===program2022;
 if(!address(mint)||!Number.isSafeInteger(slot)||slot<0||v.executable!==false||v.data?.program!==(is2022?'spl-token-2022':'spl-token')||p?.type!=='mint'||i?.isInitialized!==true)throw new EvidenceFailure('invalid_response','Unsupported or invalid SPL mint account');
 const extensions=i.extensions??[];
 if(!Array.isArray(extensions)||extensions.some(e=>!e||!['metadataPointer','tokenMetadata'].includes(e.extension))||(!is2022&&extensions.length))throw new EvidenceFailure('unsupported_extensions','Unsupported mint extensions');
 if(!Number.isInteger(i.decimals)||i.decimals<0||i.decimals>255||![i.mintAuthority,i.freezeAuthority].every(a=>a===null||address(a)))throw Error('Invalid mint metadata');
 return {mint,slot,program:v.owner,...(is2022?{extensions:extensions.map(e=>e.extension)}:{}),decimals:i.decimals,amount:atomic(i.supply),mintAuthority:i.mintAuthority,freezeAuthority:i.freezeAuthority};
}
export function evaluateMint(a,b){
 if(a.mint!==b.mint)return {status:'identity_mismatch'};
 if(a.mint===NATIVE)return {status:'native_mint_excluded'};
 if(a.slot!==b.slot)return {status:'different_slots',accountSlot:a.slot,supplySlot:b.slot};
 return {status:a.amount===b.amount&&a.decimals===b.decimals?'same_slot_consistent':'same_slot_difference',slot:a.slot};
}
export function requests(mint){return [{jsonrpc:'2.0',id:1,method:'getAccountInfo',params:[mint,{encoding:'jsonParsed',commitment:'finalized'}]},{jsonrpc:'2.0',id:2,method:'getTokenSupply',params:[mint,{commitment:'finalized'}]}];}
export function derive(raw,mint,receivedAt){
 if(Array.isArray(raw)&&raw.some(x=>x?.error?.code===429))throw new EvidenceFailure('rate_limited','RPC batch rate limited');
 if(!Array.isArray(raw)||raw.length!==2||raw.filter(x=>x.id===1).length!==1||raw.filter(x=>x.id===2).length!==1)throw Error('Invalid RPC batch');
 const account=parseMint(raw.find(x=>x.id===1),mint),supply=rpcObservation(raw.find(x=>x.id===2),mint,receivedAt);
 if(!Number.isInteger(supply.decimals)||supply.decimals<0||supply.decimals>255)throw Error('Invalid supply decimals');
 return {account,supply,assessment:evaluateMint(account,supply)};
}
export function verifyMint(x){try{
 if(x.source!=='solana_rpc'||x.endpoint!==endpoint||!address(x.mint)||!eq(x.request,requests(x.mint))||!Number.isSafeInteger(x.receivedAt)||!Number.isFinite(Date.parse(x.capturedAt))||x.receivedAt>Date.parse(x.capturedAt)||hash(x.raw)!==x.sha256)return false;
 return eq(derive(JSON.parse(x.raw),x.mint,x.receivedAt),x.result);
 }catch{return false;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const mint=process.argv[2]??'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
 if(!address(mint))throw Error('Invalid mint');
 const request=requests(mint),res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('RPC HTTP '+res.status);
 const raw=await res.text(),receivedAt=Date.now(),result=derive(JSON.parse(raw),mint,receivedAt),x={source:'solana_rpc',endpoint,mint,request,receivedAt,capturedAt:new Date().toISOString(),raw,sha256:hash(raw),result};
 if(!verifyMint(x))throw Error('Mint replay failed');
 const file='receipt-'+Date.now()+'-mint.json';await writeFile(file,JSON.stringify(x,null,2),{flag:'wx'});console.log(JSON.stringify({file,replay:true,...result},null,2));
}
