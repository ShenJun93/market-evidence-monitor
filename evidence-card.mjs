import {verifyBundle} from './bundle.mjs';
function decimal(value,d){
 const n=BigInt(value),s=(n<0n?-n:n).toString().padStart(d+1,'0');
 return (n<0n?'-':'')+(d?s.slice(0,-d)+'.'+s.slice(-d):s);
}
export function evidenceCard(input){
 const checked=verifyBundle(input);
 if(!checked.ok)throw Error('Evidence replay failed');
 const {receipt:r,context:c}=checked.entry;
 const synthetic=r.synthetic===true;
 const source=r.g.source==='coingecko_analyst'?'Powered by CoinGecko API (Analyst on-chain) — https://www.coingecko.com/en/api':'On-chain data provided by GeckoTerminal — https://www.geckoterminal.com/';
 const lines=[
 'MARKET EVIDENCE MONITOR — RESEARCH CARD',
 synthetic?'SYNTHETIC EXAMPLE — invented quantities, not actual market observations.':'LOCAL RESEARCH ONLY — review data rights before sharing.',
 'Mint: '+r.r.mint,
 'Capture UTC: '+new Date(r.capturedAt).toISOString(),
 'Finalized RPC slot: '+r.r.slot,
 'Retrieval gap: '+Math.abs(r.raw.rpc.receivedAt-r.raw.gecko.receivedAt)+' ms (not source update latency)',
 (synthetic?'Simulated market schema: GeckoTerminal — https://www.geckoterminal.com/':'Market source: '+source),
 (synthetic?'Simulated source schema: ':'Chain source: ')+'Solana RPC — https://solana.com/docs/rpc/http/gettokensupply',
 'Observed RPC minus reported supply: '+(r.result.status==='unverified_comparability'?decimal(r.result.deltaAtomic,r.result.decimals)+' token units':'Not comparable'),
 'Assessment: '+(r.result.status==='unverified_comparability'?'Comparability unverified; source update time and methodology equivalence unknown.':'Supply semantics excluded from comparison.'),
 'Context: '+(c?'Mint '+c.mintEvidence.status+'; pool '+c.poolEvidence.status+'; slot alignment '+c.alignment+'. Pool scope is one returned page.':'Not included.'),
 ...(c?.poolEvidence.status==='captured'?[(synthetic?'Simulated liquidity schema: GeckoTerminal':'Liquidity source: On-chain data provided by GeckoTerminal')+' — https://www.geckoterminal.com/']:[]),
 'Cause: unresolved. A numeric difference or agreement is not proof of provider error or correctness.',
 'Local replay: PASS. This verifies consistency, not origin authenticity or independently trusted capture time.',
 'Receipt reference (RPC raw SHA-256): '+r.raw.rpc.sha256,
 'Receipt reference (market raw SHA-256): '+r.raw.gecko.sha256
 ];
 return lines.join('\n')+'\n';
}
