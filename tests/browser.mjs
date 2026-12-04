import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {parse} from '../parser.js';
import {E} from '../elements.js';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
const out=process.env.TEST_OUTPUT||'/tmp/chemical-constructor-checks';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],timeout:20000});
const failures=[];const key='chem-constructor-v1';
async function state(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)}
async function stage(page,n){assert.equal((await state(page)).active.tasks[0].stage,n)}
async function fill(page,k,v){await page.locator(`[data-answer="${k}"]`).fill(String(v))}
async function check(page){await page.locator('#check').click()}
async function assertFractionTask(page,formula,target){
  const title=page.locator('.task-title h2');
  const name=target==='Cl'?'хлора':'кислорода';
  assert.equal(await title.textContent(),`Вычисли массовую долю ${name} (${target}) в веществе ${formula}`);
  assert.equal(await page.locator('.fraction-goal').textContent(),`ω(${target}) = ? %`);
  const background=await title.locator('.target-element').evaluate(e=>getComputedStyle(e).backgroundColor);
  const expected=await page.evaluate(color=>{const el=document.createElement('span');el.style.backgroundColor=color;document.body.append(el);const result=getComputedStyle(el).backgroundColor;el.remove();return result},E[target].color);
  assert.equal(background,expected);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'условие помещается на экране');
}
async function run(formula,help,viewport,topic='fraction'){
  const context=await browser.newContext({viewport,acceptDownloads:true});const page=await context.newPage();
  page.on('pageerror',e=>failures.push(e.message));const errors=[];page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
  const config={level:formula.includes('(')?4:1,count:1,formulas:[formula],stages:[1,2,3,4],hints:help!=='independent',help,topic};
  await page.goto(base+(base.endsWith('.html')?'':'/')+'#training='+encodeURIComponent(JSON.stringify(config)));
  const p=parse(formula),target=formula==='NaCl'?'Cl':'O';const i=Object.keys(p.counts).indexOf(target);await page.evaluate(v=>Math.random=()=>v,(i+.2)/Object.keys(p.counts).length);
  await page.locator('[name=name]').fill('Проверка — Анна');await page.locator('#start .primary').click();await stage(page,1);
  // Existing drag/drop interaction, followed by removal.
  const source=page.locator('[data-add]').first();if(viewport.width>=600)await source.dragTo(page.locator('#board'));else await source.click();assert.equal((await state(page)).active.tasks[0].parts.length,1);await page.locator('[data-remove]').first().click();
  if(formula==='Ca(OH)2'||formula==='Al2(SO4)3'){
    const baseEl=formula==='Ca(OH)2'?'Ca':'Al';for(let j=0;j<p.counts[baseEl];j++)await page.locator(`[data-add=${baseEl}]`).click();
    await page.locator('#groupmode').check();for(const s of formula==='Ca(OH)2'?['O','H']:['S','O','O','O','O'])await page.locator(`[data-add=${s}]`).click();
    const copies=formula==='Ca(OH)2'?2:3;await page.locator('#placegroup').click();for(let j=1;j<copies;j++)await page.locator('[data-copygroup]').first().click();
    await page.locator('[data-expand]').first().click();
  }else for(const [s,n] of Object.entries(p.counts))for(let j=0;j<n;j++)await page.locator(`[data-add=${s}]`).click();
  await check(page);await stage(page,2);
  assert.equal(await page.locator('[data-element]').count(),118);assert.equal(await page.locator('.short-table thead th[scope=colgroup]').count(),8);
  if(viewport.width<600){await page.locator('#table-zoom').fill('1.7');await page.locator('#table-zoom').dispatchEvent('input');assert.ok(await page.locator('.table-scroll').evaluate(e=>e.scrollWidth>e.clientWidth));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  await page.locator('[data-element=Cl]').click();assert.ok((await page.locator('#element-info').textContent()).includes('35,5'));
  for(const s of Object.keys(p.counts))await fill(page,s,E[s].mass);
  await check(page);await stage(page,3);
  for(const s of Object.keys(p.counts)){assert.equal(await page.locator(`[data-answer="${s}Expr"]`).inputValue(),'');assert.equal(await page.locator(`[data-answer="${s}"]`).inputValue(),'')}
  // Inputs survive opening/closing references and reload/resume.
  const first=Object.keys(p.counts)[0];await fill(page,first+'Expr',`${E[first].mass}*${p.counts[first]}`);await page.locator('.periodic summary').click();await page.reload();await page.locator('#resume').click();assert.equal(await page.locator(`[data-answer="${first}Expr"]`).inputValue(),`${E[first].mass}*${p.counts[first]}`);
  for(const [s,n]of Object.entries(p.counts)){await fill(page,s+'Expr',Array(n).fill(E[s].mass).join('+'));await fill(page,s,E[s].mass*n)}
  if(formula==='H2SO4'){await fill(page,first,1);await check(page);await stage(page,3);assert.ok((await page.locator('#feedback').textContent()).includes('арифметический'));await fill(page,first,E[first].mass*p.counts[first])}
  await check(page);await stage(page,4);assert.equal(await page.locator('[data-answer=totalExpr]').inputValue(),'');
  if(formula==='H2SO4'){await fill(page,'totalExpr','100-2');await fill(page,'total',98);await check(page);await stage(page,4);assert.ok((await page.locator('#feedback').textContent()).includes('Выражение'))}
  await fill(page,'totalExpr',Object.entries(p.counts).map(([s,n])=>E[s].mass*n).join('+'));await fill(page,'total',p.mass);await check(page);
  if(topic==='fraction'){
    await stage(page,5);await assertFractionTask(page,formula,target);const t=(await state(page)).active.tasks[0];assert.equal(t.target,target);
    const wrong=t.parts.findIndex(p=>p.s!==target);await page.locator(`[data-select="${wrong}"]`).click();await check(page);await stage(page,5);assert.ok((await page.locator('#feedback').textContent()).includes('элемента'));await page.locator(`[data-select="${wrong}"]`).click();
    for(let j=0;j<t.parts.length;j++)if(t.parts[j].s===target)await page.locator(`[data-select="${j}"]`).click();
    await check(page);await stage(page,6);await assertFractionTask(page,formula,target);
    const glossary=page.locator('.notation-reference');
    const hintsBefore=(await state(page)).active.tasks[0].hints;
    await glossary.scrollIntoViewIfNeeded();assert.equal(await glossary.isVisible(),true);
    assert.equal(await glossary.locator('h3').textContent(),'Что означают обозначения?');
    assert.deepEqual(await glossary.locator('dt').allTextContents(),['Ar','Mr','N','ω']);
    assert.ok(!(await glossary.textContent()).includes('числитель'));assert.ok(!(await glossary.textContent()).includes('знаменатель'));
    assert.deepEqual((await state(page)).active.tasks[0].hints,hintsBefore,'справочник не считается подсказкой');
    if(help==='learning'){
      for(const region of ['numerator','denominator','suffix'])assert.equal(await page.locator(`[data-fraction=${region}]`).inputValue(),'');
      const fraction=await page.locator('.fraction-frame').boundingBox(),tail=await page.locator('[data-fraction=suffix]').boundingBox();
      assert.ok(tail.x>=fraction.x+fraction.width,'внешняя часть справа от дроби');assert.ok(tail.y>=fraction.y&&tail.y+tail.height<=fraction.y+fraction.height,'дробь сохраняет вертикальную структуру');
      await page.locator('[data-fraction=numerator]').click();
      if(viewport.width>=600)await page.locator('[data-token=Ar]').dragTo(page.locator('[data-fraction=numerator]'));else await page.locator('[data-token=Ar]').click();
      for(const token of ['×','N'])await page.locator(`[data-token="${token}"]`).click();await page.locator('[data-fraction=denominator]').click();await page.locator('[data-token=Mr]').click();
      await check(page);await stage(page,6);assert.ok((await page.locator('#feedback').textContent()).includes('проценты'));
      await page.locator('[data-fraction=suffix]').click();for(const token of ['×','100%'])await page.locator(`[data-token="${token}"]`).click();
      await page.reload();await page.locator('#resume').click();assert.equal(await page.locator('[data-fraction=suffix]').inputValue(),'×100%');assert.equal(await page.locator('[data-fraction=numerator]').inputValue(),'Ar×N');assert.equal(await page.locator('[data-fraction=denominator]').inputValue(),'Mr');
    }else{
      assert.equal(await page.locator('[data-answer=formula]').inputValue(),'');assert.equal(await page.locator('.formula-preview').isVisible(),false);
      await fill(page,'formula','M/Mr×100%');const preview=page.locator('.formula-preview');assert.equal(await preview.isVisible(),true);
      assert.equal(await preview.locator('.written-numerator').textContent(),'M');assert.equal(await preview.locator('.written-denominator').textContent(),'Mr');assert.ok((await preview.textContent()).endsWith('×100%'));
    }
    assert.deepEqual((await state(page)).active.tasks[0].hints,hintsBefore);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'конструктор и справочник помещаются на экране');
    await page.screenshot({path:`${out}/${formula.replace(/[^\w]/g,'')}-formula-${help}.png`,fullPage:true});
    await check(page);await stage(page,7);await assertFractionTask(page,formula,target);assert.equal(await page.locator('[data-answer=expression]').inputValue(),'');assert.equal(await page.locator('[data-answer=percent]').inputValue(),'');
    await page.screenshot({path:`${out}/${formula.replace(/[^\w]/g,'')}-${help}.png`,fullPage:true});
    const mass=E[target].mass*p.counts[target];await fill(page,'expression',`${mass}/${p.mass}*100`);await fill(page,'percent',String(Math.round(mass/p.mass*1000)/10).replace('.',','));await check(page);
  }
  assert.equal((await state(page)).active.tasks[0].done,true);assert.equal(await page.locator('.mass-bar>div').count(),Object.keys(p.counts).length);
  if(viewport.width<600)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'нет горизонтального переполнения страницы');
  await page.screenshot({path:`${out}/${formula.replace(/[^\w]/g,'')}-result.png`,fullPage:true});await page.locator('#next').click();
  const pdfDownload=page.waitForEvent('download');await page.locator('#pdf').click();const pdf=await pdfDownload;await pdf.saveAs(`${out}/${formula.replace(/[^\w]/g,'')}.pdf`);const bytes=await readFile(`${out}/${formula.replace(/[^\w]/g,'')}.pdf`);assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');
  const csvDownload=page.waitForEvent('download');await page.locator('#csv').click();const csv=await csvDownload;await csv.saveAs(`${out}/${formula.replace(/[^\w]/g,'')}.csv`);const text=await readFile(`${out}/${formula.replace(/[^\w]/g,'')}.csv`,'utf8');assert.ok(text.includes('Проверка — Анна'));assert.ok(text.includes('Выражения и ответы'));if(formula==='H2SO4'){assert.ok(text.includes('100-2'));assert.ok(text.includes('Арифметическая ошибка'))}
  await page.locator('[data-nav=history]').click();await page.locator('[data-history="0"]').click();assert.equal(await page.locator('#pdf').count(),1);
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${formula}, ${help}, ${viewport.width}px, ${topic}`);
}
try{
  await run('H2O','learning',{width:1280,height:900});
  await run('H2SO4','practice',{width:1280,height:900});
  await run('Al2(SO4)3','practice',{width:1280,height:900});
  await run('Ca(OH)2','independent',{width:390,height:844});
  await run('NaCl','learning',{width:390,height:844});
  await run('H2O','practice',{width:390,height:844},'mass');
  // Requested hints only, explicit reveal, self-work restrictions and teacher links.
  const page=await browser.newPage();page.on('pageerror',e=>failures.push(e.message));await page.goto(base);await page.locator('[name=name]').fill('Подсказки');await page.locator('[name=count]').selectOption('1');await page.locator('#start .primary').click();
  await check(page);assert.equal((await state(page)).active.tasks[0].hints.length,0);
  for(let n=1;n<=3;n++){await page.locator('#hint').click();assert.equal((await state(page)).active.tasks[0].hints.length,n);assert.equal((await state(page)).active.tasks[0].revealed,undefined)}
  page.once('dialog',d=>d.dismiss());await page.locator('#hint').click();assert.equal((await state(page)).active.tasks[0].hints.length,3);
  page.once('dialog',d=>d.accept());await page.locator('#hint').click();assert.equal((await state(page)).active.tasks[0].revealed,true);
  await page.locator('[data-nav=teacher]').click();await page.locator('[name=topic]').selectOption('mixed');await page.locator('[name=help]').selectOption('independent');await page.locator('#teacher [name=count]').selectOption('1');await page.locator('#teacher .primary').click();const link=await page.locator('#share-url').inputValue();assert.ok(link.includes('#training='));
  await page.goto(link);page.once('dialog',d=>d.accept());await page.locator('[name=name]').fill('Смешанная');await page.locator('#start .primary').click();assert.equal(await page.locator('#hint').count(),0);assert.equal((await state(page)).active.settings.topic,'mixed');
  assert.deepEqual(failures,[]);console.log('PASS подсказки, раскрытие по запросу, ссылки преподавателя, история, отсутствие pageerror');
}finally{await browser.close()}
