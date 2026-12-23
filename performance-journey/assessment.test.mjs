import test from 'node:test';
import assert from 'node:assert/strict';
import {assessments,featured,improvement} from './assessment.mjs';
const baseline={metric:'Jump',unit:'in',protocol:'standing',direction:'higher',stage:'baseline',tested_on:'2026-10-01',value:10};
const retest={...baseline,stage:'retest',tested_on:'2026-12-01',value:12,featured:1};
test('comparison uses the matching dated baseline in either input order',()=>{
 const history=assessments([retest,baseline]);assert.equal(improvement(featured(history)[0]),'+2 in (+20%)');
});
test('missing values and changed protocols cannot establish improvement',()=>{
 assert.equal(featured(assessments([baseline,{...retest,protocol:'running'}])).length,0);
 assert.equal(assessments([{...baseline,value:null}]).length,0);
});
test('lower times improve and zero baselines have no percentage',()=>{
 const rows=[baseline,retest].map(r=>({...r,direction:'lower',unit:'s'}));
 assert.equal(assessments(rows)[1].percent,-20);
 assert.equal(assessments([{...baseline,value:0},retest])[1].percent,null);
});
