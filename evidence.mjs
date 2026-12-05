export function compareSupply(a,b,{maxAgeMs=300000,now=Date.now()}={}) {
  if(!a || !b) return {status:'unavailable'};
  if(a.mint!==b.mint || a.network!==b.network) return {status:'identity_mismatch'};
  if(a.kind!=='mint_total_supply' || b.kind!=='mint_total_supply') return {status:'not_comparable'};
  if(![a,b].every(x=>typeof x.amount==='string' && /^\d+$/.test(x.amount) && Number.isInteger(x.decimals) && x.decimals>=0 && x.decimals<=255 && Number.isFinite(x.observedAt))) return {status:'invalid'};
  if([a,b].some(x=>x.observedAt>now || now-x.observedAt>maxAgeMs)) return {status:'stale_or_future'};
  const d=Math.max(a.decimals,b.decimals);
  const x=BigInt(a.amount)*10n**BigInt(d-a.decimals), y=BigInt(b.amount)*10n**BigInt(d-b.decimals);
  return {status:x===y?'match':'difference',deltaAtomic:(x-y).toString(),decimals:d};
}
