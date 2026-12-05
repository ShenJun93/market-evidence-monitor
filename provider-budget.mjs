export const failureCodes=['rate_limited','request_budget_exhausted','unsupported_program','unsupported_extensions','invalid_response','http_error','transport_error','unavailable'];
export class EvidenceFailure extends Error{
 constructor(code,message){super(message);this.code=code;}
}
export function failureCode(error){return error instanceof EvidenceFailure&&failureCodes.includes(error.code)?error.code:'unavailable';}
export function checkHTTP(res,label){
 if(!res.ok)throw new EvidenceFailure(res.status===429?'rate_limited':'http_error',label+' HTTP '+res.status);
}
export function createBudgetFetch({fetchImpl=fetch,now=Date.now,windowMs=60000,maxUnits=8}={}){
 const limits=new Map();
 return async function budgetFetch(url,options={}){
 const origin=new URL(url).origin,t=now(),state=limits.get(origin)??{calls:[],blockedUntil:0};
 limits.set(origin,state);
 state.calls=state.calls.filter(x=>x.at>t-windowMs);
 if(t<state.blockedUntil)throw new EvidenceFailure('rate_limited','Provider cooldown active');
 let units=1;
 if(options.body){try{const body=JSON.parse(options.body);if(Array.isArray(body))units=body.length;}catch{}}
 if(state.calls.reduce((n,x)=>n+x.units,0)+units>maxUnits)throw new EvidenceFailure('request_budget_exhausted','Local request budget exhausted');
 state.calls.push({at:t,units});
 let res;try{res=await fetchImpl(url,options);}catch{throw new EvidenceFailure('transport_error','Provider request failed');}
 if(res.status===429){
 const header=res.headers?.get('retry-after');
 const seconds=header!=null&&/^\d+$/.test(header)?Number(header)*1000:NaN;
 const duration=Number.isFinite(seconds)?seconds:header?Date.parse(header)-now():0;
 state.blockedUntil=Math.max(state.blockedUntil,now()+Math.max(windowMs,Number.isFinite(duration)?duration:0));
 }
 return res;
 };
}
