import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {verify} from './replay.mjs';
import {verifyMint} from './mint-evidence.mjs';
import {verifyPools} from './pool-evidence.mjs';
import {validMint} from './live-capture.mjs';
import {isDeepStrictEqual as eq} from 'node:util';
import {failureCodes} from './provider-budget.mjs';
const check=(v,m)=>{if(!v)throw Error(m)};
export function verifyBundle(input){
 try{
 const receipt=input?.receipt??input;
 check(verify(receipt).ok,'Supply replay failed');
 check(validMint(receipt.r.mint),'Invalid mint');
 check([receipt.r,receipt.g].every(x=>Number.isInteger(x.decimals)&&x.decimals>=0&&x.decimals<=255&&/^\d{1,80}$/.test(x.amount)),'Invalid supply quantities');
 check(['unverified_comparability','not_comparable'].includes(receipt.result.status),'Unsupported assessment');
 const c=input?.receipt?input.context:null;
 let context;
 if(c!=null){
   check(c.mint===receipt.r.mint,'Context mint mismatch');
   const read=(x,fn)=>{check(x&&['captured','unavailable'].includes(x.status),'Invalid context status');if(x.status==='unavailable'){check(!('receipt' in x),'Unexpected unavailable receipt');check(x.reason===undefined||failureCodes.includes(x.reason),'Invalid unavailable reason');return {status:'unavailable',...(x.reason!==undefined?{reason:x.reason}:{})};}check(x.receipt?.mint===receipt.r.mint&&(x.receipt.synthetic===true)===(receipt.synthetic===true)&&fn(x.receipt),'Context replay failed');return {status:'captured',receipt:x.receipt};};
   const mintEvidence=read(c.mintEvidence,verifyMint),poolEvidence=read(c.poolEvidence,verifyPools);
   const alignment=mintEvidence.status==='captured'?(mintEvidence.receipt.result.account.slot===receipt.r.slot&&mintEvidence.receipt.result.supply.slot===receipt.r.slot?'same_rpc_slot':'not_established'):'unavailable';
   context={mint:receipt.r.mint,mintEvidence,poolEvidence,alignment,conclusion:'cause_unresolved'};
   check(eq(c,context),'Context summary mismatch');
 }
 return {ok:true,entry:{receipt,...(context?{context}:{})}};
 }catch(e){return {ok:false,error:e.message};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const x=verifyBundle(JSON.parse(await readFile(process.argv[2],'utf8')));
 console.log(JSON.stringify(x.ok?{ok:true,mint:x.entry.receipt.r.mint,context:Boolean(x.entry.context)}:{ok:false,error:x.error}));if(!x.ok)process.exitCode=1;
}
