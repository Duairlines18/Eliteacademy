'use strict';
(()=>{
 const path=location.pathname,params=new URLSearchParams(location.search),roles=['School leader','Sports director','School coach','Independent coach','Club coach','Club director','Parent or athlete','Corporate partner'],defaults={'/school-services/headmasters/':'School leader','/school-services/directors/':'Sports director','/school-services/independent/':'Independent coach','/private-athlete-development/':'Parent or athlete','/corporate-partners/':'Corporate partner'},role=roles.includes(params.get('role'))?params.get('role'):defaults[path];
 const isCatalogue=Boolean(defaults[path])||path==='/school-services/coaches/';
 // Back follows the visitor's route. Home and catalogue links have fixed destinations.
 const crumb = document.querySelector('main > nav.crumb');
 const pageDetails = [...document.querySelectorAll('main details')];
 document.addEventListener('click', event => {
   const link = event.target.closest?.('a[href]');
   if (!link || link.origin !== location.origin || link.pathname === path && link.search === location.search) return;
   if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || link.target === '_blank') return;
   history.replaceState({...history.state, academyView: {
     y: window.scrollY,
     expanded: pageDetails.map(item => item.open)
   }}, '');
 }, true);
 window.addEventListener('pageshow', event => {
   const saved = history.state?.academyView;
   if (event.persisted || !saved || performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
   pageDetails.forEach((item, index) => { item.open = Boolean(saved.expanded[index]); });
   requestAnimationFrame(() => window.scrollTo({top: saved.y, behavior: 'instant'}));
 });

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
       back.href = '/#audience-pathways';
       back.textContent = '← All customer categories';
     } else if (role && path.startsWith('/school-services/toolkits/')) {
       const destination = Object.keys(defaults).find(key => defaults[key] === role);
       if (destination) {
         back.href = destination;
         back.textContent = '← Back to your catalogue';
       }
     }
     const referrer = document.referrer && new URL(document.referrer);
     if (referrer && referrer.origin === location.origin && history.length > 1) {
       const entries = window.navigation?.entries();
       const current = window.navigation?.currentEntry;
       const previous = entries?.filter(entry => entry.index < current.index && entry.url &&
         new URL(entry.url).pathname === referrer.pathname && new URL(entry.url).search === referrer.search).pop();
       if (previous || !entries) {
         back.href = previous?.url || referrer.href;
         back.textContent = '← Back';
         back.addEventListener('click', event => {
           if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
           event.preventDefault();
           if (previous) window.navigation.traverseTo(previous.key);
           else history.back();
         });
       }
     }
   }
 }
 if(role&&path.startsWith('/school-services/toolkits/')&&path!=='/school-services/toolkits/'){const dest=Object.keys(defaults).find(k=>defaults[k]===role);if(dest){back.href=dest;back.textContent='← Back to your catalogue'}}}}
 if(role&&role!=='Parent or athlete'&&role!=='Corporate partner')document.querySelectorAll('main a[href^="/school-services/"],main a[href^="'+location.origin+'/school-services/"]').forEach(a=>{if(a.closest('.crumb'))return;const u=new URL(a.href);if(!/^\/school-services\/(toolkits\/|licences\/|demo\/|guided\/|partnerships\/|request\/)/.test(u.pathname))return;u.searchParams.set('role',role);a.href=u.pathname+u.search+u.hash;});
 const routes={'School leader':'/school-services/headmasters/#customer-catalogue','Sports director':'/school-services/directors/#development-catalogue','School coach':'/school-services/coaches/#development-catalogue','Independent coach':'/school-services/coaches/#development-catalogue','Club coach':'/school-services/coaches/#development-catalogue','Club director':'/school-services/coaches/#development-catalogue','Parent or athlete':'/private-athlete-development/#customer-catalogue','Corporate partner':'/corporate-partners/#corporate-catalogue'};
 if(crumb&&!isCatalogue&&(routes[role]||path.startsWith('/school-services/'))){const link=document.createElement('a');link.className='catalogue-return';link.href=routes[role]||'/school-services/coaches/#development-catalogue';link.textContent='Your catalogue';crumb.insertBefore(link,crumb.lastElementChild);}
 document.querySelectorAll('.service-groups').forEach(group=>{const cards=[...group.querySelectorAll(':scope > details')];for(const item of cards)item.addEventListener('toggle',()=>{if(item.open)for(const other of cards)if(other!==item)other.open=false;});});
 const reveal=()=>{const target=document.getElementById(location.hash.slice(1));if(target&&target.matches('.catalogue-group,.corporate-offer'))target.open=true;};reveal();window.addEventListener('hashchange',reveal);
 if(/^\/school-services\/toolkits\/[^/]+\/$/.test(path)){const box=document.querySelector('#licence-options .actions'),hero=document.querySelector('.hero > div');if(box&&hero){const quick=document.createElement('div');quick.className='toolkit-quick-action';const primary=box.querySelector('a').cloneNode(true);primary.textContent='Request toolkit · $100';const more=document.createElement('a');more.className='button secondary';more.href='#licence-options';more.textContent='Compare access options';quick.append(primary,more);hero.append(quick);}}
 const form=document.querySelector('#enquiry'),summary=document.querySelector('#selected-package');if(form&&summary){const plan=form.querySelector('#plan');const refresh=()=>{summary.hidden=!plan.value;document.querySelector('#selected-package-name').textContent=plan.selectedOptions[0]?.textContent||'';document.querySelector('#selected-package-areas').textContent=[...form.querySelectorAll('[name=programme]:checked')].map(c=>c.closest('label').textContent.trim()).join(' · ')};form.addEventListener('change',refresh);refresh()}
})();
