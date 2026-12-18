// Temporary founder-authorized release scope. These are existing demo/cohort record IDs, not credentials.
// All callers must first resolve the authenticated, authorized identity through the existing services.
export const PERFORMANCE_HUB_PRIVATE_PILOT_ATHLETE = '4f753f34-c8e3-4dfe-82b8-95a992ca8489';
export const PERFORMANCE_HUB_SCHOOL_PILOT = '3e456205-257e-4954-a5cd-1eb163599bb3';
export function privatePerformanceHubPilot(athlete: any, user: any): boolean {
  return athlete?.id===PERFORMANCE_HUB_PRIVATE_PILOT_ATHLETE && Boolean(user?.id) && athlete.athlete_user_id===user.id;
}
export function schoolPerformanceHubPilot(session: any, athlete: any, staff: any): boolean {
  return session?.cohort_id===PERFORMANCE_HUB_SCHOOL_PILOT && ((session.role==='athlete' && Boolean(athlete?.id) && athlete.id===session.athlete_id) || (session.role==='staff' && Boolean(staff?.id) && staff.id===session.staff_id));
}
