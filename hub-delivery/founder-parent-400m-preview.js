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

 // QA-only coach-approved candidate. Never modifies athlete assignments or published data.
 const qaWeek14={"warm":[["WU01","2 × 8"],["MOB01","1 × 8"],["WU03","2 × 6/leg"],["ACT01","1 × 10"],["CORE12","1 × 8/side"],["SPR01","2 × 8/leg"],["PREVIEW-LATERAL","1–2 × 10/side","Start with one set"],["PLY06","1–2 × 10","Start with one set"]],"days":[{"title":"Move Strong","duration":"44 min","focus":"Move with confidence, change direction quickly and become stronger on one leg.","challenge":"The Landing Challenge","goal":"How many of your 12 lateral jump landings can you hold for two seconds? Move fast, land quietly and own your position.","max":12,"blocks":[["Athletic Movement & Agility · 9 min","45–60 sec",[["ACC02","2 × 8/leg"],["PLY23","2 × 3/direction","Hold the landing for two seconds"],["PLY24","2 × 3/side","Land quietly and hold"]]],["Single-Leg Strength · 11 min","45–60 sec",[["STR06","2 × 6/leg","Lower for three seconds, drive up without jumping"],["STR02","2 × 10/leg","Stable step, controlled lowering"],["ACT02","2 × 10/leg"]]],["Athletic Core · Stability & Control · 8 min","15 sec between exercises, 45 sec between rounds",[["CORE01","2 rounds × 10/side"],["CORE08","2 rounds × 8/side"],["CORE03","2 rounds × 25 sec/side"],["CORE06","2 rounds × 20 sec","Use a tuck if needed"]]],["After Training","",[["MOB01","1 × 6/side"],["WU04","1 × 8/side"],["MOB06","30 sec/side"],["MOB03","30 sec/side"]]]]},{"title":"Move Fast","duration":"42 min","focus":"Develop quicker feet, sharper coordination and greater control of your body.","challenge":"The Quick Feet Challenge","goal":"Count clean foot contacts in each 10-second set. Record your best of three prescribed attempts without sacrificing control.","max":null,"blocks":[["Athletic Movement & Quick Feet · 8 min","Walk back for running drills, 45 sec for fast feet",[["SPR02","2 × 15m"],["SPR05","2 × 15m"],["PLY27","3 × 10 sec","Use stable non-slip plate or floor markings"]]],["Hip Strength & Single-Leg Stability · 10 min","30–45 sec",[["ACT06","2 × 12/direction"],["STR03","2 × 8/leg"],["POST01","2 × 25 sec/leg"]]],["Athletic Core · Dynamic Control · 8 min","15 sec between exercises, 45 sec between rounds",[["CORE04","2 rounds × 8/side"],["CORE11","2 rounds × 10/side"],["CORE09","2 rounds × 6/side","Modify with bent knee if needed"],["CORE07","2 rounds × 25 sec"]]],["After Training","",[["MOB07","1 × 8/side"],["MOB08","1 × 6/side"],["MOB05","1 × 8"],["MOB04","45 sec"]]]]},{"title":"Move Explosive","duration":"44 min","focus":"Become more explosive, springy and confident in your jumping ability.","challenge":"The Explosive Jump Challenge","goal":"Reach high, land quietly and hold for two seconds. Can you execute all nine prescribed jumps with power and control?","max":9,"blocks":[["Multidirectional Elasticity & Jumping · 10 min","60–90 sec",[["PLY26","2 × 8 total contacts","Stable non-slip plate or floor markings"],["PLY25","2 × 4 total jumps","Land quietly and hold"],["PLY08","3 × 3","Hold landing for two seconds"]]],["Athletic Strength & Posterior Chain · 10 min","45–60 sec",[["STR01","2 × 10/leg"],["STR10","2 × 8/leg"],["STR05","2 × 6"]]],["Athletic Core · Total Body Control · 8 min","15 sec between exercises, 45 sec between rounds",[["CORE12","2 rounds × 8/side"],["CORE05","2 rounds × 10/side"],["CORE10","2 rounds × 10/side"],["CORE02","2 rounds × 30 sec"]]],["After Training","",[["MOB01","1 × 6/side"],["MOB09","30 sec/side"],["MOB06","30 sec/side"],["MOB03","30 sec/side"]]]]}],"ex":[{"code":"ACC02","title":"Wall Switch","videoUrl":"https://www.youtube.com/shorts/aIRTnxFAZNE"},{"code":"ACT01","title":"Glute Bridge","videoUrl":"https://www.youtube.com/shorts/nD1CM76NlVs"},{"code":"ACT02","title":"Single-Leg Glute Bridge","videoUrl":"https://www.youtube.com/shorts/zZD--pmOBLM"},{"code":"ACT06","title":"Lateral Band Walk","videoUrl":"https://www.youtube.com/shorts/vAUZlEFjM9U"},{"code":"CORE01","title":"Dead Bug","videoUrl":"https://www.youtube.com/shorts/wJbZ9qqVZ2Q"},{"code":"CORE02","title":"Front Plank","videoUrl":"https://www.youtube.com/shorts/cQ7fXKV7LlQ"},{"code":"CORE03","title":"Side Plank","videoUrl":"https://www.youtube.com/shorts/HtGt0ISXRcE"},{"code":"CORE04","title":"Bird Dog","videoUrl":"https://www.youtube.com/shorts/zPEiaA3TIl4"},{"code":"CORE05","title":"Plank Shoulder Tap","videoUrl":"https://www.youtube.com/shorts/-jpIJVsQaFo"},{"code":"CORE06","title":"Hollow Hold","videoUrl":"https://www.youtube.com/shorts/FoEa8jNHFJA"},{"code":"CORE07","title":"Bear Hold","videoUrl":"https://www.youtube.com/shorts/aLwndUO5Mvc"},{"code":"CORE08","title":"Bear Shoulder Tap","videoUrl":"https://www.youtube.com/shorts/DTUL7sb_Ceo"},{"code":"CORE09","title":"Side Plank + Leg Lift","videoUrl":"https://www.youtube.com/shorts/qC7HjKu7uUA"},{"code":"CORE10","title":"Dead Bug Heel Tap","videoUrl":"https://www.youtube.com/shorts/v8u-DWDX6K4"},{"code":"CORE11","title":"Plank Knee Drive","videoUrl":"https://www.youtube.com/shorts/bJtHsgKpyd0"},{"code":"CORE12","title":"Bear Series — Opposite Toe Touch","videoUrl":"https://www.youtube.com/shorts/Tpp9h6tXNY8"},{"code":"MOB01","title":"90/90 Hip Rotation","videoUrl":"https://www.youtube.com/shorts/pW9QAqCau3Y"},{"code":"MOB03","title":"Calf Stretch","videoUrl":"https://www.youtube.com/shorts/iHlzoeOT9ZA"},{"code":"MOB04","title":"Diaphragmatic Breathing","videoUrl":"https://www.youtube.com/shorts/gSrUPWTSU-g"},{"code":"MOB05","title":"Shoulder Airplane","videoUrl":"https://www.youtube.com/shorts/7vF74hmyxPc"},{"code":"MOB06","title":"Couch Stretch","videoUrl":"https://www.youtube.com/shorts/wEe7pfcm8ns"},{"code":"MOB07","title":"Seated Pigeon — Knee-to-Chest Rock","videoUrl":"https://www.youtube.com/shorts/Uj7FxJRnja8"},{"code":"MOB08","title":"Seated Pigeon — Knee Push Away","videoUrl":"https://www.youtube.com/shorts/ZkRmZh3gxLU"},{"code":"MOB09","title":"Seated Pigeon — Figure-4 Forward Lean","videoUrl":"https://www.youtube.com/shorts/aYdisAtwlNA"},{"code":"PLY06","title":"Forward / Backward Pogos","videoUrl":"https://www.youtube.com/shorts/_cOsAkPbA-Q"},{"code":"PLY08","title":"Jump Squat + Stick","videoUrl":"https://www.youtube.com/shorts/v20rnNpFVfE"},{"code":"PLY23","title":"5-Step Lateral Shuffle + Stick Landing","videoUrl":"https://www.youtube.com/shorts/zJNxaJSvFoM"},{"code":"PLY24","title":"Lateral Jump + Stick Landing","videoUrl":"https://www.youtube.com/shorts/UlID9Wj5fnQ"},{"code":"PLY25","title":"Forward & Backward Jumps + Stick Landing","videoUrl":"https://www.youtube.com/shorts/aaDMnNpqBoY"},{"code":"PLY26","title":"Continuous Small Forward & Backward Jumps on Plate","videoUrl":"https://www.youtube.com/shorts/xHKXi1p58Uk"},{"code":"PLY27","title":"Continuous Fast Feet on Plate","videoUrl":"https://www.youtube.com/shorts/5hZWkAv7l00"},{"code":"POST01","title":"Hip-Lock Hold","videoUrl":"https://www.youtube.com/shorts/oWW7nZgqUNQ"},{"code":"SPR01","title":"A-March","videoUrl":"https://www.youtube.com/shorts/4lQsMyKRRn8"},{"code":"SPR02","title":"A-Skip","videoUrl":"https://www.youtube.com/shorts/V2OsnUiq4Ac"},{"code":"SPR05","title":"Dribble Run","videoUrl":"https://www.youtube.com/shorts/HKykH7ctpbo"},{"code":"STR01","title":"Split Squat","videoUrl":"https://www.youtube.com/shorts/fq72qz8JHtU"},{"code":"STR02","title":"Step-Up","videoUrl":"https://www.youtube.com/shorts/Tdn9-s7-YPc"},{"code":"STR03","title":"Single-Leg RDL","videoUrl":"https://www.youtube.com/shorts/o1SF5gKsVH0"},{"code":"STR05","title":"Bridge Walkout","videoUrl":"https://www.youtube.com/shorts/EdyfB2_DkC8"},{"code":"STR06","title":"Single-Leg Eccentric Box Squat — Explosive Up","videoUrl":"https://www.youtube.com/shorts/C6DJkHnaJH0"},{"code":"STR10","title":"Step Down","videoUrl":"https://www.youtube.com/shorts/a7E7kEeTsTc"},{"code":"WU01","title":"Ankle Rock","videoUrl":"https://www.youtube.com/shorts/6Dlac5mxD6k"},{"code":"WU03","title":"Walking Lunge + Rotation","videoUrl":"https://www.youtube.com/shorts/e6BRge-9RdY"},{"code":"WU04","title":"Adductor Rock-Back","videoUrl":"https://www.youtube.com/shorts/VQOIhPcPNZA"},{"code":"PREVIEW-LATERAL","title":"Lateral Pogos","videoUrl":""}]};
 const qaMovementInstructions={"WU01":"Stand in a split stance with the front heel down. Slowly drive the front knee forward over the toes, then return.","MOB01":"Sit with both knees bent at about 90 degrees. Rotate both knees gently to the other side, staying within a comfortable range.","WU03":"Step into a controlled forward lunge, then rotate your chest toward the front leg. Stand tall and alternate.","ACT01":"Lie on your back with knees bent. Press through your feet, squeeze your glutes and lift your hips without arching your lower back.","CORE12":"Start in a bear position with knees hovering. Reach one hand toward the opposite foot, return under control and alternate.","SPR01":"March forward with tall posture, lifting one knee toward hip height and driving the opposite arm. Place the foot underneath your hips.","PREVIEW-LATERAL":"Make small springy jumps from side to side with both feet. Keep contacts quiet and stay within a comfortable range.","PLY06":"Make small two-foot rebounds forward and backward, keeping knees soft and contacts light.","ACC02":"Lean into a wall with your body straight. Lift one knee, then switch legs quickly while keeping your hips stable.","PLY23":"Shuffle laterally for five controlled steps, then plant and hold the finish for two seconds. Repeat in the other direction.","PLY24":"Jump sideways onto the opposite foot, bend the hip and knee to absorb the landing, and hold your balance.","STR06":"Stand on one leg in front of a stable box. Lower for three seconds to lightly touch the box, then stand up briskly without jumping.","STR02":"Place one foot on a stable low step. Push through that foot to stand tall, then lower slowly without dropping.","ACT02":"Lie on your back with one foot planted and the other lifted. Squeeze the working glute to raise and lower your hips.","CORE01":"Lie on your back with arms up and knees over hips. Extend opposite arm and leg while keeping your lower back gently against the floor.","CORE08":"Start on hands and toes with knees hovering. Tap the opposite shoulder without rotating your hips; alternate slowly.","CORE03":"Lie on one side, elbow under shoulder. Lift your hips and keep your body in a straight line; switch sides.","CORE06":"Lie on your back, brace your trunk and lift shoulders and legs slightly. Bend knees if your lower back lifts.","WU04":"Start on hands and knees with one leg extended to the side. Gently rock hips back, then return.","MOB06":"Place one knee on padding near a wall or support with the other foot forward. Tuck your pelvis gently and stay upright.","MOB03":"Place one foot behind you, heel down and toes forward. Lean gently into the stretch without bouncing.","SPR02":"Skip forward rhythmically, lifting one knee and driving the opposite arm. Land lightly under your body.","SPR05":"Run with short, quick steps and relaxed shoulders. Bring each foot down under your hips without reaching forward.","PLY27":"Alternate quick foot contacts on stable floor markings or a non-slip plate. Stay light, balanced and controlled.","ACT06":"Place a band around your legs if available. Bend your knees slightly and step sideways without letting the knees collapse inward.","STR03":"Balance on one leg with a soft knee. Hinge at the hip as the other leg extends behind, then return tall.","POST01":"Stand tall on one leg and lift the opposite knee toward hip height. Keep your pelvis level and hold.","CORE04":"Start on hands and knees. Reach opposite arm and leg away, pause, then return without arching your back.","CORE11":"Start in a high plank. Bring one knee toward your chest, return and alternate while keeping hips steady.","CORE09":"Hold a side plank and lift the upper leg a small distance without rolling your pelvis. Bend the bottom knee if needed.","CORE07":"Start on hands and toes with knees beneath hips. Hover the knees slightly above the floor and breathe steadily.","MOB07":"Sit with one ankle crossed over the opposite thigh. Gently draw the bent leg toward your chest and rock within a comfortable range.","MOB08":"Sit with one ankle crossed over the opposite thigh. Gently guide the raised knee away without forcing it.","MOB05":"Stand with a slight hip hinge and arms extended. Rotate the shoulders gently while keeping the hips steady.","MOB04":"Lie or sit comfortably. Breathe slowly into your lower ribs and abdomen, then exhale fully without forcing.","PLY26":"Use a stable non-slip plate or floor markings. Make small continuous two-foot jumps forward and backward with soft landings.","PLY25":"Jump forward, land quietly and hold, then jump backward and repeat. Keep hips and knees aligned.","PLY08":"Lower into a comfortable squat, jump upward and land softly on both feet. Hold the landing for two seconds.","STR01":"Stand in a split stance. Bend both knees to lower under control, then drive through the front foot to stand.","STR10":"Stand on a stable low step. Slowly bend the supporting leg to tap the opposite heel down, then return tall.","STR05":"Start in a glute bridge. Take small heel steps away from your hips, then walk them back while keeping hips controlled.","CORE05":"Start in a high plank. Tap the opposite shoulder with one hand while keeping your hips level; alternate.","CORE10":"Lie on your back with knees over hips. Lower one heel to tap the floor, return and alternate without lifting your lower back.","CORE02":"Rest on forearms and toes, elbows beneath shoulders. Brace gently and hold a straight line while breathing.","MOB09":"Sit with one ankle over the opposite thigh. Lean forward gently from the hips until you feel a comfortable stretch."};
 function qaCandidate(programme){
  const sessions=qaWeek14.days.map((day,i)=>({id:'qa-andria-w14-day-'+(i+1),day:'Day '+(i+1),title:day.title,duration:day.duration+' including warm-up and recovery',focus:day.focus,requirement:'Mandatory',prescriptions:[['My Du Airlines Warm-Up','',qaWeek14.warm],...day.blocks].flatMap(([sectionTitle,rest,rows],sectionOrder)=>rows.map(([exerciseCode,dosage,cues])=>({sectionTitle,sectionOrder,exerciseCode,dosage,cues:cues||'',rest}))),athleteNote:'Allow 48 hours between harder sessions. Adjust around volleyball. Stop painful movements; reduce to comfortable mobility and core if soreness affects landing. No extra challenge reps. At 45 minutes omit a final strength set rather than rushing.'}));
  return {...programme,week:14,totalWeeks:16,phase:'Dynamic Athleticism, Reactive Agility & Explosive Strength',weeklyObjective:'Three 42–44 minute sessions including warm-up and recovery.',sessions};
 }
 // Founder-only dashboard. The authenticated parent session and its HUB_STATE
 // remain unchanged: all review navigation and actions stay inside this shell.
 async function mountShared({main,load,isCurrent,normalize,standardHtml,routinesHtml,focusHtml,trainingSessions,assignedRoutines,workoutUI,review}){
  if(!main||!isCurrent()||main.querySelector('[data-founder-shared-preview]'))return;
  const eligible=review ? {eligible:true} : await load('eligibility');
  if(eligible?.eligible!==true||!isCurrent()||!main.isConnected)return;
  let data;
  try{data=review ? review.data : await load('dashboard');}catch{
   if(isCurrent()&&main.isConnected){const note=make(main.ownerDocument,'p','Founder preview unavailable. Your parent account is unchanged.','hub-note-card');main.prepend(note);}
   return;
  }
  if(!isCurrent()||!main.isConnected||main.querySelector('[data-founder-shared-preview]')||data?.readOnly!==true||data?.contentStatus!=='published'||!Array.isArray(data.programme?.sessions)||!Array.isArray(data.exercises)||!Array.isArray(data.toolkits))return;
  const d=main.ownerDocument,shell=main.closest('.hub-shell');
  const original=data; const candidate=review?.qaDefault===true&&data.previewCandidate===true&&review.role==='parent'&&/^volleyball$/i.test(String(data.programme.sport||'').trim())&&Number(data.programme.week)===13&&data.programme.sessions.length>=3; let p=candidate?qaCandidate(data.programme):data.programme;
  if(!shell||!root.DuPerformanceHub||!root.DuHubDelivery)return;
  let exercises=data.exercises.map(ex=>({...ex,coachingNote:ex.coachingCues||'',dosage:ex.defaultDosage||''}));
  if(candidate){const library=new Map(exercises.map(ex=>[ex.code,ex]));exercises=[...exercises.filter(ex=>!qaWeek14.ex.some(item=>item.code===ex.code)),...qaWeek14.ex.map(ex=>({...library.get(ex.code),...ex,description:library.get(ex.code)?.description?.trim()||qaMovementInstructions[ex.code]||''}))];}
  let sessions=trainingSessions(p).filter(s=>s.id&&!s.locked),routines=assignedRoutines(p);
  const entry=make(d,'div');entry.dataset.founderSharedPreview='true';
  const notice=make(d,'p','Founder review · '+(data.athlete?.displayName||'Athlete')+' · published training · read-only','hub-note-card');
  const toggle=button(d,'Review volleyball architecture',async()=>{
   if(toggle.disabled)return;
   toggle.disabled=true;
   try{
    const next=data===original?await load('volleyball-layout'):original;
    if(!isCurrent()||!entry.isConnected||next?.readOnly!==true||!Array.isArray(next.programme?.sessions))return;
    data=next;p=data.programme;
    exercises=data.exercises.map(ex=>({...ex,coachingNote:ex.coachingCues||'',dosage:ex.defaultDosage||''}));
    sessions=trainingSessions(p).filter(s=>s.id&&!s.locked);routines=assignedRoutines(p);
    notice.textContent=data===original?'Founder review · '+(data.athlete?.displayName||'Athlete')+' · published training · read-only':'Founder review · Volleyball Edition · layout sample · read-only';
    toggle.textContent=data===original?'Review volleyball architecture':'Return to existing preview';
    renderDashboard();
   }catch{notice.textContent='Review unavailable. Your current preview is still open.';}
   finally{toggle.disabled=false;}
  });
  if (!review?.school) shell.dataset.athleteTheme='private';
  if (review) main.replaceChildren(entry); else main.replaceChildren(notice,toggle,entry);
  const link=(label,href)=>{const a=make(d,'a',label,'hub-button secondary');a.href=href;return a;};
  const byId=id=>p.sessions.find(s=>s.id===id&&!s.locked);
  const parentRefined=()=> (review?.role || (data===original?'private':'parent'))==='parent';
  const publishedParent=()=>Boolean(review&&!candidate&&parentRefined()&&data.contentStatus==='published');
  const sections=s=>{
   const blocks=normalize(s,exercises,p).sections;
   if(review?.role!=='school')return blocks;
   return blocks.map(b=>({...b,items:b.items.filter(i=>!i.group || (data.formTier && i.group.toLowerCase()===data.formTier.toLowerCase()))})).filter(b=>b.items.length);
  };
  const allSections=s=>{
   const prep=root.DuHubDelivery.preparationFor(p,s);
   return [...prep.routines.flatMap(r=>sections(r)),...sections(s)];
  };
  const copyText=s=>root.DuHubDelivery.copyWorkout({athleteName:data.athlete?.displayName||'Athlete',week:p.week,session:{...s,day:sessions.includes(s)?'Day '+(sessions.indexOf(s)+1):s.day},sections:allSections(s)});
  const selectNav=href=>{
   for(const a of shell.querySelectorAll('.hub-nav a')){if(a.getAttribute('href')===href)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  };
  const back=()=>link('← Back to My Week','#/hub/athlete');
  let selectedDay=0;
  const previewScores=new Map();
  // QA-only controls: never read or write the athlete's live feedback.
  function quickCheckin(){
   const section=make(d,'section',undefined,'ph-panel qa14-checkin');
   section.dataset.qaCheckin='true';
   section.append(make(d,'h2','Athlete check-in'),make(d,'p','Your feedback helps Coach Du plan your next session. About 2 minutes.'));
   const details=make(d,'details',undefined,'qa14-disclosure');
   details.append(make(d,'summary','Open check-in'));
   const form=make(d,'form',undefined,'qa14-feedback-form');
   const questions=[
    ['body','How is your body feeling?',[['great','😊 Great'],['okay','🙂 Okay'],['sore','😕 Sore'],['pain','Pain or unwell']]],
    ['effort','How did the workout feel?',[['easy','Easy'],['right','Just right'],['hard','Hard'],['too-hard','Too hard']]],
    ['duration','How long did it take?',[['under30','Under 30 min'],['30to45','30–45 min'],['over45','Over 45 min']]],
    ['enjoyment','Did you enjoy the workout?',[['yes','👍 Yes'],['mixed','😐 Mixed'],['no','👎 No']]],
    ['favorite','What did you like most?',[['movement','Movement'],['jumping','Jumping'],['strength','Strength'],['core','Core'],['none','Nothing yet']]]
   ];
   const warning=make(d,'p','Stop painful exercise and tell your parent or guardian and Coach Du. Use the existing safety reporting process.','qa14-safety');warning.hidden=true;warning.setAttribute('role','status');
   for(const [name,label,options] of questions){
    const field=make(d,'fieldset');field.append(make(d,'legend',label));
    const choices=make(d,'div',undefined,'qa14-choices');
    for(const [value,caption] of options){
     const choice=make(d,'label'),input=make(d,'input');input.type='radio';input.name=name;input.value=value;input.required=true;
     choice.append(input,make(d,'span',caption));choices.append(choice);
    }
    field.append(choices);form.append(field);if(name==='body')form.append(warning);
   }
   const note=make(d,'label','Anything Coach Du should know? (optional)','qa14-note');const textarea=make(d,'textarea');textarea.rows=2;textarea.maxLength=500;textarea.placeholder='A quick note';note.append(textarea);
   const submit=make(d,'button','Preview check-in','hub-button ph-primary');submit.type='submit';
   const status=make(d,'p','Read-only preview · answers are not sent or saved.','qa14-preview-status');status.setAttribute('role','status');
   form.append(note,submit,status);form.addEventListener('change',()=>{warning.hidden=form.elements.body.value!=='pain';});
   form.addEventListener('submit',event=>{event.preventDefault();status.textContent='Preview complete. No feedback was sent or saved.';});
   details.append(form);section.append(details);return section;
  }
  function illustrativeProgress(progress){
   progress.classList.add('qa14-progress');progress.replaceChildren(make(d,'h2','My Progress'),make(d,'p','See where you started and how far you’ve come.'));
   const details=make(d,'details',undefined,'qa14-disclosure');const summary=make(d,'summary','View full progression');
   const tiles=make(d,'div',undefined,'qa14-progress-tiles'),cards=make(d,'div',undefined,'qa14-progress-cards');
   const rows=Array.isArray(data.athlete?.assessments)?data.athlete.assessments:[];
   for(const [metric,label] of [['three_step_vertical','Three-step vertical'],['broad_jump','Broad jump'],['standing_vertical','Standing vertical']]){
    const result=rows.find(row=>row?.metric===metric&&Number.isFinite(row.value)&&row.value>0&&['in','cm','m'].includes(row.unit)&&typeof row.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(row.date));
    const baseline=result&&Number.isFinite(result.baseline)&&result.baseline>0?result.baseline:null;
    const change=baseline===null?null:(result.value-baseline)/baseline*100;
    const pct=change===null?'—':(change>0?'+':'')+change.toFixed(1)+'%';
    const tile=make(d,'div',undefined,'qa14-progress-tile');tile.append(make(d,'small',label),make(d,'strong',pct,change>0?'qa14-gain':''));tiles.append(tile);
    const card=make(d,'section',undefined,'qa14-progress-metric');card.append(make(d,'h3',label));
    if(!result){card.append(make(d,'p','Awaiting recorded assessment'));cards.append(card);continue;}
    const current=result.value+' '+result.unit;
    if(baseline===null){card.append(make(d,'p','Now: '+current),make(d,'small','Baseline not recorded'));cards.append(card);continue;}
    const line=make(d,'div',undefined,'qa14-comparison');line.append(make(d,'span','Started: '+baseline+' '+result.unit),make(d,'span','→'),make(d,'strong','Now: '+current),make(d,'strong',pct,change>0?'qa14-gain':''));card.append(line);
    const max=Math.max(baseline,result.value);
    for(const [name,value] of [['Started',baseline],['Now',result.value]]){
     const row=make(d,'div',undefined,'qa14-bar-row'),track=make(d,'div',undefined,'qa14-bar-track'),fill=make(d,'div',undefined,name==='Now'?'qa14-bar-now':'qa14-bar-start');fill.style.width=100*value/max+'%';track.setAttribute('aria-hidden','true');track.append(fill);row.append(make(d,'small',name),track,make(d,'small',value+' '+result.unit));card.append(row);
    }
    cards.append(card);
   }
   progress.append(tiles);details.append(summary,cards);progress.append(details);
  }
  function renderDashboard(){
   selectNav('#/hub/athlete');
   const host=make(d,'div',undefined,'ph-hub'),extras=make(d,'div');
   extras.innerHTML=standardHtml+(data===original?routinesHtml:'')+focusHtml(p.weeklyObjective);
   if(data!==original){
    const routine=make(d,'section',undefined,'hub-premium-routines');
    routine.append(make(d,'h2','My Routines'),link('Open My Routines →','#/hub/routines'));
    extras.append(routine);
   }
   const links=make(d,'div',undefined,'hub-field-links');links.append(link(review?.role==='coach'?'Weekly coaching feedback':'Athlete check-in',review?.role==='coach'?'#/hub/coach-feedback':'#/hub/feedback'),link('Movement library','#/hub/library'));
   entry.replaceChildren(host,extras,links);
   root.DuPerformanceHub.mount(host,{role:review?.role || (data===original?'private':'parent'),programme:p,sessions,weeks:[{number:p.week,current:true}],metrics:review?.metrics,roster:data.roster,assessments:parentRefined()?data.athlete?.assessments:undefined,toolkits:data.toolkits,greeting:'Hi, '+(review?.label||data.athlete?.displayName||'Athlete'),canCopy:review ? review.canCopy : data===original,plyometricMovements:[]},{
    present:s=>renderWorkout(s.id,true),view:s=>renderWorkout(s.id),copyText,
    ...(publishedParent()?{readOnlyPublishedReview:true,daySections:s=>normalize(s,exercises,{...p,separateWarmups:true}).sections,dayRoutineLinks:s=>root.DuHubDelivery.routineCards(p,s).map((card,i)=>({title:card.title,sectionTitle:card.sectionTitle,href:'#/hub/routines/day/'+encodeURIComponent(s.id)+'/'+i}))}:{}),
    print:review?.role==='coach'?s=>{renderWorkout(s.id);root.print();}:null,
    lesson:(event,i,trigger)=>root.DuPerformanceHub.openAssignedLesson(host,data===original?event:{...event,founderLayoutSample:true},review?.role==='coach'?'coach':'athlete',i,trigger)
   });
   const intro=host.querySelector('.hub-athlete-compact-intro'),standard=extras.querySelector('.hub-premium-standard'),routine=extras.querySelector('.hub-premium-routines');
   if(review?.role==='director'){extras.remove();links.remove();}
   else {if(standard)intro.after(standard);if(routine)(standard||intro).after(routine);}
   root.DuPerformanceHub.finishSaintsCoach(host);
   if(review?.role==='school'&&!data.formTier)entry.append(make(d,'p','Training group pending. Group-specific prescriptions appear once assigned.'));
   if(parentRefined()){
    // Retain the existing read-only Founder progression navigation alongside verified results.
    if(!publishedParent())host.querySelector('.ph-parent-progress')?.append(link('View full progression','#/hub/journey'));
    if(publishedParent()){
     const buttons=Array.from(host.querySelectorAll('.ph-days button'));
     buttons.forEach((b,i)=>b.addEventListener('click',()=>{selectedDay=i;}));
     if(selectedDay>0)buttons[selectedDay]?.click();
    }
    if(candidate){
     const standard=host.querySelector('.hub-premium-standard')||intro;
     const progress=host.querySelector('.ph-parent-progress');
     const panel=Array.from(host.querySelectorAll('.ph-panel')).find(n=>n.querySelector('h2')?.textContent==='My Training Week');
     const feedback=host.querySelector('.ph-coach-feedback'),education=host.querySelector('.ph-coach-education');
     host.querySelector('.hub-premium-routines')?.remove();
     const checkin=quickCheckin();
     feedback?.remove();
     standard.after(checkin);
     if(progress){illustrativeProgress(progress);checkin.after(progress);}
     if(panel)(progress||checkin).after(panel);
     if(education&&panel)panel.after(education);
     const tabs=panel?.querySelector('.ph-days'),detail=tabs?.nextElementSibling;
     function showDaySupport(i){
      if(!detail||!sessions[i])return;
      selectedDay=i;detail.querySelector('[data-qa-day-support]')?.remove();
      const day=qaWeek14.days[i],session=sessions[i],group=make(d,'section',undefined,'ph-panel');
      group.dataset.qaDaySupport='true';group.style.marginTop='1rem';
      group.append(make(d,'h3','My Routines'),make(d,'small','Day '+(i+1)+' · Prepare · Recover'));
      const pair=make(d,'div',undefined,'ph-parent-actions');
      pair.append(button(d,'My Warm-Up · 11 min',()=>renderWorkout(session.id,false,{sectionTitle:'My Du Airlines Warm-Up'})),button(d,'After Training · 5 min',()=>renderWorkout(session.id,false,{sectionTitle:'After Training'})));
      group.append(pair);
      const challenge=make(d,'details',undefined,'hub-parent-guidance');
      challenge.append(make(d,'summary','My Athletic Challenge · '+day.challenge),make(d,'p',day.goal),make(d,'small','QA practice score · not saved to athlete history'));
      const input=make(d,'input');input.type='number';input.min='0';if(day.max!==null)input.max=String(day.max);input.step='1';input.placeholder='Enter practice score';input.setAttribute('aria-label',day.challenge+' preview score');input.value=previewScores.get(i)||'';input.addEventListener('input',()=>previewScores.set(i,input.value));challenge.append(input);
      const schedule=make(d,'p','Train on alternate days. Take a recovery day between workouts. Stop painful movements and tell your parent or Coach Du.','qa14-session-note');
      group.append(challenge,schedule);detail.append(group);
     }
     const dayButtons=Array.from(tabs?.querySelectorAll('button')||[]);
     dayButtons.forEach((b,i)=>b.addEventListener('click',()=>showDaySupport(i)));
     if(dayButtons[selectedDay])dayButtons[selectedDay].click();else showDaySupport(0);
     entry.prepend(make(d,'p','QA PREVIEW · Week 14 candidate · not published to the athlete','hub-note-card'));
    }
   }
   if(data!==original&&!parentRefined()){
    const progress=make(d,'section',undefined,'duj ph-progress');
    progress.append(make(d,'h2','My Progress'),make(d,'p','Verified assessment results will appear here after Coach Du approves and publishes them. No results are included in this layout sample.'),link('View full progression','#/hub/journey'));
    (host.querySelector('.ph-coach-feedback')||intro).after(progress);
   }
  }
  function renderWorkout(id,present=false,warmupCard=null){
   const s=byId(id);if(!s)return;
   if((candidate||publishedParent())&&sessions.includes(s))selectedDay=sessions.indexOf(s);
   selectNav(warmupCard||routines.includes(s)?'#/hub/routines':'#/hub/athlete');
   const heading=make(d,'div',undefined,'hub-athlete-session-title');
   heading.append(make(d,'h1',warmupCard?(warmupCard.title|| (warmupCard.sectionTitle==='After Training'?'After Training':'My Warm-Up')):(sessions.includes(s)?'Day '+(sessions.indexOf(s)+1)+' · ':'')+s.title),make(d,'p',warmupCard?'Day '+(sessions.indexOf(s)+1):s.duration||''));
   const body=make(d,'section',undefined,'hub-section hub-field-session');
   const toolbar=make(d,'div',undefined,'hub-workout-toolbar');
   const status=make(d,'p','Quick View · read-only');
   const copy=button(d,'Copy Workout',async()=>{try{await root.navigator.clipboard.writeText(copyText(s));status.textContent='Copied.';}catch{const area=make(d,'textarea');area.value=copyText(s);area.readOnly=true;toolbar.append(area);area.select();}});
   toolbar.append(status);if(review ? review.canCopy : data===original)toolbar.append(copy);body.append(toolbar);
   if(data!==original && !s.items?.length && !s.prescriptions?.length){
    body.append(make(d,'p','Layout sample only. No exercise prescriptions or demonstrations are published in this preview.','hub-note-card'));
    entry.replaceChildren(back(),heading,body);return;
   }
   // The founder uses the real workout components, never the active account's workout state.
   if(!workoutUI || typeof workoutUI.sheet!=='function' || typeof workoutUI.sections!=='function' || typeof workoutUI.present!=='function'){
    body.append(make(d,'p','Workout preview unavailable. Please reload.','hub-note-card'));entry.replaceChildren(back(),heading,body);return;
   }
   const blocks=workoutUI.sections(warmupCard?(warmupCard.sessions||[s]).flatMap(source=>sections(source).filter(section=>!warmupCard.sectionTitle||section.title===warmupCard.sectionTitle)):parentRefined()?normalize(s,exercises,{...p,separateWarmups:true}).sections:allSections(s));
   const role=review?.role || (data===original?'private':'parent');
   const presentButton=button(d,'Present workout',()=>{if(isCurrent()&&entry.isConnected)workoutUI.present(presentButton,{readOnly:true,role,refinedParent:parentRefined(),day:candidate?{...s,watch:'',athleteNote:''}:parentRefined()?{...s,watch:notes.join('\n'),athleteNote:''}:s,sections:blocks});});
   presentButton.className='hub-button secondary';presentButton.setAttribute('aria-haspopup','dialog');
   const hasPrescribed=(parentRefined()?root.DuHubDelivery.parentWorkoutParts(blocks).workout:blocks).some(b=>!/Additional movement references/i.test(b.title)&&b.items.length);
   presentButton.disabled=!hasPrescribed;toolbar.append(presentButton);
   const notes=root.DuHubDelivery.parentGuidanceLines([s.watch,s.athleteNote,...(warmupCard?.sessions||[]).flatMap(source=>[source.watch,source.athleteNote])]);
   if(candidate){body.append(make(d,'p','Move with control. Stop painful movements and tell your parent or Coach Du.','qa14-session-note'));}
   else if(parentRefined()){/* The shared sheet renders consolidated coaching guidance. */}
   else for(const note of notes)body.append(make(d,'p',note,'hub-note-card'));
   // Reuse the complete private-athlete sheet with explicit read-only context.
   // No account state, completion controls or mutation handlers are passed.
   body.insertAdjacentHTML('beforeend',workoutUI.sheet(blocks,candidate?{...s,watch:'',athleteNote:''}:parentRefined()?{...s,watch:notes.join('\n'),athleteNote:''}:s,role,parentRefined()));
   entry.replaceChildren(back(),heading,body);
   if(present&&hasPrescribed)presentButton.click();
  }
  function renderRoutines(){
   selectNav('#/hub/routines');entry.replaceChildren(back(),make(d,'h1',parentRefined()?'My Warm-Up':'My Routines'));
   if(candidate){const session=sessions[selectedDay]||sessions[0];entry.replaceChildren(back(),make(d,'h1','My Routines · Day '+(sessions.indexOf(session)+1)),button(d,'My Warm-Up · 11 min',()=>renderWorkout(session.id,false,{sectionTitle:'My Du Airlines Warm-Up'})),button(d,'After Training · 5 min',()=>renderWorkout(session.id,false,{sectionTitle:'After Training'})));return;}
   for(const s of routines)entry.append(link(s.title,'#/hub/session/'+encodeURIComponent(s.id)));
   for(const s of sessions)for(const card of root.DuHubDelivery.routineCards(p,s)){
    if(card.kind==='inline'){
      if(parentRefined())entry.append(button(d,card.title+' · Day '+(sessions.indexOf(s)+1),()=>renderWorkout(s.id,false,card)));
      else entry.append(link(card.title+' · '+s.title,'#/hub/session/'+encodeURIComponent(s.id)));
    }
   }
   if(entry.children.length===2)entry.append(make(d,'p','No separate routines assigned. Follow the warm-up in the prescribed workouts.','hub-note-card'));
  }
  function renderLibrary(){
   selectNav('#/hub/library');entry.replaceChildren(back(),make(d,'h1','Movement library'));
   for(const ex of exercises){const card=make(d,'section',undefined,'hub-card');card.append(make(d,'h2',ex.title||ex.code));if(ex.description)card.append(make(d,'p',ex.description));const url=root.DuHubDelivery.safeVideo(ex.videoUrl,ex.videoId);if(url){const a=link('View demo',url);a.target='_blank';a.rel='noopener noreferrer';card.append(a);}entry.append(card);}
  }
  function handleRoute(href){
   if(['#/hub','#/hub/','#/hub/athlete'].includes(href))renderDashboard();
   else if(href==='#/hub/routines')renderRoutines();
   else if(href.startsWith('#/hub/routines/day/')){const match=href.match(/^#\/hub\/routines\/day\/([^/]+)\/(\d+)$/);if(!match)return false;const s=sessions.find(day=>day.id===decodeURIComponent(match[1]));const card=s&&root.DuHubDelivery.routineCards(p,s)[Number(match[2])];if(!card)return false;renderWorkout(s.id,false,card);}
   else if(href==='#/hub/library')renderLibrary();
   else if(href.startsWith('#/hub/session/')){const id=decodeURIComponent(href.slice('#/hub/session/'.length));if(byId(id))renderWorkout(id);}
   else if(href==='#/hub/feedback'||href==='#/hub/coach-feedback'||href==='#/hub/journey'){
    if(candidate&&href==='#/hub/feedback'){renderDashboard();const checkin=entry.querySelector('[data-qa-checkin]');if(checkin){checkin.querySelector('details').open=true;checkin.scrollIntoView?.({block:'start'});}return true;}
    if(publishedParent()&&href==='#/hub/feedback'&&root.DuWeeklyCheckins?.mountParentPreview){selectNav(href);const formHost=make(d,'div');entry.replaceChildren(back(),make(d,'h1','Athlete check-in'),formHost);root.DuWeeklyCheckins.mountParentPreview(formHost);return true;}
    if((candidate||publishedParent())&&href==='#/hub/journey'){renderDashboard();const progress=entry.querySelector('.qa14-progress');if(progress){const details=progress.querySelector('details');if(details)details.open=true;progress.scrollIntoView?.({block:'start'});}return true;}
    selectNav(href);entry.replaceChildren(back(),make(d,'h1',href.endsWith('feedback')?'Athlete check-in':'My Journey'),make(d,'p','Read-only founder preview. Athlete feedback and completion history are not accessed or changed here.','hub-note-card'));
   }else return false;
   return true;
  }
  shell.addEventListener('click',event=>{
   const a=event.target.closest?.('a[href^="#/hub"]');if(!a||!isCurrent()||!entry.isConnected)return;
   // Never route a review action into the actual parent account.
   event.preventDefault();event.stopImmediatePropagation();
   if(handleRoute(a.getAttribute('href'))){const nav=shell.querySelector('.hub-nav'),menu=shell.querySelector('.hub-menu-button');if(menu?.getAttribute('aria-expanded')==='true')menu.click();entry.scrollIntoView?.({block:'start'});}
  },true);
  renderDashboard();
 }

const api={mount,render,mountShared};if(typeof module==='object'&&module.exports)module.exports=api;else root.Du400Preview=api;
})(typeof globalThis==='object'?globalThis:this);
