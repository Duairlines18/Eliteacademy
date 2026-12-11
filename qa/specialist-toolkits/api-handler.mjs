// Read-only, QA-only API. No toolkit material is sent before the identity gate.
const allowedOrigins=new Set(['https://duairlineseliteacademy.com','https://www.duairlineseliteacademy.com']);
export function makeQaApi({verify,events,phasePhotos}){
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
   if(body?.action&&body.action!=='catalogue')return reply(400,{error:'Unsupported action.'});
   const role=body?.role;
   if(role!=='coach'&&role!=='athlete')return reply(400,{error:'Unsupported scenario.'});
   const selected=events[role];
   if(!Array.isArray(selected)||selected.length!==5)return reply(503,{error:'Preview unavailable.'});
   const projected=phasePhotos?selected.map(event=>event.id==='TJ'?{...event,phasePhotos}:event):selected;
   return reply(200,{role,version:'2.1.0',events:projected});
  }catch{return reply(503,{error:'Preview unavailable.'})}
 };
}
