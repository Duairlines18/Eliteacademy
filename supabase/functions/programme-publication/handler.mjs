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
 if(action==='review_programming_live'){
  if(!exact(input,['action','target_type','target_id','week_number','week_id'])||!['athlete','cohort'].includes(input.target_type)||![input.target_id,input.week_id].every(v=>typeof v==='string'&&uuid.test(v))||!validWeek(input.week_number))return null;
  return {rpc:'admin_review_programming_live',args:{p_target_type:input.target_type,p_target_id:input.target_id,p_week_number:input.week_number,p_week_id:input.week_id}};
 }
 if(action==='extend_and_create_draft'){
  if(!exact(input,['action','athlete_id','programme_id','week_number'])||
   ![input.athlete_id,input.programme_id].every(v=>typeof v==='string'&&uuid.test(v))||
   !validWeek(input.week_number)||input.week_number<2||input.week_number>52)return null;
  return {rpc:'admin_extend_and_create_draft',args:{p_athlete:input.athlete_id,p_programme:input.programme_id,p_week:input.week_number}};
 }
 if(action==='create_programming_draft'){
  if(!exact(input,['action','target_type','target_id','week_number'])||!['athlete','cohort'].includes(input.target_type)||typeof input.target_id!=='string'||!uuid.test(input.target_id)||!validWeek(input.week_number))return null;
  return {rpc:'admin_create_programming_draft',args:{p_target_type:input.target_type,p_target_id:input.target_id,p_week_number:input.week_number}};
 }
 if(action==='programming_catalog'){
  if(!exact(input,['action']))return null;
  return {rpc:'admin_programming_catalog',args:{}};
 }
 if(action==='review_programming_draft'||action==='save_programming_draft'){
  const save=action==='save_programming_draft',keys=['action','target_type','target_id','week_id',...(save?['expected_revision','programme','replace']:[])];
  if(!exact(input,keys)||!['athlete','cohort'].includes(input.target_type)||![input.target_id,input.week_id].every(v=>typeof v==='string'&&uuid.test(v))||
   (save&&(!(typeof input.expected_revision==='string'&&revision.test(input.expected_revision))||!input.programme||typeof input.programme!=='object'||Array.isArray(input.programme)||typeof input.replace!=='boolean')))return null;
  return {rpc:save?'admin_save_programming_draft':'admin_review_programming_draft',args:{p_target_type:input.target_type,p_target_id:input.target_id,p_week_id:input.week_id,...(save?{p_expected_revision:input.expected_revision,p_programme:input.programme,p_replace:input.replace}:{})}};
 }
 if(action==='review_assigned_week_and_qa'||action==='commit_assigned_week_and_qa'){
  const commit=action==='commit_assigned_week_and_qa',keys=['action','target_type','target_id','week_number','week_id','qa_athlete_id','preview_label',...(commit?['live_revision','qa_revision']:[])];
  if(!exact(input,keys)||!['athlete','cohort'].includes(input.target_type)||![input.target_id,input.week_id,input.qa_athlete_id].every(v=>typeof v==='string'&&uuid.test(v))||!validWeek(input.week_number)||
    input.target_id.toLowerCase()===input.qa_athlete_id.toLowerCase()||typeof input.preview_label!=='string'||!input.preview_label.trim()||input.preview_label.length>160||
    (commit&&![input.live_revision,input.qa_revision].every(v=>typeof v==='string'&&revision.test(v))))return null;
  return {rpc:commit?'admin_commit_assigned_week_and_qa':'admin_review_assigned_week_and_qa',args:{p_target_type:input.target_type,p_target_id:input.target_id,p_week_number:input.week_number,p_week_id:input.week_id,p_qa_athlete:input.qa_athlete_id,p_label:input.preview_label,...(commit?{p_live_revision:input.live_revision,p_qa_revision:input.qa_revision}:{})}};
 }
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
  if(!raw||raw.length>180000)return reply(400,{code:'INVALID_REQUEST'});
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
    return reply(409,{code:'PUBLICATION_REJECTED',message:payload?.code==='P0001'&&typeof payload.message==='string'?payload.message.slice(0,1200):'Review the current draft, assignment and readiness before retrying.'});
   }
   if(!payload||typeof payload!=='object'||Array.isArray(payload))return reply(502,{code:'INVALID_PUBLICATION_RESPONSE'});
   return reply(200,payload);
  }catch{return reply(502,{code:'PUBLICATION_UNAVAILABLE'});}
 };
}
