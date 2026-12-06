import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeBootstrap} from '../functions/_shared/hub-core.ts';
import {verifyDeliveredVideos} from '../functions/_shared/publication-video-readback.mjs';
const e1={id:'e1',code:'EX1',name:'Synthetic Movement One',active:true,video_id:'abcdefghijk',video_url:'https://www.youtube.com/watch?v=abcdefghijk'};
const e2={id:'e2',code:'EX2',name:'Synthetic Movement Two',active:true,video_id:'lmnopqrstuv',video_url:'https://www.youtube.com/watch?v=lmnopqrstuv'};
function fixture(){const bundle={cohort:{id:'cohort',name:'QA',current_week:13},programme:{id:'programme',name:'QA',duration_weeks:13},week:{id:'week',week_number:13},trainingDays:[{id:'day',day_key:'Monday',title:'Movement',sort_order:1}],blocks:[{id:'b1',training_day_id:'day',sort_order:1,title:'Warmup',content:{prescriptions:[{exerciseCode:'EX1',dosage:'2 x 8',alternativeExerciseCode:'EX2'}],video_links:[{item_index:0,exercise:e1.name,video_url:e1.video_url}]}},{id:'b2',training_day_id:'day',sort_order:2,title:'Instructions',content:{items:['Synthetic Movement Two — 2 x 5'],video_links:[{item_index:0,exercise:e2.name,video_url:e2.video_url}]}}],exercises:[e1,e2]};return {bundle,view:shapeBootstrap({...bundle,role:'athlete'})};}
test('actual recipient shaping delivers the expected exercise library, alternatives and text-row links',()=>{const {bundle,view}=fixture();assert.deepEqual(verifyDeliveredVideos(view,bundle),{structured:1,textLinks:1});});
test('missing, wrong, ambiguous or stale videos fail delivery verification',()=>{
 for(const mutate of [
 v=>v.exercises.pop(),
 v=>v.exercises[0].videoUrl=e2.video_url,
 v=>v.exercises.push({...v.exercises[0]}),
 v=>v.programme.sessions[0].itemSections[0].videoLinks[0].itemIndex=3,
 v=>v.programme.sessions[0].itemSections[0].videoLinks[0].url=e1.video_url,
 v=>v.programme.sessions[0].itemSections[0].videoLinks=[]
 ]){const {bundle,view}=fixture();mutate(view);assert.throws(()=>verifyDeliveredVideos(view,bundle));}
});
test('video-ID-only canonical fallback is valid, invalid host or ID is not',()=>{
 const {bundle}=fixture();bundle.exercises=[{...e1,video_url:''},e2];const view=shapeBootstrap({...bundle,role:'staff'});assert.equal(verifyDeliveredVideos(view,bundle).structured,1);
 bundle.exercises=[{...e1,video_url:'https://example.invalid/video'},e2];assert.throws(()=>verifyDeliveredVideos(shapeBootstrap({...bundle,role:'staff'}),bundle));
});
