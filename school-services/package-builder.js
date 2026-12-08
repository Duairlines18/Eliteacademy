'use strict';
(()=>{
 const form=document.querySelector('#performance-builder');if(!form)return;
 const params=new URLSearchParams(location.search),role=params.get('role'),checks=[...form.querySelectorAll('[name=programme]')],coaches=form.elements.coaches,athletes=form.elements.athletes;
 const tiers=[{id:'school-a',name:'Coaching Toolkit Licence',price:100,kits:1,coaches:1,athletes:3},{id:'school-b',name:'Performance Licence',price:200,kits:2,coaches:2,athletes:6},{id:'school-c',name:'Department Performance Licence',price:400,kits:4,coaches:3,athletes:10}];
 const byId=id=>document.getElementById(id),selected=()=>checks.filter(c=>c.checked);
 const validInitial=params.getAll('programme').filter((v,i,a)=>a.indexOf(v)===i&&checks.some(c=>c.value===v)).slice(0,4);
 checks.forEach(c=>c.checked=validInitial.includes(c.value));
 if(['1','2','3'].includes(params.get('coaches')))coaches.value=params.get('coaches');
 if(['0','3','6','10'].includes(params.get('athletes')))athletes.value=params.get('athletes');
 function url(tier,areas,withAccess){const p=new URLSearchParams({plan:tier.id});areas.forEach(a=>p.append('programme',a));if(role)p.set('role',role);if(withAccess){p.set('coaches',coaches.value);p.set('athletes',athletes.value)}return '/school-services/request/?'+p.toString()}
 function refresh(){
  const list=selected(),n=list.length;checks.forEach(c=>c.disabled=n>=4&&!c.checked);byId('builder-count').textContent=n+' of 4 selected';
  byId('builder-result').hidden=!n;byId('builder-empty').hidden=!!n;
  if(!n)return;
  const t=tiers.find(t=>t.kits>=n&&t.coaches>=Number(coaches.value)&&t.athletes>=Number(athletes.value));if(!t)return;
  byId('builder-name').textContent=t.name;byId('builder-price').textContent='$'+t.price+' / 4 weeks';byId('builder-scope').textContent='Up to '+t.kits+' toolkit'+(t.kits===1?'':'s')+' · '+t.coaches+' named coach'+(t.coaches===1?'':'es')+' · '+t.athletes+' optional athlete accounts';
  byId('builder-areas').textContent=list.map(c=>c.closest('label').textContent.trim()).join(' · ');
  byId('builder-extra').textContent=t.kits>n?'You can include '+(t.kits-n)+' more development area'+(t.kits-n===1?'':'s')+' at this price.':'';
  byId('builder-request').href=url(t,list.map(c=>c.value),true);
 }
 form.addEventListener('change',refresh);form.addEventListener('submit',e=>e.preventDefault());
 document.querySelectorAll('a[href*="/request/?plan="]').forEach(a=>{const t=tiers.find(t=>t.id===new URL(a.href).searchParams.get('plan'));if(!t)return;const fits=validInitial.length<=t.kits;a.href=fits?url(t,validInitial,false):'#package-builder'});
 refresh();
})();