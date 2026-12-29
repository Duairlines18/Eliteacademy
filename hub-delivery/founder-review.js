(function(root){
  'use strict';
  const roles={
    'private-athlete':['Private Athletes','private'],
    'parent-athlete':['Parent-managed Athletes','parent'],
    'school-athlete':['School Athletes','school'],
    'school-coach':['School Coaches','coach'],
    'sports-director':['Sports Directors','director']
  };
  async function mount({host,request,current,signOut,auth,shared}){
    let revision=0, subjects=[];
    const node=(tag,label)=>{const el=document.createElement(tag);if(label)el.textContent=label;return el;};
    const button=(label,action)=>{const el=node('button',label);el.type='button';el.onclick=action;return el;};
    const shell=node('main');shell.className='hub-shell founder-centre';
    const bar=node('header');bar.className='founder-bar';
    const content=node('section');content.className='founder-content';
    const homeButton=button('Founder Review',load);
    bar.append(homeButton,node('small','Read-only'),button('Sign out',signOut));
    shell.append(bar,content);host.replaceChildren(shell);
    const alive=id=>id===revision&&shell.isConnected&&current();
    function clear(){
      revision++;
      content.replaceChildren();delete shell.dataset.schoolTheme;delete shell.dataset.athleteTheme;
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
    async function open(subject,week){
      const id=clear();content.append(button('← Back',()=>select(subject.role,subject.school)),node('p','Loading published programme…'));
      try{
        const result=await request({action:'founder-review',key:subject.key,...(week?{week}:{})});if(!alive(id))return;
        if(result.role!==subject.role||result.readOnly!==true||result.experience?.contentStatus!=='published')throw Error();
        const data=result.experience,role=roles[subject.role][1],p=data.programme;
        const frame=node('section');frame.className='hub-shell';const main=node('div');main.className='hub-main';frame.append(main);
        if(subject.school){
          frame.dataset.schoolTheme=data.branding?'institution':'saints';
          for(const [key,value] of Object.entries(data.branding?.palette||{}))frame.style.setProperty('--school-'+key,value);
        }
        content.replaceChildren(button('← '+roles[subject.role][0],()=>select(subject.role,subject.school)),node('p',[subject.school,subject.label].filter(Boolean).join(' · ')),frame);
        const metrics=[['Active athletes',data.roster?.length],['Assigned coaching staff',data.assignedCoaches?.length],['Programme weeks',p.totalWeeks]];
        await root.Du400Preview.mountShared({...shared,main,isCurrent:()=>alive(id),review:{data,role,school:subject.school,label:subject.label,canCopy:['coach','private','school'].includes(role),metrics}});
        if(!alive(id))return;
        if(role==='coach'||role==='director'){
          const details=node('details');details.append(node('summary','Team & attendance'));
          if(role==='coach')for(const person of data.roster||[])details.append(node('p',person.display_name));
          for(const row of data.attendance||[])details.append(node('p',[row.name,row.day,row.status].join(' · ')));
          if(!data.attendance?.length)details.append(node('p','No recorded attendance for this week.'));
          content.append(details);
          if(role==='director')content.append(node('p','Assigned coaches · '+(data.assignedCoaches||[]).join(', ')),node('p','Recorded exercise completions · '+(data.completionCount??'Unavailable')));
        }
        if(data.history?.length){
          const history=node('details');history.append(node('summary','Published programme history'));
          for(const number of data.history)history.append(button('Week '+number,()=>open(subject,number)));
          content.append(history);
        }
      }catch{if(alive(id))unavailable();}
    }
    let expiry, initialId;
    const subscription=auth.onAuthStateChange((_event,session)=>{
      if(!shell.isConnected || !current()){cleanup();return;}
      clearTimeout(expiry);
      if(!session || (initialId && initialId!==session.user.id)){unavailable();return;}
      initialId=session.user.id;
      expiry=setTimeout(()=>{if(shell.isConnected)unavailable();},Math.max(0,session.expires_at*1000-Date.now()));
    }).data.subscription;
    function cleanup(){clearTimeout(expiry);subscription.unsubscribe();window.removeEventListener('hashchange',cleanup);}
    window.addEventListener('hashchange',cleanup,{once:true});
    await load();
  }
  root.DuFounderReview={mount};
})(window);
