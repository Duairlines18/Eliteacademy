export function bearerToken(request){
  return request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
}
// Read-only founder preview: no programme writes and no client-controlled identity.
const origins=new Set(['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com']);
export function makePreviewApi({verify,payload,loadDashboard}){
 return async request=>{
  const origin=request.headers.get('origin')||'';
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(origins.has(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'});
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
  if(origin&&!origins.has(origin))return reply(403,{error:'Request not allowed'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed'});
  const token=bearerToken(request);
  if(!token)return reply(401,{error:'Sign in required'});
  try{
   if(!await verify(token))return reply(403,{error:'Preview access required'});
   let body;try{body=await request.json()}catch{return reply(400,{error:'Invalid request'})}
   if(body?.action==='eligibility')return reply(200,{eligible:true});
   if(body?.action==='volleyball-layout' && Object.keys(body).length===1){
    const pages=['understand','visualise','apply','competition','plan','reflect'];
    const titles=['Understand','Visualise','Apply','Competition','Develop','Reflect'];
    const copy=['Notice your posture before and after landing.','Watch the movement demonstrations in your assigned session.','Connect lateral movement to changing direction on court.','Use your assigned pre-match warm-up.','Follow the current weekly objective.','Discuss one movement you felt confident performing.'];
    const days=['Athletic movement & single-leg strength','Quick feet, coordination & mobility','Multidirectional elasticity & volleyball athleticism'];
    const purposes=['Build control when jumping and landing.','Practise quick changes of direction.','Connect jumping and lateral movement.'];
    return reply(200,{readOnly:true,athlete:{displayName:'Andria'},exercises:[],programme:{title:'Volleyball Development',sport:'Volleyball',week:13,totalWeeks:13,phase:'Multidirectional Athleticism & Agility',sessions:days.map((title,i)=>({id:'layout-day-'+(i+1),day:'Day '+(i+1),title,objective:purposes[i],items:[],prescriptions:[]}))},toolkits:[{id:'ATHLETIC_PERFORMANCE',title:'Athletic Performance — Volleyball Edition',cue:'Move. React. Elevate. Control.',navigation:pages.map(key=>[key]),lessons:Object.fromEntries(pages.map((key,i)=>[key,{title:titles[i],body:copy[i]}]))}]});
   }
   if(body?.action==='dashboard'){
    if(Object.keys(body).some(key=>key!=='action')||typeof loadDashboard!=='function')return reply(400,{error:'Unsupported request'});
    const dashboard=await loadDashboard();
    if(!dashboard)return reply(503,{error:'Preview unavailable'});
    return reply(200,dashboard);
   }
   if(body?.action!=='preview')return reply(400,{error:'Unsupported action'});
   return reply(200,payload);
  }catch{return reply(503,{error:'Preview unavailable'})}
 };
}
export function parentVerifier(client,allowedId){
 return async token=>{
  const {data,error}=await client.auth.getUser(token);
  const user=data?.user;
  if(error||!allowedId||user?.id!==allowedId||!user.email_confirmed_at)return false;
  const result=await client.from('athletes').select('id').eq('parent_user_id',user.id).eq('access_status','active').limit(1);
  return !result.error&&result.data?.length===1;
 };
}
