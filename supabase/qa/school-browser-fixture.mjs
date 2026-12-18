import {demoToolkit} from '../../qa/specialist-toolkits/dashboard-fixture.mjs';
import {readSchoolAttendance,saveSchoolAttendance} from '../functions/_shared/school-attendance.ts';
// Local rendered-UI integration fixture. Uses real school auth service code with
// synthetic in-memory records. This is NOT production-equivalent Supabase QA.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {webcrypto} from 'node:crypto';
import {exchangeAccessCode,bootstrapHub,authorizeSchoolSession,logoutSchoolSession} from '../functions/_shared/hub-service.ts';
import {schoolCompletionContext} from '../functions/_shared/school-completion.ts';
const root=process.cwd(),sessions=new Map(),completions=new Map(),codes=new Map(),attendance=new Map();
const cryptoPort={sha256:async value=>Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(value))).toString('hex'),randomToken:()=>Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString('hex')};
const cohort={id:'3e456205-257e-4954-a5cd-1eb163599bb3',name:'St. George’s — LOCAL TEST FIXTURE',organization_id:'a827b9b0-bb2b-4429-abaa-98aa32b90e11',programme_id:'fixture-programme',status:'live',current_week:1};
const athletes=Array.from({length:6},(_,i)=>({id:'fixture-athlete-'+(i+1),display_name:'St. George’s Athlete 0'+(i+1),athlete_type:'school',organization_id:'a827b9b0-bb2b-4429-abaa-98aa32b90e11',cohort_id:cohort.id,access_status:'active',form_tier:null,onboarding_data:{testing_placeholder:true}}));
const director={id:'fixture-director',display_name:'Mr Chivandire',access_status:'active',access_profile:'sports_director'};
const staff={id:'fixture-coach',display_name:'Coach Dube',access_status:'active'};
const exercise={id:'fixture-march',code:'SPR01',name:'A-March',description:'March forward and lift one knee at a time.',categories:['warm-up','sprint-mechanics'],video_id:'4lQsMyKRRn8',video_url:'https://www.youtube.com/shorts/4lQsMyKRRn8',active:true};
const bundle={cohort,programme:{id:cohort.programme_id,name:'LOCAL TEST — Four-week Plyometric Skills Pilot',duration_weeks:4,sport:'School Performance'},week:{week_number:1,status:'live',verification_status:'verified',published_at:'2026-10-24T00:00:00Z',weekly_objective:'Synthetic browser test only.'},trainingDays:[{id:'fixture-day-1',day_key:'Day 1',title:'Movement foundations',duration:'60 minutes',objective:'Build controlled rhythm before faster work.',sort_order:1},{id:'fixture-day-2',day_key:'Day 2',title:'Capacity and control',duration:'60 minutes',objective:'Practise balanced landings.',sort_order:2},{id:'fixture-day-3',day_key:'Day 3',title:'Optional technique and recovery',duration:'20 minutes',objective:'Rehearse simple movements at an easy effort.',sort_order:3},{id:'fixture-routine',day_key:'Warm-Up Routine',title:'ASIM Warm-Up',sort_order:2}],blocks:[{training_day_id:'fixture-day-1',title:'Movement',sort_order:1,content:{prescriptions:[{exerciseCode:'SPR01',dosage:'1 × 20 m',rest:'Walk-back recovery',cues:'Stay tall; controlled rhythm.'}]}},{training_day_id:'fixture-routine',title:'ASIM Warm-Up',sort_order:1,content:{prescriptions:[{exerciseCode:'SPR01',dosage:'1 × 20 m',rest:'Walk-back recovery',cues:'Stay tall; controlled rhythm.'}]}}],exercises:[exercise]};
// Additional synthetic Day 2 coverage for collapsed warm-up print/export.
bundle.blocks.push({training_day_id:'fixture-day-2',title:'Warm-up',sort_order:0,content:{prescriptions:[{exerciseCode:'SPR01',dosage:'2 × 8',rest:'30 seconds',cues:'Move smoothly.'}]}},
 {training_day_id:'fixture-day-2',title:'Plyometric skills',sort_order:1,content:{prescriptions:[{exerciseCode:'PLY01',dosage:'3 × 3',rest:'60 seconds',cues:'Stay balanced. Avoid: Stop if pain increases.'}]}});
