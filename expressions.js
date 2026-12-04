import { E } from './elements.js';

// A bounded recursive-descent parser. No code evaluation or implicit multiplication.
export function expression(source, symbolic = false) {
  const text = String(source ?? '').replaceAll(',', '.').replace(/[×·хx]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/100\s*%/g, '100');
  if (!text.trim() || text.length > 1200) throw Error('Составь выражение длиной до 1200 символов.');
  const tokens = text.match(/\d+(?:\.\d+)?|Ar|Mr|N|M|[()+*/-]|\S/g) || [];
  let at = 0, depth = 0;
  function atom() {
    if (++depth > 100) throw Error('Слишком много вложенных скобок.');
    const t = tokens[at++]; let node;
    if (t === '(') { node = sum(); if (tokens[at++] !== ')') throw Error('Проверь скобки.'); }
    else if (/^\d+(?:\.\d+)?$/.test(t || '')) node = { type: 'number', value: Number(t) };
    else if (symbolic && ['Ar','Mr','N','M'].includes(t)) node = { type: 'symbol', name: t };
    else throw Error('Используй числа, допустимые обозначения, операции и скобки.');
    depth--; return node;
  }
  function product() { let n = atom(); while (['*','/'].includes(tokens[at])) { const op = tokens[at++]; n = { type: op, left: n, right: atom() }; } return n; }
  function sum() { let n = product(); while (['+','-'].includes(tokens[at])) { const op = tokens[at++]; n = { type: op, left: n, right: product() }; } return n; }
  const ast = sum(); if (at !== tokens.length) throw Error('Проверь запись выражения и знаки операций.'); return ast;
}
export function evaluate(n) {
  if (n.type === 'number') return n.value;
  const a = evaluate(n.left), b = evaluate(n.right);
  const v = n.type === '+' ? a+b : n.type === '-' ? a-b : n.type === '*' ? a*b : a/b;
  if (!Number.isFinite(v)) throw Error('Деление на ноль или слишком большое число.'); return v;
}
const close = (a,b) => Math.abs(a-b) < 1e-8;

// Each witness records which atoms an expression accounts for. Equal numerical
// masses can have multiple witnesses; only an exact composition is accepted.
export function massMeaning(ast, counts, { contributions = false, total = false } = {}) {
  const symbols = Object.keys(counts), limit = symbols.map(s => counts[s]);
  const zero = () => symbols.map(() => 0);
  function bounded(v) { return v.every((n,i) => n >= 0 && n <= limit[i]); }
  function witnesses(node) {
    let out = [];
    if (node.type === 'number') {
      symbols.forEach((s,i) => {
        if (close(node.value,E[s].mass)) { const v=zero(); v[i]=1; out.push(v); }
        if (contributions && close(node.value,E[s].mass*counts[s])) { const v=zero(); v[i]=counts[s]; out.push(v); }
      });
      if (total && close(node.value,symbols.reduce((n,s)=>n+E[s].mass*counts[s],0))) out.push([...limit]);
    } else if (node.type === '+') {
      const a=witnesses(node.left), b=witnesses(node.right);
      for (const x of a) for (const y of b) { const v=x.map((n,i)=>n+y[i]); if(bounded(v)) out.push(v); }
    } else if (node.type === '*') {
      for (const [scalar,body] of [[node.left,node.right],[node.right,node.left]]) {
        if (scalar.type==='number' && Number.isInteger(scalar.value) && scalar.value>=1 && scalar.value<=300)
          out.push(...witnesses(body).map(v=>v.map(n=>n*scalar.value)).filter(bounded));
      }
    }
    const unique=[...new Map(out.map(v=>[v.join(','),v])).values()];
    if(unique.length>4000) throw Error('Упрости выражение, сохранив смысл вычисления.');
    return unique;
  }
  return witnesses(ast).some(v=>v.every((n,i)=>n===limit[i]));
}
function factors(ast, sign=1, out={up:[],down:[]}) {
  if(ast.type==='*' || ast.type==='/') { factors(ast.left,sign,out); factors(ast.right,ast.type==='/'?-sign:sign,out); }
  else out[sign===1?'up':'down'].push(ast);
  return out;
}
function multiply(nodes) { return nodes.reduce((a,b)=>a?{type:'*',left:a,right:b}:b,null); }
export function symbolicMeaning(ast) {
  const f=factors(ast), powers={Ar:0,N:0,Mr:0,M:0}; let k=1;
  for(const [side,sign] of [['up',1],['down',-1]]) for(const n of f[side]) {
    if(n.type==='symbol') powers[n.name]+=sign;
    else if(n.type==='number' && n.value===100) k*=sign===1?100:.01;
    else return 'formula';
  }
  const signature = Object.values(powers).join(',');
  if(!['1,1,-1,0','0,0,-1,1'].includes(signature)) {
    if(['-1,-1,1,0','0,0,1,-1'].includes(signature)) return 'inverted';
    if(powers.Mr!==-1) return 'massConfusion';
    if(powers.Ar===1 && powers.N===0) return 'count';
    return 'formula';
  }
  return close(k,100)?null:'percent';
}
export function fractionMeaning(ast, counts, target) {
  const f=factors(ast); const hundreds=f.up.filter(n=>n.type==='number'&&n.value===100);
  const up=[...f.up];
  if(!hundreds.length) return 'percent';
  up.splice(up.findIndex(n=>n.type==='number'&&n.value===100),1);
  if(!up.length || !f.down.length) return 'formula';
  const numerator=multiply(up), denominator=multiply(f.down), part={[target]:counts[target]};
  if(massMeaning(numerator,part,{contributions:true}) && massMeaning(denominator,counts,{contributions:true,total:true})) return null;
  if(massMeaning(denominator,part,{contributions:true}) && massMeaning(numerator,counts,{contributions:true,total:true})) return 'inverted';
  if(!massMeaning(denominator,counts,{contributions:true,total:true})) return 'massConfusion';
  return 'contribution';
}
