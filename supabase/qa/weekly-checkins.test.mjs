import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCheckin,checkinSafety} from '../functions/_shared/weekly-checkins.ts';
const base={formVersion:'2.0',body:'good',readiness:'ready',plannedOutside:'no',recentOutside:'no',note:''};
const end={formVersion:'2.0',completion:'all',challenge:'right',recovery:'good',outside:'no',note:''};
test('end check-in accepts three selections and optional sport note without inventing outside activity',()=>{
 const input={formVersion:'2.0',completion:'all',challenge:'right',recovery:'good',note:'  School trials next Tuesday  '};
 for(const audience of ['parent','private-athlete']){
  const result=normalizeCheckin('end',input,audience);
  assert.equal(result.note,'School trials next Tuesday');
  assert.equal(Object.hasOwn(result,'outside'),false);
  assert.equal(Object.hasOwn(result,'outsideDetails'),false);
  assert.equal(normalizeCheckin('end',{...input,note:''},audience).note,'');
 }
});
test('standard start and end use stable values',()=>{assert.equal(normalizeCheckin('start',base,'private-athlete').readiness,'ready');assert.equal(normalizeCheckin('end',end,'parent').completion,'all');assert.equal(checkinSafety(base),false);});
test('every unspecified/invalid answer fails server validation',()=>{for(const key of ['body','readiness','plannedOutside','recentOutside'])assert.throws(()=>normalizeCheckin('start',{...base,[key]:'invalid'},'private-athlete'),/Invalid check-in/);assert.throws(()=>normalizeCheckin('end',{...end,completion:undefined},'parent'));});
test('parent unknown is explicit, never healthy or completed, and unavailable to private athletes',()=>{const unknown={...base,body:'unknown',readiness:'unknown',plannedOutside:'unknown',recentOutside:'unknown'};assert.equal(normalizeCheckin('start',unknown,'parent').body,'unknown');assert.throws(()=>normalizeCheckin('start',unknown,'private-athlete'));assert.equal(normalizeCheckin('end',{...end,completion:'unknown'},'parent').completion,'unknown');});
test('pain requires symptoms, applicable severity and movement impact; severity zero survives',()=>{const x={...base,body:'pain'};assert.throws(()=>normalizeCheckin('start',x,'parent'));for(const invalid of [-1,11,'5',null])assert.throws(()=>normalizeCheckin('start',{...x,symptoms:'Knee',painApplicable:'yes',severity:invalid,movement:'yes'},'parent'));const result=normalizeCheckin('start',{...x,symptoms:'Knee tightness',painApplicable:'yes',severity:0,movement:'unsure'},'parent');assert.equal(result.severity,0);assert.equal(checkinSafety(result),true);});
test('illness without pain has no required numerical severity',()=>{const result=normalizeCheckin('start',{...base,body:'unwell',symptoms:'Feeling sick',painApplicable:'no',movement:'no'},'private-athlete');assert.equal(result.severity,null);assert.equal(checkinSafety(result),true);});
test('outside activity requires one concise activity-and-date answer for each timeframe',()=>{assert.throws(()=>normalizeCheckin('start',{...base,plannedOutside:'both'},'parent'));const x=normalizeCheckin('start',{...base,plannedOutside:'both',plannedOutsideDetails:'Soccer Tue, match Sat',recentOutside:'training',recentOutsideDetails:'Gym yesterday'},'parent');assert.match(x.plannedOutsideDetails,/Soccer/);assert.throws(()=>normalizeCheckin('end',{...end,outside:'match'},'private-athlete'));});
test('partial report reason is required and pain/illness reason triggers symptom followups and safety',()=>{assert.throws(()=>normalizeCheckin('end',{...end,completion:'some'},'parent'));assert.throws(()=>normalizeCheckin('end',{...end,completion:'none',incompleteReason:'pain'},'private-athlete'));const x=normalizeCheckin('end',{...end,completion:'some',incompleteReason:'school'},'private-athlete');assert.equal(x.incompleteReason,'school');const y=normalizeCheckin('end',{...end,completion:'none',incompleteReason:'pain',symptoms:'Cold',painApplicable:'no',movement:'no'},'private-athlete');assert.equal(checkinSafety(y),true);});
test('unknown applicable pain is parent-only; unknown details never invent symptoms',()=>{const x=normalizeCheckin('start',{...base,body:'pain',symptoms:'Child said ankle hurts',painApplicable:'unknown',movement:'unknown'},'parent');assert.equal(x.severity,null);assert.equal(x.movement,'unknown');assert.throws(()=>normalizeCheckin('start',{...x},'private-athlete'));});
test('notes are trimmed and unexpected identity/control fields never reach storage',()=>{const x=normalizeCheckin('start',{...base,note:' hi ',athleteId:'other',cleared:true},'parent');assert.equal(x.note,'hi');assert.equal(x.athleteId,undefined);assert.equal(x.cleared,undefined);});

test('parent can report known pain with unknown severity without guessing',()=>{const x=normalizeCheckin('start',{...base,body:'pain',symptoms:'Child reports pain, location not known',painApplicable:'yes',severity:'unknown',movement:'unknown'},'parent');assert.equal(x.severity,'unknown');assert.throws(()=>normalizeCheckin('start',{...x},'private-athlete'));});

test('parent emoji selections persist canonical values; old clients and private check-ins unchanged',()=>{
 const extras={duration:'30to45',enjoyment:'yes',favorite:'jumping'};const result=normalizeCheckin('end',{...end,...extras},'parent');for(const [k,v] of Object.entries(extras))assert.equal(result[k],v);
 for(const key of Object.keys(extras)){assert.throws(()=>normalizeCheckin('end',{...end,[key]:'invalid'},'parent'));assert.equal(normalizeCheckin('end',end,'parent')[key],undefined);assert.equal(normalizeCheckin('end',{...end,...extras},'private-athlete')[key],undefined);}
 assert.equal(normalizeCheckin('end',{...end,enjoyment:'unknown'},'parent').enjoyment,'unknown');
});
