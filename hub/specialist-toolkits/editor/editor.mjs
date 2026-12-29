// Restricted editor. Authentication uses the existing QA session and server gate.
const config={"url":"https://hiktwkdfvlujszczthdu.supabase.co","key":"sb_publishable_MKg9hNp7WuDlnK0TnlwwtQ_n8j4-dYx"};
const $=id=>document.getElementById(id);
const names={'100':'100m','200':'200m','400':'400m',LJ:'Long Jump',TJ:'Triple Jump',PLYO:'Plyometrics'};
const key=f=>f.role+':'+JSON.stringify(f.path);
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=2500&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)&&!/https?:\/\/|javascript:/i.test(v);
let client,sessionOwner='',epoch=0,expiry,source=null,edits=new Map(),role='athlete',busy=false;
const status=value=>$('editor-status').textContent=value;
function clearPreview(){$('editor-preview-panel').hidden=true;$('specialist-app').replaceChildren();$('qa-status').textContent='';}
function clearDetail(){source=null;edits.clear();$('editor-detail').hidden=true;$('editor-fields').replaceChildren();$('editor-title').textContent='';$('editor-source').textContent='';$('editor-filter').value='';$('editor-review').hidden=true;$('editor-review').open=false;$('editor-diff').replaceChildren();clearPreview();}
function lock(message,login=false){
 ++epoch;sessionOwner='';clearTimeout(expiry);busy=false;clearDetail();$('editor-edition').replaceChildren();$('editor-workspace').hidden=true;$('editor-login').hidden=!login;$('editor-login-form').reset();$('editor-login-form').querySelector('button').disabled=false;status(message);
}
function controls(){
 const ok=source&&edits.size>0&&edits.size<=60&&[...edits.values()].every(f=>valid(f.value));
 $('editor-save').disabled=busy||!ok;$('editor-preview').disabled=busy||!source||![...edits.values()].every(f=>valid(f.value));
 for(const id of ['editor-edition','editor-load'])$(id).disabled=busy;
 $('editor-changes').textContent=edits.size?edits.size+' unsaved text changes · maximum 60 per version.':'No unsaved changes.';
 $('editor-review').hidden=!edits.size;
 const diff=$('editor-diff');diff.replaceChildren();
 for(const [k,change] of edits){
  const original=source?.fields.find(f=>key(f)===k);
  if(!original)continue;
  const item=document.createElement('section');item.className='editor-field';
  const title=document.createElement('strong');title.textContent=change.role+' · '+original.label;
  const prior=document.createElement('p');prior.textContent='Before: '+original.value;
  const next=document.createElement('p');next.textContent='After: '+change.value;
  item.append(title,prior,next);diff.append(item);
 }
}
function editionLabel(e){
 return (names[e.event]||e.event)+' · '+(e.draftRevision?'Draft revision':e.publishedAt?'Published source':'Unpublished source')+' · '+(e.draftRevision?e.version.slice(17,34)+' · '+e.id.slice(0,8):e.version);
}
async function api(action,extra={},stamp=epoch){
 const {data:{session}}=await client.auth.getSession();
 if(stamp!==epoch)throw Error('Session changed');
 if(!session?.access_token||session.user?.id!==sessionOwner){lock('Sign in to continue.',true);throw Error('Session changed')}
 const res=await fetch(config.url+'/functions/v1/specialist-toolkit-qa?studio=1',{method:'POST',headers:{'Content-Type':'application/json',apikey:config.key,Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...extra}),cache:'no-store'});
 if(stamp!==epoch)throw Error('Session changed');
 if(res.status===401||res.status===403){lock('Founder editor unavailable. Sign in with the authorized QA Preview account.',true);throw Error('Access denied')}
 if(!res.ok)throw Error(res.status===409?'The source changed. Reload the edition before saving.':'Unable to complete the draft operation.');
 const payload=await res.json();if(stamp!==epoch||payload.draftOnly!==true)throw Error('Invalid editor response');return payload;
}
async function catalogue(stamp=epoch,selected=''){
 const result=await api('editor_catalogue',{},stamp);
 const list=$('editor-edition');list.replaceChildren();
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose an edition';list.append(placeholder);
 for(const edition of result.editions||[]){if(!names[edition.event])continue;const opt=document.createElement('option');opt.value=edition.id;opt.textContent=editionLabel(edition);list.append(opt);}
 if(selected)list.value=selected;
 $('editor-workspace').hidden=false;$('editor-login').hidden=true;status('Select a stored toolkit edition. Published content remains unchanged.');
}
function renderFields(){
 if(!source)return;
 const host=$('editor-fields');host.replaceChildren();
 const filter=$('editor-filter').value.toLowerCase().trim();
 for(const field of source.fields.filter(f=>f.role===role&&(!filter||f.label.toLowerCase().includes(filter)||f.value.toLowerCase().includes(filter)))){
  const row=document.createElement('label');row.className='editor-field';const name=document.createElement('span');name.textContent=field.label;
  const input=document.createElement('textarea');input.maxLength=2500;input.rows=3;input.value=edits.get(key(field))?.value??field.value;input.disabled=busy;
  input.addEventListener('input',()=>{if(input.value===field.value)edits.delete(key(field));else edits.set(key(field),{role:field.role,path:field.path,value:input.value});input.setAttribute('aria-invalid',String(input.value!==field.value&&!valid(input.value)));clearPreview();controls();});
  row.append(name,input);host.append(row);
 }
 if(!host.children.length){const msg=document.createElement('p');msg.textContent='No editable text fields match this view.';host.append(msg);}
 document.querySelectorAll('[data-editor-role]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.editorRole===role)));
 controls();
}
async function load(id){
 if(!id)return;
 const stamp=++epoch;busy=true;clearDetail();controls();status('Loading exact edition…');
 try{
  const data=await api('editor_read',{id},stamp);
  if(data.edition?.id!==id||!Array.isArray(data.fields)||!data.content?.athlete||!data.content?.coach||typeof data.fingerprint!=='string')throw Error('Invalid edition response');
  source=data;role='athlete';$('editor-title').textContent=names[data.edition.event]+' · '+(data.edition.draftRevision?'Draft revision':'Source edition');
  $('editor-source').textContent=editionLabel(data.edition)+' · '+data.edition.assignments+' existing assignments on this source. Saving creates a separate unassigned version.';
  $('editor-detail').hidden=false;status('Edition loaded. Changes are private until explicitly saved as a new draft.');
 }catch(error){if(stamp===epoch){clearDetail();status(error.message);}}
 finally{if(stamp===epoch){busy=false;renderFields();controls();}}
}
function showPreview(){
 if(!source||busy||![...edits.values()].every(f=>valid(f.value)))return;
 try{
  const event=structuredClone(source.content[role]);
  for(const f of edits.values()){if(f.role!==role)continue;let target=event;for(const part of f.path.slice(0,-1))target=target[part];target[f.path.at(-1)]=f.value;}
  if(typeof window.renderAssignedLesson!=='function')throw Error();
  $('editor-preview-panel').hidden=false;window.renderAssignedLesson(event,role,'event');
  $('editor-preview-panel').scrollIntoView({behavior:'smooth',block:'start'});
 }catch{clearPreview();status('Preview unavailable for this stored edition. No content was published.');}
}
async function save(){
 if(!source||busy||!edits.size||edits.size>60||![...edits.values()].every(f=>valid(f.value)))return;
 const stamp=epoch;busy=true;clearPreview();renderFields();status('Saving a new unassigned draft version…');
 try{
  const data=await api('editor_save',{id:source.edition.id,fingerprint:source.fingerprint,edits:[...edits.values()]},stamp);
  if(!data.edition?.draftRevision||data.edition.publishedAt!==null||data.edition.assignments!==0)throw Error('Unexpected save response');
  await catalogue(stamp,data.edition.id);
  if(stamp!==epoch)return;
  await load(data.edition.id);
  if(source?.edition.id===data.edition.id)status('Draft saved as a separate version. Published editions and assignments are unchanged.');
 }catch(error){if(stamp===epoch)status(error.message);}
 finally{if(stamp===epoch){busy=false;renderFields();controls();}}
}
function setExpiry(session){
 clearTimeout(expiry);
 if(session?.expires_at)expiry=setTimeout(()=>lock('Session expired. Sign in again.',true),Math.max(0,session.expires_at*1000-Date.now()));
}
async function boot(){
 if(!window.supabase){lock('Authentication unavailable. Reload this page.');return;}
 client=window.supabase.createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 $('editor-login-form').onsubmit=async e=>{e.preventDefault();const form=e.target,button=form.querySelector('button');button.disabled=true;status('Checking founder sign-in…');try{
  const {error}=await client.auth.signInWithPassword({email:form.email.value,password:form.password.value});if(error)throw Error();form.reset();await start();
 }catch{lock('Sign-in failed. Try again.',true)}finally{button.disabled=false;}};
 $('editor-signout').onclick=async()=>{lock('Signed out.',true);await client.auth.signOut()};
 $('editor-load').onclick=()=>{const id=$('editor-edition').value;if(id&&(!edits.size||confirm('Discard unsaved edits and load the selected edition?')))load(id)};
 $('editor-filter').oninput=renderFields;
 document.querySelectorAll('[data-editor-role]').forEach(button=>button.onclick=()=>{if(!busy){role=button.dataset.editorRole;clearPreview();renderFields()}});
 $('editor-preview').onclick=showPreview;$('editor-save').onclick=save;
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'||!session){lock('Sign in to continue.',true);return;}
  if(sessionOwner&&session.user.id!==sessionOwner){lock('Account changed. Sign in again.',true);return;}
  if(sessionOwner===session.user.id)setExpiry(session);
 });
 await start();
}
async function start(){
 const {data:{session}}=await client.auth.getSession();
 if(!session?.user?.id){lock('Sign in with your authorized QA Preview account.',true);return;}
 const stamp=++epoch;sessionOwner=session.user.id;setExpiry(session);clearDetail();$('editor-login').hidden=true;status('Checking founder authorization…');
 try{await catalogue(stamp);}catch(error){if(stamp===epoch)lock(error.message,true)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