// Apply only to the in-memory fixture. URLs use reviewed exercise IDs from the existing catalog.
for(const [code,name,video_id,description,coaching_cues] of [
 ['PLY01','Snap Down','Dv6blgFNo28','Drop quickly into a shallow landing.','Cue: Land quietly. Avoid: Stop if pain increases.'],
 ['PLY02','Broad Jump + Stick','SZhqfsybVp8','Jump forward and hold the landing.'],
 ['STR02','Step-Up','Tdn9-s7-YPc','Step onto a stable box and stand tall.'],
 ['WU01','Ankle Rock','6Dlac5mxD6k','Move the knee forward with the heel down.'],
])bundle.exercises.push({code,name,video_id,video_url:'https://www.youtube.com/shorts/'+video_id,description,coaching_cues,active:true});
for(const [sort_order,title,prescriptions] of [
 [0,'Sprint technique',[{instruction:'Progressive build-up runs — 3 × 40 m at 75% · Rest: Walk back.'}]],
 [1,'Jump technique',[{exerciseCode:'PLY02',dosage:'2 × 3',rest:'60 seconds',cues:'Hold the landing.'}]],
 [2,'Strength',[{exerciseCode:'STR02',dosage:'2 × 6 per side',rest:'45 seconds',cues:'Stand tall.'}]],
 [3,'Mobility',[{exerciseCode:'WU01',dosage:'1 × 8 per side',cues:'Keep the heel down.'}]],
 [4,'Recovery',[{instruction:'Walk easily for 2 minutes.'}]],
])bundle.blocks.push({training_day_id:'fixture-day-3',title,sort_order,content:{prescriptions,requirement:'Optional'}});
// Opt-in configuration-only fixtures for two new schools. Existing Saints tests are unchanged.
const institutionKey=process.env.DU_INSTITUTION_QA||'';
let institution=null,fixtureEditions=[];
if(institutionKey){
 if(!['blue','plum'].includes(institutionKey))throw Error('Unknown institutional fixture');
 const blue=institutionKey==='blue',prefix=blue?1000:2000;
 const uuid=n=>'00000000-0000-4000-8000-'+String(prefix+n).padStart(12,'0');
 const name=blue?'Synthetic Blue School':'Synthetic Plum School';
 Object.assign(cohort,{id:uuid(1),organization_id:uuid(2),programme_id:uuid(3),name,expected_sessions_per_week:blue?2:3});
 for(const [i,a] of athletes.entries())Object.assign(a,{id:uuid(100+i),display_name:name+' Athlete '+(i+1),organization_id:cohort.organization_id,cohort_id:cohort.id,programme_id:cohort.programme_id});
 Object.assign(staff,{id:uuid(200),display_name:name+' Coach'});Object.assign(director,{id:uuid(201),display_name:name+' Director'});
 Object.assign(bundle.programme,{id:cohort.programme_id,name:'Synthetic '+institutionKey+' programme',duration_weeks:blue?4:6});
 if(blue){bundle.trainingDays=bundle.trainingDays.filter(d=>d.id!=='fixture-day-3');bundle.blocks=bundle.blocks.filter(b=>b.training_day_id!=='fixture-day-3');}
 else{bundle.trainingDays.push({id:'fixture-day-4',day_key:'Day 4',title:'Additional coached movement',sort_order:4});bundle.blocks.push({training_day_id:'fixture-day-4',title:'Movement',content:{prescriptions:[{exerciseCode:'SPR01',dosage:'2 × 20 m',rest:'Walk-back recovery'}]}});}
 const days=bundle.trainingDays.map((d,i)=>({trainingDayId:uuid(300+i),kind:d.id==='fixture-routine'?'routine':d.id==='fixture-day-3'?'optional':'coached',old:d.id}));
 for(const d of bundle.trainingDays)d.id=days.find(x=>x.old===d.id).trainingDayId;
 for(const b of bundle.blocks)b.training_day_id=days.find(x=>x.old===b.training_day_id).trainingDayId;
 fixtureEditions=(blue?['400']:['100','200']).map((event,i)=>({event,editionId:uuid(400+i),coachOnly:!blue&&i===1}));
 const palette=blue?{accent:'#174078',onAccent:'#ffffff',paper:'#ffffff',ink:'#162434',deep:'#10274b',onDeep:'#ffffff',soft:'#e1ebff',line:'#a1b2c7'}:{accent:'#702650',onAccent:'#ffffff',paper:'#fff8f9',ink:'#301726',deep:'#3d1930',onDeep:'#ffffff',soft:'#f5d6e8',line:'#bc9ba8'};
 institution={enabled:true,organization_id:cohort.organization_id,programme_id:cohort.programme_id,manifest:{version:1,organizationId:cohort.organization_id,cohortId:cohort.id,programmeId:cohort.programme_id,branding:{version:1,name,motto:'Synthetic purpose',secondaryMotto:'Build with intent',crestKey:institutionKey+'/crest.png',palette},durationWeeks:bundle.programme.duration_weeks,startDate:'2026-10-24',endDate:'2026-12-31',expectedCoachedSessionsPerWeek:cohort.expected_sessions_per_week,weeks:[{number:1,phase:'Foundation',days:days.map(({trainingDayId,kind})=>({trainingDayId,kind}))}],toolkits:fixtureEditions.map(({editionId,coachOnly})=>({editionId,coachOnly}))}};
}
const repo={findAccessCode:async h=>codes.get(h),findAccessCodeById:async id=>[...codes.values()].find(c=>c.id===id),findCohort:async()=>cohort,findSchoolAthlete:async id=>athletes.find(a=>a.id===id),findSchoolStaff:async id=>id===director.id?director:staff,schoolCompletionSummary:async()=>athletes.map(a=>({athleteId:a.id,recordedItems:(completions.get(`athlete_${a.id}`)||new Map()).size})),isStaffAssigned:async()=>true,listSchoolRoster:async()=>athletes,findSession:async h=>sessions.get(h),createSession:async row=>sessions.set(row.token_hash,{...row,id:row.token_hash}),touchSession:async()=>{},touchCode:async()=>{},revokeSession:async(id,at)=>{sessions.get(id).revoked_at=at;},loadCurrentProgramme:async()=>bundle};
repo.assignedToolkits=async(programmeId,subject,id,coach)=>programmeId===cohort.programme_id&&subject==='cohort_id'&&id===cohort.id?(coach?[demoToolkit('LJ','coach'),demoToolkit('TJ','coach')]:(process.env.SAINTS_QA_BOTH_TOOLKITS==='1'?[demoToolkit('LJ','athlete'),demoToolkit('TJ','athlete')]:[demoToolkit('TJ','athlete')])):[];
if(institution){
 repo.findCohort=async id=>id===cohort.id?cohort:null;
 repo.findSchoolStaff=async id=>[director,staff].find(x=>x.id===id);
 repo.isStaffAssigned=async(id,key)=>key===cohort.id&&[director.id,staff.id].includes(id);
 repo.institutionalRevision=async id=>id===cohort.id?institution:null;
 repo.assignedToolkits=async(programmeId,subject,key,coach,ids)=>programmeId===cohort.programme_id&&subject==='cohort_id'&&key===cohort.id&&Array.isArray(ids)?fixtureEditions.filter(e=>ids.includes(e.editionId)&&(coach||!e.coachOnly)).map(e=>({...demoToolkit(e.event,coach?'coach':'athlete'),title:e.event==='400'?'Master the Art of the 400m':'Synthetic '+e.event+'m'})):[];
}
repo.attendanceProgramme=async()=>bundle.programme;
repo.readSchoolAttendance=async(c,p,w)=>[...attendance.values()].filter(e=>e.cohort_id===c&&e.programme_id===p&&e.week_number===w);
repo.saveSchoolAttendance=async rows=>{for(const e of rows)attendance.set([e.week_number,e.athlete_id,e.session_number].join('|'),e);};
const logins=new Map();
for(const slot of ['01','02','03','04','05','06','staff','director']){
 const raw='synthetic-browser-fixture-'+slot,role=['staff','director'].includes(slot)?'staff':'athlete';
 codes.set(await cryptoPort.sha256(raw),{id:'fixture-code-'+slot,code_type:role==='staff'?'staff':'cohort',cohort_id:cohort.id,athlete_id:role==='athlete'?athletes[Number(slot)-1].id:null,staff_id:role==='staff'?(slot==='director'?director.id:staff.id):null,status:'active'});
 logins.set(slot,await exchangeAccessCode({code:raw,view:role,repository:repo,cryptoPort}));
}
const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/functions/v1/')){
   const body=JSON.parse(await new Promise(resolve=>{let s='';req.on('data',b=>s+=b);req.on('end',()=>resolve(s||'{}'));}));
   const args={token:req.headers['x-du-session'],repository:repo,cryptoPort};
   if(url.pathname.endsWith('/hub-data')&&body.action==='attendance-read')return json(res,200,await readSchoolAttendance({...args,weekNumber:body.weekNumber}));
   if(url.pathname.endsWith('/hub-data')&&body.action==='attendance-save')return json(res,200,await saveSchoolAttendance({...args,weekNumber:body.weekNumber,entries:body.entries}));
   if(url.pathname.endsWith('/hub-data'))return json(res,200,body.action==='logout'?await logoutSchoolSession(args):await bootstrapHub(args));
   const identity=await authorizeSchoolSession(args);
   if(url.pathname.endsWith('/workout-completions')){
    if(body.action==='library')return json(res,200,{exercises:bundle.exercises.map(ex=>({...ex,title:ex.name,videoId:ex.video_id,videoUrl:ex.video_url,category:ex.categories}))});
    const ctx=schoolCompletionContext(identity,req.headers['x-du-viewer']);if(ctx.denied)return json(res,403,{error:'Not permitted'});
    const rows=completions.get(ctx.viewerKey)||new Map();completions.set(ctx.viewerKey,rows);
    if(body.action==='set'){const row={sessionKey:body.sessionKey,itemKey:body.itemKey,completed:body.completed};rows.set(body.sessionKey+'|'+body.itemKey,row);return json(res,200,{completion:row});}
    return json(res,200,{completions:[...rows.values()]});
   }
   if(url.pathname.endsWith('/school-technique-review'))return json(res,200,{clips:[]});
   return json(res,503,{error:'Not included in local fixture'});
  }
  if(/^\/qa\/(01|02|03|04|05|06|staff|director)$/.test(url.pathname)){
   const slot=url.pathname.split('/').pop(),login=logins.get(slot);
   // Test-only session seed; no production credentials, profiles or programme data.
   const init=`<script>localStorage.setItem('duAirlinesHubSessionV3',JSON.stringify(${JSON.stringify(login)}));const originalFetch=window.fetch;window.fetch=function(input,init){const u=typeof input==='string'?input:input.url;return originalFetch(u.includes('/functions/v1/')?'/functions/v1/'+u.split('/functions/v1/')[1]:input,init);};/* Offline fixture only: the browser blocks the external SDK. Never perform a real upload. */window.supabase={createClient:()=>({supabaseUrl:location.origin,supabaseKey:'synthetic-school-qa',storage:{from:()=>({uploadToSignedUrl:async()=>{throw Error('Real storage uploads are disabled in school browser QA');}})}})};</script>`;
   const html=await fs.readFile(path.join(root,'index.html'),'utf8');res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html.replace('<head>','<head>'+init));return;
  }
  const name=path.resolve(root,'.'+url.pathname);if(!name.startsWith(root+path.sep))throw Error('not found');
  const data=await fs.readFile(name);res.writeHead(200,{'Content-Type':/\.m?js$/.test(name)?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});res.end(data);
 }catch(error){json(res,error.status||401,{error:error.message||'Fixture unavailable'});}
});
server.listen(Number(process.env.DU_SCHOOL_QA_PORT||4173),'0.0.0.0',()=>console.log('Synthetic school browser fixture listening on port 4173. No production writes.'));
