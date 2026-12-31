// Synthetic guide text only; structural IDs mirror the approved contract.
import * as TJ from './tj-v22-fixture.mjs';
import * as LJ from './lj-v22-fixture.mjs';
import {addHorizontalLearningGuides} from './horizontal-v221-projection.mjs';
const S=n=>'SHARED-0'+n,T=n=>'TJ-0'+n,L=n=>'LJ-0'+n;
const shared=[1,2,3,4,5].map(S);
const ref=(...ids)=>ids;
export const mappings={
 TJ:{phases:{approach:ref(S(1),T(1)),hop:ref(T(2)),step:ref(T(3)),jump:ref(T(4)),landing:ref(S(5))},
 visual:{movement:ref(T(5)),airplane:ref(S(1)),hips:ref(S(4)),arms:ref(T(5)),mark:ref(S(2),S(3))},
 pathways:{'tj-run-board-hop':ref(T(1)),'tj-hop-control':ref(T(2),S(4)),'tj-hop-step':ref(T(3)),'tj-step-jump':ref(T(4)),'tj-landing':ref(S(5)),'tj-arms':ref(T(5)),'tj-full':ref(T(5))}},
 LJ:{phases:{approach:ref(S(1)),penultimate:ref(L(1)),takeoff:ref(L(2),S(4)),flight:ref(L(3)),landing:ref(S(5))},
 visual:{movement:ref(L(8)),sprint:ref(S(1)),penultimate:ref(L(1)),takeoff:ref(L(2),S(4)),flight:ref(L(3)),landing:ref(S(5)),mark:ref(S(2),S(3))},
 flights:{sail:ref(L(4)),hang:ref(L(5)),'half-hitch':ref(L(6)),hitch:ref(L(7))},
 pathways:{'lj-run-prepare':ref(S(1),L(1)),'lj-penultimate-takeoff':ref(L(1),L(2)),'lj-takeoff':ref(L(2),S(4)),'lj-takeoff-landing':ref(L(2),S(5)),'lj-flight-landing':ref(L(3),S(5)),'lj-landing':ref(S(5)),'lj-penultimate-landing':ref(L(1),L(2),S(5)),'lj-full':ref(L(8))}}
};
export const base=(event,role)=>(event==='TJ'?TJ:LJ).projected(role);
export function design(event){
 const data=structuredClone((event==='TJ'?TJ:LJ).fixtureDesign);
 const ids=[...shared,...Array.from({length:event==='TJ'?5:8},(_,i)=>event+'-0'+(i+1))];
 data.learningGuides={sharedIds:[...shared],items:Object.fromEntries(ids.map(id=>[id,{id,title:'Fixture '+id,keyPoints:['Fixture point '+id,'Fixture <b>literal</b>'],whatToLookFor:'Fixture observation '+id,remember:'Fixture cue '+id,videoAssetKey:'horizontal-jumps/'+id,existingMediaSlotIds:id===S(1)?[event.toLowerCase()+'-phase-approach']:[],privateRecordingGuide:'PRIVATE_FIXTURE'}]))};
 for(const [section,rows] of Object.entries(mappings[event]))for(const lesson of data[section])lesson.learningGuideIds=[...rows[lesson.id]];
 return data;
}
export const candidate=(event,role,registry)=>addHorizontalLearningGuides(base(event,role),design(event),registry);
