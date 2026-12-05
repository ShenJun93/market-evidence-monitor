import {verify} from './replay.mjs';
export const historyFixtures=['synthetic-supply-a1.json','synthetic-supply-a2.json','synthetic-supply-a3.json'];
export function analyzeHistory(receipts){
 if(!Array.isArray(receipts)||!receipts.length)throw Error('No history receipts');
 const seen=new Set(),rows=[];let identity=null;
 for(const x of receipts){
   if(!verify(x).ok)throw Error('Invalid history receipt');
   if(x.result.status!=='unverified_comparability')throw Error('Unsupported supply semantics');
   const id=JSON.stringify([x.r.network,x.r.mint,x.r.source,x.g.source,x.r.decimals,x.g.decimals]);
   if(identity!==null&&identity!==id)throw Error('Mixed identity, source or decimals');identity=id;
   const time=Date.parse(x.capturedAt);
   if(seen.has(time))throw Error('Duplicate capture time');seen.add(time);
   rows.push({capturedAt:x.capturedAt,time,slot:x.r.slot,rpcAtomic:x.r.amount,reportedAtomic:x.g.amount,deltaAtomic:x.result.deltaAtomic,decimals:x.result.decimals});
 }
 rows.sort((a,b)=>a.time-b.time);
 for(let i=1;i<rows.length;i++)if(rows[i].slot<rows[i-1].slot)throw Error('Finalized slot regression');
 const first=rows[0],last=rows.at(-1),sign=x=>BigInt(x)>0n?1:BigInt(x)<0n?-1:0;
 let reversals=0,previous=0;for(const row of rows){const s=sign(row.deltaAtomic);if(s&&previous&&s!==previous)reversals++;if(s)previous=s;}
 return {mint:receipts[0].r.mint,source:receipts[0].g.source,scope:'discrete_retrieval_observations_not_source_update_history',sourceUpdateTime:'unknown',rows,spanMs:last.time-first.time,deltaChangeAtomic:(BigInt(last.deltaAtomic)-BigInt(first.deltaAtomic)).toString(),signReversals:reversals};
}
const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(value,decimals){const v=BigInt(value),s=(v<0n?-v:v).toString().padStart(decimals+1,'0'),i=s.length-decimals;return (v<0n?'-':'')+s.slice(0,i).replace(/\B(?=(\d{3})+(?!\d))/g,',')+(decimals?'.'+s.slice(i):'');}
export function historySection(receipts){
 if(!receipts)return '';
 let x;try{x=analyzeHistory(receipts);}catch(err){return '<section id="history"><h2>History evidence rejected</h2><p>'+e(err.message)+'</p></section>';}
 const rows=x.rows.map(r=>'<tr><td>'+e(r.capturedAt)+'</td><td>'+e(r.slot)+'</td><td>'+e(fmt(r.rpcAtomic,receipts[0].r.decimals))+'</td><td>'+e(fmt(r.reportedAtomic,receipts[0].g.decimals))+'</td><td>'+e(fmt(r.deltaAtomic,r.decimals))+'</td></tr>').join('');
 return '<section id="history"><h2>Supply observation history</h2><p class="mint">'+e(x.mint)+'</p><p>'+e(x.source)+' · '+x.rows.length+' discrete captures · '+x.signReversals+' observed sign reversal(s). Source update time unknown. No interpolation or causal attribution.</p><div class="table-scroll" tabindex="0" role="region" aria-label="Supply observation history"><table><thead><tr><th scope="col">Capture UTC</th><th scope="col">Finalized slot</th><th scope="col">RPC mint supply</th><th scope="col">Reported supply</th><th scope="col">RPC minus reported</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>Each observation passed local receipt replay. The values do not establish that the two supply methodologies are equivalent.</p></section>';
}
