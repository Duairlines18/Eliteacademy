import {validateInstitutionalDraft} from './institutional-config.mjs';
import {schoolPerformanceHubPilot} from './performance-hub-pilot.ts';
import {
  ACCESS_DENIED_MESSAGE,
  PROGRAMME_PENDING_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  isCodeUsable,
  isSessionUsable,
  prepareBundleForDelivery,
  shapeBootstrap,
  validateLoginInput,
} from './hub-core.ts';
import { saveFeedback } from './feedback-service.ts';
import { authorizeSchoolIdentity } from './school-identity.ts';

export async function institutionalAccess(repository: any, cohort: any, identity: any) {
  const revision = await repository.institutionalRevision?.(cohort.id);
  if (!revision) return null;
  if (!revision.enabled || !(identity.athlete || identity.staff)
      || revision.organization_id !== cohort.organization_id || revision.programme_id !== cohort.programme_id) {
    throw Error(ACCESS_DENIED_MESSAGE);
  }
  const draft = validateInstitutionalDraft(revision.manifest);
  if (draft.cohortId !== cohort.id || draft.organizationId !== cohort.organization_id
      || draft.programmeId !== cohort.programme_id) throw Error(ACCESS_DENIED_MESSAGE);
  return draft;
}

function classifyInstitutionalWeek(bundle: any, institution: any) {
  if (!institution) return;
  if (bundle.programme.id !== institution.programmeId || bundle.cohort.id !== institution.cohortId) {
    throw Error(ACCESS_DENIED_MESSAGE);
  }
  if (!bundle.week) return;
  const week = institution.weeks.find((w: any) => w.number === bundle.week.week_number);
  const kinds = new Map(week?.days.map((d: any) => [d.trainingDayId,d.kind]));
  if (!week || kinds.size !== bundle.trainingDays.length
      || bundle.trainingDays.some((d: any) => !kinds.has(d.id))) throw Error(PROGRAMME_PENDING_MESSAGE);
  bundle.trainingDays = bundle.trainingDays.map((d: any) => ({...d,sessionKind:kinds.get(d.id)}));
}

export async function exchangeAccessCode({ code, view, now = new Date(), repository, cryptoPort }: any) {
  let input;
  try {
    input = validateLoginInput({ code, view });
  } catch {
    throw new Error(ACCESS_DENIED_MESSAGE);
  }
  const codeHash = await cryptoPort.sha256(input.code);
  const record = await repository.findAccessCode(codeHash);
  if (!isCodeUsable(record, input.view, now)) throw new Error(ACCESS_DENIED_MESSAGE);
  if(input.code.length===8&&!record.athlete_id&&!record.staff_id)throw new Error(ACCESS_DENIED_MESSAGE);
  const cohort = await repository.findCohort(record.cohort_id);
  if (!cohort || cohort.status !== 'live') throw new Error(ACCESS_DENIED_MESSAGE);
  let identity;
  try { identity = await authorizeSchoolIdentity(repository, record, cohort, input.view); }
  catch { throw new Error(ACCESS_DENIED_MESSAGE); }

  await institutionalAccess(repository,cohort,identity);
  const rawToken = cryptoPort.randomToken();
  const tokenHash = await cryptoPort.sha256(rawToken);
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await repository.createSession({
    token_hash: tokenHash,
    role: input.view,
    cohort_id: record.cohort_id,
    access_code_id: record.id,
    athlete_id: identity.athlete?.id || null,
    staff_id: identity.staff?.id || null,
    expires_at: expiresAt,
  });
  await repository.touchCode(record.id, now.toISOString());
  return { token: rawToken, role: input.view, expiresAt };
}

