// Synthetic fixture: no private educational copy, photographs or real athlete records.
import {projectLongJumpV22} from './lj-v22-projection.mjs';
export const phaseIds=['approach','penultimate','takeoff','flight','landing'];
export const visualIds=['movement','sprint','penultimate','takeoff','flight','landing','mark'];
export const flightIds=['sail','hang','half-hitch','hitch'];
export const pathIds=['lj-run-prepare','lj-penultimate-takeoff','lj-takeoff','lj-takeoff-landing','lj-flight-landing','lj-landing','lj-penultimate-landing','lj-full'];
export const codes=['LJ01','ACC04','PLY01','PLY02','PLY05','RUN01','SPR01','POST01'];
export const pending=['LJ-T01','LJ-T02','LJ-T03','LJ-T04','LJ-T05','LJ-T06'];
export const links=[['lj-run-prepare','lj-landing'],['lj-run-prepare','lj-penultimate-takeoff'],['lj-takeoff','lj-flight-landing'],['lj-takeoff','lj-landing']];
const title=id=>id.charAt(0).toUpperCase()+id.slice(1);
const video=id=>({id,title:'Fixture '+id,privateField:'PRIVATE_FIXTURE'});
export const fixtureDesign={
 title:'Master the Art of Long Jump',tagline:'Fixture tagline',safety:'Fixture safety',competitionNote:'Fixture note',historical:'PRIVATE_FIXTURE',
 phases:phaseIds.map(id=>({id,name:id==='takeoff'?'Take-off':title(id),goal:'Fixture objective '+id,cues:['Fixture cue one','Fixture cue two','Fixture cue three'],detail:'Fixture detail '+id,why:'Fixture reason '+id,watch:'Fixture observation '+id,video:video('lj-phase-'+id)})),
 visual:visualIds.map(id=>({id,title:'Fixture '+id,description:'Fixture description '+id,...(id==='movement'||id==='flight'?{}:id==='sprint'?{videos:[video('lj-phase-approach'),video('lj-sprint-demo')]}:{video:video(id==='mark'?'lj-approach-mark':'lj-phase-'+id)}),...(id==='penultimate'?{examples:{note:'Fixture measurements, not targets',source:'Fixture report',unit:'m',rows:[['Fixture athlete',8,2,2.1,1.9]]},additionalVideo:video('lj-final-two-steps')}:{}),...(id==='takeoff'?{additionalVideo:video('lj-knee-arm-drive')}:{}),guardrail:'Fixture guardrail'})),
 flights:flightIds.map(id=>({id,name:title(id),cue:'Fixture cue',level:'Fixture level',steps:['Fixture step one','Fixture step two','Fixture step three'],purpose:'Fixture purpose',video:video('lj-flight-'+id)})),
 approach:{title:'Fixture approach',cue:'Fixture cue',video:video('lj-approach-mark'),steps:Array.from({length:4},(_,i)=>['Fixture step '+i,'Fixture instruction '+i]),scenarios:['over','short','mixed','on'].map(id=>({id,title:'Fixture scenario '+id,causes:['Fixture cause'],action:'Fixture action'})),coachCheck:'Fixture check',guardrails:['Fixture guardrail'],countExample:'Fixture counting example'},
 exerciseLibrary:Object.fromEntries(codes.map(code=>[code,{name:'Fixture '+code,purpose:'Fixture purpose '+code,description:'Fixture description '+code,cue:'Fixture cue '+code,admin_notes:'PRIVATE_FIXTURE'}])),
 provisionalDemonstrations:Object.fromEntries(pending.map(code=>[code,{name:'Fixture '+code,purpose:'Fixture purpose '+code,private:'PRIVATE_FIXTURE'}])),
 pathways:pathIds.map((id,i)=>({id,title:'Fixture pathway '+i,goal:'Fixture objective '+i,cues:['Fixture cue one','Fixture cue two','Fixture cue three'],video:video(id+'-video'),practice:'Fixture practice '+i,progress:'Fixture progression '+i,review:'Fixture review '+i,supporting:[codes[i]],application:i===2?['LJ01','LJ-T03']:[pending[(i+2)%pending.length]],privateDiagnostic:'PRIVATE_FIXTURE'})),
 competition:[4,3,2].map((n,i)=>({title:'Fixture group '+i,items:Array.from({length:n},(_,j)=>'Fixture checklist '+i+'-'+j)}))
};
export const exerciseRows=codes.map(code=>({code,name:'Fixture '+code,active:true,video_id:'a1234567890',admin_notes:'PRIVATE_FIXTURE'}));
export const oldEdition=role=>({id:'LJ',role,jump:{formula:'PRIVATE_FIXTURE'},phasePhotos:{approach:'PRIVATE_FIXTURE'},paths:pathIds.map(id=>({id,...(role==='coach'?{observe:'Coach-only fixture observation'}:{})})),weeks:links.map((ids,i)=>({title:'Fixture week '+i,resources:ids.map(pathwayId=>({pathwayId,title:'Fixture resource '+pathwayId,cue:'Fixture weekly cue',application:'Fixture weekly application',...(role==='coach'?{review:'Coach-only fixture week review'}:{})}))}))});
export const projected=role=>projectLongJumpV22(fixtureDesign,oldEdition(role),exerciseRows,role);
