import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const origin='https://performance-fixture.test';
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="host"></main><script type="module">import {mountPerformanceTools} from "/hub/specialist-toolkits/performance-tools.mjs";window.mountPerformanceTools=mountPerformanceTools;</script>'});if(['/hub/specialist-toolkits/performance-tools.mjs','/hub/specialist-toolkits/performance-tools-core.mjs'].includes(url.pathname))return route.fulfill({contentType:'application/javascript',body:readFileSync(url.pathname.slice(1),'utf8')});return route.abort()});
 await page.goto(origin);await page.waitForFunction(()=>typeof window.mountPerformanceTools==='function');
 const fixture={version:'1.5.0',notice:'Synthetic private review',source:'Synthetic fixture',distances:[200,250],benchmarks:{A:{Boys:{200:[20,24,28,32]},Girls:{200:[24,28,32,36]}}},eventTools:{'100':['pace','steps','race'],LJ:['approach']},ladder:[4,4,4,4.5,5,5,5.5,6,6.5,7,7,7,7],sprint:['Push','Rise','Transition','Execute'],approach:{behind:{causes:['Possible rhythm issue'],cue:'Build rhythm',move:'towards the board'},over:{causes:['Possible reaching'],cue:'Natural rhythm',move:'away from the board'},mixed:{causes:['Variable start'],cue:'Repeat rhythm',move:''}}};
 await page.evaluate(f=>window.mountPerformanceTools(document.querySelector('#host'),f,'100','event'),fixture);
 await page.getByText('1600m per group').waitFor();
 await page.getByRole('checkbox',{name:'A Girls'}).check();await page.getByText('A Girls | 8 × 200m',{exact:false}).waitFor();
 await page.getByLabel('Distance (m)').selectOption('250');await page.getByText('Confirm cross-distance reference pace or enter a coach target.').waitFor();assert.equal(await page.getByRole('button',{name:'Copy trackside card'}).isDisabled(),true);
 await page.getByRole('checkbox',{name:'Coach has reviewed suitability and matched timing/start where relevant'}).check();await page.getByText('200m average-speed scenario',{exact:false}).waitFor();
 await page.getByRole('button',{name:'DU Acceleration Ladder'}).click();await page.getByText('72.5 from start',{exact:false}).waitFor();await page.getByRole('img',{name:'Cone intervals and separate acceleration finish'}).waitFor();await page.getByLabel('Marker count').selectOption('7');await page.getByText('32 from start',{exact:false}).waitFor();
 await page.getByRole('button',{name:'Race execution'}).click();await page.getByRole('img',{name:'Four sprint phases: push, rise, transition, execute'}).waitFor();
 await page.evaluate(f=>{const h=document.querySelector('#host');h.replaceChildren();window.mountPerformanceTools(h,f,'LJ','apply')},fixture);
 assert.equal(await page.getByText('If the error persists',{exact:false}).count(),0);await page.getByLabel('How often?').selectOption('repeated');await page.getByLabel('Early check mark').selectOption('same');await page.getByRole('checkbox',{name:'Coach confirms stable mechanics and comparable conditions'}).check();await page.getByText('towards the board',{exact:false}).waitFor();
 assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log('Synthetic private utility mobile interactions passed');
}finally{await browser.close()}
