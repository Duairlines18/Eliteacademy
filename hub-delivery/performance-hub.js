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
    if (event === '400') {
      box.innerHTML = '<svg viewBox="0 0 320 125" aria-hidden="true"><rect class="ph-track-outer" x="39" y="14" width="242" height="97" rx="48"/>'+[0,1,2,3].map(n=>'<rect class="ph-track-lane" x="'+(44+n*5)+'" y="'+(19+n*5)+'" width="'+(232-10*n)+'" height="'+(87-10*n)+'" rx="'+(43-5*n)+'"/>').join('')+'<rect class="ph-track-infield" x="64" y="39" width="192" height="47" rx="23"/><path d="M160 106H232 M224 101L232 106L224 111"/></svg>';
      box.append(element('b',event+'m'));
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
    const eventName=({400:'400m',100:'100m',200:'200m',LJ:'long jump',TJ:'triple jump'})[data.id]||data.title;
    const schoolMovement=(role==='school'||role==='coach')&&data.id==='TJ';
    section.append(element('h2',schoolMovement?'Develop your movement':role==='coach'?'Develop your coaching: '+eventName:'Develop your '+eventName),element('p',schoolMovement?'Plyometrics & explosive power':data.title,'ph-event-title'),illustration(data.id),element('p',schoolMovement?'Control. React. Connect.':data.cue,'ph-cue'));
    const descriptions=data.id==='400'?['Learn the event','See the race',...captions.slice(2)]:captions;
    const grid=element('div',null,'ph-grid');
    titles.forEach((title,i)=>{
      const b=button('',()=>openLesson(data,i,b));
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';
      b.append(element('strong',title),element('small',descriptions[i]));
      if(Array.isArray(data.navigation)&&!data.navigation.some(n=>n[0]===['understand','visualise','apply','competition','plan','reflect'][i])){b.disabled=true;b.setAttribute('aria-label',title+' — not available in this edition');}
      grid.append(b);
    });
    section.append(grid);
    return section;
  }
  function mount(host, model, actions) {
    const {programme:p, sessions, role}=model;
    const coach=role==='coach', director=role==='director';
    const saintsCoach=coach&&Boolean(host.closest('[data-school-theme="saints"]'));
    if(saintsCoach){host.dataset.coachLayout='saints';host.closest('.hub-shell').dataset.saintsCoachHome='true';}
    host.dataset.role=role;
    const intro=element('header',null,'hub-athlete-compact-intro');
    intro.append(element('h1',director?'Programme Overview':coach&&model.greeting!=='Your coaching plan'&&!/^Hi, /i.test(model.greeting)?'Hi, '+model.greeting:model.greeting),element('h2',saintsCoach&&/four-week plyometric skills pilot/i.test(p.title)?'Four-week Horizontal Plyometric Skills Pilot':p.title),element('p',saintsCoach?'Coaching Command Centre':p.sport));
    if(saintsCoach){intro.prepend(element('small','Coaching Command Centre','ph-coach-eyebrow'));intro.querySelector('p').textContent='Week '+p.week+' of '+p.totalWeeks+(p.phase?' · '+p.phase:'');}
    host.replaceChildren(intro);
    if(saintsCoach){
      const routines=host.closest('.hub-shell')?.querySelector('.hub-premium-routines');
      if(routines){const heading=routines.querySelector('h2'),link=routines.querySelector('a');if(heading){heading.textContent='Jumps Routines';const caption=element('small','Prepare · Activate · Recover','ph-routine-caption');const label=element('div');heading.before(label);label.append(heading,caption);}if(link)link.textContent='Open Jumps Routines →';routines.setAttribute('aria-label','Jumps routines');}
    }
    const renderEducation=()=>{
      const items=(model.toolkits||[]).slice();
      if(saintsCoach)items.sort((a,b)=>({LJ:0,TJ:1}[a.id]??2)-({LJ:0,TJ:1}[b.id]??2));
      if(!saintsCoach){for(const item of items)host.append(toolkit(item,actions.lesson,role));return;}
      if(!items.length)return;
      const section=element('section',null,'ph-coach-education');
      section.append(element('h2','My Toolkits'),element('p','Understand the movement. Coach with purpose.'));
      const jumps=items.filter(item=>['LJ','TJ'].includes(item.id));
      if(jumps.length){
        const body=element('div',null,'ph-plyo-body');
        body.append(element('p','Control. React. Connect. Explore mechanics, movement and practice in your assigned jump lessons.'));
        const focus=element('section',null,'ph-plyo-focus');focus.append(element('h3','This pilot’s coaching focus'),element('p',p.weeklyObjective||'Follow the published coaching plan.'));
        const names=[...new Set(jumps.flatMap(item=>(item.paths||[]).flatMap(path=>(path.exercises||[]).map(ex=>ex.name))))].filter(name=>/snap down|hop.*stick|broad jump.*stick|hip.lock/i.test(name||''));
        if(names.length){const list=element('ul');for(const name of names)list.append(element('li',name));focus.append(element('h3','Movement examples in your toolkits'),list);}
        const library=element('a','Open movement library →','hub-button secondary');library.href='#/hub/library';focus.append(library);body.append(focus);
        for(const item of jumps){const group=element('section');group.append(element('h3',item.id==='LJ'?'Long Jump':'Triple Jump'));const grid=element('div',null,'ph-grid');
          for(const i of [0,1,2]){if(Array.isArray(item.navigation)&&!item.navigation.some(n=>n[0]===['understand','visualise','apply'][i]))continue;const b=button(titles[i],()=>actions.lesson(item,i,b));grid.append(b);}group.append(grid);body.append(group);}
        section.append(disclosure('Plyometrics & Explosive Power',body));
      }
      for(const item of items){const card=toolkit(item,actions.lesson,role);const name=({LJ:'Long Jump',TJ:'Triple Jump'})[item.id]||item.title;card.querySelector('h2').textContent=name;card.querySelector('.ph-event-title').textContent='Specialist Coaching Toolkit';section.append(disclosure(name+' · Specialist Coaching Toolkit',card));}
      host.append(section);
    };
    const panel=element('section',null,'ph-panel');
    if(p.phase)panel.append(element('small',p.phase,'ph-kicker'));
    panel.append(element('h2',director?'Weekly programme':coach?'Your Coaching Plan':'Your Training'));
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
    const count=Math.max(Number(p.totalWeeks)||0,...available.keys(),1);
    for(let number=1;number<=count;number++){
      const week=available.get(number);
      if(week?.current||week?.href){const a=element('a','W'+number);if(week.current)a.setAttribute('aria-current','page');else a.href=week.href;weeks.append(a);}
      else {const b=button('W'+number,()=>{weekStatus.textContent='Week '+number+' is not available yet. Only published, assigned training can be opened.';});b.className='ph-week-unavailable';b.setAttribute('aria-label','W'+number+' — unavailable');if(saintsCoach){const lock=element('span','', 'ph-lock');lock.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';b.append(lock);}weeks.append(b);}
    }
    panel.append(weeks,weekStatus);
    if(sessions.length)panel.append(element('small',sessions.length+' prescribed '+(sessions.length===1?'session':'sessions'),'ph-count'));
    if(role==='school'||coach){
      const optional=sessions.filter(s=>/\b(optional|extra)\b/i.test([s.requirement,s.title,s.day].join(' '))).length;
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
      if(role==='school'||(coach&&!saintsCoach))detail.append(element('p',/\b(optional|extra)\b/i.test([s.requirement,s.title,s.day].join(' '))?'Optional home day':'Coached session','ph-session-kind'));
      if(!saintsCoach)[s.duration,s.focus,s.requirement].filter(Boolean).forEach(t=>detail.append(element('p',t)));
      const view=element('a',coach?'View coaching session →':'View workout →','hub-button ph-primary');
      view.href='#/hub/session/'+encodeURIComponent(s.id);
      const copies=element('div',null,'ph-grid ph-copy'+(saintsCoach?' ph-coach-actions':''));
      copies.append(button('Copy day',()=>copy([s])),button('Copy week',()=>copy(sessions)));
      detail.append(view);
      if(!model.canCopy)copies.replaceChildren();
      const actionHost=saintsCoach?copies:detail;
      if(model.canCopy||saintsCoach)detail.append(copies);
      actionHost.append(button('Present workout',()=>actions.present(s)));
      if(coach && actions.print)actionHost.append(button('Print workout',()=>actions.print(s)));
      if(coach&&!saintsCoach&&actions.attendance)actionHost.append(button('Attendance register',actions.attendance));
      if(saintsCoach&&actions.printWeek){const printWeek=button('Print week',actions.printWeek);printWeek.className='ph-print-week';detail.append(printWeek);}
      if(saintsCoach){for(const label of ['Print workout','Present workout']){const match=Array.from(actionHost.children).find(b=>b.textContent===label);if(match)actionHost.prepend(match);}}
      if(saintsCoach){const symbols={'Copy day':'M8 8h12v12H8z M16 8V4H4v12h4','Copy week':'M8 8h12v12H8z M16 8V4H4v12h4','Present workout':'M3 4h18v13H3z M9 21l3-4 3 4 M10 8l5 3-5 3z','Print workout':'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z','Print week':'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z','Attendance register':'M8 4H5v17h14V4h-3 M8 2h8v5H8z M8 13l3 3 5-6'};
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
    if(host.dataset.coachLayout!=='saints')return;
    const shell=host.closest('.hub-shell'),intro=host.querySelector('.hub-athlete-compact-intro'),standard=host.querySelector('.hub-premium-standard'),routines=host.querySelector('.hub-premium-routines'),panel=host.querySelector('.ph-panel'),education=host.querySelector('.ph-coach-education');
    if(standard){
      const heading=standard.querySelector('h2');const words=['Trust','Composure','Gratitude','Execute'];
      const marks=['M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11h.01','M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5z','M13 2 4 14h7l-1 8 10-12h-7z'];
      if(heading){heading.replaceChildren();heading.setAttribute('aria-label',words.join(' · '));words.forEach((word,i)=>{const item=element('span',null,'ph-standard-word');const mark=element('span');mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+marks[i]+'"/></svg>';item.append(mark,element('span',word));heading.append(item);});}
    }
    const links=shell.querySelector('.hub-field-links'),feedback=links?.querySelector('a[href="#/hub/coach-feedback"]');
    if(feedback){const row=element('section',null,'ph-coach-feedback');const label=element('span','Weekly Coaching Feedback');label.className='ph-feedback-label';feedback.replaceChildren(label,element('small','Review your group’s development'),element('span','›','ph-row-arrow'));row.append(feedback);(standard||intro).after(row);}
    if(education&&panel)panel.before(education);
    const focus=shell.querySelector('.hub-parent-week-focus'),attendance=shell.querySelector('#ph-attendance');
    if(focus)host.append(focus);
    if(attendance){const summary=attendance.querySelector('summary');if(summary)summary.textContent='Team & Attendance';host.append(attendance);}
    if(links)host.append(links);
  }
  global.DuPerformanceHub={mount,titles,finishSaintsCoach};
})(globalThis);
