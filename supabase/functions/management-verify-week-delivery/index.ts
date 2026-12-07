import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyRecipientDelivery } from '../_shared/verify-recipient-delivery.ts';
import { createManagementVerificationHandler } from './handler.mjs';
const url=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// Server-only credential. No caller-supplied authorization is forwarded.
const db=createClient(url,key,{auth:{persistSession:false}});
Deno.serve(createManagementVerificationHandler({
 claim:async(job:string,ticket:string)=>{
  const {data,error}=await db.rpc('claim_management_delivery_verification',{p_job:job,p_ticket:ticket});
  if(error)throw Error('Claim unavailable');return data;
 },
 verify:async(job:any)=>{
  const {data:r,error}=await db.from('week_delivery_receipts').select('id,programme_week_id,target_id,target_type,revision,version_id,approved_via').eq('id',job.receipt_id).maybeSingle();
  if(error||!r||r.revision!==job.revision||r.approved_via!=='management_connection')throw Error('Receipt unavailable');
  return verifyRecipientDelivery(db,r);
 },
 complete:async(job:string,success:boolean,counts:any)=>{
  const {data,error}=await db.rpc('complete_management_delivery_verification',{p_job:job,p_success:success,p_counts:counts});
  if(error)throw Error('Completion unavailable');return data;
 }
}));
