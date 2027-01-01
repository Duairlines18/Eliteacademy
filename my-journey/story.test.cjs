const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
test('story is accessible without JavaScript and exposes sourced chapters',()=>{
 const html=fs.existsSync('my-journey/index.html')?fs.readFileSync('my-journey/index.html','utf8'):'';
 assert.match(html,/<h1[^>]*>The Du Airlines/);
 assert.match(html,/<details/);assert.match(html,/<table/);
 const data=JSON.parse(fs.readFileSync('my-journey/story.json'));
 assert.ok(data.chapters.length>=7);
 for(const chapter of data.chapters){assert.ok(html.includes(`id="${chapter.id}"`));assert.ok(chapter.sourceIds.length);}
 for(const p of data.performances){assert.ok(p.date&&p.mark&&data.sources[p.sourceId]);}
 assert.ok(data.rankings.every(r=>r.documentDate&&r.sourceId&&['world-ranking-snapshot','annual-top-list','reported-world-position','championship-result'].includes(r.kind)));
});
test('new page contains no private academic records or unreviewed watermarks',()=>{
 for(const file of ['index.html','story.json','story.js']){
  const s=fs.readFileSync('my-journey/'+file,'utf8');
  assert.doesNotMatch(s,/2\.591|69\.7%|degree audit|term averages|transcript/i);
 }
 const manifest=JSON.parse(fs.readFileSync('my-journey/photos.json'));
 assert.equal(manifest.length,18);
 for(const p of manifest){assert.equal(p.publishAllowed,true);assert.ok(!p.visibleWatermark||p.watermarkType==='photographer-credit');assert.ok(!/getty|alamy/i.test(p.provider));assert.ok(fs.existsSync('my-journey/'+p.src));}
});
test('story navigation is present without disturbing the academy homepage structure',()=>{
 const current=fs.readFileSync('index.html','utf8');
 const original=execFileSync('git',['show','921607a:index.html'],{encoding:'utf8',maxBuffer:12e6});
 // Preserve the academy sections; historical whole-file equality would reject later approved changes.
 for(const [before,after] of [['id="home-view"','id="home-view"'],['id="performance-hub"','id="performance-hub"'],['id="sports"','id="audience-pathways"']]){
  assert.ok(original.includes(before),'baseline contains '+before);
  assert.ok(current.includes(after),'current homepage preserves '+after);
  assert.equal(current.split(after).length,original.split(before).length,'landmark count preserved: '+after);
 }
 assert.ok(current.includes('href="/my-journey/"'),'story navigation link');
 assert.ok(current.includes('<!-- DU STORY NAV START -->'),'story navigation start');
 assert.ok(current.includes('<!-- DU STORY NAV END -->'),'story navigation end');
 assert.ok(current.includes("location.hash === '#stories'"),'story hash navigation');
});
test('all responsive photo variants are valid nonempty WebP files',()=>{
 const manifest=JSON.parse(fs.readFileSync('my-journey/photos.json'));
 for(const p of manifest.filter(p=>p.responsiveDerivatives!==false))for(const width of [480,960,1440]){
  const bytes=fs.readFileSync('my-journey/assets/'+p.id+'-'+width+'.webp');
  assert.ok(bytes.length>100,'valid image payload: '+p.id+'-'+width);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
test('manual copy dialog has an accessible name',()=>{
 const html=fs.readFileSync('my-journey/index.html','utf8');
 assert.ok(html.includes('id="share-fallback" aria-labelledby="share-dialog-title"'));
 assert.ok(html.includes('id="share-dialog-title"'));
});
test('chart tap targets retain at least 44 CSS pixels on narrow screens',()=>{
 const css=fs.readFileSync('my-journey/story.css','utf8'),js=fs.readFileSync('my-journey/story.js','utf8');
 const minWidth=Number(css.match(/\.chart-svg\{min-width:(\d+)px\}/)?.[1]||0);
 const radius=Number(js.match(/data-point=\\"\$\{i\}\\"[^\n]*?r=\\"(\d+)\\"/)?.[1]||js.match(/data-point="\$\{i\}"[^\n]*?r="(\d+)"/)?.[1]||0);
 assert.ok(minWidth*radius*2/760>=44,'44px target after SVG scaling');
 assert.match(css,/#chart-plot\{overflow-x:auto/);
});
test('preview navigation returns to the real academy and preserves chapter links',()=>{
 const html=fs.readFileSync('my-journey/index.html','utf8');
 assert.ok(html.includes('href="https://duairlineseliteacademy.com/#/hub/login"'));
 assert.ok(html.includes('href="https://duairlineseliteacademy.com/#sports"'));
 assert.ok(!html.includes('href="/"'));
});
test('a curious visitor can scan the entire trajectory before opening any chapter',()=>{
 const html=fs.readFileSync('my-journey/index.html','utf8'),data=JSON.parse(fs.readFileSync('my-journey/story.json'));
 assert.ok(html.includes('id="journey-at-a-glance"'));
 assert.ok(html.includes('aria-label="Career trajectory at a glance"'));
 const ids=data.chapters.map(c=>c.id);
 assert.ok(ids.indexOf('coaching-myself')<ids.indexOf('carrying-zimbabwe'));
 assert.match(html,/Chengetayi “Du Airlines” Mapaya/);
});
test('homepage biography entry is accessible in the expandable founder story',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html, /<summary>The Du Airlines Story[^<]*<span[^>]*>[^<]*<\/span><\/summary><!-- DU STORY NAV START --><a class="du-story-entry" href="\/my-journey\/"/);
 assert.ok(!html.includes('class="du-story-mobile-nav"'));
});

test('historical top lists stay distinct from points-based world rankings',()=>{
 const data=JSON.parse(fs.readFileSync('my-journey/story.json'));
 const junior=data.rankings.find(r=>r.kind==='annual-top-list'&&r.ageCategory==='u20');
 assert.ok(junior,'a sourced U20 annual list is included');
 assert.equal(junior.season,2017);assert.equal(junior.rank,10);
 assert.equal(junior.mark,16.30);assert.ok(data.sources[junior.sourceId].url.includes('ageCategory=u20'));
 for(const r of data.rankings){assert.ok(r.heading&&r.context&&r.dateLabel);}
});

test('Story CTA opens pathways at the correct header offset and preserves other routes',()=>{
 const vm=require('node:vm');
 const home=fs.readFileSync('index.html','utf8');
 const html=fs.readFileSync('my-journey/index.html','utf8');
 const arrival=home.match(/      if \(activeView === homeView && \['#sports','#audience-pathways','#speaking-leadership','#rank-collaboration'\]\.includes\(location.hash\)\) \{[\s\S]*?      \} else if \(!isHub\) \{\r?\n        window.scrollTo\(\{top:0, behavior:'instant'\}\);\r?\n      \}/)[0];
 const anchors={'#sports':'audience-pathways','#audience-pathways':'audience-pathways','#speaking-leadership':'speaking-leadership','#rank-collaboration':'rank-collaboration'};
 for(const height of [54,84])for(const hash of [...Object.keys(anchors),'#/','#/hub/login']){
  let scroll,lookups=0;
  const homeView={querySelector:()=>({offsetHeight:height})};
  const context={activeView:hash.startsWith('#/hub')?null:homeView,homeView,isHub:hash.startsWith('#/hub'),location:{hash},document:{getElementById:id=>{lookups++;assert.equal(id,anchors[hash]);return {getBoundingClientRect:()=>({top:900})};}},window:{scrollY:100,scrollTo:options=>{scroll=options;}}};
  vm.runInNewContext(arrival,context);
  assert.equal(lookups,anchors[hash]?1:0);assert.equal(scroll?.top,anchors[hash]?1000-height-16:hash==='#/hub/login'?undefined:0);
 }
 assert.ok(html.includes('Partner with Du Airlines'));
 assert.ok(!html.includes('Bring Du Airlines to your school'));
});

test('results and awards preserve performance data and distinguish sourced recognition',()=>{
 const data=JSON.parse(fs.readFileSync('my-journey/story.json','utf8'));
 const html=fs.readFileSync('my-journey/index.html','utf8');
 const embedded=JSON.parse(html.match(/<script type="application\/json" id="story-data">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual(embedded,data,'visible data and chart data must agree');
 const prior=JSON.parse(execFileSync('git',['show','5146430:my-journey/story.json'],{encoding:'utf8'}));
 assert.deepEqual(data.performances,prior.performances,'awards cannot become distance-chart points');
 assert.deepEqual(data.rankings,prior.rankings,'rankings remain separate from awards');
 assert.equal(data.overview.find(o=>o.era==='AFTER TCU').title,'Three World Champs Qualifications.');
 assert.equal(data.overview.find(o=>o.era==='2026 →').title,'Du Airlines Elite Academy. The next generation.');
 assert.match(html,/Selected results and awards/);assert.doesNotMatch(html,/All selected results/);
 assert.equal(data.awards.length,16);
 for(const a of data.awards){assert.match(a.url,/^https:\/\//);assert.ok(a.period&&a.title&&a.detail&&a.sourceLabel);assert.ok(html.includes(a.url.replace(/&/g,'&amp;')));}
 for(const year of ['2016','2017'])assert.ok(data.awards.some(a=>a.period===year&&a.title==='Zimbabwe Junior Sportsman of the Year (ANSA)'&&a.detail.startsWith('Runner-up')));
 assert.ok(data.awards.some(a=>a.period==='2019'&&a.title==='Zimbabwe Sportsman of the Year (ANSA)'&&a.detail.startsWith('Runner-up')));
 for(const a of data.awards.filter(a=>a.title==='Big 12 Male Athlete of the Year'))assert.match(a.detail,/Nominee/);
 assert.equal(JSON.parse(fs.readFileSync('my-journey/awards.json','utf8')).length,data.awards.length);
});

test('photographs preserve uploaded source bytes and never advertise inflated resolutions',()=>{
 const crypto=require('node:crypto');
 const photos=JSON.parse(fs.readFileSync('my-journey/photos.json','utf8'));
 const html=fs.readFileSync('my-journey/index.html','utf8');
 for(const photo of photos){
  assert.equal(photo.delivery,'original','deliver the original uploaded photo');
  const bytes=fs.readFileSync('my-journey/'+photo.src);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),photo.originalSha256);
  assert.ok(html.includes('src="'+photo.src+'"'));
 }
 assert.doesNotMatch(html,/<img[^>]*srcset=/,'no width descriptors overstating the original resolution');
 const imgs=[...html.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
 assert.ok(imgs.filter(tag=>tag.includes('loading="eager"')).length===1,'only the hero loads eagerly');
 assert.ok(imgs.filter(tag=>tag.includes('loading="lazy"')).length===imgs.length-1);
});

 test('academy chapter links directly to athlete proof with header-aware arrival',()=>{
  const vm=require('node:vm');
  const html=fs.readFileSync('my-journey/index.html','utf8');
  const chapter=html.match(/<article[^>]*id="the-next-generation"[\s\S]*?<\/article>/)[0];
  assert.match(chapter, /class="text-link athlete-proof-link" href="https:\/\/duairlineseliteacademy.com\/#stories"/);
  assert.match(chapter,/See athlete results/);
  const home=fs.readFileSync('index.html','utf8');
  const code=home.match(/      if \(activeView === homeView && location.hash === '#stories'\) \{([\s\S]*?)      \} else/)[1];
  for(const height of [54,84]){
   let scroll;const homeView={querySelector:()=>({offsetHeight:height})};
   vm.runInNewContext(code,{homeView,document:{getElementById:id=>{assert.equal(id,'stories');return {getBoundingClientRect:()=>({top:900})};}},window:{scrollY:100,scrollTo:options=>scroll=options}});
   assert.equal(scroll.top,1000-height-16);
  }
 });


test('January founder narrative preserves evidence and connects the speaking catalogue',()=>{
 const story=fs.readFileSync('my-journey/index.html','utf8');
 const speaking=fs.readFileSync('school-services/headmasters/index.html','utf8');
 const data=JSON.parse(fs.readFileSync('my-journey/story.json','utf8'));
 assert.ok(story.includes("I want to use my career as a bridge for people back home in Zimbabwe."));
 assert.ok(story.includes('The structure changed. The ambition didn’t.'));
 assert.ok(data.chapters.find(c=>c.id==='coaching-myself').sourceIds.includes('energize-2026'));
 assert.ok(data.chapters.find(c=>c.id==='the-next-generation').story.includes('Performance Hub'));
 for(const message of ["Your starting point is not your ceiling.","Pressure doesn’t have to change your purpose.","Respect excellence without diminishing your own potential.","Progress does not always need an audience.","Talent creates possibility. Structure helps realise it."])assert.ok(speaking.includes(message),message);
 assert.equal((speaking.match(/class="panel leadership-theme"/g)||[]).length,5);
 assert.ok(speaking.includes('Energize Group · Corporate webinar · 2023'));
 assert.ok(speaking.includes('id="leadership-standard-title"'));
});

// Final founder-selected international hero and shortened introduction.
require('node:test')('international story hero and 45-second introduction',()=>{const fs=require('node:fs');const path=require('node:path');const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');require('node:assert/strict').match(html,/<figure class="photo hero-photo photo-world-stage"><img src="\/assets\/homepage-story\/world-stage-original.jpeg"/);require('node:assert/strict').match(html,/THE STORY IN 45 SECONDS/);});
