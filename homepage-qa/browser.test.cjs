'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';const file=path.join(process.cwd(),name);res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.webp')?'image/webp':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.HOMEPAGE_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process']}: {})});
 let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;};
 try{
 const context=await browser.newContext({reducedMotion:'reduce',hasTouch:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [375,390,430,768,1440]){
 await page.setViewportSize({width,height:900});errors.length=0;
 await page.goto(base,{waitUntil:'load'});
 await page.waitForFunction(()=>!document.body.classList.contains('route-transitioning')&&getComputedStyle(document.getElementById('home-view')).opacity==='1');
 ok(await page.locator('#home-view').evaluate(e=>getComputedStyle(e).opacity==='1'),`${width}: homepage fully visible after route transition`);
 ok(await page.locator('#home-view').isVisible(),`${width}: homepage visible`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}: no horizontal overflow`);
 ok(await page.locator('#home-view > #performance-hub').count()===1,`${width}: Hub section inside homepage`);
 ok(await page.locator('#home-view > #sports').count()===1,`${width}: pathways inside homepage`);
 ok(await page.locator('#home-view > #credentials + #audience-pathways').count()===1,`${width}: customer pathways immediately follow credentials`);
 ok(await page.locator('#audience-pathways a').count()===6,`${width}: six public buyer pathways`);
 ok(await page.locator('#knowledge-behind-system').count()===0,`${width}: knowledge proof does not clutter homepage`);
 ok(await page.locator('#audience-pathways a').evaluateAll(items=>items.every(e=>getComputedStyle(e).backgroundColor==='rgb(40, 81, 62)'&&e.getBoundingClientRect().height>=72)),`${width}: role cards use exact homepage raised-panel colour and accessible touch size`);
 ok(await page.locator('#audience-pathways a').evaluateAll(items=>new Set(items.map(e=>Math.round(e.getBoundingClientRect().left))).size===1),`${width}: approved single-column role cards`);
 ok(await page.locator('#home-view footer').count()===1,`${width}: footer inside homepage`);
 const broken=await page.locator('#home-view a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')).filter(h=>!h.startsWith('#/')&&h.length>1&&!document.getElementById(h.slice(1))));
 ok(!broken.length,`${width}: all homepage section links resolve: ${broken}`);
 const hero=await page.locator('.premium-hero').boundingBox(),title=await page.locator('.premium-hero h1').boundingBox();
 ok(title.y+title.height<=hero.y+hero.height,`${width}: hero heading fits`);
 await page.locator('#performance-hub details > summary').click();
 const roleRows=await page.locator('[data-premium-role]').evaluateAll(items=>items.map(e=>Math.round(e.getBoundingClientRect().top)));
 ok(new Set(roleRows).size===(width<=480?2:1),`${width}: Hub roles use approved responsive grid`);
 ok(await page.locator('[data-premium-role]').count()===4,`${width}: four public role tabs`);
 ok(await page.locator('[data-premium-role]').evaluateAll(items=>items.every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.left>=0&&b.right<=innerWidth+1})),`${width}: role tabs fit viewport`);
 ok(await page.getByRole('tab',{name:'School Athlete',exact:true}).count()===1,`${width}: school athlete tab is distinct from private athlete`);
 ok(await page.getByRole('link',{name:'Access School Athlete Hub',exact:true}).isVisible(),`${width}: school athlete link is clear`);
 ok(await page.locator('.premium-story-avatar').count()===3,`${width}: existing athlete photos reused`);
 ok(await page.locator('.premium-story-avatar').evaluateAll(images=>images.every(e=>(e.getAttribute('src')||'').startsWith('data:image/'))),`${width}: every athlete photo has its original source`);
 const more=page.locator('.premium-more');await more.locator('summary').click();ok(await more.getAttribute('open')!==null,`${width}: credentials expanded`);ok(await page.locator('.premium-more-grid > div').count()===4,`${width}: four credential groups`);ok((await page.locator('.premium-more-grid > div > strong').allTextContents()).join('|')==='International championships|National recognition|NCAA & conference honours|University honours & records',`${width}: approved credential headings`);ok(await page.locator('.premium-more-grid li').count()===11,`${width}: eleven approved career achievements without duplicate silver medal`);
 const services=page.locator('#sports details.commercial-service');
 const pillars=['Schools & Clubs','Private Athlete Development','Technical Clinics & Education','Speaking & Leadership','Corporate Partnerships'];
 const subjects=['School & Club Partnership Enquiry','Private Athlete Development Enquiry','Technical Clinic & Education Enquiry','Speaking and Leadership Enquiry','Corporate Partnership Enquiry'];
 ok(await services.count()===5,`${width}: five commercial services`);
 for(let i=0;i<pillars.length;i++){
 const service=services.nth(i),summary=service.locator(':scope > summary');
 ok((await summary.innerText()).includes(pillars[i]),`${width}: service ${pillars[i]}`);
 await summary.click();ok(await service.evaluate(e=>e.open),`${width}: service expands`);
 if(i!==4){
 const photo=service.locator('figure.commercial-photo img');
 ok(await photo.count()===1,`${width}: exactly one service photograph`);
 if(i===0||i===2||i===3){const stem=i===0?'technical-clinics-education':i===2?'clinic-pointing':'speaking-leadership';ok(await photo.getAttribute('src')===`/assets/services/${stem}-640.webp`,`${width}: approved service image source`);ok((await photo.getAttribute('srcset')).includes(`/assets/services/${stem}-1024.webp 1024w`),`${width}: high-resolution approved service source`);ok((await photo.getAttribute('alt')).includes(i===0?'red blazers':i===2?'demonstrating technique':'large audience'),`${width}: approved image description`);}
 await photo.scrollIntoViewIfNeeded();
 await photo.evaluate(async img=>{await img.decode();});
 ok(await photo.evaluate(img=>img.complete&&img.naturalWidth>0&&img.naturalHeight>0&&img.alt.trim().length>0),`${width}: service photograph decodes and has alt text`);
 ok(await photo.evaluate(img=>{const b=img.getBoundingClientRect();return b.width>0&&b.height>0&&b.left>=0&&b.right<=innerWidth+1&&getComputedStyle(img).objectFit===(img.closest('.clinic-photo')?'contain':'cover');}),`${width}: service photograph fits viewport`);
 const panelFit=await service.evaluate(e=>{const f=e.querySelector('.commercial-photo'),c=e.querySelector('.commercial-copy'),b=e.querySelector('.commercial-body'),a=c.querySelector('.btn');const F=f.getBoundingClientRect(),C=c.getBoundingClientRect(),B=b.getBoundingClientRect(),A=a.getBoundingClientRect();return {ratio:F.width/F.height,sideBySide:F.right<=C.left+1&&Math.abs(F.top-C.top)<5,stacked:F.bottom<=C.top+1,contained:F.left>=B.left-1&&C.right<=B.right+1&&A.left>=C.left-1&&A.right<=C.right+1&&e.scrollWidth<=e.clientWidth+2&&c.scrollWidth<=c.clientWidth+2,viewport:document.documentElement.scrollWidth<=innerWidth+1};});
 ok(Math.abs(panelFit.ratio-(16/9))<.04,`${width}: photograph keeps approved editorial aspect ratio`);
 ok(await photo.evaluate(img=>img.closest('.clinic-photo')?getComputedStyle(img).objectPosition==='50% 0%':true),`${width}: clinic photograph retains top alignment`);
 ok(width>=900?panelFit.sideBySide:panelFit.stacked,`${width}: correct responsive image-and-copy layout`);
 ok(panelFit.contained&&panelFit.viewport,`${width}: panel copy and CTA fit without clipping or horizontal overflow`);

 }else{ok(await service.locator('figure.commercial-photo').count()===0,`${width}: no corporate group photograph`);const rank=service.locator('#rank-collaboration');ok((await rank.locator('.eyebrow').textContent()).trim()==='Current partnership',`${width}: current partnership label`);ok(await service.locator('.commercial-copy > :first-child').getAttribute('id')==='rank-collaboration',`${width}: Rank books lead the corporate service`);ok(await service.evaluate(e=>{const c=e.querySelector('.commercial-copy'),b=e.querySelector('.commercial-body'),a=c.querySelector('.btn');const C=c.getBoundingClientRect(),B=b.getBoundingClientRect(),A=a.getBoundingClientRect();return C.left>=B.left-1&&C.right<=B.right+1&&A.left>=C.left-1&&A.right<=C.right+1&&e.scrollWidth<=e.clientWidth+2&&c.scrollWidth<=c.clientWidth+2&&document.documentElement.scrollWidth<=innerWidth+1}),`${width}: corporate content and CTA fit viewport`);ok(await rank.isVisible(),`${width}: Rank collaboration visible`);const covers=rank.locator('figure img');ok(await covers.count()===2,`${width}: two book covers`);for(const img of await covers.all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());ok(await img.evaluate(e=>{const b=e.getBoundingClientRect();return e.naturalWidth>0&&e.alt.length>0&&b.left>=0&&b.right<=innerWidth+1}),`${width}: Rank cover loads and fits`);}await rank.locator('details > summary').click();const artwork=rank.locator('details img');await artwork.scrollIntoViewIfNeeded();await artwork.evaluate(e=>e.decode());ok(await artwork.evaluate(e=>{const b=e.getBoundingClientRect();return e.naturalWidth>0&&e.alt.length>0&&b.left>=0&&b.right<=innerWidth+1}),`${width}: Rank campaign artwork loads and fits`);await rank.locator('details > summary').click();ok(!await artwork.isVisible(),`${width}: Rank artwork collapses`);}
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.evaluate(()=>document.fonts.ready);await service.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,`service-${i+1}-${width}.png`)});}
 const link=service.locator('a[href^="/enquire/#"]');
 ok(await link.isVisible(),`${width}: enquiry visible`);
 ok(await link.getAttribute('href')==='/enquire/#'+['school','athlete','clinic','speaking','corporate'][i],`${width}: exact guided enquiry destination`);
 if(i===0)ok(await service.locator('a[href="/school-services/"]').isVisible(),`${width}: school services link visible`);
 if(i===3)ok(await service.locator('a[href="/school-booking/"]').isVisible(),`${width}: school engagement booking link visible`);
 await summary.click();ok(!await service.evaluate(e=>e.open),`${width}: service collapses`);
 }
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
 ok(await page.locator('#hub-root input').count()>0,`${width}: ${role} login inputs present`);
 ok(await page.locator('#home-view .premium-pathways').evaluateAll(sections=>sections.length>0&&sections.every(e=>!e.checkVisibility())),`${width}: all homepage pathways hidden on Hub`);
 await page.goto(base);
 }
 await page.goto(base+'/#/hub/login');
 const roles=page.locator('.hub-role-card');
 await roles.first().waitFor({state:'visible'});
 ok((await roles.locator('strong').allTextContents()).join('|')==='School / Team Athlete|Staff / Coach|Parent Access|Private Athlete',`${width}: Hub chooser shows the four public access paths`);
 await page.goto(base+'/#/hub/login/professional');
 await page.locator('#hubAccountLoginForm input[type="email"]').waitFor({state:'visible'});
 ok(await page.getByRole('heading',{name:'Professional Performance',exact:true}).isVisible(),`${width}: saved professional sign-in link still works`);
 await page.goto(base);
 await page.locator('#performance-hub details > summary').click();
 await page.locator('[data-premium-role="athlete"]').focus();await page.keyboard.press('End');ok(await page.locator('[data-premium-role="private"]').getAttribute('aria-selected')==='true',`${width}: keyboard End selects private athlete`);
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
 await page.goto(base);
 await page.locator('#audience-pathways a[href="/private-athlete-development/"]').click();
 ok(await page.locator('h1').innerText()==='Unlock your athletic potential.',`${width}: dedicated parent and athlete catalogue`);
 ok(await page.locator('main details').count()===3,`${width}: three expandable private options`);
 await page.locator('main details summary').first().click();
 await page.locator('main details a').first().click();
 ok(await page.locator('#services input:checked').count()===1,`${width}: private enquiry retains selected service`);
 ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.querySelector('form')).backgroundColor==='rgb(40, 81, 62)'&&getComputedStyle(document.body).fontFamily.includes('Inter')),`${width}: legacy enquiry matches original public design tokens`);
 await page.goto(base+'/school-services/');
 ok(await page.locator('#pathways .product-card').count()===4,`${width}: four dedicated school buyer destinations`);
 ok(await page.locator('details').count()===0,`${width}: no accordion on school landing page`);
 await page.locator('#pathways a[href="/school-services/headmasters/"]').click();
 ok(await page.locator('h1').innerText()==='Build a culture of excellence.',`${width}: dedicated school leadership page`);
 ok(await page.locator('a[href="/school-booking/#leadership-address"]').count()===1&&await page.locator('a[href^="/school-booking/?theme="]').count()===5,`${width}: leadership address and five signature themes`);
 ok(await page.locator('.leadership-theme').count()===5,`${width}: five expandable leadership topics`);
 for(const topic of await page.locator('.leadership-theme').all()){await topic.locator('summary').click();ok(await topic.locator('p').first().isVisible(),`${width}: theme details expand`);await topic.locator('summary').click();}
 await page.locator('.leadership-theme summary').first().click();
 await page.locator('a[href^="/school-booking/?theme="]').first().click();
 ok(await page.locator('#theme').inputValue()==='Same Classrooms. Bigger Runway.',`${width}: selected leadership theme is retained`);
 await page.goto(base+'/school-booking/#leadership-address');
 ok(await page.locator('#format').inputValue()==='Leadership address',`${width}: engagement preselected`);
 await page.goto(base+'/school-services/#role-sports-director');
 await page.waitForURL('**/school-services/directors/');
 ok(await page.locator('h1').innerText()==='Strengthen your sporting department.',`${width}: legacy role link works`);
 ok(await page.locator('a[href^="/school-services/toolkits/mobility/"]').isVisible(),`${width}: standalone athlete preparation discoverable`);
 ok(await page.locator('#development-catalogue .product-card').count()===8,`${width}: director sees full catalogue`);
 ok(await page.locator('main .hero img').count()===0,`${width}: no unnecessary catalogue hero photographs`);
 await page.locator('#development-catalogue a[href^="/school-services/toolkits/jumps/"]').click();
 ok(await page.locator('h1').innerText()==='Horizontal Jumps',`${width}: director opens specific product`);
 await page.locator('a[href*="plan=school-a"]').first().click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()==='Sports director'&&await page.locator('[name=programme][value=jumps]').isChecked(),`${width}: director product enquiry retains exact role, toolkit and plan`);
 await page.locator('.crumb a').first().click();
 await page.waitForURL('**/school-services/toolkits/jumps/**');
 ok(await page.locator('h1').innerText()==='Horizontal Jumps',`${width}: back returns to actual toolkit`);
 await page.goto(base+'/school-services/directors/');
 await page.locator('a[href*="plan=school-b"]').first().click();
 ok(await page.locator('#plan').inputValue()==='school-b'&&await page.locator('[name=role]').inputValue()==='Sports director',`${width}: director package and role retained`);
 await page.goto(base+'/school-services/licences/?programme=mobility&role=Sports%20director');
 await page.locator('a[href*="plan=school-a"]').click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('[name=role]').inputValue()==='Sports director'&&await page.locator('[name=programme][value=mobility]').isChecked(),`${width}: comparison preserves role, price and toolkit`);
 ok(await page.locator('#selected-package').isVisible()&&(await page.locator('#selected-package-name').innerText()).includes('$100'),`${width}: selected package summary visible`);
 await page.goto(base+'/school-services/demo/');
 ok(await page.locator('#athlete-preview .panel').count()===4,`${width}: neutral athlete demonstration retained`);
 ok(await page.locator('#coach-preview').isVisible()&&!await page.locator('#athlete-preview').isVisible(),`${width}: coach preview is default`);
 await page.getByRole('button',{name:'Athlete view',exact:true}).click();
 ok(await page.locator('#athlete-preview').isVisible()&&!await page.locator('#coach-preview').isVisible(),`${width}: athlete preview switch`);
 await page.getByRole('button',{name:'Coach view',exact:true}).click();
 ok(await page.locator('#coach-preview').isVisible(),`${width}: coach preview switch`);
 await page.goto(base+'/school-services/coaches/');
 ok(await page.locator('.product-card').count()===8,`${width}: school coach sees eight products`);
 await page.goto(base+'/school-services/independent/');
 ok(await page.locator('.product-card').count()===8,`${width}: independent coach sees eight products`);
 ok((await page.locator('.catalogue-price').first().innerText()).includes('$75'),`${width}: correct coach price on cards`);
 await page.locator('#development-catalogue a[href^="/school-services/toolkits/jumps/"]').click();
 ok((await page.locator('#licence-options .actions a').first().innerText()).includes('$75'),`${width}: coach-first package on toolkit`);
 ok((await page.locator('#licence-options .price').innerText()).includes('$75'),`${width}: coach price card matches selected role`);
 await page.locator('#licence-options .actions a').first().click();
 ok(await page.locator('#plan').inputValue()==='independent'&&await page.locator('[name=role]').inputValue()==='Independent coach'&&await page.locator('[name=programme][value=jumps]').isChecked(),`${width}: independent buyer journey preserved`);
 await page.goto(base+'/school-services/toolkits/');
 ok(await page.locator('.product-card').count()===8,`${width}: complete product index`);
 const toolkitPaths=await page.locator('.product-card').evaluateAll(a=>a.map(e=>e.getAttribute('href')));
 for(const route of toolkitPaths){
  await page.goto(base+route);
  ok(await page.locator('h1').count()===1,`${width}: one product title ${route}`);
  ok(await page.locator('.week-grid > .panel').count()===4,`${width}: four distinct weekly focuses ${route}`);
  ok(await page.locator('.technical-figure').isVisible(),`${width}: technical illustration ${route}`);
  ok((await page.locator('.price-note').innerText()).includes('USD per four weeks'),`${width}: clear pricing period ${route}`);
  ok(await page.locator('.exercise').count()===5,`${width}: five sample exercise cues ${route}`);
  ok(!await page.locator('.sample-disclosure .exercise').first().isVisible(),`${width}: sample initially compact`);
  await page.locator('.sample-disclosure > summary').click();
  await page.locator('.exercise summary').first().click();
  ok(await page.locator('.exercise[open] .exercise-cue').isVisible(),`${width}: cue expands ${route}`);
  ok((await page.locator('main').innerText()).includes('What your coach needs'),`${width}: requirements visible ${route}`);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: product fits viewport ${route}`);
  ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.body).color==='rgb(243, 239, 228)'&&getComputedStyle(document.body).fontFamily.includes('Inter')&&getComputedStyle(document.querySelector('h1')).fontFamily.includes('Playfair Display')),`${width}: original homepage palette and font families ${route}`);
  if(process.env.HOMEPAGE_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'toolkit-'+route.split('/').filter(Boolean).at(-1)+'-'+width+'.png'),fullPage:true});
 }
 await page.goto(base+'/school-services/toolkits/mobility/');
 await page.locator('a[href*="plan=school-a"][href*="programme=mobility"]').first().click();
 ok(await page.locator('#plan').inputValue()==='school-a'&&await page.locator('input[name="programme"][value="mobility"]').isChecked(),`${width}: standalone mobility preselection`);
 await page.goto(base+'/school-services/toolkits/jumps/');
 ok(await page.locator('.proof-strip').isVisible(),`${width}: relevant jumps success story`);
 await page.locator('a[href*="plan=independent"][href*="programme=jumps"]').first().click();
 ok(await page.locator('#plan').inputValue()==='independent',`${width}: coach package selected`);
 ok(await page.locator('input[name="programme"][value="jumps"]').isChecked(),`${width}: programme selection retained`);
 ok(await page.locator('select[name="role"]').inputValue()==='Independent coach',`${width}: role selected`);
 await page.locator('input[name="name"]').fill('Demo Coach');
 await page.locator('input[name="email"]').fill('demo@example.com');
 await page.locator('#enquiry button[type="submit"]').click();
 ok(await page.locator('#email-preview').isVisible(),`${width}: enquiry draft prepared`);
 const draft=await page.locator('#draft').inputValue();
 ok(draft.includes('Horizontal Jumps')&&draft.includes('$75'),`${width}: draft preserves programme and price`);
 ok((await page.locator('#send').getAttribute('href')).startsWith('mailto:coachdu@duairlineseliteacademy.com?'),`${width}: correct email destination`);
 await page.goto(base+'/school-services/licences/?programme=jumps');
 ok(await page.locator('tbody tr').count()===7,`${width}: licence comparison retained`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: pricing fits viewport`);
 await page.goto(base+'/corporate-partners/');
 ok(await page.locator('.rank-covers img').count()===2,`${width}: existing Rank campaign evidence`);
 for(const img of await page.locator('.rank-covers img').all()){await img.evaluate(e=>e.decode());ok(await img.evaluate(e=>e.naturalWidth>0),`${width}: Rank artwork decodes`);}
 ok((await page.locator('main').innerText()).includes('subject to separate agreement and funding approval'),`${width}: no unapproved Rank CSR claim`);
 ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: corporate page fits`);
 const corporateServices=["Corporate social responsibility partnerships","International athlete sponsorship","Corporate-funded school development programmes","Brand ambassadorship & campaign collaboration","Corporate speaking & employee engagement","Youth education & sporting opportunity initiatives"];
 ok(await page.locator('.corporate-offer').count()===corporateServices.length,`${width}: six corporate opportunities`);
 ok(await page.locator('.corporate-offer[open]').count()===0,`${width}: corporate catalogue starts compact`);
 for(const service of corporateServices){
  const offer=page.locator('.corporate-offer').filter({has:page.locator('a[href*="service='+encodeURIComponent(service)+'"]')});
  ok(await offer.count()===1,`${width}: distinct corporate opportunity ${service}`);
  ok(!await offer.locator('.corporate-deliverables').isVisible(),`${width}: corporate details initially collapsed`);
  await offer.locator('summary').click();
  ok(await offer.locator('.corporate-deliverables').isVisible()&&await offer.locator('li').count()===3,`${width}: corporate deliverables expand ${service}`);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: expanded corporate offer fits`);
  await offer.locator('summary').click();
  ok(!await offer.locator('.corporate-deliverables').isVisible(),`${width}: corporate details collapse`);
  await offer.locator('summary').click();
  await offer.locator('.button').click();
  ok(await page.locator('#area').inputValue()==='corporate'&&await page.locator('#services input:checked').count()===1&&await page.locator('#services input:checked').inputValue()===service,`${width}: corporate enquiry retains exact opportunity ${service}`);
  ok(await page.locator('#catalogue-back').getAttribute('href')==='/corporate-partners/',`${width}: corporate catalogue back link`);
  await page.locator('#catalogue-back').click();
  await page.waitForURL('**/corporate-partners/');
 }
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){await page.locator('.corporate-offer summary').first().click();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'corporate-expanded-'+width+'.png'),fullPage:true});}
 ok(errors.length===0,`${width}: no uncaught JavaScript errors: ${errors.join('; ')}`);
 const knowledgeRoutes=["/school-services/headmasters/","/school-services/directors/","/school-services/coaches/","/school-services/independent/","/private-athlete-development/","/corporate-partners/"];
 for(const route of knowledgeRoutes){
  await page.goto(base+route);
  const proof=page.locator('#knowledge-behind-system');
  ok(await proof.count()===1&&await proof.isVisible(),`${width}: one visible knowledge proof ${route}`);
  ok(await proof.locator('.knowledge-grid li').count()===6&&await proof.locator('.knowledge-grid svg[aria-hidden=true]').count()===6,`${width}: six illustrated knowledge pillars ${route}`);
  ok(await proof.locator('#knowledge-title').innerText()==='International exposure.\nLocal application.',`${width}: approved knowledge headline ${route}`);
  ok(await proof.evaluate(e=>e.previousElementSibling===e.parentElement.querySelectorAll(':scope > section')[1]),`${width}: knowledge follows primary catalogue ${route}`);
  ok(await proof.evaluate(e=>{const items=[...e.querySelectorAll('.knowledge-grid li')];return getComputedStyle(e.querySelector('.knowledge-grid')).gridTemplateColumns.split(' ').length===2&&items.every(i=>i.scrollWidth<=i.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth+1}),`${width}: illustrated knowledge grid fits ${route}`);
  if(process.env.HOMEPAGE_SCREENSHOT_DIR&&route==='/school-services/coaches/'){await page.evaluate(()=>document.fonts.ready);await proof.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,'knowledge-proof-'+width+'.png')});}
 }
 if(process.env.HOMEPAGE_SCREENSHOT_DIR){for(const [name,route] of Object.entries({schools:'/school-services/',headmasters:'/school-services/headmasters/',directors:'/school-services/directors/',coaches:'/school-services/coaches/',parents:'/private-athlete-development/',corporate:'/corporate-partners/',licences:'/school-services/licences/',independent:'/school-services/independent/',toolkits:'/school-services/toolkits/',guided:'/school-services/guided/',partnerships:'/school-services/partnerships/',demo:'/school-services/demo/',request:'/school-services/request/?plan=school-a&programme=mobility&role=School%20coach',booking:'/school-booking/?theme=The%20Final%20Jump#leadership-address'})){await page.goto(base+route);ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: ${name} fits viewport`);ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(32, 71, 53)'&&getComputedStyle(document.body).color==='rgb(243, 239, 228)'&&getComputedStyle(document.body).fontFamily.includes('Inter')&&getComputedStyle(document.querySelector('h1')).fontFamily.includes('Playfair Display')),`${width}: ${name} matches original homepage design tokens`);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(process.env.HOMEPAGE_SCREENSHOT_DIR,name+'-'+width+'.png'),fullPage:true});}}
 console.log(`${width}px viewport checks passed`);
 }
 console.log(`Homepage browser QA passed: ${checks} assertions across five viewport widths.`);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
