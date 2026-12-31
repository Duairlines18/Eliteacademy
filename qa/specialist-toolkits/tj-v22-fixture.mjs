// Synthetic values only; the approved private copy is never committed.
import {projectTripleJumpV22} from './tj-v22-projection.mjs';
export const phaseIds=['approach','hop','step','jump','landing'];
export const visualIds=['movement','airplane','hips','arms','mark'];
export const pathIds=['tj-run-board-hop','tj-hop-control','tj-hop-step','tj-step-jump','tj-landing','tj-arms','tj-full'];
export const codes=['ACC04','PLY01','PLY02','PLY05','PLY17','POST01','RUN01','SPR01','SPR02','TJ01','TJ02','TJ03','TJ04','TJ05','TJ06'];
const title=id=>id.charAt(0).toUpperCase()+id.slice(1);
const video=id=>({id,title:'Fixture '+id,privateField:'PRIVATE_FIXTURE'});
const photo='UklGRhwAAABXRUJQVlA4TA8AAAAvA8AAAAcQ/Y/+ByKi/wEA';
const references=[
 [['ACC04','RUN01','SPR01'],['TJ01']],
 [['PLY01','PLY05','POST01'],['TJ02']],
 [['PLY17'],['TJ03']],
 [['PLY02'],['TJ04']],
 [['SPR02'],['TJ06']],
 [['SPR01'],['TJ01']],
 [['PLY05'],['TJ04']]
];
export const fixtureDesign={
 title:'Master the Art of Triple Jump',tagline:'Fixture tagline',safety:'Fixture safety',competitionNote:'Fixture competition note',historical:'PRIVATE_FIXTURE',
 phases:phaseIds.map(id=>({id,name:title(id),goal:'Fixture objective '+id,cues:['Fixture cue one','Fixture cue two','Fixture cue three'],detail:'Fixture detail '+id,why:'Fixture reason '+id,watch:'Fixture observation '+id,video:video('tj-phase-'+id)})),
 visual:visualIds.map(id=>({id,title:'Fixture '+title(id),description:'Fixture description '+id,...(id==='airplane'?{founderReference:'Fixture reference',videos:[video('tj-phase-approach'),video('tj-sprint-demo')]}:id==='hips'?{cue:'Fixture support',guardrail:'Fixture caution',video:video('tj-hips')}:id==='arms'?{video:video('tj-arms-demo')}:id==='mark'?{video:video('tj-approach-mark')}: {})})),
 approach:{title:'Fixture approach',cue:'Fixture cue',video:video('tj-approach-mark'),steps:Array.from({length:4},(_,i)=>['Fixture step '+i,'Fixture instruction '+i]),scenarios:['over','short','mixed','on'].map(id=>({id,title:'Fixture scenario '+id,causes:['Fixture cause'],action:'Fixture action'})),coachCheck:'Fixture check',guardrails:['Fixture guardrail'],countExample:'Fixture counting example'},
 exerciseLibrary:Object.fromEntries(codes.map(code=>[code,{name:'Fixture '+code,purpose:'Fixture purpose '+code,description:'Fixture description '+code,cue:'Fixture cue '+code,admin_notes:'PRIVATE_FIXTURE'}])),
 pathways:pathIds.map((id,i)=>({id,title:'Fixture pathway '+i,goal:'Fixture objective '+i,cues:['Fixture cue one','Fixture cue two','Fixture cue three'],video:video(id+'-video'),practice:'Fixture practice '+i,progress:'Fixture progression '+i,review:'Fixture review '+i,supporting:references[i][0],application:references[i][1],privateDiagnostic:'PRIVATE_FIXTURE'})),
 competition:[4,3,2].map((n,i)=>({title:'Fixture group '+i,items:Array.from({length:n},(_,j)=>'Fixture checklist '+i+'-'+j)}))
};
export const exerciseRows=codes.map(code=>({code,name:'Fixture '+code,active:true,video_id:'a1234567890',admin_notes:'PRIVATE_FIXTURE'}));
export const oldEdition=role=>({id:'TJ',role,jump:{formula:'PRIVATE_FIXTURE'},teaching:'PRIVATE_FIXTURE',phasePhotos:Object.fromEntries(phaseIds.map(id=>[id,photo])),weeks:Array.from({length:4},(_,i)=>({title:'Fixture week '+i,resources:[{pathwayId:pathIds[i]},{pathwayId:pathIds[i===3?0:i+3]}]}))});
export const projected=role=>projectTripleJumpV22(fixtureDesign,oldEdition(role),exerciseRows,role);
