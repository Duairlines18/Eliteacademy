'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';const file=path.join(process.cwd(),name);res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.webp')?'image/webp':/\.jpe?g$/i.test(name)?'image/jpeg':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.HOMEPAGE_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process']}: {})});
 let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;};
 const hubFits=async p=>p.locator('#premium-role-panel').evaluate(panel=>{
   const grid=panel.querySelector('#du-hub-screen-grid'),screen=panel.querySelector('.du-hub-screen'),cta=panel.querySelector('#du-hub-buyer-link');
   const sr=screen.getBoundingClientRect(),cr=cta.getBoundingClientRect(),ctx=document.createElement('canvas').getContext('2d');
   return cr.top>=sr.bottom-1&&sr.width<=panel.clientWidth+1&&cr.right<=innerWidth+1&&[...grid.querySelectorAll('button')].every(b=>{
     const label=b.querySelector('span'),style=getComputedStyle(label),rect=b.getBoundingClientRect();
     ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
     return rect.height>=44&&rect.right<=innerWidth+1&&label.scrollWidth<=label.clientWidth+1&&label.textContent.split(/\s+/).every(word=>ctx.measureText(word).width<=label.clientWidth+2);
   });
 });

 try{
 // Social crawlers read initial HTML, not client-side route state.
 const shareRoutes=['/','/school-services/headmasters/','/school-services/directors/','/school-services/coaches/','/private-athlete-development/','/corporate-partners/','/school-services/','/school-services/guided/','/school-services/licences/','/school-services/demo/','/school-services/partnerships/'];
 const shareOrigin='https://duairlineseliteacademy.com',shareImage=shareOrigin+'/assets/homepage-story/world-stage-original.jpeg';
 const shareTitles=new Set();
 for(const route of shareRoutes){
   const html=fs.readFileSync(path.join(process.cwd(),route.slice(1),'index.html'),'utf8');
   const head=html.slice(0,html.indexOf('</head>'));
   const meta=key=>Array.from(head.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"\s*\/?\s*>/g)).filter(m=>m[1]===key).map(m=>m[2]);
   for(const key of ['og:title','og:description','og:url','og:image','og:image:alt','twitter:card','twitter:title','twitter:description','twitter:image','description'])ok(meta(key).length===1&&meta(key)[0],route+' has one nonempty '+key);
   ok(meta('og:url')[0]===shareOrigin+route,route+' has its own share URL');
   ok(head.includes('<link rel="canonical" href="'+shareOrigin+route+'">'),route+' has its own canonical URL');
   ok(meta('og:image')[0]===shareImage&&meta('twitter:image')[0]===shareImage,route+' uses the approved academy image, not Rank artwork');
   ok(meta('twitter:card')[0]==='summary_large_image'&&meta('twitter:title')[0]===meta('og:title')[0]&&meta('twitter:description')[0]===meta('og:description')[0],route+' has consistent preview metadata');
   ok(!shareTitles.has(meta('og:title')[0]),route+' has a distinct preview title');shareTitles.add(meta('og:title')[0]);
 }
 ok(fs.existsSync(path.join(process.cwd(),'assets/homepage-story/world-stage-original.jpeg')),'Approved share image exists');
 const context=await browser.newContext({reducedMotion:'reduce',hasTouch:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [375,390,430,768,1440]){
 await page.setViewportSize({width,height:900});errors.length=0;
 await page.goto(base,{waitUntil:'load'});
 await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');
 ok(await page.locator('#home-view').evaluate(e=>getComputedStyle(e).opacity==='1'),`${width}: homepage fully visible after route transition`);
 ok(await page.locator('#home-view').isVisible(),`${width}: homepage visible`);
 await page.locator('#home-view .du-cinematic-flight').waitFor({state:'attached'});
 await page.waitForFunction(()=>Array.from(document.styleSheets).some(s=>s.href?.includes('/assets/cinematic/dimension.css')));
 ok(await page.locator('#home-view .du-cinematic-flight').count()===1,`${width}: one decorative flight path`);
 ok(await page.locator('#home-view .du-cinematic-flight [data-flight-art="airplane"]').count()===1&&await page.locator('#home-view .du-cinematic-flight').getAttribute('aria-hidden')==='true',`${width}: simplified decorative airplane`);
 ok(await page.locator('#audience-pathways').evaluate(e=>getComputedStyle(e,'::before').content!=='none'&&getComputedStyle(e,'::before').pointerEvents==='none'&&getComputedStyle(e.querySelector('.wrap')).zIndex==='1'),`${width}: dimensional audience backdrop remains behind links`);
 ok(await page.locator('#home-view .du-cinematic-hub').count()===1,`${width}: one illustrative Hub visual`);
 ok(!(await page.locator('#home-view .du-cinematic-hub').isVisible()),`${width}: Hub visual respects closed disclosure`);
 ok(await page.locator('#home-view .du-flight-mark').evaluate(e=>getComputedStyle(e).transform==='none'),`${width}: reduced motion disables decorative tilt`);

 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}: no horizontal overflow`);
 ok(await page.locator('#home-view > #performance-hub').count()===1,`${width}: Hub section inside homepage`);
 ok(await page.locator('#home-view .commercial-services,#home-view .commercial-service').count()===0,`${width}: no duplicate specialist services`);
 ok(await page.locator('#home-view > #credentials + #du-airlines-story-intro + #audience-pathways').count()===1,`${width}: story follows complete credentials and precedes pathways`);
  const intro=page.locator('#du-airlines-story-intro');
  ok((await intro.locator('h2').innerText()).replace(/\s+/g,' ')==='Where you start should never limit how far you can fly.',`${width}: approved story headline`);
  ok((await intro.locator('figcaption').allTextContents()).join('|')==='Zimbabwe. Where it began.|The world. What became possible.',`${width}: chronological photo captions`);
  await intro.scrollIntoViewIfNeeded();
   const disclosure=intro.locator('details.du-story-intro-disclosure');
   const summary=disclosure.locator('summary');
   const uprightHeadline=()=>intro.locator('h2 .accent').evaluate(e=>{const s=getComputedStyle(e),a=e.getBoundingClientRect(),h=e.parentElement.getBoundingClientRect();return s.transform==='none'&&s.display==='block'&&a.width>0&&a.height>0&&a.left>=h.left-1&&a.right<=h.right+1&&a.top>=h.top&&a.bottom<=h.bottom+1;});
   ok(await uprightHeadline(),`${width}: collapsed headline accent upright and contained`);
   ok(await disclosure.evaluate(e=>!e.open),`${width}: story collapsed by default`);
   ok(await summary.isVisible()&&!(await intro.locator('.du-story-intro-photos').isVisible())&&!(await intro.locator('.du-story-intro-copy').isVisible())&&!(await intro.locator('a').isVisible()),`${width}: headline visible and story content hidden`);
   if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.evaluate(()=>document.fonts.ready);await intro.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'du-story-collapsed-'+width+'.png')});}
   await summary.focus();await summary.press('Enter');
   ok(await disclosure.evaluate(e=>e.open),`${width}: keyboard opens story`);
   ok(await uprightHeadline(),`${width}: keyboard-expanded headline accent upright and contained`);
   await summary.click();ok(await disclosure.evaluate(e=>!e.open),`${width}: pointer collapses story`);
   await summary.click();ok(await disclosure.evaluate(e=>e.open),`${width}: pointer reopens story`);
   ok(await uprightHeadline(),`${width}: pointer-expanded headline accent upright and contained`);
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}: expanded story has no horizontal overflow`);
  ok(await intro.locator('img').evaluateAll(async images=>{if(images.length!==2)return false;try{await Promise.all(images.map(i=>i.decode()));}catch{return false;}const [a,b]=images.map(i=>i.getBoundingClientRect());return images.every(i=>i.naturalWidth>0&&i.alt&&i.getBoundingClientRect().left>=0&&i.getBoundingClientRect().right<=innerWidth+1)&&Math.abs(a.top-b.top)<=1&&Math.abs(a.width-b.width)<=1&&Math.abs(a.height-b.height)<=1&&a.right<=b.left+1;}),`${width}: both approved photographs load and fit side by side`);
  const introCta=intro.getByRole('link',{name:'Discover the Du Airlines Story'});
  ok(await intro.evaluate((root)=>{const h=root.querySelector('.du-story-intro-heading').getBoundingClientRect(),p=root.querySelector('.du-story-intro-photos').getBoundingClientRect(),c=root.querySelector('.du-story-intro-copy').getBoundingClientRect(),a=root.querySelector('a').getBoundingClientRect();return a.top>=Math.max(p.bottom,c.bottom)-1&&(h.bottom<=p.top+1&&h.bottom<=c.top+1&&(innerWidth>=900?p.left>=c.right-1:p.bottom<=c.top+1));}),`${width}: editorial story layout and final discovery link`);
  ok(await introCta.getAttribute('href')==='/my-journey/',`${width}: existing story destination`);
  await introCta.focus();ok(await introCta.evaluate(e=>document.activeElement===e),`${width}: story CTA keyboard focus`);
  if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.evaluate(()=>document.fonts.ready);await intro.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'du-story-intro-'+width+'.png')});}
  await introCta.press('Enter');await page.waitForURL('**/my-journey/');ok(await page.locator('h1').first().isVisible(),`${width}: full story opens from keyboard`);
  await page.goto(base,{waitUntil:'load'});await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');
 ok(await page.locator('#audience-pathways a').count()===5,`${width}: five public buyer pathways`);
 ok(await page.locator('#knowledge-behind-system').count()===0,`${width}: knowledge proof does not clutter homepage`);
 ok(await page.locator('#audience-pathways a').evaluateAll(items=>items.every(e=>getComputedStyle(e).backgroundColor==='rgb(40, 81, 62)'&&e.getBoundingClientRect().height>=72)),`${width}: role cards use exact homepage raised-panel colour and accessible touch size`);
 ok(await page.locator('#audience-pathways a').evaluateAll(items=>new Set(items.map(e=>Math.round(e.getBoundingClientRect().left))).size===1),`${width}: approved single-column role cards`);
 ok(await page.locator('#home-view footer').count()===1,`${width}: footer inside homepage`);
 ok((await page.locator('.premium-hero h1').innerText()).replace(/\s+/g,' ').trim()==='Championship expertise. Within your reach.',`${width}: mission headline`);
 await page.locator('#credentials .du-honours').waitFor();
 ok(await page.locator('#credentials .du-honour').count()===14&&await page.locator('#credentials .du-honour').evaluateAll(items=>items.slice(0,3).map(e=>e.dataset.honour).join('|')==='ncaa|world|worlds'),`${width}: full career highlights in priority order`);
 ok(await page.locator('#credentials .du-honour > svg[aria-hidden=true]').count()===14,`${width}: understated achievement illustrations`);
 ok(await page.locator('#credentials .du-honours').getAttribute('data-autoplay')==='paused',`${width}: honours rotation respects reduced motion`);
 await page.locator('#credentials .du-honours-control[aria-label="Next honour"]').click();
 ok(await page.locator('#credentials .du-honours-track').evaluate(e=>e.scrollLeft>0&&e.scrollWidth>e.clientWidth),`${width}: honours manual navigation works`);
 ok(await page.locator('#home-view footer').getByText('Making championship knowledge accessible.',{exact:true}).isVisible(),`${width}: footer mission`);
 ok((await page.locator('#audience-pathways a > span:first-of-type > span').allTextContents()).join('|')==='Championship principles for life and leadership.|Strengthen your sporting department.|Coach with greater confidence.|Unlock individual potential.|Make opportunity accessible.',`${width}: audience outcome copy`);
 const broken=await page.locator('#home-view a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')).filter(h=>!h.startsWith('#/')&&h.length>1&&!document.getElementById(h.slice(1))));
 ok(!broken.length,`${width}: all homepage section links resolve: ${broken}`);
 const hero=await page.locator('.premium-hero').boundingBox(),title=await page.locator('.premium-hero h1').boundingBox();
 ok(title.y+title.height<=hero.y+hero.height,`${width}: hero heading fits`);
 const photo=await page.locator('.premium-hero .hero-media').evaluate(async e=>{const desktop=innerWidth>=900,style=getComputedStyle(e,desktop?'::before':null),value=style.backgroundImage,match=value.match(/url\(["']?(.*?)["']?\)/);if(!match)return {loaded:false};const img=new Image();img.src=match[1];try{await img.decode()}catch{return {loaded:false}};const b=e.getBoundingClientRect();return {loaded:img.naturalWidth>0&&img.naturalHeight>0,desktop,size:style.backgroundSize,width:b.width,height:b.height,panel:desktop?parseFloat(style.width):b.width};});
 ok(photo.loaded&&photo.width>0&&photo.height>0,`${width}: hero photograph loads and has a visible frame`);
 if(width>=900){
  ok(photo.size==='cover'&&Math.abs(photo.panel-photo.width/2)<=2,`${width}: desktop photograph fills the half-width panel without stretching`);
  ok(await page.locator('.premium-hero .hero-media').evaluate(e=>{const before=getComputedStyle(e,'::before'),after=getComputedStyle(e,'::after');return before.backgroundPosition==='50% 24%'&&after.display!=='none'&&after.backgroundImage.includes('linear-gradient')}),`${width}: desktop photo focal crop and integrated seam`);
  ok(await page.locator('.premium-hero .hero-inner').evaluate(e=>getComputedStyle(e).alignItems==='center'),`${width}: desktop text vertically centred`);
 }
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.evaluate(()=>document.fonts.ready);await page.locator('.premium-hero').screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'hero-'+width+'.png')});}

 await page.locator('#performance-hub details > summary').click();
 ok(await page.locator('#home-view .du-cinematic-hub').isVisible(),`${width}: Hub artwork appears on disclosure`);
 ok(await page.locator('#home-view .du-cinematic-hub').getAttribute('aria-hidden')==='true',`${width}: decorative art excluded from accessibility tree`);
 const roleRows=await page.locator('[data-premium-role]').evaluateAll(items=>items.map(e=>Math.round(e.getBoundingClientRect().top)));
 ok(new Set(roleRows).size===3,`${width}: five Hub roles form two pairs and a full-width director tab`);
 ok(await page.locator('[data-premium-role]').count()===5,`${width}: five public role previews`);
 ok(await page.locator('[data-premium-role]').evaluateAll(items=>items.every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.left>=0&&b.right<=innerWidth+1})),`${width}: role tabs fit viewport`);
 ok(await page.getByRole('tab',{name:'School Athlete',exact:true}).count()===1,`${width}: school athlete tab is distinct from private athlete`);
 ok(await page.getByRole('link',{name:'Access School Athlete Hub',exact:true}).isVisible(),`${width}: school athlete link is clear`);
 ok(await page.locator('.du-hub-proof li').count()===4,`${width}: four concrete product capabilities`);
 ok(await page.locator('#performance-hub').evaluate(e=>{const bg=getComputedStyle(e),overlay=getComputedStyle(e,'::before');return bg.backgroundImage.includes('linear-gradient')&&overlay.backgroundImage.includes('repeating-radial-gradient')&&overlay.pointerEvents==='none'&&getComputedStyle(e.querySelector('.wrap')).zIndex==='1';}),`${width}: continuous cinematic contour background stays behind interactive content`);
 ok(await page.locator('.du-hub-proof').innerText().then(t=>t.includes('WhatsApp')&&t.includes('Coach Du')),`${width}: founder demonstration and copy/share proof`);
 for(const [key,target] of Object.entries({athlete:'/school-services/demo/',coach:'/school-services/request/?role=School%20coach#enquiry',parent:'/enquire/?service=Digital%20coaching%20%26%20Performance%20Hub%20access#athlete',private:'/private-athlete-development/#priced-pathways',director:'/school-services/request/?role=Sports%20director#enquiry'})){
   await page.locator('[data-premium-role="'+key+'"]').click();
   await page.waitForFunction(target=>document.getElementById('du-hub-buyer-link')?.getAttribute('href')===target,target);
   ok(await page.locator('#du-hub-buyer-link').isVisible(),`${width}: ${key} buyer route visible`);
   const tiles=page.locator('#du-hub-screen-grid .du-hub-preview-tile');
   ok(await tiles.count()===6,`${width}: ${key} six grounded illustrative tiles`);
   ok(await tiles.evaluateAll(items=>items.every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>=44&&b.left>=0&&b.right<=innerWidth+1})),`${width}: ${key} touch tiles fit viewport`);
   ok(await hubFits(page),`${width}: ${key} whole words fit and CTA sits below preview`);
   await tiles.nth(2).click();
   ok(await tiles.nth(2).getAttribute('aria-pressed')==='true'&&await page.locator('.du-hub-tile-detail').innerText()!=='Choose a tile to see how it works.',`${width}: ${key} interactive feature explanation`);
 }
 await page.locator('[data-premium-role="athlete"]').click();

 ok(await page.locator('.premium-story-avatar').count()===3,`${width}: existing athlete photos reused`);
 ok(await page.locator('.premium-story-avatar').evaluateAll(images=>images.every(e=>(e.getAttribute('src')||'').startsWith('data:image/'))),`${width}: every athlete photo has its original source`);
 const more=page.locator('.premium-more');await more.locator('summary').click();ok(await more.getAttribute('open')!==null,`${width}: credentials expanded`);ok(await page.locator('.premium-more-grid > div').count()===4,`${width}: four credential groups`);ok(await page.locator('.premium-more-grid .du-chapter-mark svg[aria-hidden=true]').count()===4&&await page.locator('.premium-more-grid .du-chapter-achievement').count()===12,`${width}: illustrated archive preserves all achievement details`);ok((await page.locator('.premium-more-grid > div > strong').allTextContents()).join('|')==='International championships|National recognition|NCAA & conference honours|University honours & records',`${width}: approved credential headings`);ok(await page.locator('.premium-more-grid li').count()===12,`${width}: twelve approved career achievements without duplicate silver medal`);ok(await more.getByText('5× World Championships Competitor · Doha 2019, Oregon 2022, Nanjing 2025, Tokyo 2025, Toruń 2026',{exact:true}).isVisible(),`${width}: five verified World Championships appearances`);
 for(const [hash,id] of Object.entries({'sports':'audience-pathways','audience-pathways':'audience-pathways','speaking-leadership':'speaking-leadership','rank-collaboration':'rank-collaboration'})){
 await page.goto(base+'/#'+hash);await page.reload();
 await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');
 ok(await page.locator('#'+id).isVisible(),`${width}: ${hash} resolves to ${id}`);
 await page.waitForFunction(id=>{const t=document.getElementById(id),bar=document.querySelector('#home-view .topbar');return Math.abs(t.getBoundingClientRect().top-(bar.offsetHeight+16))<=4;},id);
 ok(true,`${width}: ${hash} scrolls to correct header offset`);
 }
 ok(await page.locator('#speaking-leadership').getAttribute('href')==='/school-services/headmasters/'&&await page.locator('#rank-collaboration').getAttribute('href')==='/corporate-partners/',`${width}: legacy speaking and Rank anchors retain relevant destinations`);
 ok(await page.locator('#home-view .premium-path-links').count()===0,`${width}: obsolete promotion removed`);
 for(const sport of ['soccer','track']){
 await page.goto(base+'/#/'+sport);await page.locator('#'+sport+'-view').waitFor({state:'visible'});
 ok(!await page.locator('#home-view').isVisible(),`${width}: legacy ${sport} direct route works`);
 }
 await page.goto(base);
 for(const [role,route] of Object.entries({athlete:'athlete',coach:'staff',parent:'parent',private:'private-athlete'})){
 await page.locator('#performance-hub details > summary').click();
 await page.locator(`[data-premium-role="${role}"]`).click();
 ok(await page.locator('#premium-role-link').getAttribute('href')===`#/hub/login/${route}`,`${width}: ${role} role link`);
 await page.locator('#premium-role-link').click();
 await page.waitForFunction(()=>!document.getElementById('home-view').checkVisibility());
 ok(await page.locator('#hub-root').isVisible(),`${width}: ${role} login rendered`);
 await page.locator('#hub-root input:visible').first().waitFor({state:'visible',timeout:15000});
 ok(await page.locator('#hub-root input').count()>0,`${width}: ${role} login inputs present`);
 ok(await page.locator('#home-view .premium-pathways').evaluateAll(sections=>sections.length>0&&sections.every(e=>!e.checkVisibility())),`${width}: all homepage pathways hidden on Hub`);
 await page.goto(base);
 }
 await page.goto(base+'/#/hub/login');
 const roles=page.locator('.hub-role-card');
 await roles.first().waitFor({state:'visible'});
 ok((await roles.locator('strong').allTextContents()).join('|')==='School Athlete|School Coach|Parent / Guardian|Private Athlete',`${width}: Hub chooser shows the four public access paths`);
 await page.goto(base+'/#/hub/login/professional');
 await page.locator('#hubAccountLoginForm input[type="email"]').waitFor({state:'visible'});
 ok(await page.getByRole('heading',{name:'Professional Performance',exact:true}).isVisible(),`${width}: saved professional sign-in link still works`);
 await page.goto(base);
 await page.locator('#performance-hub details > summary').click();
 await page.locator('[data-premium-role="athlete"]').focus();await page.keyboard.press('End');ok(await page.locator('[data-premium-role="director"]').getAttribute('aria-selected')==='true',`${width}: keyboard End selects sports director`);
 ok(await page.locator('#premium-role-link').getAttribute('href')==='/school-services/directors/'&&await page.locator('#du-hub-screen-title').innerText()==='Department development',`${width}: director preview leads to public catalogue`);
 await page.keyboard.press('Home');ok(await page.locator('[data-premium-role="athlete"]').getAttribute('aria-selected')==='true',`${width}: keyboard Home selects athlete`);
 const story=page.locator('.commercial-editorial details').filter({has:page.locator('a.du-story-entry')});
 await story.locator('summary').click();ok(await story.locator('a[href="/my-journey/"]').isVisible(),`${width}: founder biography accessible`);
 await page.locator('#stories > summary').click();
 if(width<=899){
 const track=page.locator('#premium-story-grid');
 await page.evaluate(()=>document.fonts.ready);
 // Set up the vertical viewport before measuring the native horizontal gesture.
 await track.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 await track.hover({position:{x:40,y:40}});
 const box=await track.boundingBox();const y=Math.max(box.y+20,Math.min(800,box.y+box.height/2));
 const startX=box.x+box.width*.8;
 const hit=await page.evaluate(({x,y})=>{const node=document.elementFromPoint(x,y);return {inside:!!node?.closest('#premium-story-grid'),tag:node?.tagName||'none',id:node?.id||'',className:typeof node?.className==='string'?node.className.slice(0,100):'',x,y,viewport:[innerWidth,innerHeight]};},{x:startX,y});
 ok(hit.inside,`${width}: gesture starts inside story carousel; hit=${JSON.stringify(hit)}`);
 // Playwright wheel input exercises native horizontal scrolling across Chromium versions.
 // Physical touch uses the same CSS overflow/snap surface; it was also checked on the live site.
 await page.mouse.move(startX,y);
 // Native scrolling may begin after compositor hit-testing catches up with scrollIntoView.
 // Send bounded real wheel gestures; never mutate scrollLeft to manufacture a pass.
 for(let attempt=0;attempt<3;attempt++){
 await page.mouse.wheel(box.width*.8,0);
 try{await page.waitForFunction(()=>document.getElementById('premium-story-grid').scrollLeft>50,null,{timeout:4000});break;}catch(error){if(attempt===2)throw error;}
 }
 ok(await track.evaluate(e=>e.scrollLeft)>50,`${width}: horizontal gesture moves athlete stories`);
 }
 for(let i=1;i<=3;i++){
 if(width<=899)await page.locator(`#premium-story-dots button:nth-child(${i})`).click();
 await page.locator('.premium-story-avatar').nth(i-1).scrollIntoViewIfNeeded();
 await page.waitForFunction(n=>document.querySelectorAll('.premium-story-avatar')[n].naturalWidth>0,i-1);
 ok(await page.locator('.premium-story-avatar').nth(i-1).evaluate(e=>e.complete&&e.naturalWidth>0),`${width}: athlete ${i} photo loads`);
 await page.locator(`#premium-story-grid [data-story="story${i}"]`).click();ok(await page.locator(`#story${i}`).isVisible(),`${width}: story ${i} opens`);await page.keyboard.press('Escape');ok(!await page.locator(`#story${i}`).isVisible(),`${width}: story ${i} closes`);
 }
 const finalLink=page.locator('#partnerships a[href^="mailto:"]');
 ok(await finalLink.isVisible(),`${width}: general enquiry visible`);
 const finalMail=new URL(await finalLink.getAttribute('href'));
 ok(finalMail.pathname==='coachdu@duairlineseliteacademy.com'&&finalMail.searchParams.get('subject')==='General Performance Enquiry',`${width}: general enquiry destination`);
 ok(await page.locator('#home-view #partnershipForm').count()===0,`${width}: obsolete enquiry presentation removed`);
 for(const [route,view] of Object.entries({'club-registration':'club-registration-view','registration-complete':'registration-complete-view','track/register':'track-view','track/evaluation':'track-view'})){
 await page.goto(base+'/#/'+route);await page.locator('#'+view).waitFor({state:'visible'});
 ok(await page.locator('#'+view).isVisible(),`${width}: existing ${route} route renders`);
 ok(!await page.locator('#home-view').isVisible(),`${width}: homepage hidden on ${route}`);
 if(route==='track/register')await page.locator('#track-clinic-form').waitFor({state:'visible'});
 if(route==='track/register')ok(await page.locator('#track-clinic-form').isVisible(),`${width}: track registration form available`);
 if(route==='track/evaluation')await page.locator('#track-form').waitFor({state:'visible'});
 if(route==='track/evaluation')ok(await page.locator('#track-form').isVisible(),`${width}: track evaluation form available`);
 }
 for(const route of ['professional-performance','professional-join','professional-hub']){
 await page.goto(base+'/#/'+route);await page.locator('#home-view').waitFor({state:'visible'});
 ok(await page.locator('#professional-view').count()===0,`${width}: retired ${route} page stays removed`);
 ok(await page.locator('#home-view').isVisible(),`${width}: retired ${route} returns home`);
 }
 await page.goto(base);
 ok(errors.length===0,`${width}: no uncaught JavaScript errors: ${errors.join('; ')}`);
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.goto(base);await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,`homepage-${width}.png`),fullPage:true});}
 if(width===390){
  const fallbackContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await fallbackContext.addInitScript(()=>{Object.defineProperty(window,'navigation',{value:undefined,configurable:true});});
  const fallbackPage=await fallbackContext.newPage();
  try{
   await fallbackPage.goto(base+'/school-services/directors/');await fallbackPage.locator('#digital-toolkits > summary').click();
   const sprint=fallbackPage.locator('#toolkit-sprints');await sprint.scrollIntoViewIfNeeded();
   const top=await sprint.evaluate(e=>e.getBoundingClientRect().top);await sprint.click();
   await fallbackPage.waitForURL(url=>url.pathname==='/school-services/toolkits/sprints/');
   await fallbackPage.locator('.toolkit-quick-action a[href="#licence-options"]').click();
   await fallbackPage.waitForURL(url=>url.hash==='#licence-options');
   await fallbackPage.locator('.crumb a').first().click();await fallbackPage.waitForURL(url=>url.pathname==='/school-services/directors/');
   await fallbackPage.waitForFunction(top=>document.querySelector('#digital-toolkits').open&&Math.abs(document.querySelector('#toolkit-sprints').getBoundingClientRect().top-top)<8,top);
   ok(await sprint.isVisible(),'390: return works without Navigation API after an intermediate fragment');
  }finally{await fallbackContext.close();}
 }
 if([390,1440].includes(width)){
  for(const [id,destination] of [['speaking-leadership','/school-services/headmasters/'],['sports-directors','/school-services/directors/'],['school-club-coaches','/school-services/coaches/'],['parents-athletes','/private-athlete-development/'],['rank-collaboration','/corporate-partners/']]){
   await page.goto(base);
   await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning'));
   const card=page.locator('#'+id);await card.scrollIntoViewIfNeeded();
   const top=await card.evaluate(e=>e.getBoundingClientRect().top);
   await card.click();await page.waitForURL(url=>url.pathname===destination);
   await page.locator('.crumb a').first().click();await page.waitForURL(url=>url.pathname==='/');
   await page.waitForFunction(({id,top})=>!document.body.classList.contains('route-transitioning')&&Math.abs(document.getElementById(id).getBoundingClientRect().top-top)<8,{id,top});
   ok(await card.isVisible(),`${width}: exact homepage return position for ${id}`);
   await card.click();await page.waitForURL(url=>url.pathname===destination);await page.goBack();
   await page.waitForFunction(({id,top})=>!document.body.classList.contains('route-transitioning')&&Math.abs(document.getElementById(id).getBoundingClientRect().top-top)<8,{id,top});
   ok(await card.isVisible(),`${width}: native browser Back preserves ${id}`);
  }
 }
 await page.goto(base);
 await page.locator('#audience-pathways a[href="/private-athlete-development/"]').click();
 ok(await page.locator('h1').innerText()==='Build the athlete. Develop the edge.',`${width}: dedicated parent and athlete catalogue`);
 await page.locator('.pa-hero .du-honours').waitFor();
 ok(await page.locator('.pa-hero .du-honour').count()===14&&await page.locator('.pa-hero .du-honour').evaluateAll(items=>items.slice(0,3).map(e=>e.dataset.honour).join('|')==='ncaa|worlds|world'),`${width}: compact founder honours for families`);
 ok(await page.locator('.pa-hero .du-honours-quiet').count()===1&&await page.locator('.pa-hero .du-honours-control').count()===1,`${width}: swipe-first honours without large playback controls`);
 const family=page.locator('#family-experience');
 ok(await family.locator('.pa-hub-glance').isVisible()&&await family.locator('#pa-full-demo').evaluate(e=>!e.open)&&!(await family.locator('.pa-hub').isVisible()),`${width}: compact Hub overview with optional full demo`);
 ok(await page.locator('[data-plan-card][open]').count()===0&&await page.locator('#pa-focus-config').evaluate(e=>!e.open),`${width}: all price rows and optional focus collapsed initially`);
 ok(await page.evaluate(()=>{const ids=['sport-pathways','family-experience','knowledge-behind-system','priced-pathways','customer-catalogue'];return ids.every((id,i)=>i===0||Boolean(document.getElementById(ids[i-1]).compareDocumentPosition(document.getElementById(id))&Node.DOCUMENT_POSITION_FOLLOWING))}),`${width}: value and trust precede pricing`);
 ok(await family.locator('.pa-hub-glance').innerText().then(s=>s.includes('Coach Du’s exercise demos')),`${width}: founder-led video guidance`);
 ok(await page.locator('[data-plan-card="foundations"] summary').innerText().then(s=>s.includes('$69')&&s.includes('One focused goal'))&&await page.locator('[data-plan-card="progress"] summary').innerText().then(s=>s.includes('$119')&&s.includes('Two priorities + feedback'))&&await page.locator('[data-plan-card="guided"] summary').innerText().then(s=>s.includes('$179')&&s.includes('Individual coaching')),`${width}: pricing and value scan without expanding`);
 await family.locator('#pa-full-demo > summary').click();
 ok(await family.locator('[data-pa-sport]').count()===3&&await family.locator('#pa-other-sport option').count()===7&&await family.locator('[data-pa-role]').count()===2,`${width}: nine pathways, compact selectors and two family views`);
 for(const [sport,exercise] of [['soccer','Wall March'],['basketball','A-March'],['football','Wall March'],['track','A-March'],['rugby','Wall March'],['foundations','90/90 Hip Rotation'],['tennis','A-March'],['distance','A-March'],['volleyball','Glute Bridge']]){
  if(['volleyball','soccer','track'].includes(sport))await family.locator('[data-pa-sport="'+sport+'"]').click();else await family.locator('#pa-other-sport').selectOption(sport);
  ok(await family.locator('#pa-track-toolkits').isVisible()===(sport==='track'),`${width}: event toolkit preview only on track pathway`);
  ok(await family.locator('#pa-phase-copy').textContent().then(t=>t.length>20),`${width}: sport-specific progression ${sport}`);
  ok(await family.locator('#pa-move').innerText()===exercise,`${width}: sport-specific example ${sport}`);
 }
 await family.locator('#pa-progression summary').click();
 await family.locator('[data-pa-week="3"]').click();
 ok(await family.locator('#pa-week-label').innerText()==='Week 4'&&await family.locator('#pa-phase-label').innerText()==='Review'&&await family.locator('#pa-phase-copy').innerText().then(t=>t.includes('jump measures')),`${width}: four-week sport progression`);
 await family.locator('[data-pa-role="athlete"]').click();
 ok(await family.locator('#pa-role-label').innerText()==='PRIVATE PERFORMANCE HUB',`${width}: athlete view`);
 await family.locator('[data-pa-day="1"]').click();
 await family.locator('[data-pa-mode="quick"]').click();
 ok(await family.locator('#pa-mode-label').innerText()==='QUICK VIEW PREVIEW'&&await family.locator('#pa-exercise-list button').count()===4,`${width}: four exercises in selected day Quick View`);
 await family.locator('#pa-exercise-list button').nth(1).click();ok(await family.locator('#pa-move').innerText()==='Broad Jump + Stick',`${width}: choose movement from Quick View`);
 await family.locator('[data-pa-next]').click();ok(await family.locator('#pa-move').innerText()==='Repeated Vertical Jumps',`${width}: next movement in same session`);
 await family.locator('[data-pa-prev]').click();ok(await family.locator('#pa-move').innerText()==='Broad Jump + Stick',`${width}: previous movement in same session`);
 await family.locator('#pa-checkin summary').click();
 await family.locator('.pa-check-options button').first().click();
 ok(await family.locator('#pa-check-response').innerText().then(t=>t.includes('Nothing is saved or sent')),`${width}: local-only check-in`);
 await family.locator('#pa-progress summary').click();
 ok(await family.locator('#pa-metrics span').count()===3&&await family.locator('#pa-progress').innerText().then(t=>t.includes('No real athlete results')),`${width}: illustrative progress without actual records`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: family demo fits viewport`);
 const priced=page.locator('#priced-pathways');
 ok(await priced.locator('[data-plan-card]').count()===7&&await priced.locator('#pa-local-plans').evaluate(e=>!e.open),`${width}: digital-first plans and collapsed local coaching`);
 await priced.locator('#pa-focus-config > summary').click();
 await priced.locator('#pa-plan-sport').selectOption('tennis');
 await priced.locator('#pa-plan-goal').selectOption('core');
 ok(await priced.locator('#pa-focus-name').innerText()==='Core stability'&&await priced.locator('#pa-focus-examples').innerText().then(s=>s.includes('Dead Bug')),`${width}: targeted routine examples update`);
 ok(await priced.evaluate(e=>Boolean(document.querySelector('#knowledge-behind-system').compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)),`${width}: trust before pricing`);
 await priced.locator('[data-plan-card="progress"] > summary').click();
 await priced.locator('[data-plan-link="progress"]').click();
 ok(await page.locator('#selected-athlete-plan-name').innerText()==='Hub Progress — $119 USD / 4 weeks'&&await page.locator('#sport').inputValue()==='Tennis'&&await page.locator('#goal').inputValue().then(t=>t.includes('Core stability')),`${width}: exact plan, sport and goal retained in enrolment enquiry`);
 ok(await page.locator('#services input:checked').count()===1&&await page.locator('#services input:checked').inputValue()==='Digital coaching & Performance Hub access',`${width}: selected plan uses existing enquiry service`);
 ok(await page.locator('#athlete-intake').isVisible()&&await page.locator('#athlete-age').getAttribute('required')!==null&&await page.locator('#athlete-consent').getAttribute('required')!==null,`${width}: age and adult/guardian intake required only for selected plans`);
 await page.goto(base+'/private-athlete-development/');
 const athleteCatalogue=page.locator('#customer-catalogue');
 ok(await athleteCatalogue.locator('details').count()===2&&await athleteCatalogue.locator('details > summary strong').allTextContents().then(a=>a.join('|')==='Guided Athletic Development|Personalised Performance Development'),`${width}: two approved athlete development options`);
 ok(await athleteCatalogue.locator('details[open]').count()===0,`${width}: athlete catalogue initially compact`);
 await page.locator('#athlete-option-1 > summary').click();
 ok(await page.locator('#athlete-option-1 .athlete-feature-grid').evaluateAll(grids=>grids.length===2&&grids.every(g=>g.querySelectorAll('li').length===4&&getComputedStyle(g).gridTemplateColumns.split(' ').length===2)),`${width}: eight compact specialist areas, no repeated learning or focus list`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: expanded athlete toolkit fits viewport`);
 await page.locator('#athlete-option-2 > summary').click();
 ok(await page.locator('#athlete-option-1').evaluate(e=>!e.open)&&await page.locator('#athlete-option-2 .pa-resource-actions a').count()===2,`${width}: exclusive development expands independently`);
 for(const [id,service] of [['athlete-option-2','Personalised training programmes & progression'],['athlete-option-2','Video analysis & personalised technical feedback'],['athlete-option-1','Digital coaching & Performance Hub access']]){
  await page.goto(base+'/private-athlete-development/');
  await page.locator('#'+id+' > summary').click();
  await page.locator('#'+id+' a[href*="service='+encodeURIComponent(service)+'"]').click();
  ok(await page.locator('#services input:checked').count()===1&&await page.locator('#services input:checked').inputValue()===service,`${width}: athlete enquiry retains exact service ${service}`);
 }
 ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.querySelector('form')).backgroundColor==='rgb(40, 81, 62)'&&getComputedStyle(document.body).fontFamily.includes('Inter')),`${width}: legacy enquiry matches original public design tokens`);
 await page.goto(base+'/school-services/');
 ok(await page.locator('#pathways .product-card').count()===3,`${width}: three dedicated school buyer destinations`);
 ok(await page.locator('details').count()===0,`${width}: no accordion on school landing page`);
 await page.locator('#pathways a[href="/school-services/headmasters/"]').click();
 ok(await page.locator('h1').innerText()==='Your starting point is not your ceiling.',`${width}: dedicated speaking and leadership page`);
 ok(await page.locator('#customer-catalogue .catalogue-group[open]').count()===0,`${width}: compact headmaster catalogue`);
 const speaking=page.locator('#organisation-speaking');
 const audiences=page.locator('#speaker-audience-details');
 ok(await speaking.isVisible()&&await audiences.getAttribute('open')===null&&!(await speaking.locator('ul').isVisible()),`${width}: audience evidence collapsed by default`);
 await audiences.locator(':scope > summary').click();
 ok(await speaking.locator('ul').isVisible()&&await speaking.locator('ul li svg[aria-hidden=true]').count()===4,`${width}: four illustrated speaking audiences available on demand`);
 ok((await speaking.locator('ul li h3').allTextContents()).join('|')==='Schools|Universities|Sports teams|Corporate organisations',`${width}: audience names`);
 ok((await speaking.locator('ul li .speaker-outcome').allTextContents()).join('|')==='Raise ambition. Build character.|Prepare for the next arena.|Compete with conviction. Build a team standard.|Turn ambition into consistent performance.',`${width}: buyer-specific outcomes`);
 ok(await speaking.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&Array.from(e.querySelectorAll('li')).every(li=>li.scrollWidth<=li.clientWidth+1)),`${width}: audience cards without overflow`);
 ok(await speaking.locator('ul li').evaluateAll(nodes=>nodes.every(li=>{const p=li.querySelector('p:not(.speaker-outcome):not(.speaker-use)');return p&&p.textContent.trim().split(/\s+/).length<=22&&getComputedStyle(li).display==='grid'})),`${width}: concise audience value statements in compact rows`);
 await audiences.locator(':scope > summary').click();
 const speakerHero=page.locator('#speaker-intro');
 ok(await speakerHero.locator('h1').innerText()==='Your starting point is not your ceiling.'&&await speakerHero.locator('.speaker-subtitle').innerText()==='From Zimbabwean classrooms to the world stage.',`${width}: speaker-first hero`);
 await speakerHero.locator('.du-honours').waitFor();
 ok(await speakerHero.locator('.du-honour').count()===14&&await speakerHero.locator('.du-honour').evaluateAll(items=>items.slice(0,3).map(e=>e.dataset.honour).join('|')==='worlds|silver|africau20'),`${width}: Zimbabwe-first dated honours`);
 ok(await speakerHero.locator('.speaker-identity').innerText().then(t=>t.includes('US business development')&&t.includes('strategic technology recruitment')&&t.includes('Founder, Du Airlines Elite Academy')),`${width}: professional identity`);
 ok(await speakerHero.locator('.speaker-portrait img').count()===1&&await speakerHero.locator('.speaker-portrait img').evaluate(async e=>{await e.decode();return e.naturalWidth>0&&e.alt.includes('St George')&&e.currentSrc.includes('technical-clinics-education')}),`${width}: genuine founder-selected classroom photograph`);
 ok(await speakerHero.locator('.speaker-hero-body').evaluate(e=>getComputedStyle(e).display==='grid'&&e.scrollWidth<=e.clientWidth+1),`${width}: responsive editorial introduction`);
 ok(await speakerHero.locator('a[href="#customer-catalogue"]').isVisible()&&await speakerHero.locator('a[href="#tailored-engagements"]').isVisible(),`${width}: school and corporate buying pathways`);
 ok(await speakerHero.locator('a[href="#customer-catalogue"]').innerText()==='School engagements'&&await speakerHero.locator('a[href="#tailored-engagements"]').innerText()==='Corporate & teams',`${width}: equal audience route clarity`);
 ok(await page.locator('#signature-keynotes .leadership-theme').count()===5&&await page.locator('#signature-keynotes .leadership-theme[open]').count()===0,`${width}: five compact signature talks after catalogue`);
 ok(await page.locator('.speaker-principles h3').allTextContents().then(a=>a.join('|')==='Trust.|Composure.|Gratitude.|Execute.')&&await page.locator('.speaker-principles svg[aria-hidden=true]').count()===4,`${width}: four illustrated performance principles`);
 ok(await page.locator('#tailored-engagements a[href="/enquire/?service=Corporate%20speaking%20%26%20employee%20engagement#corporate"]').count()===1,`${width}: corporate enquiries use existing preselected route`);
 ok(await page.evaluate(()=>{const ids=[...document.querySelectorAll('main > section')].map(e=>e.id||e.getAttribute('aria-labelledby'));return ids.slice(0,6).join('|')==='speaker-intro|customer-catalogue|speaker-experience|tailored-engagements|signature-keynotes|speaker-dream'&&document.documentElement.scrollWidth<=innerWidth+1}),`${width}: evidence-led hierarchy and viewport fit`);
 ok(await page.locator('#knowledge-behind-system').count()===0,`${width}: irrelevant coaching knowledge block omitted from speaking page only`);
 ok((await page.locator('#customer-catalogue .catalogue-price').allTextContents()).join('|')==='$250|$750|Custom',`${width}: all school prices visible immediately`);
 ok(await page.locator('#tailored-engagements h2').innerText()==='Different arenas. Same standards.'&&await page.locator('#tailored-engagements a[href="/enquire/#speaking"]').isVisible(),`${width}: clear tailored engagement choices`);
 await page.evaluate(()=>window.scrollTo(0,0));
 if(width<=430)ok(await speakerHero.locator('a[href="#customer-catalogue"]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),`${width}: school route visible in initial mobile viewport`);
 const principles=page.locator('#principle-details');
 ok(await principles.getAttribute('open')===null,`${width}: principle explanations collapsed by default`);
 await principles.locator('summary').click();ok(await principles.locator('dd').count()===4&&await principles.locator('dd').first().isVisible(),`${width}: all four principle explanations accessible`);await principles.locator('summary').click();
 const evidence=page.locator('#speaker-experience-details');
 ok(await evidence.getAttribute('open')===null&&await page.locator('#speaker-experience .sp-audience-names').innerText().then(s=>['St George’s College','St John’s College','TCU Track & Field','TCU Women’s Golf','Energize Group'].every(x=>s.includes(x))),`${width}: named previous audiences are immediately visible`);
 await evidence.locator(':scope > summary').click();
 ok(await evidence.innerText().then(s=>s.includes('runner-up')&&s.includes('2019')&&s.includes('World Indoor finalist')),`${width}: accurate supporting sporting credentials`);
 await evidence.locator(':scope > summary').click();
 for(const img of await page.locator('#speaker-experience .sp-gallery img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());ok(await img.evaluate(e=>e.naturalWidth>0),`${width}: genuine engagement photo loaded`);}
 const dream=page.locator('#dream-chaser-preview');
 ok(await page.locator('#dream-chaser-title').innerText()==='From the book to the classroom.'&&await page.locator('#speaker-dream a[href="/corporate-partners/"]').isVisible()&&await dream.locator('img').count()===2,`${width}: MERIT mission and original covers immediately accessible`);
 for(const img of await dream.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());ok(await img.evaluate(e=>e.naturalWidth>0),`${width}: original exercise book cover loaded`);}
 const campaign=page.locator('#dream-chaser-campaign');
 ok(await campaign.count()===1&&await campaign.getAttribute('open')===null,`${width}: campaign artwork collapsed by default`);
 await campaign.locator('summary').click();const artwork=campaign.locator('img');await artwork.scrollIntoViewIfNeeded();await artwork.evaluate(e=>e.decode());
 ok(await artwork.isVisible()&&await campaign.locator('a').getAttribute('href')==='/assets/rank/campaign.webp'&&await artwork.evaluate(e=>e.naturalWidth>0),`${width}: original campaign artwork loads and full-size link works`);
 await campaign.locator('summary').click();
 ok(await page.locator('#customer-catalogue .sp-quick-book a').count()===2&&await page.locator('#customer-catalogue .sp-outcomes>div').count()===4,`${width}: direct booking and four illustrated outcomes`);
 ok(await page.locator('#signature-keynotes .sp-talk-takeaway').count()===5,`${width}: five signature takeaways visible without expansion`);
 await page.locator('#masterclass-engagement > summary').click();
 ok(await page.locator('#masterclass-engagement .catalogue-option').count()===5,`${width}: five masterclass focus choices`);
 ok(await page.locator('#customer-catalogue .price-card').count()===2&&await page.locator('a[href*="technical-clinic"]').count()===0,`${width}: headmasters see two speaking engagements only`);
 ok(await page.locator('#customer-catalogue').innerText().then(s=>s.includes('$250')&&s.includes('$750')&&s.includes('five working days')&&s.includes('staff follow-up')),`${width}: masterclass deliverables and pricing differentiated`);
 const masterclassLink=page.locator('#masterclass-engagement .catalogue-option').first();await masterclassLink.scrollIntoViewIfNeeded();
 const masterclassTop=await masterclassLink.evaluate(e=>e.getBoundingClientRect().top);
 await masterclassLink.click();
 ok(await page.locator('#theme').inputValue()==='Leadership and accountability'&&!await page.locator('.offers').isVisible(),`${width}: masterclass focus retained and duplicate offers collapsed`);
 ok(await page.locator('#booking-back').getAttribute('href')==='/school-services/headmasters/#customer-catalogue',`${width}: explicit headmaster catalogue return`);
 ok(await page.locator('#format').inputValue()==='Performance masterclass'&&await page.locator('.offers .offer').count()===2&&await page.locator('#format option').count()===3&&await page.locator('#technical-clinic').count()===0,`${width}: headmaster booking preselects masterclass and excludes clinic`);
 ok(await page.locator('#scope').innerText().then(s=>s.includes('five working days')&&s.includes('staff follow-up')),`${width}: masterclass booking confirms actionable deliverables`);
 await page.locator('#format').selectOption('Leadership address');
 ok(await page.locator('#scope').innerText().then(s=>s.includes('USD 250')&&s.includes('live Q&A')),`${width}: leadership booking shows distinct scope`);
 if(width<=430)ok(await page.locator('#f input:not([type=checkbox]):not([type=radio]):not([type=hidden]), #f select, #f textarea').evaluateAll(nodes=>nodes.filter(e=>e.getClientRects().length).every(e=>parseFloat(getComputedStyle(e).fontSize)>=16)),`${width}: booking form inputs avoid automatic mobile focus zoom`);
 await page.locator('#booking-back').click();await page.waitForURL(url=>url.pathname==='/school-services/headmasters/');
 await page.waitForFunction(top=>document.querySelector('#masterclass-engagement').open&&Math.abs(document.querySelector('#masterclass-engagement .catalogue-option').getBoundingClientRect().top-top)<8,masterclassTop);
 ok(await masterclassLink.isVisible(),`${width}: booking Back restores exact workshop choice`);
 await page.goto(base+'/school-services/headmasters/');
 await page.locator('#leadership-engagement > summary').click();
 ok(await page.locator('#leadership-engagement a[href="#signature-keynotes"]').isVisible()&&await page.locator('#signature-keynotes .leadership-theme').count()===5,`${width}: leadership address links to five expandable signature talks`);
 for(const topic of await page.locator('#signature-keynotes .leadership-theme').all()){await topic.locator('summary').click();ok(await topic.locator('p').first().isVisible()&&await topic.innerText().then(t=>t.includes('Practical takeaway:')),`${width}: theme details and practical takeaway expand`);await topic.locator('summary').click();}
 await page.locator('.leadership-theme summary').first().click();
 await page.locator('.leadership-theme a').first().click();
 ok(await page.locator('#theme').inputValue()==='Same Classrooms. Bigger Runway.',`${width}: selected leadership theme is retained`);
 await page.goto(base+'/school-booking/#leadership-address');
 ok(await page.locator('#format').inputValue()==='Leadership address'&&await page.locator('#format option').count()===4,`${width}: legacy engagement preselected and all generic options remain`);
 await page.goto(base+'/school-services/#role-sports-director');
 await page.waitForURL('**/school-services/directors/');
 ok(await page.locator('h1').innerText()==='Empower your coaches. Develop your athletes.',`${width}: legacy role link works`);
 ok(await page.locator('#development-catalogue .catalogue-group').count()===5&&await page.locator('#development-catalogue .catalogue-group[open]').count()===0,`${width}: five compact director categories`);
 ok(await page.locator('#development-catalogue').innerText().then(s=>!s.includes('START WITH YOUR PRIORITY')&&s.includes('Choose your development support.')),`${width}: director catalogue has no duplicate illustrative package selector`);
 await page.locator('#digital-toolkits > summary').click();
 ok(await page.locator('a[href^="/school-services/toolkits/mobility/"]').isVisible(),`${width}: standalone athlete preparation discoverable`);
 ok(await page.locator('#development-catalogue .product-card').count()===8,`${width}: director sees full catalogue`);
 await page.locator('#specialist-clinic > summary').click();
 ok(!await page.locator('#digital-toolkits .product-card').first().isVisible(),`${width}: only one catalogue category expanded`);
 ok(await page.locator('#specialist-clinic').innerText().then(s=>s.includes('$450')&&s.toLowerCase().includes('coach debrief')),`${width}: sports directors see technical clinic scope and price`);
 await page.locator('#specialist-clinic .catalogue-option').nth(1).click();
 ok(await page.locator('#theme').inputValue()==='Horizontal jumps'&&!await page.locator('.offers').isVisible(),`${width}: clinic focus retained and booking compact`);
 ok(await page.locator('#format').inputValue()==='Specialist technical clinic'&&await page.locator('.offers .offer').count()===1&&await page.locator('#format option').count()===2,`${width}: director booking preselects clinic only`);
 ok(await page.locator('#theme option').allTextContents().then(s=>s.includes('Horizontal jumps')),`${width}: clinic booking retains specialist focus choices`);
 await page.goto(base+'/school-services/directors/');
 ok(await page.locator('main .hero img').count()===0,`${width}: no unnecessary catalogue hero photographs`);
 await page.locator('#digital-toolkits > summary').click();
 const jumpCard = page.locator('#development-catalogue a[href^="/school-services/toolkits/jumps/"]');
 await jumpCard.scrollIntoViewIfNeeded();
 const catalogueY = await page.evaluate(() => scrollY);
 await page.locator('#development-catalogue a[href^="/school-services/toolkits/jumps/"]').click();
 ok(await page.locator('h1').innerText()==='Horizontal Jumps',`${width}: director opens specific product`);
 await page.locator('a[href*="plan=school-a"]').first().click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()==='Sports director'&&await page.locator('[name=programme][value=jumps]').isChecked(),`${width}: director product enquiry retains exact role, toolkit and plan`);
 await page.locator('.crumb a').first().click();
 await page.waitForURL('**/school-services/toolkits/jumps/**');
 ok(await page.locator('h1').innerText()==='Horizontal Jumps',`${width}: back returns to actual toolkit`);
 ok(await page.locator('.catalogue-return').getAttribute('href')==='/school-services/directors/#development-catalogue'&&await page.locator('.toolkit-quick-action .button').first().isVisible(),`${width}: deterministic director return and early toolkit action`);
 await page.locator('.crumb a').first().click();
 await page.waitForURL('**/school-services/directors/');
 await page.waitForFunction(y => document.querySelector('#digital-toolkits').open && Math.abs(scrollY - y) < 4, catalogueY);
 ok(await jumpCard.isVisible(), `${width}: Back restores the open catalogue and scroll position`);
 if([390,1440].includes(width)){
  const sprint=page.locator('#toolkit-sprints');await sprint.scrollIntoViewIfNeeded();
  const sprintTop=await sprint.evaluate(e=>e.getBoundingClientRect().top);await sprint.click();
  await page.waitForURL(url=>url.pathname==='/school-services/toolkits/sprints/');
  await page.locator('.toolkit-quick-action a[href="#licence-options"]').click();
  await page.waitForURL(url=>url.hash==='#licence-options');
  await page.locator('.crumb a').first().click();await page.waitForURL(url=>url.pathname==='/school-services/directors/');
  await page.waitForFunction(top=>document.querySelector('#digital-toolkits').open&&Math.abs(document.querySelector('#toolkit-sprints').getBoundingClientRect().top-top)<8,sprintTop);
  ok(await sprint.isVisible(),`${width}: Sprint Development return bypasses intermediate fragment and restores exact tile`);
  await page.goto(base+'/school-services/toolkits/sprints/?role=Sports%20director');
  await page.locator('.crumb a').first().click();await page.waitForURL(url=>url.pathname==='/school-services/directors/'&&url.hash==='#toolkit-sprints');
  await page.waitForFunction(()=>document.querySelector('#digital-toolkits').open&&document.querySelector('#toolkit-sprints').getBoundingClientRect().top>=0&&document.querySelector('#toolkit-sprints').getBoundingClientRect().top<innerHeight);
  ok(await sprint.isVisible(),`${width}: direct toolkit visit has deterministic exact return anchor`);
 }
 await page.goto(base+'/school-services/directors/');
 await page.locator('#school-licences > summary').click();
 await page.locator('a[href*="plan=school-b"]').first().click();
 ok(await page.locator('#plan').inputValue()==='school-b'&&await page.locator('[name=role]').inputValue()==='Sports director',`${width}: director package and role retained`);
 await page.goto(base+'/school-services/licences/?programme=mobility&role=Sports%20director');
 await page.locator('main .cards > article a[href*="plan=school-a"]').click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()==='Sports director'&&await page.locator('[name=programme][value=mobility]').isChecked(),`${width}: comparison preserves role, price and toolkit`);
 ok(await page.locator('#selected-package').isVisible()&&(await page.locator('#selected-package-name').innerText()).includes('$100'),`${width}: selected package summary visible`);
 await page.goto(base+'/school-services/demo/');
 ok(await page.locator('#athlete-preview .hub-library a').count()===3,`${width}: neutral athlete demonstration retained`);
 ok(await page.locator('#coach-preview').isVisible()&&!await page.locator('#athlete-preview').isVisible(),`${width}: coach preview is default`);
 await page.locator('[data-demo-view="athlete"]').click();
 ok(await page.locator('#athlete-preview').isVisible()&&!await page.locator('#coach-preview').isVisible(),`${width}: athlete preview switch`);
 await page.locator('[data-demo-view="coach"]').click();
 ok(await page.locator('#coach-preview').isVisible(),`${width}: coach preview switch`);
 await page.goto(base+'/school-services/coaches/');
 ok(await page.locator('#development-catalogue .catalogue-group[open]').count()===0,`${width}: compact school coach catalogue`);
 await page.locator('#digital-toolkits > summary').click();
 ok(await page.locator('.product-card').count()===8,`${width}: school coach sees eight products`);
 await page.goto(base+'/school-services/independent/');
 await page.waitForURL('**/school-services/coaches/?role=Independent+coach');
 ok(await page.locator('#development-catalogue .catalogue-group[open]').count()===0,`${width}: compact independent coach catalogue`);
 ok(await page.locator('.product-card').count()===8,`${width}: independent coach sees eight products`);
 ok((await page.locator('.catalogue-price').first().innerText()).includes('$100'),`${width}: correct coach price on cards`);
 await page.locator('#digital-toolkits > summary').click();
 await page.locator('#development-catalogue a[href^="/school-services/toolkits/jumps/"]').click();
 ok((await page.locator('#licence-options .actions a').first().innerText()).includes('$100'),`${width}: coach-first package on toolkit`);
 ok((await page.locator('#licence-options .price').innerText()).includes('$100'),`${width}: coach price card matches selected role`);
 await page.locator('#licence-options .actions a').first().click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()==='Independent coach'&&await page.locator('[name=programme][value=jumps]').isChecked(),`${width}: independent buyer journey preserved`);
 await page.goto(base+'/school-services/toolkits/');
 ok(await page.locator('.product-card').count()===8,`${width}: complete product index`);
 const toolkitPaths=await page.locator('.product-card').evaluateAll(a=>a.map(e=>e.getAttribute('href')));
 for(const route of toolkitPaths){
  await page.goto(base+route);
  ok(await page.locator('h1').count()===1,`${width}: one product title ${route}`);
  const experience=page.locator('.catalogue-preview');
  ok(await experience.locator('.preview-tile strong').allTextContents().then(a=>a.join('|')==='Understand|Visualise|Apply|Competition|Develop|Reflect'),width+': six learning sections '+route);
  ok(await experience.locator('.preview-tile svg').count()===6&&await page.locator('.compact-roles .panel strong').allTextContents().then(a=>a.join('|')==='For coaches|For athletes'),width+': illustrated learning and role-specific benefits '+route);
  ok(await experience.locator('.preview-plan .preview-weeks span').count()===4&&await page.locator('#licence-options .price').innerText().then(s=>s.includes('$100')&&s.includes('4 weeks')),width+': four-part progression and clear price '+route);
  ok(await experience.evaluate(e=>getComputedStyle(e.querySelector('.preview-grid')).gridTemplateColumns.split(' ').length===2&&[...e.querySelectorAll('.preview-tile svg')].every(s=>s.getBoundingClientRect().width>=24)&&[...e.querySelectorAll('.preview-tile')].every(x=>x.scrollWidth<=x.clientWidth+1)),width+': visual cards fit '+route);
  ok(!await experience.locator('.lesson-summary + h3').isVisible(),width+': sample initially compact '+route);
  await experience.locator('.lesson-summary').click();
  ok(await experience.locator('details[open] > h3').first().isVisible(),width+': sample expands '+route);
  const delivery=page.locator('.compact-disclosure');
  await delivery.locator(':scope > summary').click();
  ok(await delivery.locator('.scope-feature-grid .catalogue-feature').count()===7&&await delivery.innerText().then(s=>s.includes('Responsible development')&&s.includes('expressly agreed')),width+': illustrated delivery and permission boundaries '+route);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: product fits viewport ${route}`);
  ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.body).color==='rgb(243, 239, 228)'&&getComputedStyle(document.body).fontFamily.includes('Inter')&&getComputedStyle(document.querySelector('h1')).fontFamily.includes('Playfair Display')),`${width}: original homepage palette and font families ${route}`);
  if(process.env.HOMEPAGE_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'toolkit-'+route.split('/').filter(Boolean).at(-1)+'-'+width+'.png'),fullPage:true});
 }
 if(width===390){const stale=await context.newPage();await stale.route('**/school-services/commercial.css*',r=>r.abort());await stale.goto(base+'/school-services/toolkits/jumps/');ok(await stale.locator('.catalogue-preview .preview-grid').evaluate(e=>getComputedStyle(e).display==='grid'&&getComputedStyle(e).gridTemplateColumns.split(' ').length===2),'learning tiles retain compact grid without commercial stylesheet');await stale.close();}
 await page.goto(base+'/school-services/toolkits/mobility/');
 await page.locator('a[href*="plan=school-a"][href*="programme=mobility"]').first().click();
 await page.waitForURL(u=>u.pathname==='/school-services/request/'&&u.searchParams.get('plan')==='school-a'&&u.searchParams.getAll('programme').includes('mobility'));
 await page.waitForFunction(()=>document.querySelector('#plan')?.value==='school-a'&&document.querySelector('input[name="programme"][value="mobility"]')?.checked===true);
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('input[name="programme"][value="mobility"]').isChecked(),`${width}: standalone mobility preselection`);
 await page.goto(base+'/school-services/toolkits/jumps/');
 await page.locator('.compact-disclosure > summary').click();
 ok(await page.locator('.proof-strip').isVisible(),`${width}: relevant jumps success story`);
 await page.goto(base+'/school-services/request/?plan=independent&programme=jumps&role=Independent%20coach');
 ok(await page.locator('main').innerText().then(s=>s.includes('Existing agreed commitments remain unchanged')),`${width}: legacy licence link explains prior commitments`);
 ok(await page.locator('#plan option[value="independent"]').count()===0,`${width}: retired licence cannot be purchased`);
 ok(await page.locator('#plan').inputValue()==='school-a',`${width}: coach package selected`);
 ok(await page.locator('input[name="programme"][value="jumps"]').isChecked(),`${width}: programme selection retained`);
 ok(await page.locator('select[name="role"]').inputValue()==='Independent coach',`${width}: role selected`);
 await page.locator('input[name="name"]').fill('Demo Coach');
 await page.locator('input[name="email"]').fill('demo@example.com');
 await page.locator('#enquiry button[type="submit"]').click();
 ok(await page.locator('#email-preview').isVisible(),`${width}: enquiry draft prepared`);
 const draft=await page.locator('#draft').inputValue();
 ok(draft.includes('Horizontal Jumps')&&draft.includes('$100'),`${width}: draft preserves programme and price`);
 ok((await page.locator('#send').getAttribute('href')).startsWith('mailto:coachdu@duairlineseliteacademy.com?'),`${width}: correct email destination`);
 await page.goto(base+'/school-services/licences/?role=Sports%20director&programme=jumps#package-builder');
 ok(await page.locator('#builder-name').innerText()==='Coaching Toolkit Licence',`${width}: one toolkit recommends entry package`);
 await page.locator('#performance-builder [name=coaches]').selectOption('2');
 ok(await page.locator('#builder-price').innerText()==='$200 / 4 weeks',`${width}: two coaches recommend wider access even with one toolkit`);
 await page.locator('#performance-builder [name=programme][value=power]').check();
 await page.locator('#performance-builder [name=athletes]').selectOption('10');
 ok(await page.locator('#builder-price').innerText()==='$400 / 4 weeks',`${width}: athlete access drives recommendation`);
 await page.locator('#performance-builder [name=athletes]').selectOption('6');
 await page.locator('#builder-request').click();
 ok(await page.locator('#plan').inputValue()==='school-b'&&await page.locator('[name=role]').inputValue()==='Sports director'&&await page.locator('[name=programme][value=jumps]').isChecked()&&await page.locator('[name=programme][value=power]').isChecked()&&await page.locator('[name=coaches]').inputValue()==='2'&&await page.locator('[name=athletes]').inputValue()==='6',`${width}: package builder retains both areas, role and requested accounts`);
 await page.locator('[name=programme][value=power]').uncheck();
 await page.locator('[name=name]').fill('Demo Coach');await page.locator('[name=email]').fill('demo@example.com');
 await page.locator('#enquiry button[type=submit]').click();
 ok(await page.locator('#email-preview').isVisible()&&(await page.locator('#draft').inputValue()).includes('Named coaches requested: 2'),`${width}: one toolkit and two coaches accepted on performance licence`);
 ok(await page.locator('[name=athletes] option[value="10"]').evaluate(e=>e.disabled),width+': excess account option disabled');
 await page.locator('[name=athletes]').evaluate(e=>{e.querySelector('option[value="10"]').disabled=false;e.value='10';});
 await page.locator('#enquiry button[type=submit]').click();
 ok(!await page.locator('#email-preview').isVisible()&&(await page.locator('#status').innerText()).includes('exceed'),`${width}: reject requested access beyond selected tier`);
 await page.goto(base+'/school-services/licences/?programme=jumps');
 ok(await page.locator('tbody tr').count()===7&&await page.locator('thead th').count()===4,`${width}: three-tier licence comparison retained`);
 ok(await page.locator('main .cards > article .price').allTextContents().then(p=>p.join(',')==='$100,$200,$400'),`${width}: exact universal pricing`);
 for(const role of ['School coach','Independent coach','Club coach','Sports director']){
  await page.goto(base+'/school-services/coaches/?role='+encodeURIComponent(role));
  await page.locator('#digital-toolkits > summary').click();
  await page.locator('#digital-toolkits a[href^="/school-services/toolkits/jumps/"]').click();
  ok(await page.locator('#licence-options .price').innerText().then(s=>s.includes('$100'))&&await page.locator('a[href*="plan=independent"]').count()===0,`${width}: same toolkit pricing for ${role}`);
  await page.locator('#licence-options a[href*="plan=school-a"]').click();
  ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()===role&&await page.locator('[name=programme][value=jumps]').isChecked(),`${width}: package and actual role retained for ${role}`);
 }
 await page.goto(base+'/school-services/#role-club-coach');
 await page.waitForURL('**/school-services/coaches/?role=Club%20coach');
 ok(await page.locator('#development-catalogue').count()===1,`${width}: legacy club hash opens unified catalogue`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: pricing fits viewport`);
 await page.goto(base+'/corporate-partners/');
 ok(await page.locator('h1').innerText().then(s=>s.includes('Back a Zimbabwean journey.')&&s.includes('Build a bigger future.')), `${width}: founder-approved corporate hero`);
 ok(await page.locator('#knowledge-behind-system').count()===0,`${width}: corporate buyer sees relevant story first`);
 ok(await page.locator('.cp-hero .actions a').count()===1&&await page.locator('.cp-hero .actions a').getAttribute('href')==='#corporate-catalogue',`${width}: corporate hero explores all partnership choices`);
 ok(await page.locator('#corporate-enquiry-2').innerText().then(t=>t.includes('Back the athlete')),`${width}: athlete sponsorship CTA within offer`);
 await page.locator('.du-honours').waitFor();
 ok(await page.locator('.du-honour').count()===14&&await page.locator('.du-honour').evaluateAll(items=>items.slice(0,3).map(e=>e.dataset.honour).join('|')==='world|worlds|silver'),`${width}: dated sponsor-facing honours`);
 for(const img of await page.locator('.cp-hero-photos img,.cp-schoolphotos img,.rank-covers img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());ok(await img.evaluate(e=>e.naturalWidth>0),`${width}: genuine corporate evidence photo loaded`);}
 ok(await page.locator('.cp-hero-photos img').first().evaluate(e=>e.currentSrc.includes('tokyo-landing')),`${width}: founder-selected Zimbabwe competition photo`);
 ok(await page.locator('.cp-hero-photos img').nth(1).evaluate(e=>e.currentSrc.includes('zimbabwe-youth-engagement-800.webp')&&e.naturalWidth===800&&e.naturalHeight===600&&Math.abs(e.clientWidth/e.clientHeight-4/3)<.03),`${width}: approved youth engagement photograph, full 4:3 framing`);
 ok(await page.locator('.rank-covers img').count()===2&&await page.locator('.cp-metrics strong').allTextContents().then(a=>a.join('|')==='95K+|53.1K|1,635'),`${width}: original MERIT evidence and historical metrics`);
 ok(await page.locator('#case').innerText().then(s=>s.includes('Historical MERIT reel results')&&s.includes('Future reach varies'))&&await page.locator('main').innerText().then(s=>s.includes('subject to separate agreement and funding approval')&&s.includes('subject to qualification and invitations')),`${width}: future sponsorship and competition guardrails`);
 await page.locator('#cp-campaign summary').click();await page.locator('#cp-campaign img').evaluate(e=>e.decode());ok(await page.locator('#cp-campaign img').evaluate(e=>e.naturalWidth>0),`${width}: campaign artwork expands and decodes`);await page.locator('#cp-campaign summary').click();
 ok(await page.locator('.corporate-offer').count()===4&&await page.locator('.cp-return').count()===4,`${width}: four business objectives with visible partner value`);
 if(width>=900)ok(await page.locator('#impact .cp-split').evaluate(e=>getComputedStyle(e).alignItems==='start'),`${width}: corporate impact columns top-aligned`);
 ok(await page.locator('#impact .cp-toolkit h3').first().innerText()==='Master the Foundations of Athletic Performance',`${width}: broad corporate learning preview title`);
 ok(await page.locator('#impact .cp-toolkit .preview-tile').count()===6&&await page.locator('#impact .cp-toolkit .preview-weeks span').count()===4,`${width}: genuine public learning architecture and four-week plan`);
 ok(await page.locator('#impact .cp-toolkit').evaluate(e=>{const tile=e.querySelector('.preview-tile'),grid=e.querySelector('.preview-grid'),weeks=e.querySelector('.preview-weeks'),icon=tile.querySelector('svg'),label=tile.querySelector('strong'),desc=tile.querySelector('span');return getComputedStyle(grid).display==='grid'&&getComputedStyle(tile).display==='flex'&&getComputedStyle(tile).flexDirection==='column'&&getComputedStyle(weeks).display==='grid'&&getComputedStyle(weeks).gridTemplateColumns.split(' ').length===4&&getComputedStyle(tile).backgroundColor==='rgb(231, 238, 233)'&&icon.getBoundingClientRect().bottom<=label.getBoundingClientRect().top&&label.getBoundingClientRect().bottom<=desc.getBoundingClientRect().top&&e.scrollWidth<=e.clientWidth+1}),`${width}: shared catalogue styling, vertical icon/text hierarchy and four aligned week cards`);
 await page.locator('#impact .cp-toolkit > details > summary').click();ok(await page.locator('#impact .cp-toolkit > details').evaluate(e=>e.open)&&await page.locator('#impact .cp-toolkit > details').innerText().then(s=>s.includes('Build controllable speed')),`${width}: actual catalogue lesson preview expands`);await page.locator('#impact .cp-toolkit > details > summary').click();
 ok(await page.locator('#impact').innerText().then(t=>t.includes('Technology-enabled athletic development, delivered with people')&&t.includes('coach-led')),`${width}: human and digital delivery model`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&Array.from(document.querySelectorAll('.cp-offer,.cp-toolkit,.cp-return')).every(e=>e.scrollWidth<=e.clientWidth+1)),`${width}: corporate page and cards fit`);
 const corporateServices=["Corporate social responsibility partnerships","International athlete sponsorship","Corporate-funded school development programmes","Brand ambassadorship & campaign collaboration","Corporate speaking & employee engagement","Youth education & sporting opportunity initiatives"];
 for(const [i,service] of corporateServices.entries()){
  if(i===0||i===5)await page.locator('#corporate-option-1').evaluate(e=>e.open=true);
  const offerButton=page.locator('#corporate-enquiry-'+(i+1));
  ok(await offerButton.count()===1&&await offerButton.isVisible(),`${width}: accessible exact corporate enquiry ${service}`);
  const offerURL=page.url();await offerButton.scrollIntoViewIfNeeded();const offerTop=await offerButton.evaluate(e=>e.getBoundingClientRect().top);
  await offerButton.click();await page.waitForURL(u=>u.pathname==='/enquire/'&&u.searchParams.get('service')===service&&u.hash==='#corporate');
  await page.waitForFunction(s=>document.querySelector('#area')?.value==='corporate'&&Array.from(document.querySelectorAll('#services input:checked')).length===1&&document.querySelector('#services input:checked')?.value===s,service);
  ok(await page.locator('#area').inputValue()==='corporate'&&await page.locator('#services input:checked').count()===1&&await page.locator('#services input:checked').inputValue()===service,`${width}: enquiry retains exact opportunity ${service}`);
  ok(await page.locator('#catalogue-back').getAttribute('href')==='/corporate-partners/#corporate-catalogue',`${width}: corporate catalogue back link`);
  await page.locator('#catalogue-back').click();await page.waitForURL(offerURL);await offerButton.waitFor({state:'visible'});
  await page.waitForFunction(({id,top})=>{const a=document.getElementById(id);return a?.getClientRects().length&&Math.abs(a.getBoundingClientRect().top-top)<8;},{id:'corporate-enquiry-'+(i+1),top:offerTop});
  ok(await offerButton.isVisible(),`${width}: corporate Back restores exact opportunity`);
 }
 for(const [selector,destination] of [['#impact a[href="/school-services/"]','/school-services/'],['#impact a[href="/school-services/toolkits/jumps/"]','/school-services/toolkits/jumps/'],['#corporate-option-5 a[href="/school-services/headmasters/#tailored-engagements"]','/school-services/headmasters/'],['.cp-proof-note a[href="/my-journey/"]','/my-journey/']]){
  await page.goto(base+'/corporate-partners/');await page.locator(selector).click();await page.waitForURL(u=>u.pathname===destination);ok(await page.locator('main').isVisible(),`${width}: connected public journey ${destination}`);
 }
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.goto(base+'/corporate-partners/');await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'corporate-v3-'+width+'.png'),fullPage:true});}
 ok(errors.length===0,`${width}: no uncaught JavaScript errors: ${errors.join('; ')}`);
 for(const route of ['/school-services/directors/','/school-services/coaches/','/school-services/toolkits/']){
  await page.goto(base+route);
  if(!route.endsWith('/toolkits/')) await page.locator('#digital-toolkits > summary').click();
  const overview=page.locator('.toolkit-overview');
  ok(await overview.count()===1&&await overview.isVisible(),`${width}: connected toolkit overview ${route}`);
  ok(await overview.locator('.catalogue-feature strong').allTextContents().then(a=>a.join('|')==='Specialist education|Coach-led development|Digital access|Group presentation'),width+': four illustrated stakeholder benefits '+route);
  ok(await overview.locator('.compact-terms').innerText().then(t=>t.includes('expressly agreed')&&t.includes('Group presentation')),width+': access limits remain explicit '+route);
  ok(await overview.evaluate(e=>{const card=document.querySelector('a.product-card[href^="/school-services/toolkits/jumps/"]');return !!card&&!!(e.compareDocumentPosition(card)&Node.DOCUMENT_POSITION_FOLLOWING)&&e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}),`${width}: overview precedes toolkit selection and fits ${route}`);
  ok(await overview.getByRole('link',{name:'Preview the learning experience'}).evaluate(a=>new URL(a.href).pathname==='/school-services/demo/'),`${width}: shared demo link ${route}`);
  if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.evaluate(()=>document.fonts.ready);await overview.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'connected-toolkit-'+route.split('/').filter(Boolean).at(-1)+'-'+width+'.png')});}
 }
 const knowledgeRoutes=["/school-services/directors/","/school-services/coaches/","/private-athlete-development/"];
 for(const route of knowledgeRoutes){
  await page.goto(base+route);
  const proof=page.locator('#knowledge-behind-system');
  ok(await proof.count()===1&&await proof.isVisible(),`${width}: one visible knowledge proof ${route}`);
  if(route.startsWith('/school-services/')){
   await proof.locator('.du-honours').waitFor();
   ok(await proof.locator('.du-honour').count()===14&&await proof.locator('.du-honours').count()===1,width+': shared honours ribbon '+route);
   ok(await proof.locator('.scope-feature-grid .catalogue-feature').count()===4&&await proof.locator('.scope-feature-grid svg[aria-hidden=true]').count()===4,width+': four founder credibility pillars '+route);
   ok(await proof.innerText().then(s=>(route==='/school-services/directors/'?s.includes('For more than eight years')&&s.includes('5× World Championships')&&s.includes('7th at World Indoors 2025'):s.includes('Since 2018'))&&s.includes('NCAA')&&s.includes('Zimbabwe')),width+': founder experience and local application '+route);
   ok(await proof.locator('a[href="/my-journey/"]').isVisible(),width+': founder journey link '+route);
   if(route==='/school-services/directors/')ok(await proof.locator('.du-knowledge-sources').count()===1,width+': evidence disclosure');
  }else{
  ok(await proof.locator('.pa-proof-grid .catalogue-feature').count()===4&&await proof.locator('.pa-proof-grid svg[aria-hidden=true]').count()===4,`${width}: four evidence-led consumer credibility pillars ${route}`);
  ok(await proof.locator('#knowledge-title').innerText()==='Built inside elite systems. Built around the athlete.',`${width}: approved knowledge headline ${route}`);
  ok(await proof.evaluate(e=>Boolean(e.parentElement.querySelector('.pa-hero').compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)),`${width}: consumer outcomes precede founder proof ${route}`);
  ok(await proof.evaluate(e=>{const items=[...e.querySelectorAll('.pa-proof-grid .catalogue-feature')];return getComputedStyle(e.querySelector('.pa-proof-grid')).gridTemplateColumns.split(' ').length===2&&items.every(i=>i.scrollWidth<=i.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth+1}),`${width}: illustrated knowledge grid fits ${route}`);
  ok(await proof.locator('.pa-proof-actions a').innerText().then(s=>s.includes('Coach Du’s journey'))&&await page.locator('a[href="#priced-pathways"]').count()===2&&await page.locator('#priced-pathways').count()===1,`${width}: hero and preview lead to one pricing catalogue, with Coach Du journey`);
  await proof.locator('.pa-stories summary').click();
  ok(await proof.locator('.pa-story-card').count()===3&&await proof.locator('.pa-story-strip').evaluate(e=>e.scrollWidth>=e.clientWidth),`${width}: three published athlete stories`);
  await proof.locator('[data-pa-story="1"]').click();
  ok(await proof.locator('#pa-story-1').evaluate(e=>e.open)&&await proof.locator('#pa-story-1 blockquote').innerText().then(s=>s.includes('15.86m')),`${width}: full published story opens locally`);
  await proof.locator('#pa-story-1 .pa-story-close button').click();
  ok(await proof.locator('#pa-story-1').evaluate(e=>!e.open),`${width}: story closes locally`);
  }
  if(process.env.HOMEPAGE_SCREENSHOT_DIR&&route==='/school-services/coaches/'){await page.evaluate(()=>document.fonts.ready);await proof.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'knowledge-proof-'+width+'.png')});}
 }
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){for(const [name,route] of Object.entries({schools:'/school-services/',headmasters:'/school-services/headmasters/',directors:'/school-services/directors/',coaches:'/school-services/coaches/',parents:'/private-athlete-development/',corporate:'/corporate-partners/',licences:'/school-services/licences/','legacy-coach':'/school-services/independent/',toolkits:'/school-services/toolkits/',guided:'/school-services/guided/',partnerships:'/school-services/partnerships/',demo:'/school-services/demo/',request:'/school-services/request/?plan=school-a&programme=mobility&role=School%20coach','director-expanded':'/school-services/directors/#digital-toolkits','headmaster-expanded':'/school-services/headmasters/#masterclass-engagement',booking:'/school-booking/?theme=The%20Final%20Jump#leadership-address','booking-headmaster':'/school-booking/?role=School%20leader&engagement=performance-masterclass&theme=Leadership%20and%20accountability#f','booking-director':'/school-booking/?role=Sports%20director&engagement=technical-clinic&theme=Horizontal%20jumps#f'})){await page.goto(base+route);ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: ${name} fits viewport`);ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.body).color==='rgb(243, 239, 228)'&&getComputedStyle(document.body).fontFamily.includes('Inter')&&getComputedStyle(document.querySelector('h1')).fontFamily.includes('Playfair Display')),`${width}: ${name} matches original homepage design tokens`);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,name+'-'+width+'.png'),fullPage:true});}}
 console.log(`${width}px viewport checks passed`);
 }


 // Exercise explicit and native Back from every public Hub role entry.
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:900});
  for(const [role,destination] of Object.entries({athlete:'/school-services/demo/',coach:'/school-services/request/',parent:'/enquire/',private:'/private-athlete-development/',director:'/school-services/request/'})){
   for(const native of [false,true]){
    await page.goto(base);
    await page.locator('#performance-hub details > summary').click();
    await page.locator('[data-premium-role="'+role+'"]').click();
    const cta=page.locator('#du-hub-buyer-link');
    await cta.waitFor({state:'visible'});
    await page.locator('#du-hub-screen-grid button').nth(2).click();
    await cta.scrollIntoViewIfNeeded();
    const top=await cta.evaluate(e=>e.getBoundingClientRect().top);
    await cta.click();await page.waitForURL(u=>u.pathname===destination);
    if(native)await page.goBack();else await page.locator('#catalogue-back,main > nav.crumb a:first-child').first().click();
    await page.waitForURL(u=>u.pathname==='/');
    await page.waitForFunction(({role,top})=>document.querySelector('#performance-hub details').open&&document.querySelector('[data-premium-role][aria-selected=true]')?.dataset.premiumRole===role&&document.querySelectorAll('#du-hub-screen-grid button')[2]?.getAttribute('aria-pressed')==='true'&&Math.abs(document.getElementById('du-hub-buyer-link').getBoundingClientRect().top-top)<12,{role,top});
    ok(true,`${width}: ${role} ${native?'browser':'explicit'} Back restores role, tile and position`);
   }
  }
 }
 ok(fs.readFileSync(path.join(process.cwd(),'assets/cinematic/honours.js'),'utf8').includes('},4000)}'),'Shared honours carousel uses four-second interval');
 // Targeted cross-resolution visual matrix; leave the full functional suite above unchanged.
 const desktopContext=await browser.newContext({reducedMotion:'reduce',deviceScaleFactor:1});
 const desktop=await desktopContext.newPage();
 const responsiveRoutes=['/','/school-services/headmasters/','/school-services/directors/','/school-services/coaches/','/private-athlete-development/','/corporate-partners/','/school-services/','/school-services/toolkits/','/school-services/toolkits/jumps/','/school-services/licences/','/school-services/guided/','/school-services/demo/','/school-services/partnerships/','/school-booking/','/enquire/','/my-journey/'];
 try{
 for(const [width,height] of [[360,800],[768,1024],[1024,768],[1280,720],[1536,864],[1920,1080],[2560,1440],[3440,1440]]){
  await desktop.setViewportSize({width,height});
  for(const route of responsiveRoutes){
   await desktop.goto(base+route,{waitUntil:'load'});
   if(route==='/'||route.startsWith('/school-services/')||['/private-athlete-development/','/corporate-partners/'].includes(route)){
    await desktop.waitForFunction(()=>Array.from(document.styleSheets).some(s=>s.href?.includes('/assets/cinematic/dimension.css')));
   }
   if(route==='/')await desktop.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');
   const dimensions=await desktop.evaluate(()=>{
    const home=document.querySelector('#home-view'),isHome=home&&home.checkVisibility();
    const primary=isHome?home.querySelector('#audience-pathways>.wrap'):document.querySelector('main');
    const h=document.querySelector(isHome?'#home-view h1':'main h1, header h1');
    return {page:document.documentElement.scrollWidth,viewport:innerWidth,primary:primary?.getBoundingClientRect().width||0,heading:!!h&&h.getBoundingClientRect().width>0&&h.scrollWidth<=h.clientWidth+2,wide:!!isHome||document.body.classList.contains('du-cinematic-public'),hero:isHome?home.querySelector('.premium-hero').getBoundingClientRect().width:0};
   });
   ok(dimensions.page<=width+1,width+': no horizontal overflow '+route);
   ok(dimensions.heading,width+': visible contained title '+route);
   if(route==='/my-journey/'){
    await desktop.waitForFunction(()=>document.body.classList.contains('du-story-cinematic')&&getComputedStyle(document.body).backgroundImage.includes('radial-gradient'));
    ok(await desktop.locator('body').evaluate(e=>!e.classList.contains('du-cinematic-public')),width+': story retains original editorial layout with subtle lighting');
   }
   if(width>=1200&&dimensions.wide)ok(dimensions.primary>=Math.min(width*.82,1850)-2&&dimensions.primary<=width,width+': fluid desktop canvas '+route+' ('+dimensions.primary+')');
   if(route==='/'){
    ok(Math.abs(dimensions.hero-width)<=2,width+': full-bleed hero');
    const service=await desktop.locator('#audience-pathways .audience-cards').evaluate(e=>({w:e.getBoundingClientRect().width,parent:e.parentElement.clientWidth-parseFloat(getComputedStyle(e.parentElement).paddingLeft)-parseFloat(getComputedStyle(e.parentElement).paddingRight)}));
    if(width>=1200)ok(service.w>=service.parent-2,width+': service cards use entire editorial canvas');
    ok(await desktop.locator('.du-hub-teaser').isVisible(),width+': dimensional teaser visible before expansion');
    ok(await desktop.locator('#audience-pathways .audience-cards>a').first().evaluate(e=>getComputedStyle(e).boxShadow!=='none'),width+': elevated public cards');
    await desktop.locator('#performance-hub details > summary').click();
    ok(!await desktop.locator('.du-hub-teaser').isVisible(),width+': teaser yields to full illustration');
    ok(await desktop.locator('.du-cinematic-hub').isVisible(),width+': illustrative Hub opens');
    for(const role of ['athlete','coach','parent','private','director']){
     await desktop.locator('[data-premium-role="'+role+'"]').click();
     await desktop.locator('#du-hub-screen-grid button').first().waitFor({state:'visible'});
     ok(await hubFits(desktop),width+': '+role+' role preview fits real container, no broken words');
    }
   }
   if(process.env.HOMEPAGE_SCREENSHOT_DIR&&[1280,1920,2560,3440].includes(width)&&['/','/school-services/headmasters/','/school-services/directors/','/corporate-partners/'].includes(route)){
    await desktop.evaluate(()=>document.fonts.ready);
    await desktop.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'responsive-'+(route==='/'?'home':route.split('/').filter(Boolean).at(-1))+'-'+width+'.png'),fullPage:true});
   }
  }
 }
 }finally{await desktopContext.close();}
 console.log('Homepage browser and responsive matrix QA passed: '+checks+' assertions.');

 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
