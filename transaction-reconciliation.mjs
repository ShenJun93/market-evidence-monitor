import {createHash} from 'node:crypto';
import {isDeepStrictEqual as eq} from 'node:util';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {verify,NATIVE} from './replay.mjs';
import {verifyMint} from './mint-evidence.mjs';
import {validMint} from './live-capture.mjs';
const endpoint='https://api.mainnet-beta.solana.com';
const program='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const scope='bounded mint-address indexed history; positive events only; no completeness or causality guarantee';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const atomic=s=>typeof s==='string'&&/^\d{1,20}$/.test(s)&&BigInt(s)<=18446744073709551615n;
const signature=s=>typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(s);
function result(record,method,params,id){
 check(record?.httpStatus===200&&Number.isFinite(Date.parse(record.receivedAt))&&typeof record.raw==='string'&&Buffer.byteLength(record.raw)<=8388608,'Invalid RPC record');
 check(eq(record.request,{jsonrpc:'2.0',id,method,params}),'Request mismatch');
 check(createHash('sha256').update(record.raw).digest('hex')===record.sha256,'Record hash mismatch');
 const x=JSON.parse(record.raw);
 check(x.jsonrpc==='2.0'&&x.id===id&&!x.error&&'result' in x,'Invalid RPC result');
 return x.result;
}
export function deriveReconciliation(before,after,records){
 const {mint,slot:start}=before,end=after.slot;
 check(validMint(mint)&&mint!==NATIVE&&mint===after.mint&&before.decimals===after.decimals&&Number.isInteger(before.decimals)&&before.decimals>=0&&before.decimals<=255,'Incompatible supply observations');
 check(Number.isSafeInteger(start)&&start>=0&&Number.isSafeInteger(end)&&end>start&&atomic(before.amount)&&atomic(after.amount),'Invalid supply interval');
 check(Array.isArray(records)&&records.length>=1&&records.length<=8,'Invalid history budget');
 const expected=BigInt(before.amount)-BigInt(after.amount);
 const sigs=result(records[0],'getSignaturesForAddress',[mint,{limit:1000,commitment:'finalized'}],1);
 check(Array.isArray(sigs)&&sigs.length<=1000&&sigs.every(s=>Number.isSafeInteger(s.slot)&&s.slot>=0&&signature(s.signature)&&'err' in s),'Invalid signature list');
 check(new Set(sigs.map(s=>s.signature)).size===sigs.length&&sigs.every((s,i)=>i===0||s.slot<=sigs[i-1].slot),'Duplicate or unsorted signatures');
 const oldestSlot=sigs.at(-1)?.slot??null,completePage=oldestSlot!==null&&oldestSlot<=start;
 const candidates=sigs.filter(s=>s.slot>start&&s.slot<=end&&s.err===null);
 check(records.length===1+Math.min(candidates.length,7),'Incomplete or excess transaction records');
 let burn=0n,minted=0n,unparsed=0;const rows=[];
 for(const [i,s] of candidates.slice(0,7).entries()){
  const x=result(records[i+1],'getTransaction',[s.signature,{encoding:'jsonParsed',commitment:'finalized',maxSupportedTransactionVersion:1}],i+2);
  check(x&&x.slot===s.slot&&x.meta?.err===null&&x.transaction?.signatures?.includes(s.signature),'Transaction identity or success mismatch');
  const outer=x.transaction.message.instructions,inner=x.meta.innerInstructions;
  check(Array.isArray(outer)&&(inner===null||Array.isArray(inner)&&inner.every(g=>Array.isArray(g.instructions))),'Invalid instruction shape');
  const events=[];
  for(const ins of [...outer,...(inner??[]).flatMap(g=>g.instructions)]){
   if(ins?.programId!==program)continue;
   if(!ins.parsed){unparsed++;continue;}
   const p=ins.parsed;
   if(p.info?.mint!==mint||!['burn','burnChecked','mintTo','mintToChecked'].includes(p.type))continue;
   const amount=p.info.amount??p.info.tokenAmount?.amount;
   check(atomic(amount),'Invalid token amount');
   if(p.type.endsWith('Checked'))check(p.info.tokenAmount?.decimals===before.decimals,'Instruction decimals mismatch');
   events.push({type:p.type,amount});if(p.type.startsWith('burn'))burn+=BigInt(amount);else minted+=BigInt(amount);
  }
  rows.push({signature:s.signature,slot:s.slot,events,innerInstructionsAvailable:Array.isArray(inner)});
 }
 const summary={start,end,expectedReductionAtomic:String(expected),oldestSlot,completePage,candidateCount:candidates.length,inspected:rows.length,burnAtomic:String(burn),mintedAtomic:String(minted),netBurnAtomic:String(burn-minted),netMatchesObservedReduction:burn-minted===expected,unparsedTokenInstructions:unparsed,stopReason:null,scope};
 const coverage=completePage&&rows.length===candidates.length&&unparsed===0&&rows.every(r=>r.innerInstructionsAvailable);
 const assessment=coverage&&summary.netMatchesObservedReduction&&expected>0n&&burn>0n?'observed_reduction_reconciled':coverage?'bounded_scan_no_exact_reduction_match':'incomplete_scan';
 return {rows,summary,assessment};
}
export function verifyReconciliation(baseline,followup,history){
 try{
  check(verify(baseline).ok&&verifyMint(followup),'Supply evidence replay failed');
  check(baseline.synthetic!==true&&followup.synthetic!==true&&followup.result.account.program===program,'Only actual-labelled original SPL Token receipts supported');
  check(Date.parse(followup.capturedAt)>Date.parse(baseline.capturedAt)&&followup.result.assessment.status==='same_slot_consistent','Later same-slot mint evidence required');
  check(history?.endpoint===endpoint,'RPC endpoint mismatch');
  const derived=deriveReconciliation(baseline.r,followup.result.supply,history.records);
  check(eq(history.rows,derived.rows)&&eq(history.summary,derived.summary),'History replay mismatch');
  return {ok:true,assessment:derived.assessment,summary:derived.summary};
 }catch(e){return {ok:false,reason:e.message};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [,,followupPath,caseId,historyPath]=process.argv;
  const followup=JSON.parse(await readFile(followupPath,'utf8')).rows.find(r=>r.caseId===caseId);
  const history=JSON.parse(await readFile(historyPath,'utf8'));
  const v=verifyReconciliation(followup.baseline,followup.evidence,history);
  console.log(JSON.stringify(v,null,2));if(!v.ok)process.exitCode=1;
 }catch{console.error('Reconciliation input refused');process.exitCode=1;}
}
