'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve('hub/specialist-toolkits');
const types={'.html':'text/html; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const relative=pathname.replace(/^\/hub\/specialist-toolkits\//,'');
 const filename=path.resolve(root,relative.endsWith('/')?relative+'index.html':relative);
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream'});fs.createReadStream(filename).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/hub/specialist-toolkits/editor/';
 try{
  for(const engine of [chromium,webkit]){
   const browser=await engine.launch();
   try{
    for(const width of [390,1440]){
     const page=await browser.newPage({viewport:{width,height:900}});
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     await page.route('https://**/*',route=>route.fulfill({status:200,contentType:'application/javascript',body:''}));
     await page.addInitScript(({denied})=>{
      const id='00000000-0000-4000-8000-000000000001',nextId='00000000-0000-4000-8000-000000000002';
      let session={user:{id:denied?'ordinary':'founder'},access_token:denied?'ordinary':'founder',expires_at:Math.floor(Date.now()/1000)+3600},callback;
      const meta={id,event:'100',version:'2.1.0',publishedAt:'2026-01-01T00:00:00Z',assignments:2,draftRevision:false};
      const event=role=>({id:'100',role,title:'Fixture sprint toolkit',cue:role==='athlete'?'Original athlete cue':'Original coach cue',navigation:[['understand'],['visualise'],['apply'],['competition'],['plan'],['reflect']],weeks:[{title:'Week 1',resources:[]}],lesson:{cue:'Fixture lesson',intro:'Intro',parts:[],remember:'Remember',quiz:['Question','Answer']},paths:[],modules:[],flights:[],race:[],competition:[],benchmarks:[]});
      const base={athlete:event('athlete'),coach:event('coach')};
      let draft=null,draftContent=null;
      window.__studioCalls=[];window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session}}),onAuthStateChange:cb=>{callback=cb;return {data:{subscription:{unsubscribe(){}}}}},signOut:async()=>{session=null;callback?.('SIGNED_OUT',null)},signInWithPassword:async()=>({error:null})}})};
      window.fetch=async (target,options)=>{
       if(!String(target).endsWith('/functions/v1/specialist-toolkit-qa?studio=1'))throw Error('Unexpected external request');
       const body=JSON.parse(options.body);window.__studioCalls.push(body);
       const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
       if(denied)return reply({error:'Forbidden'},403);
       if(body.action==='editor_catalogue')return reply({draftOnly:true,editions:draft?[meta,draft]:[meta]});
       if(body.action==='editor_read'){
        const edition=body.id===id?meta:draft;
        const content=body.id===id?base:draftContent;
        if(!edition||!content)return reply({},404);
        return reply({draftOnly:true,edition,fingerprint:'a'.repeat(64),content,fields:['athlete','coach'].map(role=>({role,path:['cue'],label:'cue',value:content[role].cue}))});
       }
       if(body.action==='editor_save'){
        if(body.id!==id||body.fingerprint!=='a'.repeat(64)||body.edits.length!==2)return reply({},409);
        draft={...meta,id:nextId,version:'founder-draft-v1-20261229000000000-'+id+'-'+nextId,publishedAt:null,assignments:0,draftRevision:true};
        draftContent=structuredClone(base);for(const edit of body.edits)draftContent[edit.role].cue=edit.value;
        return reply({draftOnly:true,edition:draft},201);
       }
       throw Error('Unexpected operation');
      };
     },{denied:false});
     await page.goto(url);
     await page.getByText('Select a stored toolkit edition. Published content remains unchanged.').waitFor();
     await page.locator('#editor-edition').selectOption({index:1});
     await page.getByRole('button',{name:'Load exact edition'}).click();
     await page.getByLabel('cue',{exact:true}).fill('Updated athlete cue');
     await page.getByRole('button',{name:'Coach edition',exact:true}).click();
     await page.getByLabel('cue',{exact:true}).fill('Updated coach cue');
     await page.getByText('2 unsaved text changes',{exact:false}).waitFor();
     await page.getByText('Review exact changes before saving',{exact:true}).click();
     await page.getByText('After: Updated athlete cue',{exact:true}).waitFor();
     await page.getByRole('button',{name:'Preview current edits'}).click();
     await page.locator('#specialist-app .event-cue').filter({hasText:'Updated coach cue'}).waitFor();
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     await page.getByRole('button',{name:'Save new draft version'}).click();
     await page.getByText('Draft saved as a separate version. Published editions and assignments are unchanged.').waitFor();
     assert.equal(await page.getByLabel('cue',{exact:true}).inputValue(),'Updated athlete cue');
     const saved=await page.evaluate(()=>window.__studioCalls.filter(c=>c.action==='editor_save'));
     assert.equal(saved.length,1);assert.deepEqual(Object.keys(saved[0]).sort(),['action','edits','fingerprint','id']);
     await page.getByRole('button',{name:'Sign out',exact:true}).click();
     await page.locator('#editor-login').waitFor();assert.equal(await page.locator('#editor-workspace').isVisible(),false);
     assert.equal(await page.locator('#editor-fields textarea').count(),0);
     assert.deepEqual(errors,[]);
     await page.close();
    }
    const denied=await browser.newPage();
    await denied.route('https://**/*',route=>route.fulfill({status:200,contentType:'application/javascript',body:''}));
    await denied.addInitScript(()=>{
     window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'ordinary'},access_token:'ordinary',expires_at:Math.floor(Date.now()/1000)+600}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};
     window.fetch=async()=>new Response('{}',{status:403});
    });
    await denied.goto(url);
    await denied.getByText('Founder editor unavailable. Sign in with the authorized QA Preview account.').waitFor();
    assert.equal(await denied.locator('#editor-workspace').isVisible(),false);assert.equal(await denied.locator('#editor-fields textarea').count(),0);
    await denied.close();
    console.log(engine.name()+': role edits, exact change review, shared lesson preview, immutable draft save, sign-out and ordinary-user denial passed');
   }finally{await browser.close()}
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
