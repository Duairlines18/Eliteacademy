import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditorStore} from './editor-store.mjs';
const id='00000000-0000-4000-8000-000000000001';
const row={id,event_key:'100',version:'2.1.0',published_at:null,assignments:'0',athlete_content:{id:'100',role:'athlete'},coach_content:{id:'100',role:'coach'}};
test('store uses read-only transactions for catalogue/read and locked append for drafts only',async()=>{
 const txs=[],queries=[];
 const sql={begin:async (...args)=>{
  const fn=args.at(-1);txs.push(args.length===2?args[0]:'write');
  const tx=async(parts,...values)=>{
   const query=parts.join('?');queries.push({query,values});
   if(query.startsWith('insert '))return [{...row,version:values[1],assignments:0,published_at:null}];
   return [row];
  };
  tx.json=v=>v;
  return fn(tx);
 }};
 const store=createEditorStore(sql);
 assert.equal((await store.list())[0].assignments,0);
 assert.equal((await store.read(id)).id,id);
 assert.equal(await store.append(id,async()=>null),null);
 assert.equal(queries.filter(q=>q.query.startsWith('insert ')).length,0);
 const next={event_key:'100',version:'founder-draft-v1-fixture',athlete_content:row.athlete_content,coach_content:row.coach_content,published_at:null};
 const saved=await store.append(id,async current=>{assert.equal(current.id,id);return next});
 assert.equal(saved.published_at,null);assert.deepEqual(txs,['read only','read only','write','write']);
 const insert=queries.find(q=>q.query.startsWith('insert '));
 assert.deepEqual(insert.values,['100',next.version,next.athlete_content,next.coach_content]);
 assert.match(insert.query,/published_at\) values \(\?,\?,\?,\?,null\)/);
 assert.equal(queries.filter(q=>q.query.includes('for share of e')).length,2);
 assert.equal(queries.some(q=>/^\s*(update|delete|alter|grant)\b/i.test(q.query)),false);
});
