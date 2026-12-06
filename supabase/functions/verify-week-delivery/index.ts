import { createClient } from 'npm:@supabase/supabase-js@2';
import { SupabaseHubRepository } from '../_shared/supabase-repository.ts';
import { loadAccountAssignment } from '../_shared/account-assignment.ts';
import { prepareBundleForDelivery, shapeBootstrap } from '../_shared/hub-core.ts';
import { evaluatePrivateAthleteEntitlement, shapePrivateAthleteBootstrap } from '../_shared/private-athlete-core.ts';
import { shapeParentBootstrap } from '../_shared/parent-core.ts';
import { verifyDeliveredVideos } from '../_shared/publication-video-readback.mjs';

const headers = {'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS',
  'access-control-allow-headers':'authorization, apikey, content-type, x-client-info',
  'content-type':'application/json','cache-control':'no-store'};
const reply = (status:number, body:unknown) => new Response(JSON.stringify(body), {status,headers});

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null,{status:204,headers});
  if (req.method !== 'POST') return reply(405,{message:'POST required'});
  const auth=req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return reply(401,{message:'Coach sign-in required'});
  const url=Deno.env.get('SUPABASE_URL')!;
  const coach=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{authorization:auth}}});
  const {data:{user},error:authError}=await coach.auth.getUser(auth.slice(7));
  if (authError || !user) return reply(401,{message:'Coach sign-in required'});
  const input=await req.json().catch(()=>null);
  if (!input || typeof input.receipt_id !== 'string') return reply(400,{message:'Receipt required'});
  // Coach RLS resolves the receipt before any service-role read. Ignore recipient IDs from callers.
  const {data:r,error}=await coach.from('week_delivery_receipts').select('id,programme_week_id,target_id,target_type,revision,version_id').eq('id',input.receipt_id).maybeSingle();
  if (error || !r) return reply(403,{message:'Receipt unavailable to this account'});
  const db=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
  const repo=new SupabaseHubRepository(db);
  try {
    const {data:version,error:ve}=await db.from('programme_versions').select('snapshot').eq('id',r.version_id).single();
    if (ve || version?.snapshot?.type!=='approved_week') throw Error();
    const expected=version.snapshot.data;
    let bundle:any;
    const views:any[]=[];
    if (r.target_type==='athlete') {
      const {data:a,error:ae}=await db.from('athletes').select('id,full_name,display_name,programme_id,cohort_id,current_week,access_status,access_reason,payment_status,parent_user_id,athlete_user_id,exercise_substitutions,coach_note').eq('id',r.target_id).single();
      if (ae || evaluatePrivateAthleteEntitlement(a)!=='ACTIVE' || !(a.parent_user_id || a.athlete_user_id)) throw Error();
      bundle=await loadAccountAssignment(a,repo);
      if (!bundle?.week) throw Error();
      if (a.parent_user_id) views.push(shapeParentBootstrap(a,bundle));
      if (a.athlete_user_id) views.push(shapePrivateAthleteBootstrap(a,bundle));
    } else {
      bundle=prepareBundleForDelivery(await repo.loadCurrentProgramme(r.target_id));
      if (!bundle?.week) throw Error();
      for (const role of ['athlete','staff'] as const) views.push(shapeBootstrap({...bundle,role}));
    }
    if (bundle.week.id!==r.programme_week_id || bundle.programme.id!==expected.week.programme_id) throw Error();
    const expectedDays=new Set(expected.days.map((d:any)=>d.day.id));
    const expectedBlocks=new Set(expected.days.flatMap((d:any)=>d.blocks.map((b:any)=>b.id)));
    if (expectedBlocks.size!==bundle.blocks.length || bundle.blocks.some((b:any)=>!expectedBlocks.has(b.id))) throw Error();
    const videoCounts=[];
    for (const view of views) {
      const sessions=view.programme.sessions;
      if (view.programme.week!==expected.week.week_number || sessions.length!==expectedDays.size ||
        sessions.some((s:any)=>!expectedDays.has(s.id)||s.locked)) throw Error();
      for (const session of sessions) {
        const blocks=bundle.blocks.filter((b:any)=>b.training_day_id===session.id).sort((a:any,b:any)=>(a.sort_order||0)-(b.sort_order||0));
        const rows=blocks.flatMap((b:any)=>b.content?.prescriptions||[]).filter((p:any)=>p.exerciseCode);
        if (session.prescriptions.length!==rows.length || rows.some((p:any,i:number)=>
          session.prescriptions[i]?.exerciseCode!==p.exerciseCode || session.prescriptions[i]?.dosage!==p.dosage)) throw Error();
      }
      videoCounts.push(verifyDeliveredVideos(view,bundle));
    }
    if (!videoCounts.length || videoCounts.some(c=>c.structured!==videoCounts[0].structured||c.textLinks!==videoCounts[0].textLinks)) throw Error();
    const {data:stamp,error:writeError}=await db.rpc('finish_week_readback',{p_receipt:r.id,p_revision:r.revision});
    if (writeError || !stamp) throw Error();
    return reply(200,{receipt_id:r.id,verified_at:stamp,days:expectedDays.size,blocks:expectedBlocks.size,exercise_video_mappings:videoCounts[0].structured,instruction_video_mappings:videoCounts[0].textLinks});
  } catch {
    return reply(409,{message:'Recipient readback did not match the approved week. Retry verification or review the assignment.'});
  }
});
