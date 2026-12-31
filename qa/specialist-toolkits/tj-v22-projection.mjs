// Server-only allowlisted projection. Never serialize Product Lab source or prototype HTML.
// No media is made playable merely because the exercise library has a URL.
const PHASES=['approach','hop','step','jump','landing'];
const VISUAL=['movement','airplane','hips','arms','mark'];
const PATHS=['tj-run-board-hop','tj-hop-control','tj-hop-step','tj-step-jump','tj-landing','tj-arms','tj-full'];
const CODES=['ACC04','PLY01','PLY02','PLY05','PLY17','POST01','RUN01','SPR01','SPR02','TJ01','TJ02','TJ03','TJ04','TJ05','TJ06'];
const SCENARIOS=['over','short','mixed','on'];
const fail=()=>{throw Error('Triple Jump candidate unavailable');};
const str=v=>typeof v==='string'&&v.trim()&&v.length<=4000?v:fail();
const texts=(v,n)=>Array.isArray(v)&&(n===undefined||v.length===n)?v.map(str):fail();
const exact=(rows,ids)=>Array.isArray(rows)&&rows.length===ids.length&&ids.every((id,i)=>rows[i]?.id===id)?rows:fail();
const videoSlot=v=>{const id=str(v?.id);if(!/^tj-[a-z0-9-]+$/.test(id))fail();return {id,title:v.title?str(v.title):'Founder demonstration',status:'pending-founder-upload'};};
const safePhoto=v=>typeof v==='string'&&v.length<=400000&&/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(v);
export function projectTripleJumpV22(design,existing,exercises,role,validatedMedia={}){
 // A private release registry may supply individually approved media by stable
 // slot ID or exercise code. Both playback and footage must be reviewed.
 const mediaFor=(id,source)=>{const v=validatedMedia[id];if(v?.playbackValidated!==true||v?.contentValidated!==true)return null;const youtubeId=typeof v.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)?v.youtubeId:null;const src=typeof v.src==='string'&&/^\/assets\/[A-Za-z0-9/_-]+\.(mp4|webm)$/i.test(v.src)&&!v.src.includes('..')?v.src:null;if(source&&(!youtubeId||youtubeId!==source.video_id))return null;return youtubeId?{verified:true,youtubeId}:src?{verified:true,src}:null;};
 const video=v=>{const slot=videoSlot(v),asset=mediaFor(slot.id);return asset?{...slot,status:'verified',...asset}:slot;};
 if(!['athlete','coach'].includes(role)||existing?.id!=='TJ'||existing.role!==role)fail();
 const photos={};for(const id of PHASES){const image=existing.phasePhotos?.[id];if(!safePhoto(image))fail();photos[id]=image;}
 const phases=exact(design?.phases,PHASES).map(p=>({id:p.id,name:str(p.name),goal:str(p.goal),cues:texts(p.cues,3),detail:str(p.detail),why:str(p.why),watch:str(p.watch),video:video(p.video)}));
 const visual=exact(design?.visual,VISUAL).map(v=>({id:v.id,title:str(v.title),...(v.description?{description:str(v.description)}:{}),...(v.cue?{cue:str(v.cue)}:{}),...(v.guardrail?{guardrail:str(v.guardrail)}:{}),...(v.founderReference?{founderReference:str(v.founderReference)}:{}),...(v.video?{video:video(v.video)}:{}),...(v.videos?{videos:v.videos.map(video)}:{})}));
 const a=design.approach;
 if(!Array.isArray(a?.steps)||a.steps.length!==4||!Array.isArray(a.guardrails))fail();
 const approach={title:str(a.title),cue:str(a.cue),video:video(a.video),steps:a.steps.map(x=>texts(x,2)),scenarios:exact(a.scenarios,SCENARIOS).map(s=>({id:s.id,title:str(s.title),causes:texts(s.causes),action:str(s.action)})),coachCheck:str(a.coachCheck),guardrails:texts(a.guardrails),countExample:str(a.countExample)};
 const library=design.exerciseLibrary;
 if(!library||Object.keys(library).length!==15||!Array.isArray(exercises)||exercises.length!==15)fail();
 const exerciseLibrary={};
 for(const code of CODES){const src=library[code],matches=exercises.filter(e=>e.code===code&&e.active===true);if(!src||matches.length!==1||matches[0].name!==src.name)fail();exerciseLibrary[code]={code,name:str(src.name),purpose:str(src.purpose),description:str(src.description),cue:str(src.cue),kind:code.startsWith('TJ')?'triple-jump':'supporting',mediaStatus:'pending-playback-and-footage-validation',...(mediaFor(code,matches[0])?{media:mediaFor(code,matches[0]),mediaStatus:'verified'}:{})};}
 const codes=v=>{if(!Array.isArray(v)||!v.length||!v.every(c=>CODES.includes(c)))fail();return [...v];};
 const paths=exact(design.pathways,PATHS).map((p,i)=>({id:p.id,title:str(p.title),goal:str(p.goal),cues:texts(p.cues,3),video:video(p.video),practice:str(p.practice),progress:str(p.progress),review:str(p.review),supporting:codes(p.supporting),application:codes(p.application),progressionExercises:[2,6].includes(i)?['TJ05']:[]}));
 if(new Set(paths.flatMap(p=>[...p.supporting,...p.application,...p.progressionExercises])).size!==15)fail();
 if(!Array.isArray(design.competition)||design.competition.length!==3)fail();
 const competition=design.competition.map((g,i)=>({title:str(g.title),items:texts(g.items,[4,3,2][i])}));
 if(!Array.isArray(existing.weeks)||existing.weeks.length!==4)fail();
 const weeks=existing.weeks.map(w=>{if(!Array.isArray(w.resources)||w.resources.length!==2)fail();return {title:str(w.title),resources:w.resources.map(r=>{const path=paths.find(p=>p.id===r.pathwayId);if(!path)fail();return {title:path.title,pathwayId:path.id,cue:path.cues.join(' ')};})};});
 // The existing role/license server still selects the edition. A draft preview is
 // returned only by the founder API, never by the ordinary assigned-edition query.
 return {id:'TJ',role,tjVersion:'2.2.0',title:str(design.title),cue:str(design.tagline),navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],phasePhotos:photos,weeks,paths,tj:{phases,visual,approach,competition,competitionNote:str(design.competitionNote),safety:str(design.safety),exerciseLibrary}};
}
