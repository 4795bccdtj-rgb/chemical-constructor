import test from 'node:test';
import assert from 'node:assert/strict';
import {parse} from '../parser.js';
import {E,shortRows,series,subgroup} from '../elements.js';
import {banks,legacyBanks,excluded,sequence} from '../bank.js';
import {check} from '../check.js';
import {expression,evaluate,massMeaning,symbolicMeaning} from '../expressions.js';
import {create,submit,stats} from '../game.js';
import {defaults,validate} from '../teacher.js';
import {reportLines,csvText} from '../reports.js';
const controls=[['H2O',18,1,88.9],['H2SO4',98,4,65.3],['Al2(SO4)3',342,12,56.1],['Ca(OH)2',74,2,43.2],['NaCl',58.5,null,60.7]];
function task(formula,target='O'){return{formula,target,parts:[],attempts:[{stage:3,ok:true,values:{}}]};}
for(const [f,mass,n,w] of controls)test(`Контрольный пример ${f}`,()=>{
  const p=parse(f),target=f==='NaCl'?'Cl':'O';assert.equal(p.mass,mass);if(n)assert.equal(p.counts.O,n);
  const t=task(f,target),terms=Object.entries(p.counts).map(([s,c])=>`${c}*${E[s].mass}`).join('+');
  assert.equal(check(t,4,{totalExpr:terms,total:mass}).ok,true);
  assert.equal(check(t,7,{expression:`${E[target].mass}*${p.counts[target]}/${mass}*100`,percent:String(w).replace('.',',')}).ok,true);
  assert.equal(check(t,7,{expression:`${E[target].mass*p.counts[target]}/${mass}*100`,percent:w}).ok,true);
});
test('Различные способы, порядок и скобки в расчёте Mr',()=>{
  const t=task('H2SO4');
  for(const s of ['2+32+64','1×2+32+16×4','16+16+16+16+32+1+1','(64)+(2+32)','4*16+2*1+32','(1+1)+(16+16)*2+32'])assert.equal(check(t,4,{totalExpr:s,total:98}).ok,true,s);
  assert.equal(check(task('H2O'),3,{HExpr:'1+1',H:2,OExpr:'16',O:16}).ok,true);
  assert.equal(check(task('Ca(OH)2'),4,{totalExpr:'40+2*(16+1)',total:74}).ok,true);
});
test('Угаданные значения, неподходящие массы и состав не принимаются',()=>{
  const t=task('H2SO4');
  for(const expr of ['100-2','98','49*2','64+34','32+32+32+2','16*4+32+1','98+0','2+32+64+0'])assert.equal(check(t,4,{totalExpr:expr,total:98}).ok,false,expr);
  assert.equal(check(task('H2O'),3,{HExpr:'2',H:2,OExpr:'16',O:16}).ok,false);
  assert.equal(check({...task('H2SO4'),attempts:[]},4,{totalExpr:'2+32+64',total:98}).ok,false,'неполученные вклады');
});
test('Арифметика, число атомов, доли и округление различаются',()=>{
  assert.equal(check(task('H2O'),3,{HExpr:'1',H:1,OExpr:'16',O:16}).errors[0].code,'count');
  assert.equal(check(task('H2SO4'),4,{totalExpr:'2+32+64',total:97}).errors[0].code,'arithmetic');
  assert.equal(check(task('H2SO4'),7,{expression:'64/98',percent:65.3}).errors[0].code,'percent');
  assert.equal(check(task('H2SO4'),7,{expression:'98/64*100',percent:65.3}).errors[0].code,'inverted');
  assert.equal(check(task('H2SO4'),7,{expression:'64/16*100',percent:65.3}).errors[0].code,'massConfusion');
  assert.equal(check(task('H2SO4'),7,{expression:'16/98*100',percent:65.3}).errors[0].code,'contribution');
  assert.equal(check(task('H2SO4'),7,{expression:'64/98*100',percent:65.31}).errors[0].code,'rounding');
  assert.equal(check(task('H2SO4'),7,{expression:'64/98*100',percent:63.2}).errors[0].code,'arithmetic');
});
test('Буквенные формулы: перестановки, альтернативы, ошибки',()=>{
  for(const s of ['Ar*N/Mr*100%','100*(N*Ar)/Mr','M/Mr*100','100/(Mr/M)','(Ar*100*N)/(Mr)'])assert.equal(symbolicMeaning(expression(s,true)),null,s);
  for(const [s,code] of [['Mr/(Ar*N)*100','inverted'],['Ar/Mr*100','count'],['Ar*N/Mr','percent'],['M/Ar*100','massConfusion'],['M/Mr*100+0','formula']])assert.equal(symbolicMeaning(expression(s,true)),code,s);
});
test('Выделение любых атомов и раскрытые группы',()=>{
  const t=task('Al2(SO4)3');t.parts=Object.entries(parse(t.formula).counts).flatMap(([s,n])=>Array.from({length:n},()=>({s})));
  const oxygen=t.parts.flatMap((p,i)=>p.s==='O'?[i]:[]);
  assert.equal(check(t,5,{selected:oxygen}).ok,true);
  assert.equal(check(t,5,{selected:oxygen.slice(1)}).errors[0].code,'selection');
  assert.equal(check(t,5,{selected:[0,...oxygen]}).errors[0].code,'wrongElement');
  assert.equal(check(t,5,{selected:[]}).ok,false);
  assert.equal(check(t,5,{selected:[-1]}).ok,false);
});
test('Безопасный синтаксис и граничные значения',()=>{
  for(const v of ['','alert(1)','globalThis.process.exit()','1;2','1e3','1/0','(1+2','1**2','1%','-1','1'.repeat(1201),'('.repeat(110)+'1'+')'.repeat(110)])assert.throws(()=>evaluate(expression(v)),undefined,v);
  assert.equal(evaluate(expression('35,5 × 2 + 23')),94);
  assert.equal(evaluate(expression('(8 ÷ 4) + (6 : 3)')),4);
  assert.equal(check(task('C100H200','C'),7,{expression:'12*100/1400*100',percent:85.7}).ok,true);
  assert.equal(check(task('H2O'),7,{expression:'16/18*100*100',percent:88.9}).ok,false);
  for(const f of ['Xx2','H0','H01','H-2','()','Al2(SO4','NaCl)','H301'])assert.throws(()=>parse(f));
  assert.equal(parse('Al₂(SO₄)₃').counts.O,12);
  assert.deepEqual(parse('Ca((OH)2)2').counts,{Ca:1,O:4,H:4});
});
test('Таблица: все 118 элементов ровно один раз, короткая форма и триады',()=>{
  const symbols=[...shortRows.flatMap(r=>r.cells),...series.flatMap(r=>r.cells)].filter(Boolean);
  assert.equal(symbols.length,118);assert.equal(new Set(symbols).size,118);assert.deepEqual([...symbols].sort(),Object.keys(E).sort());
  assert.equal(new Set(shortRows.map(r=>r.period)).size,7);assert.equal(shortRows.length,11);
  for(const [row,triad] of [[3,['Fe','Co','Ni']],[5,['Ru','Rh','Pd']],[7,['Os','Ir','Pt']],[9,['Hs','Mt','Ds']]])assert.deepEqual(shortRows[row].cells.slice(7),triad);
  assert.equal(subgroup(4,4,7),'Б');assert.equal(subgroup(4,5,9),'А');assert.equal(E.Cl.mass,35.5);
  for(const e of Object.values(E)){assert.ok(Number.isFinite(e.mass)&&e.mass>0);assert.ok(e.name)}
});
test('База формул проверена, исходный каталог сохранён',()=>{
  for(const f of banks.flat())assert.ok(parse(f).mass>0,f);
  for(const f of legacyBanks.flat())assert.ok(banks.flat().includes(f)||excluded[f],f);
  assert.equal(new Set(banks[4]).size,banks[4].length);
  assert.equal(sequence({...defaults,count:20,level:1}).length,20);
});
test('Сессии, попытки, смешанные темы, отчёты и отсутствие автоподстановок',()=>{
  const s=create('Иван <ученик>',{...defaults,count:1,formulas:['H2O'],topic:'fraction'}),t=s.tasks[0];t.target='O';
  assert.deepEqual(t.answers,{});assert.deepEqual(t.parts,[]);
  assert.equal(submit(s,{H:1,O:1}).ok,false);assert.equal(t.stage,1);
  assert.equal(submit(s,{H:2,O:1}).ok,true);assert.equal(t.stage,2);
  assert.equal(submit(s,{H:1,O:16}).ok,true);
  assert.equal(submit(s,{HExpr:'1+1',H:2,OExpr:'16',O:16}).ok,true);
  assert.equal(submit(s,{totalExpr:'2+16',total:18}).ok,true);
  t.parts=[{s:'H'},{s:'H'},{s:'O'}];assert.equal(submit(s,{selected:[2]}).ok,true);
  assert.equal(submit(s,{formula:'Ar*N/Mr*100'}).ok,true);
  assert.equal(submit(s,{expression:'16/18*100',percent:88.9}).ok,true);assert.equal(t.done,true);
  t.hints.push({stage:7,level:1,time:new Date().toISOString(),text:'Подсказка'});t.revealed=true;
  const st=stats(s);assert.equal(st.first,0);assert.equal(st.afterErrors,1);assert.equal(st.errors,1);assert.equal(st.withHints,1);assert.equal(st.revealed,1);
  const report=reportLines(s).join('\n'),csv=csvText(s);for(const v of ['Иван','88.9','1+1','Подсказка','после ошибок','раскрытием'])assert.ok((report+csv).includes(v),v);
  assert.ok(csv.startsWith('\ufeff'));assert.ok(csv.includes('Неправильное количество атомов'));
  for(const help of ['learning','practice','independent']){const mix=create('Иван',{...defaults,topic:'mixed',help,count:5,level:4});assert.ok(mix.tasks.some(t=>t.topic==='fraction'));assert.ok(mix.tasks.some(t=>t.topic==='mass'));for(const t of mix.tasks)if(t.target)assert.ok(t.correct[t.target]);if(help==='independent')assert.equal(mix.settings.hints,false);}
  assert.equal(validate({...defaults,topic:'fraction',help:'practice'}).topic,'fraction');assert.throws(()=>validate({...defaults,topic:'wrong'}));
});
