import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import {makePreviewApi,parentVerifier} from './handler.mjs';
import {createFounderReview} from '../_shared/founder-review-core.mjs';
import {adminClient} from '../_shared/runtime.ts';
import {SupabaseHubRepository} from '../_shared/supabase-repository.ts';
import {loadAccountAssignment,publishedWeek} from '../_shared/account-assignment.ts';
import {evaluatePrivateAthleteEntitlement} from '../_shared/private-athlete-core.ts';
import {shapeBootstrap} from '../_shared/hub-core.ts';
// Injected privately at deployment; never commit identity or athlete content.
import * as config from './private-config.mjs';
const url=Deno.env.get('SUPABASE_URL')||'';
const keys=Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
let key='';try{key=keys?JSON.parse(keys).default||'':''}catch{}
key||=Deno.env.get('SUPABASE_ANON_KEY')||'';

async function loadDashboard(targetOverride?:string){
 // Called only after the existing founder identity and active parent gate.
 // The target is pinned server-side; never take an athlete or programme ID from the request.
 const target=targetOverride||(config as {previewAthleteId?:string}).previewAthleteId;
 if(!target||!/^[0-9a-f-]{36}$/i.test(target))return null;
 const client=adminClient();
 const result=await client.from('athletes')
  .select('id,display_name,athlete_type,athlete_user_id,parent_user_id,programme_id,current_week,cohort_id,access_status,access_reason,payment_status,coach_note,exercise_substitutions')
  .eq('id',target).eq('athlete_type','private').maybeSingle();
 if(result.error)throw result.error;
 const athlete=result.data;
 if(!athlete||!athlete.athlete_user_id||athlete.parent_user_id||!athlete.programme_id||evaluatePrivateAthleteEntitlement(athlete)!=='ACTIVE')return null;
 const repository=new SupabaseHubRepository(client);
 const bundle=await loadAccountAssignment(athlete,repository);
 if(!bundle||!publishedWeek(bundle.week))return null;
 const shaped=shapeBootstrap({role:'athlete',...bundle});
 const toolkits=await repository.assignedToolkits(bundle.programme.id,'athlete_id',athlete.id,false);
 // No email, account IDs, feedback, completions or staff-only notes are returned.
 const {id:_id,school:_school,...programme}=shaped.programme;
 return {readOnly:true,contentStatus:'published',athlete:{displayName:athlete.display_name||'Athlete'},programme,exercises:shaped.exercises,toolkits};
}
// Separate opt-in review actions; existing parent preview remains unchanged.
async function reviewRequest(request:Request,body:any){
 const origin=request.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 const reply=(status:number,data:any)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com'].includes(origin))return reply(403,{error:'Review unavailable'});
 if(origin)Object.assign(headers,{'Access-Control-Allow-Origin':origin});
 const token=request.headers.get('authorization')?.match(/^Bearer ([^\\s]+)$/i)?.[1];
 if(!token||!url||!key)return reply(401,{error:'Sign in required'});
 const founderId=Deno.env.get('FOUNDER_REVIEW_USER_ID')||'';
 const review=createFounderReview({founderId,verifyUser:async(t:string)=>{
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.getUser(t);return error?null:data.user;
 },subjects:async()=>{
  const {data,error}=await adminClient().from('athletes').select('id,display_name,athlete_type,athlete_user_id,parent_user_id,programme_id,access_status,payment_status,access_reason').eq('athlete_type','private').eq('access_status','active');
  if(error)throw error;
  return (data||[]).filter(a=>a.athlete_user_id&&!a.parent_user_id&&a.programme_id&&evaluatePrivateAthleteEntitlement(a)==='ACTIVE').map(a=>({key:a.id,internalId:a.id,label:a.display_name||'Athlete',role:'private-athlete',active:true}));
 },loadPublished:async(subject:any)=>loadDashboard(subject.internalId)});
 try{return reply(200,await review(token,body.action==='founder-list'?{action:'list'}:{...body,action:'review'}));}catch{return reply(403,{error:'Review unavailable'});}
}
Deno.serve(async request=>{
 if(request.method==='POST'){
  let body;try{body=await request.clone().json()}catch{}
  if(body?.action==='founder-list'||body?.action==='founder-review'){
   if(body.action==='founder-list'&&Object.keys(body).length!==1)return new Response(null,{status:400});
   return reviewRequest(request,body);
  }
 }
 return makePreviewApi({payload:config.payload,loadDashboard,verify:async token=>{
 if(!url||!key)return false;
 const client=createClient(url,key,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 return parentVerifier(client,config.allowedId)(token);
}})(request);
});
