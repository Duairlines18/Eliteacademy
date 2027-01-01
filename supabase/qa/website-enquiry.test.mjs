import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {webcrypto,randomUUID} from 'node:crypto';
const src=stripTypeScriptTypes(readFileSync(new URL('../functions/website-enquiry/index.ts',import.meta.url),'utf8'));
const origin='https://duairlineseliteacademy.com';
const good=()=>({requestId:randomUUID(),consent:true,challenge:'mock-token',name:'QA Synthetic',organisation:'QA Only',email:'qa@example.invalid',role:'Sports director',plan:'school-b',contact_method:'Email',whatsapp:'',notes:'',start:'',outcome:'Not yet decided',block:'Block 1 — Foundations',payment:'Not yet decided',coaches:'2',athletes:'6',programme:['sprints','jumps']});
function setup({enabled=true,challenge=true,rate=true,airtable=true}={}){
 let handler;const writes=[];const env={WEBSITE_ENQUIRY_ENABLED:enabled?'true':'false',WEBSITE_ENQUIRY_SITE_KEY:'mock-site',WEBSITE_ENQUIRY_TURNSTILE_SECRET:'mock-secret',WEBSITE_ENQUIRY_AIRTABLE_TOKEN:'mock-token',WEBSITE_ENQUIRY_HMAC_SECRET:'x'.repeat(32),SUPABASE_SERVICE_ROLE_KEY:'mock-service',SUPABASE_URL:'https://example.invalid'};
 vm.runInNewContext(src,{Deno:{env:{get:k=>env[k]},serve:h=>handler=h},Response,Request,TextEncoder,TextDecoder,Uint8Array,crypto:webcrypto,AbortSignal,fetch:async(url,opts)=>{
  if(url.includes('siteverify'))return Response.json({success:challenge,action:'website_enquiry',hostname:'duairlineseliteacademy.com'});
  if(url.includes('/rpc/'))return Response.json(rate);
  writes.push(JSON.parse(opts.body));return airtable?Response.json({records:[{fields:writes.at(-1).records[0].fields}]}):Response.json({}, {status:503});
 }});
 const send=(p,opts={})=>handler(new Request('https://example.invalid',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...opts},body:JSON.stringify(p)}));
 return {send,writes,handler};
}
test('valid enquiry yields stable receipt; no CRM stages, payments or account links writable',async()=>{const s=setup(),p=good();const a=await s.send(p),b=await s.send(p);assert.equal(a.status,200);const x=await a.json(),y=await b.json();assert.match(x.receipt,/^DU-[a-f0-9]{32}$/);assert.equal(x.receipt,y.receipt);const fields=s.writes[0].records[0].fields;for(const k of ['Stage','Account','Opportunity','Agreed USD','Payment Request Reference'])assert.equal(Object.hasOwn(fields,k),false);assert.deepEqual(s.writes[0].performUpsert.fieldsToMergeOn,['Receipt']);});
test('invalid scope, consent, duplicate areas or phone do not write',async()=>{const s=setup();for(const patch of [{athletes:'10'},{coaches:'3'},{consent:false},{programme:['jumps','jumps']},{contact_method:'WhatsApp call',whatsapp:'123'},{plan:'school-a'},{plan:'__proto__'}])assert.equal((await s.send({...good(),...patch})).status,400);assert.equal(s.writes.length,0);});
test('different scope with same request id does not overwrite old receipt',async()=>{const s=setup(),p=good();const a=await (await s.send(p)).json(),b=await (await s.send({...p,programme:['jumps','power']})).json();assert.notEqual(a.receipt,b.receipt);});
test('fails closed for missing enablement, challenge, rate, origin, or CRM confirmation',async()=>{for(const [opts,status] of [[{enabled:false},503],[{challenge:false},400],[{rate:false},429],[{airtable:false},503]]){const s=setup(opts),r=await s.send(good());assert.equal(r.status,status);assert.equal(Object.hasOwn(await r.json(),'receipt'),false);if(opts.airtable!==false)assert.equal(s.writes.length,0);}const s=setup();assert.equal((await s.send(good(),{Origin:'https://evil.invalid'})).status,403);assert.equal(s.writes.length,0);});

test('guided and integrated scope caps apply server-side; broad partnership interest is not a fixed-price entitlement',async()=>{for(const plan of ['guided','integrated']){const s=setup(),p={...good(),plan,coaches:'2',athletes:'8',programme:['jumps','sprints','power']};assert.equal((await s.send(p)).status,200);for(const patch of [{programme:['jumps','sprints','power','strength']},{coaches:'3'},{athletes:'10'},{programme:[]}])assert.equal((await s.send({...p,...patch})).status,400);assert.equal(s.writes.length,1);}const s=setup();assert.equal((await s.send({...good(),plan:'institutional',programme:['jumps','sprints','400','800','speed','power','strength','mobility']})).status,200);});
