const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
test('school, parent and private demos share compact modal as default',()=>{
 assert.match(html,/\.hub-video-modal:not\(\.expanded\)\{inset:auto 0 0/);
 assert.match(html,/\.hub-video-modal:not\(\.expanded\) \.hub-video-modal-panel\{width:min\(680px,100%\)/);
 assert.match(html,/modal\.classList\.remove\('expanded'\)/);
 assert.match(html,/data-hub-video-expand/);
});
test('expand and minimize keep existing iframe and workout scroll position',()=>{
 assert.match(html,/modal\.classList\.toggle\('expanded'\)/);
 assert.match(html,/expanded\?'Minimize ↙':'Expand ↗'/);
 assert.match(html,/HUB_VIDEO_SCROLL_Y=window\.scrollY/);
 assert.match(html,/window\.scrollTo\(\{top:HUB_VIDEO_SCROLL_Y/);
 assert.match(html,/allowfullscreen><\/iframe>/);
});
test('mobile compact player never forces full viewport height',()=>{
 assert.match(html,/\.hub-video-modal:not\(\.expanded\) \.hub-video-modal-panel\{height:auto;max-height:48dvh/);
 assert.match(html,/\.hub-video-modal:not\(\.expanded\) \.hub-video-modal-frame-wrap\.vertical\{height:min\(28dvh,245px\)/);
});


test('account library shows only current prescribed playback without hiding catalogue or changing other roles',()=>{
 const vm=require('node:vm');
 const start=html.indexOf('  function prescribedLibraryCodes(){'),end=html.indexOf('  function assignedAirZim(',start);
 assert.ok(start>=0&&end>start);
 const prescribed={id:'wu01',code:'WU01',title:'Ankle Rock',videoId:'abcdefghijk'};
 const unassigned={id:'st01',code:'ST01',title:'Unassigned Strength',videoId:'ABCDEFGHIJK'};
 const current={sessions:[{items:[{type:'exercise',code:'WU01'}]},{items:[{type:'exercise',code:'ROUTINE01'}]}]};
 const context={session:()=>({mode:'account',audience:'private-athlete'}),programme:()=>current,HUB_STATE:{contentStatus:'published'},EXERCISES:[prescribed,unassigned],normalizeWorkoutSession:(source,library,p)=>({sections:[{items:source.items}]}),coachingParts:()=>({}),workoutCoaching:()=>'',escapeHtml:s=>String(s??'')};
 vm.createContext(context);vm.runInContext(html.slice(start,end),context);
 for(const audience of ['private-athlete','parent']){
  context.session=()=>({mode:'account',audience});
  assert.equal(context.prescribedLibraryCodes().has('ROUTINE01'),true);
  assert.match(context.exerciseCard(prescribed,0),/href="https:\/\/www.youtube.com\/shorts\/abcdefghijk"/);
  const locked=context.exerciseCard(unassigned,1);
  assert.match(locked,/Unassigned Strength/);
  assert.match(locked,/Not prescribed in your current programme/);
  assert.doesNotMatch(locked,/href=|src=|ABCDEFGHIJK/);
  assert.match(context.libraryExerciseCards([prescribed,unassigned]),/Not prescribed/);
 }
 context.HUB_STATE.contentStatus='draft';
 assert.doesNotMatch(context.exerciseCard(prescribed,0),/href=|src=/);
 context.HUB_STATE.contentStatus='published';
 current.sessions=[{items:[{type:'exercise',code:'ST01'}]}];
 assert.doesNotMatch(context.exerciseCard(prescribed,0),/href=|src=/);
 assert.match(context.exerciseCard(unassigned,1),/href=/);
 for(const session of [{role:'staff'},{role:'athlete'},{mode:'account',audience:'professional'},{mode:'account',audience:'admin'}]){
  context.session=()=>session;assert.match(context.exerciseCard(unassigned,1),/href=/);
 }
});
