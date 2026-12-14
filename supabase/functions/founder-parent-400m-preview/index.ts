import {createClient} from 'npm:@supabase/supabase-js@2.95.0';
import {makePreviewApi,parentVerifier} from './handler.mjs';
// Injected privately at deployment, never commit account IDs or athlete content.
import {allowedId,payload} from './private-config.mjs';
const url=Deno.env.get('SUPABASE_URL')||'';
const keys=Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
let key='';try{key=keys?JSON.parse(keys).default||'':''}catch{}
key||=Deno.env.get('SUPABASE_ANON_KEY')||'';
Deno.serve(async request=>makePreviewApi({payload,verify:async token=>{
 if(!url||!key)return false;
 const client=createClient(url,key,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
 return parentVerifier(client,allowedId)(token);
}})(request));
