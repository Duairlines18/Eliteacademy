import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeQaApi} from './api-handler.mjs';
import {founderVerifier} from './auth.mjs';
const fake={coach:Array.from({length:5},(_,i)=>({id:i,coach:'coach-only marker'})),athlete:Array.from({length:5},(_,i)=>({id:i}))};
const origin='https://duairlineseliteacademy.com';
const handler=makeQaApi({verify:async token=>token==='qa',events:fake});
const req=(method='POST',token='',body={role:'coach'},o=origin)=>new Request('https://example.test/functions/v1/specialist-toolkit-qa',{method,headers:{origin:o,...(token?{Authorization:'Bearer '+token}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})});
test('QA-only API denies unknown identities and forbidden origins, and separates roles',async()=>{
 assert.equal((await handler(req('POST'))).status,401);
 assert.equal((await handler(req('POST','customer'))).status,403);
 assert.equal((await handler(req('POST','qa',{role:'coach'},'https://untrusted.test'))).status,403);
 assert.equal((await handler(req('GET','qa'))).status,405);
 assert.equal((await handler(req('POST','qa',{role:'director'}))).status,400);
 const e=await handler(req('POST','qa',{action:'eligibility'}));assert.deepEqual(await e.json(),{eligible:true,version:'2.1.0'});
 const a=await handler(req('POST','qa',{role:'athlete'}));assert.equal(a.headers.get('cache-control'),'no-store');assert.ok(!(await a.text()).includes('coach-only'));
 const c=await handler(req('POST','qa',{role:'coach'}));assert.equal((await c.json()).events.length,5);
 assert.equal((await handler(req('OPTIONS'))).headers.get('access-control-allow-origin'),origin);
});
test('verified identity and live enabled check are both required',async()=>{
 const client={auth:{getUser:async token=>({data:{user:{id:token,email_confirmed_at:'confirmed'}},error:null})}};
 assert.equal(await founderVerifier(client,['qa'],async()=>true)('customer'),false);
 assert.equal(await founderVerifier(client,['qa'],async()=>false)('qa'),false);
 assert.equal(await founderVerifier(client,['qa'],async()=>true)('qa'),true);
});
test('static integration contains only generic renderer; dashboard requires server eligibility',()=>{
 const html=readFileSync('index.html','utf8'),page=readFileSync('hub/specialist-toolkits/index.html','utf8'),script=readFileSync('hub/specialist-toolkits/preview.mjs','utf8');
 assert.match(html,/authEdgePost\('specialist-toolkit-qa',\{action:'eligibility'\},stamp\)/);
 assert.match(html,/result\?\.eligible!==true\|\|stamp!==sessionStamp\(\)/);
 assert.match(html,/void mountSpecialistQaEntry\(\);/);
 assert.match(page,/href="\/#\/hub\/athlete"/);
 assert.match(script,/functions\/v1\/specialist-toolkit-qa/);
 assert.doesNotMatch(script,/prototype_html|contributorSlots|coach-only marker/);
});
