// Server-only source retrieval. Never return raw Product Lab data to clients.
export async function readSprintV225(sql,role){
 if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
 return sql.begin('read only',async tx=>{
  const designs=await tx`select content->'proposedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='sprint-cloud-matrix' and version='2.2.5' and md5((content->'proposedDesign')::text)='a90fb14fec67137bdac813fd92e3c696'`;
  if(designs.length!==1)throw Error('Preview unavailable');
  const exercises=await tx`select id::text,code,name,active,video_id,video_url from public.exercises where active=true and code in ('ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07')`;
  return {design:designs[0].design,exercises};
 });
}

// Latest exact private edition, with old loader retained for rollback and compatibility.
export async function readSprintV227(sql,role){
 if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
 return sql.begin('read only',async tx=>{
  const designs=await tx`select content->'proposedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='sprint-cloud-matrix' and version='2.2.7' and status='draft' and md5((content->'proposedDesign')::text)='e2cc60d220a0e125ef6c70159af6652a'`;
  if(designs.length!==1)throw Error('Preview unavailable');
  const exercises=await tx`select id::text,code,name,active,video_id,video_url from public.exercises where active=true and code in ('ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07')`;
  return {design:designs[0].design,exercises};
 });
}
