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
