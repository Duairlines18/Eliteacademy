'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {installWorkoutUI}=require('./founder-workout-fixture.cjs');
(async()=>{
  const browsers=process.env.FOUNDER_CHROMIUM_PATH?[chromium]:[chromium,webkit];
  for(const engine of browsers){
    const browser=await engine.launch({executablePath:engine===chromium?process.env.FOUNDER_CHROMIUM_PATH:undefined});
    try{
      for(const width of [390,1440]){
        const page=await browser.newPage({viewport:{width,height:900}});
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.setContent('<div id="hub-root"><div id="test"></div></div>');
        await page.addStyleTag({content:'html,body{margin:0}.hub-wrap{width:min(68rem,calc(100% - 2rem));margin-inline:auto}.hub-main{padding:2rem 0}.hub-shell{min-height:100vh}'});
        await page.addStyleTag({path:'hub-delivery/performance-hub.css'});
        await page.addStyleTag({path:'hub-delivery/founder-review.css'});
        await page.addStyleTag({path:'hub-delivery/weekly-checkins.css'});
        for(const name of ['delivery','weekly-checkins','premium-v2','performance-hub','founder-parent-400m-preview','founder-review']){
          await page.addScriptTag({path:'hub-delivery/'+name+'.js'});
        }
        await installWorkoutUI(page);
        await page.evaluate(async()=>{
          const subjects=['private-athlete','parent-athlete','school-athlete','school-coach','sports-director','parent-athlete','parent-athlete'].map((role,i)=>({
            key:String(i),role,label:'Fixture '+i,...(i>=2&&i<5?{school:'Fixture School'}:{})
          }));
          window.calls=[];
          await DuFounderReview.mount({host:document.querySelector('#test'),current:()=>true,signOut:()=>{},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
            shared:{workoutUI:window.fixtureWorkoutUI,normalize:s=>s.id.startsWith('published-')?{sections:[{title:'My Du Airlines Warm-Up',order:0,items:[{title:'Fixture lateral pogos',type:'exercise',dosage:'1–2 × 10/side',videoId:'z7CrMdew4GM',key:'pogo'}]},{title:'Main session',order:1,items:[{title:'Fixture hip rotation',type:'exercise',dosage:'6/side',key:'hip'}]},{title:'After Training',order:2,items:[{title:'Recovery '+s.id,type:'exercise',dosage:'30 sec',key:'recovery'}]},{title:'Athletic Challenge',order:3,items:[{title:'Challenge '+s.id,type:'instruction',key:'challenge'}]}]}:s.id==='volleyball'?{sections:[{title:'Before you start',order:-1,items:[{title:'Stop painful exercise.',type:'instruction',key:'note'}]},{title:'My Du Airlines Warm-Up',order:0,items:[{title:'Fixture ankle rock',type:'exercise',dosage:'8/side',videoId:'abcdefghijk',key:'ankle'}]},{title:'Main session',order:1,items:[{title:'Fixture hip rotation',type:'exercise',dosage:'6/side',key:'hip'}]}]}:({sections:[{title:'My Warm-Up',order:0,items:[{title:'Fixture ankle rock',dosage:'8/side',description:'Keep the heel down.',videoId:'abcdefghijk',key:'ankle'},{title:'Fixture hip rotation',dosage:'6/side',description:'Move slowly.',key:'hip'}]}]}),standardHtml:'',routinesHtml:'<section class="hub-premium-routines"><h2>My Routines</h2><a href="#/hub/routines">Open routines</a></section>',focusHtml:value=>value?'<div class="hub-parent-week-focus">'+value+'</div>':'',trainingSessions:p=>p.sessions,assignedRoutines:()=>[]},
            request:async message=>{
              window.calls.push(message);
              if(message.action==='founder-list')return {readOnly:true,subjects};
              if(message.action!=='founder-review')throw Error('Unexpected write');
              if(message.key==='5')return {readOnly:true,role:'parent-athlete',experience:{readOnly:true,contentStatus:'published',programme:{week:3,totalWeeks:8,sport:'Football',title:'John — Football Development',weeklyObjective:'Redundant weekly focus',sessions:[{id:'volleyball',title:'Day 1 — Movement',day:'Day 1',requirement:'Mandatory',watch:'Stop painful exercise.',athleteNote:'Stop painful exercise.',prescriptions:[{sectionTitle:'My Du Airlines Warm-Up'}]}]},athlete:{assessments:[{metric:'standing_vertical',value:20,unit:'in',date:'2026-09-21',baseline:18}]},exercises:[],toolkits:[]}};
              if(message.key==='6')return {readOnly:true,role:'parent-athlete',experience:{readOnly:true,contentStatus:'published',programme:{week:14,totalWeeks:16,sport:'Volleyball',title:'Andria Torres — Volleyball Development',sessions:[0,1,2].map(i=>({id:'published-'+i,title:'Published day '+i,day:'Day '+(i+1)}))},athlete:{assessments:[{metric:'three_step_vertical',value:18,baseline:16,unit:'in',date:'2026-12-20'}]},exercises:[],toolkits:[]}};
              return {readOnly:true,role:subjects[Number(message.key)].role,experience:{
                readOnly:true,contentStatus:'published',programme:{week:1,totalWeeks:1,title:'Fixture programme',sessions:[{id:'test',title:'Published day',day:'Day 1'}]},
                exercises:[],toolkits:[],attendance:[],roster:[],assignedCoaches:[],schoolBrandContext:subjects[Number(message.key)].school?{id:'3e456205-257e-4954-a5cd-1eb163599bb3'}:undefined
              }};
            }});
        });
        await page.getByRole('heading',{name:'Founder Review Centre'}).waitFor();
        assert.equal(await page.locator('.founder-role-tile').count(),5);
        const toolkit=page.getByRole('link',{name:/Digital Coaching Toolkits/});
        assert.equal(await toolkit.getAttribute('href'),'/hub/specialist-toolkits/');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.equal(await page.locator('.founder-stats strong').first().textContent(),'7');
        const labels=['Private Athletes','Parent-managed Athletes','School Athletes','School Coaches','Sports Directors'];
        const roles=['private','parent','school','coach','director'];
        for(let i=0;i<labels.length;i++){
          await page.getByRole('button',{name:labels[i],exact:true}).click();
          if(i>=2)await page.getByRole('button',{name:'Fixture School'}).click();
          await page.getByRole('button',{name:'Fixture '+i}).click();
          await page.locator('.ph-hub[data-role="'+roles[i]+'"]').waitFor();
          assert.equal(await page.locator('.founder-centre .hub-shell').count(),1);
          assert.equal(await page.evaluate(()=>{const frame=document.querySelector('.founder-content>.hub-shell');return Math.abs(frame.getBoundingClientRect().width-document.documentElement.clientWidth)<2;}),true,'role shell spans the viewport');
          if(i>=2){
            assert.equal(await page.locator('.du-school-identity').count(),1);
            assert.equal(await page.locator('.du-school-identity').evaluate(el=>{const template=document.createElement('template');template.innerHTML=DuPremiumV2.schoolBanner(DuPremiumV2.schoolBrand({id:'3e456205-257e-4954-a5cd-1eb163599bb3'}));return el.isEqualNode(template.content.firstElementChild);}),true,'exact shared crest and banner');
          }
          const workout=page.locator('a[href="#/hub/session/test"]').first();
          await workout.click();
          await page.getByText('Quick View · read-only').waitFor();
          // Compare identical prescriptions through the real private and parent sheet renderers
          // and the actual founder preview. The only allowed differences here are role controls.
          if(i<2){
            const parity=await page.evaluate(()=>{
              const sections=[{title:'My Warm-Up',order:0,items:[
                {title:'Fixture ankle rock',dosage:'8/side',description:'Keep the heel down.',videoId:'abcdefghijk',key:'ankle'},
                {title:'Fixture hip rotation',dosage:'6/side',description:'Move slowly.',key:'hip'}
              ]}];
              const day={id:'test',title:'Published day',day:'Day 1'};
              const signature=sheet=>{
                const copy=sheet.cloneNode(true);
                for(const el of copy.querySelectorAll('[data-completion-toggle],[data-athlete-copy],[data-athlete-copy-status]'))el.remove();
                for(const el of [copy,...copy.querySelectorAll('[class]')]){
                  el.classList.remove('hub-parent-quick-view','hub-parent-quick-row','has-completion');
                  if(!el.className)el.removeAttribute('class');
                }
                return copy.innerHTML;
              };
              const sheet=html=>{const div=document.createElement('div');div.innerHTML=html;return div.firstElementChild;};
              const baseline=sheet(window.fixtureWorkoutUI.privateSheet(sections,day));
              const parent=sheet(window.fixtureWorkoutUI.parentSheet(sections,day));
              const founder=document.querySelector('.hub-athlete-one-sheet');
              return {sameParent:signature(baseline)===signature(parent),sameFounder:signature(baseline)===signature(founder),
                parentCompletion:parent.querySelectorAll('[data-completion-toggle]').length,
                founderCompletion:founder.querySelectorAll('[data-completion-toggle]').length};
            });
            assert.deepEqual(parity,{sameParent:true,sameFounder:true,parentCompletion:2,founderCompletion:0},'identical shared workout layout and content with only authorized completion controls');
          }
          const disclosure=page.locator('.hub-compact-movement-details').first();
          assert.equal(await disclosure.getAttribute('open'),null);
          assert.equal(await disclosure.getByText('Keep the heel down.',{exact:false}).isVisible(),false);
          await disclosure.locator('summary').click();
          await disclosure.getByText('Keep the heel down.',{exact:false}).waitFor();
          await disclosure.locator('[data-athlete-inline-play]').click();
          assert.equal(await disclosure.locator('iframe').count(),1);
          await disclosure.locator('summary').click();
          await disclosure.locator('iframe').waitFor({state:'detached'});
          assert.equal(await page.locator('[data-completion-toggle]').count(),0);
          await page.getByRole('button',{name:'Present workout',exact:true}).click();
          const modal=page.getByRole('dialog');await modal.waitFor();
          await modal.getByRole('heading',{name:'Fixture ankle rock'}).waitFor();
          assert.equal(await modal.locator('[data-presentation-complete]').count(),0);
          await modal.getByRole('button',{name:'Next'}).click();
          await modal.getByRole('heading',{name:'Fixture hip rotation'}).waitFor();
          assert.equal(await modal.getByRole('button',{name:'Next'}).isDisabled(),true);
          await modal.getByRole('button',{name:'Previous'}).click();
          await modal.getByRole('heading',{name:'Fixture ankle rock'}).waitFor();
          await modal.getByRole('button',{name:'Play demo'}).click();
          assert.equal(await modal.locator('iframe').count(),1);
          await modal.getByRole('button',{name:'Close'}).click();
          await modal.waitFor({state:'detached'});
          await page.getByRole('link',{name:/Back to My Week/}).click();
          // Director dashboards deliberately expose session links rather than presentation actions.
          if(roles[i]!=='director'){
            await page.getByRole('button',{name:'Present workout',exact:true}).click();
            await page.getByRole('dialog').waitFor();
            await page.getByRole('dialog').getByRole('button',{name:'Close'}).click();
            await page.getByRole('dialog').waitFor({state:'detached'});
          }else assert.equal(await page.getByRole('button',{name:'Present workout',exact:true}).count(),0);
          assert.equal(await page.evaluate(()=>location.hash),'');
          await page.getByRole('button',{name:'Founder Review',exact:true}).click();
        }
        await page.getByRole('button',{name:'Parent-managed Athletes',exact:true}).click();
        await page.getByRole('button',{name:'Fixture 5',exact:true}).click();
        const refined=page.locator('.ph-hub[data-parent-refined="true"]');await refined.waitFor();
        assert.equal(await refined.locator('.ph-weeks > *').count(),3);
        assert.equal(await refined.locator('.ph-weeks [aria-current]').textContent(),'W3');
        assert.equal(await refined.locator('.ph-week-unavailable').count(),2);
        assert.equal(await refined.getByText('Mandatory',{exact:true}).count(),0);
        assert.equal(await page.getByText('Redundant weekly focus',{exact:true}).count(),0);
        await refined.getByRole('heading',{name:'My Progress'}).waitFor();
        await refined.locator('.qa14-progress-tiles').getByText('+11.1%',{exact:true}).waitFor();
        await refined.getByText('View full progression',{exact:true}).click();
        await refined.getByText('Now: 20 in',{exact:true}).waitFor();
        assert.equal(await refined.locator('.qa14-progress-metric').count(),1);
        assert.equal(await refined.getByText('Awaiting recorded assessment',{exact:true}).count(),0);
        await refined.getByRole('link',{name:'Quick View',exact:true}).click();
        const guidance=page.locator('.hub-parent-guidance');
        assert.equal(await guidance.count(),1);
        assert.equal(await guidance.getByText('Stop painful exercise.').isVisible(),false);
        await guidance.locator('summary').click();
        await guidance.getByText('Stop painful exercise.',{exact:true}).waitFor();assert.equal(await guidance.getByText('Stop painful exercise.',{exact:true}).count(),1,'saved and inline guidance is rendered once');
        await page.getByRole('heading',{name:'My Warm-Up',exact:true}).waitFor();
        await page.getByRole('button',{name:'Present workout',exact:true}).click();
        const modal=page.getByRole('dialog');await modal.getByRole('heading',{name:'Fixture ankle rock'}).waitFor();
        assert.equal(await modal.locator('[data-presentation-complete]').count(),0);
        assert.equal(await modal.getByRole('heading',{name:'Stop painful exercise.'}).count(),0);
        await modal.getByRole('button',{name:'Next'}).click();
        await modal.getByRole('heading',{name:'Fixture hip rotation'}).waitFor();
        assert.equal(await modal.getByRole('button',{name:'Next'}).isDisabled(),true);
        await modal.getByRole('button',{name:'Close'}).click();
        await page.getByRole('link',{name:/Back to My Week/}).click();
        await refined.getByRole('link',{name:'My Warm-Up',exact:true}).click();
        await page.getByRole('heading',{name:'Fixture ankle rock'}).count();
        assert.equal(await page.locator('.hub-athlete-one-sheet').getByText('Fixture hip rotation',{exact:true}).count(),0);
        assert.equal(await page.locator('.hub-athlete-one-sheet').getByText('Fixture ankle rock',{exact:true}).count(),1);
        assert.deepEqual(errors,[]);
        assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.action==='founder-review').length),6);
        // Published parent review uses the live renderer, not the candidate or legacy progress list.
        await page.getByRole('button',{name:'Founder Review',exact:true}).click();
        await page.getByRole('button',{name:'Parent-managed Athletes',exact:true}).click();
        await page.getByRole('button',{name:'Fixture 6',exact:true}).click();
        await page.locator('[data-live-week14="true"]').waitFor();
        assert.equal(await page.locator('[data-qa-day-support], [data-qa-checkin], .ph-assessment-row').count(),0);
        await page.locator('.qa14-progress-tiles').getByText('+12.5%',{exact:true}).waitFor();
        await page.getByText('View full progression',{exact:true}).click();
        await page.getByText('Started: 16 in',{exact:true}).waitFor();
        await page.getByRole('button',{name:'Day 2',exact:true}).click();
        await page.getByText('After Training',{exact:true}).click();
        await page.getByText('Recovery published-1',{exact:false}).waitFor();
        await page.getByRole('link',{name:'Quick View',exact:true}).click();
        await page.getByText('Quick View · read-only').waitFor();
        await page.getByText('Fixture lateral pogos',{exact:true}).first().waitFor();
        assert.equal(await page.locator('[data-completion-toggle]').count(),0);
        await page.getByRole('link',{name:'← Back to My Week',exact:true}).click();
        await page.getByRole('link',{name:'Open check-in',exact:true}).click();
        await page.getByText('Read-only founder preview. Athlete feedback and completion history are not accessed or changed here.').waitFor();
        const previewCalls=await page.evaluate(()=>window.calls.length);
        const publishedCheckin=page.locator('[data-wc-preview]');
        for(const [name,value] of Object.entries({completion:'all',challenge:'right',recovery:'good',duration:'30to45',enjoyment:'yes',favorite:'jumping'}))await publishedCheckin.locator('[name="'+name+'"][value="'+value+'"]').check();
        await publishedCheckin.getByRole('button',{name:'Preview check-in'}).click();
        await publishedCheckin.getByText('Preview complete. No feedback was sent or saved.').waitFor();
        assert.equal(await page.evaluate(()=>window.calls.length),previewCalls);
        assert.equal(await page.evaluate(()=>location.hash),'');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        // Private-athlete landing uses the same authorized read-only renderer, not a role mutation.
        await page.evaluate(async()=>{
          const assert=(value,message)=>{if(!value)throw Error(message);};
          const user={id:'fixture-qa',email:'qa.preview@example.test'};
          const other={id:'fixture-other',email:'athlete@example.test'};
          const parent={key:'parent-approved',role:'parent-athlete',label:'Andria Fixture'};
          const subjects=[{key:'private-approved',role:'private-athlete',label:'Private Fixture'},parent];
          let active=user, authChanged, calls=[];
          const auth={getSession:async()=>({data:{session:{user:active}}}),onAuthStateChange:fn=>{authChanged=fn;return {data:{subscription:{unsubscribe(){}}}};}};
          const current=()=>true;
          const request=async message=>{
            calls.push(message);
            if(message.action==='founder-list')return {readOnly:true,subjects};
            if(message.action!=='founder-review'||message.key!==parent.key)throw Error('Unexpected review or mutation');
            return {readOnly:true,role:'parent-athlete',experience:{readOnly:true,contentStatus:'published',previewCandidate:true,programme:{week:13,totalWeeks:13,sport:'Volleyball',sessions:[1,2,3].map(i=>({id:'test-'+i,title:'Movement '+i,day:'Day '+i}))},athlete:{assessments:[{metric:'standing_vertical',value:18,baseline:16,unit:'in',date:'2026-10-29'}]},exercises:[],toolkits:[]}};
          };
          active=other;
          assert(await DuFounderReview.qaDefault({auth,request,current})===null&&calls.length===0,'ordinary account never requests founder data');
          active=user;
          assert(await DuFounderReview.qaDefault({auth,request:async()=>{throw Error('Denied');},current})===null,'unapproved QA identity denied');
          assert(await DuFounderReview.qaDefault({auth,request:async()=>({readOnly:true,subjects:[subjects[0]]}),current})===null,'missing approved parent fails closed');
          assert(await DuFounderReview.qaDefault({auth,request:async()=>({readOnly:true,subjects:[parent,{...parent,key:'other'}]}),current})===null,'ambiguous parent fails closed');
          assert(await DuFounderReview.qaDefault({auth,request:async()=>{active=other;return {readOnly:true,subjects};},current})===null,'account switch during lookup fails closed');
          active=user;
          const initialPreview=await DuFounderReview.qaDefault({auth,request,current});
          assert(initialPreview?.subject.key===parent.key,'authorized Andria selected');
          await DuFounderReview.mount({host:document.querySelector('#test'),current,auth,request,signOut:()=>{},initialPreview,
            shared:{workoutUI:window.fixtureWorkoutUI,normalize:(s,exercises)=>({sections:Array.from(new Set(s.prescriptions.map(rx=>rx.sectionTitle))).map((title,order)=>({title,order,items:s.prescriptions.filter(rx=>rx.sectionTitle===title).map((rx,i)=>({title:exercises.find(ex=>ex.code===rx.exerciseCode)?.title||rx.exerciseCode,type:'exercise',code:rx.exerciseCode,dosage:rx.dosage,rest:rx.rest,description:exercises.find(ex=>ex.code===rx.exerciseCode)?.description,videoUrl:exercises.find(ex=>ex.code===rx.exerciseCode)?.videoUrl,key:order+':'+i}))}))}),standardHtml:'',routinesHtml:'',focusHtml:()=>'',trainingSessions:p=>p.sessions,assignedRoutines:()=>[]}});
          window.qaCalls=calls;window.qaAuthChange=()=>authChanged('SIGNED_IN',{user:other,expires_at:Math.floor(Date.now()/1000)+3600});
        });
        await page.locator('.ph-hub[data-parent-refined="true"]').waitFor();
        await page.getByRole('heading',{name:'Hi, Andria Fixture'}).waitFor();
        await page.getByRole('heading',{name:'My Progress',exact:true}).waitFor();
        const checkin=page.locator('[data-qa-checkin]');
        await checkin.getByRole('heading',{name:'Athlete check-in'}).waitFor();
        assert.equal(await page.evaluate(()=>Boolean(document.querySelector('[data-qa-checkin]').compareDocumentPosition(document.querySelector('.qa14-progress'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
        await checkin.getByText('Open check-in',{exact:true}).click();
        for(const [name,value] of [['body','pain'],['effort','right'],['duration','30to45'],['enjoyment','yes'],['favorite','jumping']])await checkin.locator('input[name="'+name+'"][value="'+value+'"] + span').click();
        await checkin.getByText('Stop painful exercise and tell your parent or guardian and Coach Du. Use the existing safety reporting process.',{exact:true}).waitFor();
        await checkin.getByRole('button',{name:'Preview check-in'}).click();
        await checkin.getByText('Preview complete. No feedback was sent or saved.',{exact:true}).waitFor();
        await page.locator('.qa14-progress-tiles').getByText('+12.5%',{exact:true}).waitFor();
        await page.getByText('View full progression',{exact:true}).click();
        await page.getByText('Started: 16 in',{exact:true}).waitFor();
        await page.getByText('Now: 18 in',{exact:true}).waitFor();
        assert.equal(await page.locator('.qa14-progress-metric').count(),3);
        assert.equal(await page.getByText('Training guidance',{exact:true}).count(),0);
        await page.getByRole('heading',{name:'My Routines',exact:true}).waitFor();
        assert.equal(await page.locator('[data-qa-day-support]').count(),1);
        assert.equal(await page.getByRole('button',{name:'After Training · 5 min',exact:true}).count(),1);
        await page.getByText('My Athletic Challenge · The Landing Challenge',{exact:true}).waitFor();
        await page.getByRole('button',{name:'Day 2',exact:true}).click();
        await page.getByText('My Athletic Challenge · The Quick Feet Challenge',{exact:true}).waitFor();
        await page.getByRole('button',{name:'After Training · 5 min',exact:true}).click();
        await page.getByRole('heading',{name:'After Training',exact:true}).first().waitFor();
        assert.equal(await page.getByText('Coach guidance',{exact:true}).count(),0);
        await page.getByText('Shoulder Airplane',{exact:true}).first().waitFor();
        await page.getByRole('link',{name:'← Back to My Week',exact:true}).click();
        await page.getByText('My Athletic Challenge · The Quick Feet Challenge',{exact:true}).waitFor();
        await page.getByRole('button',{name:'My Warm-Up · 11 min',exact:true}).click();
        await page.getByRole('heading',{name:'My Warm-Up',exact:true}).first().waitFor();
        await page.getByText('Ankle Rock',{exact:true}).first().waitFor();
        await page.getByRole('link',{name:'← Back to My Week',exact:true}).click();
        await page.getByRole('button',{name:'Day 3',exact:true}).click();
        await page.getByText('My Athletic Challenge · The Explosive Jump Challenge',{exact:true}).waitFor();
        assert.equal(await page.locator('[data-qa-day-support]').count(),1);
        assert.equal(await page.locator('.ph-weeks > *').count(),3);
        assert.equal(await page.locator('[data-completion-toggle]').count(),0);
        assert.deepEqual(await page.evaluate(()=>window.qaCalls.map(x=>x.action)),['founder-list','founder-review']);
        await page.getByRole('button',{name:'Founder Review',exact:true}).click();
        await page.getByRole('heading',{name:'Founder Review Centre'}).waitFor();
        await page.evaluate(()=>window.qaAuthChange());
        await page.getByRole('heading',{name:'Review unavailable'}).waitFor();
        assert.equal(await page.locator('.ph-hub').count(),0);
        assert.deepEqual(errors,[]);
        // Real parent dashboard renderer: no Founder Review shell or preview mutation handlers.
        await page.evaluate(()=>{
          document.body.innerHTML='<div id="hub-root"><div class="hub-shell" data-athlete-theme="private"><div class="hub-main"><div class="hub-wrap"><div class="ph-hub"></div><section class="hub-premium-standard"><h2>Weekly Standard</h2></section><section class="hub-premium-routines"><h2>Routines</h2><a href="#/hub/routines">Open</a></section><div class="hub-field-links"><a href="#/hub/feedback">Feedback</a></div></div></div></div></div>';
          const host=document.querySelector('.ph-hub'),sessions=['Move Strong','Move Fast','Move Explosive'].map((title,i)=>({id:'real-'+i,title,duration:'44 min'}));
          DuPerformanceHub.mount(host,{role:'parent',programme:{title:'Synthetic John — Athletics Development',sport:'Athletics',week:7,totalWeeks:12},sessions,weeks:[{number:7,current:true}],assessments:[{metric:'three_step_vertical',value:18,baseline:16,unit:'in',date:'2026-12-20'}],greeting:'Hi, Athlete',canCopy:false,toolkits:[]},{present:()=>{},feedbackForm:()=>'',daySections:s=>[{title:'My Du Airlines Warm-Up',items:[{title:'Warm-up '+s.id,dosage:'8 reps'}]},{title:'After Training',items:[{title:'Recovery '+s.id,dosage:'30 sec'}]},{title:'Athletic challenge',items:[{title:'Challenge '+s.id}]}]});
          const standard=document.querySelector('.hub-premium-standard'),routines=document.querySelector('.hub-premium-routines'),intro=host.querySelector('.hub-athlete-compact-intro');intro.after(standard);standard.after(routines);DuPerformanceHub.finishSaintsCoach(host);
        });
        await page.locator('[data-live-week14="true"]').waitFor();
        assert.equal(await page.getByRole('link',{name:'Open check-in',exact:true}).getAttribute('href'),'#/hub/feedback');
        assert.equal(await page.locator('[data-founder-shared-preview]').count(),0);
        await page.locator('.qa14-progress-tiles').getByText('+12.5%',{exact:true}).waitFor();
        await page.getByText('View full progression',{exact:true}).click();
        await page.getByText('Started: 16 in',{exact:true}).waitFor();
        await page.getByRole('button',{name:'Day 2',exact:true}).click();
        await page.getByText('After Training',{exact:true}).click();
        await page.getByText('Recovery real-1',{exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(engine.name()+' '+width+'px: five role views and reusable parent architecture across sports and weeks passed');
      }
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
