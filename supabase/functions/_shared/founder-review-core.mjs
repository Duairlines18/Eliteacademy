// Deployment-only config. No environment fallback, legacy parent identity, or client input can enable this gate.
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
export function resolveFounderConfig(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='subjectKeys,userId'||typeof value.userId!=='string'||!uuid.test(value.userId)||!Array.isArray(value.subjectKeys)||!value.subjectKeys.length)return null;
 const athleteIds=new Set(),cohortIds=new Set(),approved=new Set();
 for(const entry of value.subjectKeys){
  if(typeof entry!=='string'||approved.has(entry))return null;
  const parts=entry.split(':');
  if(parts.length!==2)return null;
  const [role,key]=parts;
  if(role==='private-athlete'||role==='parent-athlete'){
   const id=key.slice(8);
   if(!key.startsWith('athlete-')||!uuid.test(id)||athleteIds.has(id))return null;
   athleteIds.add(id);
  }else if(['school-athlete','school-coach','sports-director'].includes(role)){
   const pieces=key.split('.');
   if(pieces.length!==3||!uuid.test(pieces[0])||pieces[1]!==role||!uuid.test(pieces[2]))return null;
   cohortIds.add(pieces[0]);
  }else return null;
  approved.add(entry);
 }
 return {founderId:value.userId,scope:JSON.stringify({athleteIds:[...athleteIds],cohortIds:[...cohortIds]}),approved};
}
export function scopedFounderSubjects(configuration,subjects){
 if(!configuration||!Array.isArray(subjects))return [];
 return subjects.filter(subject=>subject&&configuration.approved.has(subject.role+':'+subject.key));
}
const supportedRoles=new Set(['private-athlete','parent-athlete','school-athlete','school-coach','sports-director']);
export function createFounderReview({verifyUser,founderId,subjects,loadPublished}){
 const deny=()=>{throw new Error('Review unavailable')};
 return async function review(token,request){
  if(!founderId||typeof token!=='string'||!token||!request||typeof request!=='object')return deny();
  const user=await verifyUser(token);
  if(!user||user.id!==founderId||!user.email_confirmed_at)return deny();
  const allowed=await subjects();
  if(!Array.isArray(allowed))return deny();
  const eligible=allowed.filter(s=>s.active===true&&supportedRoles.has(s.role)&&typeof s.key==='string'&&s.key&&typeof s.label==='string');
  if(new Set(eligible.map(s=>s.key)).size!==eligible.length)return deny();
  if(request.action==='list'&&Object.keys(request).length===1)return {readOnly:true,subjects:eligible.map(({key,role,label,school})=>({key,role,label,...(school ? {school} : {})}))};
  if(request.action!=='review'||Object.keys(request).some(k=>!['action','key','week'].includes(k))||typeof request.key!=='string')return deny();
  const subject=eligible.find(s=>s.key===request.key);
  if(!subject)return deny();
  if ('week' in request && (subject.school || !Number.isSafeInteger(request.week) || request.week<1)) return deny();
  const data=await loadPublished(subject,request.week);
  if(!data||data.contentStatus!=='published'||data.readOnly!==true)return deny();
  return {readOnly:true,role:subject.role,experience:data};
 };
}
