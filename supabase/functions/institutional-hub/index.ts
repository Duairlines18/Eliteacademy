import { corsHeaders } from '../_shared/hub-core.ts';
import { adminClient, verifiedUserFromRequest } from '../_shared/runtime.ts';
import { previewInstitutionalDraft, validateInstitutionalDraft } from '../_shared/institutional-config.mjs';

Deno.serve(async request => {
  const headers = { ...corsHeaders(request.headers.get('origin') || ''), 'Cache-Control': 'no-store' };
  const reply = (status: number, body: object) => Response.json(body, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { headers });
  if (request.method !== 'POST') return reply(405, { error: 'POST required' });
  const user = await verifiedUserFromRequest(request);
  if (!user) return reply(401, { error: 'Sign in required' });
  const db = adminClient();
  const admin = await db.from('admin_profiles').select('user_id').eq('user_id',user.id).maybeSingle();
  if (admin.error || !admin.data) return reply(403, { error: 'Administrator access required' });
  try {
    const body = await request.json();
    if (!['preview','preview_disable','activate','disable'].includes(body.action)) return reply(400,{error:'Unknown operation'});
    const manifest = validateInstitutionalDraft(body.manifest);
    if (!['preview','preview_disable'].includes(body.action) && (!Number.isInteger(body.revision) || body.revision < 0)) {
      return reply(400,{error:'Preview the current revision first'});
    }
    const result = await db.rpc('review_institutional_hub', {p_actor:user.id,p_action:body.action,
      p_manifest:manifest,p_expected_revision:body.revision ?? null});
    if (result.error) {
      const message = result.error.code === 'P0001' ? result.error.message : 'Check cohort, tier and programme references';
      return reply(409,{error:message});
    }
    return reply(200,{action:body.action,revision:result.data,summary:previewInstitutionalDraft(manifest)});
  } catch (error) {
    return reply(400,{error:error instanceof TypeError && error.message.startsWith('Invalid institutional configuration')
      ? error.message : 'Invalid institutional request'});
  }
});
