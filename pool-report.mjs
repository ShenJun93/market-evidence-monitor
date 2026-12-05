import {verifyPools} from './pool-evidence.mjs';
export const poolFixture='synthetic-pools.json';
const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function money(x){const [a,b='']=x.split('.');return '$'+a.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(b?'.'+b:'');}
function fixed(x,places){const s=x.padStart(places+1,'0');return s.slice(0,-places)+'.'+s.slice(-places);}
export function poolSection(x){
 if(!x)return '';
 if(!verifyPools(x))return '<section id="liquidity"><h2>Pool evidence rejected</h2><p>Local consistency check failed. No metrics displayed.</p></section>';
 const r=x.result;
 const rows=r.dexShares.map(d=>'<tr><th scope="row">'+e(d.name)+'</th><td>'+e(money(d.reserveUsd))+'</td><td>'+(d.shareBps===null?'Unavailable':e(fixed(d.shareBps,2))+'%')+'</td></tr>').join('');
 const turnover=r.pairedVolumeToReserveBps===null?'Unavailable':fixed(r.pairedVolumeToReserveBps,4)+'×';
 return '<section id="liquidity"><h2>Liquidity evidence</h2><article><header><h3>Pool sample (synthetic demo)</h3><span class="tag">Single ranked page · not market total</span></header><p class="mint">'+e(x.mint)+'</p><p>Captured '+e(x.capturedAt)+' · Simulated schema: <a href="https://www.geckoterminal.com/">GeckoTerminal</a> (public API)</p><dl><dt>Valid pools / returned</dt><dd>'+r.accepted+' / '+r.returned+'</dd><dt>Reported reserve, known values</dt><dd>'+e(money(r.reserveUsd))+'</dd><dt>Reported 24h volume, known values</dt><dd>'+e(money(r.volume24hUsd))+'</dd><dt>Matched positive-reserve pools</dt><dd>'+r.pairedPools+'</dd><dt>24h volume / observed reserve</dt><dd>'+e(turnover)+'</dd></dl><p>Missing reserve: '+r.missingReserve+'; missing volume: '+r.missingVolume+'; rejected rows: '+r.rejected+'. The ratio is not a measurement of slippage, manipulation or future trading conditions.</p><h3>Reserve share by reported DEX ID</h3><div class="table-scroll" tabindex="0" role="region" aria-label="DEX reserve shares"><table><thead><tr><th scope="col">DEX ID</th><th scope="col">Known reserve</th><th scope="col">Share of known reserve</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>DEX identifiers are not consolidated by corporate ownership. Values describe only this captured page.</p><details><summary>Inspect pool receipt</summary><p>Pool replay: PASS</p><p>Source URL: '+e(x.url)+'</p><pre>'+e(x.sha256)+'</pre><details><summary>Raw response</summary><pre>'+e(x.raw)+'</pre></details></details></article></section>';
}
