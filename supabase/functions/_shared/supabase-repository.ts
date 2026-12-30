import { loadReviewedBlockExercises } from './workout-delivery.ts';
type SupabaseClient = any;

const PROFESSIONAL_MEMBER_FIELDS = [
  'id', 'user_id', 'first_name', 'last_name', 'email', 'member_type', 'founding_member',
  'membership_price', 'membership_status', 'paid', 'primary_goals', 'work_environment',
  'training_environment', 'preferred_duration', 'current_frequency', 'equipment',
  'training_experience', 'limitations', 'onboarding_complete', 'selected_plan',
  'selected_plan_label', 'selected_plan_price', 'cohort_id', 'access_status',
  'access_reason', 'payment_status', 'programme_start_date',
  'coach_note', 'exercise_substitutions',
].join(',');

const PARENT_ATHLETE_FIELDS = [
  'id', 'parent_user_id', 'athlete_user_id', 'athlete_email', 'parent_first_name', 'parent_last_name', 'parent_email',
  'full_name', 'display_name', 'cohort_id', 'programme_id', 'current_week', 'access_status', 'paid',
  'access_reason', 'payment_status', 'programme_start_date',
  'coach_note', 'exercise_substitutions',
  'onboarding_complete', 'onboarding_data', 'personal_bests',
].join(',');

// The interim client is deliberately dynamic; callers may supply a typed result explicitly.
function assertResult<T = any>(result: { data: T; error: any }, operation: string): T {
  if (result.error) throw new Error(`${operation}: ${result.error.message}`);
  return result.data;
}

export class SupabaseHubRepository {
  private client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  async checkinRpc(name:string,args:Record<string,unknown>) {
    const result=await this.client.rpc(name,args);
    if(result.error){
      const error:any=new Error('Check-in service is unavailable.');
      if(/changed|retry|not due/i.test(result.error.message))error.code='CHECKIN_CONFLICT';
      throw error;
    }
    return result.data;
  }
  async weeklyCheckinState(actor:string,audience:string){return this.checkinRpc('weekly_checkin_state',{p_actor:actor,p_audience:audience});}
  async openWeeklyEndCheckin(actor:string,audience:string){return this.checkinRpc('open_weekly_end_checkin',{p_actor:actor,p_audience:audience});}
  async saveWeeklyCheckin(actor:string,audience:string,requirement:string,submission:string,payload:any,revision:number,safety:boolean){return this.checkinRpc('save_weekly_checkin',{p_actor:actor,p_audience:audience,p_requirement:requirement,p_submission:submission,p_payload:payload,p_expected_revision:revision,p_safety:safety});}
  async reportWeeklyCheckinIssue(actor:string,audience:string,submission:string,payload:any,safety:boolean){return this.checkinRpc('report_weekly_checkin_issue',{p_actor:actor,p_audience:audience,p_submission:submission,p_payload:payload,p_safety:safety});}
  async isCheckinAdmin(userId:string){return Boolean(assertResult(await this.client.from('admin_profiles').select('user_id').eq('user_id',userId).maybeSingle(),'Admin lookup failed'));}
  async checkinAdminOverview(){
    const [athletes,requirements,holds,issues,config]=await Promise.all([
      this.client.from('athletes').select('id,full_name,display_name,access_status,checkin_timezone').in('access_status',['active','paused']).or('parent_user_id.not.is.null,athlete_user_id.not.is.null'),
      this.client.from('weekly_checkin_requirements').select('*,feedback:feedback_id(payload,status,reviewed_at,admin_reply)').order('period_start',{ascending:false}).limit(1000),
      this.client.from('weekly_checkin_holds').select('*,feedback:feedback_id(payload,status)').is('released_at',null).order('created_at',{ascending:false}),
      this.client.from('feedback').select('id,athlete_id,payload,status,created_at,reviewed_at,admin_reply').eq('feedback_type','athlete_issue').eq('payload->>formVersion','2.0').order('created_at',{ascending:false}).limit(100),
      this.client.from('weekly_checkin_config').select('*').single(),
    ]);
    return {athletes:assertResult(athletes,'Athlete review lookup failed'),requirements:assertResult(requirements,'Check-in review lookup failed'),holds:assertResult(holds,'Safety review lookup failed'),issues:assertResult(issues,'Issue review lookup failed'),config:assertResult(config,'Check-in config lookup failed')};
  }
  async releaseWeeklyCheckinHold(admin:string,hold:string,generation:number,note:string){return this.checkinRpc('release_weekly_checkin_hold',{p_admin:admin,p_hold:hold,p_generation:generation,p_note:note});}
  async reviewWeeklyCheckinFeedback(id:string,note:string){
    const result=await this.client.from('feedback').update({status:'reviewed',reviewed_at:new Date().toISOString(),admin_reply:note}).eq('id',id).in('feedback_type',['mandatory_week_start','mandatory_week_end','athlete_issue']).select('id').single();
    return {reviewed:true,id:assertResult(result,'Feedback review failed').id};
  }
  async findProfessionalMember(userId: string) {
    return assertResult(
      await this.client.from('professional_members')
        .select(PROFESSIONAL_MEMBER_FIELDS)
        .eq('user_id', userId)
        .maybeSingle(),
      'Professional member lookup failed',
    );
  }

