import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {analyzeCohort} from './analyst-cohort-report.mjs';
import {captureMint} from './live-context.mjs';
import {verifyMint} from './mint-evidence.mjs';
import {verifyBundle} from './bundle.mjs';
import {createBudgetFetch,failureCode} from './provider-budget.mjs';
export function compareRpc(before,after){
 if(before.mint!==after.mint||before.decimals!==after.decimals||after.slot<before.slot)return 'not_comparable';
 if(before.slot===after.slot&&before.amount!==after.amount)return 'same_slot_difference';
 return before.amount===after.amount?'equal_at_observed_slots':BigInt(after.amount)<BigInt(before.amount)?'lower_at_later_slot':'higher_at_later_slot';
}
export async function investigate(dir,{fetchImpl=createBudgetFetch(),mintCapture=captureMint,now=Date.now}={}){
 const report=await analyzeCohort(dir);
 const discovery=JSON.parse(await readFile(join(dir,'discovery.json'),'utf8'));
 const cases=report.magnitude.cases.slice(0,3);
 const rows=[];
 let stopped=false;
 for(const c of cases){
  const selection=discovery.result.selected[Number(c.caseId.slice(1))-1];
  const original=JSON.parse(await readFile(join(dir,selection.mint+'-bundle.json'),'utf8'));
  const v=verifyBundle(original);
  if(!v.ok||v.entry.receipt.r.mint!==selection.mint)throw Error('Baseline invalid');
  const row={caseId:c.caseId,group:c.group,baseline:v.entry.receipt,baselineContext:v.entry.context??null,status:'not_attempted'};
  if(!stopped){
   try{
    const evidence=await mintCapture(selection.mint,{fetchImpl,now});
    if(!verifyMint(evidence)||evidence.mint!==selection.mint)throw Error('Invalid follow-up');
    Object.assign(row,{status:'captured',evidence,comparison:compareRpc(row.baseline.r,evidence.result.supply)});
   }catch(e){row.status='unavailable';row.reason=failureCode(e);if(['rate_limited','request_budget_exhausted'].includes(row.reason))stopped=true;}
  }
  rows.push(row);
 }
 return {protocol:'mem-rpc-followup-v1',scope:'exploratory first three >10x cases in frozen selection order; not a repeat Analyst observation',baselineDiscovery:report.capturedAt,rows};
}
export function summarize(result){
 return result.rows.map(r=>({caseId:r.caseId,status:r.status,...(r.status==='captured'?{program:r.evidence.result.account.program.startsWith('Tokenz')?'Token-2022':'SPL Token',mintAuthorityPresent:r.evidence.result.account.mintAuthority!==null,freezeAuthorityPresent:r.evidence.result.account.freezeAuthority!==null,extensions:r.evidence.result.account.extensions??[],internalAssessment:r.evidence.result.assessment.status,baselineToNewRpc:r.comparison,slotGap:r.evidence.result.supply.slot-r.baseline.r.slot}:r.reason?{reason:r.reason}:{})}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{if(process.argv.length!==4||!/^qa-local[/\\]P83_RPC_FOLLOWUP_[0-9]+\.json$/.test(process.argv[3]))throw Error('Local private output required');const r=await investigate(process.argv[2]);await writeFile(process.argv[3],JSON.stringify(r,null,2),{flag:'wx'});console.log(JSON.stringify(summarize(r),null,2));}
 catch{console.error('Follow-up refused or unavailable');process.exitCode=1;}
}
