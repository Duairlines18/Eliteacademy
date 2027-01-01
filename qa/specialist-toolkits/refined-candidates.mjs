// Read-only founder acceptance candidates. Exact pins, no raw Product Lab or recording briefs.
const fail=()=>{throw Error('Refined candidate unavailable');};
export const REFINED_PINS=Object.freeze({
 '100':Object.freeze({key:'sprint-cloud-matrix',version:'2.2.7',checksum:'e2cc60d220a0e125ef6c70159af6652a',count:11}),
 '200':Object.freeze({key:'sprint-200m-cloud-matrix',version:'1.0.2',checksum:'b9a4a3129cdcbc34c95f87f66e9ac049',count:13}),
 TJ:Object.freeze({key:'triple-jump-cloud-matrix',version:'2.2.2',checksum:'8e7f8c388bae6c0820c495b74422a658',count:10}),
 LJ:Object.freeze({key:'long-jump-cloud-matrix',version:'2.2.2',checksum:'32c489f9bc49209aa8a4ae70e7dde90b',count:13})
});
const roleOk=r=>['coach','athlete'].includes(r);
const str=x=>typeof x==='string'&&x.trim()&&x.length<=4000?x:fail();
const arr=x=>Array.isArray(x)?x:fail();
const texts=x=>arr(x).map(str);
const pick=(x,keys)=>Object.fromEntries(keys.map(k=>[k,str(x[k])]));
const allowed=['ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07'];
export async function readRefinedDesign(tx,id,role){
 if(!roleOk(role)||!Object.hasOwn(REFINED_PINS,id))fail();
 const {key,version,checksum}=REFINED_PINS[id];
 const rows=await tx`select content->'proposedDesign' as design from product_lab_private.toolkit_versions where toolkit_key=${key} and version=${version} and status='draft' and md5((content->'proposedDesign')::text)=${checksum}`;
 if(rows.length!==1||!rows[0].design)fail();
 return rows[0].design;
}
export function projectRefinedSprint(d,rows,role,id){
 if(!roleOk(role)||!['100','200'].includes(id))fail();
 const pin=REFINED_PINS[id],exerciseLibrary={};
 for(const code of allowed){
  const matches=rows.filter(r=>r.code===code&&r.active===true);
  if(matches.length!==1)fail();
  const r=matches[0],v=r.video_id;
  const linked=/^[A-Za-z0-9_-]{11}$/.test(v||'')&&['https://www.youtube.com/watch?v=','https://youtu.be/','https://youtube.com/watch?v=','https://www.youtube.com/embed/','https://www.youtube.com/shorts/'].some(p=>r.video_url===p+v);
  exerciseLibrary[code]={code,exerciseId:str(r.id),name:str(r.name),media:{id:code,status:linked?'linked-playback-not-independently-verified':'pending',...(linked?{watchUrl:r.video_url}:{})}};
 }
 const exerciseRefs=xs=>arr(xs).map(c=>allowed.includes(c)?c:fail());
 const slots=new Map();
 for(const slot of arr(d.mediaIntegration.slots)){
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(slot.id)||slots.has(slot.id))fail();
  slots.set(slot.id,{id:slot.id,title:str(slot.title),status:'pending-approved-media'});
 }
 const guides={};
 if(Object.keys(d.learningGuides.items).length!==pin.count)fail();
 for(const [k,g] of Object.entries(d.learningGuides.items)){
  if(k!==g.id||!(/^[A-Z0-9-]{1,40}$/).test(k))fail();
  const keyPoints=texts(g.keyPoints);if(!keyPoints.length)fail();
  const aliases=texts(g.existingMediaSlotIds);if(new Set(aliases).size!==aliases.length||!aliases.every(id=>slots.has(id)))fail();
  guides[k]={...pick(g,['id','title','remember','whatToLookFor']),keyPoints,exerciseCodes:exerciseRefs(g.exerciseCodes),videos:aliases.length?aliases.map(id=>({...slots.get(id)})):[{id:'guide-'+k,title:'Video demonstration',status:'pending-approved-media'}]};
 }
 const guideRefs=xs=>{const ids=texts(xs);if(!ids.length||new Set(ids).size!==ids.length||!ids.every(k=>Object.hasOwn(guides,k)))fail();return ids;};
 const phases=arr(d.phases).map(p=>({...pick(p,['id','title','range','objective','remember','advanced']),glossary:p.glossary?str(p.glossary):'',cues:texts(p.cues),look:texts(p.look),exercises:exerciseRefs(p.exercises),learningGuideIds:guideRefs(p.learningGuideIds)}));
 if(phases.map(p=>p.id).join(',')!==(id==='100'?'start,drive,transition,maintenance':'start,bend,exit,finish'))fail();
 const starts=arr(d.startTechniques.items).map(s=>({...pick(s,['id','title','label','objective','equipment','note','remember']),setup:texts(s.setup),execution:texts(s.execution),observe:texts(s.observe),learningGuideIds:guideRefs(s.learningGuideIds)}));
 if(starts.map(s=>s.id).join(',')!=='block,no-block'||starts.some(s=>s.label!=='Four-point crouch start'))fail();
 const paths=arr(d.pathways).map(p=>({...pick(p,['id','title','measure','practice']),exercises:exerciseRefs(p.exercises),learningGuideIds:guideRefs(p.learningGuideIds)}));
 if(paths.length!==7)fail();
 const lessons=arr(d.visual.lessons).map(v=>({...pick(v,['id','title']),learningGuideIds:guideRefs(v.learningGuideIds)}));
 if(lessons.length!==7||new Set(lessons.map(v=>v.id)).size!==7)fail();
 const visual={lessons,analogies:arr(d.visual.analogies).map(a=>({...pick(a,['name','explanation']),...(a.cue?{cue:str(a.cue)}:{})})),studyStatus:'Race research and image rights remain subject to independent publication review.'};
 if(d.visual.startComparison)visual.startComparison={...pick(d.visual.startComparison,['title','note']),frames:texts(d.visual.startComparison.frames),techniques:texts(d.visual.startComparison.techniques)};
 const competition=Object.fromEntries(['before','during','after'].map(k=>[k,texts(d.competition[k])]));
 const weeks=arr(d.weeks).map((w,i)=>{if(w.week!==i+1)fail();return {week:w.week,title:str(w.focus),focus:str(w.focus)};});
 if(weeks.length!==4)fail();
 const reflect={prompts:texts(d.reflect[role]),metrics:texts(d.reflect.metrics),decisionRule:str(d.reflect.decisionRule)};
 return {id,role,sprintVersion:pin.version,learningGuidesVersion:pin.version,refinedVersion:pin.version,title:str(d.title),cue:str(d.tagline),navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],learningGuides:guides,paths,weeks,sprint:{visual,competition,reflect,phases,starts,exerciseLibrary,startRules:str(d.startTechniques.rules),startSafety:str(d.startTechniques.safety)}};
}
