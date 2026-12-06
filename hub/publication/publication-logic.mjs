const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseHandoff(hash){
 const p=new URLSearchParams(hash.replace(/^#/,''));
 const keys=['source_week_id','athlete_id','destination_week_id','qa_athlete_id','preview_label'];
 if([...p.keys()].length!==keys.length||keys.some(k=>p.getAll(k).length!==1))return null;
 const data=Object.fromEntries(keys.map(k=>[k,p.get(k)]));
 if(!keys.slice(0,4).every(k=>uuid.test(data[k]))||data.athlete_id.toLowerCase()===data.qa_athlete_id.toLowerCase()||!data.preview_label.trim()||data.preview_label.length>160)return null;
 return data;
}
export function receiptPair(payload){
 if(!uuid.test(payload?.live?.receipt_id||'')||!uuid.test(payload?.qa?.receipt_id||'')||payload.live.receipt_id===payload.qa.receipt_id)throw Error('Publication response lacks two distinct receipts. Check the Control Room before retrying.');
 return [['Live athlete',payload.live.receipt_id],['QA Preview',payload.qa.receipt_id]];
}
export async function verifyPair(payload,call){
 return Promise.all(receiptPair(payload).map(async([name,id])=>{
  try{const r=await call({receipt_id:id});if(r.receipt_id!==id||!r.verified_at)throw Error();return {name,id,verified:true,days:r.days,blocks:r.blocks,exerciseVideoMappings:r.exercise_video_mappings};}
  catch{return {name,id,verified:false};}
 }));
}
