import { E } from './elements.js';
import { parse } from './parser.js';
import { expression, evaluate, massMeaning, symbolicMeaning, fractionMeaning } from './expressions.js';
export const numeric = v => /^\s*\d+(?:[.,]\d+)?\s*$/.test(String(v)) ? Number(String(v).replace(',','.')) : NaN;
export const errorNames = {
  multiply:'Ошибка в вычислении суммарной относительной массы атомов элемента',extra:'Ошибка в составе вещества',missing:'Ошибка в составе вещества',implicit:'Неправильное количество атомов',index:'Неправильное количество атомов',count:'Неправильное количество атомов',brackets:'Ошибка при раскрытии скобок',
  atomicNumber:'Неправильно определённая атомная масса',atomicMass:'Неправильно определённая атомная масса',contribution:'Ошибка в вычислении суммарной относительной массы атомов элемента',sum:'Ошибка в вычислении относительной молекулярной массы',
  wrongElement:'Выбран неправильный химический элемент',selection:'Выбраны не все необходимые атомы',massConfusion:'Перепутаны атомная и молекулярная массы',inverted:'Перепутаны числитель и знаменатель',formula:'Неправильно составлена формула',percent:'Не выполнен перевод в проценты',arithmetic:'Арифметическая ошибка',rounding:'Ошибка округления',syntax:'Неправильно составлено выражение'
};
const messages = {
  count:'Проверь, учёл ли ты количество атомов этого элемента в веществе.',
  contribution:'Проверь массу одного атома и количество атомов выбранного элемента.',
  sum:'Выражение должно учитывать массы всех атомов вещества. Используй атомные массы или собственные проверенные вклады.',
  massConfusion:'Проверь, где нужна масса одного атома, а где — масса всей формульной единицы.',
  inverted:'Вспомни, какая масса является частью, а какая — целым. Проверь числитель и знаменатель.',
  formula:'Проверь смысл выбранных обозначений и математических операций.',percent:'Проверь перевод доли в проценты.',
  arithmetic:'Выражение составлено верно. Проверь арифметический результат.',rounding:'Округли итоговый ответ до десятых долей процента, не округляя промежуточные значения.'
};
export function check(task, stage, values) {
  const p=parse(task.formula), errors=[], fields={};
  const fail=(element,code,message=messages[code])=>{errors.push({element,code,message});fields[element]=false;};
  if(stage===5) {
    const chosen=values.selected;
    if(!Array.isArray(chosen) || chosen.some(i=>!Number.isInteger(i)||!task.parts[i]||task.parts[i].s!==task.target)) fail('selected','wrongElement','Выбери атомы указанного в задании элемента. Можно отменить выбор повторным нажатием.');
    else if(new Set(chosen).size!==chosen.length||new Set(chosen).size!==p.counts[task.target]) fail('selected','selection','Проверь, все ли атомы нужного элемента выделены, в том числе внутри повторяющихся групп.');
  } else if(stage===6) {
    try {const code=symbolicMeaning(expression(values.formula,true));if(code)fail('formula',code);else fields.formula=true;} catch(e){fail('formula','syntax',e.message);}
  } else if(stage===7) {
    try {
      const ast=expression(values.expression), code=fractionMeaning(ast,p.counts,task.target);
      if(code) fail('expression',code); else {
        fields.expression=true;
        const answer=numeric(values.percent), exact=evaluate(ast), rounded=Math.round((exact+Number.EPSILON)*10)/10;
        if(answer===rounded)fields.percent=true;
        else fail('percent',Number.isFinite(answer)&&Math.abs(answer-exact)<.11?'rounding':'arithmetic');
      }
    }catch(e){fail('expression','syntax',e.message);}
  } else if(stage===3 || stage===4) {
    const keys=stage===3?Object.keys(p.counts):['total'];
    for(const key of keys) {
      const counts=stage===3?{[key]:p.counts[key]}:p.counts;
      try {
        const ast=expression(values[key+'Expr']);
        const earned=stage===4 && task.attempts?.some(a=>a.stage===3&&a.ok);
        if(!massMeaning(ast,counts,{contributions:earned})) {
          let code=stage===4?'sum':'contribution';
          if(stage===3 && massMeaning(ast,{[key]:1}) && p.counts[key]>1)code='count';
          fail(key,code);continue;
        }
        fields[key+'Expr']=true;
        if(numeric(values[key])!==evaluate(ast)) fail(key,'arithmetic');else fields[key]=true;
      }catch(e){fail(key,'syntax',e.message);}
    }
  } else {
    const expected=stage===1?p.counts:Object.fromEntries(Object.keys(p.counts).map(s=>[s,E[s].mass]));
    for(const s of new Set([...Object.keys(expected),...Object.keys(values)])) {
      const n=numeric(values[s]??0); if(n===expected[s]){fields[s]=true;continue;}
      if(stage===2)fail(s,n===E[s]?.z?'atomicNumber':'atomicMass',`Проверь Ar(${s}) в таблице: относительная атомная масса отличается от порядкового номера.`);
      else if(!expected[s])fail(s,'extra',`В формуле нет элемента ${s}. Проверь набор деталей.`);
      else if(!n)fail(s,expected[s]===1?'implicit':'missing',`Проверь, представлен ли элемент ${s}. Отсутствие индекса означает один атом.`);
      else if(task.formula.includes('('))fail(s,'brackets',`Проверь количество ${s}: индекс после скобок относится ко всей группе.`);
      else fail(s,'count',`Проверь количество атомов ${s}.`);
    }
  }
  return {ok:errors.length===0,fields,errors};
}
