(function(root){
  'use strict';
  const clean=value=>typeof value==='string'?value.trim():'';
  const first=value=>clean(value).split(/\s+/)[0]||'';
  function identity(state={}){
    const athlete=state.athlete||{},viewer=state.viewer||{};
    const athleteName=state.accessMode==='identified-school'?clean(athlete.displayName)||clean(athlete.fullName):first(athlete.displayName)||first(athlete.fullName);
    const parentName=first(viewer.firstName);
    const audience=clean(state.audience);
    return Object.freeze({
      headline:athleteName?'Hi, '+athleteName:'Your Performance Hub',
      athleteName:athleteName||'',
      parentLabel:audience==='parent'&&parentName?'Parent access: '+parentName:'',
      schoolLabel:clean(state.cohort?.name)||clean(state.programme?.school)||'',
    });
  }

  // Presentation only. The caller supplies an already-authorized cohort.
  const saintsBrand=Object.freeze({name:"St George’s College",motto:"AMDG",crest:"data:image/webp;base64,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"});
  const configuredBrands = new WeakSet();
  const escape = value => String(value || '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function schoolBrand(cohort, config){
    if (cohort && config) {
      if (config.version !== 1 || !config.name || !/^[a-z0-9_-]+\/[a-z0-9_-]+\.(?:webp|png|jpeg|jpg)$/i.test(config.crestKey)) return null;
      const tokens = {accent:'accent',deep:'deep',soft:'soft',line:'line',paper:'paper',ink:'ink',
        'on-accent':'onAccent','on-deep':'onDeep',hero:'deep'};
      if (Object.values(tokens).some(key => !/^#[0-9a-f]{6}$/i.test(config.palette?.[key]))) return null;
      const style = Object.entries(tokens).map(([name,key]) => '--school-'+name+':'+config.palette[key]).join(';');
      const brand = Object.freeze({name:config.name,motto:config.motto,secondaryMotto:config.secondaryMotto,style,
        crest:'https://hiktwkdfvlujszczthdu.supabase.co/storage/v1/object/public/institutional-crests/'+config.crestKey});
      configuredBrands.add(brand);
      return brand;
    }
    return cohort&&(cohort.id==='3e456205-257e-4954-a5cd-1eb163599bb3'||cohort.organizationId==='a827b9b0-bb2b-4429-abaa-98aa32b90e11'||cohort.organization_id==='a827b9b0-bb2b-4429-abaa-98aa32b90e11')?saintsBrand:null;
  }
  function schoolBanner(brand){
    if (configuredBrands.has(brand)) {
      const name = escape(brand.name);
      return '<section class="du-school-identity" aria-label="'+name+'"><img src="'+brand.crest+'" width="120" height="204" alt="'+name+' crest"><div><span>'+escape(brand.motto)+'</span><strong>'+name+'</strong><small>'+escape(brand.secondaryMotto)+'</small></div></section>';
    }
    if(brand!==saintsBrand)return "";
    return '<section class="du-school-identity" aria-label="St George’s College"><img src="'+brand.crest+'" width="120" height="204" alt="St George’s College crest"><div><span>AMDG</span><strong>St George’s College</strong><small>Ex Fide Fiducia</small></div></section>';
  }
  function schoolWorkoutText(brand,lines,sessionId){
    if(brand!==saintsBrand && !configuredBrands.has(brand))return lines.join("\n");
    const link=typeof sessionId==="string"&&sessionId.trim()? "https://duairlineseliteacademy.com/#/hub/session/"+encodeURIComponent(sessionId):"https://duairlineseliteacademy.com/#/hub";
    return [...(brand.motto?["*"+brand.motto+"*"]:[]),"*"+brand.name.toUpperCase()+"*","DU AIRLINES ELITE ACADEMY","",...lines,"","*Exercise demonstrations*","Open the workout in your Performance Hub. If asked to sign in, select the session above:",link].join("\n").trimEnd();
  }
  const api=Object.freeze({identity,schoolBrand,schoolBanner,schoolWorkoutText});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DuPremiumV2=api;
})(typeof globalThis==='object'?globalThis:this);
