import {expression} from './expressions.js';
import {E,fmt,shortRows,series,groups,subgroup} from './elements.js';
import {parse,formulaHTML,formulaText,molecular} from './parser.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Russian genitive for the element named in the task condition.
function elementGenitive(symbol){
  const name=E[symbol].name.toLocaleLowerCase('ru-RU');
  if(symbol==='Cu')return 'меди';
  if(symbol==='Hg')return 'ртути';
  if(/[йь]$/.test(name))return name.slice(0,-1)+'я';
  if(name.endsWith('а'))return name.slice(0,-1)+'ы';
  if(name.endsWith('о'))return name.slice(0,-1)+'а';
  return name+'а';
}
export function fractionTaskHeading(t){
  const element=E[t.target];
  return `Вычисли массовую долю <span class="target-element" style="--target-color:${element.color};--target-ink:${element.dark?'#fff':'#20304a'}">${esc(elementGenitive(t.target))} (${esc(t.target)})</span> в веществе <span class="task-substance">${formulaHTML(esc(t.formula))}</span>`;
}
const last=(t,n)=>t.attempts.filter(a=>a.stage===n&&a.ok).at(-1)?.values;
export const solutionText=t=>{const p=parse(t.formula),terms=Object.entries(p.counts).map(([s,n])=>`${fmt(E[s].mass)} × ${n}`).join(' + ');return `${molecular(t.formula)?'Mr':'Относительная формульная масса'}(${formulaText(t.formula)}) = ${terms} = ${fmt(p.mass)}${t.target?`; ω(${t.target}) = ${fmt(E[t.target].mass)} × ${p.counts[t.target]} / ${fmt(p.mass)} × 100% = ${fmt(Math.round(E[t.target].mass*p.counts[t.target]/p.mass*1000)/10)}%`:''}`;};
function cell(s,sg=''){const e=E[s];return `<button class="element" style="--tint:${e.color}" data-element="${s}" aria-label="${e.name}, номер ${e.z}, Ar ${fmt(e.mass)}, подгруппа ${sg}"><small>${e.z} <i>${sg}</i></small><b>${s}</b><span>${e.name}</span><strong>${fmt(e.mass)}</strong></button>`;}
export function periodic(t){return `<details class="periodic" ${t.stage===2?'open':''}><summary>Таблица Менделеева <span>Короткая форма · I–VIII · А и Б</span></summary><label class="table-zoom">Масштаб таблицы <input type="range" id="table-zoom" min="1" max="1.7" step="0.1" value="1"></label><div class="table-scroll" tabindex="0" aria-label="Таблица, прокрутка по горизонтали"><table class="short-table"><caption>Периодическая система химических элементов</caption><thead><tr><th>Период</th><th>Ряд</th>${groups.map((g,i)=>`<th colspan="${i===7?3:1}" scope="colgroup">${g}<small>А · Б</small></th>`).join('')}</tr></thead><tbody>${shortRows.map((r,y)=>`<tr>${y===0||shortRows[y-1].period!==r.period?`<th scope="rowgroup" rowspan="${r.period>3?2:1}">${r.period}</th>`:''}<th scope="row">${r.row}</th>${r.cells.map((s,x)=>`<td>${s?cell(s,subgroup(r.period,r.row,x)):''}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="series">${series.map(r=>`<div><b>${r.name}</b><div class="series-elements">${r.cells.map(s=>cell(s,'Б')).join('')}</div></div>`).join('')}</div></div><p id="element-info" class="small">Верхнее число — порядковый номер, нижнее — Ar. В VIII группе Б расположены триады, А — благородные газы. Ce–Lu и Th–Lr вынесены отдельно после La и Ac. Для элементов без стабильных изотопов указано массовое число выбранного изотопа. Значения округлены для школьных расчётов; Ar(Cl) = 35,5.</p></details>`;}
export function learned(t){const c=last(t,1),a=last(t,2),m=last(t,3),total=last(t,4);return `<details class="reference" open><summary>Мои проверенные результаты</summary><div class="reference-grid">${Object.keys(t.correct).map(s=>`<div><b>${s} · ${E[s].name}</b>${c?`<span>Атомов: ${esc(c[s])}</span>`:''}${a?`<span>Ar: ${esc(a[s])}</span>`:''}${m?`<span>Суммарная масса: ${esc(m[s])}</span>`:''}</div>`).join('')}${total?`<div><b>Всё вещество</b><span>Относительная масса: ${esc(total.total)}</span></div>`:''}</div></details>`;}
// Render only the student's own syntactically complete expression.
// A visual fraction does not assign or move any of its operands.
export function symbolicPreview(source){
  if(!String(source||'').trim())return '';
  try{
    const ast=expression(source,true),numbers=String(source).match(/\d+(?:[.,]\d+)?(?:\s*%)?/g)||[];let at=0;
    function render(n,precedence=0){
      if(n.type==='number')return esc(numbers[at++]||n.value);
      if(n.type==='symbol')return n.name==='Ar'?'A<sub>r</sub>':n.name==='Mr'?'M<sub>r</sub>':esc(n.name);
      if(n.type==='/')return `<span class="written-fraction"><span class="written-numerator">${render(n.left)}</span><span class="written-denominator">${render(n.right)}</span></span>`;
      const level=n.type==='*'?2:1,body=`${render(n.left,level)}<span class="written-operator">${n.type==='*'?'×':n.type==='-'?'−':'+'}</span>${render(n.right,n.type==='-'?level+1:level)}`;
      return level<precedence?`(${body})`:body;
    }
    return render(ast);
  }catch{return '';}
}
function notationReference(){return `<aside class="notation-reference" aria-labelledby="notation-title"><h3 id="notation-title">Что означают обозначения?</h3><dl>
  <div><dt>A<sub>r</sub></dt><dd><b>Относительная атомная масса.</b> Характеризует относительную массу одного атома химического элемента.</dd></div>
  <div><dt>M<sub>r</sub></dt><dd><b>Относительная молекулярная масса.</b> Характеризует относительную массу всей молекулы или формульной единицы вещества.</dd></div>
  <div><dt>N</dt><dd><b>Количество атомов</b> данного химического элемента в молекуле или формульной единице вещества.</dd></div>
  <div><dt>ω</dt><dd><b>Массовая доля.</b> Показывает, какую часть общей массы вещества составляет данный химический элемент.</dd></div>
  </dl><p class="small">M — суммарная относительная масса атомов выбранного элемента: масса всех его атомов, учтённых в формуле вещества.</p></aside>`;}
function builder(t,key,label,symbolic=false){const v=t.answers[t.stage]?.[key]||'';return `<div class="expression-builder"><label>${label}<input class="math-input" type="text" autocomplete="off" spellcheck="false" data-answer="${key}" value="${esc(v)}" aria-label="${esc(label)}" maxlength="1200"></label>${symbolic?'<div class="formula-preview" aria-label="Твоя буквенная запись" aria-live="polite" hidden></div>':''}${keys(symbolic)}<p class="small">Нажимай или перетаскивай карточки в поле. Можно печатать, выделять и перемещать текст. ← и → перемещают курсор.</p></div>`;}
function keys(symbolic){const tokens=symbolic?['Ar','N','Mr','M','100%','100','+','−','×','/','(',')']:['7','8','9','4','5','6','1','2','3','0',',','+','−','×','/','(',')'];return `<div class="math-keys">${tokens.map(k=>`<button type="button" draggable="true" data-token="${k}" title="${esc({Ar:'Относительная атомная масса выбранного элемента',N:'Количество атомов выбранного элемента',Mr:'Относительная масса всего вещества',M:'Суммарная относительная масса атомов выбранного элемента'}[k]||k)}">${k==='Ar'?'A<sub>r</sub>':k==='Mr'?'M<sub>r</sub>':k}</button>`).join('')}<button type="button" data-edit="left" aria-label="Курсор влево">←</button><button type="button" data-edit="right" aria-label="Курсор вправо">→</button><button type="button" data-edit="delete">⌫</button><button type="button" data-edit="clear">Очистить</button></div>`;}
function answer(t,key,label){return `<label class="result-input">${label}<input inputmode="decimal" data-answer="${key}" autocomplete="off" value="${esc(t.answers[t.stage]?.[key]??'')}" aria-label="${esc(label)}"></label>`;}
export function calculations(t,brick,help){
  if(t.stage===3)return `${model(t,brick)}${learned(t)}<p>Для каждого элемента составь выражение, показывающее массу всех его атомов. Результат вычисли отдельно.</p>${Object.keys(t.correct).map(s=>`<section class="contribution"><h3>${E[s].name} (${s})</h3>${builder(t,s+'Expr',`Выражение для ${s}`)}${answer(t,s,`Суммарная относительная масса ${s}`)}</section>`).join('')}`;
  if(t.stage===4)return `${model(t,brick)}${learned(t)}<p>Учти вклад каждого элемента и самостоятельно составь выражение для массы всего вещества.</p>${builder(t,'totalExpr','Выражение для общей массы')}${answer(t,'total',molecular(t.formula)?'Итоговое значение Mr':'Итоговая относительная формульная масса')}`;
  if(t.stage===5)return `<p>Выдели все атомы элемента <b>${E[t.target].name} (${t.target})</b>. Повторное нажатие отменяет выбор. Проверка — после нажатия кнопки.</p><div class="assembled selection-board">${t.parts.map((p,i)=>brick(p.s,`data-select="${i}" aria-pressed="${(t.selected||[]).includes(i)}" title="Выделить или снять выделение"`)).join('')}</div><p>Выделено атомов: <b>${t.selected?.length||0}</b></p>`;
  if(t.stage===6){
    const v=t.answers[6]||{};
    const editor=help==='learning'?`<div class="expression-builder"><div class="symbolic-equation"><span class="fraction-equals">ω(${esc(t.target)}) =</span><div class="fraction-frame"><label>Числитель<input class="math-input" data-fraction="numerator" value="${esc(v.numerator)}" aria-label="Буквенный числитель" maxlength="1200"></label><hr><label>Знаменатель<input class="math-input" data-fraction="denominator" value="${esc(v.denominator)}" aria-label="Буквенный знаменатель" maxlength="1200"></label></div><label class="fraction-tail"><span>Справа от дроби</span><input class="math-input" data-fraction="suffix" value="${esc(v.suffix)}" aria-label="Выражение справа от дроби" maxlength="1200"></label></div>${keys(true)}<p class="small">Выбери поле и составь запись самостоятельно. Карточки можно нажимать или перетаскивать; текст можно исправлять с клавиатуры.</p></div>`:builder(t,'formula','Буквенная формула',true);
    return `<p>Собери буквенную формулу массовой доли в процентах. Обозначения относятся к выбранному элементу.</p>${editor}${notationReference()}`;
  }
  if(t.stage===7)return `${learned(t)}<p>Твоя буквенная формула: <b>${esc(last(t,6)?.formula)}</b></p><p>Самостоятельно подставь числа. Ответ запиши в процентах и округли до десятых. Промежуточные значения не округляй.</p>${builder(t,'expression','Числовое выражение массовой доли')}${answer(t,'percent','Ответ, % (до десятых)')}`;
  return '';
}
function model(t,brick){return `<div class="mass-bricks">${t.parts.map(p=>brick(p.s,'disabled')).join('')}</div>`;}
export function solution(t,brick){const p=parse(t.formula),n=Object.values(t.correct).reduce((a,b)=>a+b,0);return `<div class="solution"><p>${esc(solutionText(t))}</p><p>${t.revealed?'Решение раскрыто по запросу. Задание не считается самостоятельным.':'Ты самостоятельно составил выражения и проверил расчёт.'}</p></div><div class="mass-visual">${model(t,brick)}<p class="small">От атомов — к их вкладу в общую массу</p><div class="mass-bar" aria-label="Распределение массы">${Object.entries(t.correct).map(([s,c])=>`<div class="${s===t.target?'target':''}" style="flex:${E[s].mass*c};background:${E[s].color};color:${E[s].dark?'white':'#20304a'}" title="${s}: ${fmt(E[s].mass*c)}">${s}</div>`).join('')}</div><div class="reference-grid">${Object.entries(t.correct).map(([s,c])=>`<div><b>${s}</b><span>Суммарная масса: ${fmt(E[s].mass*c)}</span><span>Доля массы: ${fmt(Math.round(E[s].mass*c/p.mass*1000)/10)}%</span><span>Доля атомов по количеству: ${fmt(Math.round(c/n*1000)/10)}%</span></div>`).join('')}</div>${t.target?`<p>${E[t.target].name} составляет <b>${fmt(Math.round(E[t.target].mass*t.correct[t.target]/p.mass*1000)/10)}%</b> массы вещества. Доля по количеству атомов и доля по массе — разные величины: атомы разных элементов имеют разные массы.</p>`:''}</div>`;}
export function hintText(t,level){
  if(level===4)return solutionText(t);
  if(t.stage>=5)return [
    'Вспомни, что показывает массовая доля химического элемента.',
    'Как связаны масса выбранной части вещества и масса всего вещества? Учти все атомы выбранного элемента.',
    'Общая формула: ω(Э) = Ar(Э) × N(Э) / Mr(вещества) × 100%. Вместо Ar × N можно использовать свой проверенный суммарный вклад.'
  ][level-1];
  const hints={1:['Индекс показывает число атомов. Без индекса атом один.','Индекс после скобок относится к каждому элементу группы.','Сначала посчитай состав одной группы, затем учти число её повторений.'],2:['Найди элемент в таблице Менделеева.','Порядковый номер и относительная атомная масса — разные величины.','В нашей таблице Ar указана в нижней части ячейки элемента.'],3:['Что означает масса одного атома?','Как получить массу нескольких одинаковых атомов?','Можно сложить массы отдельных атомов или умножить Ar на количество атомов.'],4:['Из каких элементов состоит вещество?','Вспомни свои проверенные вклады всех элементов.','Масса всего вещества равна сумме масс всех его атомов.']};
  return hints[t.stage][level-1];
}