export async function authorizeSchoolSession({ token, now = new Date(), repository, cryptoPort }: any) {
  if (typeof token !== 'string' || token.length < 16 || token.length > 256) throw new Error(SESSION_EXPIRED_MESSAGE);
  const tokenHash = await cryptoPort.sha256(token);
  const session = await repository.findSession(tokenHash);
  if (!isSessionUsable(session, now)) throw new Error(SESSION_EXPIRED_MESSAGE);
  const accessCode = await repository.findAccessCodeById(session.access_code_id);
  if (!isCodeUsable(accessCode, session.role, now) || accessCode.cohort_id !== session.cohort_id) {
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  const cohort = await repository.findCohort(session.cohort_id);
  if (!cohort || cohort.status !== 'live') throw new Error(SESSION_EXPIRED_MESSAGE);
  let identity;
  try { identity = await authorizeSchoolIdentity(repository, accessCode, cohort, session.role, session); }
  catch { throw new Error(SESSION_EXPIRED_MESSAGE); }
  const institution = await institutionalAccess(repository,cohort,identity);
  return { session, accessCode, cohort, institution, ...identity };
}

export async function recordSchoolHubVisit(args: any) {
  const { athlete, staff, cohort } = await authorizeSchoolSession(args);
  if (/\bdemo\b|releaseqa|synthetic|\bqa\b|\btest(?:ing)?\b/i.test(cohort.name || '')) return { recorded: false };
  if (athlete) return { recorded: await args.repository.recordHubVisit('school-athlete', athlete.id, null, null) };
  if (staff) return { recorded: await args.repository.recordHubVisit('school-staff', null, staff.id, null) };
  return { recorded: false };
}

export async function logoutSchoolSession(args: any) {
  const { session } = await authorizeSchoolSession(args);
  await args.repository.revokeSession(session.id, (args.now || new Date()).toISOString());
  return { loggedOut: true };
}

export async function bootstrapHub(args: any) {
  const {repository,now=new Date()} = args;
  const identity = await authorizeSchoolSession(args);
  const result = await readSchoolDashboard(repository, identity);
  await repository.touchSession(identity.session.id, now.toISOString());
  return result;
}

// Identity and cohort must already be resolved by the calling authorization boundary.
export async function readSchoolDashboard(repository: any, {session,athlete,staff,institution}: any, publishedBy?: number, requestedWeek?: number) {
  // Historical reviews use the existing cohort-scoped published-week loader.
  const bundle = prepareBundleForDelivery(await (requestedWeek===undefined
    ? repository.loadCurrentProgramme(session.cohort_id)
    : repository.loadProgrammeWeek(session.cohort_id,requestedWeek)));
  if (!bundle) {
    throw new Error(PROGRAMME_PENDING_MESSAGE);
  }
  if (publishedBy !== undefined && !(Date.parse(bundle.week?.published_at) <= publishedBy)) throw Error(PROGRAMME_PENDING_MESSAGE);
  classifyInstitutionalWeek(bundle,institution);
  const roster = staff && repository.listSchoolRoster
    ? (await repository.listSchoolRoster(session.cohort_id))
      .filter((a: any) => a.cohort_id === session.cohort_id && a.access_status === 'active')
      .map((a: any) => ({id:a.id,display_name:a.display_name,cohort_id:a.cohort_id,access_status:a.access_status})) : null;
  const performanceHubPilot=Boolean(institution) || schoolPerformanceHubPilot(session,athlete,staff);
  return { ...shapeBootstrap({ role: session.role, ...bundle }),
    performanceHubPilot,
    institutionalBrand: institution?.branding ?? null,
    roster,
    historyWeeks: performanceHubPilot ? await repository.listPublishedWeeks?.(session.cohort_id) ?? [] : [],
    assignedCoaches: performanceHubPilot && staff?.access_profile==='sports_director' ? await repository.assignedCoaches?.(session.cohort_id) ?? null : null,
    toolkits: performanceHubPilot && bundle.week && staff?.access_profile!=='sports_director'
      ? await repository.assignedToolkits?.(bundle.programme.id,'cohort_id',session.cohort_id,Boolean(staff),...(institution ? [institution.toolkits.filter((t: any)=>staff || !t.coachOnly).map((t: any)=>t.editionId)] : [])) ?? [] : [],
    completionSummary: staff?.access_profile==='sports_director' ? await repository.schoolCompletionSummary(session.cohort_id,bundle.programme.id,bundle.week?.week_number??bundle.cohort.current_week) : null,
    accessMode: athlete || staff ? 'identified-school' : 'shared-school',
    athlete: athlete ? { id: athlete.id, displayName: athlete.display_name, formTier: athlete.form_tier || null,
      testing: athlete.onboarding_data?.testing_placeholder === true } : null,
    staff: staff ? {id:staff.id,displayName:staff.display_name || staff.full_name,accessProfile:staff.access_profile || 'coach'} : null };
}

export async function saveSharedHubFeedback(args: any) {
  const {repository, feedbackType, input, now=new Date()} = args;
  const {session,athlete,staff} = await authorizeSchoolSession(args);
  if(staff?.access_profile==='sports_director')throw new Error('Sports Director access is read-only.');
  const cohort = await repository.findCohortContext(session.cohort_id);
  if(!cohort || cohort.status !== 'live') throw new Error(SESSION_EXPIRED_MESSAGE);
  const expectedType = session.role === 'staff' ? 'coach_weekly' : (feedbackType === 'athlete_issue' ? 'athlete_issue' : 'athlete_biweekly');
  const result = await saveFeedback({repository, feedbackType:expectedType, input,
    athleteId:athlete?.id || null, staffId:staff?.id || null,
    cohortId:session.cohort_id,weekNumber:cohort.current_week,replaceExisting:session.role === 'staff'});
  await repository.touchSession(session.id,now.toISOString());
  return result;
}

export async function schoolHistoryWeek(args: any) {
  const { session,athlete,staff,institution } = await authorizeSchoolSession(args);
  if(!institution && !schoolPerformanceHubPilot(session,athlete,staff))throw Error(ACCESS_DENIED_MESSAGE);
  const bundle = prepareBundleForDelivery(await args.repository.loadProgrammeWeek(session.cohort_id,args.weekNumber));
  if (!bundle?.week) throw Error(PROGRAMME_PENDING_MESSAGE);
  classifyInstitutionalWeek(bundle,institution);
  return shapeBootstrap({role:session.role,...bundle});
}
