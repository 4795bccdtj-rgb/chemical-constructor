import {sequence} from './bank.js';
import {parse} from './parser.js';
import {check,errorNames} from './check.js';
export const stages=['Собери вещество','Найди атомные массы','Рассчитай вклад','Найди итоговую массу','Выдели атомы элемента','Собери буквенную формулу','Вычисли массовую долю'];
export const modules=[{id:'mass',name:'Относительная молекулярная масса',icon:'Mr',description:'Собери вещество, найди атомные массы и составь своё решение.'},{id:'fraction',name:'Массовая доля элемента',icon:'ω',description:'Узнай, какую часть массы вещества составляет выбранный элемент.'},{id:'mixed',name:'Смешанная тренировка',icon:'Mr + ω',description:'Решай задания по обеим темам в случайном порядке.'}];
export const helpNames={learning:'Обучение',practice:'Тренировка',independent:'Самостоятельная работа'};
export const taskStages=(session,t)=>t.topic==='fraction'?[1,2,3,4,5,6,7]:session.settings.stages.filter(n=>n<=4);
export function create(name,settings){
  settings={topic:'mass',help:'learning',...settings};if(settings.help==='independent')settings.hints=false;
  const tasks=sequence(settings).map(t=>{
    const p=parse(t.formula),topic=settings.topic==='mixed'?(Math.random()<.5?'mass':'fraction'):settings.topic;
    return {...t,topic,target:topic==='fraction'?Object.keys(p.counts)[Math.floor(Math.random()*Object.keys(p.counts).length)]:null,correct:p.counts,status:'не завершено',stage:topic==='fraction'?1:settings.stages[0],parts:[],draft:[],answers:{},selected:[],attempts:[],hints:[],elapsed:0,stageTimes:{},palette:[],done:false};
  });
  if(settings.topic==='mixed' && tasks.length>1 && tasks.every(t=>t.topic===tasks[0].topic)){const t=tasks[Math.floor(Math.random()*tasks.length)];t.topic=t.topic==='mass'?'fraction':'mass';t.target=t.topic==='fraction'?Object.keys(t.correct)[Math.floor(Math.random()*Object.keys(t.correct).length)]:null;t.stage=t.topic==='fraction'?1:settings.stages[0];}
  return{id:crypto.randomUUID(),version:2,name,date:new Date().toISOString(),settings,index:0,finished:false,elapsed:0,tasks};
}
export function submit(session,values){
  const t=session.tasks[session.index],stage=t.stage,result=check(t,stage,values);
  t.attempts.push({time:new Date().toISOString(),stage,values:structuredClone(values),...result});
  if(result.ok){let next=taskStages(session,t).find(s=>s>stage);if(next)t.stage=next;else{t.done=true;t.status='выполнено'}}return result;
}
export const first=t=>t.status==='выполнено'&&t.attempts.every(a=>a.ok)&&!t.hints.length&&!t.revealed;
export function stats(s){const done=s.tasks.filter(t=>t.status==='выполнено');return{done:done.length,first:done.filter(first).length,afterErrors:done.filter(t=>t.attempts.some(a=>!a.ok)).length,withHints:done.filter(t=>t.hints.length).length,revealed:s.tasks.filter(t=>t.revealed).length,wrongAttempts:s.tasks.flatMap(t=>t.attempts).filter(a=>!a.ok).length,errors:s.tasks.flatMap(t=>t.attempts).reduce((n,a)=>n+(a.errors?.length||0),0),hints:s.tasks.reduce((a,t)=>a+t.hints.length,0)}}
export function skills(s){return stages.map((name,i)=>{const ts=s.tasks.filter(t=>t.attempts.some(a=>a.stage===i+1));return{name,total:ts.length,first:ts.filter(t=>t.attempts.find(a=>a.stage===i+1)?.ok).length}})}
export function recommendations(s){const counts={};for(const e of s.tasks.flatMap(t=>t.attempts.flatMap(a=>a.errors)))counts[errorNames[e.code]||e.code]=(counts[errorNames[e.code]||e.code]||0)+1;return Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([name,n])=>`${name}: ${n}. Повторить соответствующий шаг решения и разобрать сохранённые попытки.`)}
