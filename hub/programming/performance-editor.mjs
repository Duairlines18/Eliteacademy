export function mountPerformanceEditor(db){
  const byId=id=>document.getElementById(id);
  const editor=byId('performanceEditor'),body=byId('performanceBody'),form=byId('assessmentForm'),status=byId('performanceStatus');
  const pages={understand:'Understand',visualise:'Visualise',apply:'Apply',competition:'Competition',plan:'Develop',reflect:'Reflect'};
  const editionForm=byId('editionForm');
  for(const [key,title] of Object.entries(pages)){
    const label=document.createElement('label');label.textContent=title;
    const input=document.createElement('textarea');input.name=key;input.required=true;input.maxLength=2000;
    label.append(input);byId('editionLessons').append(label);
  }
  let selected=null,generation=0,busy=false;
  async function call(action,input={}){
    if(!selected)throw Error('Select an athlete.');
    const {data,error}=await db.rpc('admin_athletic_performance',{p_action:action,p_athlete:selected.target_id,p_programme:selected.programme_id,p_input:input});
    if(error)throw Error(error.message);
    return data;
  }
  function addRow(container,label,action,id,buttonLabel){
    const row=document.createElement('p');row.textContent=label+' ';
    if(action){
      const button=document.createElement('button');button.type='button';button.textContent=buttonLabel;
      button.onclick=()=>{if(!busy && window.confirm(buttonLabel+' for '+selected.recipient+'?\n'+label))run(action,{id});};
      row.append(button);
    }
    container.append(row);
  }
  async function run(action,input){
    if(busy||!selected)return;
    const token=generation;busy=true;status.textContent='Loading…';
    try{
      if(action)await call(action,input);
      if(token!==generation)return;
      const data=await call('review');
      if(token!==generation)return;
      const rows=byId('assessmentRows'),editions=byId('performanceEditions');
      rows.replaceChildren();editions.replaceChildren();
      for(const r of data.records){
        const label=[r.metric,r.stage,r.tested_on,r.value+' '+r.unit,r.direction+' is better',r.protocol,r.source_reference,r.featured?'Summary priority '+r.featured:'History only',r.coach_message,r.published_at?'Published':'Draft'].filter(Boolean).join(' · ');
        addRow(rows,label,r.published_at?null:'publish_assessment',r.id,'Publish verified assessment');
      }
      for(const e of data.editions){
        const label=e.title+' · '+e.version;
        const review=document.createElement('details'),heading=document.createElement('summary');heading.textContent=label;review.append(heading);
        for(const key of Object.keys(pages)){const line=document.createElement('p');line.textContent=pages[key]+' · '+(e.content.lessons?.[key]?.body||'');review.append(line);}
        editions.append(review);
        addRow(review,label,e.published?'assign_edition':'publish_edition',e.id,e.published?'Assign published edition':'Publish reviewed edition to catalogue');
      }
      if(!data.editions.length)editions.textContent='No approved editions available.';
      if(action==='save_edition')editionForm.reset();
      if(action==='save_assessment')form.reset();
      body.hidden=false;status.textContent=action?'Saved.':'Records loaded.';
    }catch(error){if(token===generation)status.textContent=error.message;}
    finally{if(token===generation)busy=false;}
  }
  byId('reviewPerformance').onclick=()=>run(null);
  form.onsubmit=event=>{event.preventDefault();const data=Object.fromEntries(new FormData(form));data.featured=data.featured||null;run('save_assessment',data);};
  editionForm.onsubmit=event=>{
    event.preventDefault();const fields=new FormData(editionForm);
    const lessons=Object.fromEntries(Object.entries(pages).map(([key,title])=>[key,{title,body:fields.get(key)}]));
    run('save_edition',{title:fields.get('title'),version:fields.get('version'),cue:fields.get('cue'),lessons});
  };
  return {select(target){
    generation++;busy=false;selected=target?.target_type==='athlete' && !target.is_qa ? target:null;
    editor.hidden=!selected;editor.open=false;form.reset();editionForm.reset();body.hidden=true;status.textContent='';
    byId('assessmentRows').replaceChildren();byId('performanceEditions').replaceChildren();
    byId('performanceTarget').textContent=selected?selected.recipient+' · '+selected.programme:'';
  }};
}
