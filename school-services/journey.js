'use strict';
(()=>{
 const homeAnchors={'/school-services/headmasters/':'speaking-leadership','/school-services/directors/':'sports-directors','/school-services/coaches/':'school-club-coaches','/school-services/independent/':'school-club-coaches','/private-athlete-development/':'parents-athletes','/corporate-partners/':'rank-collaboration'};
 const home=location.pathname==='/'||location.pathname==='/index.html';
 const standalone=!home&&!location.pathname.startsWith('/school-services/')&&!['/private-athlete-development/','/corporate-partners/'].includes(location.pathname);
 const publicRoot=()=>home?document.getElementById('home-view'):document.querySelector('main')||document.body;
 const publicPath=u=>u.origin===location.origin&&(u.pathname==='/'||u.pathname==='/index.html'||/^\/(?:school-services|school-booking|enquire|private-athlete-development|corporate-partners|my-journey)\//.test(u.pathname))&&(!u.hash.startsWith('#/')||((u.pathname==='/'||u.pathname==='/index.html')&&u.hash==='#/'));
 const key='duPublicNavigationPendingV2',relative=u=>u.pathname+u.search+u.hash,documentKey=u=>u.pathname+u.search;
 const current=()=>new URL(location.href);
 const readState=()=>history.state&&typeof history.state==='object'?history.state:{};
 const writeState=part=>{try{history.replaceState({...readState(),...part},'');}catch{}};
 const navType=()=>performance.getEntriesByType('navigation')[0]?.type;
 let persisted=false;
 // Stable deep links for each toolkit; direct visits can return to the relevant product.
 document.querySelectorAll('main a.product-card[href*="/school-services/toolkits/"]').forEach(a=>{
   const slug=new URL(a.href).pathname.match(/^\/school-services\/toolkits\/([^/]+)\/$/)?.[1];
   if(slug&&!a.id&&!document.getElementById('toolkit-'+slug))a.id='toolkit-'+slug;
 });
 let pending;try{pending=JSON.parse(sessionStorage.getItem(key)||'null');sessionStorage.removeItem(key);}catch{}
 let referrer;try{referrer=new URL(document.referrer);}catch{}
 if(pending&&navType()==='navigate'&&pending.to===relative(current())&&referrer?.origin===location.origin&&pending.fromDocument===documentKey(referrer)&&Date.now()-pending.at<120000&&history.length>1){
   writeState({duPublicArrival:{from:pending.from,fromDocument:pending.fromDocument,fallback:pending.fallback,depth:0}});
 }
 // Track same-document fragment entries on browsers without the Navigation API (including Safari).
 let activeArrival=readState().duPublicArrival;
 if(!home&&activeArrival)window.addEventListener('hashchange',()=>{
   const entry=readState().duPublicArrival;
   if(entry&&entry.from===activeArrival.from){activeArrival=entry;return;}
   activeArrival={...activeArrival,depth:(activeArrival.depth||0)+1};
   writeState({duPublicArrival:activeArrival});
 });
 function bindBack(link,onlyMatchingDestination=false){
   if(!link)return;
   if(!home&&link.closest('.crumb')&&!link.classList.contains('catalogue-return')&&/^\/school-services\/toolkits\/[^/]+\/$/.test(location.pathname)&&new URL(link.href).pathname==='/school-services/toolkits/'){
     link.hash='toolkit-'+location.pathname.split('/').filter(Boolean).pop();
   }
   const arrival=readState().duPublicArrival;
   if(!arrival)return;
   let from;try{from=new URL(arrival.from,location.origin);}catch{return;}
   if(!publicPath(from)||onlyMatchingDestination&&from.pathname!==new URL(link.href).pathname)return;
   if(link.closest('.crumb')&&!onlyMatchingDestination){
     link.href=arrival.fallback||from.href;
     link.textContent='← Back';
   }
   link.addEventListener('click',event=>{
     if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
     const entries=window.navigation?.entries?.(),entry=window.navigation?.currentEntry;
     event.preventDefault();
     if(entries&&entry){
       const previous=entries.filter(e=>e.index<entry.index&&e.url&&relative(new URL(e.url))===arrival.from).pop();
       if(previous){history.go(previous.index-entry.index);return;}
       location.assign(arrival.fallback||from.href);return;
     }
     history.go(-1-(activeArrival?.depth||0));
   });
 }
 function save(link){
   const root=publicRoot();if(!root||root.hidden||!root.contains(link)&&!(link.closest('header')&&!home))return;
   const anchors=[...root.querySelectorAll('a[href]')],rect=link.getBoundingClientRect();
   writeState({duPublicView:{url:relative(current()),y:scrollY,expanded:[...root.querySelectorAll('details')].map(d=>d.open),hubRole:home?root.querySelector('[data-premium-role][aria-selected=true]')?.dataset.premiumRole:null,hubTile:home?[...root.querySelectorAll('.du-hub-preview-tile')].findIndex(t=>t.getAttribute('aria-pressed')==='true'):-1,anchor:{id:link.id||null,index:anchors.indexOf(link),href:link.getAttribute('href'),top:rect.top}}});
 }
 document.addEventListener('click',event=>{
   const link=event.target.closest?.('a[href]');
   if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.download||link.target&&link.target!=='_self')return;
   const to=new URL(link.href),from=current(),root=publicRoot();
   if(!publicPath(from)||!publicPath(to)||documentKey(to)===documentKey(from)||!root||root.hidden)return;
   save(link);
   const anchorId=link.id||link.closest('details[id]')?.id;
   const fallback=home&&link.closest('#premium-role-panel')?documentKey(from)+'#premium-role-panel':anchorId?documentKey(from)+'#'+encodeURIComponent(anchorId):relative(from);
   try{sessionStorage.setItem(key,JSON.stringify({from:relative(from),fromDocument:documentKey(from),fallback,to:relative(to),at:Date.now()}));}catch{}
 });
 function restore(){
   const saved=readState().duPublicView,root=publicRoot();
   if(!saved||saved.url!==relative(current())||!root||root.hidden||(!persisted&&navType()!=='back_forward')||!publicPath(current()))return false;
   [...root.querySelectorAll('details')].forEach((d,i)=>{if(i<saved.expanded.length)d.open=Boolean(saved.expanded[i]);});
   if(home&&saved.hubRole){
     const role=[...root.querySelectorAll('[data-premium-role]')].find(t=>t.dataset.premiumRole===saved.hubRole);
     if(role&&role.getAttribute('aria-selected')!=='true')role.click();
     const tile=root.querySelectorAll('.du-hub-preview-tile')[saved.hubTile];
     if(tile&&tile.getAttribute('aria-pressed')!=='true')tile.click();
   }
   const anchor=saved.anchor?.id?document.getElementById(saved.anchor.id):root.querySelectorAll('a[href]')[saved.anchor?.index];
   const target=anchor&&anchor.getAttribute('href')===saved.anchor.href&&anchor.getClientRects().length?scrollY+anchor.getBoundingClientRect().top-saved.anchor.top:saved.y;
   window.scrollTo({top:Math.max(0,target),behavior:'instant'});return true;
 }
 if(home)window.DuPublicNavigation={restoreHome:restore};
 window.addEventListener('pageshow',event=>{
   persisted=event.persisted;
   if(!persisted&&navType()!=='back_forward')return;
   let attempts=0;
   const afterLayout=()=>{if(home&&document.body.classList.contains('route-transitioning')&&attempts++<40){requestAnimationFrame(afterLayout);return;}restore();};
   requestAnimationFrame(()=>requestAnimationFrame(afterLayout));
 });
 // Prevent automatic focus/double-tap zoom on small screens without disabling pinch zoom.
 const style=document.createElement('style');style.id='du-public-touch-stability';
 const scope=home?'#home-view ':'';
 style.textContent='@media(max-width:767px){'+['input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden])','select','textarea'].map(x=>scope+x).join(',')+'{font-size:max(16px,1rem)}'+['a','button','summary'].map(x=>scope+x).join(',')+'{touch-action:manipulation}}';
 document.head.append(style);
 if(home||standalone){bindBack(document.getElementById('booking-back')||document.getElementById('catalogue-back'));return;}
 const path=location.pathname,params=new URLSearchParams(location.search),roles=['School leader','Sports director','School coach','Independent coach','Club coach','Club director','Parent or athlete','Corporate partner'],defaults={'/school-services/headmasters/':'School leader','/school-services/directors/':'Sports director','/school-services/independent/':'Independent coach','/private-athlete-development/':'Parent or athlete','/corporate-partners/':'Corporate partner'},role=roles.includes(params.get('role'))?params.get('role'):defaults[path];
 const isCatalogue=Boolean(defaults[path])||path==='/school-services/coaches/';
 // Shared public navigation handles history entry state, not authenticated Hub routing.
 const crumb = document.querySelector('main > nav.crumb');

 if (crumb) {
   const back = crumb.querySelector('a');
   if (!crumb.querySelector('a[href="/"]')) {
     const home = document.createElement('a');
     home.href = '/';
     home.textContent = 'Home';
     home.setAttribute('aria-label', 'Academy home');
     crumb.append(home);
   }
   if (back) {
     if (isCatalogue) {
       back.href = '/#'+(homeAnchors[path]||'audience-pathways');
       back.textContent = '← All customer categories';
     } else if (role && path.startsWith('/school-services/toolkits/')) {
       const destination = role === 'Sports director' ? '/school-services/directors/' : ['School coach','Independent coach','Club coach','Club director'].includes(role) ? '/school-services/coaches/' : '/school-services/toolkits/';
       const product=path.match(/^\/school-services\/toolkits\/([^/]+)\/$/)?.[1];
       if (destination === path) {
         back.href='/school-services/';
         back.textContent='← Schools & clubs';
       } else {
         const target=new URL(destination,location.origin);
         if(destination==='/school-services/coaches/')target.searchParams.set('role',role);
         target.hash=product?'toolkit-'+product:'digital-toolkits';
         back.href=target.pathname+target.search+target.hash;
         back.textContent='← Back to your catalogue';
       }
     }

   }
 }
 if(role&&role!=='Parent or athlete'&&role!=='Corporate partner')document.querySelectorAll('main a[href^="/school-services/"],main a[href^="'+location.origin+'/school-services/"]').forEach(a=>{if(a.closest('.crumb'))return;const u=new URL(a.href);if(!/^\/school-services\/(toolkits\/|licences\/|demo\/|guided\/|partnerships\/|request\/)/.test(u.pathname))return;u.searchParams.set('role',role);a.href=u.pathname+u.search+u.hash;});
 const routes={'School leader':'/school-services/headmasters/#customer-catalogue','Sports director':'/school-services/directors/#development-catalogue','School coach':'/school-services/coaches/#development-catalogue','Independent coach':'/school-services/coaches/#development-catalogue','Club coach':'/school-services/coaches/#development-catalogue','Club director':'/school-services/coaches/#development-catalogue','Parent or athlete':'/private-athlete-development/#customer-catalogue','Corporate partner':'/corporate-partners/#corporate-catalogue'};
 if(crumb&&!isCatalogue&&(routes[role]||path.startsWith('/school-services/'))){const link=document.createElement('a');link.className='catalogue-return';link.href=routes[role]||'/school-services/coaches/#development-catalogue';link.textContent='Your catalogue';crumb.insertBefore(link,crumb.lastElementChild);}
 document.querySelectorAll('.service-groups').forEach(group=>{const cards=[...group.querySelectorAll(':scope > details')];for(const item of cards)item.addEventListener('toggle',()=>{if(item.open)for(const other of cards)if(other!==item)other.open=false;});});
 const reveal=()=>{const target=document.getElementById(location.hash.slice(1));if(!target)return;const parents=[];for(let item=target.closest('details');item;item=item.parentElement?.closest('details'))parents.unshift(item);parents.forEach(item=>{item.open=true;});if(target.id.startsWith('toolkit-')&&!(navType()==='back_forward'&&readState().duPublicView?.url===relative(current())))requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));};reveal();window.addEventListener('hashchange',reveal);
 // Explicitly open the public catalogue on repeated or initial hero CTA activation.
 const catalogueEntry=document.querySelector('.catalogue-hero-actions a[href="#digital-toolkits"]');
 if(catalogueEntry)catalogueEntry.addEventListener('click',()=>{const target=document.getElementById('digital-toolkits');if(target instanceof HTMLDetailsElement)target.open=true;});
 if(/^\/school-services\/toolkits\/[^/]+\/$/.test(path)){const box=document.querySelector('#licence-options .actions'),hero=document.querySelector('.hero > div');if(box&&hero){const quick=document.createElement('div');quick.className='toolkit-quick-action';const primary=box.querySelector('a').cloneNode(true);primary.textContent='Request toolkit · $100';const more=document.createElement('a');more.className='button secondary';more.href='#licence-options';more.textContent='Compare access options';quick.append(primary,more);hero.append(quick);}}
 const form=document.querySelector('#enquiry'),summary=document.querySelector('#selected-package');if(form&&summary){const plan=form.querySelector('#plan');const refresh=()=>{summary.hidden=!plan.value;document.querySelector('#selected-package-name').textContent=plan.selectedOptions[0]?.textContent||'';document.querySelector('#selected-package-areas').textContent=[...form.querySelectorAll('[name=programme]:checked')].map(c=>c.closest('label').textContent.trim()).join(' · ')};form.addEventListener('change',refresh);refresh()}
 bindBack(crumb?.querySelector('a'));bindBack(crumb?.querySelector('.catalogue-return'),true);
})();

/* Cinematic public presentation only. No route, account or enquiry logic. */
(()=>{
 const home=location.pathname==='/'||location.pathname==='/index.html';
 const publicCatalogue=/^\/(?:school-services(?:\/|$)|private-athlete-development(?:\/|$)|corporate-partners(?:\/|$))/.test(location.pathname);
 const story=/^\/my-journey\/?$/.test(location.pathname);
 if(!home&&!publicCatalogue&&!story)return;
 if(publicCatalogue)document.body.classList.add('du-cinematic-public');
 if(story)document.body.classList.add('du-story-cinematic');
 const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/cinematic/dimension.css?v=2.8';document.head.append(css);
 if(story)return;
 const honours=document.createElement('script');honours.src='/assets/cinematic/honours.js?v=1.4';honours.defer=true;document.head.append(honours);
 if(!home)return;
 const script=document.createElement('script');script.src='/assets/cinematic/dimension.js?v=2.5';script.defer=true;document.head.append(script);
})();
