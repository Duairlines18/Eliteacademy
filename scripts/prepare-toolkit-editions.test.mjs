import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareEditions,draftSql} from './prepare-toolkit-editions.mjs';
const fixture=(id,role)=>({id,role,title:'Synthetic '+id,cue:"Coach's cue",navigation:['understand','apply','competition','plan','reflect'].map(k=>[k]),lesson:{cue:'Synthetic',parts:[['a','b']],quiz:['q','a']},weeks:[{title:'Week',resources:[{pathwayId:'x'}]}],paths:[{id:'x'}],modules:[],race:[],flights:[],competition:['Synthetic'],benchmarks:[]});
const input=Object.fromEntries(['coach','athlete'].map(role=>[role,['100','200','800'].map(id=>fixture(id,role))]));
test('four independent draft editions, role separation and no assignment or publication writes',()=>{
 const rows=prepareEditions(input,'1.0.0');assert.deepEqual(rows.map(r=>r.event_key),['100','200','800','PLYO']);
 assert.equal(rows[3].athlete_content.role,'athlete');assert.equal(rows[3].coach_content.role,'coach');
 const sql=draftSql(rows);assert.match(sql,/ON CONFLICT \(event_key,version\) DO NOTHING/);assert.match(sql,/published_at IS NULL/);assert.match(sql,/Coach''s cue/);assert.doesNotMatch(sql,/hub_toolkit_assignments|UPDATE public\./);
});
test('missing 800 and malformed roles cannot silently become published content',()=>{
 const bad=structuredClone(input);bad.coach.pop();assert.throws(()=>prepareEditions(bad,'1.0.0'),/Missing/);
 assert.deepEqual(prepareEditions(bad,'1.0.0',['100','200','PLYO']).map(r=>r.event_key),['100','200','PLYO']);
 bad.athlete[0].role='coach';assert.throws(()=>prepareEditions(bad,'1.0.0',['100']),/Invalid identity/);
});
test('unresolved resources and unexpected private fields rejected',()=>{
 const bad=structuredClone(input);bad.coach[0].weeks[0].resources[0].pathwayId='missing';
 assert.throws(()=>prepareEditions(bad,'1.0.0',['100']),/Unresolved/);
 bad.coach[0].privateData='not allowed';assert.throws(()=>prepareEditions(bad,'1.0.0',['100']),/Unexpected/);
});

test('SQL assertion delimiter cannot collide with lesson content',()=>{
 const rows=prepareEditions(input,'1.0.0',['100']);
 rows[0].athlete_content.cue="Coach's $edition_check$ and $edition_check_$ cue";
 const sql=draftSql(rows);
 assert.match(sql,/DO \$edition_check__\$ BEGIN/);
 assert.match(sql,/END \$edition_check__\$;/);
 assert.match(sql,/Coach''s \$edition_check\$ and \$edition_check_\$ cue/);
});
