// Founder-only immutable toolkit draft editor. Never publish or assign from this API.
const baseVersions=Object.freeze({'100':'2.1.0','200':'2.1.0','400':'founder-qa-preview-2.1.0','LJ':'saints-existing-catalogue-2.1.0','TJ':'saints-existing-catalogue-2.1.0','PLYO':'2.1.0'});
const roles=['athlete','coach'];
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const revision=/^founder-draft-v1-\d{17}-[a-f0-9-]{36}-[a-f0-9-]{36}$/;
const origins=new Set(['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...keys].sort().join(',');
const validText=v=>typeof v==='string'&&v.trim().length>0&&v.length<=2500&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)&&!/https?:\/\/|javascript:/i.test(v);
export function eligibleEdition(row){
 return Boolean(row&&own(baseVersions,row.event_key)&&uuid.test(row.id)&&
  (row.version===baseVersions[row.event_key]||(revision.test(row.version)&&row.published_at===null&&Number(row.assignments)===0))&&
  (row.published_at===null||Number.isFinite(Date.parse(row.published_at))&&Date.parse(row.published_at)<=Date.now()));
}
function validContent(row){
 return eligibleEdition(row)&&roles.every(role=>{const v=row[role+'_content'];return v&&typeof v==='object'&&!Array.isArray(v)&&v.id===row.event_key&&v.role===role});
}
export function editableFields(value,role){
 if(!roles.includes(role)||!value||value.role!==role)return [];
 const fields=[];
 const add=(obj,key,path,label)=>{if(obj&&own(obj,key)&&typeof obj[key]==='string'&&obj[key].length<=2500)fields.push({path:[...path,key],label,value:obj[key]})};
 for(const key of ['title','cue','intro'])add(value,key,[],key);
 for(const key of ['cue','intro','remember'])add(value.lesson,key,['lesson'],'Understand · '+key);
 for(const key of ['parts','quiz']){
  const list=value.lesson?.[key];
  if(key==='quiz'&&Array.isArray(list)){for(let i=0;i<Math.min(list.length,2);i++)add(list,i,['lesson','quiz'],'Understand · quiz '+(i+1))}
  if(key==='parts'&&Array.isArray(list))list.forEach((part,i)=>{if(Array.isArray(part))for(let j=0;j<Math.min(part.length,2);j++)add(part,j,['lesson','parts',i],'Understand · step '+(i+1)+' '+(j===0?'heading':'explanation'))});
 }
 const pathKeys=['title','cue','goal','athlete','foundation','safety',...(role==='coach'?['observe','development','progress','review']:[])];
 for(const [group,keys,section] of [['paths',pathKeys,'Apply'],['modules',['name','cue','goal','athlete',...(role==='coach'?['coach','observe','science']:[])],'Coaching guidance'],['weeks',['title'],'Develop']]){
  if(Array.isArray(value[group]))value[group].forEach((item,i)=>{for(const key of keys)add(item,key,[group,i],section+' · '+(i+1)+' · '+key)});
 }
 if(Array.isArray(value.competition))value.competition.forEach((_,i)=>add(value.competition,i,['competition'],'Competition · '+(i+1)));
 if(Array.isArray(value.weeks))value.weeks.forEach((w,i)=>{if(Array.isArray(w?.resources))w.resources.forEach((item,j)=>{for(const key of ['title','cue','application'])add(item,key,['weeks',i,'resources',j],'Develop · week '+(i+1)+' · resource '+(j+1)+' · '+key)})});
 return fields;
}
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
export async function fingerprint(row){
 const body=canonical({id:row.id,event_key:row.event_key,version:row.version,published_at:row.published_at,athlete_content:row.athlete_content,coach_content:row.coach_content});
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
 return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function applyEdits(row,edits){
 if(!validContent(row)||!Array.isArray(edits)||edits.length<1||edits.length>60)throw Error('Invalid draft');
 const result={athlete_content:structuredClone(row.athlete_content),coach_content:structuredClone(row.coach_content)};
 const seen=new Set();
 for(const edit of edits){
  if(!exact(edit,['role','path','value'])||!roles.includes(edit.role)||!Array.isArray(edit.path)||!validText(edit.value))throw Error('Invalid edit');
  const k=edit.role+':'+JSON.stringify(edit.path);
  if(seen.has(k))throw Error('Duplicate edit');seen.add(k);
  const field=editableFields(row[edit.role+'_content'],edit.role).find(f=>JSON.stringify(f.path)===JSON.stringify(edit.path));
  if(!field||field.value===edit.value)throw Error('Unsupported edit');
  let target=result[edit.role+'_content'];
  for(const key of field.path.slice(0,-1))target=target[key];
  target[field.path.at(-1)]=edit.value;
 }
 return result;
}
const meta=row=>({id:row.id,event:row.event_key,version:row.version,publishedAt:row.published_at,assignments:Number(row.assignments)||0,draftRevision:revision.test(row.version)});
export function createEditorApi({enabled,verify,store}){
 return async request=>{
  const origin=request.headers.get('origin')||'';
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  if(origins.has(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'});
  const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
  if(origin&&!origins.has(origin))return reply(403,{error:'Request not allowed'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed'});
  const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!token)return reply(401,{error:'Sign in required'});
  try{
   if(enabled!==true||!await verify(token))return reply(403,{error:'Founder editor unavailable'});
   const text=await request.text();
   if(text.length>180000)return reply(413,{error:'Request too large'});
   let body;try{body=JSON.parse(text)}catch{return reply(400,{error:'Invalid request'})}
   if(exact(body,['action'])&&body.action==='editor_catalogue'){
    const rows=await store.list();return reply(200,{editions:rows.filter(eligibleEdition).map(meta),draftOnly:true});
   }
   if(!['editor_read','editor_save'].includes(body?.action)||typeof body.id!=='string'||!uuid.test(body.id))return reply(400,{error:'Invalid request'});
   if(body.action==='editor_read'&&exact(body,['action','id'])){
    const row=await store.read(body.id);
    if(!validContent(row))return reply(404,{error:'Edition unavailable'});
    return reply(200,{edition:meta(row),fingerprint:await fingerprint(row),fields:roles.flatMap(role=>editableFields(row[role+'_content'],role).map(f=>({...f,role}))),content:{athlete:row.athlete_content,coach:row.coach_content},draftOnly:true});
   }
   if(body.action==='editor_save'&&exact(body,['action','id','fingerprint','edits'])&&typeof body.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(body.fingerprint)){
    const saved=await store.append(body.id,async row=>{
     if(!validContent(row)||await fingerprint(row)!==body.fingerprint)return null;
     const content=applyEdits(row,body.edits);
     const stamp=new Date().toISOString().replace(/\D/g,'');
     return {event_key:row.event_key,version:'founder-draft-v1-'+stamp+'-'+row.id+'-'+crypto.randomUUID(),...content,published_at:null};
    });
    if(!saved)return reply(409,{error:'Source changed or unavailable. Reload the edition.'});
    if(!eligibleEdition(saved)||saved.published_at!==null||Number(saved.assignments)!==0||!revision.test(saved.version))throw Error('Invalid saved draft');
    return reply(201,{edition:meta(saved),draftOnly:true});
   }
   return reply(400,{error:'Unsupported action'});
  }catch{return reply(400,{error:'Unable to complete draft operation. No publication is permitted.'})}
 };
}
