// Institutional enrollment is distinct from programme publication.
// Use the existing Control Room session and server authorization, never local identity claims.
export function mountInstitutionalReview(request){
 const $=id=>document.getElementById(id);
 const input=$('institutionManifest'),action=$('institutionAction'),preview=$('institutionPreview'),
  status=$('institutionStatus'),approval=$('institutionApproval'),summary=$('institutionSummary'),
  confirm=$('institutionConfirm'),commit=$('institutionCommit');
 let reviewed=null,busy=false,generation=0;
 const setStatus=value=>{status.textContent=value;};
 function buttons(){input.disabled=action.disabled=preview.disabled=busy;confirm.disabled=busy;commit.disabled=busy||!reviewed||!confirm.checked;}
 function clear(){reviewed=null;approval.hidden=true;confirm.checked=false;summary.textContent='';buttons();}
 function invalidate(){generation++;clear();setStatus('Configuration changed. Review before committing.');}
 input.addEventListener('input',invalidate);action.addEventListener('change',invalidate);confirm.addEventListener('change',buttons);
 function describe(manifest,result,operation){
  const s=result.summary,b=manifest.branding;
  return [operation==='disable'?'Disable enrollment':'Activate / update enrollment',
   b.name+' · '+(b.motto||'No motto'), 'Organization: '+manifest.organizationId,
   'Cohort: '+manifest.cohortId,'Programme: '+manifest.programmeId,
   'Dates: '+manifest.startDate+' to '+manifest.endDate,
   'Revision reviewed: '+result.revision,
   s.durationWeeks+' weeks · '+s.expectedCoachedSessionsPerWeek+' expected coached sessions/week',
   ...s.weeks.map(w=>'Week '+w.number+' · '+w.phase+' · '+w.actualTrainingDays+' training days · '+w.routines+' routines'),
   'Toolkit editions: '+s.toolkitCounts.coach+' coach / '+s.toolkitCounts.athlete+' athlete',
   ...manifest.toolkits.map(t=>t.editionId+(t.coachOnly?' · coach only':' · coach and athlete')),
   'This action does not publish or change any training prescription.'].join('\n');
 }
 preview.onclick=async()=>{
  if(busy)return;
  const g=++generation;clear();busy=true;buttons();setStatus('Checking school configuration and database references…');
  try{
   if(input.value.length>180000)throw Error('Configuration is too large.');
   const raw=input.value,operation=action.value,manifest=JSON.parse(raw);
   if(!['activate','disable'].includes(operation))throw Error('Choose an enrollment operation.');
   const reviewAction=operation==='disable'?'preview_disable':'preview';
   const result=await request({action:reviewAction,manifest});
   if(g!==generation)return;
   if(result.action!==reviewAction||!Number.isSafeInteger(result.revision)||result.revision<0||
      !result.summary||result.summary.schoolName!==manifest.branding.name.trim()||
      !Array.isArray(result.summary.weeks)||!result.summary.toolkitCounts)throw Error('Invalid configuration review response.');
   if(operation==='disable'&&result.revision===0)throw Error('No existing enrollment to disable.');
   reviewed={manifest,raw,operation,revision:result.revision};
   summary.textContent=describe(manifest,result,operation);approval.hidden=false;
   setStatus('Configuration reviewed. Explicit approval is required before enrollment changes.');
  }catch(e){if(g===generation){clear();setStatus(e instanceof SyntaxError?'Paste a valid JSON configuration.':e.message);}}
  finally{if(g===generation){busy=false;buttons();}}
 };
 commit.onclick=async()=>{
  if(busy||!reviewed||!confirm.checked)return;
  const snapshot=reviewed;
  if(input.value!==snapshot.raw||action.value!==snapshot.operation){invalidate();return;}
  const g=++generation;busy=true;buttons();setStatus('Submitting the approved enrollment revision…');
  try{
   const result=await request({action:snapshot.operation,manifest:snapshot.manifest,revision:snapshot.revision});
   if(g!==generation)return;
   if(result.action!==snapshot.operation||!Number.isSafeInteger(result.revision)||
      result.revision<1||result.revision<snapshot.revision||result.revision>snapshot.revision+1)throw Error('Enrollment response could not be confirmed.');
   clear();setStatus('Enrollment revision '+result.revision+' confirmed. No programme publication occurred.');
  }catch(e){if(g===generation){clear();setStatus(e.message+' Review the current revision before retrying.');}}
  finally{if(g===generation){busy=false;buttons();}}
 };
 return {busy:()=>busy,reset(){generation++;busy=false;input.value='';action.value='activate';clear();setStatus('');}};
}
