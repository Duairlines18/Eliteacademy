import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicationHandler,publicationOperation} from '../functions/programme-publication/handler.mjs';
const a='10000000-0000-4000-8000-000000000001',s='10000000-0000-4000-8000-000000000002',d='10000000-0000-4000-8000-000000000003';
const review={action:'review_saved_revision',source_week_id:s,athlete_id:a,destination_week_id:d};
const commit={...review,action:'commit_saved_revision',approved_revision:'a'.repeat(64)};
const request=(body=review,token='coach-token')=>new Request('https://example.test/publish',{method:'POST',headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json'},body:JSON.stringify(body)});
const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('maps only eight fixed RPCs with strict IDs, week and approval hash',()=>{
 assert.equal(publicationOperation(review).rpc,'admin_review_saved_week_revision');
 assert.deepEqual(publicationOperation(commit).args,{p_source:s,p_athlete:a,p_destination:d,p_approved_revision:commit.approved_revision});
 const qaReview={action:'review_qa_mirror',source_week_id:s,qa_athlete_id:a,preview_label:'Week 13'};
 assert.deepEqual(publicationOperation(qaReview),{rpc:'admin_review_qa_mirror',args:{p_source:s,p_qa_athlete:a,p_label:'Week 13'}});
 assert.equal(publicationOperation({...qaReview,action:'commit_qa_mirror',approved_revision:commit.approved_revision}).rpc,'admin_commit_qa_mirror');
 for(const invalid of [{...qaReview,preview_label:''},{...qaReview,preview_label:'a'.repeat(161)},{...qaReview,qa_athlete_id:'not-an-id'},{...qaReview,action:'commit_qa_mirror'},{...qaReview,target_id:d}])assert.equal(publicationOperation(invalid),null);
 assert.equal(publicationOperation({action:'review_week',target_type:'athlete',target_id:a,week_number:13}).rpc,'admin_review_week');
 assert.equal(publicationOperation({action:'commit_week',target_type:'cohort',target_id:a,week_number:1,week_id:d,approved_revision:commit.approved_revision}).rpc,'admin_commit_week');
 for(const invalid of [{...commit,approved_revision:'bad'},{...review,actor_id:a},{...review,destination_week_id:'not-an-id'},{action:'execute_sql'},{...review,action:'admin_publish_programme_week'},{action:'review_week',target_type:'athlete',target_id:a,week_number:0}])assert.equal(publicationOperation(invalid),null);
});
test('reject missing identity and malformed actions before any network call',async()=>{
 const handler=createPublicationHandler({url:'https://project.test',key:'public-key',fetcher:()=>{throw Error('must not call')}});
 assert.equal((await handler(request(review,null))).status,401);
 assert.equal((await handler(request({...commit,approved_revision:'bad'}))).status,400);
});
test('expired or invalid coach credential never calls RPC',async()=>{
 const paths=[];const handler=createPublicationHandler({url:'https://project.test',key:'public-key',fetcher:async url=>{paths.push(url);return json({},401)}});
 assert.equal((await handler(request())).status,401);
 assert.deepEqual(paths,['https://project.test/auth/v1/user']);
});
test('preserves caller bearer, invokes exact RPC, rejects non-coach, no service role',async()=>{
 const calls=[];const handler=createPublicationHandler({url:'https://project.test',key:'public-key',fetcher:async(url,opts)=>{calls.push({url,opts});return url.endsWith('/user')?json({id:a}):json({code:'42501'},403)}});
 const res=await handler(request(commit,'non-coach-token'));assert.equal(res.status,403);
 assert.equal(calls.length,2);assert.equal(calls[1].url,'https://project.test/rest/v1/rpc/admin_commit_saved_week_revision');
 assert.equal(calls[1].opts.headers.authorization,'Bearer non-coach-token');assert.equal(calls[1].opts.headers.apikey,'public-key');
});
test('returns real RPC receipt unchanged; errors never masquerade as successful publication',async()=>{
 const receipt={receipt_id:s,previous_version_id:d,replayed:false};
 const handler=createPublicationHandler({url:'https://project.test',key:'public-key',fetcher:async url=>url.endsWith('/user')?json({id:a}):json(receipt)});
 const res=await handler(request(commit));assert.equal(res.status,200);assert.deepEqual(await res.json(),receipt);
 const failing=createPublicationHandler({url:'https://project.test',key:'public-key',fetcher:async url=>url.endsWith('/user')?json({id:a}):json({code:'P0001',message:'internal details'},400)});
 const fail=await failing(request(commit));assert.equal(fail.status,409);assert.equal((await fail.json()).code,'PUBLICATION_REJECTED');
});

test('combined actions bind exact live and QA targets and two independent approval revisions',()=>{
 const q='10000000-0000-4000-8000-000000000004',input={action:'review_combined',source_week_id:s,athlete_id:a,destination_week_id:d,qa_athlete_id:q,preview_label:'Week 13'};
 assert.deepEqual(publicationOperation(input),{rpc:'admin_review_combined_publication',args:{p_source:s,p_athlete:a,p_destination:d,p_qa_athlete:q,p_label:'Week 13'}});
 const both={...input,action:'commit_combined',live_revision:'a'.repeat(64),qa_revision:'b'.repeat(64)};
 assert.equal(publicationOperation(both).rpc,'admin_commit_combined_publication');
 for(const invalid of [{...both,qa_revision:''},{...both,qa_athlete_id:a},{...both,actor_id:a},{...input,preview_label:''}])assert.equal(publicationOperation(invalid),null);
});

test('programming API accepts exact draft-save and publication fields but not arbitrary management actions',()=>{
 const input={action:'review_programming_draft',target_type:'athlete',target_id:a,week_id:d};
 assert.equal(publicationOperation({action:'programming_catalog'}).rpc,'admin_programming_catalog');
 assert.equal(publicationOperation(input).rpc,'admin_review_programming_draft');
 const save={...input,action:'save_programming_draft',expected_revision:'a'.repeat(64),programme:{phase:'Synthetic',days:[]},replace:false};
 assert.equal(publicationOperation(save).rpc,'admin_save_programming_draft');
 assert.equal(publicationOperation({...save,replace:'true'}),null);
 assert.equal(publicationOperation({...save,expected_revision:'invalid'}),null);
 assert.equal(publicationOperation({...save,actor:'management_connection'}),null);
 assert.equal(publicationOperation({...input,action:'review_programming_live',week_number:13}).rpc,'admin_review_programming_live');
 const both={action:'review_assigned_week_and_qa',target_type:'cohort',target_id:a,week_id:d,week_number:13,qa_athlete_id:s,preview_label:'Synthetic'};
 assert.equal(publicationOperation(both).rpc,'admin_review_assigned_week_and_qa');
 assert.equal(publicationOperation({...both,action:'commit_assigned_week_and_qa',live_revision:'a'.repeat(64),qa_revision:'b'.repeat(64)}).rpc,'admin_commit_assigned_week_and_qa');
 assert.equal(publicationOperation({...both,qa_athlete_id:a}),null);
 assert.equal(publicationOperation({action:'management_commit_combined_publication'}),null);
});


test('explicit programme extension binds the coach request to an athlete, programme and bounded week',()=>{
 const input={action:'extend_and_create_draft',athlete_id:a,programme_id:s,week_number:14};
 assert.deepEqual(publicationOperation(input),{rpc:'admin_extend_and_create_draft',args:{p_athlete:a,p_programme:s,p_week:14}});
 for(const invalid of [{...input,target_type:'cohort'},{...input,programme_id:null},{...input,week_number:53},{...input,week_number:1}])assert.equal(publicationOperation(invalid),null);
});
