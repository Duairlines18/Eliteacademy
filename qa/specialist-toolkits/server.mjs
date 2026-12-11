export function createHandler({legacy,html,verifyFounder,events}){
 const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
 const json=(status,body)=>new Response(JSON.stringify(body),{status,headers});
 return async request=>{
  const url=new URL(request.url);
  if(url.searchParams.get("toolkits")!=="1"){
   const response=await legacy(request);
   if(request.method!=="GET"||!response.ok||!response.headers.get("content-type")?.includes("text/html"))return response;
   const body=await response.text();
   return new Response(body.replace('<div id="app"></div>','<p><a style="color:var(--gold)" href="?toolkits=1">Founder Specialist Toolkits →</a></p><div id="app"></div>'),{status:response.status,headers:response.headers});
  }
  if(request.method==="GET")return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
  if(request.method!=="POST")return json(405,{error:"Method not allowed."});
  const bearer=request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i);
  if(!bearer)return json(401,{error:"Founder sign-in required."});
  try{
   if(!await verifyFounder(bearer[1]))return json(403,{error:"Founder access required."});
   let body;try{body=await request.json()}catch{return json(400,{error:"Invalid request."})}
   const role=body?.role;
   if(role!=="coach"&&role!=="athlete")return json(400,{error:"Unsupported preview role."});
   const projection=events[role];
   if(!Array.isArray(projection)||projection.length!==5)return json(503,{error:"Preview unavailable."});
   return json(200,{version:"2.1.0",role,events:projection});
  }catch{return json(503,{error:"Preview unavailable."})}
 };
}
export function makePage(css,bootSource,approach,adjustment,config){
 const js=`(${bootSource})(${approach.toString()},${adjustment.toString()},${JSON.stringify(config)});`;
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Du Airlines · Specialist Toolkits QA</title><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"><script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.0"></script><style>${css}</style></head><body><main class="qa-wrap"><a href="?">‹ QA Preview</a><p id="qa-status" role="status"></p><div id="specialist-app"></div><noscript>JavaScript is required for this authenticated preview.</noscript></main><script>${js.replace(/<\/script/gi,"<\\/script")}</script></body></html>`;
}