  async ensureProfessionalMember(user: { id: string; email?: string; user_metadata?: any }) {
    const existing = await this.findProfessionalMember(user.id);
    if (existing) return existing;
    const payload = {
      user_id: user.id,
      first_name: typeof user.user_metadata?.first_name === 'string' ? user.user_metadata.first_name.trim() : '',
      last_name: typeof user.user_metadata?.last_name === 'string' ? user.user_metadata.last_name.trim() : '',
      email: user.email || '',
      member_type: 'professional',
      founding_member: true,
    };
    return assertResult(
      await this.client.from('professional_members')
        .insert(payload)
        .select(PROFESSIONAL_MEMBER_FIELDS)
        .single(),
      'Professional member creation failed',
    );
  }

  async updateProfessionalOnboarding(userId: string, safeFields: Record<string, unknown>) {
    return assertResult(
      await this.client.from('professional_members')
        .update(safeFields)
        .eq('user_id', userId)
        .select(PROFESSIONAL_MEMBER_FIELDS)
        .single(),
      'Professional onboarding update failed',
    );
  }

  async findParentAthlete(userId: string) {
    return assertResult(
      await this.client.from('athletes')
        .select(PARENT_ATHLETE_FIELDS)
        .eq('parent_user_id', userId)
        .maybeSingle(),
      'Parent athlete lookup failed',
    );
  }

  async ensureParentAthlete(user: { id: string; email?: string; user_metadata?: any }) {
    const existing = await this.findParentAthlete(user.id);
    if (existing) return existing;
    const athleteFirst = typeof user.user_metadata?.athlete_first_name === 'string'
      ? user.user_metadata.athlete_first_name.trim() : '';
    const athleteLast = typeof user.user_metadata?.athlete_last_name === 'string'
      ? user.user_metadata.athlete_last_name.trim() : '';
    const payload = {
      parent_user_id: user.id,
      parent_first_name: typeof user.user_metadata?.first_name === 'string' ? user.user_metadata.first_name.trim() : '',
      parent_last_name: typeof user.user_metadata?.last_name === 'string' ? user.user_metadata.last_name.trim() : '',
      parent_email: user.email || '',
      full_name: [athleteFirst, athleteLast].filter(Boolean).join(' '),
      display_name: athleteFirst,
      access_status: 'pending',
    };
    const result = await this.client.from('athletes').insert(payload).select(PARENT_ATHLETE_FIELDS).single();
    if (result.error?.code === '23505') {
      const linked = await this.findParentAthlete(user.id);
      if (linked) return linked;
    }
    return assertResult(result, 'Parent athlete creation failed');
  }

