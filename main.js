'use strict';
const $=s=>document.querySelector(s);
const icons={
cards:'M7 6h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM2 16V5a2 2 0 0 1 2-2h13',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
mark:'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z',
down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
mix:'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.5m4-5C16 7 17 6 19 6h2m-3-3 3 3-3 3',
flip:'M3 11a9 9 0 0 1 15.5-5L21 9m0-6v6h-6m6 4a9 9 0 0 1-15.5 5L3 15m0 6v-6h6',
tap:'M9 12V5a2 2 0 1 1 4 0v6-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5l-2 5H10l-6-7q-1-3 2-2l3 2v-2M4 6H2m4-3L5 2',
check:'M4 12l5 5L20 6',close:'m6 6 12 12M6 18 18 6',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 6 5 5'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" fill="none"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const types=['前缀','词根','后缀'],prefix=(s,t)=>s.split(', ').map(w=>t===0?w+'-':t===2?'-'+w:w).join(' / ');
const bank=[[],[]],all=new Map(),lookup=new Map();
const typos={acetylene:'acetyline',aperitif:'apertif',arteriosclerosis:'arterioslerosis'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f()\s,/-]/g,'');
for(const [i,[t,k,z,examples]] of raw.entries()){
 const id='m'+i,name=prefix(k,t),c={id,name,k,z,ts:[t],related:[]};
 bank[0].push(c);all.set(id,c);
 for(const [w,zh] of examples){
  if(!lookup.has(w)){
   const v={id:'w'+lookup.size,name:w,k:w,z:zh,ts:[],related:[]};
   lookup.set(w,v);all.set(v.id,v);bank[1].push(v);
  }
  let v=lookup.get(w);
  if(!v.ts.includes(t))v.ts.push(t);
  v.related.push(c);c.related.push(v);
 }
}
for(let arr of bank){
 arr.sort((a,b)=>a.k.localeCompare(b.k,'en'));
 for(let c of arr)c.search=[c,...c.related].flatMap(v=>[v.name,v.z,typos[v.k]||'',...v.k.split(', ').map(w=>w.replace(/\(.*\)/,''))]).filter(Boolean).map(norm);
}
const appKey='lexi-grove-1';
let state={saved:[],marks:{},kind:0,cat:0,deck:[],pos:0,scope:'',mixed:false};
function unavailable(){$('#local').textContent='仅本次有效，浏览器未允许保存'}
try{Object.assign(state,JSON.parse(localStorage.getItem(appKey))||{})}catch{unavailable()}
function persist(){try{localStorage.setItem(appKey,JSON.stringify(state))}catch{unavailable()}}
let view='study',back=false,page=0,results=[],timer;
const size=16,current=()=>all.get(state.deck[state.pos]);
function notify(s){$('#notice').textContent=s;$('#notice').className='show';clearTimeout(timer);timer=setTimeout(()=>$('#notice').className='',1700)}
function byCategory(){return bank[state.kind].filter(c=>!state.cat||c.ts.includes(state.cat-1))}
function deck(list,scope='',mix=false){
 state.deck=list.map(c=>c.id);state.pos=0;state.scope=scope;state.mixed=mix;
 if(mix)for(let i=state.deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[state.deck[i],state.deck[j]]=[state.deck[j],state.deck[i]]}
 back=false;persist();
}
function fresh(){
 let list=byCategory(),first=state.kind?['automatic','biology','hopeful','microscope']:['auto-','bio','-less','tele','re-','-ful','graph','anti-','micro-','-able'];
 const rank=c=>{let i=first.indexOf(c.name);return i<0?first.length:i};
 deck(list.sort((a,b)=>rank(a)-rank(b)));
}
if(!state.deck.length||state.deck.some(id=>!all.has(id)))fresh();
function tally(){
 let arr=bank[state.kind],known=arr.filter(c=>state.marks[c.id]===2).length,review=arr.filter(c=>state.marks[c.id]===1).length;
 $('#known').textContent=known;$('#total').textContent=' / '+arr.length;
 $('.ring').style.setProperty('--pct',known/arr.length*100+'%');
 return {known,review,remaining:arr.length-known-review};
}
function mark(btn,id){
 const active=state.saved.includes(id);
 btn.innerHTML=icon('mark');btn.classList.toggle('on',active);
 btn.title=active?'取消收藏':'收藏';btn.setAttribute('aria-label',btn.title+' '+all.get(id).name);btn.setAttribute('aria-pressed',active);
 btn.onclick=()=>{if(active)state.saved=state.saved.filter(x=>x!==id);else state.saved.push(id);
 persist();notify(active?'已取消收藏':'已加入我的收藏');if(view==='study')mark(btn,id);else library()};
}
function pairs(c){
 return '<div class="pairs '+(state.kind||c.related.length===1?'single':'')+'">'+c.related.map(v=>'<div class="pair"><strong>'+v.name+'</strong><span>'+(state.kind?types[v.ts[0]]+' · ':'')+v.z+'</span></div>').join('')+'</div>';
}
function badge(c){return state.kind?'例词':types[c.ts[0]]}
function render(){
 tally();$('#kind').selectedIndex=state.kind;
 document.querySelectorAll('#tabs button').forEach((b,i)=>{b.classList.toggle('active',state.cat===i);b.setAttribute('aria-pressed',state.cat===i)});
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.dataset.view===view));
 $('#library').hidden=view==='study';$('#practice').hidden=$('#mix').hidden=view!=='study';
 if(view==='study')study();else library();
}
function study(){
 const c=current(),n=state.deck.length;
 $('#scope').innerHTML=state.scope||state.mixed?'<span>'+[state.scope,state.mixed?'随机顺序':''].filter(Boolean).join(' · ')+'</span><button id="reset">恢复默认练习</button>':'';
 if($('#reset'))$('#reset').onclick=()=>{fresh();render()};
 $('#paper').hidden=$('#controls').hidden=$('#keys').hidden=!c;
 $('#complete').hidden=!!c;
 if(!c){
 const bad=state.deck.filter(id=>state.marks[id]===1),good=state.deck.filter(id=>state.marks[id]===2);
 $('#complete').innerHTML='<h2>本轮练习结束</h2>已掌握 '+good.length+' 张 · 待复习 '+bad.length+' 张 · 未标记 '+(n-good.length-bad.length)+' 张'+(bad.length?'<button class="primary" id="retry">复习这 '+bad.length+' 张</button>':'')+'<button class="secondary" id="repeat">再练一遍</button>';
 if($('#retry'))$('#retry').onclick=()=>{deck(bad.map(id=>all.get(id)),'待复习');render()};
 $('#repeat').onclick=()=>move(-n);return;
 }
 $('#paper').classList.toggle('back',back);
 $('#badge').textContent=badge(c);
 $('#idx').textContent=(state.pos+1)+' / '+n;
 mark($('#save'),c.id);
 const cue=['m72','m73','m805','m806'].includes(c.id)?'<div class="cue">'+c.related[0].name+'</div>':'';
 const term='<div lang="en" class="term '+(c.name.length>15?'long':c.name.length>8?'medium':'')+'">'+c.name+'</div>';
 $('#content').innerHTML=term+(back?'<div class="meaning">'+c.z+'</div>'+pairs(c):cue+'<div class="hint">'+icon('tap')+'点击卡片查看释义</div>');
 $('#content').setAttribute('aria-label',c.name+'，'+(back?c.z+'，点击返回正面':'点击查看释义'));
 $('#controls').innerHTML=back?'<button class="again grade" id="again">'+icon('flip')+'待复习</button><button class="primary grade" id="good">'+icon('check')+'已掌握</button>':'<button class="step" aria-label="上一张" id="prev" '+(!state.pos?'disabled':'')+'>'+icon('left')+'<span>上一张</span></button><button class="primary" id="flip">'+icon('flip')+'翻转卡片</button><button class="step" aria-label="下一张" id="next"><span>'+(state.pos+1===n?'结束本轮':'下一张')+'</span>'+icon('right')+'</button>';
 if(back){$('#good').onclick=()=>grade(2);$('#again').onclick=()=>grade(1)}
 else{$('#flip').onclick=flip;$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)}
 $('#keys').innerHTML=back?'<span><kbd>1</kbd>待复习</span><span><kbd>2</kbd>已掌握</span><span><kbd>Space</kbd>返回正面</span>':'<span><kbd>←</kbd><kbd>→</kbd>切换卡片</span><span><kbd>Space</kbd>翻转</span><span><kbd>S</kbd>收藏</span>';
}
function move(delta){state.pos=Math.min(state.deck.length,Math.max(0,state.pos+delta));back=false;persist();render()}
function grade(m){state.marks[current().id]=m;move(1)}
function flip(){back=!back;study()}
$('#content').onclick=flip;
$('#mix').onclick=()=>{deck(state.deck.map(id=>all.get(id)),state.scope,true);render();notify('已打乱本组卡片')}
function change(){page=0;fresh();render()}
$('#kind').onchange=e=>{state.kind=e.target.selectedIndex;e.target.blur();change()};
document.querySelectorAll('#tabs button').forEach((b,i)=>b.onclick=()=>{if(i!==state.cat){state.cat=i;change()}});
function library(){
 const query=norm($('#search').value),f=$('#filter').selectedIndex;
 results=byCategory().filter(c=>(view!=='saved'||state.saved.includes(c.id))&&(!f||(state.marks[c.id]||0)===f%3)&&(!query||c.search.some(s=>s.includes(query))));
 const n=results.length,count=Math.ceil(n/size);
 page=Math.max(0,Math.min(count-1,page));
 $('#found').textContent='共 '+n+' 张';$('#start').disabled=!n;
 const rows=$('#rows');rows.innerHTML='';
 if(!n){
 rows.innerHTML='<div class="empty">'+(view==='saved'&&!state.saved.length?'还没有收藏，点击卡片右上角的书签即可收藏。':'当前筛选下没有卡片，试试其他分类或关键词。')+'<button class="secondary" id="clear">查看全部词库</button></div>';
 $('#clear').onclick=()=>{state.cat=0;$('#search').value='';$('#filter').selectedIndex=0;change();location.hash='words'};
 }
 for(let c of results.slice(page*size,(page+1)*size)){
 let el=document.createElement('article');el.className='row';
 el.innerHTML='<div class="line"><span>'+badge(c)+'</span><b>'+c.name+'</b><button class="bookmark"></button></div>'+c.z+' <small>'+(['',' · 待复习',' · 已掌握'][state.marks[c.id]||0])+'</small>'+pairs(c);
 mark(el.querySelector('button'),c.id);rows.append(el);
 }
 $('#pages').innerHTML=count>1?'<button id="pPrev" '+(page?'':'disabled')+'>上一页</button>'+(page+1)+' / '+count+'<button id="pNext" '+(page+1<count?'':'disabled')+'>下一页</button>':'';
 if(count>1)for(let [id,d] of [['#pPrev',-1],['#pNext',1]])$(id).onclick=()=>{page+=d;library();scrollTo(0,0)};
}
$('#search').oninput=$('#filter').onchange=()=>{page=0;library()};
$('#start').onclick=()=>{deck(results,view==='saved'?'收藏练习':'词库筛选练习');location.hash='study'};
function route(){
 const dest=location.hash.slice(1);
 view=['words','saved'].includes(dest)?dest:'study';
 if(view!=='study'){$('#search').value='';$('#filter').selectedIndex=0;page=0}
 render();scrollTo(0,0);
}
window.onhashchange=route;
const dialog=$('dialog');
function modal(html){$('#modalbody').innerHTML=html;dialog.showModal()}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('#stats').onclick=()=>{
 let {known,review,remaining}=tally();
 modal('<h2>'+(state.kind?'例词':'词素')+'学习进度</h2>'+[['已掌握',known],['待复习',review],['未学习',remaining]].map(([s,n])=>'<div class="stat">'+s+'<b>'+n+' 张</b></div>').join('')+'<p>翻面后选择「待复习」或「已掌握」来记录学习情况。切换卡组会开始新一轮，已保存的标记和收藏会保留。</p><small>进度仅保存在当前浏览器，清除网站数据会移除记录。</small><button class="primary" id="review" '+(!review?'disabled':'')+'>练习全部待复习卡片</button>');
 $('#review').onclick=()=>{dialog.close();state.cat=0;deck(bank[state.kind].filter(c=>state.marks[c.id]===1),'待复习');location.hash='study';render()};
};
$('#about').onclick=()=>modal('<h2>词库说明</h2><p>词目参考 <a target="_blank" rel="noopener" href="https://thoughtfullearning.com/inquireHSbook/pg166">Thoughtful Learning · Inquire</a> 第 166–177 页。包含 101 条前缀、681 条词根、103 条后缀和 2,713 个去重例词。</p><p>词素卡先回想含义，翻面后结合例词记忆。例词卡则先猜整词的意思。括号指拼写变化，斜线分隔变体。</p><p>中文仅列常用义或相关义。原表的部分关联只适合辅助记忆，不一定是严格的词源拆分。例如 infer 表示推断，不能按“在下方”直译。</p><p>已合并重复的例词，把原表 acetyline、apertif、arterioslerosis 分别校为 acetylene、aperitif、arteriosclerosis，拆开 climatic 和 climax，并修复 pend、ranc 的断字。原拼写也可检索。</p>');
window.addEventListener('keydown',e=>{
 if(view!=='study'||!current()||dialog.open||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT'||e.repeat)return;
 const fn={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),' ':flip,s:()=>$('#save').click(),S:()=>$('#save').click(),'1':back?()=>grade(1):null,'2':back?()=>grade(2):null,Enter:e.target===$('#content')?flip:null}[e.key];
 if(fn){e.preventDefault();fn()}
});
route();
