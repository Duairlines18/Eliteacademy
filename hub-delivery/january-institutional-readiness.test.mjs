import assert from 'node:assert/strict';
import {validateInstitutionalDraft,previewInstitutionalDraft} from '../supabase/functions/_shared/institutional-config.mjs';
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
let count=0;
for(const [offset,accent,frequency] of [[1000,'#990000',3],[2000,'#174d35',2]]){
 const d={version:1,organizationId:uid(offset+1),cohortId:uid(offset+2),programmeId:uid(offset+3),branding:{version:1,name:'Synthetic school '+offset,crestKey:'fixture/crest.png',palette:{accent,onAccent:'#ffffff',paper:'#ffffff',ink:'#111111',deep:accent,onDeep:'#ffffff',soft:'#ffffff',line:'#dddddd'}},durationWeeks:4,startDate:'2027-01-04',endDate:'2027-01-31',expectedCoachedSessionsPerWeek:frequency,weeks:Array.from({length:4},(_,i)=>({number:i+1,phase:'Foundation',days:Array.from({length:frequency+1},(_,j)=>({trainingDayId:uid(offset+100+i*10+j),kind:j===frequency?'optional':'coached'}))})),toolkits:[{editionId:uid(offset+4),coachOnly:false},{editionId:uid(offset+5),coachOnly:true}]};
 const p=previewInstitutionalDraft(d);
 assert.equal(p.activationAllowed,false);assert.deepEqual(p.toolkitCounts,{coach:2,athlete:1});
 assert.equal(p.weeks.length,4);for(const w of p.weeks){assert.equal(w.coached,frequency);assert.equal(w.optional,1);assert.equal(w.actualTrainingDays,frequency+1);}
 for(const toolkits of [[],[d.toolkits[0]],d.toolkits]){assert.equal(previewInstitutionalDraft({...d,toolkits}).toolkitCounts.coach,toolkits.length);count++;}
 for(const mutate of [x=>x.branding.crestKey='https://example.com/a.png',x=>x.branding.palette.accent='#eeeeee',x=>x.weeks[0].days[0].kind='unknown',x=>x.weeks[1].days[0].trainingDayId=x.weeks[0].days[0].trainingDayId,x=>x.toolkits.push(x.toolkits[0]),x=>x.athletes=[]]){const bad=JSON.parse(JSON.stringify(d));mutate(bad);assert.throws(()=>validateInstitutionalDraft(bad));count++;}
 count++;
}
console.log(count+' configuration scenarios passed; no enrollment, authorization or browser claims.');