  async updateParentOnboarding(userId: string, safeFields: Record<string, unknown>) {
    // Only the server-validated answers cross this boundary. Identity, access and
    // assignments are never writable through setup, including legacy payloads.
    return assertResult(await this.client.rpc('save_parent_athlete_setup', {
      p_parent_user_id: userId,
      p_answers: safeFields.onboarding_data,
      p_complete: safeFields.onboarding_complete === true,
    }), 'Parent onboarding update failed');
  }

  async findPrivateAthlete(userId: string) {
    return assertResult(
      await this.client.from('athletes')
        .select(PARENT_ATHLETE_FIELDS)
        .eq('athlete_user_id', userId)
        .maybeSingle(),
      'Private athlete lookup failed',
    );
  }

  async ensurePrivateAthlete(user: { id: string; email?: string; user_metadata?: any }) {
    const existing = await this.findPrivateAthlete(user.id);
    if (existing) return existing;
    const firstName = typeof user.user_metadata?.first_name === 'string' ? user.user_metadata.first_name.trim() : '';
    const lastName = typeof user.user_metadata?.last_name === 'string' ? user.user_metadata.last_name.trim() : '';
    return assertResult(
      await this.client.from('athletes')
        .insert({
          athlete_user_id: user.id,
          athlete_email: user.email || '',
          full_name: [firstName, lastName].filter(Boolean).join(' '),
          display_name: firstName,
          access_status: 'pending',
        })
        .select(PARENT_ATHLETE_FIELDS)
        .single(),
      'Private athlete creation failed',
    );
  }

  async updatePrivateAthleteOnboarding(userId: string, safeFields: Record<string, unknown>) {
    return assertResult(
      await this.client.from('athletes')
        .update(safeFields)
        .eq('athlete_user_id', userId)
        .select(PARENT_ATHLETE_FIELDS)
        .single(),
      'Private athlete onboarding update failed',
    );
  }

  async findAccessCode(codeHash: string) {
    return assertResult(
      await this.client.from('access_codes')
        .select('id,status,code_type,cohort_id,athlete_id,staff_id,expires_at')
        .eq('code_hash', codeHash)
        .eq('status', 'active')
        .maybeSingle(),
      'Access lookup failed',
    );
  }

  async createSession(row: Record<string, unknown>) {
    assertResult(await this.client.from('hub_sessions').insert(row), 'Session creation failed');
  }

  async findAccessCodeById(id: string) {
    return assertResult(
      await this.client.from('access_codes')
        .select('id,status,code_type,cohort_id,athlete_id,staff_id,expires_at')
        .eq('id', id)
        .maybeSingle(),
      'Access status lookup failed',
    );
  }

  async touchCode(id: string, at: string) {
    assertResult(await this.client.from('access_codes').update({ last_used_at: at }).eq('id', id), 'Code update failed');
  }

  async findSession(tokenHash: string) {
    return assertResult(
      await this.client.from('hub_sessions')
        .select('id,role,cohort_id,athlete_id,staff_id,access_code_id,revoked_at,expires_at')
        .eq('token_hash', tokenHash)
        .maybeSingle(),
      'Session lookup failed',
    );
  }

  async recordHubVisit(kind: string, athleteId: string | null, staffId: string | null, actorId: string | null) {
    return assertResult(await this.client.rpc('record_hub_visit', {
      p_kind: kind, p_athlete: athleteId, p_staff: staffId, p_actor: actorId,
    }), 'Hub visit tracking unavailable') === true;
  }

  async touchSession(id: string, at: string) {
    assertResult(await this.client.from('hub_sessions').update({ last_active_at: at }).eq('id', id), 'Session update failed');
  }

  async findSchoolAthlete(id: string) {
    return assertResult(await this.client.from('athletes')
      .select('id,display_name,athlete_type,organization_id,cohort_id,programme_id,access_status,form_tier,onboarding_data')
      .eq('id',id).maybeSingle(), 'School athlete lookup failed');
  }

  async findSchoolStaff(id: string) {
    return assertResult(await this.client.from('staff_profiles')
      .select('id,full_name,display_name,access_status,access_profile').eq('id',id).maybeSingle(), 'School staff lookup failed');
  }

