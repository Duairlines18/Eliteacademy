// Synthetic content only. No Product Lab wording, real UUIDs or media identifiers.
import {projectPlyometricsV1} from './plyo-v1-projection.mjs';
export function fixture(){
 const codes=['LJ01','TJ05','WU01','WU03','WU05','ANK01',...Array.from({length:28},(_,i)=>'PLY'+String(i+1).padStart(2,'0')),'POST01'];
 const available=codes.filter(x=>x!=='PLY21'), pick=(n,i=0)=>Array.from({length:n},(_,j)=>available[(i+j)%available.length]);
 const rows=codes.map((code,i)=>({code,name:'Fixture '+code,id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),active:true,video_id:'a'+String(i).padStart(10,'0'),video_url:'https://youtu.be/a'+String(i).padStart(10,'0')}));
 const exerciseLibrary=Object.fromEntries(rows.map(r=>[r.code,{code:r.code,name:r.name,exerciseId:r.id,media:{videoId:r.video_id},purpose:'Purpose',description:'Description',coachingCues:'Cue',guardrail:r.code==='PLY21'?'Specialist only':''}]));
 const gids=Array.from({length:9},(_,i)=>'guide-'+i), learningGuides={items:Object.fromEntries(gids.map(id=>[id,{id,title:id,remember:'Remember',whatToLookFor:'Observe',keyPoints:['Literal <b> text']}]))};
 const phases=Array.from({length:5},(_,i)=>({id:i===0?'landing':'phase-'+i,name:'Lesson '+i,goal:'Objective',why:'Why',detail:'Advanced',cues:['One','Two','Three'],learningGuideIds:[gids[i]],demonstrationExerciseCodes:pick(i===4?2:3,i)}));
 const visual=['movement','direction','legs','event','surface'].map((id,i)=>({id,title:'Visual '+id,description:'Description',codes:id==='event'?[]:pick(3,i),guideIds:[gids[i+4]]}));
 const profiles=Array.from({length:7},(_,i)=>({id:'sport-'+i,name:'Sport '+i,avoid:'Avoid',purpose:'Purpose',evidence:'Evidence',transfer:'Transfer',qualities:['Quality'],examples:pick(3,i),prepared:pick(2,i+3)}));
 const pathways=Array.from({length:7},(_,i)=>({id:i===6?'ply-advanced':'path-'+i,title:'Path '+i,cue:'Cue',goal:'Goal',review:'Review',guardrail:'Guardrail',prescription:'Not assigned',coachObservation:'Coach observes',athleteCheck:'Not clearance',learningGuideIds:[gids[i]],specialistOnlyCodes:i===6?['PLY21']:[],levels:{foundation:pick(2,i),develop:pick(2,i+2),prepared:i===6?[pick(1,i+4)[0],'PLY21']:pick(2,i+4)}}));
 const families=Array.from({length:7},(_,i)=>({id:i===6?'advanced':'family-'+i,title:'Family '+i,goal:'Goal',codes:i===6?[...pick(3,i),'PLY21']:pick(4,i)}));
 const weeks=Array.from({length:4},(_,i)=>({week:i+1,title:'Week '+(i+1),resources:Array.from({length:2},(_,j)=>({id:'session-'+i+'-'+j,title:'Session '+i+'-'+j,goal:'Goal',rest:'Recovery',review:'Review',pathwayId:pathways[i].id,doseStatus:'Examples only',regression:'Regression',warmupCodes:pick(3,2),eventSelection:null,exerciseExamples:pick(i===3?1:2,i).map(code=>({code,notes:'Example',units:'repetitions',sets:2,reps:3}))}))}));
 const d={title:'Fixture toolkit',tagline:'Fixture cue',exerciseLibrary,learningGuides,phases,visual,profiles,pathways,families,weeks,assessment:pick(4).map(code=>({code,title:'Assessment',purpose:'Optional'})),safety:Object.fromEntries(['stop','timing','counting','frequency','readiness','assessment','progression'].map(k=>[k,'Safety '+k])),competition:Array.from({length:3},()=>({title:'Checklist',items:['Coach review']})),principles:['Control'],reflect:{prompts:['Reflect']},pendingDemonstrations:[{title:'Pending',status:'Unavailable'}],recordingPlan:'PRIVATE_FIXTURE'};
 const r=rows[0];const registry={[r.code]:{youtubeId:r.video_id,rightsValidated:true,contentValidated:true,playbackValidated:true}};
 return {d,rows,registry};
}
export function candidate(role){const {d,rows,registry}=fixture();return projectPlyometricsV1(d,rows,role,registry);}
