import fs from 'node:fs';
const personal=process.env.HTML_READER_MODE==='personal';
const open=p=>p.locator('#display-tools summary').click();
const size=p=>p.locator('#story p').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
const color=p=>p.locator('#story').evaluate(e=>getComputedStyle(e).backgroundColor);
const key='html-display:shore-read-v1';
const storage=['{',JSON.stringify({v:1,values:[77,-1]}),JSON.stringify({v:1,values:['2',1]}),JSON.stringify({v:0,values:[2,1]}),'denied'].map(raw=>({
 name:'invalid '+raw,scan:false,
 async before({p}){await p.addInitScript(({key,raw})=>{
   if(raw==='denied')Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage unavailable')}});
   else {localStorage.setItem(key,raw);localStorage.setItem('other','kept')}
 },{key,raw})},
 async run({p,check}){
   await open(p);check(await size(p)===18,'default');
   check(await p.getByText('偏好不可读取',{exact:false}).isVisible(),'fallback shown');
   await p.getByRole('button',{name:/增大/}).click();
   check(await size(p)===20,'working');
   if(raw!=='denied')check(await p.evaluate(()=>localStorage.getItem('other'))==='kept','unrelated data');
   else check(await p.getByText('浏览器未能保存',{exact:false}).isVisible(),'did not claim saved');
 }
}));
const pref={name:'refresh',async run({p,check}){
 await open(p);await p.locator('input[type=range]').press('End');await p.reload();
 check(await size(p)===24,'preference persisted');
 await open(p);await p.getByText('恢复默认').click();await p.reload();check(await size(p)===18,'reset persisted')
}};
export default {
 keyboard:[{name:'keyboard',async run({p,check,focus}){
   await p.keyboard.press('Tab');await focus('#display-tools summary');await p.keyboard.press('Enter');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await focus('input[type=range]');await p.keyboard.press('ArrowRight');
   check(await size(p)===20,'keyboard size');await p.keyboard.press('Escape');await focus('#display-tools summary');
   check(!await p.locator('details').evaluate(el=>el.open),'close');
 }}],
 recovery:personal?[storage.at(-1)]:'离线预览无预约、网络或保存偏好路径，下载验证见调节项',
 storage:personal?[...storage.slice(0,-1),pref]:'预览不持久化',
 business:[{name:'note and read',async run({p,check}){
   await p.fill('#note','手写测试文字');await p.click('#bookmark');await open(p);await p.locator('#display-tools select').selectOption('1');
   check(await p.inputValue('#note')==='手写测试文字'&&await p.innerText('#state')==='已读','preserved');
   await p.click('#bookmark');check(await p.innerText('#state')==='未读','toggle back');
 }}],
 adjustments:[{name:'all states',async run({p,check,inspect,width}){
   await open(p);
   const slider=p.locator('input[type=range]');
   await slider.scrollIntoViewIfNeeded();
   const box=await slider.boundingBox();
   await p.mouse.move(box.x+8,box.y+box.height/2);await p.mouse.down();
   await p.mouse.move(box.x+box.width-8,box.y+box.height/2,{steps:8});await p.mouse.up();
   check(await size(p)===24,'drag');
   await p.getByRole('button',{name:/减小/}).tap().catch(()=>p.getByRole('button',{name:/减小/}).click());
   check(await size(p)===20,'single click');
   for(const v of ['0','1']){
    await p.locator('select').selectOption(v);
    for(const [i,font] of [18,20,24].entries()){
     await slider.press('Home');for(let j=0;j<i;j++)await slider.press('ArrowRight');
     check(await size(p)===font&&await color(p)===(v==='1'?'rgb(23, 59, 54)':'rgb(255, 253, 247)'),'real values',{font,v});
     await inspect('theme-'+v+'-size-'+font);
    }
   }
   if(!personal){
    await p.fill('#note','TEMP_USER_NOTE');await p.click('#bookmark');
    const [dl]=await Promise.all([p.waitForEvent('download'),p.getByText('下载定稿').click()]);
    const target=await dl.path();
    const html=fs.readFileSync(target,'utf8');check(!/TEMP_USER_NOTE|display-tools|html-display:|下载定稿|<details/.test(html),'clean final');
    const other=await p.context().browser().newPage({viewport:{width,height:850}});
    try{
     await other.setContent(html);
     check(await size(other)===24&&await color(other)==='rgb(23, 59, 54)'&&await other.inputValue('#note')===''&&await other.innerText('#state')==='未读','clean context');
     await other.click('#bookmark');check(await other.innerText('#state')==='已读','business works');
    }finally{await other.close()}
   }
   await p.getByText('恢复默认').click();check(await size(p)===18&&await color(p)==='rgb(255, 253, 247)','reset');
 }}]
}
