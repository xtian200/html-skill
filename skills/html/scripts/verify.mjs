import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const [dir,entry,dest,suitePath]=process.argv.slice(2);
if(!dest||!entry||!dir)throw Error('node verify.mjs ROOT ENTRY NEW_REPORT_DIR [TRUSTED_SUITE.mjs]');
const root=fs.realpathSync(dir);
function inside(full){
 const rel=path.relative(root,full);
 return rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);
}
const out=path.join(fs.realpathSync(path.dirname(path.resolve(dest))),path.basename(path.resolve(dest)));
const start=fs.realpathSync(path.resolve(root,entry));
if(!inside(start)||inside(out)||!fs.statSync(start).isFile())throw Error('Entry must be inside ROOT. Report must be outside.');
if(suitePath&&inside(fs.realpathSync(suitePath)))throw Error('Place trusted test suite outside the audited root');
fs.mkdirSync(out);
const report={root,entry,started:new Date().toISOString(),checks:[],gates:{},manual:[]};
function record(group,title,status,detail){
 report.checks.push({group,title,status,detail});
}
const sha=b=>createHash('sha256').update(b).digest('hex');
function snapshot(){
 const data=new Map();
 function walk(dir){
  for(const name of fs.readdirSync(dir).sort()){
   const f=path.join(dir,name),s=fs.lstatSync(f),rel=path.relative(root,f);
   if(s.isSymbolicLink())throw Error('Linked path requires separate review: '+rel);
   if(s.isDirectory()){data.set(rel,'dir');walk(f)}
   else if(s.isFile())data.set(rel,sha(fs.readFileSync(f)));
   else throw Error('Unsupported entry '+rel);
  }
 }
 walk(root);return data;
}
const types={'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.ico':'image/x-icon','.webm':'video/webm','.mp4':'video/mp4','.avif':'image/avif'};
const urlBase='http://127.0.0.1:38541',url=urlBase+'/'+path.relative(root,start).split(path.sep).map(encodeURIComponent).join('/');
const expected=['names','recovery','storage','keyboard','layout','readonly','business','adjustments','runtime'];
const gates=['keyboard','recovery','storage','business','adjustments'];
let before,browser,shot=0;
try{
 before=snapshot();
 const req=createRequire(path.resolve(process.env.HTML_VERIFY_TOOLS||process.cwd(),'package.json'));
 const {chromium}=req('playwright'),Axe=req('@axe-core/playwright').default||req('@axe-core/playwright');
 const suite=suitePath?(await import(pathToFileURL(path.resolve(suitePath)).href)).default:{};
 for(const channel of process.env.HTML_CHANNEL?[process.env.HTML_CHANNEL]:[undefined,'chrome','msedge']){
  try{browser=await chromium.launch({headless:true,channel});report.channel=channel||'chromium';break}catch{}
 }
 if(!browser)throw Error('No Chromium browser available');
 report.browser=browser.version();
 for(const group of gates){
  const def=suite[group];
  if(typeof def==='string'&&def.trim())record(group,'scope','not applicable',def);
  else if(!Array.isArray(def)||!def.length)record(group,'scope','unverified','Missing tests or applicability reason');
 }
 const tests=[['initial',{name:'initial'}],...gates.flatMap(g=>Array.isArray(suite[g])?suite[g].map(s=>[g,s]):[])];
 for(const [width,height] of [[1440,900],[375,812],[320,640]]){
  for(const [group,task] of tests){
   const title=width+' / '+(task.name||group),diag=[],observed=[];
   let ctx,p;
   try{
    ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<500,serviceWorkers:'block'});
    await ctx.route('**/*',async route=>{
     const u=new URL(route.request().url());
     try{
      if(u.origin===urlBase&&route.request().method()==='GET'){
       const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
       if(inside(file)&&before.has(path.relative(root,file))&&inside(fs.realpathSync(file))&&fs.statSync(file).isFile())
        return await route.fulfill({path:file,contentType:types[path.extname(file).toLowerCase()]||'application/octet-stream'});
       if(u.pathname==='/favicon.ico')return await route.fulfill({status:204});
      }
     }catch{}
     diag.push('unavailable '+u.origin+u.pathname);await route.abort();
    });
    if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',ws=>ws.close());
    p=await ctx.newPage();p.setDefaultTimeout(5500);
    p.on('console',m=>{if(m.type()==='error')diag.push(m.text().slice(0,300))});
    p.on('pageerror',e=>diag.push(e.message.slice(0,300)));
    p.on('requestfailed',r=>diag.push(r.failure()?.errorText||'request failed'));
    const check=(ok,name,value)=>{
     observed.push({name,ok:ok===true,value});
     if(ok!==true)throw Error('Failed assertion '+name);
    };
    const focus=async selector=>{
     const info=await p.locator(selector).evaluate(e=>{
      const s=getComputedStyle(e),r=e.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {active:document.activeElement===e,visible:e===top||e.contains(top)||!!e.labels?.[0]?.contains(top),ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0||s.boxShadow!=='none'};
     });
     check(info.active&&info.visible&&info.ring,'focused '+selector,info);
    };
    const inspect=async(label='state',scan=true)=>{
     await p.evaluate(()=>document.fonts.ready);
     const state=title+' / '+label;
     const layout=await p.evaluate(()=>{
      const doc=document.documentElement,w=doc.clientWidth,sw=Math.max(doc.scrollWidth,document.body.scrollWidth);
      const outside=[...document.querySelectorAll('button,input:not([type=hidden]),select,textarea,[role=button]')].filter(e=>{
       const r=e.getBoundingClientRect(),s=getComputedStyle(e);
       return r.width>1&&r.height>1&&s.visibility==='visible'&&(r.left< -1||r.right>w+1)&&!e.closest('[data-scroll-region]');
      }).map(e=>e.id||e.localName);
      const shownHidden=[...document.querySelectorAll('[hidden]:not([hidden="until-found" i])')].filter(e=>{
       const r=e.getBoundingClientRect();
       return r.width>0&&r.height>0&&e.checkVisibility({visibilityProperty:true,opacityProperty:true,contentVisibilityAuto:true});
      }).map(e=>e.id||e.localName);
      return {inner:innerWidth,height:innerHeight,dpr:devicePixelRatio,client:w,scroll:sw,overflow:sw-w,outside,shownHidden};
     });
     const file='state-'+String(++shot).padStart(3,'0')+'.png';
     await p.screenshot({path:path.join(out,file),fullPage:true,animations:'disabled'});
     record('layout',state,layout.inner===width&&layout.overflow<=0&&!layout.outside.length&&!layout.shownHidden.length?'pass':'fail',{...layout,file});
     if(!scan)return;
     const result=await new Axe({page:p}).analyze();
     const serious=result.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));
     const selector='button,a[href],[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=slider],input:not([type=hidden]),select,textarea,summary';
     const cdp=await p.context().newCDPSession(p);
     const names=[];
     try{
      const {root:doc}=await cdp.send('DOM.getDocument');
      const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:doc.nodeId,selector});
      const tree=await cdp.send('Accessibility.getFullAXTree');
      const accessible=new Map(tree.nodes.filter(n=>!n.ignored&&n.backendDOMNodeId).map(n=>[n.backendDOMNodeId,n]));
      const data=await p.locator('html').evaluate((_,selector)=>[...document.querySelectorAll(selector)].map(e=>{
       if(e.closest('[inert]')||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible'||e.checkVisibility?.({contentVisibilityAuto:true})===false)return null;
       for(let a=e.parentElement;a;a=a.parentElement){
        if(a.matches('details:not([open])')&&!a.querySelector(':scope > summary')?.contains(e))return null;
       }
       function visible(el){
        if(!el.getClientRects().length||getComputedStyle(el).visibility!=='visible')return '';
        const clone=el.cloneNode(true);
        const orig=el.querySelectorAll('*');
        clone.querySelectorAll('*').forEach((x,j)=>{
         const n=orig[j],s=getComputedStyle(n);
         if(n.matches('svg,.sr-only,.visually-hidden,input,textarea,select,script,style')||s.display==='none'||s.visibility==='hidden')x.remove();
        });
        return clone.textContent;
       }
       const label=e.matches('input,select,textarea')?(['submit','button','reset'].includes(e.type)?e.value:[...(e.labels||[])].map(visible).join(' ')):visible(e);
       return {tag:e.localName,visible:(label||'').replace(/\s+/g,' ').trim(),id:e.id};
      }),selector);
      if(nodeIds.length!==data.length)throw Error('DOM changed during accessible name check');
      for(const [i,item] of data.entries()){
       if(!item)continue;
       const {node}=await cdp.send('DOM.describeNode',{nodeId:nodeIds[i]});
       const ax=accessible.get(node.backendNodeId);
       const computed=ax?.name?.value||'';
       names.push({...item,role:ax?.role?.value,computed,match:!!computed.trim()&&computed.replace(/\s+/g,' ').includes(item.visible)});
      }
     }finally{await cdp.detach()}
     record('names',state,!serious.length&&names.every(x=>x.match)?'pass':'fail',{serious,names,manual:result.incomplete.map(v=>v.id),other:result.violations.filter(v=>!['critical','serious'].includes(v.impact)).map(v=>v.id)});
    };
    const api={p,check,width,focus,inspect,url};
    if(task.before)await task.before(api);
    await p.goto(url+(task.query||''),{waitUntil:'load'});
    if(suite.ready)await suite.ready(api);
    if(group==='initial')await inspect('initial');
    else{
     await task.run(api);
     if(!observed.length)throw Error('No assertions in test');
     await inspect('finished',task.scan!==false);
     record(group,title,'pass',observed);
    }
   }catch(e){
    let file;
    if(p){file='failed-'+(++shot)+'.png';await p.screenshot({path:path.join(out,file),timeout:2500}).catch(()=>{file=null})}
    record(group==='initial'?'runtime':group,title,'fail',{message:e.message.slice(0,700),observed,file});
   }finally{
    await ctx?.close().catch(e=>diag.push(e.message));
    record('runtime',title,diag.length?'fail':'pass',diag);
   }
  }
 }
}catch(e){record('runtime','setup','unverified',e.message)}
finally{
 try{await browser?.close()}catch(e){record('runtime','close','fail',e.message)}
 if(before)try{
  const after=snapshot(),diff=[...new Set([...before.keys(),...after.keys()])].filter(k=>before.get(k)!==after.get(k));
  record('readonly','snapshot',diff.length?'fail':'pass',{entries:before.size,changed:diff,before:sha(JSON.stringify([...before])),after:sha(JSON.stringify([...after]))});
 }catch(e){record('readonly','snapshot','fail',e.message)}
 for(const g of expected){
  const states=report.checks.filter(c=>c.group===g).map(x=>x.status);
  report.gates[g]=['fail','unverified','pass','not applicable'].find(s=>states.includes(s))||'unverified';
 }
 report.ok=!Object.values(report.gates).some(s=>['fail','unverified'].includes(s));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report.gates));if(!report.ok)process.exitCode=1;
}
