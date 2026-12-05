import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {captureDiscovery,verifyDiscovery} from './analyst-discovery.mjs';
import {captureAnalyst} from './analyst-capture.mjs';
import {captureContext,captureMint,capturePools} from './live-context.mjs';
import {verifyBundle} from './bundle.mjs';
import {createBudgetFetch,failureCode} from './provider-budget.mjs';
export function planWaves(selected){
 const counts={A:0,B:0},waves=[];let wave=[],units=0;
 for(const x of selected){
  const context=++counts[x.group]<=2,cost=context?3:1;
  if(wave.length===4||units+cost>8){waves.push(wave);wave=[];units=0;}
  wave.push({mint:x.mint,group:x.group,context});units+=cost;
 }
 if(wave.length)waves.push(wave);
 return waves;
}
export async function runCohort({key=process.env.COINGECKO_API_KEY,fetchImpl=createBudgetFetch(),pause=()=>new Promise(r=>setTimeout(r,61000)),root='qa-local',now=Date.now,progress=()=>{}}={}){
 if(typeof key!=='string'||!key.trim())throw Error('Analyst key required');
 const discovery=await captureDiscovery({key,fetchImpl,now});
 if(!verifyDiscovery(discovery))throw Error('Discovery replay failed');
 const dir=join(root,'analyst-cohort-'+now());
 await mkdir(root,{recursive:true});await mkdir(dir);
 const save=async(file,value)=>{const s=JSON.stringify(value,null,2);if(s.includes(key))throw Error('Credential detected in artifact');await writeFile(join(dir,file),s,{flag:'wx'});};
 await save('discovery.json',discovery);
 const waves=planWaves(discovery.result.selected);
 await save('plan.json',{protocol:discovery.result.protocol,waves,contextPolicy:'First two selected mints in each band; public liquidity context, not Analyst',noReplacement:true});
 let stopped=false,rows=[];
 for(const [i,wave] of waves.entries()){
  if(i>0&&!stopped)await pause();
  for(const item of wave){
   const row={...item,status:'not_attempted'};
   if(!stopped){
    try{
     const receipt=await captureAnalyst(item.mint,{key,fetchImpl,now});
     const context=item.context?await captureContext(receipt,{mintCapture:m=>captureMint(m,{fetchImpl,now}),poolCapture:m=>capturePools(m,{fetchImpl,now})}):undefined;
     const bundle={receipt,...(context?{context}:{})};
     if(receipt.g.source!=='coingecko_analyst'||receipt.r.mint!==item.mint||!verifyBundle(bundle).ok)throw Error('Bundle replay failed');
     await save(item.mint+'-bundle.json',bundle);
     Object.assign(row,{status:'captured',assessment:receipt.result.status,comparison:receipt.result.observedComparison??null,mintStatus:context?.mintEvidence.status??'not_planned',poolStatus:context?.poolEvidence.status??'not_planned',alignment:context?.alignment??null});
    }catch(e){row.status='failed';row.reason=failureCode(e);if(['rate_limited','request_budget_exhausted'].includes(row.reason))stopped=true;}
   }
   rows.push(row);await save('row-'+rows.length+'.json',row);
   progress({completed:rows.length,planned:discovery.result.selected.length,status:row.status});
  }
 }
 const result={selected:rows.length,captured:rows.filter(x=>x.status==='captured').length,failed:rows.filter(x=>x.status==='failed').length,notAttempted:rows.filter(x=>x.status==='not_attempted').length,contextPlanned:rows.filter(x=>x.context).length,rows};
 await save('summary.json',result);
 return {directory:dir,selected:result.selected,captured:result.captured,failed:result.failed,notAttempted:result.notAttempted,contextPlanned:result.contextPlanned};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const r=await runCohort({progress:x=>console.log(JSON.stringify(x))});console.log(JSON.stringify(r));}
 catch{console.error('Cohort stopped. Check Analyst entitlement and connectivity; no automatic retries.');process.exitCode=1;}
}
