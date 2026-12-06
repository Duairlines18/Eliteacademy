import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHandoff,receiptPair,verifyPair} from '../../hub/publication/publication-logic.mjs';
const u=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const input={source_week_id:u(1),athlete_id:u(2),destination_week_id:u(3),qa_athlete_id:u(4),preview_label:'Week 13'};
const hash=o=>'#'+new URLSearchParams(o);
test('handoff accepts exact identifiers and refuses duplicates, malformed and unexpected fields',()=>{
 assert.deepEqual(parseHandoff(hash(input)),input);
 assert.equal(parseHandoff(hash({...input,qa_athlete_id:u(2)})),null);
 assert.equal(parseHandoff(hash({...input,source_week_id:'invalid'})),null);
 assert.equal(parseHandoff(hash({...input,preview_label:''})),null);
 assert.equal(parseHandoff(hash({...input,access_token:'forbidden'})),null);
 assert.equal(parseHandoff(hash(input)+'&athlete_id='+u(5)),null);
});
test('receipts are distinct, verification remains separate from successful publication',async()=>{
 const payload={live:{receipt_id:u(5)},qa:{receipt_id:u(6)}};
 assert.deepEqual(receiptPair(payload),[['Live athlete',u(5)],['QA Preview',u(6)]]);
 assert.throws(()=>receiptPair({live:{receipt_id:u(5)},qa:{receipt_id:u(5)}}),/two distinct receipts/);
 const outcome=await verifyPair(payload,async body=>{
  if(body.receipt_id===u(6))throw Error('readback pending');
  return {receipt_id:body.receipt_id,verified_at:'2026-12-06T00:00:00Z',days:7,blocks:13};
 });
 assert.deepEqual(outcome.map(x=>x.verified),[true,false]);
 const retry=await verifyPair(payload,async body=>({receipt_id:body.receipt_id,verified_at:'2026-12-06T00:00:00Z',days:7,blocks:13}));
 assert.deepEqual(retry.map(x=>x.verified),[true,true]);
});
test('wrong verification receipt or absent verification timestamp is never shown as verified',async()=>{
 const payload={live:{receipt_id:u(5)},qa:{receipt_id:u(6)}};
 const result=await verifyPair(payload,async()=>({receipt_id:u(7),verified_at:'yes'}));assert.deepEqual(result.map(x=>x.verified),[false,false]);
 const unstamped=await verifyPair(payload,async body=>({receipt_id:body.receipt_id}));assert.deepEqual(unstamped.map(x=>x.verified),[false,false]);
});
