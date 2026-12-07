import { SupabaseHubRepository } from './supabase-repository.ts';
import { loadAccountAssignment } from './account-assignment.ts';
import { prepareBundleForDelivery, shapeBootstrap } from './hub-core.ts';
import { evaluatePrivateAthleteEntitlement, shapePrivateAthleteBootstrap } from './private-athlete-core.ts';
import { shapeParentBootstrap } from './parent-core.ts';
import { verifyDeliveredVideos } from './publication-video-readback.mjs';

// Same recipient assignment and shaping checks for both authorized verification channels.
export async function verifyRecipientDelivery(db:any,r:any){
  const repo=new SupabaseHubRepository(db);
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
    return {days:expectedDays.size,blocks:expectedBlocks.size,exercise_video_mappings:videoCounts[0].structured,instruction_video_mappings:videoCounts[0].textLinks};
}
