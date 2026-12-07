const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ticketPattern=/^[0-9a-f]{64}$/;
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
// The public gateway has no user JWT for management requests. A single-use
// database-issued ticket is the only authorization path; never trust caller IDs.
export function createManagementVerificationHandler({claim,verify,complete}){
 return async req=>{
  if(req.method!=='POST')return reply(405,{code:'METHOD_NOT_ALLOWED'});
  const raw=await req.text().catch(()=>null);if(!raw||raw.length>512)return reply(400,{code:'INVALID_REQUEST'});
  let input;try{input=JSON.parse(raw);}catch{return reply(400,{code:'INVALID_REQUEST'});}
  if(!input||Array.isArray(input)||typeof input!=='object'||Object.keys(input).length!==2||typeof input.job_id!=='string'||!uuid.test(input.job_id)||typeof input.ticket!=='string'||!ticketPattern.test(input.ticket))return reply(400,{code:'INVALID_REQUEST'});
  let job;try{job=await claim(input.job_id,input.ticket);}catch{return reply(503,{code:'VERIFICATION_UNAVAILABLE'});}
  if(!job||job.job_id!==input.job_id||!uuid.test(job.receipt_id||'')||typeof job.revision!=='string'||!ticketPattern.test(job.revision))return reply(403,{code:'INVALID_OR_EXPIRED_TICKET'});
  try{
   const counts=await verify(job);
   if(!counts||!['days','blocks','exercise_video_mappings','instruction_video_mappings'].every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0))throw Error('Invalid verification counts');
   const result=await complete(job.job_id,true,counts);
   if(result?.state!=='verified'||result.receipt_id!==job.receipt_id||!result.verified_at)throw Error('Receipt not verified');
   return reply(200,{state:'verified',receipt_id:job.receipt_id,verified_at:result.verified_at});
  }catch{
   try{await complete(job.job_id,false,null);}catch{/* The private job remains retryable after expiry. */}
   return reply(409,{code:'RECIPIENT_READBACK_MISMATCH'});
  }
 };
}
