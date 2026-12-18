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
  const token=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!token)return reply(401,{error:'Sign in required'});
  try{
   if(!await verify(token))return reply(403,{error:'Preview access required'});
   let body;try{body=await request.json()}catch{return reply(400,{error:'Invalid request'})}
   if(body?.action==='eligibility')return reply(200,{eligible:true});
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