  async consumeLoginAttempt(key: string) {
    return assertResult(await this.client.rpc('consume_hub_access_attempt',{p_key:key}), 'Login limit unavailable') === true;
  }
  async attendanceProgramme(id: string) {
    return assertResult(await this.client.from('programmes').select('id,duration_weeks').eq('id',id).maybeSingle(), 'Attendance programme lookup failed');
  }
  async readSchoolAttendance(cohort: string, programme: string, week: number) {
    return assertResult(await this.client.from('school_attendance').select('athlete_id,session_number,session_date,status,recorded_at')
      .eq('cohort_id',cohort).eq('programme_id',programme).eq('week_number',week), 'Attendance lookup failed') || [];
  }
  async saveSchoolAttendance(rows: any[]) {
    assertResult(await this.client.from('school_attendance').upsert(rows,{onConflict:'cohort_id,programme_id,week_number,athlete_id,session_number'}), 'Attendance save failed');
  }

  async schoolCompletionSummary(cohortId: string, programmeId: string, week: number) {
    const roster=await this.listSchoolRoster(cohortId);
    const ids=roster.map((a:any)=>a.id);
    if(!ids.length)return [];
    const rows:any=assertResult(await this.client.from('workout_item_completions')
      .select('athlete_id,completed,completed_at').in('athlete_id',ids)
      .eq('programme_key',programmeId).eq('week_number',week).eq('completed',true), 'School completion lookup failed') || [];
    return ids.map((id:string)=>({athleteId:id,recordedItems:rows.filter((r:any)=>r.athlete_id===id).length}));
  }

  async assignedToolkits(programmeId: string, subject: 'athlete_id'|'cohort_id', id: string, coach: boolean, editionIds?: string[]) {
    if (editionIds?.length === 0) return [];
    const field = coach ? 'coach_content' : 'athlete_content';
    let query = this.client.from('hub_toolkit_assignments')
      .select('edition:hub_toolkit_editions!inner('+field+',published_at)')
      .eq('programme_id',programmeId).eq(subject,id)
      .lte('edition.published_at',new Date().toISOString());
    if (editionIds) query = query.in('edition_id',editionIds);
    // Coach-only editions must never be projected to any athlete.
    if (!coach) query = query.eq('coach_only',false);
    const rows = assertResult(await query, 'Toolkit lookup failed');
    return (rows || []).map((row:any)=>row.edition[field]);
  }

  async assignedCoaches(cohortId: string) {
    const rows = assertResult(await this.client.from('staff_cohorts')
      .select('profile:staff_profiles!inner(display_name,access_status,access_profile)')
      .eq('cohort_id',cohortId).eq('profile.access_status','active'), 'Staff allocation lookup failed');
    return (rows || []).filter((row:any)=>row.profile.access_profile !== 'sports_director')
      .map((row:any)=>row.profile.display_name || 'Assigned coach');
  }

  async listSchoolRoster(cohortId: string) {
    return assertResult(await this.client.from('athletes')
      .select('id,display_name,cohort_id,access_status').eq('cohort_id',cohortId)
      .eq('athlete_type','school').eq('access_status','active').order('display_name'), 'School roster lookup failed') || [];
  }

  async isStaffAssigned(staffId: string, cohortId: string) {
    return !!assertResult(await this.client.from('staff_cohorts').select('staff_id')
      .eq('staff_id',staffId).eq('cohort_id',cohortId).maybeSingle(), 'Staff assignment lookup failed');
  }

  async revokeSession(id: string, at: string) {
    assertResult(await this.client.from('hub_sessions').update({revoked_at:at}).eq('id',id), 'Session revoke failed');
  }

  async institutionalRevision(cohortId: string) {
    return assertResult(await this.client.from('institutional_hub_revisions')
      .select('organization_id,programme_id,enabled,manifest').eq('cohort_id',cohortId)
      .order('revision',{ascending:false}).limit(1).maybeSingle(), 'Institutional enrollment lookup failed');
  }

