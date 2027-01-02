const fail=()=>{throw Error('Sprint candidate unavailable')};
const str=x=>typeof x==='string'&&x.trim()?x:fail();
const arr=x=>Array.isArray(x)?x:fail();
const texts=x=>arr(x).map(str);
const pick=(x,keys)=>Object.fromEntries(keys.map(k=>[k,str(x[k])]));
const allowed=['ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07'];
export function projectSprintV225(d,rows,role,version='2.2.5'){
 if(!['2.2.5','2.2.7'].includes(version))fail();
 if(!['coach','athlete'].includes(role))fail();
 const exerciseLibrary={};
 for(const code of allowed){
  const matches=rows.filter(r=>r.code===code&&r.active===true);
  if(matches.length!==1)fail();
  const r=matches[0], id=r.video_id;
  const linked=/^[A-Za-z0-9_-]{11}$/.test(id||'')&&['https://www.youtube.com/watch?v=','https://youtu.be/','https://youtube.com/watch?v=','https://www.youtube.com/embed/','https://www.youtube.com/shorts/'].some(p=>r.video_url===p+id);
  exerciseLibrary[code]={code,exerciseId:str(r.id),name:str(r.name),media:{id:code,status:linked?'linked-playback-not-independently-verified':'pending',...(linked?{watchUrl:r.video_url}:{})}};
 }
 const refs=xs=>arr(xs).filter(c=>{if(c==='ACC03'||c==='ACC04')return false;if(!allowed.includes(c))fail();return true;});
 const guides={};
 for(const [id,g] of Object.entries(d.learningGuides.items)){
  if(id!==g.id)fail();
  guides[id]={...pick(g,['id','title','remember']),keyPoints:texts(g.keyPoints),whatToLookFor:version==='2.2.7'?str(g.whatToLookFor):texts(g.lookFor).join(' '),videos:[],exerciseCodes:refs(g.exerciseCodes),...(version==='2.2.7'?{existingMediaSlotIds:texts(g.existingMediaSlotIds)}:{})};
 }
 const guideRefs=xs=>texts(xs).map(id=>guides[id]?id:fail());
 const phases=arr(d.phases).map(p=>({...pick(p,['id','title','range','objective','remember','advanced','glossary']),cues:texts(p.cues),look:texts(p.look),exercises:refs(p.exercises),learningGuideIds:guideRefs(p.learningGuideIds)}));
 if(phases.map(p=>p.id).join(',')!=='start,drive,transition,maintenance')fail();
 const starts=arr(d.startTechniques.items).map(s=>({...pick(s,['id','title','label','objective','equipment','note','remember']),setup:texts(s.setup),execution:texts(s.execution),observe:texts(s.observe),...(version==='2.2.7'?{learningGuideIds:guideRefs(s.learningGuideIds)}:{})}));
 if(starts.map(s=>s.id).join(',')!=='block,no-block'||starts.some(s=>s.label!=='Four-point crouch start'))fail();
 const paths=arr(d.pathways).map(p=>({...pick(p,['id','phase','title','measure','practice']),exercises:refs(p.exercises),...(version==='2.2.7'?{learningGuideIds:guideRefs(p.learningGuideIds)}:{})}));
 if(paths.length!==7)fail();
 const visual={topics:texts(d.visual.topics),analogies:arr(d.visual.analogies).map(a=>pick(a,['cue','name','explanation'])),startComparison:{...pick(d.visual.startComparison,['title','note']),frames:texts(d.visual.startComparison.frames),techniques:texts(d.visual.startComparison.techniques)},studyStatus:'Race data and media pending independent verification'};
 if(version==='2.2.7'){visual.lessons=arr(d.visual.lessons).map(x=>({...pick(x,['id','title']),learningGuideIds:guideRefs(x.learningGuideIds)}));if(visual.lessons.map(x=>x.id).join(',')!=='visual-1,visual-2,visual-3,visual-4,visual-5,visual-6,visual-7')fail();}
 const study=d.visual.studyTheGreats;
 const source=x=>{const u=new URL(str(x));if(u.protocol!=='https:'||!['worldathletics.org','www.worldathletics.org','iaafmedia.s3.amazonaws.com','trackandfieldnews.com','www.diamondleague.com'].includes(u.hostname))fail();return u.href;};
 const profiles=xs=>arr(xs).map(x=>({...pick(x,['athlete','sex','context']),year:x.year,source:source(x.source)}));
 visual.study={greats:profiles(study.greats),current:profiles(study.current),cases:arr(study.cases).map(x=>({...pick(x,['athlete','sex','event','date']),source:source(x.source),sourcePage:x.sourcePage})),notice:'Founder research preview: consult original reports. Race statistics and images withheld pending publication clearance. No athlete endorsement.'};
 const competition=Object.fromEntries(['before','during','after'].map(k=>[k,texts(d.competition[k])]));
 const weeks=arr(d.weeks).map((w,i)=>{if(w.week!==i+1)fail();return {week:w.week,title:'Week '+w.week,focus:str(w.focus)};});
 if(weeks.length!==4)fail();
 const reflect={prompts:texts(d.reflect[role]),metrics:texts(d.reflect.metrics),decisionRule:str(d.reflect.decisionRule)};
 return {id:'100',role,sprintVersion:version,title:str(d.title),cue:str(d.tagline),navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],learningGuides:guides,paths,weeks,sprint:{visual,competition,reflect,phases,starts,exerciseLibrary,startRules:str(d.startTechniques.rules),startSafety:str(d.startTechniques.safety)}};
}
