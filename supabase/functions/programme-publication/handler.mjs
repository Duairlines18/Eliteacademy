// Narrow user-authenticated publication API. No service-role key or impersonation.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const revision=/^[0-9a-f]{64}$/i;
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'authorization, apikey, content-type, x-client-info','content-type':'application/json','cache-control':'no-store'};
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
const exact=(obj,keys)=>Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const validWeek=v=>Number.isSafeInteger(v)&&v>0&&v<=520;
export function publicationOperation(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const {action}=input;
 if(action==='review_saved_revision'||action==='commit_saved_revision'){
  const commit=action==='commit_saved_revision',keys=['action','source_week_id','athlete_id','destination_week_id',...(commit?['approved_revision']:[])];
  if(!exact(input,keys)||![input.source_week_id,input.athlete_id,input.destination_week_id].every(v=>typeof v==='string'&&uuid.test(v))||
    (commit&&!(typeof input.approved_revision==='string'&&revision.test(input.approved_revision))))return null;
  return {rpc:commit?'admin_commit_saved_week_revision':'admin_review_saved_week_revision',args:{p_source:input.source_week_id,p_athlete:input.athlete_id,p_destination:input.destination_week_id,...(commit?{p_approved_revision:input.approved_revision}:{})}};
 }
 if(action==='review_combined'||action==='commit_combined'){
  const commit=action==='commit_combined',keys=['action','source_week_id','athlete_id','destination_week_id','qa_athlete_id','preview_label',...(commit?['live_revision','qa_revision']:[])];
  if(!exact(input,keys)||![input.source_week_id,input.athlete_id,input.destination_week_id,input.qa_athlete_id].every(v=>typeof v==='string'&&uuid.test(v))||
    input.athlete_id===input.qa_athlete_id||typeof input.preview_label!=='string'||!input.preview_label.trim()||input.preview_label.length>160||
    (commit&&![input.live_revision,input.qa_revision].every(v=>typeof v==='string'&&revision.test(v))))return null;
  return {rpc:commit?'admin_commit_combined_publication':'admin_review_combined_publication',args:{p_source:input.source_week_id,p_athlete:input.athlete_id,p_destination:input.destination_week_id,p_qa_athlete:input.qa_athlete_id,p_label:input.preview_label,...(commit?{p_live_revision:input.live_revision,p_qa_revision:input.qa_revision}:{})}};
 }
 if(action==='review_qa_mirror'||action==='commit_qa_mirror'){
  const commit=action==='commit_qa_mirror',keys=['action','source_week_id','qa_athlete_id','preview_label',...(commit?['approved_revision']:[])];
  if(!exact(input,keys)||![input.source_week_id,input.qa_athlete_id].every(v=>typeof v==='string'&&uuid.test(v))||
    typeof input.preview_label!=='string'||!input.preview_label.trim()||input.preview_label.length>160||
    (commit&&!(typeof input.approved_revision==='string'&&revision.test(input.approved_revision))))return null;
  return {rpc:commit?'admin_commit_qa_mirror':'admin_review_qa_mirror',args:{p_source:input.source_week_id,p_qa_athlete:input.qa_athlete_id,p_label:input.preview_label,...(commit?{p_approved_revision:input.approved_revision}:{})}};
 }
 if(action==='review_week'||action==='commit_week'){
  const commit=action==='commit_week',keys=['action','target_type','target_id','week_number',...(commit?['week_id','approved_revision']:[])];
  if(!exact(input,keys)||!['athlete','cohort'].includes(input.target_type)||typeof input.target_id!=='string'||!uuid.test(input.target_id)||!validWeek(input.week_number)||
    (commit&&!(typeof input.week_id==='string'&&uuid.test(input.week_id)&&typeof input.approved_revision==='string'&&revision.test(input.approved_revision))))return null;
  return {rpc:commit?'admin_commit_week':'admin_review_week',args:{p_target_type:input.target_type,p_target_id:input.target_id,p_week_number:input.week_number,...(commit?{p_week_id:input.week_id,p_approved_revision:input.approved_revision}:{})}};
 }
 return null;
}
export function createPublicationHandler({url,key,fetcher=fetch}){
 const base=url?.replace(/\/$/,'');
 return async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply(405,{code:'METHOD_NOT_ALLOWED'});
  const auth=req.headers.get('authorization');
  if(!auth?.startsWith('Bearer ')||auth.length<=7)return reply(401,{code:'COACH_SIGN_IN_REQUIRED'});
  if(!base||!key)return reply(503,{code:'PUBLICATION_NOT_CONFIGURED'});
  const raw=await req.text().catch(()=>null);
  if(!raw||raw.length>16384)return reply(400,{code:'INVALID_REQUEST'});
  let input;try{input=JSON.parse(raw)}catch{return reply(400,{code:'INVALID_REQUEST'})}
  const operation=publicationOperation(input);
  if(!operation)return reply(400,{code:'INVALID_PUBLICATION_ACTION'});
  const authHeaders={apikey:key,authorization:auth,'content-type':'application/json'};
  try{
   const identity=await fetcher(base+'/auth/v1/user',{headers:authHeaders});
   if(!identity.ok)return reply(401,{code:'COACH_SIGN_IN_REQUIRED'});
   const actor=await identity.json();
   if(typeof actor?.id!=='string'||!uuid.test(actor.id))return reply(401,{code:'COACH_SIGN_IN_REQUIRED'});
   const result=await fetcher(base+'/rest/v1/rpc/'+operation.rpc,{method:'POST',headers:authHeaders,body:JSON.stringify(operation.args)});
   const payload=await result.json().catch(()=>null);
   if(!result.ok){
    if(result.status===401)return reply(401,{code:'COACH_SIGN_IN_REQUIRED'});
    if(result.status===403||payload?.code==='42501')return reply(403,{code:'COACH_ACCESS_REQUIRED'});
    return reply(409,{code:'PUBLICATION_REJECTED',message:'Review the current draft, assignment and readiness before retrying.'});
   }
   if(!payload||typeof payload!=='object'||Array.isArray(payload))return reply(502,{code:'INVALID_PUBLICATION_RESPONSE'});
   return reply(200,payload);
  }catch{return reply(502,{code:'PUBLICATION_UNAVAILABLE'});}
 };
}