  async findCohort(id: string) {
    return assertResult(
      await this.client.from('cohorts')
        .select('id,name,status,organization_id,programme_id,current_week')
        .eq('id', id)
        .maybeSingle(),
      'Cohort status lookup failed',
    );
  }

  async loadCurrentProgramme(cohortId: string) {
    const cohort = assertResult(
      await this.client.from('cohorts')
        .select('id,name,current_week,status,programme_id,tier,start_date,expected_sessions_per_week')
        .eq('id', cohortId)
        .eq('status', 'live')
        .maybeSingle(),
      'Cohort lookup failed',
    );
    if (!cohort?.programme_id) return null;

    const programme = assertResult(
      await this.client.from('programmes')
        .select('id,name,duration_weeks,sport')
        .eq('id', cohort.programme_id)
        .maybeSingle(),
      'Programme lookup failed',
    );
    if (!programme) return null;

    let weekQuery = this.client.from('programme_weeks')
        .select('id,programme_id,week_number,phase,weekly_objective,running_focus,strength_focus,event_focus,athlete_education,status,verification_status,published_at,scheduled_for')
        .eq('programme_id', programme.id)
        .eq('week_number', cohort.current_week)
        .in('status', ['live', 'completed'])
        .eq('verification_status', 'verified')
        .not('published_at', 'is', null);
    if (cohort.tier) {
      const tier = assertResult(
        await this.client.from('programme_tiers')
          .select('id')
          .eq('programme_id', programme.id)
          .eq('name', cohort.tier)
          .maybeSingle(),
        'Programme tier lookup failed',
      );
      if (!tier) return { cohort, programme, week: null, trainingDays: [], blocks: [], exercises: [] };
      weekQuery = weekQuery.eq('tier_id', tier.id);
    } else {
      weekQuery = weekQuery.is('tier_id', null);
    }
    const week = assertResult(
      await weekQuery.maybeSingle(),
      'Programme week lookup failed',
    );
    if (!week) return { cohort, programme, week: null, trainingDays: [], blocks: [], exercises: [] };

    const trainingDays = assertResult(
      await this.client.from('training_days')
        .select('id,programme_week_id,day_key,title,intensity,objective,duration,sort_order,playlist_id,playlist_url')
        .eq('programme_week_id', week.id)
        .order('sort_order'),
      'Training days lookup failed',
    ) || [];
    const dayIds = trainingDays.map((day: any) => day.id);
    const blocks = dayIds.length ? (assertResult(
      await this.client.from('session_blocks')
        .select('id,training_day_id,block_type,title,sort_order,content,athlete_note,staff_note')
        .in('training_day_id', dayIds)
        .order('sort_order'),
      'Session blocks lookup failed',
    ) || []) : [];
    const referencedCodes = [...new Set(blocks.flatMap((block: any) => {
      const legacyCodes = Array.isArray(block?.content?.exerciseCodes) ? block.content.exerciseCodes : [];
      const prescriptions = Array.isArray(block?.content?.prescriptions) ? block.content.prescriptions : [];
      const prescriptionCodes = prescriptions.flatMap((item: any) => [item?.exerciseCode, item?.alternativeExerciseCode]);
      return [...legacyCodes, ...prescriptionCodes]
        .filter((code: unknown) => typeof code === 'string' && code.trim())
        .map((code: string) => code.trim());
    }))];
    const exercises = referencedCodes.length ? (assertResult(
      await this.client.from('exercises')
        .select('id,code,name,category_slug,categories,video_id,video_url,description,purpose,coaching_cues,default_dosage,display_order,active')
        .in('code', referencedCodes)
        .eq('active', true)
        .order('display_order'),
      'Exercise lookup failed',
    ) || []) : [];

    return { cohort, programme, week, trainingDays, blocks, exercises: await loadReviewedBlockExercises(this.client, blocks, exercises) };
  }

