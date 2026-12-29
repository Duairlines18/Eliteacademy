import assert from 'node:assert/strict';
import {createFounderReview} from './founder-review-core.mjs';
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
