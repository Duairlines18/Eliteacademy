'use strict';
// Synthetic rendered acceptance; no real school data, Supabase writes, or paid staging.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium,webkit}=require('playwright');
const crest=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2XcAAAAASUVORK5CYII=','base64');
(async()=>{
 for(const [key,port,name,accent,days,weeks,athleteEvents,coachEvents] of [
  ['blue',4181,'Synthetic Blue School','#174078',2,4,['400'],['400']],
  ['plum',4182,'Synthetic Plum School','#702650',4,6,['100'],['100','200']]
 ]){
  const base='http://127.0.0.1:'+port;
  const server=spawn(process.execPath,['supabase/qa/school-browser-fixture.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,DU_INSTITUTION_QA:key,DU_SCHOOL_QA_PORT:String(port)}});
  try{
   await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error('Fixture exited '+code)));});
   for(const [profile,engine,width] of [['mobile',webkit,390],['desktop',chromium,1440]]){
    const browser=await engine.launch({headless:true});
    try{
     for(const role of ['athlete','coach','director']){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      try{
       const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
       await page.route('**/*',route=>{
        const url=route.request().url();
        if(url.startsWith(base+'/'))return route.continue();
        if(url.endsWith('/institutional-crests/'+key+'/crest.png'))return route.fulfill({contentType:'image/png',body:crest});
        return route.abort();
       });
       const slot=role==='athlete'?'01':role==='coach'?'staff':'director';
       const route=role==='athlete'?'athlete':'staff';
       await page.goto(base+'/qa/'+slot+'#/hub/'+route);
       const hub=page.locator('.ph-hub');
       await hub.waitFor();
       await page.locator('.du-school-identity strong').filter({hasText:name}).waitFor();
       assert.equal(await page.locator('.hub-shell').getAttribute('data-school-theme'),'institution');
       assert.equal(await page.locator('.hub-shell').evaluate(el=>el.style.getPropertyValue('--school-accent')),accent);
       const rgb=hex=>'rgb('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')+')';
       assert.equal(await page.locator('.du-school-identity span').evaluate(el=>getComputedStyle(el).color),rgb(accent));
       const contrast=await hub.locator('.ph-tabs button').evaluateAll(els=>{
        const luminance=value=>{
         const match=/^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:\s*[,/]\s*([0-9.]+))?\s*\)$/.exec(value);
         if(!match||match[4]!==undefined&&Number(match[4])!==1)throw Error('Expected opaque computed RGB: '+value);
         const channels=match.slice(1,4).map(Number);
         if(channels.some(c=>!Number.isFinite(c)||c<0||c>255))throw Error('Invalid computed RGB: '+value);
         return channels.map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
        };
        const ratio=(fg,bg)=>{const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
        if(ratio('rgb(255, 255, 255)','rgb(0, 0, 0)')!==21||ratio('rgb(23, 64, 120)','rgb(23, 64, 120)')!==1)throw Error('Contrast measurement self-check failed');
        return els.map(el=>{const s=getComputedStyle(el);return {label:el.getAttribute('aria-label')||el.textContent.trim(),foreground:s.color,background:s.backgroundColor,ratio:ratio(s.color,s.backgroundColor)};});
       });
       assert.ok(contrast.length&&contrast.every(c=>c.ratio>=4.5),'institution week/day selector text contrast '+JSON.stringify(contrast));
       assert.equal(await page.locator('.du-school-identity img').getAttribute('src'),'https://hiktwkdfvlujszczthdu.supabase.co/storage/v1/object/public/institutional-crests/'+key+'/crest.png');
       const expected=role==='athlete'?athleteEvents:role==='coach'?coachEvents:[];
       assert.deepEqual(await hub.locator('.ph-education').evaluateAll(els=>els.map(el=>el.dataset.event)),expected);
       if(role!=='director'){
        const dayButtons=hub.getByRole('group',{name:'Training days'}).getByRole('button');
        assert.equal(await dayButtons.count(),days);
        assert.equal(await hub.locator('.ph-primary').evaluate(el=>getComputedStyle(el).backgroundColor),rgb(accent));
        assert.equal(await hub.locator('.ph-weeks').locator('a,button').count(),weeks);
        assert.equal(await hub.locator('.hub-athlete-compact-intro + .hub-premium-standard + .ph-coach-feedback + .hub-premium-routines + .ph-coach-education + .ph-panel').count(),1);
        const event=expected[0],card=hub.locator('.ph-education[data-event="'+event+'"]');
        await hub.getByText(event+'m · Specialist '+(role==='coach'?'Coaching':'Athlete')+' Toolkit',{exact:true}).click();
        await card.getByRole('button',{name:/^Understand/}).click();
        const dialog=hub.locator('.ph-lesson'),frame=dialog.frameLocator('iframe');
        await frame.locator('.event-title').waitFor({timeout:15000});
        if(role==='athlete')assert.doesNotMatch(await frame.locator('#specialist-app').textContent(),/Coach private/);
        await dialog.getByRole('button',{name:'Close lesson'}).click();
        await dialog.waitFor({state:'detached'});
        await dayButtons.first().click();
        await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__copied=t}}));
        await hub.getByRole('button',{name:role==='coach'?'Copy day':'Copy Workout',exact:true}).click();
        await page.waitForFunction(()=>typeof window.__copied==='string');
        assert.match(await page.evaluate(()=>window.__copied),/A-March.*1 × 20 m/);
        if(role==='athlete')assert.equal(await hub.getByRole('button',{name:/^Print/}).count(),0);
       }else{
        assert.equal(await hub.locator('a.ph-director-session').count(),days);
        assert.equal(await hub.locator('a.ph-director-session').first().evaluate(el=>getComputedStyle(el).color),rgb(accent));
        assert.equal(await hub.getByRole('button',{name:/Copy|Print|Present/}).count(),0);
       }
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' '+role+' '+profile+' fits viewport');
       assert.deepEqual(errors,[]);
       await page.screenshot({path:'/tmp/du-performance-hub-'+key+'-'+role+'-'+profile+'.png',fullPage:true,animations:'disabled'});
      }finally{await context.close();}
     }
    }finally{await browser.close();}
   }
  }finally{server.kill();await new Promise(resolve=>{if(server.exitCode!==null||server.signalCode!==null)resolve();else server.once('exit',resolve);});}
 }
 console.log('Two synthetic institutions: distinct branding, session counts, toolkit roles, lesson, copy and director boundaries verified across mobile WebKit and desktop Chromium.');
})().catch(e=>{console.error(e);process.exitCode=1});
