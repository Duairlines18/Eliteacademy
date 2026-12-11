// Generic QA-only core. No credentials, master content, source HTML or deployment binding.
// Bind verified user and exact founder QA authorization server-side; never trust client claims.
export function projectToolkit(source,eventId,role){
  if(!['100','200','400','LJ','TJ'].includes(eventId)||!['coach','athlete'].includes(role)||source?.version!=='2.1.0')throw Error('Unsupported preview');
  const event=source.experiences?.find(e=>e.id===eventId);if(!event)throw Error('Event unavailable');
  const coach=role==='coach', pick=(o,ks)=>Object.fromEntries(ks.filter(k=>typeof o?.[k]==='string').map(k=>[k,o[k]])), strings=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):[], pairs=v=>Array.isArray(v)?v.filter(x=>Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string')).map(x=>x.slice()):[];
  const allowed=['understand','visualise','apply','champions','competition','reflect','plan'].filter(k=>eventId!=='100'||k!=='visualise');
  const navigation=(event.navigation||[]).filter(n=>Array.isArray(n)&&n.length===3&&n.every(x=>typeof x==='string')&&allowed.includes(n[0])).map(n=>n.slice());
  if(navigation.length!==allowed.length||navigation.some((n,i)=>n[0]!==allowed[i]))throw Error('Invalid navigation');
  const applies=x=>!Array.isArray(x.events)||x.events.map(String).includes(eventId);
  const paths=new Map((source.movementPathways||[]).filter(applies).map(p=>[p.id,p]));
  const weeks=(event.sessions||[]).map((w,i)=>({week:i+1,title:String(w.title||''),resources:(w.resources||[]).map((r,j)=>{
    const p=paths.get(r.pathwayId);if(!p)throw Error('Missing pathway');
    return {id:`w${i+1}-r${j+1}`,...pick(r,['title','cue','application',...(coach?['review']:[])]),pathway:{...pick(p,['title','phase','cue','goal','athlete','safety','foundation',...(coach?['observe','review','development','progress']:[])]),exerciseCodes:strings(p.existingExerciseCodes)}};
  })}));
  if(weeks.length!==4||weeks.some(w=>w.resources.length!==2))throw Error('Invalid weekly plan');
  const modules=(source.modules||[]).filter(applies).map(m=>({...pick(m,['name','cue','goal','athlete',...(coach?['coach','observe','science']:[])]),...(coach?{observations:(m.faults||[]).map(f=>pick(f,['observation','check','cue','practice','review']))}:{})}));
  const lesson={...pick(event.quickLesson,['intro','cue','remember']),parts:pairs(event.quickLesson?.parts),quiz:strings(event.quickLesson?.quiz)};
  const races=['200','400'].includes(eventId)?(source.compactRevision?.raceExamples||[]).map(r=>({...pick(r,['name','meet','source']),...Object.fromEntries(['total','first100','last100','first150','last50'].filter(k=>Number.isFinite(r[k])).map(k=>[k,r[k]])),...(Array.isArray(r.segments)&&r.segments.length===4&&r.segments.every(Number.isFinite)?{segments:r.segments.slice()}: {})})): [];
  const a=source.compactRevision?.approach;
  const approach=['LJ','TJ'].includes(eventId)&&a?{methods:pairs(a.methods),run:pairs(a.run),board:pairs(a.board),markSteps:strings(a.markSteps),adjustment:typeof a.adjustment==='string'?a.adjustment:'',...(coach?{guidance:Object.fromEntries(Object.entries(a.guidance||{}).map(([k,v])=>[k,strings(v)]))}:{})}:null;
  const jt=source.compactRevision?.jumpTeaching;
  const jumpTeaching=approach&&jt?{...pick(jt,['stone']),guardrails:strings(jt.guardrails),...(coach?{observations:(jt.observations||[]).filter(x=>Array.isArray(x)&&x.every(y=>typeof y==='string')).map(x=>x.slice())}:{})}:null;
  return {eventId,role,version:'2.1.0',...pick(event,['title','intro','cue']),navigation,lesson,modules,weeks,races,approach,jumpTeaching,mediaStatus:'not-approved',previewOnly:true};
}

export function approachCount(method,count,firstFoot,takeoffFoot){
  if(!['same','all','rhythm'].includes(method)||!Number.isSafeInteger(count)||count<1||count>100||!['L','R'].includes(firstFoot)||!['L','R'].includes(takeoffFoot))throw Error('Invalid approach input');
  const contacts=method==='same'?2*count-(firstFoot===takeoffFoot?1:0):count,finalFoot=contacts%2?firstFoot:(firstFoot==='L'?'R':'L');return {contacts,finalFoot,matches:finalFoot===takeoffFoot};
}

export function pigeonStepConversion(errorCm,shoeCm){
  if(!Number.isFinite(errorCm)||!Number.isFinite(shoeCm)||errorCm<0||shoeCm<=0)throw Error('Invalid measured lengths');return errorCm/shoeCm;
}

export async function handleToolkitPreview(request,ports){
  const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  if(request.method!=='POST')return json(405,{error:'Method not allowed'});
  try {
    const user=await ports.verifiedUser(request);if(!user?.id)return json(401,{error:'Sign in required'});
    if(!await ports.isFounderQa(user.id))return json(403,{error:'QA access required'});
    let input;try{input=await request.json()}catch{return json(400,{error:'Invalid request'})}
    if(!['coach','athlete'].includes(input?.role)||!['100','200','400','LJ','TJ'].includes(input?.eventId))return json(400,{error:'Unsupported preview'});
    const source=await ports.loadPrivateSource(input.eventId,'2.1.0');return json(200,projectToolkit(source,input.eventId,input.role));
  }catch{return json(503,{error:'Preview unavailable'})}
}
