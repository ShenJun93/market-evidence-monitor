import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {capturePublic,validMint} from './live-capture.mjs';
import {captureAnalyst} from './analyst-capture.mjs';
import {demoEntries} from './demo-workspace.mjs';import {evidenceCard} from './evidence-card.mjs';import {verifyBundle} from './bundle.mjs';import {verify} from './replay.mjs';import {captureContext,captureMint,capturePools} from './live-context.mjs';import {createBudgetFetch,failureCode} from './provider-budget.mjs';
const page=await readFile(new URL('./live.html',import.meta.url));
const security={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
export function makeServer({publicCapture,analystCapture,analystEnabled=Boolean(process.env.COINGECKO_API_KEY),cooldownMs=2000,contextCapture}={}){
 const fetchImpl=createBudgetFetch();publicCapture??=(mint=>capturePublic(mint,{fetchImpl}));analystCapture??=(mint=>captureAnalyst(mint,{fetchImpl}));contextCapture??=(receipt=>captureContext(receipt,{mintCapture:mint=>captureMint(mint,{fetchImpl}),poolCapture:mint=>capturePools(mint,{fetchImpl})}));let busy=false,last=0;
 return createServer(async(req,res)=>{
 const send=(status,body,type='application/json; charset=utf-8')=>{res.writeHead(status,{...security,'Content-Type':type});res.end(type.startsWith('application/json')?JSON.stringify(body):body);};
 const host='127.0.0.1:'+res.socket.localPort;
 if(req.headers.host!==host)return send(403,{error:'Local host required'});
 if(req.method==='GET'&&req.url==='/workspace.mjs')return send(200,await readFile(new URL('./workspace.mjs',import.meta.url)),'text/javascript; charset=utf-8');if(req.method==='GET'&&req.url==='/')return send(200,page,'text/html; charset=utf-8');
 if(req.method==='GET'&&req.url==='/demo'){try{return send(200,await readFile(new URL('./report.html',import.meta.url)),'text/html; charset=utf-8');}catch{return send(404,{error:'Generate offline report first'});}}
 if(req.method==='GET'&&req.url==='/api/demo'){try{return send(200,{entries:await demoEntries()});}catch{return send(500,{error:'Synthetic demo unavailable'});}}
 if(req.method==='GET'&&req.url==='/api/status')return send(200,{analystEnabled});
 if(req.method!=='POST'||!['/api/capture','/api/import'].includes(req.url))return send(404,{error:'Not found'});
 if(req.headers.origin!=='http://'+host||req.headers['x-evidence-client']!=='local-ui'||req.headers['content-type']!=='application/json')return send(403,{error:'Same-origin request required'});
 let body='';try{for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>(req.url==='/api/import'?1048576:1024)){return send(413,{error:'Request too large'});}}}catch{return send(400,{error:'Invalid request'});}
 let input;try{input=JSON.parse(body);}catch{return send(400,{error:'Invalid JSON'});}
 if(req.url==='/api/import'){const checked=verifyBundle(input);return checked.ok?send(200,{...checked,entry:{...checked.entry,card:evidenceCard(checked.entry)}}):send(400,{error:'Receipt or bundle replay failed'});}if(!validMint(input?.mint)||!['public','analyst'].includes(input?.source))return send(400,{error:'Invalid mint or source'});
 if(input.source==='analyst'&&!analystEnabled)return send(503,{error:'Analyst key not configured'});
 if(busy||Date.now()-last<cooldownMs)return send(429,{error:'Capture busy or cooling down'});
 busy=true;last=Date.now();
 try{const receipt=await (input.source==='analyst'?analystCapture:publicCapture)(input.mint);if(!verify(receipt).ok||receipt.r.mint!==input.mint||receipt.g.source!==(input.source==='analyst'?'coingecko_analyst':'geckoterminal_public'))throw Error('Receipt validation failed');const context=input.context===true?await contextCapture(receipt):undefined;return send(200,{receipt,replay:true,context,card:evidenceCard({receipt,context})});}catch(e){const reason=failureCode(e);return send(['rate_limited','request_budget_exhausted'].includes(reason)?429:502,{error:'Capture failed: '+reason.replaceAll('_',' ')+'. No fallback performed.',reason});}finally{busy=false;}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const port=Number(process.env.PORT??8787);makeServer().listen(port,'127.0.0.1',()=>console.log('Market Evidence Monitor: http://127.0.0.1:'+port));}
