// Verify the recipient's shaped exercise library and row-scoped demo references.
const list=value=>Array.isArray(value)?value:[];
const url=e=>e?.video_url|| (e?.video_id?'https://www.youtube.com/watch?v='+e.video_id:'');
const shapedUrl=e=>e?.videoUrl|| (e?.videoId?'https://www.youtube.com/watch?v='+e.videoId:'');
const demoOK=value=>typeof value==='string'&&/^https:\/\/(?:(?:(?:www\.|m\.)?youtube\.com|(?:www\.)?youtube-nocookie\.com)\/(?:watch\?(?:[^#]*&)?v=[A-Za-z0-9_-]{11}(?:&[^#]*)?|(?:shorts|embed)\/[A-Za-z0-9_-]{11}\/?(?:\?[^#]*)?)|(?:www\.)?youtu\.be\/[A-Za-z0-9_-]{11}\/?(?:\?[^#]*)?)(?:#.*)?$/i.test(value);
export function verifyDeliveredVideos(view,bundle){
 const library=list(bundle.exercises).filter(e=>e.active!==false), delivered=list(view.exercises);
 const find=(code)=>{const matches=library.filter(e=>e.code===code);if(matches.length!==1)throw Error('Exercise library mapping unavailable');return matches[0];};
 function check(code){const expected=find(code), rows=delivered.filter(e=>e.code===code);
  if(rows.length!==1||rows[0].title!==expected.name||!demoOK(url(expected))||shapedUrl(rows[0])!==url(expected))throw Error('Delivered video differs from exercise library');
  return expected;
 }
 let structured=0, textLinks=0;
 for(const session of list(view.programme?.sessions)){
  const blocks=list(bundle.blocks).filter(b=>b.training_day_id===session.id);
  for(const p of list(session.prescriptions)){check(p.exerciseCode);structured++;if(p.alternativeExerciseCode)check(p.alternativeExerciseCode);}
  for(const block of blocks){
   for(const code of list(block.content?.exerciseCodes))check(code);
   const items=list(block.content?.items);
   if(!items.length)continue; // Structured-only videos are resolved through the exercise library.
   const links=list(block.content?.video_links);
   if(!links.length)continue;
   const section=list(session.itemSections).filter(s=>s.order===(block.sort_order||0)&&s.title===String(block.title||'Session Instructions').trim());
   if(section.length!==1)throw Error('Missing or ambiguous delivered instruction section');
   for(const link of links){
    if(!Number.isInteger(link.item_index)||link.item_index<0||typeof items[link.item_index]!=='string')throw Error('Invalid source demo row');
    const matches=library.filter(e=>e.name===link.exercise);if(matches.length!==1)throw Error('Ambiguous source exercise');
    const e=check(matches[0].code);
    if(list(section[0].videoLinks).filter(v=>v.itemIndex===link.item_index&&v.code===e.code&&v.title===e.name&&v.url===url(e)).length!==1)throw Error('Wrong delivered instruction video');
    textLinks++;
   }
   if(list(section[0].videoLinks).length!==links.length)throw Error('Unexpected delivered instruction video');
  }
 }
 return {structured,textLinks};
}
