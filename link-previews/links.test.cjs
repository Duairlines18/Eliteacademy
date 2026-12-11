const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const paths={'soccer':'#/soccer','club-registration':'#/club-registration','track':'#/track','track/register':'#/track/register','track/evaluation':'#/track/evaluation','track/enquire':'#/track/enquire','hub':'#/hub/login','hub/login':'#/hub/login'};
for(const [path,route] of Object.entries(paths)) test(`${path} has independent crawler metadata and opens the exact route`,()=>{
 assert.ok(fs.existsSync(`${path}/index.html`),`Missing crawler-readable /${path}/`);
 const html=fs.readFileSync(`${path}/index.html`,'utf8');
 const canonical=`https://duairlineseliteacademy.com/${path}/`;
 assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
 assert.ok(html.includes(`<meta property="og:url" content="${canonical}">`));
 assert.match(html,/<meta property="og:title" content="[^"]+">/);
 assert.match(html,/<meta name="twitter:title" content="[^"]+">/);
 if(path!=='club-registration')assert.doesNotMatch(html,/Fever United/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 for(const search of ['', '?source=coach%20name&campaign=november']){
  let target;
  vm.runInNewContext(script,{location:{search,replace:value=>target=value},URLSearchParams});
  assert.equal(target,'/'+search+route);
 }
 assert.ok(html.includes(`href="/${route}"`),'manual fallback opens same route');
});
test('homepage cannot inherit club preview',()=>{
 const head=(fs.readFileSync('index.html','utf8').split('</head>')[0].match(/<(?:meta|link)\b[^>]*>/g)||[]).join('');
 assert.doesNotMatch(head,/Fever United|#\/club-registration/);
 assert.match(head,/property="og:title"/);
 assert.match(head,/Du Airlines Elite Academy/);
});

const shareImage="https://duairlineseliteacademy.com/assets/social/du-airlines-preview-v1.jpg";
const tagValues=(html,key)=>[...(html.split('</head>')[0].matchAll(/<meta\b[^>]*>/g))].map(([tag])=>Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]))).filter(a=>a.property===key||a.name===key).map(a=>a.content);
for(const p of ['index.html',...Object.keys(paths).map(p=>p+'/index.html')]) test(p+' has a single complete branded social image',()=>{
 const html=fs.readFileSync(p,'utf8');
 for(const [k,v] of Object.entries({'og:image':shareImage,'og:image:width':'1200','og:image:height':'630','og:image:type':'image/jpeg','og:image:alt':"Du Airlines Elite Academy championship celebration and elite athlete development credentials",'twitter:card':'summary_large_image','twitter:image':shareImage,'twitter:image:alt':"Du Airlines Elite Academy championship celebration and elite athlete development credentials"}))assert.deepEqual(tagValues(html,k),[v],p+' '+k);
 if(p==='index.html'){assert.deepEqual(tagValues(html,'og:title'),["Du Airlines Elite Academy | World-Class Experience. Elite Athlete Development."]);assert.deepEqual(tagValues(html,'twitter:title'),["Du Airlines Elite Academy | World-Class Experience. Elite Athlete Development."]);}
});
test('generated preview is a public nonempty JPEG',()=>{
 const file=fs.readFileSync('assets/social/du-airlines-preview-v1.jpg');
 assert.ok(file.length>1000&&file.length<500000);
 assert.equal(file.readUInt16BE(0),0xffd8);
});
