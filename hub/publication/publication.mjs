import {parseHandoff,receiptPair,verifyPair} from './publication-logic.mjs';
const config={"url": "https://hiktwkdfvlujszczthdu.supabase.co", "key": "sb_publishable_MKg9hNp7WuDlnK0TnlwwtQ_n8j4-dYx"};
const db=window.supabase.createClient(config.url,config.key);
const $=id=>document.getElementById(id), status=$('status'), login=$('login'), review=$('review'), result=$('result'), confirm=$('confirm'), publish=$('publish');
const request=parseHandoff(location.hash);
let approved=null,receipts=null,busy=false;
function text(el,value){el.textContent=String(value??'');}
function node(tag,value){const el=document.createElement(tag);text(el,value);return el;}
function clearReview(){approved=null;review.hidden=true;confirm.checked=false;publish.disabled=true;$('plan').replaceChildren();$('issues').replaceChildren();}
async function call(endpoint,body){
 const {data,error}=await db.auth.getSession();
 if(error||!data.session)throw Error('Sign in with your Coach Du account.');
 const response=await fetch(config.url+'/functions/v1/'+endpoint,{method:'POST',headers:{authorization:'Bearer '+data.session.access_token,apikey:config.key,'content-type':'application/json'},body:JSON.stringify(body)});
 const payload=await response.json().catch(()=>null);
 if(!response.ok)throw Error(payload?.message||payload?.code||'Request unavailable.');
 return payload;
}
function renderPlan(days){
 $('plan').replaceChildren();
 for(const day of days||[]){
  const details=document.createElement('details');details.append(node('summary',day.day+' · '+day.title));
  for(const block of day.blocks||[]){
   details.append(node('h3',block.title));const c=block.content||{},list=document.createElement('ul');
   if(c.instruction)list.append(node('li',c.instruction));
   for(const item of c.items||[])list.append(node('li',item));
   for(const p of c.prescriptions||[])list.append(node('li',[p.exerciseCode,p.dosage,p.rest,p.cues,p.instruction].filter(Boolean).join(' · ')));
   for(const v of c.video_links||[]){const row=document.createElement('li');text(row,v.exercise+' · '+v.video_url);list.append(row);}
   details.append(list);
  }
  $('plan').append(details);
 }
}
async function load(){
 clearReview();if(!request){text(status,'Open a saved programme review link from ChatGPT or Control Room. No programme selected.');return;}
 const {data}=await db.auth.getSession();
 login.hidden=Boolean(data.session);$('logout').hidden=!data.session;
 if(!data.session){text(status,'Sign in to review the saved programme. No publication has occurred.');return;}
 try{
  text(status,'Checking both destinations…');const r=await call('programme-publication',{action:'review_combined',...request});
  if(r.live?.source_week_id!==request.source_week_id||r.live?.destination_week_id!==request.destination_week_id||r.qa?.qa_athlete_id!==request.qa_athlete_id||r.qa?.preview_label!==request.preview_label)throw Error('Review target mismatch.');
  text($('heading'),r.athlete_name+' · Week '+r.live.week_number+' · '+r.phase);
  text($('summary'),r.live.source_days+' days · '+r.live.source_blocks+' blocks · '+r.exercise_video_mappings+' exercise demos · QA slot '+r.qa.preview_week_number+' · '+r.qa.preview_label);
  for(const issue of r.issues||[])$('issues').append(node('li',issue));
  renderPlan(r.plan);
  review.hidden=false;approved=Array.isArray(r.issues)&&r.issues.length===0&&r.plan?.length===7?r:null;
  text(status,approved?'Review the programme below, then approve both destinations.':'Publication blocked. Resolve the listed issues first.');
 }catch(e){clearReview();text(status,e.message);}
}
async function verify(){
 if(!receipts||busy)return;busy=true;$('verify').disabled=true;
 try{
  const rows=await verifyPair(receipts,b=>call('verify-week-delivery',b));
  text($('receipts'),rows.map(r=>r.name+' · '+r.id+' · '+(r.verified?'Verified · '+r.days+' days · '+r.blocks+' blocks · '+r.exerciseVideoMappings+' exercise demos':'Committed; delivery verification outstanding')).join('\n'));
  text(status,rows.every(r=>r.verified)?'Both destinations committed and delivery verified.':'Publication committed. One or more delivery verifications need retry.');
 }finally{busy=false;$('verify').disabled=false;}
}
confirm.onchange=()=>{publish.disabled=!(approved&&confirm.checked&&!busy);};
publish.onclick=async()=>{
 if(!approved||!confirm.checked||busy)return;busy=true;publish.disabled=true;confirm.disabled=true;
 try{
  text(status,'Publishing both destinations…');
  const r=await call('programme-publication',{action:'commit_combined',...request,live_revision:approved.live.approval_revision,qa_revision:approved.qa.approval_revision});
  receiptPair(r);receipts=r;clearReview();result.hidden=false;text($('receipts'),'Both receipts issued. Checking delivery…');
 }catch(e){text(status,e.message+' If the connection was interrupted, retry this same approval; no duplicate receipts will be created.');}
 finally{busy=false;confirm.disabled=false;publish.disabled=!(approved&&confirm.checked);}
 if(receipts)await verify();
};
$('verify').onclick=verify;
login.onsubmit=async event=>{event.preventDefault();const fields=new FormData(login);const {error}=await db.auth.signInWithPassword({email:fields.get('email'),password:fields.get('password')});login.reset();if(error){text(status,'Sign-in unsuccessful. Check your coach credentials.');return;}await load();};
$('logout').onclick=async()=>{if(busy)return;await db.auth.signOut();clearReview();receipts=null;result.hidden=true;await load();};
load();
