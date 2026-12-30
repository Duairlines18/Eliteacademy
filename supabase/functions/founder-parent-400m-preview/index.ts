import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import {makePreviewApi,parentVerifier} from './handler.mjs';
import {createFounderReview,resolveFounderConfig,scopedFounderSubjects} from '../_shared/founder-review-core.mjs';
import {adminClient} from '../_shared/runtime.ts';
import {SupabaseHubRepository} from '../_shared/supabase-repository.ts';
import {loadAccountAssignment,publishedWeek,accountSchedule} from '../_shared/account-assignment.ts';
import {evaluatePrivateAthleteEntitlement} from '../_shared/private-athlete-core.ts';
import {accountHistory} from '../_shared/account-assignment.ts';
import {evaluateParentEntitlement,shapeVerifiedAssessments} from '../_shared/parent-core.ts';
import {resolveReviewSubjects, schoolProjection} from './subjects.ts';
import {bearerToken} from './handler.mjs';
import {shapeBootstrap,prepareBundleForDelivery} from '../_shared/hub-core.ts';
import {prepareAccountAdjustments} from '../_shared/account-adjustments.ts';
// Injected privately at deployment; never commit identity or athlete content.
import * as config from './private-config.mjs';
const url=Deno.env.get('SUPABASE_URL')||'';
const keys=Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
let key='';try{key=keys?JSON.parse(keys).default||'':''}catch{}
key||=Deno.env.get('SUPABASE_ANON_KEY')||'';

async function loadDashboard(targetOverride?:string, role="private-athlete", week?:number){
 // Called only after the existing founder identity and active parent gate.
 // The target is pinned server-side; never take an athlete or programme ID from the request.
 const target=targetOverride||(config as {previewAthleteId?:string}).previewAthleteId;
 if(!target||!/^[0-9a-f-]{36}$/i.test(target))return null;
 const client=adminClient();
 const result=await client.from('athletes')
  .select('id,display_name,athlete_type,athlete_user_id,parent_user_id,programme_id,current_week,cohort_id,access_status,access_reason,payment_status,coach_note,exercise_substitutions,personal_bests')
  .eq('id',target).eq('athlete_type','private').maybeSingle();
 if(result.error)throw result.error;
 const athlete=result.data;
 // Preserve the legacy fixed-target preview's direct-assignment requirement.
 if (!athlete || (!targetOverride && !athlete.programme_id)) return null;
 const parent = role === 'parent-athlete';
 if (parent ? !athlete.parent_user_id || evaluateParentEntitlement(athlete) !== 'ACTIVE'
            : !athlete.athlete_user_id || athlete.parent_user_id || evaluatePrivateAthleteEntitlement(athlete) !== 'ACTIVE') return null;
 const repository=new SupabaseHubRepository(client);
 const now=Date.now();
 const history = targetOverride ? (await accountHistory(athlete,repository)).filter((w:any)=>Date.parse(w.published_at)<=now) : [];
 const currentWeek=Number(athlete.programme_id?athlete.current_week:(await repository.findCohortContext(athlete.cohort_id))?.current_week);
 const next = targetOverride && !parent && athlete.programme_id
   ? (await accountSchedule(athlete,repository)).filter((w:any)=>Number(w.week_number)===currentWeek+1&&Date.parse(w.published_at)<=now) : [];
 const isNext=week!==undefined&&next.some((w:any)=>w.week_number===week);
 if (week !== undefined && week!==currentWeek && !history.some((w:any)=>w.week_number===week) && !isNext) return null;
 const bundle=isNext
   ? await (async()=>{const loaded=prepareBundleForDelivery(await repository.loadAssignedVisibleWeek(athlete,week!));return loaded?prepareAccountAdjustments(loaded,athlete,repository):null;})()
   : await loadAccountAssignment(athlete,repository,week===currentWeek?undefined:week);
 if(!bundle||!publishedWeek(bundle.week)||(targetOverride && !(Date.parse(bundle.week.published_at)<=Date.now())))return null;
 const currentBundle=Number(bundle.week.week_number)===currentWeek?bundle:await loadAccountAssignment(athlete,repository);
 const currentPublished=publishedWeek(currentBundle?.week)&&Date.parse(currentBundle?.week.published_at)<=now;
 const shaped=shapeBootstrap({role:'athlete',...bundle});
 const toolkits=await repository.assignedToolkits(bundle.programme.id,'athlete_id',athlete.id,false);
 // No email, account IDs, feedback, completions or staff-only notes are returned.
 const {id:_id,school:_school,...programme}=shaped.programme;
 // Published review must use the same verified assessments as the real parent account.
 const assessments=shapeVerifiedAssessments(athlete.personal_bests);
 return {readOnly:true,contentStatus:'published',athlete:{displayName:athlete.display_name||'Athlete',...(parent&&/^volleyball$/i.test(String(bundle.programme.sport||'').trim())?{assessments}:{})},programme,exercises:shaped.exercises,toolkits,...(targetOverride ? {history:history.map((w:any)=>w.week_number),currentWeek,publishedAt:bundle.week.published_at,publishedWeeks:[...new Set([...(currentPublished?[currentWeek]:[]),...history.map((w:any)=>w.week_number),...next.map((w:any)=>w.week_number)])].filter(Number.isSafeInteger).sort((a,b)=>a-b)} : {})};
}
// Separate opt-in review actions; existing parent preview remains unchanged.
async function reviewRequest(request:Request,body:any){
 const origin=request.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 const reply=(status:number,data:any)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com'].includes(origin))return reply(403,{error:'Review unavailable'});
 if(origin)Object.assign(headers,{'Access-Control-Allow-Origin':origin});
 const token=bearerToken(request);
 if(!token||!url||!key)return reply(401,{error:'Sign in required'});
 const configuration=resolveFounderConfig((config as {founderReview?:unknown}).founderReview);
 if(!configuration)return reply(403,{error:'Review unavailable'});
 const review=createFounderReview({founderId:configuration.founderId,verifyUser:async(t:string)=>{
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.getUser(t);return error?null:data.user;
 },subjects:async()=>scopedFounderSubjects(configuration,await resolveReviewSubjects(adminClient(),configuration.scope)),
 loadPublished:async(subject:any,week?:number)=>subject.school
   ? schoolProjection(adminClient(),subject,week)
   : loadDashboard(subject.internalId,subject.role,week)});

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