  async findCohortContext(id: string) { return assertResult(await this.client.from('cohorts').select('id,status,current_week,programme_id,tier').eq('id',id).maybeSingle(),'Cohort context lookup failed'); }
  async findFeedbackBySubmissionId(submissionId: string) {
    const current = assertResult(await this.client.from('feedback')
      .select('id,status,athlete_id,staff_id,cohort_id,week_number,feedback_type,payload')
      .contains('payload', {submissionId}).limit(1).maybeSingle(), 'Feedback duplicate lookup failed');
    if (current) return current;
    // Older weekly answers are retained when a new response replaces the live row.
    // A delayed retry must acknowledge its original submission, never overwrite the newer one.
    const revision = assertResult(await this.client.from('feedback_revision_events')
      .select('after_record')
      .contains('after_record', {payload:{submissionId}})
      .order('sequence_id', {ascending:false})
      .limit(1).maybeSingle(), 'Feedback history duplicate lookup failed');
    const historical = revision?.after_record;
    return historical && historical.payload?.submissionId === submissionId ? historical : null;
  }
  async findFeedbackForContext({athleteId,staffId,cohortId,weekNumber,feedbackType}:any){let query=this.client.from('feedback').select('id,status').eq('feedback_type',feedbackType).eq('week_number',weekNumber);query=athleteId?query.eq('athlete_id',athleteId):query.is('athlete_id',null);query=staffId?query.eq('staff_id',staffId):query.is('staff_id',null);query=cohortId?query.eq('cohort_id',cohortId):query.is('cohort_id',null);return assertResult(await query.limit(1).maybeSingle(),'Feedback context lookup failed');}
  async insertFeedback(row:Record<string,unknown>){return assertResult(await this.client.from('feedback').insert(row).select('id,status').single(),'Feedback insert failed');}
  async updateFeedback(id:string,row:Record<string,unknown>){return assertResult(await this.client.from('feedback').update(row).eq('id',id).select('id,status').single(),'Feedback update failed');}
  async listPublishedWeeks(cohortId:string){const cohort=await this.findCohortContext(cohortId);if(!cohort?.programme_id||cohort.status!=='live')return[];let query=this.client.from('programme_weeks').select('id,week_number,phase,weekly_objective,published_at').eq('programme_id',cohort.programme_id).lt('week_number',cohort.current_week).in('status',['live','completed']).eq('verification_status','verified').not('published_at','is',null).order('week_number',{ascending:false});if(cohort.tier){const tier=assertResult(await this.client.from('programme_tiers').select('id').eq('programme_id',cohort.programme_id).eq('name',cohort.tier).maybeSingle(),'Programme tier lookup failed');if(!tier)return[];query=query.eq('tier_id',tier.id);}else query=query.is('tier_id',null);return assertResult(await query,'Programme history lookup failed')||[];}
  async loadProgrammeWeek(cohortId:string,weekNumber:number){const cohort=assertResult(await this.client.from('cohorts').select('id,name,current_week,status,programme_id,tier,start_date,expected_sessions_per_week').eq('id',cohortId).eq('status','live').maybeSingle(),'Cohort lookup failed');if(!cohort?.programme_id||!Number.isInteger(weekNumber)||weekNumber<1||weekNumber>=cohort.current_week)return null;const programme=assertResult(await this.client.from('programmes').select('id,name,duration_weeks,sport').eq('id',cohort.programme_id).maybeSingle(),'Programme lookup failed');if(!programme)return null;let weekQuery=this.client.from('programme_weeks').select('id,programme_id,week_number,phase,weekly_objective,running_focus,strength_focus,event_focus,athlete_education,status,verification_status,published_at,scheduled_for').eq('programme_id',programme.id).eq('week_number',weekNumber).in('status',['live','completed']).eq('verification_status','verified').not('published_at','is',null);if(cohort.tier){const tier=assertResult(await this.client.from('programme_tiers').select('id').eq('programme_id',programme.id).eq('name',cohort.tier).maybeSingle(),'Programme tier lookup failed');if(!tier)return null;weekQuery=weekQuery.eq('tier_id',tier.id);}else weekQuery=weekQuery.is('tier_id',null);const week=assertResult(await weekQuery.maybeSingle(),'Programme history week lookup failed');if(!week)return null;const trainingDays=assertResult(await this.client.from('training_days').select('id,programme_week_id,day_key,title,intensity,objective,duration,sort_order,playlist_id,playlist_url').eq('programme_week_id',week.id).order('sort_order'),'Training days lookup failed')||[];const dayIds=trainingDays.map((day:any)=>day.id);const blocks=dayIds.length?(assertResult(await this.client.from('session_blocks').select('id,training_day_id,block_type,title,sort_order,content,athlete_note,staff_note').in('training_day_id',dayIds).order('sort_order'),'Session blocks lookup failed')||[]):[];const referencedCodes=[...new Set(blocks.flatMap((block:any)=>{const legacy=Array.isArray(block?.content?.exerciseCodes)?block.content.exerciseCodes:[];const prescriptions=Array.isArray(block?.content?.prescriptions)?block.content.prescriptions:[];return[...legacy,...prescriptions.flatMap((item:any)=>[item?.exerciseCode,item?.alternativeExerciseCode])].filter((code:unknown)=>typeof code==='string'&&code.trim()).map((code:string)=>code.trim());}))];const exercises=referencedCodes.length?(assertResult(await this.client.from('exercises').select('id,code,name,category_slug,categories,video_id,video_url,description,purpose,coaching_cues,default_dosage,display_order,active').in('code',referencedCodes).eq('active',true).order('display_order'),'Exercise lookup failed')||[]):[];return{cohort,programme,week,trainingDays,blocks,exercises:await loadReviewedBlockExercises(this.client,blocks,exercises)};}


