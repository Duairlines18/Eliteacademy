import {parseProgramme,sampleProgramme} from '../publication/programming-paste.mjs';
import {mountPerformanceEditor} from './performance-editor.mjs';
import {mountInstitutionalReview} from './institutional-review.mjs';
const config={"url": "https://hiktwkdfvlujszczthdu.supabase.co", "key": "sb_publishable_MKg9hNp7WuDlnK0TnlwwtQ_n8j4-dYx"};
const db=window.supabase.createClient(config.url,config.key),$=id=>document.getElementById(id);
let catalog={targets:[],exercises:[]},target=null,source=null,context=null,parsed=null,approval=null,receipts=[],busy=false,generation=0;
const status=m=>$('status').textContent=m;
const text=(id,value)=>$(id).textContent=String(value??'');
const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=String(value??'');return el;};
const key=t=>[t.target_type,t.target_id,t.week_id||'missing-'+t.week_number].join(':');
const openDraft=t=>t&&!t.published_at&&['draft','scheduled'].includes(t.status);
const identity=t=>({target_type:t.target_type,target_id:t.target_id,week_id:t.week_id});
const targetWeek=t=>({target_type:t.target_type,target_id:t.target_id,week_number:t.week_number});
const matches=(a,b)=>a&&b&&key(a)===key(b);
const safeUrl=url=>typeof url==='string'&&/^https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(url);
async function call(action,fields={},endpoint='programme-publication'){
 const {data,error}=await db.auth.getSession();if(error||!data.session)throw Error('Coach sign-in required.');
 const res=await fetch(config.url+'/functions/v1/'+endpoint,{method:'POST',headers:{authorization:'Bearer '+data.session.access_token,apikey:config.key,'content-type':'application/json'},body:JSON.stringify(endpoint==='programme-publication'?{action,...fields}:fields)});
 const body=await res.json().catch(()=>null);if(!res.ok||!body)throw Error(body?.message||body?.code||body?.error||'Request unavailable.');
 return body;
}
const institutionalReview=mountInstitutionalReview(fields=>call(null,fields,'institutional-hub'));
const performanceEditor=mountPerformanceEditor(db);
function drawPlan(id,days){
 const root=$(id);root.replaceChildren();
 for(const d of days||[]){
  const day=d.day?.day_key||d.day||d.day_key, title=d.day?.title||d.title||day,detail=document.createElement('details');
  detail.append(node('summary',day+' · '+title));
  const purpose=d.day?.objective||d.objective;if(purpose)detail.append(node('p','Why this matters · '+purpose));
  for(const b of d.blocks||[]){
   detail.append(node('h4',b.title||'Session prescription'));const c=b.content||{},list=document.createElement('ul');
   for(const i of c.items||b.lines||[])list.append(node('li',i));
   if(c.instruction)list.append(node('li',c.instruction));
   for(const [index,p] of (c.prescriptions||[]).entries()){
    const e=catalog.exercises.find(x=>x.code===p.exerciseCode);
    const row=node('li',[e?.name||p.exerciseCode,p.dosage,p.rest,p.cues,p.equipment,p.alternativeExerciseCode?'Alternative: '+p.alternativeExerciseCode:'',p.instruction].filter(Boolean).join(' · '));
    const link=(c.video_links||[]).find(v=>v.item_index===index&&v.exercise===e?.name);
    if(link&&safeUrl(link.video_url)){row.append(' · ');const a=node('a','Demo');a.href=link.video_url;a.target='_blank';a.rel='noopener noreferrer';row.append(a);}
    list.append(row);
   }
   detail.append(list);
  }
  root.append(detail);
 }
}
function counts(days){return {days:days.length,blocks:days.reduce((n,d)=>n+(d.blocks||[]).length,0),demos:days.reduce((n,d)=>n+(d.blocks||[]).reduce((m,b)=>m+(b.content?.video_links||[]).length,0),0)};}
function clearApproval(){approval=null;$('approval').hidden=true;$('approve').checked=false;$('publish').disabled=true;}
function invalidatePaste(){parsed=null;$('pastePreview').hidden=true;$('replace').checked=false;$('save').disabled=true;clearApproval();}
function updateButtons(){
 $('reviewPublish').disabled=busy||!target||!context;
 $('save').disabled=busy||!parsed||!context||(context.days>0&&!$('replace').checked);
 $('publish').disabled=busy||!approval||!$('approve').checked;
}
function setBusy(value){busy=value;for(const id of ['target','source','paste','preview','createDraft','mode','qaLabel','example','logout','replace','approve'])$(id).disabled=value;updateButtons();}
function chooseQa(){const candidates=[...new Map(catalog.targets.filter(t=>t.is_qa).map(t=>[t.target_id,t])).values()];if(candidates.length!==1)throw Error('Exactly one isolated QA preview account is required.');return candidates[0];}
function setMode(){
 clearApproval();$('labelGroup').hidden=$('mode').value==='live';updateButtons();
}
function populate(){
 const el=$('target');el.replaceChildren(node('option','Choose a recipient and week'));el.firstChild.value='';
 for(const t of catalog.targets){const opt=node('option',t.recipient+' · '+t.programme+' · Week '+t.week_number+' · '+(t.verified_at?'Verified':t.published_at?'Published':t.status==='extension_required'?'Extension required':t.status));opt.value=key(t);el.append(opt);}
}
async function load(keep=''){
 const {data}=await db.auth.getSession();$('login').hidden=Boolean(data.session);$('logout').hidden=!data.session;$('workspace').hidden=true;
 if(!data.session){status('Sign in with your existing Coach Du account.');return;}
 try{status('Loading assigned programmes and exercise library…');catalog=await call('programming_catalog');populate();$('workspace').hidden=false;if(keep&&catalog.targets.some(t=>key(t)===keep)){$('target').value=keep;await selectTarget();}else status('Select the intended recipient and week.');}
 catch(e){status(e.message);}
}
async function readSource(t,g){
 if(!t||!openDraft(t)){context=null;updateButtons();return;}
 const r=await call('review_programming_draft',identity(t));if(g!==generation)return;
 if(r.week_id!==t.week_id||r.target_id!==t.target_id)throw Error('Draft target mismatch.');
 context=r;const d=r.snapshot?.days||[],n=counts(d);
 text('savedSummary',[t.recipient,t.phase||'Unpublished draft',n.days+' days',n.blocks+' blocks',n.demos+' demo links',r.issues?.length?r.issues.join('\n'):''].filter(Boolean).join(' · '));
 drawPlan('savedPlan',d);$('savedSection').hidden=false;updateButtons();status('Saved draft loaded. Review or paste new content.');
}
async function selectTarget(){
 const g=++generation;target=catalog.targets.find(t=>key(t)===$('target').value)||null;source=null;context=null;invalidatePaste();
 performanceEditor.select(target);
 $('createDraft').hidden=true;$('sourceSection').hidden=true;$('pasteSection').hidden=true;$('savedSection').hidden=true;$('paste').value='';$('results').hidden=true;receipts=[];
 if(!target){text('targetSummary','');updateButtons();return;}
 if(['missing','extension_required'].includes(target.status)){
  const extend=target.status==='extension_required';
  text('targetSummary',target.recipient+' · Week '+target.week_number+' · No draft');
  text('createDraft',extend?'Extend programme through Week '+target.week_number+' and create draft':'Create assigned next-week draft');
  $('createDraft').hidden=false;
  status(extend?'This week exceeds the assigned programme duration.':'Create the exact assigned next-week draft before adding content.');
  return;
 }
 text('targetSummary',target.recipient+' · '+target.programme+' · Week '+target.week_number+' · '+(target.published_at?'Published':target.status));
 $('mode').value=target.is_qa?'qa':'both';$('qaLabel').value=(target.recipient+' · Week '+target.week_number+' · '+(target.phase||'QA Preview')).slice(0,160);setMode();
 try{
  if(openDraft(target)){source=target;$('pasteSection').hidden=false;await readSource(source,g);}
  else if(target.target_type==='athlete'&&!target.is_qa&&target.week_number===target.current_week+1){
   const options=catalog.targets.filter(t=>openDraft(t)&&t.week_id!==target.week_id&&(t.is_qa||t.target_id===target.target_id));
   $('source').replaceChildren(node('option','Select the approved saved draft'));$('source').firstChild.value='';
   for(const t of options){const o=node('option',t.recipient+' · Week '+t.week_number+' · '+(t.phase||'Untitled draft'));o.value=key(t);$('source').append(o);}
   $('sourceSection').hidden=false;status('Choose a separate saved draft to revise this future published week.');
  }else status('This published week is not eligible for automatic replacement. Its history remains unchanged.');
 }catch(e){if(g===generation)status(e.message);}finally{updateButtons();}
}
$('target').onchange=selectTarget;
$('createDraft').onclick=async()=>{
 if(!target||!['missing','extension_required'].includes(target.status)||busy)return;
 setBusy(true);
 try{
  const r=target.status==='extension_required'
   ?await call('extend_and_create_draft',{athlete_id:target.target_id,programme_id:target.programme_id,week_number:target.week_number})
   :await call('create_programming_draft',targetWeek(target));
  if(!r.week_id||r.target_id!==target.target_id)throw Error('Created draft identity mismatch.');
  await load([r.target_type,r.target_id,r.week_id].join(':'));
 }catch(e){status(e.message);}finally{setBusy(false);}
};
$('source').onchange=async()=>{const g=++generation;clearApproval();context=null;source=catalog.targets.find(t=>key(t)===$('source').value)||null;try{await readSource(source,g);}catch(e){if(g===generation)status(e.message);}updateButtons();};
$('mode').onchange=setMode;$('qaLabel').oninput=clearApproval;$('paste').oninput=invalidatePaste;
$('example').onclick=async()=>{try{await navigator.clipboard.writeText(sampleProgramme);status('Example copied. Replace all sample values with the approved prescription.');}catch{$('paste').value=sampleProgramme;invalidatePaste();status('Example inserted; edit before validating.');}};
$('preview').onclick=()=>{invalidatePaste();try{parsed=parseProgramme($('paste').value,catalog.exercises);const n=counts(parsed.days);text('pasteTitle',parsed.phase+' · '+n.days+' days · '+n.blocks+' blocks · '+n.demos+' exercise demos');drawPlan('pastePlan',parsed.days);$('pastePreview').hidden=false;status('Paste parsed. Review the entire programme before saving.');}catch(e){status(e.message);}updateButtons();};
$('replace').onchange=updateButtons;
$('save').onclick=async()=>{
 if(!parsed||!context||!matches(target,source)||busy)return;const t=target,programme=parsed,expected=context.revision;
 setBusy(true);try{const r=await call('save_programming_draft',{...identity(t),expected_revision:expected,programme,replace:$('replace').checked});context=r;const d=r.snapshot.days,n=counts(d);drawPlan('savedPlan',d);text('savedSummary',r.phase+' · '+n.days+' days · '+n.blocks+' blocks · '+n.demos+' exercise demos');invalidatePaste();status('Draft saved and read back. Publication has not occurred.');}
 catch(e){status(e.message);}finally{setBusy(false);}
};
$('reviewPublish').onclick=async()=>{
 if(!context||!source||busy)return;clearApproval();setBusy(true);
 try{
  const mode=$('mode').value,revisionMode=!matches(target,source),q=mode!=='live'?chooseQa():null,label=$('qaLabel').value.trim();
  const base=mode!=='live'?{qa_athlete_id:q.target_id,preview_label:label}:{};
  let reviewAction,commitAction,fields,r,commit;
  if(mode==='qa'){reviewAction='review_qa_mirror';commitAction='commit_qa_mirror';fields={source_week_id:source.week_id,...base};r=await call(reviewAction,fields);commit={...fields,approved_revision:r.approval_revision};}
  else if(revisionMode&&mode==='both'){reviewAction='review_combined';commitAction='commit_combined';fields={source_week_id:source.week_id,athlete_id:target.target_id,destination_week_id:target.week_id,...base};r=await call(reviewAction,fields);commit={...fields,live_revision:r.live?.approval_revision,qa_revision:r.qa?.approval_revision};}
  else if(revisionMode){reviewAction='review_saved_revision';commitAction='commit_saved_revision';fields={source_week_id:source.week_id,athlete_id:target.target_id,destination_week_id:target.week_id};r=await call(reviewAction,fields);commit={...fields,approved_revision:r.approval_revision};}
  else if(mode==='both'){reviewAction='review_assigned_week_and_qa';commitAction='commit_assigned_week_and_qa';fields={...targetWeek(target),week_id:target.week_id,...base};r=await call(reviewAction,fields);commit={...fields,live_revision:r.live?.revision,qa_revision:r.qa?.approval_revision};}
  else{reviewAction='review_programming_live';commitAction='commit_week';fields={...targetWeek(target),week_id:target.week_id};r=await call(reviewAction,fields);if(r.week_id!==target.week_id)throw Error('Assigned week changed.');commit={...fields,week_id:r.week_id,approved_revision:r.revision};}
  $('approval').hidden=false;
  const snapshot=r.source_snapshot||r.live?.source_snapshot||r.qa?.source_snapshot;
  if(!snapshot||snapshot.week?.id!==source.week_id||!Array.isArray(snapshot.days))throw Error('Reviewed source snapshot unavailable. Review again.');
  const n=counts(snapshot.days),qaSlot=r.qa?.preview_week_number??r.preview_week_number;
  text('approvalSummary',[target.recipient+' · Week '+target.week_number,mode==='qa'?'QA only':mode==='both'?'Live and QA':'Live only',n.days+' days · '+n.blocks+' blocks · '+n.demos+' demo links',qaSlot?'QA slot '+qaSlot+' · '+label:'',...(r.issues||[])].filter(Boolean).join('\n'));
  drawPlan('approvalPlan',snapshot.days);
  if(!Array.isArray(r.issues)||r.issues.length)throw Error('Publication blocked. Resolve the listed issues.');
  approval={action:commitAction,fields:commit,mode};status('Exact destination and saved content reviewed. Approve to publish.');
 }catch(e){status(e.message);}finally{setBusy(false);}
};
$('approve').onchange=updateButtons;
async function verify(){
 if(!receipts.length||busy)return;setBusy(true);$('verify').disabled=true;
 try{const out=await Promise.all(receipts.map(async r=>{try{const v=await call(null,{receipt_id:r.id},'verify-week-delivery');if(v.receipt_id!==r.id||!v.verified_at)throw Error();return r.name+' · '+r.id+' · Verified · '+v.days+' days · '+v.blocks+' blocks · '+v.exercise_video_mappings+' demos';}catch{return r.name+' · '+r.id+' · Committed; delivery verification pending';}}));text('receiptStatus',out.join('\n'));status(out.every(x=>x.includes(' · Verified · '))?'All selected destinations committed and verified.':'Publication committed; retry outstanding verification only.');}finally{$('verify').disabled=false;setBusy(false);}
}
$('publish').onclick=async()=>{
 if(!approval||!$('approve').checked||busy)return;setBusy(true);const approved=approval;
 try{const r=await call(approved.action,approved.fields),next=approved.mode==='both'?[{name:'Live athlete / school',id:r.live?.receipt_id},{name:'QA Preview',id:r.qa?.receipt_id}]:[{name:approved.mode==='qa'?'QA Preview':'Live athlete / school',id:r.receipt_id}];
 if(next.some(x=>!x.id)||new Set(next.map(x=>x.id)).size!==next.length)throw Error('Missing distinct receipts; check publication before retrying.');
 receipts=next;clearApproval();context=null;$('results').hidden=false;text('receiptStatus','Receipts issued. Checking delivery…');
 }catch(e){status(e.message+' Retry the same approved request if the connection was interrupted.');}finally{setBusy(false);}
 if(receipts.length)await verify();
};
$('verify').onclick=verify;
$('login').onsubmit=async e=>{e.preventDefault();const data=new FormData($('login'));const {error}=await db.auth.signInWithPassword({email:data.get('email'),password:data.get('password')});$('login').reset();if(error){status('Sign-in unsuccessful.');return;}await load();};
$('logout').onclick=async()=>{if(busy||institutionalReview.busy())return;institutionalReview.reset();performanceEditor.select(null);await db.auth.signOut();generation++;catalog={targets:[],exercises:[]};target=source=context=parsed=approval=null;receipts=[];$('workspace').hidden=true;$('results').hidden=true;$('paste').value='';$('savedPlan').replaceChildren();$('pastePlan').replaceChildren();$('approvalPlan').replaceChildren();await load();};
load();
