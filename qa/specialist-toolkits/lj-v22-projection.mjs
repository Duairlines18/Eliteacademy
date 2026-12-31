// Server-only projection. No raw Product Lab records, prototype, diagnostic matrices or unapproved media leave the QA gate.
const PHASES=['approach','penultimate','takeoff','flight','landing'];
const VISUAL=['movement','sprint','penultimate','takeoff','flight','landing','mark'];
const FLIGHTS=['sail','hang','half-hitch','hitch'];
const PATHS=['lj-run-prepare','lj-penultimate-takeoff','lj-takeoff','lj-takeoff-landing','lj-flight-landing','lj-landing','lj-penultimate-landing','lj-full'];
const CODES=['LJ01','ACC04','PLY01','PLY02','PLY05','RUN01','SPR01','POST01'];
const PENDING=['LJ-T01','LJ-T02','LJ-T03','LJ-T04','LJ-T05','LJ-T06'];
const SCENARIOS=['over','short','mixed','on'];
const fail=()=>{throw Error('Long Jump candidate unavailable');};
const str=v=>typeof v==='string'&&v.trim()&&v.length<=4000?v:fail();
const texts=(v,n)=>Array.isArray(v)&&(n===undefined||v.length===n)?v.map(str):fail();
const exact=(rows,ids)=>Array.isArray(rows)&&rows.length===ids.length&&ids.every((id,i)=>rows[i]?.id===id)?rows:fail();
const keys=(obj,ids)=>obj&&Object.keys(obj).length===ids.length&&ids.every(x=>Object.hasOwn(obj,x))?obj:fail();
export function projectLongJumpV22(design,existing,exercises,role,validatedMedia={},validatedPhotos={}){
 if(!['coach','athlete'].includes(role)||existing?.id!=='LJ'||existing.role!==role)fail();
 // Every asset needs explicit rights, attribution, playback and content review.
 // Exercise assets also have to match the currently active library record.
 const mediaFor=(id,source)=>{const v=validatedMedia[id];if(v?.playbackValidated!==true||v?.contentValidated!==true||v?.rightsValidated!==true||typeof v.attribution!=='string'||!v.attribution.trim())return null;
 const youtubeId=typeof v.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)?v.youtubeId:null;
 const src=typeof v.src==='string'&&/^\/assets\/[A-Za-z0-9/_-]+\.(mp4|webm)$/i.test(v.src)&&!v.src.includes('..')?v.src:null;
 if(source&&youtubeId!==source.video_id)return null;
 return youtubeId?{verified:true,youtubeId,attribution:str(v.attribution)}:src?{verified:true,src,attribution:str(v.attribution)}:null;};
 const video=(v,title)=>{const id=str(v?.id);if(!/^lj-[a-z0-9-]+$/.test(id))fail();const asset=mediaFor(id);return {id,title:str(v.title||title||'Technical demonstration'),status:asset?'verified':'pending-approved-media',...(asset||{})};};
 const videos=(slots,capacity=3)=>{const valid=slots.filter(Boolean);if(!valid.length)return [];const extra=[];for(let i=valid.length;i<capacity;i++){const id=valid[0].id+'-additional-'+(i+1);const asset=mediaFor(id);if(asset)extra.push({id,title:'Additional demonstration',...asset});}return [...valid,...extra];};
 const phases=exact(design?.phases,PHASES).map(p=>({id:p.id,name:str(p.name),goal:str(p.goal),cues:texts(p.cues,3),detail:str(p.detail),why:str(p.why),watch:str(p.watch),video:video(p.video),videos:videos([video(p.video)])}));
 const phasePhotos={};for(const id of PHASES){const v=validatedPhotos[id];if(v?.event==='LJ'&&v?.phase===id&&v?.rightsValidated===true&&v?.contentValidated===true&&typeof v.webp==='string'&&v.webp.length<=400000&&/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(v.webp))phasePhotos[id]=v.webp;}
 const visual=exact(design.visual,VISUAL).map(v=>{const x={id:v.id,title:str(v.title),...(v.description?{description:str(v.description)}:{}),...(v.guardrail?{guardrail:str(v.guardrail)}:{})};
 const slots=v.videos?v.videos.map(z=>video(z,z.id==='lj-phase-approach'?'Think like a sprinter':v.title)):[v.video?video(v.video,v.title):null,v.additionalVideo?video(v.additionalVideo,v.id==='penultimate'?'Final two steps':'Knee and arm drive'):null];
 x.videos=videos(slots);if(v.examples){if(!Array.isArray(v.examples.rows)||!v.examples.rows.every(r=>Array.isArray(r)&&r.length===5&&typeof r[0]==='string'&&r.slice(1).every(n=>Number.isFinite(n)&&n>0)))fail();x.examples={note:str(v.examples.note),source:str(v.examples.source),unit:str(v.examples.unit),rows:v.examples.rows.map(r=>[str(r[0]),...r.slice(1)])};}return x;});
 const flights=exact(design.flights,FLIGHTS).map(f=>{const slot=video(f.video),exampleId=slot.id+'-championship';const example=mediaFor(exampleId);return {id:f.id,name:str(f.name),cue:str(f.cue),level:str(f.level),steps:texts(f.steps,3),purpose:str(f.purpose),videos:videos([slot]),championship:example?{id:exampleId,title:'Championship example',...example}:null};});
 const a=design.approach;if(!Array.isArray(a?.steps)||a.steps.length!==4)fail();const approach={title:str(a.title),cue:str(a.cue),videos:videos([video(a.video)]),steps:a.steps.map(x=>texts(x,2)),scenarios:exact(a.scenarios,SCENARIOS).map(s=>({id:s.id,title:str(s.title),causes:texts(s.causes),action:str(s.action)})),coachCheck:str(a.coachCheck),guardrails:texts(a.guardrails),countExample:str(a.countExample)};
 const lib=keys(design.exerciseLibrary,CODES),pending=keys(design.provisionalDemonstrations,PENDING);if(!Array.isArray(exercises)||exercises.length!==8)fail();
 const exerciseLibrary={};for(const code of CODES){const src=lib[code],matches=exercises.filter(e=>e.code===code&&e.active===true&&e.name===src.name);if(matches.length!==1)fail();const media=mediaFor(code,matches[0]);exerciseLibrary[code]={code,name:str(src.name),purpose:str(src.purpose),description:str(src.description),cue:str(src.cue),kind:code==='LJ01'?'long-jump':'supporting',mediaStatus:media?'verified':'pending-playback-and-footage-validation',...(media?{media}:{})};}
 const provisionalDemonstrations=Object.fromEntries(PENDING.map(code=>[code,{code,name:str(pending[code].name),purpose:str(pending[code].purpose),status:'provisional technical demonstration; not an active exercise',mediaStatus:'pending recording and approval'}]));
 const codes=(v,allow)=>Array.isArray(v)&&v.length&&v.every(c=>allow.includes(c))?[...v]:fail();
 const paths=exact(design.pathways,PATHS).map(p=>({...(role==='coach'&&existing.paths?.find(x=>x.id===p.id)?.observe?{coachObservation:str(existing.paths.find(x=>x.id===p.id).observe)}:{}),id:p.id,title:str(p.title),goal:str(p.goal),cues:texts(p.cues,3),videos:videos([video(p.video)]),practice:str(p.practice),progress:str(p.progress),review:str(p.review),supporting:codes(p.supporting,CODES),application:codes(p.application,[...CODES,...PENDING])}));
 if(new Set(paths.flatMap(p=>[...p.supporting,...p.application]).filter(c=>CODES.includes(c))).size!==CODES.length)fail();
 if(!Array.isArray(design.competition)||design.competition.length!==3)fail();const competition=design.competition.map((g,i)=>({title:str(g.title),items:texts(g.items,[4,3,2][i])}));
 if(!Array.isArray(existing.weeks)||existing.weeks.length!==4)fail();const weeks=existing.weeks.map(w=>{if(!Array.isArray(w.resources)||w.resources.length!==2)fail();return {title:str(w.title),resources:w.resources.map(r=>{if(!PATHS.includes(r.pathwayId))fail();return {title:str(r.title),pathwayId:r.pathwayId,cue:str(r.cue),application:str(r.application),...(role==='coach'&&r.review?{review:str(r.review)}:{})};})};});
 return {id:'LJ',role,ljVersion:'2.2.0',title:str(design.title),cue:str(design.tagline),navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],phasePhotos,weeks,paths,lj:{phases,visual,flights,approach,competition,competitionNote:str(design.competitionNote),safety:str(design.safety),exerciseLibrary,provisionalDemonstrations}};
}
