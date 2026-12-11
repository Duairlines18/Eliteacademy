// Strict, editable import grammar. Nothing is invented; the original paste remains visible.
export const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const trim=v=>typeof v==='string'?v.trim():'';
const normal=v=>trim(v).toLowerCase();
const fail=message=>{throw Error(message);};
const allowed=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k));
const text=(value,label,max=4000,required=true)=>{
 if(typeof value!=='string'||value.length>max||(required&&!value.trim()))fail(label+' is missing or invalid.');
 return value.trim();
};
export function resolveExercise(query,catalog){
 const needle=normal(query);
 const found=catalog.filter(e=>normal(e.code)===needle||normal(e.name)===needle);
 if(found.length!==1)fail('Exercise "'+query+'" needs an exact, unique library name or code.');
 const e=found[0];if(e.active===false||!trim(e.video_url))fail('Exercise "'+query+'" needs an active library demo.');
 return e;
}
function compile(input,catalog){
 if(!allowed(input,['phase','dates','objective','days']))fail('Unrecognized programme fields.');
 if(!Array.isArray(input.days)||input.days.length<1||input.days.length>7)fail('Supply one to seven training days.');
 const seen=new Set();
 const result={phase:text(input.phase??'','Programme title',200),dates:text(input.dates??'','Dates',100,false),objective:text(input.objective??'','Objective',4000,false),days:[]};
 for(const day of input.days){
  if(!allowed(day,['day','title','blocks']))fail('Unrecognized training day fields.');
  const key=days.find(d=>normal(d)===normal(day.day));
  if(!key||seen.has(key))fail('Use each weekday once: '+day.day);
  seen.add(key);
  if(!Array.isArray(day.blocks)||!day.blocks.length||day.blocks.length>30)fail(key+': add one to thirty workout blocks.');
  const out={day:key,title:text(day.title??key,key+' title',200),blocks:[]};
  for(const block of day.blocks){
   if(!allowed(block,['title','instructions','exercises']))fail(key+': unrecognized workout block fields.');
   const title=text(block.title,key+' block title',200);
   const instructions=block.instructions??[],exercises=block.exercises??[];
   if(!Array.isArray(instructions)||!Array.isArray(exercises)||Boolean(instructions.length)===Boolean(exercises.length)||instructions.length+exercises.length>100)fail(key+' · '+title+': use either instruction lines or exercise rows, not both.');
   let content;
   if(instructions.length)content={items:instructions.map(x=>text(x,key+' instruction'))};
   else{
    const prescriptions=[],video_links=[];
    for(const x of exercises){
     if(!allowed(x,['exercise','dosage','rest','cues','equipment','alternative']))fail(key+': unknown exercise fields.');
     const e=resolveExercise(text(x.exercise,'Exercise',200),catalog);
     const p={exerciseCode:e.code,dosage:text(x.dosage,e.name+' dosage',250),rest:text(x.rest??'',e.name+' rest',250,false),cues:text(x.cues??'',e.name+' cues',2000,false),equipment:text(x.equipment??'',e.name+' equipment',250,false)};
     if(trim(x.alternative))p.alternativeExerciseCode=resolveExercise(x.alternative,catalog).code;
     video_links.push({item_index:prescriptions.length,exercise:e.name,video_url:e.video_url});
     prescriptions.push(p);
    }
    content={prescriptions,video_links};
   }
   out.blocks.push({title,block_type:'workout',content});
  }
  result.days.push(out);
 }
 result.days.sort((a,b)=>days.indexOf(a.day)-days.indexOf(b.day));
 return result;
}
export function parseProgramme(raw,catalog){
 if(typeof raw!=='string'||!raw.trim()||raw.length>100000)fail('Paste a programme of up to 100,000 characters.');
 if(!Array.isArray(catalog))fail('Load the exercise library first.');
 if(raw.trim().startsWith('{')){
  let data;try{data=JSON.parse(raw);}catch{fail('Invalid structured programme JSON.');}
  return compile(data,catalog);
 }
 const input={phase:'',dates:'',objective:'',days:[]};
 let day=null,block=null,section=null;
 for(const [i,line] of raw.split(/\r?\n/).entries()){
  const value=line.trim().replace(/^#{1,6}\s+/,'').replace(/^[-•]\s+/,'');if(!value)continue;
  let m=value.match(/^(Programme|Week title|Phase|Dates|Objective):\s*(.*)$/i);
  if(m&&!day){const field=/dates/i.test(m[1])?'dates':/objective/i.test(m[1])?'objective':'phase';if(input[field])fail('Line '+(i+1)+': duplicate '+field);input[field]=m[2];continue;}
  m=value.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:\s*[:—–-]\s*(.*))?$/i);
  if(m){day={day:m[1],title:m[2]||m[1],blocks:[]};input.days.push(day);block=null;section=null;continue;}
  if(!day)fail('Line '+(i+1)+': enter a programme title and weekday heading first.');
  m=value.match(/^Block:\s*(.+)$/i);if(m){section=m[1];block=null;continue;}
  m=value.match(/^Exercise:\s*(.+)$/i);
  if(m){
   const cells=m[1].split('|').map(trim);if(cells.length<2||cells.length>6)fail('Line '+(i+1)+': Exercise: name or code | dosage | rest | cues | equipment | alternative');
   const title=section||'Exercises';
   if(!block||!block.exercises||block.title!==title){block={title,exercises:[]};day.blocks.push(block);}
   block.exercises.push({exercise:cells[0],dosage:cells[1],rest:cells[2]??'',cues:cells[3]??'',equipment:cells[4]??'',alternative:cells[5]??''});continue;
  }
  m=value.match(/^(Instruction|Run|Recovery|Feedback|Warm-up|Cooldown):\s*(.+)$/i);
  if(m){
   const label=m[1].toLowerCase();
   const title=section||({'warm-up':'Warm-up',run:'Main session',recovery:'Recovery',cooldown:'Cool-down',feedback:'Session feedback'}[label]||'Session prescription');
   if(!block||!block.instructions||block.title!==title){block={title,instructions:[]};day.blocks.push(block);}
   block.instructions.push(m[1].toLowerCase()==='instruction'?m[2]:m[1]+': '+m[2]);continue;
  }
  fail('Line '+(i+1)+': label this as Exercise, Instruction, Run, Recovery or Feedback. No content was discarded.');
 }
 return compile(input,catalog);
}
export const sampleProgramme=`Programme: Weekly training focus
Dates: December 7–13, 2026
Objective: Maintain controlled rhythm and good technique.
Monday — Easy aerobic run
Block: Running
Run: 30 minutes at conversational pace.
Block: Mobility
Exercise: MOB01 | 2 × 8/side | 30 sec | Move slowly from the hips.
Tuesday — Rhythm
Block: Warm-up
Warm-up: Easy jog for 5 minutes.
Block: Main session
Run: 6 × 200m — approved target time — prescribed recovery.
Block: Cool-down
Cooldown: Easy jog.
Block: Session feedback
Feedback: Log your times.
`;
