import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makePreviewApi,parentVerifier} from '../supabase/functions/founder-parent-400m-preview/handler.mjs';
const require=createRequire(import.meta.url);
const {JSDOM}=require(process.env.JSDOM_MODULE||'/tmp/du-checkin-qa/node_modules/jsdom/lib/api.js');
const {mount}=require('../hub-delivery/founder-parent-400m-preview.js');
const fake={name:'Test Athlete',days:['Mon','Tue','Wed','Thu','Fri'].map((short,i)=>({short,label:short,title:'Session '+i,prescription:'Assigned dose '+i})),weeks:[30,35,40,45],lessons:['Understand','Visualise','Apply','Competition','Develop','Reflect'].map(title=>({title,lines:['Test principle']}))};
const req=(token,action='preview',origin='https://duairlineseliteacademy.com')=>new Request('https://example.test',{method:'POST',headers:{origin,...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify({action,athleteId:'spoof'})});
test('API denies anonymous, other user, unconfirmed and inactive parent, origin and wrong action',async()=>{
 let seen=[];
 const client={auth:{getUser:async token=>({data:{user:{id:token==='other'?'other':'owner',email_confirmed_at:token==='unconfirmed'?null:'confirmed'}}})},from:table=>{assert.equal(table,'athletes');return {select:col=>{assert.equal(col,'id');return {eq:(key,id)=>{assert.equal(key,'parent_user_id');assert.equal(id,'owner');return {eq:(key,status)=>{assert.equal(key,'access_status');assert.equal(status,'active');return {limit:async()=>({data:seen.length?[]:[{id:'linked'}]})}}}}}}}}};
 const api=makePreviewApi({verify:parentVerifier(client,'owner'),payload:fake});
 for(const [token,action,origin,code] of [[null,'preview',undefined,401],['other','preview',undefined,403],['unconfirmed','preview',undefined,403],['owner','preview','https://wrong.test',403],['owner','bad',undefined,400]]){
  const res=await api(req(token,action,origin));assert.equal(res.status,code);assert.doesNotMatch(await res.text(),/Assigned dose/);
 }
 let res=await api(req('owner','eligibility'));assert.deepEqual(await res.json(),{eligible:true});assert.equal(res.headers.get('cache-control'),'no-store');
 res=await api(req('owner'));assert.deepEqual(await res.json(),fake);
 seen.push('inactive');res=await api(req('owner'));assert.equal(res.status,403);assert.doesNotMatch(await res.text(),/Assigned dose/);
});
test('preview is additive, gated, stale-safe, has all five training selectors and six lessons',async()=>{
 const dom=new JSDOM('<main><div class="hub-athlete-compact-intro">Parent programme</div><article>Existing workout</article></main>');
 const main=dom.window.document.querySelector('main');let current=true;
 await mount({main,load:async()=>({eligible:false}),isCurrent:()=>current});assert.equal(main.querySelector('[data-du400-entry]'),null);
 await mount({main,load:async()=>{current=false;return {eligible:true}},isCurrent:()=>current});assert.equal(main.querySelector('[data-du400-entry]'),null);
 current=true;let calls=[];
 await mount({main,load:async action=>{calls.push(action);return action==='eligibility'?{eligible:true}:fake},isCurrent:()=>current});
 assert.equal(main.querySelectorAll('[data-du400-entry]').length,1);assert.match(main.textContent,/Existing workout/);
 const dialog=main.querySelector('dialog');dialog.showModal=()=>dialog.setAttribute('open','');dialog.close=()=>{dialog.removeAttribute('open');dialog.dispatchEvent(new dom.window.Event('close'))};
 main.querySelector('[data-du400-entry] button').click();await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(calls,['eligibility','preview']);assert.equal(dialog.open,true);
 const days=[...dialog.querySelectorAll('.du400-days button')];assert.equal(days.length,5);
 days.forEach((b,i)=>{b.click();assert.match(dialog.textContent,new RegExp('Assigned dose '+i));assert.equal(b.getAttribute('aria-pressed'),'true')});
 assert.equal(dialog.querySelectorAll('details').length,6);
 const weeks=[...dialog.querySelectorAll('.du400-weeks button')];weeks[3].click();assert.match(dialog.textContent,/45 minutes × 3/);assert.equal(dialog.querySelector('.du400-days').hidden,true);
 dialog.querySelector('button').click();assert.equal(dialog.open,false);assert.equal(dialog.children.length,0);assert.match(main.textContent,/Existing workout/);dom.window.close();
});
