const test=require('node:test'),assert=require('node:assert/strict');
let api={};try{api=require('./delivery.js')}catch{}
const session={id:'day',day:'Monday',title:'Strength',duration:'30 min',objective:'Controlled effort',watch:'No running',athleteNote:'Stop if symptoms return.'};
const sections=[{title:'Standard Warm-Up',items:[{title:'March',dosage:'30 sec',cue:'Tall posture'}]},{title:'Strength',items:[{title:'Bridge',dosage:'2 x 8',rest:'60 sec',cue:'Squeeze glutes',avoid:'Back arch',videoUrl:'https://youtu.be/abcdefghijk'}]}];
test('plain-English doses preserve sets, repetitions, sides, timed holds and breathing',()=>{
 assert.equal(api.explainDose('2 × 8/leg'),'Do 8 repetitions on each leg. Do this 2 times.');
 assert.equal(api.explainDose('3 × 15–20 seconds'),'Hold for 15–20 seconds. Do this 3 times.');
 assert.equal(api.explainDose('2 × 5 breaths'),'Do 5 breaths. Do this 2 times.');
 for(const dose of ['coach decides','4 × 30m at 85%','2 sets of 3 × 150m','2 × 10 steps each direction','<script>'])assert.equal(api.explainDose(dose),'');
});
test('training help explains terms without prescribing another distance, intensity or rest',()=>{
 assert.match(api.trainingHelp('Calf ISO Hold').join(' '),/without moving/);
 assert.match(api.trainingHelp('3 × 20m flying efforts at 85%').join(' '),/Build up smoothly/);
 assert.match(api.trainingHelp('6 × 100m at 65%').join(' '),/percentage shows effort/);
 assert.match(api.trainingHelp('effort 2–3/10').join(' '),/1 \(very easy\) to 10/);
 assert.deepEqual(api.trainingHelp('Dead Bug'),[]);
});
test('athlete copy uses numbered sections and demo lines without portal notes',()=>{
 const extraSections=[
  ...sections,
  {title:'Running',items:[{group:'Form 2',title:'6 × 100 m at 75%',rest:'1 minute',demos:[
   {title:'Tempo Run',url:'https://www.youtube.com/shorts/abcdefghijk'},
   {title:'Running Mechanics',url:'https://youtu.be/ABCDEFGHIJK'},
   {title:'Invalid demo',url:'https://example.com/watch?v=abcdefghijk'},
  ]},{title:'Cool-down',dosage:'5 min',demos:[],videoUrl:'https://youtu.be/abcdefghijk'}]},
  {title:'Additional movement references',items:[{title:'Reference exercise'}]},
 ];
 const copied=api.copyWorkout({athleteName:'Test Athlete',week:6,session:{...session,items:['Full saved portal notes']},sections:extraSections});
 assert.equal(copied,[
  'DU AIRLINES ELITE ACADEMY','Test Athlete','Week 6 · Monday · Strength','',
  'STANDARD WARM-UP','1. March — 30 sec','',
  'STRENGTH','1. Bridge — 2 x 8 · Rest: 60 sec','   Demo: https://youtu.be/abcdefghijk','',
  'RUNNING','1. [Form 2] 6 × 100 m at 75% · Rest: 1 minute',
  '   Demo (Tempo Run): https://www.youtube.com/shorts/abcdefghijk',
  '   Demo (Running Mechanics): https://youtu.be/ABCDEFGHIJK','2. Cool-down — 5 min',
 ].join('\n'));
});
test('bad/missing/non-video demo URLs create no copied links',()=>{assert.equal(typeof api.safeVideo,'function');for(const s of ['javascript:alert(1)','https://youtube.com/playlist?list=bad','https://youtube.com/@coach','https://example.com/watch?v=abcdefghijk','https://youtube.com/watch?v=short','https://youtube.com.evil.test/watch?v=abcdefghijk'])assert.equal(api.safeVideo(s),'');assert.equal(api.safeVideo('https://www.youtube.com/shorts/abcdefghijk'),'https://www.youtube.com/shorts/abcdefghijk');});
test('copy is hidden for parents, mixed or unknown accounts, unpublished weeks',()=>{assert.equal(typeof api.canCopy,'function');assert.equal(api.canCopy({audience:'parent',published:true,delivery:{copyWorkout:true}}),false);assert.equal(api.canCopy({audience:'private-athlete',published:true,delivery:{model:'review-required',copyWorkout:false}}),false);assert.equal(api.canCopy({audience:'private-athlete',published:false,delivery:{copyWorkout:true}}),false);assert.equal(api.canCopy({audience:'private-athlete',published:true}),false);assert.equal(api.canCopy({audience:'private-athlete',published:true,delivery:{model:'private-athlete',copyWorkout:true}}),true);assert.equal(api.canCopy({school:true,published:true}),true);});
test('overview maps explicit weekdays only and never invents rest or dates',()=>{assert.equal(typeof api.overview,'function');const result=api.overview({week:6,weeklyObjective:'Control the landing.',sessions:[{id:'one',day:'Day 1',title:'Strength'},{id:'two',day:'Friday',title:'Recovery'}]});assert.equal(result.days[0].sessions.length,0);assert.equal(result.days[4].sessions[0].id,'two');assert.equal(result.dateRange,'Dates to confirm');assert.equal(result.unplaced.length,1);});
test('overview uses published calendar instructions and separates standalone warm-up',()=>{assert.equal(typeof api.overview,'function');const result=api.overview({weeklyObjective:'Oct 19–25: Monday mobility; Wednesday semifinal only; Friday rest.',sessions:[{id:'warm',day:'Game Warm-Up',title:'Standard Warm-Up'},{id:'one',day:'Day 1',title:'Monday, Oct 19 — Mobility'}]});assert.equal(result.warmups.length,1);assert.equal(result.training.length,1);assert.equal(result.days[0].sessions[0].id,'one');assert.match(result.days[2].note,/semifinal only/);assert.match(result.days[4].note,/rest/);assert.equal(result.days[3].note,'');assert.equal(result.dateRange,'Oct 19–25');});

