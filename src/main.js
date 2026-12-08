import {scorePersonality} from './personality';
import {initLibrary} from './library';
import {initJourney} from './journey';
import './style.css';
import QRCode from 'qrcode';
import {books,totals} from './data';
import {createWorld} from './world';
import {initPosterStudio} from './poster';
const isQA=new URLSearchParams(location.search).has('qa');
const saved=(()=>{if(isQA)return {};try{return JSON.parse(localStorage.getItem('medxmas')||'{}')}catch{return {}}})();
const state={major:saved.major||'临床医学',grade:saved.grade||'大三',ids:saved.ids||[],answers:saved.answers||Array(8).fill(null),quizVersion:saved.quizVersion,personalitySeed:saved.personalitySeed,nickname:saved.nickname||'',wish:saved.wish||'',theme:saved.theme==='night'?'night':'day',url:saved.url||import.meta.env.VITE_SITE_URL||'https://medxmas.pages.dev'};
const questions=[['明天考试，你的工作台上是？',['章节思维导图','连夜抢救重点','第三杯咖啡','学长的情报包']],['遇到一本巨厚教材，你会？',['拆成每日小目标','先找考试范围','冲杯咖啡再说','整理成资料库']],['圣诞夜，你想给自己？',['一座知识森林','一次期末奇迹','充满电的假期','一份精准计划']]];
document.querySelector('#app').innerHTML=`<header><div class="brand">MEDXMAS <small>MEDICAL CHRISTMAS 2026</small></div><div class="edition">EST. 2026 / 医学生专属圣诞</div></header><main class="layout"><div class="world"><div class="scene-top"><div class="eyebrow">THE KNOWLEDGE FOREST 🎄</div><h2>今年的努力，长成了<em>树</em>。</h2><div class="live" id="stage">白大褂小队正在拼树...</div></div><canvas id="scene" aria-label="可拖动旋转的三维教材松树，含搬运工、吊车与梯子"></canvas><div class="scene-bottom"><div class="broadcast" id="broadcast" role="status">🎁 一批新书已到货，搬砖小队开始上工！</div><div class="tools"><button id="rotate">🔄 摇一摇</button><button id="light">🌙 圣诞夜</button></div><div class="rotate-note">🖱️ 拖动旋转 · 点击小人打个招呼</div></div></div><div class="content"><div class="intro"><div class="eyebrow">MEDXMAS · 医学生圣诞树制造局 🎄</div><h1>把背过的知识点，<br>堆成一棵<em>圣诞树。</em></h1><p class="lead">别人挂星星挂礼物，<br>医学生挂系统解剖、中医基础、诊断学...<br>每一本，都是一年的头发。</p><div class="stamp">🎅 圣诞限定 / 每一页努力都算「叶」</div></div><section id="identity"><h2><span>02</span>先登记一下</h2><p>不查成绩，只查你是不是自己人。</p><div class="fields"><label>专业<select id="major"><option>临床医学</option><option>中医学</option><option>中西医临床医学</option><option>护理学</option><option>药学</option><option>其他医学专业</option></select></label><label>年级<select id="grade"><option>大一</option><option>大二</option><option>大三</option><option>大四</option><option>大五</option><option>研究生</option><option>已毕业</option></select></label></div></section><section id="library"><h2><span>02</span>掏出你的知识库存</h2><p>选过哪本就勾哪本，搬砖队替你吊上树。</p><div class="shelf">${books.map(b=>`<button class="book" data-id="${b.id}" aria-pressed="false"><span class="cover" style="--cover:${b.color}">${b.coverUrl?`<img src="${b.coverUrl}" alt="${b.title} ${b.edition}">`:`${b.title}<br>示例封面`}</span><span><strong>${b.title}</strong><small>${b.pages} 页${b.coverVerified?` · ${b.edition} 官方实图`:""}</small></span></button>`).join('')}</div><p class="notice">书目供娱乐选择；未获再分发许可的封面改用示意图，你也可以上传自己的封面。</p><div class="metrics"><div><strong id="count">0</strong><small>本知识资产</small></div><div><strong id="pages">0</strong><small>页累计头发</small></div></div></section><section id="personality"><h2><span>05</span>八幕医学小剧场</h2><p>每一幕，你替小医做决定。</p><div class="questions">${questions.map(([q,opts],i)=>`<div><label>${q}</label><div class="choices">${opts.map((s,j)=>`<button class="choice" data-q="${i}" data-a="${j}" aria-pressed="false">${s}</button>`).join('')}</div></div>`).join('')}</div><div class="profile"><div class="eyebrow">🎅 圣诞限定员工档案 / MED-2026</div><span class="code" id="code"></span><h3 id="role"></h3><p id="quote"></p></div></section><section id="finish"><h2><span>08</span>领取你的圣诞人格</h2><p>把这一年的努力，做成一张会动的圣诞海报。</p><button class="primary" id="video-poster">🎬 生成动态海报</button><button class="secondary" id="export">🖼 保存高清海报图片</button><button class="secondary" id="share">📤 分享我的圣诞树</button></section><footer>MEDXMAS 2026 · 为每一个努力学医的你 🎄<br>无需登录 · 资料仅保存在本机<br>作者：小红书 / GitHub @SLIACO<br>页数估算：取自书目记录或你的补录；树为艺术构图。</footer></div></main><div id="toast" role="status"></div>`;
const $=s=>document.querySelector(s);let toastTimer;function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').style.display='none',3500)}
let world;try{world=createWorld($('#scene'),t=>$('#broadcast').textContent=t)}catch(e){$('#broadcast').textContent='此设备暂不支持 WebGL，请使用新版浏览器。';console.error(e)}
function profile(){return scorePersonality(state.answers,state.personalitySeed??2026)[0]}
function persist(){if(isQA)return;try{localStorage.setItem('medxmas',JSON.stringify(state))}catch{}}
function paintTheme(){
 const night=state.theme==='night',button=$('#light');
 button.textContent=night?'☀️ 白天':'🌙 圣诞夜';
 button.title=night?'切回白天':'点亮圣诞夜';
 button.setAttribute('aria-label',button.title);
 document.querySelectorAll('[data-tree-theme]').forEach(el=>{
  const active=el.dataset.treeTheme===state.theme;
  el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));
 });
}
function setTheme(theme,announce=false){
 state.theme=theme==='night'?'night':'day';
 world?.setNight(state.theme==='night');paintTheme();persist();
 if(announce)$('#broadcast').textContent=state.theme==='night'?'🌙 圣诞夜已点亮！书本泛着暖光，烟花升空～':'☀️ 天亮啦！白大褂小队继续上工！';
}
function refresh(rebuild=false){const bs=books.filter(b=>state.ids.includes(b.id)),m=totals(bs);$('.metrics #count').textContent=bs.length;$('#pages').textContent=(m.unknown?'≥':'')+m.pages.toLocaleString();document.querySelectorAll('.book').forEach(el=>{const active=state.ids.includes(el.dataset.id);el.classList.toggle('active',active);el.setAttribute('aria-pressed',active)});document.querySelectorAll('.choice').forEach(el=>{const active=state.answers[+el.dataset.q]===+el.dataset.a;el.classList.toggle('active',active);el.setAttribute('aria-pressed',active)});const p=profile();$('#role').textContent=p.name;$('#quote').textContent=p.quote;$('#code').textContent=p.code;if(rebuild)world?.update(bs);persist();}
$('#major').value=state.major;$('#grade').value=state.grade;for(const key of ['major','grade'])$('#'+key).addEventListener('change',e=>{state[key]=e.target.value;refresh();});
document.querySelectorAll('.book').forEach(el=>el.onclick=()=>{const id=el.dataset.id;state.ids=state.ids.includes(id)?state.ids.filter(x=>x!==id):[...state.ids,id];refresh(true);const n=state.ids.length;$('#broadcast').textContent=n?`📦 第 ${n} 本到货！搬砖小队正在吊装...`:'🧹 仓库清空了。先勾本书，让今年的努力发芽～'});
document.querySelectorAll('.choice').forEach(el=>el.onclick=()=>{state.answers[+el.dataset.q]=+el.dataset.a;refresh();$('#broadcast').textContent='📋 档案室已更新你的圣诞岗位。'});
$('#rotate').onclick=()=>{world?.spin(1);$('#broadcast').textContent='🌲 小树摇了一圈！每个枝叶都在晃～'};$('#light').onclick=()=>{world?.react('celebrate');setTheme(state.theme==='night'?'day':'night',true)};
async function qr(){const canvas=$('#qr');if(!canvas)return;await QRCode.toCanvas(canvas,state.url,{width:480,margin:1,color:{dark:'#173e34',light:'#ffffff'},errorCorrectionLevel:'M'});canvas.style.width='';canvas.style.height='';const label=$('#qr-url');if(label)label.textContent=state.url.replace(/^https?:\/\//,'').replace(/\/$/,'');}
function prefetchCovers(){
 const urls=[...new Set(books.map(b=>b.coverUrl).filter(u=>u&&!u.startsWith('data:')))];
 const status={total:urls.length,loaded:0,failed:0,started:false,done:false};
 let cursor=0,active=0;
 const pump=()=>{
  while(active<6&&cursor<urls.length){
   const url=urls[cursor++];active++;
   const img=new Image();img.decoding='async';
   const finish=ok=>{active--;ok?status.loaded++:status.failed++;if(status.loaded+status.failed>=urls.length)status.done=true;else pump()};
   img.onload=()=>finish(true);img.onerror=()=>finish(false);
   img.src=url;
  }
  if(!active&&cursor>=urls.length)status.done=true;
 };
 const start=()=>{if(status.started)return;status.started=true;pump()};
 if('requestIdleCallback' in window)requestIdleCallback(start,{timeout:1200});
 else setTimeout(start,200);
 return status;
}
$('#share').onclick=async()=>{if(!document.body.classList.contains('revealed')){toast('完成情境旅程后即可分享');return}try{if(navigator.share)await navigator.share({title:'MEDXMAS 2026',text:`我的圣诞岗位是${profile().name}，来制造你的知识圣诞树。`,url:state.url});else{await navigator.clipboard.writeText(state.url);toast('活动链接已复制')}}catch(e){if(e.name!=='AbortError')toast('请复制二维码旁的活动地址进行分享')}};
world?.setNight(state.theme==='night');paintTheme();refresh(true);window.medxmas={sceneInfo:()=>world?.getInfo(),getState:()=>structuredClone(state),totals:()=>totals(books.filter(b=>state.ids.includes(b.id))),exportPoster:()=>posterStudio.saveImage()};

initJourney({state,refresh,world,toast,setTheme});
initLibrary({state,refresh,world,toast});
const posterStudio=initPosterStudio({state,world,books,totals,profile,toast});
qr();
const coverPrefetch=prefetchCovers();window.medxmas.coverPrefetch=coverPrefetch;

// The art height is independent from physical textbook thickness statistics.
const heightControls=document.createElement('div');
heightControls.className='tree-height-controls';
heightControls.innerHTML=`<label for="art-height">树的身高 <output id="art-height-value">标准生长</output></label><input id="art-height" type="range" min="65" max="240" value="${Math.round((state.artHeight||1)*100)}" step="5"><p id="height-joke">教材越多，梦想越高。</p>`;
const treePicker=document.createElement('dialog');treePicker.className='tree-picker library-dialog';
treePicker.innerHTML='<h2>选择你喜欢的圣诞树</h2><p>本数是构图建议，所有树型都可以继续放书。</p><div class="tree-presets"><button data-height=".8">桌边小松树<br><small>建议 10–20 本</small></button><button data-height="1">客厅圣诞树<br><small>建议 20–40 本</small></button><button data-height="1.4">图书馆巨树<br><small>建议 40–65 本</small></button><button data-height="1.9">突破天花板<br><small>建议 65 本以上</small></button></div>';
treePicker.append(heightControls);treePicker.insertAdjacentHTML('beforeend','<button class="primary" id="confirm-tree">就选这棵树</button>');document.body.append(treePicker);
const chooseTree=document.createElement('button');chooseTree.textContent='选择我的树型';chooseTree.className='secondary';document.querySelector('.tools').append(chooseTree);chooseTree.onclick=()=>treePicker.showModal();treePicker.querySelector('#confirm-tree').onclick=()=>treePicker.close();
treePicker.querySelectorAll('[data-height]').forEach(b=>b.onclick=()=>{document.querySelector('#art-height').value=Number(b.dataset.height)*100;paintArtHeight();});
const heightInput=document.querySelector('#art-height');
function paintArtHeight(){
 const value=Number(heightInput.value)/100;state.artHeight=value;
 document.querySelector('#art-height-value').textContent=value.toFixed(2)+' ×';
 document.querySelector('#height-joke').textContent=value>1.6?'知识超高，请注意头顶。树高可随时调回。':value>1.2?'楼上同学，麻烦帮忙挂一下星星。':'教材越多，梦想越高。';
 document.querySelector('.world').classList.toggle('tree-overflow',value>1.6);
 world?.setHeight(value);persist();
}
let heightTimer;
heightInput.addEventListener('input',()=>{
 document.querySelector('#art-height-value').textContent=(Number(heightInput.value)/100).toFixed(2)+' ×';
 clearTimeout(heightTimer);heightTimer=setTimeout(paintArtHeight,100);
});
heightInput.addEventListener('change',()=>{clearTimeout(heightTimer);paintArtHeight();});paintArtHeight();

// Put the tree selection directly after accepting the construction commission.
const pickerPage=document.createElement('section');pickerPage.id='tree-selection-page';pickerPage.hidden=true;
pickerPage.innerHTML='<div class="eyebrow">TREE SELECTION · 选择施工方案</div><h2>你想让努力，长成什么样？</h2><p>先挑一棵喜欢的树。教材慢慢搬，星星我们负责挂。</p>';
const pageOptions=treePicker.querySelector('.tree-presets');pickerPage.append(pageOptions);
pickerPage.append(heightControls);
pickerPage.insertAdjacentHTML('beforeend','<button class="primary" id="tree-selection-next">树型选好了，继续登记</button>');
document.querySelector('#identity').before(pickerPage);
const claimNext=document.querySelector('#to-identity');
const continueIdentity=claimNext.onclick;
claimNext.onclick=()=>{
 document.querySelector('#claim').hidden=true;
 pickerPage.hidden=false;
 document.body.classList.remove('at-claim');
 document.querySelector('#journey-progress').textContent='选择你的圣诞树';
 window.scrollTo({top:0,behavior:'smooth'});
};
document.querySelector('#tree-selection-next').onclick=()=>{pickerPage.hidden=true;continueIdentity();};
document.addEventListener('medxmas:journey-step',()=>{pickerPage.hidden=true;});
// The scene shortcut opens the same options after the initial selection.
chooseTree.onclick=()=>{
 if(!treePicker.querySelector('.tree-presets')){
  treePicker.insertBefore(pageOptions,treePicker.querySelector('#confirm-tree'));
  treePicker.insertBefore(heightControls,treePicker.querySelector('#confirm-tree'));
 }
 treePicker.showModal();
};
const initialClaimHandler=claimNext.onclick;
claimNext.onclick=()=>{
 pickerPage.insertBefore(pageOptions,document.querySelector('#tree-selection-next'));
 pickerPage.insertBefore(heightControls,document.querySelector('#tree-selection-next'));
 initialClaimHandler();
};
pageOptions.querySelectorAll('[data-height]').forEach(button=>button.addEventListener('click',()=>{
 pageOptions.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
}));

// Bind the live option nodes directly so moving them between page and dialog is safe.
function syncTreeChoice(){
 const v=Number(heightInput.value)/100;
 pageOptions.querySelectorAll('[data-height]').forEach(b=>{
  const active=Math.abs(Number(b.dataset.height)-v)<.025;
  b.setAttribute('aria-pressed',String(active));b.classList.toggle('selected',active);
 });
 chooseTree.textContent='树型 / 高度 '+v.toFixed(2)+' ×';
}
pageOptions.querySelectorAll('[data-height]').forEach(button=>{
 button.type='button';
 button.onclick=event=>{
  event.preventDefault();event.stopPropagation();
  heightInput.value=String(Math.round(Number(button.dataset.height)*100));
  paintArtHeight();syncTreeChoice();
  toast('已选择：'+button.firstChild.textContent.trim());
 };
});
heightInput.addEventListener('input',syncTreeChoice);syncTreeChoice();
const showTreeSelection=claimNext.onclick;
claimNext.onclick=()=>{
 showTreeSelection();
 document.body.dataset.step='2';
 document.body.classList.add('choosing-tree');
 document.querySelector('.content').scrollTo({top:0});
 syncTreeChoice();
};
document.querySelector('#tree-selection-next').onclick=()=>{
 document.body.classList.remove('choosing-tree');pickerPage.hidden=true;continueIdentity();
};
document.addEventListener('medxmas:journey-step',()=>document.body.classList.remove('choosing-tree'));

// Original sparse bell arrangement: no historical recording hiss or layered vocals.
let musicContext,musicGain,musicTimer,musicRunning=false;
const musicLevel=3;
function scheduleBells(){
 if(!musicRunning)return;
 const melody=[0,4,7,12,7,4,2,5,9,14,9,5,4,7,11,16,11,7,2,5,9,7,4,0];
 const base=musicContext.currentTime+.08;
 melody.forEach((note,i)=>{
  const osc=musicContext.createOscillator(),envelope=musicContext.createGain();
  osc.type='sine';osc.frequency.value=261.6256*Math.pow(2,note/12);
  envelope.gain.setValueAtTime(0,base+i*.8);
  envelope.gain.linearRampToValueAtTime(.13,base+i*.8+.025);
  envelope.gain.exponentialRampToValueAtTime(.0001,base+i*.8+1.6);
  osc.connect(envelope);envelope.connect(musicGain);osc.start(base+i*.8);osc.stop(base+i*.8+1.65);
 });
 musicTimer=setTimeout(scheduleBells,melody.length*800);
}
const christmasAudio={
 muted:false,
 get paused(){return !musicRunning},
 async play(){
  if(!musicContext){musicContext=new (window.AudioContext||window.webkitAudioContext)();musicGain=musicContext.createGain();musicGain.connect(musicContext.destination);}
  await musicContext.resume();
  musicGain.gain.setTargetAtTime(this.muted?0:musicLevel,musicContext.currentTime,.15);
  if(!musicRunning){musicRunning=true;scheduleBells();}
 },
 pause(){musicRunning=false;clearTimeout(musicTimer);if(musicGain)musicGain.gain.setTargetAtTime(0,musicContext.currentTime,.12)},
 addEventListener(){}
};
Object.defineProperty(christmasAudio,'muted',{get(){return this._muted||false},set(value){this._muted=value;if(musicGain)musicGain.gain.setTargetAtTime(value?0:musicLevel,musicContext.currentTime,.12)}});
const musicToggle=document.createElement('button');musicToggle.className='music-toggle';musicToggle.type='button';
musicToggle.textContent='♫';musicToggle.title='开启背景音乐';musicToggle.setAttribute('aria-label','开启圣诞背景音乐');musicToggle.setAttribute('aria-pressed','false');document.body.append(musicToggle);
function musicLabel(){const playing=!christmasAudio.paused;musicToggle.textContent=playing?'♫':'♪';musicToggle.title=playing?'关闭背景音乐':'开启背景音乐';musicToggle.setAttribute('aria-pressed',String(playing));musicToggle.setAttribute('aria-label',playing?'关闭圣诞背景音乐':'开启圣诞背景音乐');}
async function startMusic(){if(musicToggle.dataset.disabled==='true')return;try{await christmasAudio.play();}catch{toast('点右上角开启音乐');}musicLabel();}
musicToggle.onclick=()=>{if(christmasAudio.paused){musicToggle.dataset.disabled='false';startMusic();}else{musicToggle.dataset.disabled='true';christmasAudio.pause();musicLabel();}};
// Music is enabled only by the explicit opening choice, never by later scenes.
christmasAudio.addEventListener('error',()=>{musicToggle.textContent='♪';musicToggle.title='音乐暂不可用，点击重试';});

const musicChoice=document.createElement('label');musicChoice.className='intro-music-choice';
musicChoice.innerHTML='<span aria-hidden="true">♫</span><input id="intro-music" type="checkbox" checked><span>伴着圣诞音乐出发</span>';
const startJourney=document.querySelector('#start-journey');startJourney.before(musicChoice);
musicToggle.hidden=true;
let musicPending=false;
startJourney.addEventListener('click',()=>{
 const enabled=document.querySelector('#intro-music').checked;
 musicToggle.dataset.disabled=String(!enabled);musicPending=enabled;
 if(enabled){
  // Unlock playback during the user gesture; keep the opening screen silent.
  christmasAudio.muted=true;
  christmasAudio.play().then(()=>{if(!musicPending)christmasAudio.muted=false;musicLabel();}).catch(()=>{musicLabel();});
 }else{christmasAudio.pause();musicLabel();}
});
document.addEventListener('medxmas:journey-step',event=>{
 const intro=event.detail.step===0;musicToggle.hidden=intro;
 if(!intro&&musicPending){musicPending=false;christmasAudio.muted=false;musicLabel();}
 if(intro){christmasAudio.pause();musicLabel();}
});


const decorateAction=claimNext.onclick;
claimNext.onclick=()=>{
 const section=document.querySelector('#claim');
 const dialogue=section.querySelector('.npc-line');
 const line=dialogue.querySelector('p span');
 const hint=dialogue.querySelector('.dialogue-next');
 claimNext.hidden=true;
 section.querySelector('.claim-tree-panel').hidden=true;
 const sentence='那祝你圣诞快乐，期末快乐。';
 let index=0,ready=false;
 line.textContent='';if(hint)hint.textContent='';
 world?.spin(.12);
 const timer=setInterval(()=>{
  line.textContent=sentence.slice(0,++index);
  if(index>=sentence.length){clearInterval(timer);ready=true;if(hint)hint.textContent='轻点屏幕，带着祝福出发 ▾';}
 },80);
 // Replace the previous dialogue listener only after its current click has finished.
 setTimeout(()=>{
  const advance=e=>{
   if(e.target.closest('input,select,a,.music-toggle'))return;
   if(!ready){clearInterval(timer);line.textContent=sentence;ready=true;if(hint)hint.textContent='轻点屏幕，带着祝福出发 ▾';return;}
   document.removeEventListener('click',advance);decorateAction();
  };
  document.addEventListener('click',advance);
 },0);
};
const tourButton=document.createElement('button');tourButton.type='button';tourButton.textContent='↑ 巡视我的圣诞树';document.querySelector('.tools').append(tourButton);
tourButton.onclick=()=>world?.tour?.();
document.addEventListener('medxmas:journey-step',e=>{if(e.detail.step===7&&(world?.getInfo().artHeight||0)>9)world?.tour?.();});
