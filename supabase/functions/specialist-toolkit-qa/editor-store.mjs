// Uses the existing server-owned toolkit database connection. No client table grants.
const normalize=row=>row?{...row,published_at:row.published_at===null?null:new Date(row.published_at).toISOString(),assignments:Number(row.assignments)}:null;
export function createEditorStore(sql){
 async function read(tx,id,locked=false){
  const rows=locked
   ?await tx`select e.id,e.event_key,e.version,e.published_at,e.athlete_content,e.coach_content,(select count(*) from public.hub_toolkit_assignments a where a.edition_id=e.id) assignments from public.hub_toolkit_editions e where e.id=${id}::uuid and e.event_key in ('100','200','400','LJ','TJ','PLYO') for share of e`
   :await tx`select e.id,e.event_key,e.version,e.published_at,e.athlete_content,e.coach_content,(select count(*) from public.hub_toolkit_assignments a where a.edition_id=e.id) assignments from public.hub_toolkit_editions e where e.id=${id}::uuid and e.event_key in ('100','200','400','LJ','TJ','PLYO')`;
  return rows.length===1?normalize(rows[0]):null;
 }
 return {
  async list(){
   const rows=await sql.begin('read only',tx=>tx`select e.id,e.event_key,e.version,e.published_at,(select count(*) from public.hub_toolkit_assignments a where a.edition_id=e.id) assignments from public.hub_toolkit_editions e where e.event_key in ('100','200','400','LJ','TJ','PLYO') order by e.event_key,e.version desc`);
   return rows.map(normalize);
  },
  read:id=>sql.begin('read only',tx=>read(tx,id)),
  append:(id,build)=>sql.begin(async tx=>{
   const row=await read(tx,id,true);if(!row)return null;
   const next=await build(row);if(!next)return null;
   // Only insert a new unassigned, unpublished revision. No update/delete/assignment operations.
   const rows=await tx`insert into public.hub_toolkit_editions(event_key,version,athlete_content,coach_content,published_at) values (${next.event_key},${next.version},${tx.json(next.athlete_content)},${tx.json(next.coach_content)},null) returning id,event_key,version,published_at,0::int as assignments`;
   if(rows.length!==1||rows[0].published_at!==null)throw Error('Draft insert failed');
   return normalize(rows[0]);
  })
 };
}