test('ordered session sheet puts an explicitly prescribed jog before the existing warm-up and preserves the main key and conditions',()=>{
 const warm={title:'Du Airlines warm-up',order:0,items:[{key:'p:0:0:EX1',code:'EX1',title:'March',videoUrl:'https://youtu.be/abcdefghijk'}]};
 const original={key:'i:1:0',type:'running',title:'Jog easily for 4 minutes, then complete your standard Du Airlines warm-up. Run each 200m in 32–36 seconds. Walk for 2 minutes between reps. Only complete the final two if rhythm remains smooth. Finish with 6 minutes of easy jogging. Log your times.'};
 const generic={title:'Session prescription',order:1,items:[original]};
 const source=[warm,generic],before=JSON.stringify(source);
 const sheet=api.orderedSessionSheet(source,{title:'Rhythm · 6 × 200m'});
 assert.deepEqual(sheet.map(s=>s.title),['Du Airlines warm-up','Main session','Cool-down','Session feedback']);
 assert.equal(sheet[0].items[0].dosage,'4 minutes');assert.equal(sheet[0].items[1],warm.items[0]);
 assert.equal(sheet[1].items[0].key,original.key);assert.equal(sheet[1].items[0].title,'6 × 200m');
 assert.equal(sheet[1].items[0].dosage,'32–36 seconds');assert.equal(sheet[1].items[0].rest,'2 minutes walk');
 assert.equal(sheet[1].items[0].sheetCue,'Only complete the final two if rhythm remains smooth.');
 assert.equal(sheet[2].items[0].title,'6 minutes of easy jogging');assert.equal(sheet[3].items[0].title,'Log your times.');
 assert.ok([sheet[0].items[0],sheet[2].items[0],sheet[3].items[0]].every(r=>r.displayOnly&&!r.key));
 assert.equal(JSON.stringify(source),before);
 assert.match(api.copyWorkout({session:{title:'Rhythm'},sections:sheet}),/Only complete the final two/);
 for(const patch of [{code:'EX1'},{group:'Form 2'},{videoUrl:'https://youtu.be/abcdefghijk'},{cue:'Additional warning'},{rest:'1 minute'}]){
  const changed={...generic,items:[{...original,...patch}]};assert.deepEqual(api.orderedSessionSheet([warm,changed]),[warm,changed]);
 }
 assert.deepEqual(api.orderedSessionSheet([generic]),[generic]);
 const unknown={...generic,items:[{...original,title:original.title+' Stop if injured.'}]};
 assert.deepEqual(api.orderedSessionSheet([warm,unknown]),[warm,unknown]);
});
test('ordered sheet keeps non-interval running instructions intact and never invents a target',()=>{
 const warm={title:'Standard warm-up',items:[{title:'March'}]};
 const row={key:'i:1:0',title:'Jog easily for 3 minutes, then complete your standard Du Airlines warm-up. Place markers at 0, 30 and 60m. Run smoothly. Finish with an easy cooldown.'};
 const sheet=api.orderedSessionSheet([warm,{title:'Session prescription',items:[row]}]);
 assert.equal(sheet[1].items[0].title,'Place markers at 0, 30 and 60m. Run smoothly.');
 assert.equal(sheet[1].items[0].key,row.key);
 assert.equal(sheet[1].items[0].dosage,undefined);
});

test('change-of-gear projection preserves marker positions, decimal times, target and walking recovery',()=>{
 const warm={title:'Du Airlines warm-up',items:[{title:'March'}]};
 const row={key:'i:1:0',title:'Jog easily for 3 minutes, then complete your standard Du Airlines warm-up. Place markers at 0, 30 and 60m. Build smoothly to 30m, then change gear (5.5–6.5 seconds). Aim for 12.5–13.5 seconds total. Walk and recover for 3 full minutes between runs. Finish with an easy cooldown.'};
 const sheet=api.orderedSessionSheet([warm,{title:'Session prescription',items:[row]}],{title:'Speed · 3 × 60m'});
 const main=sheet[1].items[0];
 assert.equal(main.title,'3 × 60m');assert.equal(main.dosage,'12.5–13.5 seconds total');assert.equal(main.rest,'3 full minutes walk');
 assert.equal(main.sheetCue,'Place markers at 0, 30 and 60m. Build smoothly to 30m, then change gear (5.5–6.5 seconds).');
 assert.equal(main.key,row.key);
});
