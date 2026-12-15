(function(root){
'use strict';
const css=`
.du400-preview{box-sizing:border-box;max-width:760px;margin:0 auto;color:var(--hub-text,#f5f1e8);background:var(--hub-bg,#204735);border:1px solid var(--hub-line,rgba(199,162,90,.3));border-radius:16px;padding:clamp(14px,4vw,24px);font:16px/1.5 Inter,system-ui,sans-serif}
.du400-preview *{box-sizing:border-box}.du400-preview [hidden]{display:none!important}
.du400-preview h1{font:700 clamp(27px,6vw,38px)/1.15 Inter,system-ui,sans-serif;color:var(--hub-text,#f5f1e8);margin:10px 0 14px}
.du400-preview h2{font:650 20px/1.3 Inter,system-ui,sans-serif;color:var(--hub-text,#f5f1e8);margin:12px 0}
.du400-preview .du400-title{color:var(--gold-soft,#dcc38c);font-size:clamp(23px,5vw,30px)}
.du400-preview p{color:var(--hub-muted,#b4c2b7);margin:6px 0 12px;font-size:16px}
.du400-kicker{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--gold-soft,#dcc38c)}
.du400-panel{border:1px solid var(--hub-line,rgba(199,162,90,.3));border-radius:13px;padding:14px;margin:16px 0}
.du400-preview button{font:inherit;cursor:pointer;color:var(--hub-muted,#b4c2b7);background:transparent;border:1px solid transparent;border-radius:10px;padding:8px 5px;min-height:42px}
.du400-preview button:focus-visible,.du400-preview summary:focus-visible{outline:2px solid var(--gold-soft,#dcc38c);outline-offset:3px}
.du400-preview button[aria-pressed=true]{background:var(--hub-panel-2,#315c47);color:var(--hub-text,#f5f1e8);border-color:var(--hub-line,rgba(199,162,90,.3));font-weight:700}
.du400-weeks,.du400-days{display:grid;gap:5px;margin:10px 0;grid-template-columns:repeat(4,minmax(0,1fr))}
.du400-days{grid-template-columns:repeat(5,minmax(0,1fr))}
.du400-days button,.du400-weeks button{min-width:0;font-size:14px}
.du400-lessons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.du400-lessons details{min-width:0;background:var(--hub-panel,#28513e);border:1px solid transparent;border-radius:12px;padding:13px;align-self:start}
.du400-lessons details[open]{grid-column:1/-1;border-color:var(--gold-soft,#dcc38c)}
.du400-lessons summary{cursor:pointer;font-size:17px;font-weight:600;color:var(--hub-text,#f5f1e8);overflow-wrap:anywhere;list-style:none}
.du400-lessons summary::-webkit-details-marker{display:none}
.du400-lessons summary small{display:block;font-size:13px;color:var(--hub-muted,#b4c2b7);font-weight:400;margin-top:3px}
.du400-lessons p{font-size:14px}.du400-icon{display:block;width:23px;height:23px;color:var(--gold-soft,#dcc38c);margin-bottom:7px}
.du400-muted{font-size:12px!important;color:var(--hub-muted,#b4c2b7)!important}
.du400-track{width:100%;height:auto;display:block;margin:12px 0}
.du400-preview .du400-cue{text-align:center;color:var(--gold-soft,#dcc38c);margin:8px 0 16px;font-weight:500}
@media(max-width:350px){.du400-preview{padding:10px}.du400-panel{padding:9px}.du400-lessons{gap:5px}.du400-lessons details{padding:9px}}
`;
const make=(d,tag,txt,cls)=>{const n=d.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const add=(parent,...nodes)=>{parent.append(...nodes);return parent;};
const button=(d,text,fn)=>{const n=make(d,'button',text);n.type='button';n.addEventListener('click',fn);return n;};
const svgNode=(d,tag,attrs)=>{const n=d.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
function track(d){
 const svg=svgNode(d,'svg',{viewBox:'0 0 320 125',class:'du400-track',role:'img','aria-label':'Conceptual 400m running track'});
 svg.append(svgNode(d,'rect',{x:39,y:14,width:242,height:97,rx:48,fill:'var(--hub-panel,#28513e)',stroke:'var(--hub-gold,#c7a25a)','stroke-width':2}));
 for(let i=0;i<4;i++)svg.append(svgNode(d,'rect',{x:44+i*5,y:19+i*5,width:232-i*10,height:87-i*10,rx:43-i*5,fill:'none',stroke:'var(--hub-muted,#b4c2b7)','stroke-width':.8}));
 svg.append(svgNode(d,'rect',{x:64,y:39,width:192,height:47,rx:23,fill:'var(--hub-bg,#204735)'}));
 const label=svgNode(d,'text',{x:160,y:68,'text-anchor':'middle','font-size':19,fill:'var(--gold-soft,#dcc38c)','font-weight':'bold'});label.textContent='400m';svg.append(label);
 svg.append(svgNode(d,'path',{d:'M160 106 H232 M224 101 L232 106 L224 111',stroke:'var(--gold-soft,#dcc38c)','stroke-width':2.5,'stroke-linecap':'round',fill:'none'}));return svg;
}
const labels={Understand:['Learn the event','M3 5 Q8 3 12 7 Q16 3 21 5 V19 Q16 17 12 21 Q8 17 3 19Z M12 7V21'],Visualise:['See the race','M3 3H21V21H3Z M4 15l5-5 4 4 6-7'],Apply:['Train with purpose','M8 3c-5 0-5 10 0 10s5-10 0-10 M16 11c-5 0-5 10 0 10s5-10 0-10'],Competition:['Execute with composure','M5 21V3l14 3-4 5 4 4-14-3'],Develop:['Build your foundation','M3 17l6-6 4 4 8-9 M15 6h6v6'],Reflect:['Review and improve','M5 5h14v16H5z M9 5V2h6v3 M8 13l3 3 5-6']};
function icon(d,title){const svg=svgNode(d,'svg',{viewBox:'0 0 24 24',class:'du400-icon',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});svg.append(svgNode(d,'path',{d:labels[title][1]}));return svg;}
function render(d,entry,p){
 const body=make(d,'div',undefined,'du400-body');
 add(body,make(d,'span','DU AIRLINES · PERFORMANCE HUB','du400-kicker'),make(d,'h1','Hi '+p.name+' 👋🏾'),make(d,'h2','400m Programme','du400-title'),make(d,'p','Road to ZUSA 2027'));
 const training=make(d,'section',undefined,'du400-panel'),weeks=make(d,'div',undefined,'du400-weeks'),days=make(d,'div',undefined,'du400-days'),dose=make(d,'div'),future=make(d,'p');
 weeks.setAttribute('aria-label','Programme week');days.setAttribute('aria-label','Training day');
 dose.setAttribute('aria-live','polite');future.setAttribute('aria-live','polite');
 let w=0,day=0;
 const wb=[],db=[];
 function draw(){
  wb.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===w)));
  db.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===day)));
  days.hidden=w!==0;dose.hidden=w!==0;future.hidden=w===0;
  dose.replaceChildren(make(d,'h2',p.days[day].title),make(d,'p',p.days[day].prescription));
  future.textContent='Planned progression: '+p.weeks[w]+' minutes × 3 conversational runs. Future weeks require coach review; no daily prescription published.';
 }
 p.weeks.forEach((_,i)=>{const b=button(d,'W'+(i+1),()=>{w=i;draw()});wb.push(b);weeks.append(b)});
 p.days.forEach((x,i)=>{const b=button(d,x.short,()=>{day=i;draw()});b.setAttribute('aria-label',x.label);db.push(b);days.append(b)});
 add(training,make(d,'span','PHASE 01 — AEROBIC FOUNDATION','du400-kicker'),make(d,'h2','Your Training'),weeks,days,dose,future);draw();body.append(training);
 const lessons=make(d,'section'),grid=make(d,'div',undefined,'du400-lessons');
 add(lessons,make(d,'h2','Develop your 400m'),track(d),make(d,'p','Build. Establish. Commit. Finish.','du400-cue'));
 for(const title of Object.keys(labels)){
  const lesson=p.lessons.find(x=>x.title===title);
  const card=make(d,'details'),summary=make(d,'summary');add(summary,icon(d,title),make(d,'span',title),make(d,'small',labels[title][0]));card.append(summary);
  if(title==='Understand')card.append(make(d,'h2','Master the Art of the 400m'));
  lesson.lines.forEach(line=>card.append(make(d,'p',line)));grid.append(card);
 }
 add(lessons,grid);body.append(lessons);body.append(make(d,'p','Founder review · read-only · future weeks are not published.','du400-muted'));
 entry.replaceChildren(make(d,'style',css),body);
}
async function mount({main,load,isCurrent}){
 if(!main||!isCurrent()||main.querySelector('[data-du400-entry]'))return;
 const eligible=await load('eligibility');
 if(!eligible?.eligible||!isCurrent()||!main.isConnected||main.querySelector('[data-du400-entry]'))return;
 const d=main.ownerDocument,entry=make(d,'section',undefined,'du400-preview');entry.dataset.du400Entry='true';entry.setAttribute('aria-label','400m Programme review');
 // This is a presentation-only substitution after the existing server identity gate.
 // No programme records are modified; ordinary parents retain their original DOM.
 add(entry,make(d,'style',css),make(d,'p','Loading 400m Programme…'));main.replaceChildren(entry);
 try{
  const p=await load('preview');
  if(!isCurrent()||!entry.isConnected)return;
  if(!p||!Array.isArray(p.days)||p.days.length!==5||!Array.isArray(p.weeks)||p.weeks.length!==4||!Array.isArray(p.lessons)||Object.keys(labels).some(title=>!p.lessons.some(x=>x.title===title&&Array.isArray(x.lines))))throw Error('Invalid preview');
  render(d,entry,p);
 }catch{if(isCurrent()&&entry.isConnected)entry.replaceChildren(make(d,'style',css),make(d,'p','Preview unavailable. Please refresh or sign in again.'))}
}
const api={mount,render};if(typeof module==='object'&&module.exports)module.exports=api;else root.Du400Preview=api;
})(typeof globalThis==='object'?globalThis:this);
