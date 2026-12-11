import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { events } from './core.test.mjs';
import { createHandler,makePage } from './server.mjs';
import { approach,adjustment } from './core.mjs';
import { css,bootSource } from './ui.mjs';
const html=makePage(css,bootSource,approach,adjustment,{url:'https://example.test',key:'fixture'});
const handler=createHandler({html,events,verifyFounder:async t=>t==='founder',legacy:async()=>new Response('<div id="app"></div>',{headers:{'content-type':'text/html'}})});
const server=createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const r=await handler(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method,headers:req.headers,...(body.length?{body}: {})}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){res.writeHead(500);res.end('Fixture error');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:"window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'founder'}}}),onAuthStateChange:()=>{},signOut:async()=>{},signInWithPassword:async()=>({error:null})}})}"}));
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/preview?toolkits=1');
 await page.locator('[data-event="100"]').waitFor();
 let links=0;
 for(const role of ['coach','athlete']){
   if(role==='athlete'){await page.locator('[data-role="athlete"]').click();await page.locator('[data-event="100"]').waitFor();}
   for(const id of ['100','200','400','LJ','TJ']){
     await page.locator('[data-event="'+id+'"]').click();
     if(id==='100')assert.equal(await page.locator('[data-go="visualise"]').count(),0);
     else{await page.locator('[data-go="visualise"]').click();if(['LJ','TJ'].includes(id)){await page.locator('[name="count"]').fill('8');assert.match(await page.locator('#contact-output').innerText(),/15 total contacts/);await page.locator('[name="error"]').fill('12');await page.locator('[name="shoe"]').fill('24');assert.match(await page.locator('#adjust-output').innerText(),/0.50/);}else assert.equal(await page.locator('#race-results').count(),1);await page.locator('#qa-back').click();await page.locator('[data-go="plan"]').waitFor();}
     await page.locator('[data-go="plan"]').click();await page.locator('.weekly-resource').first().waitFor();assert.equal(await page.locator('.weekly-resource').count(),8);
     for(let i=0;i<8;i++){await page.locator('.weekly-resource [data-go]').nth(i).click();await page.locator('h2').filter({hasText:'Path'}).waitFor();if(role==='athlete')assert.equal(await page.getByText('Coach observation & intervention').count(),0);links++;await page.locator('#qa-back').click();await page.locator('.weekly-resource').first().waitFor();}
     await page.locator('#qa-back').click();await page.locator('[data-go="plan"]').waitFor();await page.locator('#qa-back').click();await page.locator('[data-event="100"]').waitFor();
   }
 }
 assert.equal(links,80);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 console.log('10 synthetic role views; 80 resource clicks; both jump simulators; mobile width and back navigation passed.');
 if(process.env.QA_SCREENSHOT_DIR){await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/synthetic-catalogue.png',fullPage:true});}
}finally{await browser.close();await new Promise(r=>server.close(r))}
