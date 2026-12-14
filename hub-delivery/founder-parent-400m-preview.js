(function(root){
'use strict';
const css=`
.du400-preview{box-sizing:border-box;border:1px solid #b69a57;border-radius:16px;padding:16px;background:#102b24;color:#f5f2e9;margin:16px 0}
.du400-preview h2{margin:5px 0;color:#f5f2e9}.du400-preview p{color:#d5dcd4;margin:6px 0 12px}
.du400-dialog{box-sizing:border-box;width:min(100% - 20px,760px);max-height:calc(100dvh - 20px);padding:0;border:1px solid #b69a57;border-radius:18px;background:#0b211b;color:#f5f2e9;overflow:auto}
.du400-dialog::backdrop{background:#07130de8}
.du400-body{padding:clamp(16px,4vw,30px);font-family:Inter,system-ui,sans-serif;line-height:1.5}
.du400-body *{box-sizing:border-box}.du400-body h1{color:#f5f2e9;font-size:clamp(27px,6vw,42px);margin:8px 0 0;line-height:1.12}.du400-body h2{font-size:20px;color:#f5f2e9;margin:12px 0}.du400-body p{margin:6px 0 12px;color:#d6ddd5}
.du400-kicker{font-size:11px;letter-spacing:.13em;text-transform:uppercase;color:#e1c27c;font-weight:700}
.du400-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.du400-body button,.du400-preview button{font:inherit;cursor:pointer;color:#f5f2e9;background:#173c30;border:1px solid #4d6757;border-radius:10px;padding:9px 12px;min-height:42px}
.du400-body button:focus-visible,.du400-preview button:focus-visible,.du400-body summary:focus-visible{outline:2px solid #e5ca83;outline-offset:3px}
.du400-body button[aria-pressed=true]{background:#dcc27e;color:#14251c;border-color:#dcc27e;font-weight:700}
.du400-panel{background:#13372b;border:1px solid #476052;border-radius:14px;padding:14px;margin:12px 0}
.du400-weeks,.du400-days{display:grid;gap:6px;margin:10px 0;grid-template-columns:repeat(4,minmax(0,1fr))}
.du400-days{grid-template-columns:repeat(5,minmax(0,1fr))}
.du400-days button,.du400-weeks button{min-width:0;padding:8px 3px;font-size:13px}
.du400-lessons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.du400-lessons details{min-width:0;background:#123229;border:1px solid #466052;border-radius:11px;padding:12px;align-self:start}
.du400-lessons details[open]{grid-column:1/-1;border-color:#d2b770}
.du400-lessons summary{cursor:pointer;font-size:15px;font-weight:700;color:#f5f2e9;overflow-wrap:anywhere}
.du400-lessons p{font-size:14px}.du400-muted{font-size:12px;color:#c5cfc5}
.du400-track{width:100%;height:auto;display:block;margin:10px 0}
@media(max-width:350px){.du400-body{padding:12px}.du400-lessons{gap:5px}.du400-lessons details{padding:9px}}
`;
const make=(d,tag,txt,cls)=>{const n=d.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const add=(parent,...nodes)=>{parent.append(...nodes);return parent;};
const button=(d,text,fn)=>{const n=make(d,'button',text);n.type='button';n.addEventListener('click',fn);return n;};
function render(d,dialog,p){
 const body=make(d,'div',undefined,'du400-body');
 const top=make(d,'div',undefined,'du400-top');
 add(top,make(d,'span','DU AIRLINES · PERFORMANCE HUB','du400-kicker'),button(d,'Back to parent hub',()=>dialog.close()));
 add(body,top,make(d,'p','Founder review · read-only preview','du400-muted'),make(d,'h1','Hi '+p.name+' 👋'),make(d,'h2','400m Programme'),make(d,'p','Road to ZUSA 2027'),make(d,'span','PHASE 01 — AEROBIC FOUNDATION','du400-kicker'));
 const training=make(d,'section',undefined,'du400-panel'),weeks=make(d,'div',undefined,'du400-weeks'),days=make(d,'div',undefined,'du400-days'),dose=make(d,'div'),future=make(d,'p');
 dose.setAttribute('aria-live','polite');future.setAttribute('aria-live','polite');
 let w=0,day=0;
 const wb=[],db=[];
 function draw(){
  wb.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===w)));
  db.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===day)));
  days.hidden=w!==0;days.style.display=w===0?'grid':'none';
  dose.hidden=w!==0;future.hidden=w===0;
  dose.replaceChildren(make(d,'h2',p.days[day].label+' · '+p.days[day].title),make(d,'p',p.days[day].prescription));
  future.textContent='Planned progression: '+p.weeks[w]+' minutes × 3 conversational runs. Future weeks require coach review; no daily prescription published.';
 }
 p.weeks.forEach((_,i)=>{const b=button(d,'W'+(i+1),()=>{w=i;draw()});wb.push(b);weeks.append(b)});
 p.days.forEach((x,i)=>{const b=button(d,x.short,()=>{day=i;draw()});db.push(b);days.append(b)});
 add(training,make(d,'h2','Your Training'),weeks,days,dose,future,make(d,'p','Weekend: recovery. No target running pace prescribed.','du400-muted'));draw();body.append(training);
 const lessons=make(d,'section'),grid=make(d,'div',undefined,'du400-lessons');
 add(lessons,make(d,'h2','Develop your 400m'),make(d,'p','Build. Establish. Commit. Finish.','du400-kicker'));
 for(const lesson of p.lessons){
  const card=make(d,'details');add(card,make(d,'summary',lesson.title));
  if(lesson.title==='Visualise'){
   const svg=d.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 320 144');svg.setAttribute('class','du400-track');svg.setAttribute('role','img');svg.setAttribute('aria-label','Conceptual 400m track with four race objectives');
   const path=d.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M80 112 H240 A45 45 0 0 0 240 22 H80 A45 45 0 0 0 80 112');path.setAttribute('fill','none');path.setAttribute('stroke','#dcc27e');path.setAttribute('stroke-width','13');svg.append(path);
   [['Build',40,133],['Establish',197,133],['Commit',258,16],['Finish',42,16]].forEach(([label,x,y])=>{const t=d.createElementNS(svg.namespaceURI,'text');t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('fill','#f5f2e9');t.setAttribute('font-size','12');t.textContent=label;svg.append(t)});card.append(svg);
  }
  lesson.lines.forEach(line=>card.append(make(d,'p',line)));grid.append(card);
 }
 add(lessons,grid);body.append(lessons);dialog.replaceChildren(body);
}
async function mount({main,load,isCurrent}){
 if(!main||!isCurrent()||main.querySelector('[data-du400-entry]'))return;
 const eligible=await load('eligibility');
 if(!eligible?.eligible||!isCurrent()||!main.isConnected||main.querySelector('[data-du400-entry]'))return;
 const d=main.ownerDocument,entry=make(d,'section',undefined,'du400-preview');entry.dataset.du400Entry='true';
 const style=make(d,'style',css),dialog=make(d,'dialog',undefined,'du400-dialog');dialog.setAttribute('aria-label','400m Programme founder preview');
 const status=make(d,'p','Only your review account can open this. Existing parent training is unchanged.');
 let opening=false;
 const open=button(d,'Open 400m Programme Preview →',async()=>{
  if(opening||!isCurrent())return;opening=true;open.disabled=true;
  try{
   const p=await load('preview');
   if(!isCurrent()||!entry.isConnected)return;
   if(!p||!Array.isArray(p.days)||p.days.length!==5||!Array.isArray(p.weeks)||p.weeks.length!==4||!Array.isArray(p.lessons)||p.lessons.length!==6)throw Error('Invalid preview');
   render(d,dialog,p);dialog.showModal();
  }catch{if(isCurrent())status.textContent='Preview unavailable. Please refresh or sign in again.'}
  finally{opening=false;open.disabled=false}
 });
 dialog.addEventListener('close',()=>{dialog.replaceChildren();open.focus()});
 add(entry,style,make(d,'span','FOUNDER REVIEW','du400-kicker'),make(d,'h2','400m Programme Preview'),status,open,dialog);
 const intro=main.querySelector('.hub-athlete-compact-intro');if(intro)intro.after(entry);else main.prepend(entry);
}
const api={mount,render};if(typeof module==='object'&&module.exports)module.exports=api;else root.Du400Preview=api;
})(typeof globalThis==='object'?globalThis:this);
