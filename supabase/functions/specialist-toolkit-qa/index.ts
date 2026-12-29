// Deployment-only files private-config.mjs and private-projection.mjs are injected securely;
// do not commit either file to GitHub. This function never queries or mutates real programmes.
import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import postgres from 'npm:postgres@3.4.7';
import {makeQaApi} from './api-handler.mjs';
import {founderVerifier} from './auth.mjs';
import * as privateConfig from './private-config.mjs';
import {createEditorApi} from './editor-core.mjs';
import {createEditorStore} from './editor-store.mjs';
const allowedId=privateConfig.allowedId;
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
 if(request.method==='POST'){
  let body;try{body=await request.clone().json()}catch{}
  if(typeof body?.action==='string'&&body.action.startsWith('editor_')){
   return createEditorApi({enabled:(privateConfig as {toolkitEditorEnabled?:boolean}).toolkitEditorEnabled===true&&Boolean(sql),verify,store:sql?createEditorStore(sql):null})(request);
  }
 }
 return makeQaApi({verify,events,phasePhotos,loadDrafts})(request);
});
