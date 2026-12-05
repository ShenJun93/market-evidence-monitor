import {readFile} from 'node:fs/promises';
import {verifyBundle} from './bundle.mjs';
import {evidenceCard} from './evidence-card.mjs';
export async function demoEntries(){
 const read=async name=>JSON.parse(await readFile(new URL('./'+name,import.meta.url),'utf8'));
 const [a,b,c,mint,pool,d]=await Promise.all(['synthetic-supply-a1.json','synthetic-supply-a2.json','synthetic-supply-a3.json','synthetic-mint.json','synthetic-pools.json','synthetic-supply-b.json'].map(read));
 const absent={status:'unavailable'};
 const entries=[
 {receipt:a},{receipt:b},
 {receipt:d,context:{mint:d.r.mint,mintEvidence:absent,poolEvidence:{status:'captured',receipt:pool},alignment:'unavailable',conclusion:'cause_unresolved'}},
 {receipt:c,context:{mint:c.r.mint,mintEvidence:{status:'captured',receipt:mint},poolEvidence:absent,alignment:'not_established',conclusion:'cause_unresolved'}}
 ];
 return entries.map(x=>{if(x.receipt.synthetic!==true||!verifyBundle(x).ok)throw Error('Demo validation failed');return {...x,card:evidenceCard(x)}});
}
