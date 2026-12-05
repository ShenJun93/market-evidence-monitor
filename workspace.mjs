export function comparable(a,b){
 return Boolean(a&&b&&(a.synthetic===true)===(b.synthetic===true)&&a.r.mint===b.r.mint&&a.r.network===b.r.network&&a.g.source===b.g.source&&a.r.decimals===b.r.decimals&&a.g.decimals===b.g.decimals&&a.result.status==='unverified_comparability'&&b.result.status==='unverified_comparability'&&a.result.decimals===b.result.decimals);
}
export function compareCaptures(a,b){
 if(!comparable(a,b))return null;
 const elapsedMs=Date.parse(b.capturedAt)-Date.parse(a.capturedAt),decimals=b.result.decimals;
 if(!Number.isFinite(elapsedMs)||elapsedMs<=0||!Number.isSafeInteger(a.r.slot)||!Number.isSafeInteger(b.r.slot)||b.r.slot<a.r.slot)return null;
 const normalized=x=>BigInt(x.amount)*10n**BigInt(decimals-x.decimals);
 const rpcChange=normalized(b.r)-normalized(a.r),marketChange=normalized(b.g)-normalized(a.g);
 const change=BigInt(b.result.deltaAtomic)-BigInt(a.result.deltaAtomic);
 if(rpcChange-marketChange!==change)return null;
 return {change:change.toString(),decimals,elapsedMs,rpcChange:rpcChange.toString(),marketChange:marketChange.toString()};
}
export function addCapture(entries,x,limit=12){
 if(!Number.isInteger(limit)||limit<1)throw Error('Invalid history limit');
 return [...entries,x].slice(-limit);
}
export function insertObservation(entries,x,limit=12){
 const id=v=>JSON.stringify([v.receipt.synthetic===true,v.receipt.r.mint,v.receipt.g.source,v.receipt.capturedAt,v.receipt.raw.rpc.sha256,v.receipt.raw.gecko.sha256]);
 const key=id(x),prior=entries.find(v=>id(v)===key);
 if(prior)return {entries,selected:prior,duplicate:true};
 const ordered=[...entries,x].sort((a,b)=>Date.parse(a.receipt.capturedAt)-Date.parse(b.receipt.capturedAt)).slice(-limit);
 return {entries:ordered,selected:ordered.includes(x)?x:ordered[0],duplicate:false};
}
export function historyBars(entries,selected){
 const rows=entries.filter(x=>comparable(x.receipt,selected.receipt)).sort((a,b)=>Date.parse(a.receipt.capturedAt)-Date.parse(b.receipt.capturedAt));
 const abs=v=>v<0n?-v:v;
 const max=rows.reduce((m,x)=>{const v=abs(BigInt(x.receipt.result.deltaAtomic));return v>m?v:m;},0n);
 return rows.map(x=>{const v=BigInt(x.receipt.result.deltaAtomic);return {entry:x,value:v.toString(),negative:v<0n,width:max?Number(abs(v)*10000n/max)/100:0};});
}
