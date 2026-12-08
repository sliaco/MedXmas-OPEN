import {questions,scorePersonality,alternatePersonality} from './personality';
import {books,totals} from './data';

const PROGRESS=[
 '圣诞特别招募',
 'STEP 01 · 施工现场',
 'STEP 02 · 入局登记',
 'STEP 03 · 知识运输',
 'STEP 04 · 知识清点',
 'STEP 05 · 八幕剧场',
 'STEP 06 · 未来邮局',
 'STEP 07 · 点灯仪式',
 'STEP 08 · 人格签发'
];
const STAGE=[
 '制造局 · 等待委托',
 '施工现场 · 等一位主人',
 '登记处 · 查户口',
 '运输站 · 搬书',
 '清点处 · 数页数',
 '小剧场 · 你来决定',
 '邮局 · 愿望已封好',
 '点灯仪式 · 等你',
 '合影 · 准予快乐'
];
const LIGHT_QUOTES=[
 '第一层，给那些背了又忘、忘了又背的夜晚。',
 '第二层，给凌晨两点的自习室，和凉掉的咖啡。',
 '第三层，给每一个想放弃、又坐回去的瞬间。',
 '最后一层，给你的白大褂，和还没说出口的那声「谢谢医生」。'
];

export function initJourney({state,refresh,world,toast,setTheme}){
 const $=s=>document.querySelector(s);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let question=0,step=0,chosen=null,typeTimer=0,lightStep=0,constructed=false;

 state.wishes=Array.isArray(state.wishes)?state.wishes:(state.wish?[state.wish]:[]);
 if(state.quizVersion!==3||!Array.isArray(state.answers)||state.answers.length!==8)state.answers=Array(8).fill(null);
 state.quizVersion=3;
 state.personalitySeed=state.personalitySeed??crypto.getRandomValues(new Uint32Array(1))[0];

 document.body.classList.add('journey');

 /* —— 首页只负责吸引：一个委托按钮 —— */
 $('.intro').insertAdjacentHTML('beforeend','<button class="primary start" id="start-journey">领取圣诞施工委托</button><p class="intro-note">约 3 分钟 · 8 幕医学小剧场 · 终点揭晓专属人格</p>');
 $('.content').insertAdjacentHTML('beforebegin',`<div class="intro-tree" aria-hidden="true"><svg viewBox="0 0 160 220"><defs><linearGradient id="introTreeLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b8a5f"/><stop offset="1" stop-color="#1e4d37"/></linearGradient></defs><ellipse cx="80" cy="204" rx="52" ry="8" fill="#1e4d37" opacity=".12"/><rect x="73" y="178" width="14" height="24" rx="3" fill="#8a5a35"/><path d="M80 26 L124 104 L36 104 Z" fill="url(#introTreeLeaf)"/><path d="M80 60 L137 142 L23 142 Z" fill="url(#introTreeLeaf)"/><path d="M80 98 L148 182 L12 182 Z" fill="url(#introTreeLeaf)"/><path d="M80 26 L95 57 L65 57 Z" fill="#eef3dc" opacity=".18"/><path d="M80 6 l5.2 11.2 12.3 1.7 -8.9 8.6 2.1 12.2 -10.7 -5.7 -10.7 5.7 2.1 -12.2 -8.9 -8.6 12.3 -1.7 Z" fill="#e0b354"/><circle cx="65" cy="122" r="4.4" fill="#b23a32"/><circle cx="98" cy="151" r="4" fill="#d8a94b"/><circle cx="55" cy="160" r="4" fill="#d8a94b"/><circle cx="108" cy="112" r="3.4" fill="#f4ead2"/><circle cx="80" cy="173" r="4.2" fill="#b23a32"/><rect x="89" y="129" width="10" height="14" rx="1.5" fill="#7c9fbe" transform="rotate(8 94 136)"/><rect x="46" y="140" width="9" height="13" rx="1.5" fill="#dfc98f" transform="rotate(-9 50 146)"/><path d="M44 196 h72" stroke="#cfd9bd" stroke-width="1" stroke-dasharray="3 5" opacity=".7"/></svg></div>`);

 $('.content').insertAdjacentHTML('afterbegin','<nav class="journey-nav" aria-label="制造流程"><button id="journey-back" aria-label="返回上一步">返回</button><span id="journey-progress">圣诞特别招募</span><span class="journey-seal">DEC. 25</span></nav>');

 /* —— STEP 01：先看见一棵还没装饰的树 —— */
 $('#identity').insertAdjacentHTML('beforebegin',`<section id="claim" hidden>
   <div class="act-stamp">STEP 01 · 施工现场</div>
   <h2 class="story-title">这是你的圣诞树。</h2>
   <p class="claim-sub">不过……它好像还缺了点什么。</p>
   <div class="npc-line"><span class="npc-avatar" aria-hidden="true"></span><p><b>小医 / 圣诞施工负责人</b><span>普通的装饰品配不上医学生。要不，我们挂点教材上去？</span></p></div>
   <div class="claim-tree-panel">
     <div class="claim-tree-line"><span>树况</span><strong id="claim-tree-status">光秃秃 · 0 本教材</strong></div>
     <div class="claim-tree-line"><span>施工许可</span><strong>MEDXMAS-2026-1225</strong></div>
     <div class="claim-tree-line"><span>负责人</span><strong>小医 · 已戴好安全帽</strong></div>
   </div>
   <button class="primary" id="to-identity">好啊，开始装饰</button>
   <p class="intro-note">放心，书不会真的掉下来。</p>
 </section>`);

 /* —— STEP 02：登记身份 —— */
 $('#identity').insertAdjacentHTML('afterbegin','<div class="act-stamp">STEP 02 · 入局登记</div>');
 $('#identity .fields').insertAdjacentHTML('beforebegin','<label class="nickname-label">怎么称呼你（选填）<input id="nickname" maxlength="16" placeholder="某不知名医学生"></label>');
 $('#nickname').value=state.nickname||'';
 $('#nickname').onchange=e=>{state.nickname=e.target.value;refresh()};
 $('#identity').insertAdjacentHTML('beforeend','<div class="npc-line"><span class="npc-avatar" aria-hidden="true"></span><p><b>小医 / 入局接待</b>欢迎来到医学生圣诞树制造局。这里不查成绩，只查你是不是自己人。</p></div><button class="primary" id="to-library">去知识运输站</button>');

 /* —— STEP 04：清点 —— */
 $('#library').insertAdjacentHTML('afterend',`<section id="inventory" hidden>
   <div class="act-stamp">STEP 04 · 知识清点</div>
   <h2 class="story-title">先看看你搬来了多少。</h2>
   <p>这些都是你这学期真正背过的书？</p>
   <div class="inventory-board">
     <div><strong id="inv-count">0</strong><small>本教材</small></div>
     <div><strong id="inv-pages">0</strong><small>页知识</small></div>
     <div><strong id="inv-nights">0</strong><small>个夜晚（约）</small></div>
   </div>
   <div class="npc-line"><span class="npc-avatar" aria-hidden="true"></span><p><b>小医 / 搬运组组长</b><span id="inv-line">等一下，我再叫几个人。</span></p></div>
   <p class="inventory-note" id="inv-note">按每页 3 分钟、每晚 4 小时估算。开个玩笑，别真这么排。</p>
   <button class="primary" id="to-story-go">把书挂上树，开始小剧场</button>
 </section>`);

 /* —— 八幕小剧场 —— */
 $('#personality').innerHTML='<div class="story-head"><span class="eyebrow">MEDXMAS · 八幕小剧场</span><span id="question-number"></span></div><div class="story-track"><i id="question-progress"></i></div><div id="story"></div>';

 /* —— STEP 06：愿望邮局 —— */
 $('#finish').insertAdjacentHTML('beforebegin',`<section id="wish-station" hidden>
   <div class="act-stamp">STEP 06 · 未来邮局</div>
   <h2 class="story-title">寄给未来的自己。</h2>
   <div class="wish-illustration"><span>愿</span><i></i></div>
   <p>在点灯之前，给未来留一张愿望卡。这一站不计分，也不算绩点。</p>
   <div class="wish-options">${['期末全部通过','考研成功上岸','顺利毕业','早日成为优秀的医务工作者','每天都能睡个好觉','家人平安健康','世界和平，考试简单'].map(w=>`<button data-wish="${w}">${w}</button>`).join('')}</div>
   <label class="wish-custom">或者，写下你自己的愿望<input id="custom-wish" maxlength="60" placeholder="希望未来的我……"></label>
   <button class="primary" id="send-wish">封好愿望，去点灯</button>
   <div id="report-progress" role="status" hidden></div>
   <button class="text-button" id="skip-report" hidden>跳过动画，直接领取</button>
 </section>`);

 /* —— STEP 07：亲手点灯 —— */
 $('#wish-station').insertAdjacentHTML('afterend',`<section id="lighting" hidden>
   <div class="act-stamp">STEP 07 · 点灯仪式</div>
   <h2 class="story-title">最后一步，交给你。</h2>
   <p>小医已经把书都挂回去了。制造局的规矩：树，要由它的主人亲手点亮。</p>
   <div class="light-dial">
     <div class="light-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
     <button class="light-button" id="ignite-tree" type="button" aria-label="点亮圣诞树"><span>点亮第一层灯串</span><small>点击 · 1 / 4</small></button>
   </div>
   <p class="light-quote" id="light-quote" role="status" aria-live="polite">第一层，给那些背了又忘、忘了又背的夜晚。</p>
 </section>`);

 /* —— STEP 08：人格报告 —— */
 $('#finish').insertAdjacentHTML('afterbegin','<div class="profile result-profile"><div class="eyebrow">MEDXMAS WORKSHOP / 圣诞限定人格报告</div><div class="result-qr"><canvas id="qr" aria-label="活动链接二维码"></canvas><span id="qr-url"></span></div><span class="code" id="code"></span><p>你的圣诞限定医学人格</p><h3 id="role"></h3><p id="quote"></p><p class="result-meta" id="result-meta"></p><div class="hidden-personality">你还可能是：<strong id="hidden-role"></strong></div><p id="personality-gift"></p><p class="personality-note">答案提供倾向，圣诞随机值决定惊喜。「你还可能是」展示另一种答题倾向。仅供娱乐。</p><div class="result-stamp">准予快乐<br>2026.12.25</div></div>');
 $('#video-poster').insertAdjacentHTML('beforebegin','<div class="finish-theme" role="group" aria-label="圣诞树与海报氛围"><span>选择最终氛围</span><div><button type="button" data-tree-theme="day" aria-pressed="false">白天</button><button type="button" data-tree-theme="night" aria-pressed="false">圣诞夜</button></div><p>3D 场景、高清海报和动态视频会一起切换。</p></div>');
 document.querySelectorAll('[data-tree-theme]').forEach(el=>el.onclick=()=>setTheme(el.dataset.treeTheme,true));
 $('#finish').insertAdjacentHTML('beforeend','<div class="final-letter"><h3>圣诞快乐，未来的白大褂。</h3><p>有些知识已经成为你的本能，有些还安静地躺在教材里。<br>但这一年，你确确实实又向梦想靠近了一点。</p><p>今晚，不必做一个满分的医学生。<br>做一个快乐的人就好。</p><p id="final-wish"></p></div><button class="secondary" id="restart-story">重新测一次</button>');

 const nodes=[$('.intro'),$('#claim'),$('#identity'),$('#library'),$('#inventory'),$('#personality'),$('#wish-station'),$('#lighting'),$('#finish')];

 function selectedBooks(){return books.filter(b=>state.ids.includes(b.id))}

 function show(n){
  if(startDialogue.cleanup){startDialogue.cleanup();startDialogue.cleanup=null;}
  step=n;
  document.body.dataset.step=String(n);
  nodes.forEach((el,i)=>{if(el)el.hidden=i!==n});
  document.body.classList.toggle('at-intro',n===0);
  document.body.classList.toggle('at-claim',n===1);
  document.body.classList.toggle('at-lighting',n===7);
  $('#journey-back').hidden=n===0;
  $('#journey-progress').textContent=PROGRESS[n];
  world?.stage(n*.28);
  const stage=$('#stage');
  if(stage)stage.textContent=STAGE[n];
  if(n===1){renderClaim();startDialogue('claim');}
  if(n===4){renderInventory();startDialogue('inventory');}
  if(n===5)render();
  if(n===6)$('#send-wish').disabled=false;
  if(n===7){
    paintLightUI();
    if(!constructed){
      constructed=true;
      world?.update(selectedBooks());
    }
  }
  $('.content').scrollTo({top:0,behavior:'instant'});
  window.scrollTo({top:0,behavior:'instant'});
  document.dispatchEvent(new CustomEvent('medxmas:journey-step',{detail:{step:n}}));
 }

 function startDialogue(kind){
  const section=$('#'+kind),npc=section.querySelector('.npc-line');
  const action=section.querySelector('.primary');
  const board=section.querySelector(kind==='claim'?'.claim-tree-panel':'.inventory-board');
  const line=npc.querySelector('p span');
  const list=selectedBooks(),m=totals(list);
  const lines=kind==='claim'?[
   '就要圣诞节了。',
   '我感觉，普通的装饰品配不上医学生。',
   '要不，我们挂点教材上去？'
  ]:[
   '书都搬来啦？让我清点一下。',
   `你搬来了 ${list.length} 本教材。搬运小队，集合！`,
   `还有 ${m.unknown?'至少 ':''}${m.pages.toLocaleString()} 页知识。每一页，都是你的努力。`,
   '这么多努力，值得挂到最高的枝头。'
  ];
  let index=0;action.hidden=true;board.hidden=true;
  const cards=kind==='inventory'?[...board.children]:[];
  const values=cards.map(card=>({text:card.querySelector('strong').textContent,value:Number(card.querySelector('strong').textContent.replace(/[^0-9]/g,''))}));
  const revealed=new Set();
  cards.forEach(card=>{card.hidden=true;card.classList.remove('stat-reveal');});
  function revealStat(i){
   if(!cards[i]||revealed.has(i))return;revealed.add(i);
   const card=cards[i],number=card.querySelector('strong'),value=values[i];
   board.hidden=false;card.hidden=false;card.classList.add('stat-reveal');
   const start=performance.now();
   function frame(now){
    const t=Math.min(1,(now-start)/950),eased=1-Math.pow(1-t,3);
    number.textContent=(value.text.startsWith('≥')?'≥':'')+Math.round(value.value*eased).toLocaleString();
    if(t<1)requestAnimationFrame(frame);else number.textContent=value.text;
   }
   requestAnimationFrame(frame);
  }
  section.classList.add('dialogue-scene');
  let hint=npc.querySelector('.dialogue-next');
  if(!hint){hint=document.createElement('small');hint.className='dialogue-next';npc.append(hint);}
  const paint=()=>{
   line.textContent=lines[index];line.classList.remove('dialogue-enter');void line.offsetWidth;line.classList.add('dialogue-enter');
   hint.textContent=index<lines.length-1?'轻点屏幕，继续对话  ▾':'选择下方按钮，继续旅程';
   if(kind==='inventory'&&index>=1)revealStat(index-1);
   if(index===lines.length-1){action.hidden=false;if(kind==='claim')board.hidden=false;}
  };
  const advance=event=>{
   if(section.hidden||event.target.closest('button,input,select,a'))return;
   if(index<lines.length-1){index++;paint();world?.spin(.12);}
  };
  section.onclick=null;
  if(startDialogue.cleanup)startDialogue.cleanup();
  const globalAdvance=event=>{
   if(section.hidden||event.target.closest('button,input,select,a,dialog,.music-toggle'))return;
   advance(event);
  };
  document.addEventListener('click',globalAdvance);
  startDialogue.cleanup=()=>document.removeEventListener('click',globalAdvance);
  section.tabIndex=0;section.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){if(e.target!==section)return;e.preventDefault();if(index<lines.length-1){index++;paint();world?.spin(.12);}}};
  paint();
 }
 function renderClaim(){
  const n=selectedBooks().length;
  const el=$('#claim-tree-status');
  if(el)el.textContent=n?`${n} 本教材 · 已登记在册`:'光秃秃 · 0 本教材';
 }

 function renderInventory(){
  const list=selectedBooks(),m=totals(list);
  const pages=m.pages||0;
  const nights=pages?Math.max(1,Math.round(pages*3/60/4)):0;
  $('#inv-count').textContent=list.length;
  $('#inv-pages').textContent=(m.unknown?'≥':'')+pages.toLocaleString();
  $('#inv-nights').textContent=nights||'—';
  $('#inv-line').textContent=list.length
    ? `《${list[0].title}》也在？等一下，我再叫几个人。`
    : '书袋是空的……要不，先回去搬两本？';
  $('#inv-note').textContent=pages
    ? `按每页 3 分钟、每晚 4 小时估算：约 ${nights} 个夜晚。开个玩笑，别真这么排。`
    : '有些书没填页数，先不计入。知识不称重，心意到了就行。';
 }

 function say(el,text){
  clearInterval(typeTimer);
  if(!el)return;
  if(reduced){el.textContent=text;return}
  el.textContent='';
  let i=0;
  typeTimer=setInterval(()=>{
    if(!el.isConnected){clearInterval(typeTimer);return}
    el.textContent=text.slice(0,++i);
    if(i>=text.length)clearInterval(typeTimer);
  },26);
 }

 function choose(a){
  const q=questions[question];
  chosen=a;
  state.answers[question]=a;
  document.querySelectorAll('[data-answer]').forEach(b=>{
    const active=+b.dataset.answer===a;
    b.classList.toggle('picked',active);
    b.setAttribute('aria-pressed',active);
  });
  const reply=q.options[a].reply;
  say($('#story-line'),reply);
  $('#broadcast').textContent=reply;
  $('#next-scene').disabled=false;
  world?.react(q.options[a].action);
  refresh();
 }

 function render(){
  const q=questions[question];
  chosen=state.answers[question];
  const points=question===0?[[49,67],[20,75],[80,59],[77,20]]:[[25,36],[72,35],[26,76],[73,76]];
  $('#question-number').textContent=`${String(question+1).padStart(2,'0')} / 08`;
  $('#question-progress').style.width=`${(question+1)/8*100}%`;
  $('#story').innerHTML=`<div class="story-place">第 ${String(question+1).padStart(2,'0')} 幕 · ${q.place||'医学生平安夜'}</div><h2 class="story-title">${q.title}</h2><div class="story-atlas" id="story-atlas" style="--atlas-x:${question%4/3*100}%;--atlas-y:${question<4?0:100}%" role="group" aria-label="${q.title}，点击场景中的四个行动点">${points.map(([x,y],i)=>`<button class="scene-hotspot${chosen===i?' picked':''}" style="left:${x}%;top:${y}%" data-answer="${i}" aria-pressed="${chosen===i}" aria-label="场景行动 ${String.fromCharCode(65+i)}：${q.options[i].label}">${String.fromCharCode(65+i)}</button>`).join('')}</div><div class="npc-line"><span class="npc-avatar" aria-hidden="true"></span><p><b>${q.npc||'小医'}</b><span id="story-line">${chosen===null?q.line:q.options[chosen].reply}</span></p></div><div class="story-options scene-answer-list">${q.options.map((o,i)=>`<button class="story-option${chosen===i?' picked':''}" data-answer="${i}" aria-pressed="${chosen===i}"><span class="answer-letter">${String.fromCharCode(65+i)}</span><strong>${o.label}</strong></button>`).join('')}</div><div class="story-actions"><button id="previous-scene" class="text-button" ${question===0?'disabled':''}>上一幕</button><button class="primary" id="next-scene" ${chosen===null?'disabled':''}>${question===7?'去未来邮局':'下一幕'}</button></div><p class="story-disclaimer">点场景里的行动点，或选下面的选项。没有标准答案，只有你的活法。</p>`;
  document.querySelectorAll('[data-answer]').forEach(el=>el.onclick=()=>choose(+el.dataset.answer));
  $('#previous-scene').onclick=()=>{if(question>0){clearInterval(typeTimer);question--;render();$('.content').scrollTo(0,0)}};
  $('#next-scene').onclick=()=>{
    if(chosen===null)return;
    clearInterval(typeTimer);
    if(question<7){question++;render();$('.content').scrollTo(0,0)}
    else show(6);
  };
  $('#story').classList.remove('scene-enter');
  void $('#story').offsetWidth;
  $('#story').classList.add('scene-enter');
 }

 /* —— 愿望邮局 —— */
 document.querySelectorAll('[data-wish]').forEach(el=>el.onclick=()=>{
  const w=el.dataset.wish;
  state.wishes=state.wishes.includes(w)?state.wishes.filter(x=>x!==w):[...state.wishes,w];
  state.wish=state.wishes.join('、');
  $('#custom-wish').value=state.wish;
  document.querySelectorAll('[data-wish]').forEach(b=>{
    const on=state.wishes.includes(b.dataset.wish);
    b.classList.toggle('active',on);
    b.setAttribute('aria-pressed',on);
  });
  world?.react('wish');
  refresh();
 });
 $('#custom-wish').oninput=e=>{
  state.wish=e.target.value;
  state.wishes=e.target.value?[e.target.value]:[];
  refresh();
 };

 function reveal(){
  clearInterval(typeTimer);
  refresh();
  const ranked=scorePersonality(state.answers,state.personalitySeed);
  const list=selectedBooks(),m=totals(list);
  const alternate=alternatePersonality(ranked);
  $('#hidden-role').textContent=alternate.code+' · '+alternate.name;
  $('#personality-gift').textContent='专属装饰：'+ranked[0].gift;
  const meta=$('#result-meta');
  if(meta)meta.textContent=`${state.major} / ${state.grade} · ${list.length} 本书 · 共 ${(m.unknown?'≥':'')+m.pages.toLocaleString()} 页`;
  $('#final-wish').textContent='寄给未来的愿望：'+(state.wish||'愿我们所学，终能温暖别人。');
  document.body.classList.add('revealed');
  show(8);
  world?.react('celebrate');
  const broadcast=$('#broadcast');
  if(broadcast)broadcast.textContent='小医：报告签发完毕。它对降低挂科率没有循证依据，但对你今晚的心情，可能有点用。';
  $('#send-wish').disabled=false;
  $('#report-progress').hidden=true;
  $('#skip-report').hidden=true;
 }

 $('#send-wish').onclick=()=>{
  const sendBtn=$('#send-wish');
  if(sendBtn.disabled)return;
  sendBtn.disabled=true;
  state.wish=$('#custom-wish').value.trim()||state.wish||'期末全部通过';
  world?.react('wish');
  const overlay=document.createElement('div');
  overlay.id='wish-overlay';
  overlay.setAttribute('role','status');
  const lines=[
    '圣诞快乐，未来的白大褂。',
    '有些知识已经成为你的本能，\n有些还安静地躺在教材里。',
    '但这一年，\n你确确实实又向梦想靠近了一点。',
    '今晚，不必做一个满分的医学生。\n做一个快乐的人就好。',
    '现在，去把你的树点亮。'
  ];
  const textContainer=document.createElement('div');
  textContainer.className='wish-lines';
  lines.forEach((line,i)=>{
    const p=document.createElement('p');
    p.textContent=line;
    p.style.animationDelay=`${.4+i*1.25}s`;
    textContainer.appendChild(p);
  });
  overlay.appendChild(textContainer);
  const fx=document.createElement('div');fx.className='wish-festive';fx.setAttribute('aria-hidden','true');
  for(let i=0;i<40;i++){
   const dot=document.createElement('i');dot.className=i<16?'wish-spark':'wish-flake';
   dot.style.setProperty('--x',`${(i*37)%100}%`);dot.style.setProperty('--delay',`${(i%8)*.65}s`);
   dot.style.setProperty('--angle',`${i*137.5}deg`);dot.style.setProperty('--distance',`${80+(i%5)*24}px`);
   fx.append(dot);
  }
  overlay.prepend(fx);
  const greeting=document.createElement('div');greeting.className='wish-star';greeting.textContent='✦';overlay.append(greeting);
  document.dispatchEvent(new Event('medxmas:music-start'));
  document.body.appendChild(overlay);
  setTimeout(()=>{
    overlay.classList.add('leaving');
    setTimeout(()=>{overlay.remove();sendBtn.disabled=false;show(7)},800);
  },400+lines.length*1250+1500);
 };

 /* —— 点灯仪式 —— */
 function paintLightUI(){
  document.querySelectorAll('#lighting .light-dots i').forEach((d,i)=>d.classList.toggle('on',i<lightStep));
  const btn=$('#ignite-tree');
  if(!btn)return;
  const label=btn.querySelector('span'),hint=btn.querySelector('small');
  if(lightStep>=4){
    label.textContent='查看我的圣诞人格';
    hint.textContent='灯已经亮了';
    btn.classList.add('done');
  }else{
    label.textContent=['点亮第一层灯串','点亮第二层灯串','点亮第三层灯串','点亮最后一层'][lightStep];
    hint.textContent=`点击 · ${lightStep+1} / 4`;
    btn.classList.remove('done');
  }
  const quote=$('#light-quote');
  if(quote)quote.textContent=LIGHT_QUOTES[Math.min(lightStep,3)];
 }

 $('#ignite-tree').onclick=()=>{
  if(lightStep>=4){reveal();return}
  if(lightStep===0&&state.theme!=='night')setTheme('night');
  world?.lightLayer?.(lightStep);
  world?.react(lightStep===3?'celebrate':'star');
  lightStep++;
  paintLightUI();
  if(lightStep===4&&!reduced)toast('灯全亮了。今年的知识，至少现在会发光。');
 };

 /* —— 导航 —— */
 $('#start-journey').onclick=()=>{
  if(document.body.classList.contains('intro-leaving'))return;
  document.body.classList.add('intro-leaving');
  world?.react('wave');
  setTimeout(()=>{
    document.body.classList.remove('intro-leaving');
    show(1);
  },760);
 };
 $('#to-identity').onclick=()=>{world?.react('carry');show(2)};
 $('#to-library').onclick=()=>{world?.react('carry');show(3)};
 $('#to-story-go').onclick=()=>{world?.react('carry');show(5)};
 $('#journey-back').onclick=()=>{
  if(step===8){document.body.classList.remove('revealed');show(7);return}
  show(Math.max(0,step-1));
 };
 $('#restart-story').onclick=()=>{
  document.body.classList.remove('revealed');
  state.answers=Array(8).fill(null);
  state.personalitySeed=crypto.getRandomValues(new Uint32Array(1))[0];
  question=0;
  lightStep=0;
  constructed=false;
  world?.resetLights?.();
  paintLightUI();
  world?.react('sort');
  show(5);
  refresh();
 };

 document.addEventListener('medxmas:library-done',()=>show(4));
 setTheme(state.theme);
 show(0);
}
