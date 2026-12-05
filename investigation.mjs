import {analyzeHistory} from './history.mjs';
import {verifyMint} from './mint-evidence.mjs';
import {verifyPools} from './pool-evidence.mjs';
export const mintFixture='synthetic-mint.json';
export function investigate(history,mint,pool){
 const h=analyzeHistory(history);
 if(!verifyMint(mint))throw Error('Invalid mint evidence');
 if(h.mint!==mint.mint)throw Error('Mint identity mismatch');
 const a=mint.result.assessment, latest=h.rows.at(-1);
 const aligned=a.slot===latest.slot&&a.status==='same_slot_consistent';
 const checks=[
 {name:'Supply observation history',state:'observed',detail:h.rows.length+' discrete captures; '+h.signReversals+' observed sign reversal(s).'},
 {name:'RPC internal consistency',state:a.status,detail:'Mint account slot '+mint.result.account.slot+'; supply slot '+mint.result.supply.slot+'.'},
 {name:'Alignment with market observation',state:aligned?'same_rpc_slot':'not_established',detail:aligned?'RPC slots agree; provider source time is still unknown.':'Latest history RPC slot '+latest.slot+'; mint capture RPC slot '+mint.result.supply.slot+'. Different slots do not establish a contradiction.'},
 {name:'Provider source time and methodology',state:'unresolved',detail:'Neither source update time nor equivalence of supply definitions has been established.'},
 {name:'Cause of observed difference',state:'unresolved',detail:'Authority metadata and repeated observations do not establish minting, burning, cache delay or any other cause.'}
 ];
 if(pool){if(!verifyPools(pool))throw Error('Invalid pool evidence');checks.push({name:'Liquidity context',state:pool.mint===h.mint?'same_mint_sample':'separate_token_sample',detail:pool.mint===h.mint?'Single ranked page only; not evidence of supply discrepancy causation.':'Liquidity evidence concerns a different mint and is not used to explain this discrepancy.'});}
 return {mint:h.mint,checks,conclusion:'Cause unresolved',mintAuthorityPresent:mint.result.account.mintAuthority!==null,freezeAuthorityPresent:mint.result.account.freezeAuthority!==null};
}
const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function investigationSection(history,mint,pool){
 if(!history||!mint)return '';
 let x;try{x=investigate(history,mint,pool);}catch(err){return '<section id="investigation"><h2>Investigation evidence rejected</h2><p>'+e(err.message)+'</p></section>';}
 const checks=x.checks.map(c=>'<li><strong>'+e(c.name)+'</strong> <span class="tag">'+e(c.state.replaceAll('_',' '))+'</span><p>'+e(c.detail)+'</p></li>').join('');
 return '<section id="investigation"><h2>Supply investigation</h2><p class="mint">'+e(x.mint)+'</p><h3>'+e(x.conclusion)+'</h3><p>Review observations, internal RPC consistency and outstanding evidence before attributing a cause.</p><ol class="investigation">'+checks+'</ol><details id="mint-evidence"><summary>Inspect mint account evidence</summary><dl><dt>Mint authority present</dt><dd>'+ (x.mintAuthorityPresent?'Yes':'No')+'</dd><dt>Freeze authority present</dt><dd>'+(x.freezeAuthorityPresent?'Yes':'No')+'</dd></dl><p>Mint capture replay: PASS · captured '+e(mint.capturedAt)+'</p><p>Supports original SPL Token and Token-2022 with metadata-only extensions. Authority presence does not show authority activity.</p><pre>'+e(mint.sha256)+'</pre><details><summary>Raw RPC batch</summary><pre>'+e(mint.raw)+'</pre></details></details><p><strong>Next evidence needed:</strong> documented provider supply methodology and time-aligned observations; inspect transaction history only if necessary to investigate a specific interval.</p></section>';
}
