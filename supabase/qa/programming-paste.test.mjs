import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProgramme} from '../../hub/publication/programming-paste.mjs';
const e={code:'EX1',name:'Synthetic Movement One',video_url:'https://www.youtube.com/watch?v=abcdefghijk',active:true};
const raw='Programme: Rhythm\nDates: Example dates\nObjective: Smooth pace\nMonday — Run\nRun: 30 minutes easy.\nBlock: Mobility\nExercise: EX1 | 2 × 8/side | 45 sec | Stay controlled.\nTuesday — Rhythm\nRun: Up to 8 × 300m in 48–52 seconds; stop after six if rhythm deteriorates.';
test('plain text paste preserves running instructions, dosages, cues and exact canonical demonstration',()=>{
 const result=parseProgramme(raw,[e]);assert.equal(result.phase,'Rhythm');assert.equal(result.dates,'Example dates');
 assert.equal(result.days.length,2);assert.deepEqual(result.days[0].blocks[0].content.items,['Run: 30 minutes easy.']);
 const b=result.days[0].blocks[1].content;assert.equal(b.prescriptions[0].exerciseCode,'EX1');assert.equal(b.prescriptions[0].dosage,'2 × 8/side');assert.equal(b.prescriptions[0].rest,'45 sec');assert.deepEqual(b.video_links,[{item_index:0,exercise:e.name,video_url:e.video_url}]);
 assert.match(result.days[1].blocks[0].content.items[0],/stop after six/);
});
test('structured JSON import uses exactly the same validation and library resolution',()=>{
 const r=parseProgramme(JSON.stringify({phase:'Movement',days:[{day:'Friday',blocks:[{title:'Strength',exercises:[{exercise:e.name,dosage:'3 × 5',cues:'Hold steady'}]}]}]}),[e]);assert.equal(r.days[0].blocks[0].content.prescriptions[0].exerciseCode,'EX1');
});
test('ambiguous, missing, inactive, uncoded, duplicate and invalid paste is refused without inventing content',()=>{
 for(const value of [raw.replace('EX1','Unknown Movement'),raw.replace('2 × 8/side',''),raw+'\nMonday\nRun: Easy',raw+'\nDo some more hops',raw.replace('Programme: Rhythm',''),raw+'\nExercise: EX1'])assert.throws(()=>parseProgramme(value,[e]));
 assert.throws(()=>parseProgramme(raw,[e,{...e,code:'EX1'}]),/exact, unique/);
 assert.throws(()=>parseProgramme(raw,[{...e,active:false}]),/active library/);
 assert.throws(()=>parseProgramme(JSON.stringify({phase:'x',days:[{day:'Monday',blocks:[{title:'x',instructions:['Run'],exercises:[{exercise:'EX1',dosage:'2 x 8'}]}]}]}),[e]),/not both/);
});
test('large supported weekly paste is retained and validated without truncating coaching cues',()=>{
 const lines=Array.from({length:50},(_,i)=>'Instruction: Controlled rep '+i+' '+('a'.repeat(500)));
 const r=parseProgramme(['Programme: Long week','Monday',...lines].join('\n'),[e]);
 assert.equal(r.days[0].blocks[0].content.items.length,50);
 assert.ok(r.days[0].blocks[0].content.items[49].endsWith('a'.repeat(500)));
});

test('labeled paste creates ordered phases while explicit block headings remain authoritative',()=>{
 const input=['Programme: Rhythm','Tuesday','Warm-up: Jog 5 minutes','Run: 6 × 200m — 35 seconds — rest 2 minutes','Cooldown: Easy jog','Feedback: Log times'].join('\n');
 const result=parseProgramme(input,[e]);assert.deepEqual(result.days[0].blocks.map(b=>b.title),['Warm-up','Main session','Cool-down','Session feedback']);
 assert.deepEqual(result.days[0].blocks.flatMap(b=>b.content.items),['Warm-up: Jog 5 minutes','Run: 6 × 200m — 35 seconds — rest 2 minutes','Cooldown: Easy jog','Feedback: Log times']);
 const explicit=parseProgramme(['Programme: Strength','Wednesday','Block: Preparation','Warm-up: Easy movement','Exercise: EX1 | 2 × 8','Block: Main session','Run: Easy'].join('\n'),[e]);
 assert.deepEqual(explicit.days[0].blocks.map(b=>b.title),['Preparation','Preparation','Main session']);
});
