'use strict';
(async()=>{
 const form=document.querySelector('#enquiry'),online=document.querySelector('#online-intake');if(!form||!online)return;
 const endpoint='https://hiktwkdfvlujszczthdu.supabase.co/functions/v1/website-enquiry',button=document.querySelector('#submit-enquiry'),emailButton=document.querySelector('#email-enquiry'),status=document.querySelector('#status'),preview=document.querySelector('#email-preview'),consent=document.querySelector('#enquiry-consent');
 let widget,challenge='',requestId=crypto.randomUUID(),busy=false;
 try{
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(5000)});if(!response.ok)return;
  const cfg=await response.json();if(typeof cfg.sitekey!=='string'||!cfg.sitekey)return;
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=resolve;script.onerror=reject;document.head.append(script)});
  widget=window.turnstile.render('#enquiry-verification',{sitekey:cfg.sitekey,action:'website_enquiry',callback:t=>{challenge=t},'expired-callback':()=>{challenge=''},'error-callback':()=>{challenge=''}});
  online.hidden=false;emailButton.textContent='Send by email instead';
 }catch{return}
 form.addEventListener('input',e=>{if(e.target!==consent&&!busy)requestId=crypto.randomUUID()});
 button.addEventListener('click',async()=>{
  if(busy||!form.reportValidity())return;
  if(!consent.checked){status.textContent='Please confirm consent before submitting.';return}
  if(!challenge){status.textContent='Please complete the verification first.';return}
  preview.hidden=true;form.requestSubmit(emailButton);if(preview.hidden)return;
  preview.hidden=true;
  const fields=new FormData(form),payload=Object.fromEntries(fields);payload.programme=fields.getAll('programme');payload.consent=true;payload.challenge=challenge;payload.requestId=requestId;
  const enabled=[...form.querySelectorAll('input,select,textarea,button')].filter(el=>!el.disabled);busy=true;enabled.forEach(el=>el.disabled=true);status.textContent='Recording your enquiry…';
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
   const data=await res.json();
   if(!res.ok||typeof data.receipt!=='string'||!/^DU-[a-f0-9]{32}$/.test(data.receipt))throw Error('Not confirmed');
   status.textContent='Enquiry received. Your reference is '+data.receipt+'. Coach Du will contact you using your preferred method to confirm scope and next steps. No payment has been taken.';
   online.hidden=true;emailButton.hidden=true;form.querySelectorAll('input, select, textarea, button').forEach(el=>el.disabled=true);
  }catch{
   status.textContent='We could not confirm your enquiry. Please retry using a fresh verification, or send the email instead. No payment has been taken.';
   enabled.forEach(el=>el.disabled=false);preview.hidden=false;challenge='';window.turnstile.reset(widget);
  }finally{busy=false}
 });
})();