  async loadAssignedProgramme(athlete: any, requestedWeek?: number) {
    const programmeId = athlete?.programme_id;
    const weekNumber = Number.isInteger(requestedWeek) ? requestedWeek : (Number.isInteger(athlete?.current_week) ? athlete.current_week : 1);
    if (!programmeId) return null;

    const programme = assertResult(
      await this.client.from('programmes')
        .select('id,name,duration_weeks,sport')
        .eq('id', programmeId)
        .eq('status', 'live')
        .maybeSingle(),
      'Assigned programme lookup failed',
    );
    if (!programme) return null;

    const week = assertResult(
      await this.client.from('programme_weeks')
        .select('id,programme_id,week_number,phase,weekly_objective,running_focus,strength_focus,event_focus,athlete_education,status,verification_status,published_at,scheduled_for')
        .eq('programme_id', programme.id)
        .eq('week_number', weekNumber)
        .in('status', ['live', 'completed'])
        .eq('verification_status', 'verified')
        .not('published_at', 'is', null)
        .is('tier_id', null)
        .maybeSingle(),
      'Assigned programme week lookup failed',
    );

    const cohort = {
      id: athlete.id,
      name: `${athlete.full_name || athlete.display_name || 'Private Athlete'} — Individual Private Athlete`,
      current_week: weekNumber,
      status: 'live',
      programme_id: programme.id,
      tier: null,
      start_date: athlete.programme_start_date || '',
      expected_sessions_per_week: 7,
    };

    if (!week) return { cohort, programme, week: null, trainingDays: [], blocks: [], exercises: [] };

    const trainingDays = assertResult(
      await this.client.from('training_days')
        .select('id,programme_week_id,day_key,title,intensity,objective,duration,sort_order,playlist_id,playlist_url')
        .eq('programme_week_id', week.id)
        .order('sort_order'),
      'Assigned training days lookup failed',
    ) || [];

    const dayIds = trainingDays.map((day: any) => day.id);
    const blocks = dayIds.length ? (assertResult(
      await this.client.from('session_blocks')
        .select('id,training_day_id,block_type,title,sort_order,content,athlete_note,staff_note')
        .in('training_day_id', dayIds)
        .order('sort_order'),
      'Assigned session blocks lookup failed',
    ) || []) : [];

    const referencedCodes = [...new Set(blocks.flatMap((block: any) => {
      const legacyCodes = Array.isArray(block?.content?.exerciseCodes) ? block.content.exerciseCodes : [];
      const prescriptions = Array.isArray(block?.content?.prescriptions) ? block.content.prescriptions : [];
      return [...legacyCodes, ...prescriptions.flatMap((item: any) => [item?.exerciseCode, item?.alternativeExerciseCode])]
        .filter((code: unknown) => typeof code === 'string' && code.trim())
        .map((code: string) => code.trim());
    }))];

    const exercises = referencedCodes.length ? (assertResult(
      await this.client.from('exercises')
        .select('id,code,name,category_slug,categories,video_id,video_url,description,purpose,coaching_cues,default_dosage,display_order,active')
        .in('code', referencedCodes)
        .eq('active', true)
        .order('display_order'),
      'Assigned exercise lookup failed',
    ) || []) : [];

    return { cohort, programme, week, trainingDays, blocks, exercises: await loadReviewedBlockExercises(this.client, blocks, exercises) };
  }

