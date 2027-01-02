// Read-only, QA-only API. No toolkit material is sent before the identity gate.
const allowedOrigins=new Set(['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com']);
export function makeQaApi({verify,events,phasePhotos,loadDrafts,loadTripleJumpV22,loadLongJumpV22,loadPlyometricsV1,loadSprintV225,loadSprintV227,loadPerformanceTools}){
 return async request=>{
  const origin=request.headers.get('origin')||'';
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(allowedOrigins.has(origin)){
   headers['Access-Control-Allow-Origin']=origin;
   headers['Access-Control-Allow-Methods']='POST, OPTIONS';
   headers['Access-Control-Allow-Headers']='authorization, apikey, content-type, x-client-info';
  }
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
  if(origin&&!allowedOrigins.has(origin))return reply(403,{error:'Request not allowed.'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed.'});
  const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!token)return reply(401,{error:'Sign in required.'});
  try{
   if(!await verify(token))return reply(403,{error:'QA Preview access required.'});
   let body;try{body=await request.json()}catch{return reply(400,{error:'Invalid request.'})}
   if(body?.action==='eligibility')return reply(200,{eligible:true,version:'2.1.0'});
   if(body?.action&&!['catalogue','draft_catalogue','triple_jump_candidate','long_jump_candidate','plyometrics_candidate','sprint_candidate'].includes(body.action))return reply(400,{error:'Unsupported action.'});
   const role=body?.role;
   if(role!=='coach'&&role!=='athlete')return reply(400,{error:'Unsupported scenario.'});
   if(body?.action==='triple_jump_candidate'){
    if(typeof loadTripleJumpV22!=='function')return reply(503,{error:'Triple Jump candidate unavailable.'});
    const event=await loadTripleJumpV22(role);
    if(event?.id!=='TJ'||event.role!==role||event.tjVersion!=='2.2.0')return reply(503,{error:'Triple Jump candidate unavailable.'});
    return reply(200,{role,version:event.learningGuidesVersion||'2.2.0',event,draftPreview:true});
   }
   if(body?.action==='long_jump_candidate'){
    if(typeof loadLongJumpV22!=='function')return reply(503,{error:'Long Jump candidate unavailable.'});
    const event=await loadLongJumpV22(role);
    if(event?.id!=='LJ'||event.role!==role||event.ljVersion!=='2.2.0')return reply(503,{error:'Long Jump candidate unavailable.'});
    return reply(200,{role,version:event.learningGuidesVersion||'2.2.0',event,draftPreview:true});
   }
   if(body?.action==='plyometrics_candidate'){
    if(typeof loadPlyometricsV1!=='function')return reply(503,{error:'Plyometrics candidate unavailable.'});
    const event=await loadPlyometricsV1(role);
    if(event?.id!=='PLYO'||event.role!==role||event.plyoVersion!=='1.0.0')return reply(503,{error:'Plyometrics candidate unavailable.'});
    return reply(200,{role,version:'1.0.0',event,draftPreview:true});
   }
   if(body?.action==='sprint_candidate'){
    const latest=typeof loadSprintV227==='function';const load=latest?loadSprintV227:loadSprintV225;const version=latest?'2.2.7':'2.2.5';
    if(typeof load!=='function')return reply(503,{error:'Sprint candidate unavailable.'});
    const event=await load(role);
    if(event?.id!=='100'||event.role!==role||event.sprintVersion!==version)return reply(503,{error:'Sprint candidate unavailable.'});
    let performanceTools;if(latest&&typeof loadPerformanceTools==='function'){try{const p=await loadPerformanceTools();if(p?.version==='1.5.0')performanceTools=p;}catch{}}
    return reply(200,{role,version,event,draftPreview:true,...(performanceTools?{performanceTools}:{})});
   }
   const selected=events[role];
   if(!Array.isArray(selected)||selected.length!==5)return reply(503,{error:'Preview unavailable.'});
   let preview=selected;
   if(body?.action==='draft_catalogue'){
    if(typeof loadDrafts!=='function')return reply(503,{error:'Preview unavailable.'});
    const rows=await loadDrafts();
    const ids=['100','200','PLYO'];
    if(!Array.isArray(rows)||rows.length!==3||!ids.every(id=>rows.filter(r=>r.event_key===id&&r.version==='2.1.0'&&(r.published_at===null||(typeof r.published_at==='string'||r.published_at instanceof Date)&&Number.isFinite(new Date(r.published_at).getTime())&&new Date(r.published_at).getTime()<=Date.now())&&r.athlete_content?.id===id&&r.athlete_content?.role==='athlete'&&r.coach_content?.id===id&&r.coach_content?.role==='coach').length===1))return reply(503,{error:'Draft preview unavailable.'});
    if(!['100','200','400','LJ','TJ'].every(id=>selected.filter(e=>e.id===id&&e.role===role).length===1))return reply(503,{error:'Preview unavailable.'});
    const projection=id=>rows.find(r=>r.event_key===id)[role+'_content'];
    preview=[...selected.map(e=>['100','200'].includes(e.id)?projection(e.id):e),projection('PLYO')];
   }
   // Only the founder-verified draft action may retrieve the exact new edition.
   let sprintCandidateUnavailable=false;
   if(body?.action==='draft_catalogue'&&typeof loadSprintV227==='function'){
    try{const sprint=await loadSprintV227(role);if(sprint?.id!=='100'||sprint.role!==role||sprint.sprintVersion!=='2.2.7')throw Error('Candidate unavailable');preview=preview.map(event=>event.id==='100'?sprint:event);}catch{sprintCandidateUnavailable=true;}
   }
   let tjCandidateUnavailable=false;
   if(body?.action==='draft_catalogue'&&typeof loadTripleJumpV22==='function'){
    try{const tj=await loadTripleJumpV22(role);
     if(tj?.id!=='TJ'||tj.role!==role||tj.tjVersion!=='2.2.0')throw Error('Candidate unavailable');
     preview=preview.map(event=>event.id==='TJ'?tj:event);
    }catch{tjCandidateUnavailable=true;}
   }
   let ljCandidateUnavailable=false;
   if(body?.action==='draft_catalogue'&&typeof loadLongJumpV22==='function'){
    try{const lj=await loadLongJumpV22(role);
     if(lj?.id!=='LJ'||lj.role!==role||lj.ljVersion!=='2.2.0')throw Error('Candidate unavailable');
     preview=preview.map(event=>event.id==='LJ'?lj:event);
    }catch{ljCandidateUnavailable=true;}
   }
   let plyoCandidateUnavailable=false;
   if(body?.action==='draft_catalogue'&&typeof loadPlyometricsV1==='function'){
    try{const plyo=await loadPlyometricsV1(role);
     if(plyo?.id!=='PLYO'||plyo.role!==role||plyo.plyoVersion!=='1.0.0')throw Error();
     preview=preview.map(event=>event.id==='PLYO'?plyo:event);
    }catch{plyoCandidateUnavailable=true;}
   }
   const projected=phasePhotos?preview.map(event=>event.id==='TJ'&&event.tjVersion!=='2.2.0'?{...event,phasePhotos}:event):preview;
   let performanceTools;
   if(body?.action==='draft_catalogue'&&typeof loadPerformanceTools==='function'){
    try{const candidate=await loadPerformanceTools();if(candidate?.version==='1.5.0')performanceTools=candidate;}catch{/* optional candidate must not break existing preview */}
   }
   return reply(200,{role,version:'2.1.0',events:projected,...(performanceTools?{performanceTools}:{}),...(body?.action==='draft_catalogue'?{draftPreview:true,...(sprintCandidateUnavailable?{sprintCandidateUnavailable:true}:{}),...(tjCandidateUnavailable?{tjCandidateUnavailable:true}:{}),...(ljCandidateUnavailable?{ljCandidateUnavailable:true}:{}),...(plyoCandidateUnavailable?{plyoCandidateUnavailable:true}:{})}:{})});
  }catch{return reply(503,{error:'Preview unavailable.'})}
 };
}
