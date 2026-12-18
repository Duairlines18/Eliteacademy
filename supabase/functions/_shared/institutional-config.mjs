// Universal School Hub v1: pure validation of draft configuration, not authorization or activation.
// Do not accept credentials, access codes, athlete data or coaching prescriptions in this contract.
export const INSTITUTIONAL_CONTRACT_VERSION = 1;
export const SESSION_KINDS = Object.freeze(['coached','optional','routine']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hex = /^#[0-9a-f]{6}$/i;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
const fail = path => { throw new TypeError('Invalid institutional configuration: ' + path); };
function fields(value, allowed, path) {
  if (!object(value) || Object.keys(value).some(k => !allowed.includes(k))) fail(path);
  return value;
}
function label(value, max, path, optional = false) {
  if (optional && (value === undefined || value === '')) return '';
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[<>\u0000-\u001f\u007f]/.test(value)) fail(path);
  return value.trim();
}
function id(value, path) {
  if (typeof value !== 'string' || !uuid.test(value)) fail(path);
  return value.toLowerCase();
}
function integer(value, min, max, path) {
  if (!Number.isInteger(value) || value < min || value > max) fail(path);
  return value;
}
function date(value, path) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(path);
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== value) fail(path);
  return value;
}
function unique(values, path) {
  if (new Set(values).size !== values.length) fail(path);
}
function colour(value, path) {
  if (typeof value !== 'string' || !hex.test(value)) fail(path);
  return value.toLowerCase();
}
function luminance(value) {
  const channels = [1,3,5].map(i => parseInt(value.slice(i,i+2),16)/255)
    .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}
export function contrastRatio(a,b) {
  const x=luminance(colour(a,'contrast foreground')), y=luminance(colour(b,'contrast background'));
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function validateInstitutionalBrand(input) {
  const b=fields(input,['version','name','motto','secondaryMotto','crestKey','palette'],'branding');
  if (b.version !== INSTITUTIONAL_CONTRACT_VERSION) fail('branding.version');
  // Asset keys only: the renderer will resolve them against a trusted branding storage origin.
  // No external URL, scriptable SVG, data URI, traversal, query or fragment.
  if (typeof b.crestKey !== 'string' || b.crestKey.length > 180 ||
      !/^[a-z0-9_-]+\/[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(b.crestKey)) fail('branding.crestKey');
  const names=['accent','onAccent','paper','ink','deep','onDeep','soft','line'];
  const palette=fields(b.palette,names,'branding.palette');
  const p=Object.fromEntries(names.map(k=>[k,colour(palette[k],'branding.palette.'+k)]));
  for (const [foreground,background] of [['ink','paper'],['onAccent','accent'],['onDeep','deep'],['accent','paper'],['soft','deep']]) {
    if (contrastRatio(p[foreground],p[background]) < 4.5) fail('branding.palette contrast '+foreground+'/'+background);
  }
  return {version:b.version,name:label(b.name,120,'branding.name'),motto:label(b.motto,100,'branding.motto',true),
    secondaryMotto:label(b.secondaryMotto,100,'branding.secondaryMotto',true),crestKey:b.crestKey,palette:p};
}
export function validateInstitutionalDraft(input) {
  const d=fields(input,['version','organizationId','cohortId','programmeId','branding','durationWeeks','startDate','endDate','expectedCoachedSessionsPerWeek','weeks','toolkits'],'draft');
  if (d.version !== INSTITUTIONAL_CONTRACT_VERSION) fail('version');
  const durationWeeks=integer(d.durationWeeks,1,104,'durationWeeks');
  const startDate=date(d.startDate,'startDate'),endDate=date(d.endDate,'endDate');
  if(endDate < startDate) fail('endDate');
  const expectedCoachedSessionsPerWeek=integer(d.expectedCoachedSessionsPerWeek,1,7,'expectedCoachedSessionsPerWeek');
  if (!Array.isArray(d.weeks) || d.weeks.length > durationWeeks) fail('weeks');
  const weeks=d.weeks.map((raw,i)=>{
    const path='weeks['+i+']',w=fields(raw,['number','phase','days'],path);
    if(!Array.isArray(w.days)) fail(path+'.days');
    const days=w.days.map((row,j)=>{
      const p=path+'.days['+j+']',s=fields(row,['trainingDayId','kind'],p);
      if(!SESSION_KINDS.includes(s.kind)) fail(p+'.kind');
      return {trainingDayId:id(s.trainingDayId,p+'.trainingDayId'),kind:s.kind};
    });
    return {number:integer(w.number,1,durationWeeks,path+'.number'),phase:label(w.phase,120,path+'.phase'),days};
  });
  unique(weeks.map(w=>w.number),'duplicate week');
  unique(weeks.flatMap(w=>w.days.map(s=>s.trainingDayId)),'duplicate training day');
  if(!Array.isArray(d.toolkits)) fail('toolkits');
  const toolkits=d.toolkits.map((raw,i)=>{
    const path='toolkits['+i+']',t=fields(raw,['editionId','coachOnly'],path);
    if(typeof t.coachOnly!=='boolean') fail(path+'.coachOnly');
    return {editionId:id(t.editionId,path+'.editionId'),coachOnly:t.coachOnly};
  });
  unique(toolkits.map(t=>t.editionId),'duplicate toolkit edition');
  return {version:d.version,organizationId:id(d.organizationId,'organizationId'),cohortId:id(d.cohortId,'cohortId'),
    programmeId:id(d.programmeId,'programmeId'),branding:validateInstitutionalBrand(d.branding),durationWeeks,startDate,endDate,
    expectedCoachedSessionsPerWeek,weeks:weeks.sort((a,b)=>a.number-b.number),toolkits};
}
// A preview is deterministic and side-effect-free. It cannot confirm database references,
// publication, membership, storage ownership or activation; those require the admin service.
export function previewInstitutionalDraft(input) {
  const draft=validateInstitutionalDraft(input);
  return {contractVersion:draft.version,mode:'dry-run',activationAllowed:false,schoolName:draft.branding.name,
    durationWeeks:draft.durationWeeks,expectedCoachedSessionsPerWeek:draft.expectedCoachedSessionsPerWeek,
    toolkitCounts:{coach:draft.toolkits.length,athlete:draft.toolkits.filter(t=>!t.coachOnly).length},
    weeks:draft.weeks.map(w=>({number:w.number,phase:w.phase,
      coached:w.days.filter(d=>d.kind==='coached').length,optional:w.days.filter(d=>d.kind==='optional').length,
      routines:w.days.filter(d=>d.kind==='routine').length,actualTrainingDays:w.days.filter(d=>d.kind!=='routine').length})),
    remainingChecks:['admin authorization','database reference ownership','published programme and edition validation','crest ownership and content validation','explicit activation']};
}
