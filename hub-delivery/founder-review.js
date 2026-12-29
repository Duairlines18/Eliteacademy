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
      clear();content.append(node('small','DU AIRLINES ELITE ACADEMY'),node('h1','Founder Review'),node('h2','Welcome, Coach Du.'),node('p','Select an experience to review.'));
      for(const [role,[label]] of Object.entries(roles))content.append(button(label,()=>select(role)));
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
