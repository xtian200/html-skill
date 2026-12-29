import fs from 'node:fs';
import assert from 'node:assert/strict';
const [mode,input,settings,output]=process.argv.slice(2);
assert(['preview','personal'].includes(mode)&&output,'node tune.mjs preview|personal input.html control.json new.html');
const source=fs.readFileSync(input,'utf8'), config=JSON.parse(fs.readFileSync(settings,'utf8'));
const marker='<div id="display-tools"></div>';
assert(source.split(marker).length===2&&/<\/head\s*>/i.test(source),'Need one empty display-tools div and a head');
const clean=source.replace(marker,'');
assert(!config.key||/^[a-z0-9][\w.-]{0,90}$/i.test(config.key),'Invalid preference key');
assert(Array.isArray(config.controls)&&config.controls.length);
const used=new Set(),identifier=/^[A-Za-z][A-Za-z0-9_-]*$/;
const label=s=>typeof s==='string'&&s.trim().length>0;
for(const c of config.controls){
 assert(label(c.label)&&identifier.test(c.target)&&typeof c.target==='string'&&(!c.requires||identifier.test(c.requires)));
 assert(['select','range'].includes(c.kind)&&Array.isArray(c.choices)&&c.choices.length>=2&&Number.isInteger(c.default)&&c.choices[c.default]);
 const vars=Object.keys(c.choices[0].vars).sort();
 assert(vars.length&&new Set(c.choices.map(v=>v.label)).size===c.choices.length);
 for(const name of vars){
  const key=c.target+':'+name;
  assert(/^--[a-zA-Z][\w-]*$/.test(name)&&!used.has(key));used.add(key);
  assert(source.includes('var('+name+')')||source.includes('var('+name+','),'Missing CSS variable in template '+name);
 }
 const unique=new Set();
 for(const v of c.choices){
  assert(label(v.label));assert.deepEqual(Object.keys(v.vars).sort(),vars);
  for(const val of Object.values(v.vars))assert(typeof val==='string'&&/^[\w ,.()%#/-]+$/.test(val)&&!/(url|expression|image-set)\s*\(/i.test(val));
  unique.add(JSON.stringify(vars.map(k=>v.vars[k])));
 }
 assert(unique.size===c.choices.length,'Identical choices');
}
function mount({mode,config,original}){
 const host=document.getElementById('display-tools'),controls=config.controls;
 const el=(name,text)=>{const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node};
 const tools=el('details'),summary=el('summary',mode==='preview'?'比较设计':'显示设置');
 const style=el('style'),notice=el('div');
 notice.setAttribute('role','status');
 const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=action;return b};
 const key=mode==='personal'&&config.key?'html-display:'+config.key:null;
 const initial=controls.map(c=>c.default);
 let state=[...initial];
 const valid=xs=>Array.isArray(xs)&&xs.length===controls.length&&xs.every((x,i)=>Number.isInteger(x)&&x>=0&&x<controls[i].choices.length);
 if(key)try{
  const raw=localStorage.getItem(key);
  if(raw!==null){
   const v=JSON.parse(raw);
   if(!v||v.v!==1||!valid(v.values))throw Error();
   state=v.values;
  }
 }catch{notice.textContent='偏好不可读取，已恢复默认显示。'}
 function css(){
  return controls.map((c,i)=>'#'+c.target+'{'+Object.entries(c.choices[state[i]].vars).map(([k,v])=>k+':'+v+';').join('')+'}').join('\n');
 }
 const rules=el('style');document.head.append(rules);
 style.textContent=`
 #display-tools{font:normal 1rem/1.5 system-ui,sans-serif;color:#203c34;max-width:100%;overflow-wrap:anywhere}
 #display-tools[hidden],#display-tools [hidden]{display:none!important}
 #display-tools *{box-sizing:border-box}
 #display-tools details{background:#f6f7f2;color:#203c34;padding:.25rem .8rem;border:1px solid #7b897d;border-radius:.5rem;margin-block:.6rem}
 #display-tools .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.35rem 1.6rem;align-items:end}
 #display-tools .fields select{width:100%}
 #display-tools .legend{display:flex;align-items:baseline;justify-content:space-between;gap:.3rem;flex-wrap:wrap;margin-bottom:.25rem}
 #display-tools .legend span{font-size:.9rem;color:#285348}
 #display-tools .buttons button:last-child:not(:first-child){background:#164334;color:#fff;border-color:#164334}
 #display-tools summary{cursor:pointer;font-weight:650;padding:.5rem 0}
 #display-tools label{font:inherit;color:inherit;display:block}
 #display-tools button,#display-tools select{font:inherit;color:#164334;background:#fff;border:1px solid #587164;border-radius:.35rem;min-height:44px;min-width:44px;max-width:100%;padding:.35rem .5rem;cursor:pointer;white-space:normal}
 #display-tools .row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:.45rem;align-items:center}
 #display-tools .choices{margin-block:.6rem}
 #display-tools .buttons{display:flex;flex-wrap:wrap;gap:.5rem;margin:.5rem 0}
 #display-tools input[type=range]{min-width:0;width:100%;margin:0;accent-color:#165340;padding:0;height:44px}
 #display-tools :focus-visible{outline:3px solid #005abc;outline-offset:2px}
 @media print{#display-tools{display:none!important}}`;
 tools.append(summary);host.append(style,tools);
 const fields=el('div');fields.className='fields';tools.append(fields);
 const field=controls.map((c,i)=>{
  const box=el('div'),title=el('label',c.label),range=c.kind==='range',input=el(range?'input':'select');
  box.className='choices';input.id='html-display-input-'+i;title.htmlFor=input.id;
  const current=el('span');
  const legend=el('div');legend.className='legend';legend.append(title);box.append(legend);
  function change(value){
   if(!Number.isInteger(value)||value<0||value>=c.choices.length)return;
   state[i]=value;paint(true);
  }
  if(range){
   input.type='range';input.min='0';input.max=String(c.choices.length-1);input.step='1';
   const row=el('div');row.className='row';
   const minus=button('−',()=>change(state[i]-1)),plus=button('＋',()=>change(state[i]+1));
   minus.setAttribute('aria-label','− 减小'+c.label);plus.setAttribute('aria-label','＋ 增大'+c.label);
   row.append(minus,input,plus);legend.append(current);box.append(row);
  }else{
   c.choices.forEach((item,j)=>{const opt=el('option',item.label);opt.value=j;input.add(opt)});
   box.append(input);
  }
  input.addEventListener('input',()=>change(Number(input.value)));
  input.addEventListener('change',()=>{if(+input.value!==state[i])change(+input.value)});
  fields.append(box);
  return {box,input,current};
 });
 function paint(save){
  rules.textContent=css();
  field.forEach(({input,current},i)=>{
   input.value=String(state[i]);const label=controls[i].choices[state[i]].label;
   if(controls[i].kind==='range'){input.setAttribute('aria-valuetext',label);current.textContent=label}
  });
  if(save){
   notice.textContent='';
   if(key)try{
    if(initial.every((x,i)=>x===state[i]))localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify({v:1,values:state}));
   }catch{notice.textContent='本次设置已应用，浏览器未能保存。'}
  }
 }
 const actions=el('div');actions.className='buttons';
 actions.append(button('恢复默认',()=>{state=[...initial];paint(true)}));
 if(mode==='preview')actions.append(button('下载定稿',()=>{
  const final=original.replace(/<\/head\s*>/i,()=>'<style>'+css()+'</style></head>');
  const url=URL.createObjectURL(new Blob([final],{type:'text/html;charset=utf-8'}));
  const link=el('a');link.href=url;link.download='final.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  notice.textContent='已请求下载定稿。';
 }));
 tools.append(actions,notice);
 tools.addEventListener('keydown',e=>{if(e.key==='Escape'){tools.open=false;summary.focus()}});
 function refresh(){
  field.forEach(({box},i)=>{
   const c=controls[i],target=document.getElementById(c.target);
   const present=e=>e&&!e.closest('[hidden]')&&e.checkVisibility({visibilityProperty:true});
   const absent=!present(target)||!!(c.requires&&![...target.getElementsByClassName(c.requires)].some(present));
   if(absent&&box.contains(document.activeElement))return;
   box.hidden=absent;
  });
  host.hidden=field.every(f=>f.box.hidden)&&!host.contains(document.activeElement);
 }
 host.addEventListener('focusout',()=>queueMicrotask(refresh));
 new MutationObserver(ms=>{if(ms.some(m=>!host.contains(m.target)))refresh()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style','open']});
 window.addEventListener('resize',refresh);
 paint(false);refresh();
}
const args=JSON.stringify({mode,config,original:mode==='preview'?clean:null}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const script='<script>document.addEventListener("DOMContentLoaded",()=>('+mount.toString()+')('+args+'),{once:true});</script>';
fs.writeFileSync(output,source.replace(marker,()=>marker+script),{flag:'wx'});
