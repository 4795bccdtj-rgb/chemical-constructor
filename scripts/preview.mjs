// Package the current named-export modules into one portable HTML snapshot.
// This does not change or deploy the GitHub Pages sources and never evaluates
// source as strings. Each module has its own closure and explicit exports.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sources={},ordered=[];
async function visit(name){
  if(sources[name])return;
  const source=await readFile(path.join(root,name),'utf8');sources[name]=source;
  for(const m of source.matchAll(/from\s*['"]\.\/([^'"]+)['"]/g))await visit(m[1]);
  ordered.push(name);
}
await visit('app.js');
const bundled=ordered.map(name=>{
  const exported=[...sources[name].matchAll(/export\s+(?:const|let|function)\s+(\w+)/g)].map(m=>m[1]);
  const body=sources[name].replace(/import\s*{([^}]+)}\s*from\s*['"]\.\/([^'"]+)['"];?/g,(_,names,dependency)=>`const {${names.replace(/\s+as\s+/g,':')}}=__chem[${JSON.stringify(dependency)}];`).replace(/export\s+(?=(?:const|let|function)\b)/g,'');
  if(/\bimport\s*(?:\(|{|['"])/.test(body)||/\bexport\s/.test(body))throw Error(`Unsupported module syntax in ${name}`);
  return `__chem[${JSON.stringify(name)}]=(()=>{\n${body}\nreturn {${exported.join(',')}};})();`;
}).join('\n');
const script=`(()=>{'use strict';const __chem={};\n${bundled}\n})();`.replace(/<\/script/gi,'<\\/script');
const css=await readFile(path.join(root,'style.css'),'utf8');
let html=await readFile(path.join(root,'index.html'),'utf8');
html=html.replace('<link rel="stylesheet" href="style.css">',`<style>${css}</style>`).replace('<script type="module" src="app.js"></script>',`<script>${script}</script>`);
const target=path.resolve(process.argv[2]||'/tmp/chemical-constructor-preview.html');await mkdir(path.dirname(target),{recursive:true});await writeFile(target,html);console.log(target);
