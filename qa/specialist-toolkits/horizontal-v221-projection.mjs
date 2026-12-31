// Server-only educational allowlist. Keep the v2.2.0 presentation contract intact.
// The exact private source revision is pinned by the caller. Never return raw Product Lab.
const fail=()=>{throw Error('Horizontal jumps learning guides unavailable');};
const text=v=>typeof v==='string'&&v.trim()&&v.length<=4000?v:fail();
const array=v=>Array.isArray(v)?v:fail();
const counts={TJ:{guides:10,links:20},LJ:{guides:13,links:34}};
const shared=Array.from({length:5},(_,i)=>'SHARED-0'+(i+1));
const safeId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v);
const assetKey=id=>'horizontal-jumps/'+id;
function mediaFor(registry,key,aliases){
 const records=registry?.[key];
 if(!Array.isArray(records))return [];
 const result=[],seen=new Set();
 for(const v of records){
  if(!safeId(v?.id)||seen.has(v.id)||v.playbackValidated!==true||v.contentValidated!==true||v.rightsValidated!==true||typeof v.attribution!=='string'||!v.attribution.trim()||typeof v.title!=='string'||!v.title.trim())continue;
  if(v.legacySlotId&&!aliases.includes(v.legacySlotId))continue;
  const youtubeId=typeof v.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)?v.youtubeId:null;
  const src=typeof v.src==='string'&&/^\/assets\/[A-Za-z0-9/_-]+\.(mp4|webm)$/i.test(v.src)&&!v.src.includes('..')?v.src:null;
  if(!youtubeId&&!src)continue;
  seen.add(v.id);
  result.push({id:v.id,title:text(v.title),attribution:text(v.attribution),status:'verified',verified:true,...(youtubeId?{youtubeId}:{src})});
 }
 return result;
}
export function addHorizontalLearningGuides(event,design,registry={}){
 const limit=counts[event?.id],source=design?.learningGuides;
 if(!limit||!['coach','athlete'].includes(event.role)||!source?.items||typeof source.items!=='object'||Array.isArray(source.items))fail();
 if(!Array.isArray(source.sharedIds)||source.sharedIds.length!==5||!shared.every(id=>source.sharedIds.includes(id)))fail();
 const ids=[...shared,...Array.from({length:limit.guides-5},(_,i)=>event.id+'-0'+(i+1))];
 if(Object.keys(source.items).length!==ids.length||!ids.every(id=>Object.hasOwn(source.items,id)))fail();
 const guides={};
 for(const id of ids){
  const g=source.items[id];
  if(g?.id!==id||g.videoAssetKey!==assetKey(id))fail();
  const aliases=array(g.existingMediaSlotIds);
  if(!aliases.every(x=>safeId(x)&&x.startsWith(event.id.toLowerCase()+'-'))||new Set(aliases).size!==aliases.length)fail();
  const keyPoints=array(g.keyPoints).map(text);
  if(!keyPoints.length)fail();
  const videos=mediaFor(registry,g.videoAssetKey,aliases);
  guides[id]={id,title:text(g.title),keyPoints,whatToLookFor:text(g.whatToLookFor),remember:text(g.remember),videoAssetKey:g.videoAssetKey,existingMediaSlotIds:[...aliases],videos:videos.length?videos:[{id:'guide-'+id,title:'Video demonstration',status:'pending-approved-media'}]};
 }
 let links=0;const used=new Set();
 const attach=(rows,original)=>{
  if(!Array.isArray(rows)||!Array.isArray(original)||rows.length!==original.length)fail();
  return rows.map((row,i)=>{
   const lesson=original[i];
   if(row.id!==lesson?.id)fail();
   const refs=array(lesson.learningGuideIds);
   if(!refs.length||new Set(refs).size!==refs.length||!refs.every(id=>Object.hasOwn(guides,id)))fail();
   links+=refs.length;refs.forEach(id=>used.add(id));
   return {...row,learningGuideIds:[...refs]};
  });
 };
 const key=event.id.toLowerCase(),d=event[key];
 const updated={...d,phases:attach(d.phases,design.phases),visual:attach(d.visual,design.visual),...(key==='lj'?{flights:attach(d.flights,design.flights)}:{})};
 const paths=attach(event.paths,design.pathways);
 if(links!==limit.links||used.size!==limit.guides)fail();
 return {...event,learningGuidesVersion:'2.2.1',learningGuides:guides,[key]:updated,paths};
}
