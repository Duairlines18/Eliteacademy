import test from 'node:test';
import assert from 'node:assert/strict';
import {createManagementVerificationHandler} from '../functions/management-verify-week-delivery/handler.mjs';
const job='10000000-0000-4000-8000-000000000001',receipt='10000000-0000-4000-8000-000000000002',ticket='a'.repeat(64),revision='b'.repeat(64);
const request=(body,method='POST')=>new Request('https://example.invalid',{method,...(method==='POST'?{body:JSON.stringify(body)}:{})});
const counts={days:7,blocks:13,exercise_video_mappings:50,instruction_video_mappings:0};
test('management verifier only reads recipient after exact one-time ticket claim and stamps on real readback',async()=>{
 let claimed=false,checks=0,stamps=0;
 const handle=createManagementVerificationHandler({claim:async(id,t)=>{if(id!==job||t!==ticket||claimed)return null;claimed=true;return {job_id:job,receipt_id:receipt,revision};},verify:async j=>{checks++;assert.equal(j.receipt_id,receipt);return counts;},complete:async(id,success,c)=>{stamps++;assert.equal(id,job);assert.equal(success,true);assert.deepEqual(c,counts);return {state:'verified',receipt_id:receipt,verified_at:'2026-12-06T00:00:00Z'};}});
 assert.equal((await handle(request({job_id:job,ticket:'c'.repeat(64)}))).status,403);assert.equal(checks,0);
 assert.equal((await handle(request({job_id:job,ticket,receipt_id:receipt}))).status,400);
 assert.equal((await handle(request({job_id:job,ticket}))).status,200);
 assert.equal((await handle(request({job_id:job,ticket}))).status,403);
 assert.equal(checks,1);assert.equal(stamps,1);
});
test('failed recipient verification does not report success or stamp receipt',async()=>{
 const calls=[];const handle=createManagementVerificationHandler({claim:async()=>({job_id:job,receipt_id:receipt,revision}),verify:async()=>{throw Error('mismatch');},complete:async(...args)=>calls.push(args)});
 assert.equal((await handle(request({job_id:job,ticket}))).status,409);assert.deepEqual(calls,[[job,false,null]]);
});
