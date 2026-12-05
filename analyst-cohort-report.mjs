import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as eq} from 'node:util';
import {verifyDiscovery} from './analyst-discovery.mjs';
import {planWaves} from './analyst-cohort.mjs';
import {verifyBundle} from './bundle.mjs';
import {failureCodes} from './provider-budget.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
const tally=rows=>({selected:rows.length,captured:rows.filter(r=>r.status==='captured').length,failed:rows.filter(r=>r.status==='failed').length,notAttempted:rows.filter(r=>r.status==='not_attempted').length,contextPlanned:rows.filter(r=>r.context).length});
const count=(rows,key)=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[String(k),rows.filter(r=>r[key]===k).length]));
export function magnitude(receipt){
 if(receipt.result.status!=='unverified_comparability'||!['match','difference'].includes(receipt.result.observedComparison))return {direction:'not_assessed',band:'not_assessed'};
 const d=Math.max(receipt.r.decimals,receipt.g.decimals);
 const r=BigInt(receipt.r.amount)*10n**BigInt(d-receipt.r.decimals),g=BigInt(receipt.g.amount)*10n**BigInt(d-receipt.g.decimals);
 const direction=g===r?'equal':g>r?'analyst_higher':'rpc_higher',delta=g>=r?g-r:r-g;
 const band=r===0n?'zero_rpc_baseline':delta===0n?'equal':delta*100n<r?'under_1pct':delta*10n<r?'1_to_under_10pct':delta<r?'10_to_under_100pct':'100pct_or_more';
 return {direction,band,analystOver10x:r>0n&&g>10n*r,decimalsEqual:receipt.r.decimals===receipt.g.decimals};
}
export async function analyzeCohort(dir){
 const read=async name=>JSON.parse(await readFile(join(dir,name),'utf8'));
 const discovery=await read('discovery.json');
 check(verifyDiscovery(discovery),'Discovery replay failed');
 const waves=planWaves(discovery.result.selected);
 const plan=await read('plan.json');
 check(eq(plan,{protocol:discovery.result.protocol,waves,contextPolicy:'First two selected mints in each band; public liquidity context, not Analyst',noReplacement:true}),'Frozen plan mismatch');
 const items=waves.flat(),rows=[],expected=new Set(['discovery.json','plan.json','summary.json']);
 let stopped=false;const observations=[];
 for(const [i,item] of items.entries()){
  const file='row-'+(i+1)+'.json';expected.add(file);
  const row=await read(file);
  check(['captured','failed','not_attempted'].includes(row.status),'Invalid row status');
  check(stopped?row.status==='not_attempted':row.status!=='not_attempted','Invalid stop sequence');
  let derived={...item,status:row.status};
  if(row.status==='captured'){
   const name=item.mint+'-bundle.json';expected.add(name);
   const bundle=await read(name),v=verifyBundle(bundle);
   check(v.ok,'Bundle replay failed');
   const {receipt,context}=v.entry;
   check(receipt.r.mint===item.mint&&receipt.g.source==='coingecko_analyst'&&receipt.synthetic!==true&&Boolean(context)===item.context,'Bundle scope mismatch');
   observations.push({caseId:'C'+String(i+1).padStart(2,'0'),group:item.group,...magnitude(receipt),contextPlanned:item.context,alignment:context?.alignment??null});
   Object.assign(derived,{assessment:receipt.result.status,comparison:receipt.result.observedComparison??null,mintStatus:context?.mintEvidence.status??'not_planned',poolStatus:context?.poolEvidence.status??'not_planned',alignment:context?.alignment??null});
  }else if(row.status==='failed'){
   check(failureCodes.includes(row.reason),'Invalid failure reason');
   derived.reason=row.reason;
   if(['rate_limited','request_budget_exhausted'].includes(row.reason))stopped=true;
  }
  check(eq(row,derived),'Row replay mismatch');rows.push(derived);
 }
 const summary=await read('summary.json');
 check(eq(summary,{...tally(rows),rows}),'Summary mismatch');
 check(eq((await readdir(dir)).sort(),[...expected].sort()),'Unexpected or missing cohort files');
 const groupReport=group=>{
  const all=rows.filter(r=>r.group===group),captured=all.filter(r=>r.status==='captured'),context=captured.filter(r=>r.context);
  return {...tally(all),captureAssessments:count(captured,'assessment'),observedComparisons:count(captured,'comparison'),failureReasons:count(all.filter(r=>r.status==='failed'),'reason'),contextCapturedSupply:context.length,mintEvidence:count(context,'mintStatus'),poolEvidence:count(context,'poolStatus'),alignment:count(context,'alignment')};
 };
 return {capturedAt:discovery.capturedAt,protocol:discovery.result.protocol,magnitude:{directions:count(observations,'direction'),bands:count(observations,'band'),analystOver10x:observations.filter(x=>x.analystOver10x).length,decimalsEqual:observations.filter(x=>x.decimalsEqual).length,cases:observations.filter(x=>x.analystOver10x)},scope:'private local research; ranked convenience sample; replay checks consistency, not authenticity',discoveryStats:discovery.result.stats,total:tally(rows),groups:{A:groupReport('A'),B:groupReport('B')},caveats:['No inference of provider error from observed differences or equality.','No population-wide inference; pool reserve is not token-wide liquidity.','Failed/not-attempted rows are not verified observations; failure reasons are self-reported.','Context applies only to preselected mints; no independent source authentication.','Do not publish actual-data aggregates without rights review.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{if(process.argv.length!==3)throw Error('One cohort directory required');console.log(JSON.stringify(await analyzeCohort(process.argv[2]),null,2));}
 catch{console.error('Cohort report refused: incomplete or inconsistent local evidence.');process.exitCode=1;}
}
