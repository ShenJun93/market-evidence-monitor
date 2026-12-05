import {readFile,mkdtemp,readdir,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('.',import.meta.url));
const tmp=await mkdtemp(join(tmpdir(),'mem-fixtures-'));
try{
 execFileSync(process.execPath,[join(root,'generate-synthetic.mjs')],{cwd:tmp,stdio:'pipe'});
 const expected=(await readdir(tmp)).sort();
 const present=(await readdir(root)).filter(f=>/^synthetic-.*\.json$/.test(f)).sort();
 if(expected.length!==7||!isDeepStrictEqual(expected,present))throw Error('Unexpected synthetic fixture inventory');
 for(const f of expected){
  const a=JSON.parse(await readFile(join(tmp,f),'utf8')),b=JSON.parse(await readFile(join(root,f),'utf8'));
  if(!isDeepStrictEqual(a,b))throw Error('Fixture differs from deterministic generator: '+f);
 }
 const index=join(root,'public-demo','index.html');
 const committed=await readFile(index,'utf8');
 execFileSync(process.execPath,[join(root,'build-public-demo.mjs')],{cwd:root,stdio:'pipe'});
 const html=await readFile(index,'utf8');
 if(committed!==html)throw Error('Standalone build differs from prior artifact');
 if(!html.includes('SYNTHETIC DEMONSTRATION / SOLANA')||!html.includes('connect-src &apos;none&apos;')||/<form\b|<input\b|<script[^>]+src=|<iframe\b|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|COINGECKO_API_KEY|pro-api\.coingecko\.com/i.test(html))throw Error('Unsafe or unexpected standalone content');
 const stage=join(root,'qa-local','pages-stage');
 await mkdir(stage,{recursive:true});
 const names=await readdir(stage);
 if(names.some(f=>!['index.html','.nojekyll'].includes(f)))throw Error('Unexpected staged files; refusing to publish');
 await writeFile(join(stage,'index.html'),html,'utf8');
 await writeFile(join(stage,'.nojekyll'),'','utf8');
 console.log(JSON.stringify({fixturesRegenerated:expected.length,artifactSHA256:createHash('sha256').update(html).digest('hex'),stage,files:(await readdir(stage)).sort(),publication:false}));
}finally{await rm(tmp,{recursive:true,force:true});}
