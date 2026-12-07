import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyRecipientDelivery } from '../_shared/verify-recipient-delivery.ts';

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
  try {
    const counts=await verifyRecipientDelivery(db,r);
    const {data:stamp,error:writeError}=await db.rpc('finish_week_readback',{p_receipt:r.id,p_revision:r.revision});
    if (writeError || !stamp) throw Error();
    return reply(200,{receipt_id:r.id,verified_at:stamp,...counts});
  } catch {
    return reply(409,{message:'Recipient readback did not match the approved week. Retry verification or review the assignment.'});
  }
});
