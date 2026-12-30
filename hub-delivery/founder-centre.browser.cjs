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
        await page.setContent('<div id="test"></div>');
        await page.addStyleTag({path:'hub-delivery/founder-review.css'});
        for(const name of ['delivery','performance-hub','founder-parent-400m-preview','founder-review']){
          await page.addScriptTag({path:'hub-delivery/'+name+'.js'});
        }
        await installWorkoutUI(page);
        await page.evaluate(async()=>{
          const subjects=['private-athlete','parent-athlete','school-athlete','school-coach','sports-director'].map((role,i)=>({
            key:String(i),role,label:'Fixture '+i,...(i>=2?{school:'Fixture School'}:{})
          }));
          window.calls=[];
          await DuFounderReview.mount({host:document.querySelector('#test'),current:()=>true,signOut:()=>{},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
            shared:{workoutUI:window.fixtureWorkoutUI,normalize:()=>({sections:[{title:'My Warm-Up',order:0,items:[{title:'Fixture ankle rock',dosage:'8/side',description:'Keep the heel down.',videoId:'abcdefghijk',key:'ankle'},{title:'Fixture hip rotation',dosage:'6/side',description:'Move slowly.',key:'hip'}]}]}),standardHtml:'',routinesHtml:'',focusHtml:()=>'',trainingSessions:p=>p.sessions,assignedRoutines:()=>[]},
            request:async message=>{
              window.calls.push(message);
              if(message.action==='founder-list')return {readOnly:true,subjects};
              if(message.action!=='founder-review')throw Error('Unexpected write');
              return {readOnly:true,role:subjects[Number(message.key)].role,experience:{
                readOnly:true,contentStatus:'published',programme:{week:1,totalWeeks:1,title:'Fixture programme',sessions:[{id:'test',title:'Published day',day:'Day 1'}]},
                exercises:[],toolkits:[],attendance:[],roster:[],assignedCoaches:[]
              }};
            }});
        });
        await page.getByRole('heading',{name:'Founder Review Centre'}).waitFor();
        assert.equal(await page.locator('.founder-role-tile').count(),5);
        const toolkit=page.getByRole('link',{name:/Digital Coaching Toolkits/});
        assert.equal(await toolkit.getAttribute('href'),'/hub/specialist-toolkits/');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.equal(await page.locator('.founder-stats strong').first().textContent(),'5');
        const labels=['Private Athletes','Parent-managed Athletes','School Athletes','School Coaches','Sports Directors'];
        const roles=['private','parent','school','coach','director'];
        for(let i=0;i<labels.length;i++){
          await page.getByRole('button',{name:labels[i],exact:true}).click();
          if(i>=2)await page.getByRole('button',{name:'Fixture School'}).click();
          await page.getByRole('button',{name:'Fixture '+i}).click();
          await page.locator('.ph-hub[data-role="'+roles[i]+'"]').waitFor();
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
        assert.deepEqual(errors,[]);
        assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.action==='founder-review').length),5);
        await page.close();
        console.log(engine.name()+' '+width+'px: five synthetic role views and workout navigation passed');
      }
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
