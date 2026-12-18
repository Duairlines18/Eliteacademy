// Offline, no network, credentials, deployment or live writes.
// Input: a private JSON export of the reviewed role projections. Never commit it or SQL output.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const ids=['100','200','800','PLYO'];
const pages=['understand','visualise','apply','competition','plan','reflect'];
const arrs=['weeks','paths','modules','race','flights','competition','benchmarks'];
const fields=new Set(['id','title','intro','cue','navigation','lesson',...arrs,'jump','teaching','role']);
function check(value,msg){if(!value)throw Error(msg)}
function nonempty(x){return typeof x==='string'&&x.trim().length>0}
export function plyometricEdition(role){
 return {id:'PLYO',title:'Plyometrics & Explosive Power',cue:'Control. React. Connect.',role,navigation:pages.map(key=>[key])};
}
export function prepareEditions(projection,version,requested=ids){
 check(/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/.test(version),'Invalid edition version');
 check(Array.isArray(requested)&&requested.length&&new Set(requested).size===requested.length&&requested.every(id=>ids.includes(id)),'Invalid event selection');
 return requested.map(id=>{
  const row={event_key:id,version};
  for(const role of ['athlete','coach']){
   const matches=Array.isArray(projection?.[role])?projection[role].filter(e=>e.id===id):[];
   check(id==='PLYO'||matches.length===1,'Missing or duplicate '+id+' '+role+' projection');
   const e=id==='PLYO'?plyometricEdition(role):matches[0];
   check(e.role===role&&nonempty(e.title)&&nonempty(e.cue),'Invalid identity or role '+id);
   check(Array.isArray(e.navigation)&&e.navigation.every(n=>Array.isArray(n)&&typeof n[0]==='string')&&['understand','apply','competition','plan','reflect'].every(p=>e.navigation.some(n=>n[0]===p)),'Incomplete navigation '+id);
   if(id!=='PLYO'){
    check(Object.keys(e).every(k=>fields.has(k)),'Unexpected projection field '+id);
    check(arrs.every(k=>Array.isArray(e[k]))&&e.weeks.length>0&&e.paths.length>0&&e.competition.length>0,'Incomplete resources '+id);
    check(e.lesson&&nonempty(e.lesson.cue)&&Array.isArray(e.lesson.parts)&&e.lesson.parts.length&&Array.isArray(e.lesson.quiz)&&e.lesson.quiz.length===2,'Incomplete lesson '+id);
    check(e.weeks.every(w=>nonempty(w.title)&&Array.isArray(w.resources)&&w.resources.every(r=>e.paths.some(p=>p.id===r.pathwayId))),'Unresolved resource reference '+id);
   }
   row[role+'_content']=structuredClone(e);
  }
  return row;
 });
}
const literal=x=>"'"+String(x).replaceAll("'","''")+"'";
export function draftSql(rows){
 check(rows.length>0,'No editions');
 const values=rows.map(r=>'('+[literal(r.event_key),literal(r.version),literal(JSON.stringify(r.athlete_content))+'::jsonb',literal(JSON.stringify(r.coach_content))+'::jsonb','NULL'].join(',')+')').join(',\n');
 const conditions=rows.map(r=>'(event_key='+literal(r.event_key)+' AND version='+literal(r.version)+' AND athlete_content='+literal(JSON.stringify(r.athlete_content))+'::jsonb AND coach_content='+literal(JSON.stringify(r.coach_content))+'::jsonb AND published_at IS NULL)').join(' OR ');
 // The DO body contains private lesson text inside SQL literals. Choose a delimiter
 // that cannot terminate the surrounding dollar-quoted body, even in that text.
 let tag='edition_check';
 while(conditions.includes('
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output,version,...events]=process.argv.slice(2);
 check(input&&output&&version,'Usage: node scripts/prepare-toolkit-editions.mjs PRIVATE.json PRIVATE.sql VERSION [100 200 800 PLYO]');
 const rows=prepareEditions(JSON.parse(readFileSync(input,'utf8')),version,events.length?events:ids);
 const sql=draftSql(rows);
 writeFileSync(output,sql,{flag:'wx',mode:0o600});
 console.log(JSON.stringify({drafts:rows.map(r=>r.event_key),version,sha256:createHash('sha256').update(sql).digest('hex'),published:false,assignmentsChanged:false}));
}
+tag+'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output,version,...events]=process.argv.slice(2);
 check(input&&output&&version,'Usage: node scripts/prepare-toolkit-editions.mjs PRIVATE.json PRIVATE.sql VERSION [100 200 800 PLYO]');
 const rows=prepareEditions(JSON.parse(readFileSync(input,'utf8')),version,events.length?events:ids);
 const sql=draftSql(rows);
 writeFileSync(output,sql,{flag:'wx',mode:0o600});
 console.log(JSON.stringify({drafts:rows.map(r=>r.event_key),version,sha256:createHash('sha256').update(sql).digest('hex'),published:false,assignmentsChanged:false}));
}
))tag+='_';
 const delimiter='
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output,version,...events]=process.argv.slice(2);
 check(input&&output&&version,'Usage: node scripts/prepare-toolkit-editions.mjs PRIVATE.json PRIVATE.sql VERSION [100 200 800 PLYO]');
 const rows=prepareEditions(JSON.parse(readFileSync(input,'utf8')),version,events.length?events:ids);
 const sql=draftSql(rows);
 writeFileSync(output,sql,{flag:'wx',mode:0o600});
 console.log(JSON.stringify({drafts:rows.map(r=>r.event_key),version,sha256:createHash('sha256').update(sql).digest('hex'),published:false,assignmentsChanged:false}));
}
+tag+'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output,version,...events]=process.argv.slice(2);
 check(input&&output&&version,'Usage: node scripts/prepare-toolkit-editions.mjs PRIVATE.json PRIVATE.sql VERSION [100 200 800 PLYO]');
 const rows=prepareEditions(JSON.parse(readFileSync(input,'utf8')),version,events.length?events:ids);
 const sql=draftSql(rows);
 writeFileSync(output,sql,{flag:'wx',mode:0o600});
 console.log(JSON.stringify({drafts:rows.map(r=>r.event_key),version,sha256:createHash('sha256').update(sql).digest('hex'),published:false,assignmentsChanged:false}));
}
;
 return 'BEGIN;\nSET LOCAL standard_conforming_strings = on;\nINSERT INTO public.hub_toolkit_editions(event_key,version,athlete_content,coach_content,published_at) VALUES\n'+values+'\nON CONFLICT (event_key,version) DO NOTHING;\nDO '+delimiter+' BEGIN IF (SELECT count(*) FROM public.hub_toolkit_editions WHERE '+conditions+') <> '+rows.length+" THEN RAISE EXCEPTION 'Edition conflict: existing content or publication differs'; END IF; END "+delimiter+";\nCOMMIT;\n";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output,version,...events]=process.argv.slice(2);
 check(input&&output&&version,'Usage: node scripts/prepare-toolkit-editions.mjs PRIVATE.json PRIVATE.sql VERSION [100 200 800 PLYO]');
 const rows=prepareEditions(JSON.parse(readFileSync(input,'utf8')),version,events.length?events:ids);
 const sql=draftSql(rows);
 writeFileSync(output,sql,{flag:'wx',mode:0o600});
 console.log(JSON.stringify({drafts:rows.map(r=>r.event_key),version,sha256:createHash('sha256').update(sql).digest('hex'),published:false,assignmentsChanged:false}));
}
