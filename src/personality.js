import questions from './questions.json' with {type:'json'};
export {questions};
export const types=[
 {code:'ATP',english:'Always Taking Pages',name:'永动型医学生',quote:'你的细胞好像永远在线粒体里加班。背完这本，还能顺手帮室友划个重点。',gift:'暖金灯串与知识阶梯'},
 {code:'S60',english:'The Precision Passer',name:'精准及格主义者',quote:'你不是不努力，你只是把努力掰成了刚好够用的形状。六十分是底线，多一分是惊喜。',gift:'60分幸运星与锦鲤挂件'},
 {code:'ICU',english:'Last-Minute Rescuer',name:'考前知识抢救员',quote:'平时心跳平稳，考前一天开始除颤。你和考试之间，永远隔着一个通宵。',gift:'急救小车与除颤仪挂饰'},
 {code:'PDF',english:'The Knowledge Collector',name:'知识标本收藏家',quote:'你的收藏夹比你更努力学习。它们整齐、完整、安静，就是还没进脑子。',gift:'微型资料柜与未读收藏夹'},
 {code:'AI',english:'The Silicon Scholar',name:'硅基医学修炼者',quote:'你负责提问，它负责回答，你们配合得像一支跨物种医疗队。记得自己再看一眼教材。',gift:'小机器人挂件与科技灯球'},
 {code:'CT',english:'The Exam Detective',name:'考点透视专家',quote:'老师咳嗽一声，你就知道这句话要考。别人复习知识，你复习出题人的心。',gift:'考点雷达与放大镜'},
 {code:'REST',english:'Master of Inner Peace',name:'稳态维持大师',quote:'你深知内环境稳态的重要性，所以该睡就睡。毕竟，身体才是陪你上考场的那位。',gift:'咖啡杯与一张「今晚早睡」的假条'},
 {code:'HOPE',english:'The White-Coat Dreamer',name:'白大褂理想主义者',quote:'你吐槽过教材、骂过考试，但看到病人那一刻，还是会把白大褂的扣子扣好。',gift:'红色爱心与白大褂小挂饰'}
];
// 每种人格的理论最高分，直接从题目权重推导，改题时无需手工同步
export const maxima=Object.fromEntries(types.map(type=>[type.code,questions.reduce((n,q)=>n+Math.max(0,...q.options.map(o=>o.weights[type.code]||0)),0)]));
// Each type gets a different number of scoring opportunities. Balance those opportunities
// using the exact score distribution implied by the question weights, not psychological probabilities.
const scoreDistributions=Object.fromEntries(types.map(type=>{let distribution=new Map([[0,1]]);for(const q of questions){const next=new Map();for(const [score,mass] of distribution)for(const o of q.options){const s=score+(o.weights[type.code]||0);next.set(s,(next.get(s)||0)+mass/4)}distribution=next;}return [type.code,distribution]}));
function opportunityAdjusted(code,score){let below=0,equal=0;for(const [s,p] of scoreDistributions[code]){if(s<score)below+=p;else if(s===score)equal=p;}return below+equal/2;}
// Seed each choice separately: changing one answer changes its playful influence,
// while re-rendering or exporting the same run never rerolls its result.
export function scorePersonality(answers,seed=2026){
 const raw=Object.fromEntries(types.map(t=>[t.code,0]));
 answers.forEach((answer,i)=>{
  if(!Number.isInteger(answer)||!questions[i]?.options[answer])return;
  Object.entries(questions[i].options[answer].weights).forEach(([k,v])=>raw[k]+=v);
 });
 function noise(key){
  let x=(seed>>>0)^Math.imul(key+1,0x45d9f3b);
  x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);
  return ((x^(x>>>16))>>>0)/4294967296;
 }
 return types.map((t,i)=>{
  const balanced=opportunityAdjusted(t.code,raw[t.code]);
  let choiceNoise=0,valid=0;
  answers.forEach((answer,q)=>{if(Number.isInteger(answer)&&questions[q]?.options[answer]){
   choiceNoise+=noise((q+1)*131+(answer+1)*29+i*977);valid++;
  }});
  const playful=valid?choiceNoise/valid:.5;
  return {...t,raw:raw[t.code],normalized:raw[t.code]/maxima[t.code],balanced,
   mixed:balanced*.62+playful*.18+noise(i+90001)*.20,tieBreak:noise(i+70001),order:i};
 }).sort((a,b)=>b.mixed-a.mixed||b.tieBreak-a.tieBreak);
}
export function alternatePersonality(ranked){
 const primary=ranked[0];
 // Reveal the strongest answer-based alternative, and always keep it distinct.
 return ranked.filter(t=>t.code!==primary.code)
  .sort((a,b)=>b.balanced-a.balanced||b.tieBreak-a.tieBreak)[0];
}
