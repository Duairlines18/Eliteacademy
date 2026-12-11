export function approach(method,foot,first,count){
 if(!["same","all","rhythm"].includes(method)||!["L","R"].includes(foot)||!["L","R"].includes(first)||!Number.isInteger(count)||count<1||count>(method==="same"?15:30)||(method==="rhythm"&&count<7))throw Error("Invalid approach");
 const total=method==="same"?2*count-(first===foot?1:0):count;
 const contacts=Array.from({length:total},(_,i)=>i%2===0?first:first==="L"?"R":"L");return {total,contacts,final:contacts.at(-1),matches:contacts.at(-1)===foot};
}
export function adjustment(error,shoe){if(!Number.isFinite(error)||!Number.isFinite(shoe)||shoe<=0)throw Error("Enter a measured error and positive shoe length");return error/shoe}
// Founder-only contributor cards: never transmit raw approval records, contact details or unlicensed media.
export function projectContributors(c){
 const source=Array.isArray(c.compactRevision?.contributors)?c.compactRevision.contributors:Array.isArray(c.contributorSlots)?c.contributorSlots:[];
 return source.filter(x=>x&&typeof x==='object'&&typeof x.name==='string'&&typeof x.topic==='string').map(x=>{
  const approval=x.approval||{},approved=approval.consent===true&&approval.attribution===true&&approval.mediaLicence===true;
  // Use only same-origin explicitly approved assets; no third-party tracking or hotlinked portraits.
  const photo=approved&&typeof x.photo==='string'&&/^\/assets\/[^?#]+\.(?:jpg|jpeg|png|webp)$/i.test(x.photo)&&!x.photo.includes('..')?x.photo:null;
  return {name:x.name,topic:x.topic,status:approved?'Approved contributor':'Proposed contributor',photo,lesson:approved&&typeof x.personalCue==='string'?x.personalCue:null};
 });
}
export function project(c,e,role){
 if(!["coach","athlete"].includes(role))throw Error("Invalid preview role");
 const coach=role==="coach", id=e.id, rev=c.compactRevision, pick=(x,keys)=>Object.fromEntries(keys.filter(k=>x?.[k]!==undefined).map(k=>[k,x[k]]));
 const paths=c.movementPathways.filter(x=>!x.events||x.events.map(String).includes(id)).map(x=>({...pick(x,["id","phase","title","cue","goal","athlete","foundation","safety"]),exercises:(x.existingExerciseCodes||[]).map(k=>({name:c.exerciseLookup[k]||"Exercise reference pending",code:k})), ...(coach?{...pick(x,["observe","development","progress","review"]),pending:(x.provisionalDrillRefs||[]).map(String)}:{})}));
 const modules=c.modules.filter(x=>!x.events||x.events.map(String).includes(id)).map(x=>({...pick(x,["name","cue","goal","athlete"]),...(coach?{...pick(x,["coach","observe","science"]),faults:(x.faults||[]).map(f=>pick(f,["observation","check","cue","practice","review"]))}:{})}));
 const weeks=e.sessions.map(w=>({title:w.title,resources:w.resources.map(r=>({...pick(r,["title","cue","pathwayId","application"]),...(coach?pick(r,["review"]):{})}))}));
 const race=(id==="200"||id==="400")?(rev.raceExamples||[]).map(x=>pick(x,["name","meet","total","first100","last100","first150","last50","segments","source"])):[];
 const jump=rev.approach?{...pick(rev.approach,["methods","run","board","formula","markSteps","adjustment"]),guidance:Object.fromEntries(Object.entries(rev.approach.guidance).map(([k,v])=>[k,coach?v:[v[0],v[2]]]))}:null;
 const teaching=rev.jumpTeaching?{...pick(rev.jumpTeaching,["stone","guardrails"]),...(coach?{observations:rev.jumpTeaching.observations}:{})}:null;
 const competition=Array.isArray(c.competition)?c.competition: id==="400"?["Build with intent; establish rhythm; commit; finish.", "Use your existing coach-approved race plan. Review comparable races, not inferred splits."]:["Use a familiar warm-up and one simple cue. Run through the line.","Review execution with your coach; follow the existing programme."];
 return {contributors:projectContributors(c),id,title:e.title,intro:e.intro,cue:e.cue,navigation:e.navigation.filter(n=>id!=="100"||n[0]!=="visualise"),lesson:pick(e.quickLesson,["cue","intro","parts","remember","quiz"]),weeks,paths,modules,race,jump,teaching,flights:(c.flights||[]).map(x=>pick(x,["name","cue","level","steps","science"])),competition,benchmarks:(e.benchmarks||[]).map(x=>pick(x,["athlete","meet","mark","unit","source","measurementStatus"])),role};
}
