// Public write-only intake. Existing authenticated CRM proxy is unchanged.
const origins=new Set(["https://duairlineseliteacademy.com","https://www.duairlineseliteacademy.com"]);
const airtable="https://api.airtable.com/v0/appw9nNcbuqFdiRTT/tbltFq98Bz8lykOoe";
const tiers:Record<string,[number,number,number,number]>={"school-a":[100,1,1,3],"school-b":[200,2,2,6],"school-c":[400,4,3,10],guided:[300,3,2,8],integrated:[400,3,2,8]};
const plans:Record<string,string>={"school-a":"Coaching Toolkit Licence — $100","school-b":"Performance Licence — $200","school-c":"Department Performance Licence — $400",guided:"Guided Specialist — from $300",integrated:"Integrated Athlete Development — from $400",institutional:"Institutional partnership",unsure:"Help me choose"};
const names:Record<string,string>={jumps:"Horizontal Jumps",sprints:"Sprint Development","400":"400m Development","800":"800m Development",speed:"Speed & Movement",power:"Plyometrics & Explosive Power",strength:"Strength Foundations",mobility:"Mobility, Activation & Recovery"};
const roles=["Independent coach","Club coach","Club director","School coach","Sports director","School leader","Other"];
const methods=["Email","WhatsApp call"];
const env=(key:string)=>Deno.env.get(key)||"";
const clean=(x:unknown,n:number)=>typeof x==="string"&&x.length<=n?x.trim():null;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const own=(o:object,k:string)=>Object.hasOwn(o,k);
function reply(origin:string,status:number,data:unknown){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin",...(origins.has(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"content-type"}:{})}})}
async function digest(text:string,secret:string){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const bytes=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(text)));return [...bytes].map(x=>x.toString(16).padStart(2,"0")).join("")}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";const out=(s:number,d:unknown)=>reply(origin,s,d);
 if(!origins.has(origin))return out(403,{error:"Origin not allowed"});
 if(req.method==="OPTIONS")return out(200,{ok:true});
 const sitekey=env("WEBSITE_ENQUIRY_SITE_KEY"),secret=env("WEBSITE_ENQUIRY_TURNSTILE_SECRET"),token=env("WEBSITE_ENQUIRY_AIRTABLE_TOKEN"),hmac=env("WEBSITE_ENQUIRY_HMAC_SECRET"),service=env("SUPABASE_SERVICE_ROLE_KEY"),url=env("SUPABASE_URL");
 if(!sitekey||!secret||!token||hmac.length<32||!service||!url||env("WEBSITE_ENQUIRY_ENABLED")!=="true")return out(503,{error:"Online intake unavailable"});
 if(req.method==="GET")return out(200,{sitekey});
 if(req.method!=="POST")return out(405,{error:"Method not allowed"});
 if(!req.headers.get("content-type")?.startsWith("application/json"))return out(415,{error:"Invalid content type"});
 try{
  const reader=req.body?.getReader();if(!reader)return out(400,{error:"Missing body"});let size=0;const chunks:Uint8Array[]=[];for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>12000){await reader.cancel();return out(413,{error:"Request too large"})}chunks.push(value)}const buf=new Uint8Array(size);let offset=0;for(const chunk of chunks){buf.set(chunk,offset);offset+=chunk.length}
  let p:any;try{p=JSON.parse(new TextDecoder().decode(buf))}catch{return out(400,{error:"Invalid request"})}
  if(!p||typeof p!=="object"||Array.isArray(p)||p.consent!==true||!uuid.test(p.requestId||"")||typeof p.challenge!=="string"||!p.challenge||p.challenge.length>2048)return out(400,{error:"Invalid request or consent"});
  const name=clean(p.name,100),org=clean(p.organisation,120),email=clean(p.email,160),role=clean(p.role,40),plan=clean(p.plan,40),method=clean(p.contact_method,30),phone=clean(p.whatsapp,35),notes=clean(p.notes,500),start=clean(p.start,10),outcome=clean(p.outcome,100),block=clean(p.block,100),payment=clean(p.payment,40),coaches=clean(p.coaches,1),athletes=clean(p.athletes,2);
  if([name,org,email,role,plan,method,phone,notes,start,outcome,block,payment,coaches,athletes].includes(null)||!name||!email||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!roles.includes(role!)||!own(plans,plan!)||!methods.includes(method!)||!["","1","2","3"].includes(coaches!)||!["","0","3","6","8","10"].includes(athletes!)||!["Not yet decided","USD bank transfer","EcoCash USD"].includes(payment!)||!["Block 1 — Foundations","Existing licence — next block enquiry"].includes(block!)||(start&&!/^\d{4}-\d{2}-\d{2}$/.test(start))||(method==="WhatsApp call"&&!/^\+[1-9][0-9 ()-]{6,29}$/.test(phone!)))return out(400,{error:"Please review contact and package details"});
  if(!Array.isArray(p.programme)||p.programme.length>8||p.programme.some((k:unknown)=>typeof k!=="string"||!own(names,k))||new Set(p.programme).size!==p.programme.length)return out(400,{error:"Invalid development areas"});
  const tier=tiers[plan!];if((tier&&(p.programme.length<1||p.programme.length>tier[1]||Number(coaches)>tier[2]||Number(athletes)>tier[3]))||(!tier&&!["unsure","institutional"].includes(plan!)&&!p.programme.length))return out(400,{error:"Requested access exceeds the selected package"});
  const verified=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret,response:p.challenge}),signal:AbortSignal.timeout(8000)});
  const v=await verified.json();if(!verified.ok||!v.success||v.action!=="website_enquiry"||!["duairlineseliteacademy.com","www.duairlineseliteacademy.com"].includes(v.hostname))return out(400,{error:"Verification expired; please try again"});
  const data={"Name":name,"Organisation":org,"Email":email,"WhatsApp":method==="WhatsApp call"?phone:"","Role":role,"Package":plans[plan!],"Development Areas":p.programme.map((k:string)=>names[k]).join(", "),"Access Requested":"Coaches: "+(coaches||"Discuss")+"; athletes: "+(athletes||"Discuss"),"Preferred Start":start,"Follow-up Method":method,"Payment Preference":payment,"Context":[outcome,block,notes].filter(Boolean).join("\n"),"Consent Version":"website-enquiry-v1"};
  // Hash request plus canonical payload: retries cannot overwrite a different submission.
  const receipt="DU-"+(await digest(p.requestId.toLowerCase()+JSON.stringify(data),hmac)).slice(0,32);
  const bucket=await digest(email.toLowerCase(),hmac);
  const rate=await fetch(url+"/rest/v1/rpc/website_enquiry_rate_gate",{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},body:JSON.stringify({p_bucket:bucket}),signal:AbortSignal.timeout(8000)});
  if(!rate.ok)return out(503,{error:"Online intake unavailable; use email or retry"});
  if(await rate.json()!==true)return out(429,{error:"Too many enquiries; please try again later or use email"});
  // No write to Account, Opportunity, payment, or Stage fields on an upsert.
  const saved=await fetch(airtable,{method:"PATCH",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({performUpsert:{fieldsToMergeOn:["Receipt"]},records:[{fields:{Receipt:receipt,...data}}]}),signal:AbortSignal.timeout(10000)});
  if(!saved.ok)return out(503,{error:"Enquiry not confirmed; retry or send email"});
  const result=await saved.json();if(result.records?.length!==1||result.records[0].fields?.Receipt!==receipt)return out(503,{error:"Enquiry not confirmed; retry or send email"});
  return out(200,{receipt});
 }catch{return out(503,{error:"Enquiry not confirmed; retry or send email"})}
});
