import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import {makePreviewApi,parentVerifier} from './handler.mjs';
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

async function loadDashboard(){
 // Called only after the existing founder identity and active parent gate.
 // The target is pinned server-side; never take an athlete or programme ID from the request.
 const target=(config as {previewAthleteId?:string}).previewAthleteId;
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
Deno.serve(async request=>makePreviewApi({payload:config.payload,loadDashboard,verify:async token=>{
 if(!url||!key)return false;
 const client=createClient(url,key,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 return parentVerifier(client,config.allowedId)(token);
}})(request));
