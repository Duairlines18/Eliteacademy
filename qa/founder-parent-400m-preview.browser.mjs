import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const fake={name:'Review Athlete',days:['Mon','Tue','Wed','Thu','Fri'].map((short,i)=>({short,label:short,title:'Session '+i,prescription:'Approved training '+i})),weeks:[30,35,40,45],lessons:['Understand','Visualise','Apply','Competition','Develop','Reflect'].map(title=>({title,lines:['Learning principle']}))};
const browser=await chromium.launch({headless:true});
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.setContent('<main style="padding:8px;--hub-bg:#204735;--hub-panel:#28513e;--hub-panel-2:#315c47;--hub-gold:#c7a25a;--gold-soft:#dcc38c"><p>Existing workout</p></main>');
  await page.addScriptTag({path:resolve('hub-delivery/founder-parent-400m-preview.js')});
  await page.evaluate(async p=>window.Du400Preview.mount({main:document.querySelector('main'),isCurrent:()=>true,load:async action=>action==='eligibility'?{eligible:true}:p}),fake);
  assert.equal(await page.getByText('Existing workout').count(),0);
  assert.equal(await page.locator('.du400-track').isVisible(),true);
  assert.equal(await page.locator('details').count(),6);
  const palette=()=>page.evaluate(()=>{const css=s=>getComputedStyle(document.querySelector(s));return [css('.du400-preview').backgroundColor,css('.du400-lessons details').backgroundColor,css('.du400-weeks button[aria-pressed=true]').backgroundColor,css('.du400-title').color,css('.du400-track rect').fill]});
  assert.deepEqual(await palette(),['rgb(32, 71, 53)','rgb(40, 81, 62)','rgb(49, 92, 71)','rgb(220, 195, 140)','rgb(40, 81, 62)']);
  await page.locator('main').evaluate(el=>el.style.setProperty('--hub-bg','#224938'));
  assert.equal((await palette())[0],'rgb(34, 73, 56)','Preview inherits shared Hub theme rather than a hard-coded green');
  await page.locator('main').evaluate(el=>el.style.setProperty('--hub-bg','#204735'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'No horizontal overflow at '+width);
  for(const [i,day] of fake.days.entries()){await page.getByRole('button',{name:day.label,exact:true}).click();assert.equal(await page.getByText('Approved training '+i,{exact:true}).isVisible(),true)}
  for(const title of fake.lessons.map(x=>x.title)){await page.locator('summary').filter({hasText:title}).click();assert.equal(await page.locator('details[open]').count(),1);await page.locator('summary').filter({hasText:title}).click()}
  await page.getByRole('button',{name:'W4',exact:true}).click();assert.equal(await page.getByText(/45 minutes × 3/).isVisible(),true);assert.equal(await page.locator('.du400-days').isVisible(),false);
  await page.getByRole('button',{name:'W1',exact:true}).click();assert.equal(await page.locator('.du400-days').isVisible(),true);
  await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/founder-400m-'+width+'.png',fullPage:true});await page.close();
 }
 console.log('Standalone 400m browser checks passed at 390px and 1440px.');
}finally{await browser.close()}
