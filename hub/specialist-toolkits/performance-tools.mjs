import {pace,race,ladder,approachGuide} from './performance-tools-core.mjs?v=1.4.0';
const toolLabels={pace:'Plan your session',race:'Race execution',steps:'DU Acceleration Ladder',approach:'DU Approach Lab',quality:'Movement quality'};
const placements={pace:['apply','plan'],race:['competition'],steps:['apply'],approach:['apply','reflect'],quality:['apply','reflect']};
const fmt=x=>x.toFixed(1),range=(a,b)=>fmt(a)+'–'+fmt(b)+'s';
function element(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x}
export function mountPerformanceTools(host,data,event,page){
 if(data?.version!=='1.4.0'||!Object.hasOwn(data.eventTools||{},event))return;
 const allowed=data.eventTools[event].filter(k=>placements[k]?.includes(page)||page==='event');
 if(!allowed.length)return;
 const panel=element('section');panel.className='hub-card';panel.dataset.performanceTools='1.4.0';
 panel.append(element('small','FOUNDER REVIEW · PERFORMANCE INTELLIGENCE V1.4'),element('h3','Practical Performance Tools'),element('p','Learn it. Calculate it. Take it to practice.'),element('p',data.notice));
 const nav=element('div'),form=element('div'),out=element('pre');out.style.whiteSpace='pre-wrap';out.style.overflowWrap='anywhere';out.setAttribute('aria-live','polite');
 const status=element('p');status.setAttribute('role','status');const copy=element('button','Copy trackside card');copy.type='button';copy.className='hub-button';copy.disabled=true;
 let valid=false,card='';
 function publish(text){valid=true;card='DU AIRLINES | V1.4 PRIVATE FOUNDER REVIEW\n'+text+'\n'+data.notice;out.textContent=card;copy.disabled=false;status.textContent=''}
 function fail(error){valid=false;card='';out.textContent=error.message||'Check inputs.';copy.disabled=true;status.textContent=''}
 copy.onclick=async()=>{if(!valid)return;try{await navigator.clipboard.writeText(card);status.textContent='Copied.'}catch{status.textContent='Clipboard unavailable. Select the card text and copy it.'}};
 function field(name,items,initial){const l=element('label',name),c=element('select');for(const item of items){const o=element('option',Array.isArray(item)?item[1]:String(item));o.value=String(Array.isArray(item)?item[0]:item);c.append(o)}if(initial!==undefined)c.value=String(initial);l.append(c);form.append(l);return c}
 function number(name,value,min,max,step='1'){const l=element('label',name),c=element('input');c.type='number';c.value=String(value);c.min=String(min);c.max=String(max);c.step=step;l.append(c);form.append(l);return c}
 function check(name,initial=false,parent=form){const l=element('label'),c=element('input');c.type='checkbox';c.checked=initial;l.append(c,document.createTextNode(' '+name));parent.append(l);return c}
 function n(c){return c.value.trim()===''?NaN:Number(c.value)}
 function open(k){form.replaceChildren();out.textContent='';status.textContent='';valid=false;copy.disabled=true;let run;
 if(k==='pace'){
  const d=field('Distance (m)',data.distances,200),p=field('Reference average speed (%)',[50,55,60,65,70,75,80,85,90,95],70),reps=number('Repetitions',8,1,30);
  const mode=field('Target basis',[['reference','Age-group planning bands'],['manual','Coach-selected time range']],'reference');
  const box=element('fieldset');box.append(element('legend','Select one or more age groups'));form.append(box);
  const choices=Object.keys(data.benchmarks).flatMap(age=>Object.keys(data.benchmarks[age]).map(sex=>({age,sex,c:check(age+' '+sex,false,box)})));choices[0].c.checked=true;
  const lo=number('Manual fastest target (s)',32,0.1,3600,'0.1'),hi=number('Manual slowest target (s)',35,0.1,3600,'0.1');
  const confirmed=check('Coach has reviewed cross-distance / high-intensity suitability');
  form.append(element('small',data.source));
  run=()=>{const selected=choices.filter(x=>x.c.checked);if(!selected.length)throw Error('Select at least one group.');if(mode.value==='manual'&&selected.length!==1)throw Error('Select one cohort for a manual target.');return selected.map(x=>{let r=pace(data,{age:x.age,sex:x.sex,d:n(d),p:n(p),reps:n(reps),mode:mode.value,lo:n(lo),hi:n(hi),confirmed:confirmed.checked});return x.age+' '+x.sex+' | '+n(reps)+' × '+n(d)+'m | '+r.volume+'m per group\n'+r.basis+(mode.value==='reference'?' at '+n(p)+'%':'')+'\n'+r.groups.map(g=>g.name+': '+range(g.lo,g.hi)+(n(d)>100?' | average 100m pace '+range(g.lo*100/n(d),g.hi*100/n(d)):'')).join('\n')}).join('\n\n')+'\nSame target each rep; recovery as programmed. Average checkpoints are not measured splits.'};
 }else if(k==='race'){
  if(event==='100')run=()=>data.sprint.join('\n')+'\nStay composed and sprint through the finish.';
  else{const goal=number('Race goal (seconds)',event==='200'?24:event==='400'?52:121,1,3600,'0.1');const profiles=data['profiles'+event];const labels=event==='200'?{attack:'Assertive bend',balanced:'Balanced rhythm',finish:'Strong finish focus'}:event==='400'?{fast:'Assertive opening',balanced:'Balanced rhythm',controlled:'Controlled opening'}:data.names800;
  const pattern=field('Race pattern',Object.keys(profiles).map(x=>[x,labels[x]||x]),event==='800'?'even':'balanced');
  run=()=>{const rows=race(data,event,n(goal),pattern.value);return (event==='400'?'The 300 Principle':event+'m race execution')+' | '+labels[pattern.value]+'\n'+rows.map(x=>x.distance+'m: '+fmt(x.cumulative)+'s | segment '+fmt(x.segment)+'s').join('\n')+'\n'+(event==='800'?data.notes800[pattern.value]||'Explore race rhythm.':event==='400'?'Reach 300m ready to compete; final 100m depends on the chosen checkpoint.':'Drive on bend, build rhythm, transition and maintain form through finish.')+'\nMathematical scenario; not a predicted performance. '+(event==='800'?'Framework research only; 800m is not customer approved.':'')};}
 }else if(k==='steps'){const count=field('Marker count',[7,13],13),shoe=number('Measured shoe length (cm)',27,10,40,'0.5'),finish=field('Acceleration finish distance (m)',[20,30,40,60],30);form.append(element('p','Walk heel-to-toe from the previous marker. Put markers beside the running line.'));run=()=>{const r=ladder(data,n(count),n(shoe),n(finish));return r.markers.map(m=>'Cone '+m.cone+': '+m.gap+' pigeon steps from previous | '+m.total+' from start (~'+m.meters.toFixed(2)+'m)').join('\n')+'\nSeparate finish: '+r.finish+'m. Continue naturally for '+r.remaining.toFixed(1)+'m after final cone.'+(r.clipped?' Markers beyond the finish omitted.':'')+'\nPush. Project. Attack the ground actively. Rise naturally. Never reach or cut the initial push short.'};}
 else if(k==='approach'){const board=field('Where are you taking off?',[['behind','Behind'],['over','Over'],['mixed','Inconsistent']]),amount=field('Approximate shoe lengths',['half','one','two','varies']),repeat=field('How often?',[['single','One attempt'],['repeated','Repeated attempts']]),early=field('Early check mark',[['unknown','Not measured'],['same','Usually consistent'],['off','Often different']]),stable=check('Coach confirms stable mechanics and comparable conditions');run=()=>{const r=approachGuide(data,board.value,repeat.value,early.value,stable.checked);return board.value+' | '+(board.value==='mixed'?'varies':amount.value+' shoe lengths')+'\nWhat might contribute:\n'+r.causes.join('\n')+'\nMovement focus: '+r.cue+'\n'+r.review+(r.adjust?'\n'+r.adjust:'')+'\nRun-through accuracy alone is not take-off accuracy. Review controlled take-off practice.'};}
 else{const q=['Stable posture','Controlled landing','Suitable surface and space','Comfortable controlled movement'].map(x=>({x,c:check(x)}));run=()=>q.map(x=>(x.c.checked?'Observed: ':'Review: ')+x.x).join('\n')+'\nObservation only; no automatic loading or readiness decision.'}
 const update=()=>{try{publish(run())}catch(error){fail(error)}};form.oninput=update;update();
 }
 for(const k of allowed){const b=element('button',toolLabels[k]);b.type='button';b.className='hub-button';b.onclick=()=>open(k);nav.append(b)}
 panel.append(nav,form,out,copy,status);host.append(panel);open(allowed[0]);
}