  async listAssignedProgrammeSchedule(athlete: any) {
    if (!athlete?.programme_id) return [];
    return assertResult(
      await this.client.from('programme_weeks')
        .select('week_number,phase,weekly_objective,scheduled_for,status,verification_status,published_at')
        .eq('programme_id', athlete.programme_id)
        .is('tier_id', null)
        .in('status', ['live', 'completed']).eq('verification_status', 'verified').not('published_at', 'is', null)
        .order('week_number', { ascending: true }),
      'Assigned programme schedule lookup failed',
    ) || [];
  }

  async listAssignedUpcomingWeeks(athlete: any) {
    if (!athlete?.programme_id) return [];
    const currentWeek = Number.isInteger(athlete.current_week) ? athlete.current_week : 1;
    return assertResult(
      await this.client.from('programme_weeks')
        .select('week_number,phase,weekly_objective,scheduled_for,status,verification_status,published_at')
        .eq('programme_id', athlete.programme_id)
        .gt('week_number', currentWeek)
        .in('status', ['live', 'completed']).eq('verification_status', 'verified').not('published_at', 'is', null)
        .is('tier_id', null)
        .in('status', ['live', 'completed']).eq('verification_status', 'verified').not('published_at', 'is', null)
        .order('week_number', { ascending: true }),
      'Assigned upcoming weeks lookup failed',
    ) || [];
  }

  async listAssignedPublishedWeeks(athlete: any) {
    if (!athlete?.programme_id) return [];
    return assertResult(
      await this.client.from('programme_weeks')
        .select('id,week_number,phase,weekly_objective,published_at')
        .eq('programme_id', athlete.programme_id)
        .lt('week_number', Number.isInteger(athlete.current_week) ? athlete.current_week : 1)
        .in('status', ['live', 'completed'])
        .eq('verification_status', 'verified')
        .not('published_at', 'is', null)
        .is('tier_id', null)
        .order('week_number', { ascending: false }),
      'Assigned programme history lookup failed',
    ) || [];
  }

  async loadAssignedProgrammeWeek(athlete: any, weekNumber: number) {
    const currentWeek = Number.isInteger(athlete?.current_week) ? athlete.current_week : 1;
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber >= currentWeek) return null;
    return this.loadAssignedProgramme(athlete, weekNumber);
  }

  async loadAssignedVisibleWeek(athlete: any, weekNumber: number) {
    const currentWeek = Number.isInteger(athlete?.current_week) ? athlete.current_week : 1;
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > currentWeek + 1) return null;
    return this.loadAssignedProgramme(athlete, weekNumber);
  }

  async loadExercisesByCodes(codes: string[]) {
    if (!codes.length) return [];
    return assertResult(
      await this.client.from('exercises')
        .select('id,code,name,category_slug,categories,video_id,video_url,description,purpose,coaching_cues,default_dosage,display_order,active')
        .in('code', codes)
        .eq('active', true)
        .order('display_order'),
      'Replacement exercise lookup failed',
    ) || [];
  }
}
