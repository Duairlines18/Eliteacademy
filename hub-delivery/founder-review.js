(function(root){
  'use strict';
  const roles={
    'private-athlete':['Private Athletes','private'],
    'parent-athlete':['Parent-managed Athletes','parent'],
    'school-athlete':['School Athletes','school'],
    'school-coach':['School Coaches','coach'],
    'sports-director':['Sports Directors','director']
  };
  // Local email filtering is not authorization: founder-list validates the exact
  // configured authenticated user and returns only explicitly approved subjects.
  async function qaDefault({auth,request,current}){
    try{
      const first=await auth.getSession(),user=first.data?.session?.user;
      if(first.error||!current()||!user?.id||user.email?.toLowerCase().split('@')[0]!=='qa.preview')return null;
      const list=await request({action:'founder-list'});
      if(!current()||list?.readOnly!==true||!Array.isArray(list.subjects))return null;
      const parents=list.subjects.filter(s=>s?.role==='parent-athlete'&&typeof s.key==='string'&&/^Andria(?:\s|$)/i.test(String(s.label||'').trim()));
      if(parents.length!==1)return null;
      const second=await auth.getSession();
      if(second.error||!current()||second.data?.session?.user?.id!==user.id)return null;
      return {userId:user.id,subjects:list.subjects,subject:parents[0]};
    }catch{return null;}
  }
  async function mount({host,request,requestToolkit,current,signOut,auth,shared,initialPreview}){
    let revision=0, subjects=[];
    const node=(tag,label)=>{const el=document.createElement(tag);if(label)el.textContent=label;return el;};
    const button=(label,action)=>{const el=node('button',label);el.type='button';el.onclick=action;return el;};
    const shell=node('main');shell.className='founder-centre';
    const bar=node('header');bar.className='founder-bar';
    const content=node('section');content.className='founder-content';
    const homeButton=button('Founder Review',load);
    bar.append(homeButton,node('small','Read-only'),button('Sign out',signOut));
    shell.append(bar,content);host.replaceChildren(shell);
    const alive=id=>id===revision&&shell.isConnected&&current();
    function clear(){
      revision++;
      content.replaceChildren();delete shell.dataset.experienceOpen;
      return revision;
    }
    async function load(){
      const id=clear();subjects=[];
      content.append(node('p','Loading experiences…'));
      try{
        const list=await request({action:'founder-list'});
        if(!alive(id))return;
        if(list?.readOnly!==true||!Array.isArray(list.subjects))throw Error();
        subjects=list.subjects;home();
      }catch{if(alive(id))unavailable();}
    }
    function unavailable(){clear();content.append(node('h1','Review unavailable'),button('Try again',load));}
    function home(){
      clear();
      const intro=node('section');intro.className='founder-intro';
      intro.append(node('small','DU AIRLINES ELITE ACADEMY'),node('h1','Founder Review Centre'),node('h2','Welcome, Coach Du.'),node('p','Build once. Configure. Publish. Review. Scale.'));
      const stats=node('div');stats.className='founder-stats';
      for(const [value,label] of [[subjects.length,'Authorized experiences'],[new Set(subjects.map(s=>s.role).filter(r=>roles[r])).size,'Active user roles']]){
        const stat=node('div');stat.append(node('strong',String(value)),node('span',label));stats.append(stat);
      }
      intro.append(stats);content.append(intro);
      const heading=node('h2','Product experience');heading.className='founder-section-title';content.append(heading,node('p','Review published programmes from each authorized perspective.'));
      const grid=node('div');grid.className='founder-role-grid';
      const descriptions={'private-athlete':'Individual coaching delivery','parent-athlete':'Parent-managed development','school-athlete':'Institutional athlete experience','school-coach':'Coaching delivery and oversight','sports-director':'Institutional oversight'};
      for(const [role,[label]] of Object.entries(roles)){
        const tile=button('',()=>select(role));tile.className='founder-role-tile';tile.setAttribute('aria-label',label);
        const count=subjects.filter(s=>s.role===role).length;
        const top=node('span');top.className='founder-tile-top';top.append(node('span',String(count).padStart(2,'0')),node('span','↗'));
        tile.append(top,node('strong',label),node('span',descriptions[role]));grid.append(tile);
      }
      content.append(grid);
      const libraryTitle=node('h2','Coaching intellectual property');libraryTitle.className='founder-section-title';
      const library=node('a');library.className='founder-library';library.href='/hub/specialist-toolkits/';
      const copy=node('div');copy.append(node('small','RESTRICTED FOUNDER PREVIEW'),node('strong','Digital Coaching Toolkits'),node('span','Review athlete and coach editions, draft material and published coaching education.'));
      library.append(copy,node('span','↗'));content.append(libraryTitle,library);
      // Standalone product acceptance, never contingent on a published school assignment.
      if(typeof requestToolkit==='function'){
        const id=revision;
        const candidate=node('section');candidate.className='founder-library';candidate.dataset.plyoCandidate='true';
        const copy=node('div');copy.append(node('small','FOUNDER-ONLY · PRODUCT ACCEPTANCE'),node('strong','Plyometrics & Explosive Power · V1.0'),node('span','Review the approved education and existing exercise video links. No customer publication or assignment changes.'));
        const controls=node('div'),message=node('p');message.setAttribute('role','status');
        const lessonHost=node('div');lessonHost.className='ph-hub';lessonHost.dataset.founderToolkitTheme='true';
        const launches=[];
        for(const editionRole of ['coach','athlete']){
          const launch=button(editionRole==='coach'?'Review coach edition':'Review athlete edition',async()=>{
            if(!alive(id))return;launches.forEach(b=>b.disabled=true);message.textContent='Loading authorised candidate…';
            try{
              const response=await requestToolkit({action:'plyometrics_candidate',role:editionRole});
              if(!alive(id))return;
              const event=response?.event;
              if(response?.draftPreview!==true||response.version!=='1.0.0'||response.role!==editionRole||event?.role!==editionRole||event.id!=='PLYO'||event.plyoVersion!=='1.0.0')throw Error();
              if(!root.DuPerformanceHub?.openAssignedLesson)throw Error();
              root.DuPerformanceHub.openAssignedLesson(lessonHost,event,editionRole,6,launch);
              message.textContent='Founder only · V1.0 candidate · existing customer publications unchanged.';
            }catch{if(alive(id))message.textContent='Candidate unavailable. Published programmes remain unchanged.';}
            finally{if(alive(id))launches.forEach(b=>b.disabled=false);}
          });
          launch.className='hub-button';launches.push(launch);controls.append(launch);
        }
        copy.append(controls,message,lessonHost);candidate.append(copy);content.append(candidate);
      }
      if(typeof requestToolkit==='function'){
        const id=revision;
        const candidate=node('section');candidate.className='founder-library';candidate.dataset.sprintCandidate='true';
        const copy=node('div');copy.append(node('small','FOUNDER-ONLY · PRODUCT ACCEPTANCE'),node('strong','Master the Art of the 100m · V2.2.5'),node('span','Review the approved education and existing exercise video links. No customer publication or assignment changes.'));
        const controls=node('div'),message=node('p');message.setAttribute('role','status');
        const lessonHost=node('div');lessonHost.className='ph-hub';lessonHost.dataset.founderToolkitTheme='true';
        const launches=[];
        for(const editionRole of ['coach','athlete']){
          const launch=button(editionRole==='coach'?'Review coach edition':'Review athlete edition',async()=>{
            if(!alive(id))return;launches.forEach(b=>b.disabled=true);message.textContent='Loading authorised candidate…';
            try{
              const response=await requestToolkit({action:'sprint_candidate',role:editionRole});
              if(!alive(id))return;
              const event=response?.event;
              if(response?.draftPreview!==true||response.version!=='2.2.5'||response.role!==editionRole||event?.role!==editionRole||event.id!=='100'||event.sprintVersion!=='2.2.5')throw Error();
              if(!root.DuPerformanceHub?.openAssignedLesson)throw Error();
              root.DuPerformanceHub.openAssignedLesson(lessonHost,event,editionRole,6,launch);
              message.textContent='Founder only · V2.2.5 candidate · existing customer publications unchanged.';
            }catch{if(alive(id))message.textContent='Candidate unavailable. Published programmes remain unchanged.';}
            finally{if(alive(id))launches.forEach(b=>b.disabled=false);}
          });
          launch.className='hub-button';launches.push(launch);controls.append(launch);
        }
        copy.append(controls,message,lessonHost);candidate.append(copy);content.append(candidate);
      }
      // Separate private acceptance cards; existing customer editions and legacy QA launchers are unchanged.
      if(typeof requestToolkit==='function'){
        const id=revision;
        for(const [eventId,title,version] of [['100','Master the Art of the 100m','2.2.7'],['200','Master the Art of the 200m','1.0.2'],['LJ','Master the Art of Long Jump','2.2.2'],['TJ','Master the Art of Triple Jump','2.2.2']]){
          const candidate=node('section');candidate.className='founder-library';candidate.dataset.refinedCandidate=eventId;
          const copy=node('div');copy.append(node('small','FOUNDER-ONLY · REFINED EDUCATION'),node('strong',title+' · V'+version),node('span','Refined expandable educational guides. Existing customer publications unchanged.'));
          const controls=node('div'),message=node('p');message.setAttribute('role','status');
          const lessonHost=node('div');lessonHost.className='ph-hub';lessonHost.dataset.founderToolkitTheme='true';
          const launches=[];
          for(const editionRole of ['coach','athlete']){
            const launch=button(editionRole==='coach'?'Review coach edition':'Review athlete edition',async()=>{
              if(!alive(id))return;launches.forEach(b=>b.disabled=true);message.textContent='Loading authorised candidate…';
              try{
                const response=await requestToolkit({action:'refined_candidate',event:eventId,role:editionRole});
                if(!alive(id))return;
                const event=response?.event;
                if(response?.draftPreview!==true||response.version!==version||response.role!==editionRole||event?.role!==editionRole||event.id!==eventId||event.refinedVersion!==version||event.learningGuidesVersion!==version)throw Error();
                if(!root.DuPerformanceHub?.openAssignedLesson)throw Error();
                root.DuPerformanceHub.openAssignedLesson(lessonHost,event,editionRole,6,launch);
                message.textContent='Founder only · V'+version+' · existing customer publications unchanged.';
              }catch{if(alive(id))message.textContent='Candidate unavailable. Published programmes remain unchanged.';}
              finally{if(alive(id))launches.forEach(b=>b.disabled=false);}
            });
            launch.className='hub-button';launches.push(launch);controls.append(launch);
          }
          copy.append(controls,message,lessonHost);candidate.append(copy);content.append(candidate);
        }
      }
      const studio=node('a');studio.className='founder-library founder-studio';studio.href='/hub/specialist-toolkits/editor/';
      const studioCopy=node('div');studioCopy.append(node('small','FOUNDER-ONLY · DRAFT WORKSPACE'),node('strong','Toolkit Draft Studio'),node('span','Refine educational text, preview both editions and save a new private version.'));
      studio.append(studioCopy,node('span','↗'));content.append(studio);
      const note=node('p','Experience reviews stay read-only. Toolkit editing uses a separate founder-only gate; drafts never publish or change assignments.');note.className='founder-note';content.append(note);
    }
    function select(role,school){
      clear();content.append(button('← All experiences',load),node('h1',school||roles[role][0]));
      const people=subjects.filter(s=>s.role===role);
      if(!people.length){content.append(node('p','No authorized experience available.'));return;}
      if(['school','coach','director'].includes(roles[role][1])&&!school){
        for(const name of new Set(people.map(s=>s.school)))content.append(button(name,()=>select(role,name)));
      }else for(const s of people.filter(s=>!school||s.school===school))content.append(button(s.label,()=>open(s)));
    }
    async function open(subject,week,defaultPreview=false){
      const id=clear();content.append(button('← Back',()=>select(subject.role,subject.school)),node('p','Loading published programme…'));
      try{
        const result=await request({action:'founder-review',key:subject.key,...(week?{week}:{})});if(!alive(id))return;
        if(result.role!==subject.role||result.readOnly!==true||result.experience?.contentStatus!=='published')throw Error();
        const data=result.experience,role=roles[subject.role][1],p=data.programme;
        if(defaultPreview&&role!=='parent')throw Error('Default preview unavailable');
        const frame=node('section');frame.className='hub-shell';const main=node('div');main.className='hub-main';const wrap=node('div');wrap.className='hub-wrap';const experience=node('div');wrap.append(experience);main.append(wrap);frame.append(main);
        if(subject.school){
          // Use the same authorized cohort/config branding helper as the access-code shell.
          const context=data.schoolBrandContext||{id:String(subject.key).split('.')[0]};
          const brand=root.DuPremiumV2?.schoolBrand(context,data.branding);
          if(brand){
            frame.classList.add('hub-school-themed');frame.dataset.schoolTheme=brand.style?'institution':'saints';
            if(brand.style)frame.style.cssText=brand.style;
            wrap.insertAdjacentHTML('afterbegin',root.DuPremiumV2.schoolBanner(brand));
          }
        }
        const navigation=node('div');navigation.className='founder-experience-nav';
        navigation.append(button('← '+roles[subject.role][0],()=>select(subject.role,subject.school)),node('small',[subject.school,subject.label].filter(Boolean).join(' · ')));
        shell.dataset.experienceOpen='true';content.replaceChildren(navigation,frame);
        const metrics=[['Active athletes',data.roster?.length],['Assigned coaching staff',data.assignedCoaches?.length],['Programme weeks',p.totalWeeks]];
        await root.Du400Preview.mountShared({...shared,main:experience,isCurrent:()=>alive(id),review:{data,role,qaDefault:defaultPreview===true,school:subject.school,label:subject.label,canCopy:['coach','private','school'].includes(role),metrics}});
        if(!alive(id))return;
        // Only an already-authorized school experience with an assigned TJ
        // edition can open a clearly separate founder-only draft. Never replace
        // the published dashboard or modify the assigned toolkit/entitlement.
        if(typeof requestToolkit==='function'&&['school','coach'].includes(role)&&data.toolkits?.some(t=>t.id==='TJ')){
          const candidate=node('section');candidate.className='hub-card';candidate.dataset.tjCandidate='true';
          const message=node('p','Founder only · horizontal jumps candidate · existing published toolkit remains unchanged.');
          message.setAttribute('role','status');
          const launch=button('Review Triple Jump v2.2.1 candidate',async()=>{
            if(!alive(id))return;launch.disabled=true;message.textContent='Loading authorised candidate…';
            try{
              const editionRole=role==='coach'?'coach':'athlete';
              const response=await requestToolkit({action:'triple_jump_candidate',role:editionRole});
              if(!alive(id))return;
              const event=response?.event;
              if(response?.draftPreview!==true||response.role!==editionRole||event?.role!==editionRole||event.id!=='TJ'||event.tjVersion!=='2.2.0')throw Error();
              const lessonHost=experience.querySelector('.ph-hub');
              if(!lessonHost)throw Error();
              root.DuPerformanceHub.openAssignedLesson(lessonHost,event,editionRole,6,launch);
              message.textContent='Founder only · draft v'+(event.learningGuidesVersion||'2.2.0')+' · existing published toolkit remains unchanged.';
            }catch{if(alive(id))message.textContent='Candidate unavailable. Published review remains unchanged.';}
            finally{if(alive(id))launch.disabled=false;}
          });
          launch.className='hub-button';candidate.append(node('h3','Triple Jump · product acceptance'),message,launch);const publishedCard=experience.querySelector('.ph-education[data-event="TJ"]');if(publishedCard)publishedCard.before(candidate);else wrap.append(candidate);
        }
        // Separate, founder-authorised Long Jump candidate beside its published school card.
        if(typeof requestToolkit==='function'&&['school','coach'].includes(role)&&data.toolkits?.some(t=>t.id==='LJ')){
          const candidate=node('section');candidate.className='hub-card';candidate.dataset.ljCandidate='true';
          const message=node('p','Founder only · horizontal jumps candidate · existing published toolkit remains unchanged.');
          message.setAttribute('role','status');
          const launch=button('Review Long Jump v2.2.1 candidate',async()=>{
            if(!alive(id))return;launch.disabled=true;message.textContent='Loading authorised candidate…';
            try{
              const editionRole=role==='coach'?'coach':'athlete';
              const response=await requestToolkit({action:'long_jump_candidate',role:editionRole});
              if(!alive(id))return;
              const event=response?.event;
              if(response?.draftPreview!==true||response.role!==editionRole||event?.role!==editionRole||event.id!=='LJ'||event.ljVersion!=='2.2.0')throw Error();
              const lessonHost=experience.querySelector('.ph-hub');if(!lessonHost)throw Error();
              root.DuPerformanceHub.openAssignedLesson(lessonHost,event,editionRole,6,launch);
              message.textContent='Founder only · draft v'+(event.learningGuidesVersion||'2.2.0')+' · existing published toolkit remains unchanged.';
            }catch{if(alive(id))message.textContent='Candidate unavailable. Published review remains unchanged.';}
            finally{if(alive(id))launch.disabled=false;}
          });
          launch.className='hub-button';candidate.append(node('h3','Long Jump · product acceptance'),message,launch);
          const publishedCard=experience.querySelector('.ph-education[data-event="LJ"]');if(publishedCard)publishedCard.before(candidate);else wrap.append(candidate);
        }
        const reviewExtras=node('aside');reviewExtras.className='founder-experience-extras';
        if(role==='coach'||role==='director'){
          const details=node('details');details.append(node('summary','Team & attendance'));
          if(role==='coach')for(const person of data.roster||[])details.append(node('p',person.display_name));
          for(const row of data.attendance||[])details.append(node('p',[row.name,row.day,row.status].join(' · ')));
          if(!data.attendance?.length)details.append(node('p','No recorded attendance for this week.'));
          reviewExtras.append(details);
          if(role==='director')reviewExtras.append(node('p','Assigned coaches · '+(data.assignedCoaches||[]).join(', ')),node('p','Recorded exercise completions · '+(data.completionCount??'Unavailable')));
        }
        if(data.history?.length){
          const history=node('details');history.append(node('summary','Published programme history'));
          for(const number of data.history)history.append(button('Week '+number,()=>open(subject,number)));
          reviewExtras.append(history);
        }
        if(reviewExtras.children.length)wrap.append(reviewExtras);
      }catch{if(alive(id))unavailable();}
    }
    let expiry, initialId=initialPreview?.userId;
    const subscription=auth.onAuthStateChange((_event,session)=>{
      if(!shell.isConnected || !current()){cleanup();return;}
      clearTimeout(expiry);
      if(!session || (initialId && initialId!==session.user.id)){unavailable();return;}
      initialId=session.user.id;
      expiry=setTimeout(()=>{if(shell.isConnected)unavailable();},Math.max(0,session.expires_at*1000-Date.now()));
    }).data.subscription;
    function cleanup(){clearTimeout(expiry);subscription.unsubscribe();window.removeEventListener('hashchange',cleanup);}
    window.addEventListener('hashchange',cleanup,{once:true});
    if(initialPreview){subjects=initialPreview.subjects;await open(initialPreview.subject,undefined,true);}
    else await load();
  }
  root.DuFounderReview={mount,qaDefault};
})(window);
