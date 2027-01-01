/* Render only records supplied by the authenticated Hub bootstrap. */
(function (global) {
  'use strict';
  const titles = ['Understand', 'Visualise', 'Apply', 'Competition', 'Develop', 'Reflect'];
  const captions = ['Learn the mechanics', 'See the movement', 'Train with purpose', 'Execute with composure', 'Build your foundation', 'Review and improve'];
  const icons = ['M2 4q5-2 10 2 5-4 10-2v15q-5-2-10 2-5-4-10-2z M12 6v15','M3 3h18v18H3z M5 16l5-6 4 3 5-7','M8 2c-5 0-5 11 0 11s5-11 0-11 M16 10c-5 0-5 11 0 11s5-11 0-11','M5 22V3l14 3-4 4 4 5-14-3','M2 18l7-7 5 4 8-10 M16 5h6v6','M4 5h16v17H4z M9 5V2h6v3 M8 13l3 3 5-6'];
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(label, fn) {
    const b = element('button', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function disclosure(label, body) {
    const d = element('details');
    d.append(element('summary', label), body);
    return d;
  }
  function illustration(event) {
    const box = element('div', null, 'ph-illustration');
    if (event === '400'||event === '800') {
      box.innerHTML = '<svg viewBox="0 0 320 125" aria-hidden="true"><rect class="ph-track-outer" x="39" y="14" width="242" height="97" rx="48"/>'+[0,1,2,3].map(n=>'<rect class="ph-track-lane" x="'+(44+n*5)+'" y="'+(19+n*5)+'" width="'+(232-10*n)+'" height="'+(87-10*n)+'" rx="'+(43-5*n)+'"/>').join('')+'<rect class="ph-track-infield" x="64" y="39" width="192" height="47" rx="23"/><path d="M160 106H232 M224 101L232 106L224 111"/></svg>';
      box.append(element('b',event+'m'));
    } else if (event === 'PLYO' || event === 'ATHLETIC_PERFORMANCE') {
      box.innerHTML='<svg viewBox="0 0 320 100" aria-hidden="true"><path d="M8 83H312"/><path stroke-dasharray="5 4" d="M42 81Q120 0 194 81"/><g stroke-linecap="round" stroke-linejoin="round"><circle cx="42" cy="24" r="6"/><path d="M42 31l-6 20 16 11 8 20 M36 51l-15 15 5 15 M40 35l-17 10 M40 35l17 9"/><circle cx="121" cy="13" r="6"/><path d="M121 20l-5 22 17 8 10-9 M116 42l-14 13-12-6 M119 26l-16-8 M119 26l17-7"/><circle cx="194" cy="25" r="6"/><path d="M194 32l-8 20 16 11 11 18 M186 52l-15 13 5 16 M192 36l-17 9 M192 36l18 10"/><circle cx="270" cy="24" r="6"/><path d="M270 31v28l-10 22 M270 59l10 22 M270 36l-12 18 M270 36l12 18"/></g></svg>';
    } else if (event === 'TJ') {
      box.innerHTML='<svg viewBox="0 0 320 115" aria-hidden="true"><path class="ph-ground" d="M8 91H312"/><path d="M16 89Q57 8 99 89 M114 89Q155 3 197 89"/><path stroke-dasharray="6 4" d="M212 89Q255 0 297 89"/>'+[16,114,212].map(x=>'<circle class="ph-contact" cx="'+x+'" cy="89" r="4"/>').join('')+'</svg>';
    } else {
      const lines = {TJ:'M6 84Q52 4 94 84Q133 21 170 84Q225 -4 289 84',LJ:'M6 84H99Q177 -14 289 84','100':'M6 84Q45 83 100 46T289 22','200':'M6 84Q30 6 117 26T289 50'};
      box.innerHTML='<svg viewBox="0 0 300 100" aria-hidden="true"><path d="M4 85h290"/><path d="'+(lines[event]||'M6 84Q56 4 103 84Q151 4 198 84Q247 4 293 84')+'"/></svg>';
    }
    return box;
  }
  function toolkit(data, openLesson, role) {
    const section=element('section',null,'ph-education');
    section.dataset.event=data.id;
    const eventName=({400:'400m',800:'800m',100:'100m',200:'200m',LJ:'long jump',TJ:'triple jump'})[data.id]||data.title;
    const schoolMovement=(role==='school'||role==='coach')&&data.id==='TJ'&&data.tjVersion!=='2.2.0';
    section.append(element('h2',schoolMovement?'Develop your movement':role==='coach'?'Develop your coaching: '+eventName:'Develop your '+eventName),element('p',schoolMovement?'Plyometrics & explosive power':data.title,'ph-event-title'),illustration(data.id),element('p',schoolMovement?'Control. React. Connect.':data.cue,'ph-cue'));
    const descriptions=['400','800'].includes(data.id)?['Learn the event','See the race',...captions.slice(2)]:captions;
    const grid=element('div',null,'ph-grid');
    titles.forEach((title,i)=>{
      const b=button('',()=>openLesson(data,i,b));
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';
      b.append(element('strong',title),element('small',descriptions[i]));
      if(Array.isArray(data.navigation)&&!data.navigation.some(n=>n[0]===['understand','visualise','apply','competition','plan','reflect'][i])){b.disabled=true;b.setAttribute('aria-label',title+' — not available in this edition');}
      grid.append(b);
    });
    if(data.id==='TJ'&&data.tjVersion==='2.2.0'){const open=button('Open Triple Jump toolkit',()=>openLesson(data,6,open));section.append(open);}
    section.append(grid);
    return section;
  }
  function liveIllustrativeProgress(progress,rows){
   const d=document,make=(_d,tag,txt,cls)=>element(tag,txt,cls);
   progress.classList.add('qa14-progress');progress.replaceChildren(make(d,'h2','My Progress'),make(d,'p','See where you started and how far you’ve come.'));
   const details=make(d,'details',undefined,'qa14-disclosure');const summary=make(d,'summary','View full progression');
   const tiles=make(d,'div',undefined,'qa14-progress-tiles'),cards=make(d,'div',undefined,'qa14-progress-cards');
   rows=Array.isArray(rows)?rows:[];
   for(const [metric,label] of [['three_step_vertical','Three-step vertical'],['broad_jump','Broad jump'],['standing_vertical','Standing vertical']]){
    const result=rows.find(row=>row?.metric===metric&&Number.isFinite(row.value)&&row.value>0&&['in','cm','m'].includes(row.unit)&&typeof row.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(row.date));
    if(!result)continue;
    const baseline=Number.isFinite(result.baseline)&&result.baseline>0?result.baseline:null;
    const change=baseline===null?null:(result.value-baseline)/baseline*100;
    const pct=change===null?'—':(change>0?'+':'')+change.toFixed(1)+'%';
    const tile=make(d,'div',undefined,'qa14-progress-tile');tile.append(make(d,'small',label),make(d,'strong',pct,change>0?'qa14-gain':''));tiles.append(tile);
    const card=make(d,'section',undefined,'qa14-progress-metric');card.append(make(d,'h3',label));
    const current=result.value+' '+result.unit;
    if(baseline===null){card.append(make(d,'p','Now: '+current),make(d,'small','Baseline not recorded'));cards.append(card);continue;}
    const line=make(d,'div',undefined,'qa14-comparison');line.append(make(d,'span','Started: '+baseline+' '+result.unit),make(d,'span','→'),make(d,'strong','Now: '+current),make(d,'strong',pct,change>0?'qa14-gain':''));card.append(line);
    const max=Math.max(baseline,result.value);
    for(const [name,value] of [['Started',baseline],['Now',result.value]]){
     const row=make(d,'div',undefined,'qa14-bar-row'),track=make(d,'div',undefined,'qa14-bar-track'),fill=make(d,'div',undefined,name==='Now'?'qa14-bar-now':'qa14-bar-start');fill.style.width=100*value/max+'%';track.setAttribute('aria-hidden','true');track.append(fill);row.append(make(d,'small',name),track,make(d,'small',value+' '+result.unit));card.append(row);
    }
    cards.append(card);
   }
   if(!cards.children.length){progress.replaceChildren(make(d,'h2','My Progress'),make(d,'p','Your verified assessment results will appear here when published by Coach Du.'));return;}
   progress.append(tiles);details.append(summary,cards);progress.append(details);
  }

  function mount(host, model, actions) {
    const {programme:p, sessions, role}=model;
    const coach=role==='coach', director=role==='director';
    const saintsCoach=coach&&Boolean(host.closest('[data-school-theme]'));
    const saintsAthlete=role==='school'&&Boolean(host.closest('[data-school-theme]'));
    const saintsLayout=saintsCoach||saintsAthlete;
    const privateAthlete=role==='private'||role==='parent', premiumLayout=saintsLayout||privateAthlete;
    if(privateAthlete){host.dataset.athleteLayout='private';host.closest('.hub-shell').dataset.privateAthleteHome='true';}
    if(saintsAthlete){host.dataset.athleteLayout='saints';host.closest('.hub-shell').dataset.saintsAthleteHome='true';}
    if(saintsCoach){host.dataset.coachLayout='saints';host.closest('.hub-shell').dataset.saintsCoachHome='true';}
    host.dataset.role=role;
    const refinedParent=role==='parent';
    if(refinedParent)host.dataset.parentRefined='true';else delete host.dataset.parentRefined;
    const reviewShell=Boolean(host.closest('[data-founder-shared-preview]'));
    // Role and published projection, never athlete identity, sport or programme week.
    const liveWeek14=refinedParent&&typeof actions.daySections==='function'&&(!reviewShell||actions.readOnlyPublishedReview===true);
    if(liveWeek14)host.dataset.liveWeek14='true';else delete host.dataset.liveWeek14;
    const intro=element('header',null,'hub-athlete-compact-intro');
    intro.append(element('h1',director?'Programme Overview':coach&&model.greeting!=='Your coaching plan'&&!/^Hi, /i.test(model.greeting)?'Hi, '+model.greeting:model.greeting),element('h2',saintsLayout&&/four-week plyometric skills pilot/i.test(p.title)?'Four-week Horizontal Plyometric Skills Pilot':p.title),element('p',saintsCoach?'Coaching Command Centre':p.sport));
    if(premiumLayout){intro.prepend(element('small',role==='parent'?'Parent Performance Hub':privateAthlete?'Private Performance Hub':saintsCoach?'Coaching Command Centre':'Athlete Development','ph-coach-eyebrow'));intro.querySelector('p').textContent='Week '+p.week+' of '+p.totalWeeks+(p.phase?' · '+p.phase:'');}
    host.replaceChildren(intro);
    if(refinedParent){
      const progress=element('section',null,'ph-panel ph-parent-progress');
      progress.setAttribute('aria-label','My Progress');progress.append(element('h2','My Progress'));
      const rows=Array.isArray(model.assessments)?model.assessments:[];
      for(const [key,label] of [['three_step_vertical','Three-step vertical'],['broad_jump','Broad jump'],['standing_vertical','Standing vertical']]){
        const card=element('div',null,'ph-assessment-row'),description=element('div');
        const result=rows.find(row=>row?.metric===key&&Number.isFinite(row.value)&&row.value>0&&['in','cm','m'].includes(row.unit)&&typeof row.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(row.date));
        description.append(element('strong',label),element('small',result?'Latest assessment · '+result.date:'Awaiting recorded assessment'));
        const value=element('div',null,'ph-assessment-value');value.append(element('strong',result?result.value+' '+result.unit:'—'));
        if(result&&Number.isFinite(result.baseline)&&result.baseline>0){const change=Math.round((result.value-result.baseline)*100)/100;value.append(element('small',(change>0?'+':'')+change+' '+result.unit+' from baseline'));}
        card.append(description,value);progress.append(card);
      }
      if(liveWeek14)liveIllustrativeProgress(progress,model.assessments);
      host.append(progress);
    }
    if(premiumLayout){
      const jumpRoutines=saintsCoach && (model.toolkits||[]).some(t=>['LJ','TJ'].includes(t.id));
      const routines=host.closest('.hub-shell')?.querySelector('.hub-premium-routines');
      if(routines){const heading=routines.querySelector('h2'),link=routines.querySelector('a');if(heading){heading.textContent=jumpRoutines?'Jumps Routines':'My Routines';const caption=element('small','Prepare · Activate · Recover','ph-routine-caption');const label=element('div');heading.before(label);label.append(heading,caption);}if(link)link.textContent=jumpRoutines?'Open Jumps Routines →':'Open My Routines →';routines.setAttribute('aria-label',jumpRoutines?'Jumps routines':'My routines');}
    }
    const renderEducation=()=>{
      const items=(model.toolkits||[]).map(item=>item.id==='PLYO'?{...item,focus:p.weeklyObjective||'',week:p.week,movements:model.plyometricMovements||[]}:item);
      for(const item of items){
        if(item.id!=='ATHLETIC_PERFORMANCE')continue;
        const demos=sessions.flatMap(s=>(s.itemSections||[]).flatMap(section=>section.videoLinks||[]));
        const index=items.indexOf(item);
        items[index]={...item,focus:p.weeklyObjective||'',week:p.week,
          sessions:sessions.map(s=>({id:s.id,title:s.title})),
          demos:[...new Map(demos.map(d=>[d.code,d])).values()]};
      }
      if(saintsLayout)items.sort((a,b)=>({LJ:0,TJ:1}[a.id]??2)-({LJ:0,TJ:1}[b.id]??2));
      if(!premiumLayout){for(const item of items)host.append(toolkit(item,actions.lesson,role));return;}
      if(!items.length&&!privateAthlete)return;
      const section=element('section',null,'ph-coach-education');
      section.append(element('h2','My Toolkits'),element('p',saintsCoach?'Understand the movement. Coach with purpose.':items.some(t=>t.id==='ATHLETIC_PERFORMANCE')?'Understand your movement. Develop your athleticism.':'Understand your event. Develop your movement.'));
      if(!items.length)section.append(element('p','Your specialist toolkits will appear here when assigned by Coach Du.'));
      const jumps=items.filter(item=>['LJ','TJ'].includes(item.id));
      if(saintsLayout&&jumps.length&&!items.some(item=>item.id==='PLYO')){
        // Companion derived exclusively from the authorized jumps and published coaching plan.
        const plyo={id:'PLYO',title:'Plyometrics & Explosive Power',cue:'Control. React. Connect.',navigation:['understand','visualise','apply','competition','plan','reflect'].map(key=>[key]),focus:p.weeklyObjective||'',week:p.week,movements:model.plyometricMovements||[]};
        const card=toolkit(plyo,actions.lesson,role);
        card.classList.add('ph-plyo-body');
        card.querySelector('h2').textContent='Horizontal jumps';
        card.querySelector('.ph-event-title').textContent=saintsCoach?'Specialist Coaching Toolkit':'Specialist Athlete Toolkit';
        section.append(disclosure('Plyometrics & Explosive Power',card));
      }
      for(const item of items){const card=toolkit(item,actions.lesson,role);const name=({100:'100m',200:'200m',400:'400m',800:'800m',LJ:'Long Jump',TJ:'Triple Jump'})[item.id]||item.title;card.querySelector('h2').textContent=name;const label=saintsCoach?'Specialist Coaching Toolkit':'Specialist Athlete Toolkit';card.querySelector('.ph-event-title').textContent=label;section.append(disclosure(name+' · '+label,card));}
      host.append(section);
    };
    const panel=element('section',null,'ph-panel');
    if(p.phase)panel.append(element('small',p.phase,'ph-kicker'));
    panel.append(element('h2',director?'Weekly programme':coach?'Your Coaching Plan':privateAthlete?'My Training Week':'Your Training'));
    if(director){
      const metrics=element('div',null,'ph-grid ph-metrics');
      for(const [title,value] of model.metrics) {
        const card=element('div');card.append(element('strong',value??'—'),element('small',title));metrics.append(card);
      }
      host.append(metrics);
    }
    host.append(panel);
    const weeks=element('nav',null,'ph-tabs ph-weeks');weeks.setAttribute('aria-label','Programme weeks');
    const weekStatus=element('p',null,'ph-week-status');weekStatus.setAttribute('role','status');
    const available=new Map(model.weeks.map(w=>[Number(w.number),w]));
    const start=refinedParent?Math.max(1,Number(p.week)||1):1;
    const count=refinedParent?start+2:Math.max(Number(p.totalWeeks)||0,...available.keys(),1);
    for(let number=start;number<=count;number++){
      const week=available.get(number);
      if(week?.current||week?.href){const a=element('a','W'+number);if(week.current)a.setAttribute('aria-current','page');else a.href=week.href;weeks.append(a);}
      else {const b=button('W'+number,()=>{weekStatus.textContent='Week '+number+' is not available yet. Only published, assigned training can be opened.';});b.className='ph-week-unavailable';b.setAttribute('aria-label','W'+number+' — unavailable');if(premiumLayout){const lock=element('span','', 'ph-lock');lock.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';b.append(lock);}weeks.append(b);}
    }
    panel.append(weeks,weekStatus);
    if(refinedParent){const previous=model.weeks.filter(w=>Number(w.number)<Number(p.week)&&w.href);if(previous.length){const history=element('div');for(const w of previous){const a=element('a','Week '+w.number,'hub-button secondary');a.href=w.href;history.append(a);}panel.append(disclosure('Previously published weeks',history));}}
    if(sessions.length)panel.append(element('small',sessions.length+' prescribed '+(sessions.length===1?'session':'sessions'),'ph-count'));
    if(role==='school'||coach){
      const optional=sessions.filter(s=>(s.sessionKind?s.sessionKind==='optional':/\b(optional|extra)\b/i.test([s.requirement,s.title,s.day].join(' ')))).length;
      panel.append(element('p',(sessions.length-optional)+' coached · '+optional+' optional','ph-school-count'));
    }
    if(director){
      if(p.weeklyObjective)panel.append(element('p',p.weeklyObjective));
      sessions.forEach((s,i)=>{const a=element('a','Day '+(i+1)+' · '+s.title,'hub-button secondary ph-director-session');a.href='#/hub/session/'+encodeURIComponent(s.id);panel.append(a);});
      if(Array.isArray(model.roster)){
        const roster=element('ul');
        model.roster.forEach(person=>roster.append(element('li',person.display_name)));
        host.append(disclosure('Athlete roster',roster));
      }
      return;
    }
    if(!sessions.length){panel.append(element('p','No published training days.'));renderEducation();return;}
    const days=element('div',null,'ph-tabs ph-days');days.setAttribute('role','group');days.setAttribute('aria-label','Training days');
    const detail=element('section'),status=element('p');status.setAttribute('role','status');
    const buttons=sessions.map((s,i)=>{const b=button('',()=>select(i));b.setAttribute('aria-label','Day '+(i+1));b.append(element('small','Day'),element('strong',i+1));return b;});
    days.append(...buttons);panel.append(days,detail,status);
    async function copy(list) {
      status.replaceChildren();
      let text;
      try {
        text=list.map(actions.copyText).join('\n\n');
        await navigator.clipboard.writeText(text);
        status.textContent='Copied.';
      }catch{
        if(!text){status.textContent='Select your training group to copy the prescription.';return;}
        const field=element('textarea');field.value=text;field.readOnly=true;field.setAttribute('aria-label','Workout text to copy');
        status.append(field);field.select();
      }
    }
    function select(i) {
      const s=sessions[i];
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      status.replaceChildren();detail.replaceChildren(element('h3',s.title||'Training session'));
      if(role==='school'||(coach&&!saintsCoach))detail.append(element('p',(s.sessionKind?s.sessionKind==='optional':/\b(optional|extra)\b/i.test([s.requirement,s.title,s.day].join(' ')))?'Optional home day':'Coached session','ph-session-kind'));
      const athleticDevelopment=(model.toolkits||[]).some(t=>t.id==='ATHLETIC_PERFORMANCE');
      if(!saintsLayout)[s.duration,refinedParent?'':s.focus===s.objective && privateAthlete && athleticDevelopment?'':s.focus,refinedParent&&/^mandatory$/i.test(String(s.requirement||'').trim())?'':s.requirement].filter(Boolean).forEach(t=>detail.append(element('p',t)));
      const why=s.why?.trim() || s.objective?.trim();
      if(privateAthlete && athleticDevelopment && why&&!refinedParent){
        const purpose=element('p');purpose.append(element('strong','Why this matters'),document.createTextNode(' · '+why));detail.append(purpose);
      }
      const view=element('a',coach?'View coaching session →':refinedParent?'Quick View':'View workout →','hub-button ph-primary');
      view.href='#/hub/session/'+encodeURIComponent(s.id);
      const copies=element('div',null,'ph-grid ph-copy'+(premiumLayout?' ph-coach-actions':''));
      if(saintsAthlete)copies.append(button('Copy Workout',()=>copy([s])));else if(privateAthlete)copies.append(button('Copy Workout',()=>copy([s])),button('Copy week',()=>copy(sessions)));else copies.append(button('Copy day',()=>copy([s])),button('Copy week',()=>copy(sessions)));
      detail.append(view);
      if(!model.canCopy)copies.replaceChildren();
      const actionHost=premiumLayout?copies:detail;
      if(model.canCopy||premiumLayout)detail.append(copies);
      const present=button('Present workout',()=>actions.present(s));
      if(refinedParent){view.className='hub-button secondary';present.className='hub-button ph-primary';const pair=element('div',null,'ph-parent-actions');pair.append(present,view);detail.append(pair);}else actionHost.append(present);
      if(coach && actions.print)actionHost.append(button('Print workout',()=>actions.print(s)));
      if(coach&&!saintsCoach&&actions.attendance)actionHost.append(button('Attendance register',actions.attendance));
      if(saintsCoach&&actions.printWeek){const printWeek=button('Print week',actions.printWeek);printWeek.className='ph-print-week';detail.append(printWeek);}
      if(premiumLayout){for(const label of ['Print workout','Present workout']){const match=Array.from(actionHost.children).find(b=>b.textContent===label);if(match)actionHost.prepend(match);}}
      if(liveWeek14){
        const sections=actions.daySections(s);
        const group=element('section',null,'ph-live-routines');
        group.append(element('h3','My Routines'),element('small','Day '+(i+1)+' · Prepare · Recover'));
        const pair=element('div',null,'ph-parent-actions');
        for(const routine of actions.dayRoutineLinks?.(s)||[]){const open=element('a',routine.title,'hub-button secondary');open.href=routine.href;pair.append(open);}
        for(const [label,pattern] of [['My Warm-Up',/warm[- ]?up/i],['After Training',/^(?:after training|recovery|cool[- ]?down)/i]]){
          const section=sections.find(x=>pattern.test(x.title));
          if(!section||!section.items?.length)continue;
          if((actions.dayRoutineLinks?.(s)||[]).some(r=>r.sectionTitle===section.title))continue;
          const body=element('div');
          for(const item of section.items||[]){
            const row=element('p');row.append(element('strong',item.title),document.createTextNode(item.dosage?' · '+item.dosage:''));body.append(row);
          }
          const open=element('a','Open workout →','hub-button secondary');open.href=view.href;body.append(open);
          pair.append(disclosure(label,body));
        }
        group.append(pair);
        const challenge=sections.find(x=>/^athletic challenge$/i.test(x.title));
        if(challenge){const body=element('div');for(const item of challenge.items||[])body.append(element('p',item.title));group.append(disclosure('My Athletic Challenge',body));}
        if(!pair.children.length)pair.append(element('p','Follow the preparation and recovery prescribed in your workout.'));
        group.append(element('p','Follow your assigned training schedule. Stop painful movements and tell your parent or Coach Du.','qa14-session-note'));
        detail.append(group);
      }
      if(premiumLayout){const symbols={'Copy Workout':'M8 8h12v12H8z M16 8V4H4v12h4','Copy day':'M8 8h12v12H8z M16 8V4H4v12h4','Copy week':'M8 8h12v12H8z M16 8V4H4v12h4','Present workout':'M3 4h18v13H3z M9 21l3-4 3 4 M10 8l5 3-5 3z','Print workout':'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z','Print week':'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z','Attendance register':'M8 4H5v17h14V4h-3 M8 2h8v5H8z M8 13l3 3 5-6'};
        for(const b of actionHost.querySelectorAll('button')){const name=b.textContent;const mark=element('span',null,'ph-action-icon');mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[name]+'"/></svg>';b.prepend(mark);}}
    }
    select(0);
    if(coach&&!saintsCoach && actions.printWeek)panel.append(button('Print week',actions.printWeek));
    renderEducation();
    if(coach&&!saintsCoach&&Array.isArray(model.roster)){
      const roster=element('ul');model.roster.forEach(person=>roster.append(element('li',person.display_name||person.displayName||'Athlete')));
      host.append(disclosure('Athlete roster',roster));
    }
  }
  // Move existing authorised controls, without adding new routes or duplicate registers.
  function finishSaintsCoach(host){
    const privateAthlete=host.dataset.athleteLayout==='private';
    const athlete=host.dataset.athleteLayout==='saints'||privateAthlete;
    if(host.dataset.coachLayout!=='saints'&&!athlete)return;
    const shell=host.closest('.hub-shell'),intro=host.querySelector('.hub-athlete-compact-intro'),standard=host.querySelector('.hub-premium-standard'),routines=host.querySelector('.hub-premium-routines'),panel=host.querySelector('.ph-panel:not(.ph-parent-progress)'),education=host.querySelector('.ph-coach-education');
    if(standard){
      const heading=standard.querySelector('h2');const words=['Trust','Composure','Gratitude','Execute'];
      const marks=['M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11h.01','M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5z','M13 2 4 14h7l-1 8 10-12h-7z'];
      if(heading){heading.replaceChildren();heading.setAttribute('aria-label',words.join(' · '));words.forEach((word,i)=>{const item=element('span',null,'ph-standard-word');const mark=element('span');mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+marks[i]+'"/></svg>';item.append(mark,element('span',word));heading.append(item);});}
    }
    const links=shell.querySelector('.hub-field-links'),feedback=links?.querySelector(athlete?'a[href="#/hub/feedback"]':'a[href="#/hub/coach-feedback"]');
    if(feedback){const row=element('section',null,'ph-coach-feedback');const label=element('span',athlete?'Athlete check-in':'Weekly Coaching Feedback');label.className='ph-feedback-label';feedback.replaceChildren(label,element('small',privateAthlete?'Reflect on your training. Share how you feel and what you learned with Coach Du.':athlete?'Reflect on your training':'Review your group’s development'),element('span','›','ph-row-arrow'));row.append(feedback);(standard||intro).after(row);}
    if(education&&panel){if(privateAthlete){const feedbackRow=host.querySelector('.ph-coach-feedback');const athleticPerformance=Boolean(education.querySelector('[data-event="ATHLETIC_PERFORMANCE"]'));
      const anchor=(athleticPerformance && routines)||feedbackRow||standard||intro;
      anchor.after(education);}else panel.before(education);}
    const focus=shell.querySelector('.hub-parent-week-focus'),attendance=shell.querySelector('#ph-attendance');
    if(focus){if(host.dataset.parentRefined==='true')focus.remove();else if(privateAthlete&&panel)panel.before(focus);else host.append(focus);}
    if(host.dataset.parentRefined==='true'){
      const progress=host.querySelector('.ph-parent-progress');
      if(progress)(host.querySelector('.ph-coach-feedback')||standard||intro).after(progress);
      if(host.dataset.liveWeek14==='true'){
        const existing=host.querySelector('.ph-coach-feedback');
        if(existing){const card=element('section',null,'ph-panel qa14-checkin');card.append(element('h2','Athlete check-in'),element('p','After practice, tell Coach Du how training went. Optional · about 1 minute.'));const link=existing.querySelector('a');link.className='qa14-checkin-link';link.textContent='Open check-in';card.append(link);existing.replaceWith(card);if(progress)card.after(progress);}
        if(routines)routines.remove();if(panel&&progress)progress.after(panel);if(education&&panel)panel.after(education);
      }else if(routines){const heading=routines.querySelector('h2'),link=routines.querySelector('a');if(heading)heading.textContent='My Warm-Up';if(link)link.textContent='Warm-Up →';routines.setAttribute('aria-label','My Warm-Up');const caption=routines.querySelector('.ph-routine-caption');if(caption)caption.textContent='Prepare for your workout';if(progress)progress.after(routines);}
    }
    if(attendance){const summary=attendance.querySelector('summary');if(summary)summary.textContent='Team & Attendance';host.append(attendance);}
    if(links)host.append(links);
  }
  function openAssignedLesson(host,event,role,index,trigger){
    const pages=['understand','visualise','apply','competition','plan','reflect'];
    const page=index===6&&((event?.id==='TJ'&&event.tjVersion==='2.2.0')||(event?.id==='LJ'&&event.ljVersion==='2.2.0')||(event?.id==='PLYO'&&event.plyoVersion==='1.0.0')||(event?.id==='100'&&['2.2.5','2.2.7'].includes(event.sprintVersion))||(event?.id==='200'&&event.sprintVersion==='1.0.2'&&event.refinedVersion==='1.0.2'))?'event':pages[index];
    if(!page||page!=='event'&&!event?.navigation?.some(n=>n[0]===page))return;
    const dialog=element('dialog',null,'ph-lesson'),toolbar=element('div',null,'ph-lesson-toolbar');
    const status=element('span','Loading lesson…','ph-lesson-status');status.setAttribute('role','status');
    const close=button('Close lesson',()=>dialog.close()),retry=button('Retry lesson',()=>load(true));retry.hidden=true;
    toolbar.append(close,status,retry);dialog.append(toolbar);host.append(dialog);
    let frame,timer,attempt=0,closed=false,rendered=false;
    const stop=()=>{if(timer!=null){clearInterval(timer);timer=null;}};
    function failure(id){if(closed||id!==attempt)return;stop();status.textContent='Lesson could not load. Please retry.';retry.hidden=false;frame.hidden=true;}
    function load(reload=false){
      stop();const id=++attempt;rendered=false;status.textContent='Loading lesson…';retry.hidden=true;
      frame?.remove();frame=element('iframe');frame.title=event.title;dialog.append(frame);
      const currentFrame=frame,deadline=Date.now()+12000;
      function ready(){
        if(closed||id!==attempt||rendered)return;
        try{
          const child=currentFrame.contentWindow,doc=currentFrame.contentDocument;
          if(doc?.body?.hasAttribute('data-assigned-toolkit')&&typeof child?.renderAssignedLesson==='function'){
            if(host.dataset.founderToolkitTheme==='true')doc.body.dataset.founderToolkit='';
            else if(host.dataset.coachLayout==='saints'||host.dataset.athleteLayout==='saints'){
              const shell=host.closest('[data-school-theme]');
              doc.body.dataset.schoolTheme=shell?.dataset.schoolTheme||'saints';
              if(shell?.dataset.schoolTheme==='institution'){
                for(const [lesson,school] of [['accent','accent'],['tint','soft'],['line','line']]){
                  doc.body.style.setProperty('--lesson-'+lesson,shell.style.getPropertyValue('--school-'+school));
                }
              }
            }
            else if(host.dataset.athleteLayout==='private')doc.body.dataset.athleteTheme='private';
            child.renderAssignedLesson(child.JSON.parse(JSON.stringify(event)),role,page);
            if(!doc.querySelector('#specialist-app .event-title'))throw Error('Lesson did not render');
            rendered=true;stop();status.textContent='';return;
          }
        }catch{failure(id);return;}
        if(Date.now()>=deadline)failure(id);
      }
      currentFrame.addEventListener('load',ready);
      currentFrame.addEventListener('error',()=>failure(id),{once:true});
      currentFrame.src='/hub/specialist-toolkits/assigned.html?v=20270101-sprint-review'+(reload?'&retry='+id:'');
      timer=setInterval(ready,120);
    }
    dialog.addEventListener('close',()=>{closed=true;stop();dialog.remove();if(trigger?.isConnected)trigger.focus();},{once:true});
    dialog.showModal();load();
  }
  global.DuPerformanceHub={mount,titles,finishSaintsCoach,openAssignedLesson};
})(globalThis);
