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
    if (event === '400' || event === '800') {
      box.innerHTML = '<svg viewBox="0 0 320 112" aria-hidden="true">'+[0,5,10,15,20].map(n=>'<rect x="'+(12+n)+'" y="'+(6+n)+'" width="'+(296-2*n)+'" height="'+(98-2*n)+'" rx="'+(49-n)+'"/>').join('')+'<path d="M164 103h63l-7-5m7 5-7 5"/></svg>';
      box.append(element('b',event+'m'));
    } else {
      const lines = {TJ:'M6 84Q52 4 94 84Q133 21 170 84Q225 -4 289 84',LJ:'M6 84H99Q177 -14 289 84','100':'M6 84Q45 83 100 46T289 22','200':'M6 84Q30 6 117 26T289 50'};
      box.innerHTML='<svg viewBox="0 0 300 100" aria-hidden="true"><path d="M4 85h290"/><path d="'+(lines[event]||'M6 84Q56 4 103 84Q151 4 198 84Q247 4 293 84')+'"/></svg>';
    }
    return box;
  }
  function toolkit(data, openLesson) {
    const section=element('section',null,'ph-education');
    section.append(element('h2',data.title),illustration(data.id),element('p',data.cue,'ph-cue'));
    const grid=element('div',null,'ph-grid');
    titles.forEach((title,i)=>{
      const b=button('',()=>openLesson(data,i,b));
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';
      b.append(element('strong',title),element('small',captions[i]));
      grid.append(b);
    });
    section.append(grid);
    return section;
  }
  function mount(host, model, actions) {
    const {programme:p, sessions, role}=model;
    const coach=role==='coach', director=role==='director';
    host.dataset.role=role;
    const intro=element('header',null,'hub-athlete-compact-intro');
    intro.append(element('h1',director?'Programme Overview':coach&&model.greeting!=='Your coaching plan'&&!/^Hi, /i.test(model.greeting)?'Hi, '+model.greeting:model.greeting),element('h2',p.title),element('p',p.sport));
    host.replaceChildren(intro);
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
    const weeks=element('nav',null,'ph-tabs');weeks.setAttribute('aria-label','Published weeks');
    for(const week of model.weeks){
      const a=element('a','W'+week.number);
      if(week.current)a.setAttribute('aria-current','page');else a.href=week.href;
      weeks.append(a);
    }
    panel.append(weeks);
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
    if(!sessions.length){panel.append(element('p','No published training days.'));for(const item of model.toolkits||[])host.append(toolkit(item,actions.lesson));return;}
    const days=element('div',null,'ph-tabs');days.setAttribute('role','group');days.setAttribute('aria-label','Training days');
    const detail=element('section'),status=element('p');status.setAttribute('role','status');
    const buttons=sessions.map((s,i)=>button('Day '+(i+1),()=>select(i)));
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
      if(role==='school'||coach)detail.append(element('p',/\b(optional|extra)\b/i.test([s.requirement,s.title,s.day].join(' '))?'Optional home day':'Coached session','ph-session-kind'));
      [s.duration,s.focus,s.requirement].filter(Boolean).forEach(t=>detail.append(element('p',t)));
      const view=element('a',coach?'View coaching session →':'View workout →','hub-button ph-primary');
      view.href='#/hub/session/'+encodeURIComponent(s.id);
      const copies=element('div',null,'ph-grid ph-copy');
      copies.append(button('Copy day',()=>copy([s])),button('Copy week',()=>copy(sessions)));
      detail.append(view);
      if(model.canCopy)detail.append(copies);
      detail.append(button('Present workout',()=>actions.present(s)));
      if(coach && actions.print)detail.append(button('Print workout',()=>actions.print(s)));
      if(coach&&actions.attendance)detail.append(button('Attendance register',actions.attendance));
    }
    select(0);
    if(coach && actions.printWeek)panel.append(button('Print week',actions.printWeek));
    if(coach&&Array.isArray(model.roster)){
      const roster=element('ul');model.roster.forEach(person=>roster.append(element('li',person.display_name||person.displayName||'Athlete')));
      host.append(disclosure('Athlete roster',roster));
    }
    for(const item of model.toolkits||[])host.append(toolkit(item,actions.lesson));
  }
  global.DuPerformanceHub={mount,titles};
})(globalThis);
