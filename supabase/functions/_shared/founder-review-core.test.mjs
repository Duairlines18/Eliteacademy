import assert from 'node:assert/strict';
import {createFounderReview,resolveFounderConfig,scopedFounderSubjects} from './founder-review-core.mjs';
const subjects=['private-athlete','parent-athlete','school-athlete','school-coach','sports-director'].map((role,i)=>({key:'subject-'+i,role,label:'Synthetic '+i,active:true,internalId:'private-'+i}));
let loads=0;
const deps={founderId:'founder',verifyUser:async token=>({id:token,email_confirmed_at:'confirmed'}),subjects:async()=>subjects,loadPublished:async()=>{loads++;return {readOnly:true,contentStatus:'published'}}};
const review=createFounderReview(deps);
let passed=0;
const list=await review('founder',{action:'list'});
assert.equal(list.subjects.length,5);assert.equal(JSON.stringify(list).includes('internalId'),false);passed++;
for(const s of subjects){assert.equal((await review('founder',{action:'review',key:s.key})).role,s.role);passed++;}
for(const token of ['ordinary-parent','athlete','coach','']){await assert.rejects(()=>review(token,{action:'list'}));passed++;}
for(const req of [{action:'review',key:'unknown'},{action:'review',key:'subject-0',athleteId:'other'},{action:'write',key:'subject-0'},{action:'list',role:'school-coach'}]){await assert.rejects(()=>review('founder',req));passed++;}
for(const override of [{founderId:''},{verifyUser:async()=>({id:'founder'})},{subjects:async()=>[{...subjects[0],active:false}]},{subjects:async()=>[subjects[0],subjects[0]]},{loadPublished:async()=>({readOnly:true,contentStatus:'draft'})},{loadPublished:async()=>({readOnly:false,contentStatus:'published'})}]){
 await assert.rejects(()=>createFounderReview({...deps,...override})('founder',{action:'review',key:'subject-0'}));passed++;
}
assert.equal(loads,5);passed++;
console.log(passed+' founder review boundary scenarios passed');

// Synthetic IDs only. The deployment config must pin identity AND role for every subject.
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const privateKey='athlete-'+id(2), schoolKey=id(3)+'.school-coach.'+id(4);
const valid={userId:id(1),subjectKeys:['private-athlete:'+privateKey,'school-coach:'+schoolKey]};
const configuration=resolveFounderConfig(valid);
assert.equal(configuration.founderId,id(1));
assert.deepEqual(JSON.parse(configuration.scope),{athleteIds:[id(2)],cohortIds:[id(3)]});
for(const value of [undefined,null,[],{}, {allowedId:id(1)}, {...valid,userId:'founder'}, {...valid,subjectKeys:[]}, {...valid,extra:true}, {...valid,subjectKeys:['private-athlete:*']}, {...valid,subjectKeys:[valid.subjectKeys[0],valid.subjectKeys[0]]}, {...valid,subjectKeys:[valid.subjectKeys[0],'parent-athlete:'+privateKey]}, {...valid,subjectKeys:['school-athlete:'+schoolKey]}])assert.equal(resolveFounderConfig(value),null);
const pinned=[{key:privateKey,role:'private-athlete',label:'Private fixture',active:true},{key:schoolKey,role:'school-coach',label:'School fixture',active:true}];
const unpinned=[{...pinned[0],role:'parent-athlete'},{...pinned[1],key:id(3)+'.school-coach.'+id(5)},{...pinned[1],role:'sports-director',key:id(3)+'.sports-director.'+id(4)}];
assert.deepEqual(scopedFounderSubjects(configuration,[...pinned,...unpinned]),pinned);
assert.deepEqual(scopedFounderSubjects(null,pinned),[]);
assert.deepEqual(scopedFounderSubjects(configuration,null),[]);
let scopedReads=0,scopedLoads=0,activeSubjects=[...pinned,...unpinned];
const pinnedReview=createFounderReview({founderId:configuration.founderId,verifyUser:async token=>({id:token,email_confirmed_at:'confirmed'}),subjects:async()=>{scopedReads++;return scopedFounderSubjects(configuration,activeSubjects)},loadPublished:async()=>{scopedLoads++;return {readOnly:true,contentStatus:'published'}}});
await assert.rejects(()=>pinnedReview(id(9),{action:'list'}));
assert.equal(scopedReads,0);
assert.equal((await pinnedReview(id(1),{action:'list'})).subjects.length,2);
await pinnedReview(id(1),{action:'review',key:schoolKey});
await assert.rejects(()=>pinnedReview(id(1),{action:'review',key:unpinned[1].key}));
await assert.rejects(()=>pinnedReview(id(1),{action:'review',key:unpinned[2].key}));
activeSubjects=unpinned;
await assert.rejects(()=>pinnedReview(id(1),{action:'review',key:privateKey}));
assert.equal(scopedLoads,1);
console.log('Deployment-only configuration, role pins, absent/malformed config, ordinary-account denial and future school membership exclusion passed');

// A selected week is forwarded only after the same identity and subject gate, for all roles.
const weekReads=[];
const weekReview=createFounderReview({...deps,subjects:async()=>subjects.map(s=>({...s,...(['school-athlete','school-coach','sports-director'].includes(s.role)?{school:'Fixture School'}:{})})),loadPublished:async(s,w)=>{weekReads.push([s.role,w]);return w===1?{readOnly:true,contentStatus:'published'}:null;}});
for(const s of subjects){await weekReview('founder',{action:'review',key:s.key,week:1});await assert.rejects(()=>weekReview('founder',{action:'review',key:s.key,week:99}));}
for(const w of [0,-1,1.2,'1',null])await assert.rejects(()=>weekReview('founder',{action:'review',key:'subject-2',week:w}));
await assert.rejects(()=>weekReview('ordinary-parent',{action:'review',key:'subject-2',week:1}));
assert.equal(weekReads.length,10);
