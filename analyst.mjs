import {createHash} from 'node:crypto';
import {geckoObservation} from './pipeline.mjs';import {EvidenceFailure,checkHTTP} from './provider-budget.mjs';
function parseResponse(raw){try{return JSON.parse(raw);}catch{throw Error('Invalid Analyst JSON');}}
export async function analystToken(mint,{key=process.env.COINGECKO_API_KEY,fetchImpl=fetch,now=Date.now}={}){
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) throw Error('Invalid Solana mint');
  if(typeof key!=='string'||!key.trim()) throw Error('COINGECKO_API_KEY missing');
  const url=`https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${mint}`;
  let res;try{res=await fetchImpl(url,{headers:{'x-cg-pro-api-key':key,accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)});}catch(e){if(e instanceof EvidenceFailure)throw new EvidenceFailure(e.code,'Analyst request failed');throw Error('Analyst request failed');}
  checkHTTP(res,'Analyst');
  let raw;try{raw=await res.text();}catch{throw Error('Analyst response read failed');}if(raw.includes(key))throw Error('Credential detected in response');const receivedAt=now();
  const observation={...geckoObservation(parseResponse(raw),mint,receivedAt),source:'coingecko_analyst'};
  return {observation,evidence:{url,raw,receivedAt,sha256:createHash('sha256').update(raw).digest('hex')}};
}
