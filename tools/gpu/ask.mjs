// Runs a line of JavaScript in the page that serve.mjs serves with ?gpu=1.   node tools/gpu/ask.mjs "return G.phase"   or   --file x.js
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),a=process.argv.slice(2),code=a[0]==='--file'?fs.readFileSync(a[1],'utf8'):a.join(' '),key=fs.readFileSync(path.join(root,'.swarm/gpu/key-'+(process.env.PORT||8179)),'utf8');
const q=http.request({host:'127.0.0.1',port:+process.env.PORT||8179,path:'/__ask',method:'POST',headers:{'x-key':key}},r=>{let s='';r.on('data',d=>s+=d);r.on('end',()=>{try{const o=JSON.parse(s);if(o.error){console.error(o.error);process.exit(1)}console.log(typeof o.value==='string'?o.value:JSON.stringify(o.value,null,1))}catch{console.error('no answer',s.slice(0,200));process.exit(1)}})});
q.on('error',e=>{console.error(e.message);process.exit(1)});q.end(code);
