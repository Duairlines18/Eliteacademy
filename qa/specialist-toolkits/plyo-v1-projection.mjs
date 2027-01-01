// Private approved-design projection. No prototype, recording plan, or arbitrary media URLs.
const fail=()=>{throw Error('Plyometrics candidate unavailable');};
const str=x=>typeof x==='string'&&x.length>0?x:fail();
const arr=x=>Array.isArray(x)?x:fail();
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:fail();
const fields=(x,keys)=>Object.fromEntries(keys.map(k=>[k,str(x[k])]));
const texts=x=>arr(x).map(str);
const count=(x,n)=>{if(arr(x).length!==n)fail();return x;};
const unique=x=>{if(new Set(x).size!==x.length)fail();return x;};
const codes=['LJ01','TJ05','WU01','WU03','WU05','ANK01',...Array.from({length:28},(_,i)=>'PLY'+String(i+1).padStart(2,'0')),'POST01'];
export function projectPlyometricsV1(d,rows,role,registry={}){
 if(!['coach','athlete'].includes(role))fail();
 const coach=role==='coach', library=obj(d.exerciseLibrary), exerciseLibrary={};
 if(Object.keys(library).length!==35)fail();
 for(const code of codes){
  const x=obj(library[code]), matches=rows.filter(r=>r.code===code&&r.active===true);
  if(matches.length!==1)fail();const r=matches[0];
  if(x.code!==code||r.id!==x.exerciseId||r.name!==x.name||r.video_id!==x.media?.videoId||!(/^[A-Za-z0-9_-]{11}$/).test(r.video_id))fail();
  if(code==='PLY21'&&!coach)continue;
  // Only an exact stored YouTube URL for the already matched video ID is returned.
  // Never forward query tokens, signed URLs or arbitrary hosts.
  const allowedUrls=['https://www.youtube.com/watch?v=','https://youtu.be/','https://youtube.com/watch?v=','https://www.youtube.com/embed/','https://www.youtube.com/shorts/'].map(prefix=>prefix+r.video_id);
  if(!allowedUrls.includes(r.video_url))fail();
  const v=registry[code];
  const verified=v?.youtubeId===r.video_id&&v?.rightsValidated===true&&v?.contentValidated===true&&v?.playbackValidated===true;
  exerciseLibrary[code]={code,exerciseId:r.id,...fields(x,['name','purpose','description']),guardrail:typeof x.guardrail==='string'?x.guardrail:'',cue:str(x.coachingCues),kind:'supporting',specialistOnly:code==='PLY21',media:{id:code,watchUrl:r.video_url,status:verified?'verified':'linked-playback-not-independently-verified',...(verified?{verified:true,youtubeId:r.video_id}:{})}};
 }
 let references=0;
 const refs=(xs,specialist=false)=>arr(xs).filter(c=>{if(!codes.includes(c))fail();references++;if(c==='PLY21'&&!specialist)fail();return c!=='PLY21'||coach;});
 const guides={}, source=obj(d.learningGuides.items);
 if(Object.keys(source).length!==9)fail();
 for(const [id,g] of Object.entries(source)){if(g.id!==id)fail();guides[id]={...fields(g,['id','title','remember','whatToLookFor']),keyPoints:texts(g.keyPoints),videos:[]};}
 const guideRefs=xs=>unique(texts(xs)).map(id=>{if(!guides[id])fail();return id;});
 const phases=count(d.phases,5).map(x=>({...fields(x,['id','name','goal','why','detail']),cues:count(texts(x.cues),3),learningGuideIds:guideRefs(x.learningGuideIds),demonstrationExerciseCodes:refs(x.demonstrationExerciseCodes)}));
 if(phases[0].id!=='landing')fail();unique(phases.map(x=>x.id));
 const visual=count(d.visual,5).map(x=>({...fields(x,['id','title','description']),codes:refs(x.codes),learningGuideIds:guideRefs(x.guideIds)}));unique(visual.map(x=>x.id));
 const profiles=count(d.profiles,7).map(x=>({...fields(x,['id','name','avoid','purpose','evidence','transfer']),qualities:texts(x.qualities),examples:refs(x.examples),prepared:refs(x.prepared)}));unique(profiles.map(x=>x.id));
 const paths=count(d.pathways,7).map(x=>{
  const specialist=x.id==='ply-advanced', restricted=refs(x.specialistOnlyCodes,specialist);
  if(specialist?x.specialistOnlyCodes.join()!=='PLY21':x.specialistOnlyCodes.length!==0)fail();
  const levels={foundation:refs(x.levels.foundation),develop:refs(x.levels.develop),prepared:refs(x.levels.prepared,specialist)};
  return {...fields(x,['id','cue','goal','title','review','guardrail','prescription']),...(coach?{coachObservation:str(x.coachObservation)}:{athleteCheck:str(x.athleteCheck)}),levels,learningGuideIds:guideRefs(x.learningGuideIds),specialistOnlyCodes:restricted};
 });unique(paths.map(x=>x.id));
 const families=count(d.families,7).map(x=>({...fields(x,['id','goal','title']),codes:refs(x.codes,x.id==='advanced')}));
 const weeks=count(d.weeks,4).map((w,i)=>{
  if(w.week!==i+1)fail();
  return {week:w.week,title:str(w.title),resources:count(w.resources,2).map(x=>{
   if(!paths.some(p=>p.id===x.pathwayId))fail();
   return {...fields(x,['id','goal','rest','title','review','pathwayId','doseStatus','regression']),warmupCodes:refs(x.warmupCodes),eventSelection:x.eventSelection===null?null:str(x.eventSelection),exerciseExamples:arr(x.exerciseExamples).map(y=>{
    refs([y.code]);if(!Number.isFinite(y.sets)||!Number.isFinite(y.reps)||y.sets<=0||y.reps<=0)fail();
    return {...fields(y,['code','notes','units']),sets:y.sets,reps:y.reps};
   })};
  })};
 });unique(weeks.flatMap(w=>w.resources.map(x=>x.id)));
 const assessment=count(d.assessment,4).map(x=>{refs([x.code]);return fields(x,['code','title','purpose']);});
 if(references!==174)fail();
 const safety=fields(d.safety,['stop','timing','counting','frequency','readiness','assessment','progression']);
 const competition=count(d.competition,3).map(x=>({title:str(x.title),items:texts(x.items)}));
 const pendingDemonstrations=arr(d.pendingDemonstrations).map(x=>fields(x,['title','status']));
 return {id:'PLYO',role,plyoVersion:'1.0.0',title:str(d.title),cue:str(d.tagline),navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],learningGuidesVersion:'1.0.0',learningGuides:guides,paths,weeks,plyo:{phases,visual,profiles,families,exerciseLibrary,safety,competition,assessment,principles:texts(d.principles),reflect:{prompts:texts(d.reflect.prompts)},pendingDemonstrations}};
}
