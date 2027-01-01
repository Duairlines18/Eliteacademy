// Deployment-only files private-config.mjs and private-projection.mjs are injected securely;
// do not commit either file to GitHub. This function never queries or mutates real programmes.
import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import postgres from 'npm:postgres@3.4.7';
import {readRefinedDesign,projectRefinedSprint} from './refined-candidates.mjs';
import {readSprintV225} from './sprint-v225-loader.mjs';
import {projectSprintV225} from './sprint-v225-projection.mjs';
import {makeQaApi} from './api-handler.mjs';
import {projectTripleJumpV22} from './tj-v22-projection.mjs';
import {projectLongJumpV22} from './lj-v22-projection.mjs';
import {loadPlyometricsV1 as loadApprovedPlyometricsV1} from './plyo-v1-loader.mjs';
import {addHorizontalLearningGuides} from './horizontal-v221-projection.mjs';
import {founderVerifier} from './auth.mjs';
import * as privateConfig from './private-config.mjs';
import {createEditorApi} from './editor-core.mjs';
import {createEditorStore} from './editor-store.mjs';
const allowedId=privateConfig.allowedId;
const horizontalMedia=(privateConfig as {horizontalJumpGuideMedia?:Record<string,unknown>}).horizontalJumpGuideMedia||{};
import {events} from './private-projection.mjs';
import {phasePhotos} from './private-phase-photos.mjs';
const url=Deno.env.get('SUPABASE_URL')||'';
const keys=Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
let key='';try{key=keys?JSON.parse(keys).default||'':''}catch{}
key||=Deno.env.get('SUPABASE_ANON_KEY')||'';
const dbUrl=Deno.env.get('SUPABASE_DB_URL')||'';
const sql=dbUrl?postgres(dbUrl,{prepare:false,max:1,idle_timeout:10,connect_timeout:5}):null;
Deno.serve(async request=>{
 const verify=async token=>{
  if(!url||!key||!sql)return false;
  const client=createClient(url,key,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const gate=founderVerifier(client,[allowedId],async id=>{
   // Athlete identity is read through the user's existing RLS policy.
   const {data,error}=await client.from('athletes').select('id').eq('athlete_user_id',id).eq('access_status','active').eq('athlete_type','private').limit(2);
   if(error||data?.length!==1)return false;
   // The existing private target registry is not exposed via the Data API.
   // Fixed, parameterised read-only query; no access to raw Product Lab data.
   const rows=await sql.begin('read only',tx=>tx`select enabled from delivery_private.qa_preview_targets where athlete_id=${data[0].id}::uuid and enabled=true limit 2`);
   return rows.length===1&&rows[0].enabled===true;
  });
  return gate(token);
 };
 // Only this fixed version and fixed event allowlist. Called after the existing QA identity gate.
 const loadDrafts=async()=>{
  if(!sql)throw Error('Preview unavailable');
  return sql.begin('read only',tx=>tx`select event_key,version,athlete_content,coach_content,published_at from public.hub_toolkit_editions where version='2.1.0' and event_key in ('100','200','PLYO') and (published_at is null or published_at<=now()) order by event_key`);
 };
 // The distinct studio route is selected without parsing any unauthenticated body.
 if(new URL(request.url).searchParams.get('studio')==='1'){
  return createEditorApi({enabled:(privateConfig as {toolkitEditorEnabled?:boolean}).toolkitEditorEnabled===true&&Boolean(sql),verify,store:sql?createEditorStore(sql):null})(request);
 }
 // Read-only exact version, pinned to the founder-approved design fingerprint.
 // The prototype and historical diagnostic/simulator fields are never queried
 // by the customer-facing projection. Reuse the existing authorised photographs.
 const loadTripleJumpV22=async(role:string,refined=false)=>{
  if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
  return sql.begin('read only',async tx=>{
   const designs=refined?[{design:await readRefinedDesign(tx,'TJ',role)}]:await tx`select content->'approvedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='triple-jump-cloud-matrix' and version='2.2.1' and md5((content->'approvedDesign')::text)='8bccc939763ab8fdb847639983c2eeda'`;
   const editions=await tx`select athlete_content,coach_content from public.hub_toolkit_editions where event_key='TJ' and version='saints-existing-catalogue-2.1.0' and published_at<=now()`;
   const exercises=await tx`select code,name,active,video_id from public.exercises where active=true and code in ('ACC04','PLY01','PLY02','PLY05','PLY17','POST01','RUN01','SPR01','SPR02','TJ01','TJ02','TJ03','TJ04','TJ05','TJ06')`;
   if(designs.length!==1||editions.length!==1)throw Error('Preview unavailable');
   return addHorizontalLearningGuides(projectTripleJumpV22(designs[0].design,role==='coach'?editions[0].coach_content:editions[0].athlete_content,exercises,role),designs[0].design,horizontalMedia);
  });
 };
 // Same restricted identity gate and read-only, version-pinned design projection.
 const loadLongJumpV22=async(role:string,refined=false)=>{
  if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
  // Deployment-only optional registry; no private assets or credentials in GitHub.
  const mediaConfig=privateConfig as {longJumpMedia?:Record<string,unknown>,longJumpPhasePhotos?:Record<string,unknown>};
  return sql.begin('read only',async tx=>{
   const designs=refined?[{design:await readRefinedDesign(tx,'LJ',role)}]:await tx`select content->'approvedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='long-jump-cloud-matrix' and version='2.2.1' and md5((content->'approvedDesign')::text)='2019c1ecae537b19bbee2f1a1353c1fc'`;
   const editions=await tx`select athlete_content,coach_content from public.hub_toolkit_editions where event_key='LJ' and version='saints-existing-catalogue-2.1.0' and published_at<=now()`;
   const exercises=await tx`select code,name,active,video_id from public.exercises where active=true and code in ('LJ01','ACC04','PLY01','PLY02','PLY05','RUN01','SPR01','POST01')`;
   if(designs.length!==1||editions.length!==1)throw Error('Preview unavailable');
   return addHorizontalLearningGuides(projectLongJumpV22(designs[0].design,role==='coach'?editions[0].coach_content:editions[0].athlete_content,exercises,role,mediaConfig.longJumpMedia||{},mediaConfig.longJumpPhasePhotos||{}),designs[0].design,horizontalMedia);
  });
 };
 const loadPlyometricsV1=(role:string)=>loadApprovedPlyometricsV1(sql,role,(privateConfig as {plyometricsMedia?:Record<string,unknown>}).plyometricsMedia||{});
 const loadSprintV225=async(role:string)=>{const {design,exercises}=await readSprintV225(sql,role);return projectSprintV225(design,exercises,role);};
 const loadRefinedCandidate=async(id:string,role:string)=>{
  if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
  if(id==='TJ'||id==='LJ'){
   const event=await (id==='TJ'?loadTripleJumpV22(role,true):loadLongJumpV22(role,true));
   return {...event,learningGuidesVersion:'2.2.2',refinedVersion:'2.2.2'};
  }
  if(!['100','200'].includes(id))throw Error('Preview unavailable');
  return sql.begin('read only',async tx=>{
   const design=await readRefinedDesign(tx,id,role);
   const exercises=await tx`select id::text,code,name,active,video_id,video_url from public.exercises where active=true and code in ('ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07')`;
   return projectRefinedSprint(design,exercises,role,id);
  });
 };
 return makeQaApi({loadRefinedCandidate,loadSprintV225,verify,events,phasePhotos,loadDrafts,loadTripleJumpV22,loadLongJumpV22,loadPlyometricsV1})(request);
});
