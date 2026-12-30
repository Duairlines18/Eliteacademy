import {SupabaseHubRepository} from '../_shared/supabase-repository.ts';
import {authorizeSchoolIdentity} from '../_shared/school-identity.ts';
import {institutionalAccess,readSchoolDashboard} from '../_shared/hub-service.ts';
import {isCodeUsable} from '../_shared/hub-core.ts';
import {evaluateParentEntitlement} from '../_shared/parent-core.ts';
import {evaluatePrivateAthleteEntitlement} from '../_shared/private-athlete-core.ts';

const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
function ids(values:unknown):string[] {
  if (!Array.isArray(values) || values.some(v=>typeof v!=='string'||!uuid.test(v))) throw Error('Invalid scope');
  return [...new Set<string>(values)];
}
function rows(result:any) {
  if (result.error) throw Error('Review lookup unavailable');
  return result.data || [];
}
export async function resolveReviewSubjects(client:any, scope?:string) {
  if (!scope) return [];
  const config=JSON.parse(scope);
  const athleteIds=ids(config.athleteIds), cohortIds=ids(config.cohortIds);
  const subjects:any[]=[];
  if (athleteIds.length) {
    const athletes=rows(await client.from('athletes')
      .select('id,display_name,parent_user_id,athlete_user_id,programme_id,cohort_id,access_status,access_reason,payment_status')
      .in('id',athleteIds).eq('athlete_type','private').eq('access_status','active'));
    for (const a of athletes) {
      const parent=Boolean(a.parent_user_id);
      if ((!parent&&!a.athlete_user_id)||!a.display_name) continue;
      if ((parent?evaluateParentEntitlement(a):evaluatePrivateAthleteEntitlement(a))!=='ACTIVE') continue;
      subjects.push({key:'athlete-'+a.id,internalId:a.id,label:a.display_name,role:parent?'parent-athlete':'private-athlete',active:true});
    }
  }
  if (!cohortIds.length) return subjects;
  const repository=new SupabaseHubRepository(client);
  const cohorts=rows(await client.from('cohorts').select('id,status,organization_id,programme_id,current_week,organization:organizations(name)')
    .in('id',cohortIds).eq('status','live'));
  const codes=rows(await client.from('access_codes').select('code_type,cohort_id,athlete_id,staff_id,status,expires_at')
    .in('cohort_id',cohortIds).eq('status','active'));
  const seen=new Set<string>();
  for (const code of codes) {
    const cohort=cohorts.find((c:any)=>c.id===code.cohort_id);
    const role=code.staff_id?'staff':'athlete';
    if (!cohort?.organization?.name || (!code.staff_id&&!code.athlete_id) || !isCodeUsable(code,role)) continue;
    let identity;
    try { identity=await authorizeSchoolIdentity(repository,code,cohort,role); await institutionalAccess(repository,cohort,identity); }
    catch { continue; }
    const person=identity.staff||identity.athlete;
    if (!person?.display_name) continue;
    const category=role==='athlete'?'school-athlete':person.access_profile==='sports_director'?'sports-director':'school-coach';
    const key=[cohort.id,category,person.id].join('.');
    if (seen.has(key)) continue;
    seen.add(key);
    subjects.push({key,role:category,label:person.display_name,school:cohort.organization.name,active:true,
      identity,cohort,session:{role,cohort_id:cohort.id,athlete_id:code.athlete_id,staff_id:code.staff_id}});
  }
  return subjects;
}
export async function schoolProjection(client:any,subject:any,week?:number) {
  const repository=new SupabaseHubRepository(client);
  const institution=await institutionalAccess(repository,subject.cohort,subject.identity);
  const now=Date.now(),currentWeek=Number(subject.cohort.current_week);
  const history=(await repository.listPublishedWeeks(subject.cohort.id)).filter((w:any)=>Date.parse(w.published_at)<=now&&(!institution||institution.weeks.some((entry:any)=>entry.number===w.week_number)));
  if(week!==undefined&&week!==currentWeek&&!history.some((w:any)=>w.week_number===week))return null;
  const data=await readSchoolDashboard(repository,{...subject.identity,session:subject.session,institution},now,week===currentWeek?undefined:week);
  if (!data.performanceHubPilot || data.contentStatus!=='published') return null;
  const currentBundle=Number(data.programme.week)===currentWeek?null:await repository.loadCurrentProgramme(subject.cohort.id);
  const currentPublished=Number(data.programme.week)===currentWeek||Boolean(currentBundle?.week&&Date.parse(currentBundle.week.published_at)<=now&&currentBundle.week.verification_status==='verified'&&['live','completed'].includes(currentBundle.week.status)&&(!institution||institution.weeks.some((entry:any)=>entry.number===currentWeek)));
  const roster = new Map((data.roster||[]).map((a:any)=>[a.id,a.display_name]));
  const attendance = subject.identity.staff ? (await repository.readSchoolAttendance(subject.cohort.id,data.programme.id,data.programme.week))
    .filter((r:any)=>roster.has(r.athlete_id)).map((r:any)=>({name:roster.get(r.athlete_id),day:'Day '+r.session_number,status:r.status})) : [];
  return {formTier:data.athlete?.formTier,attendance,readOnly:true,contentStatus:'published',programme:data.programme,exercises:data.exercises,
    currentWeek,history:history.map((w:any)=>w.week_number),publishedWeeks:[...new Set([...(currentPublished?[currentWeek]:[]),...history.map((w:any)=>w.week_number)])].filter(Number.isSafeInteger).sort((a,b)=>a-b),
    toolkits:data.toolkits,branding:data.institutionalBrand,schoolBrandContext:{id:subject.cohort.id,organizationId:subject.cohort.organization_id},roster:data.roster?.map((a:any)=>({display_name:a.display_name})),
    assignedCoaches:data.assignedCoaches,completionCount:data.completionSummary?.reduce((n:number,a:any)=>n+Number(a.recordedItems||0),0)};
}
