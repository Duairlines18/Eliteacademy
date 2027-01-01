import {projectPlyometricsV1} from './plyo-v1-projection.mjs';
// Read only, fixed approved version and exercise allowlist. Invoke only after founder verification.
export async function loadPlyometricsV1(sql,role,media={}){
 if(!sql||!['coach','athlete'].includes(role))throw Error('Preview unavailable');
 return sql.begin('read only',async tx=>{
  const designs=await tx`select content->'approvedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='plyometrics-explosive-power' and version='1.0.0' and md5((content->'approvedDesign')::text)='2419a69e8c2691d3fc72ae538101d740'`;
  const exercises=await tx`select id::text,code,name,active,video_id,video_url from public.exercises where active=true and (code in ('LJ01','TJ05','WU01','WU03','WU05','ANK01','POST01') or code ~ '^PLY(0[1-9]|1[0-9]|2[0-8])$')`;
  if(designs.length!==1)throw Error('Preview unavailable');
  return projectPlyometricsV1(designs[0].design,exercises,role,media);
 });
}
