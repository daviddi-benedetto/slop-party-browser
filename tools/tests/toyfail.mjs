// The new cast when things go wrong: files lost on the way, no workers, a silent worker, a store in the browser that never answers. In every case there must be a toy or a plain "no" (then puppet.js keeps the old one), within seconds, and nothing wrong may be kept.
//   node tools/tests/toyfail.mjs [case]        BASE=http://127.0.0.1:8123 (default)
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const base=process.env.BASE||'http://127.0.0.1:8123',only=process.argv[2],T='/js/characters/toy/';
const PAGE=`<!doctype html><meta charset=utf-8><script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/examples/jsm/postprocessing/Pass.js":"/vendor/addons/Pass.js"}}</script>`;
/** name, what to break (count of answers that fail per file), script before the page, what must come out: toys made, kept in the store */
const CASES=[['all well',{},'',2,2],['a table lost twice',{'heads_b.js':2},'',2,2],['a table never comes',{'heads_b.js':1e9},'',0,0],['the worker file lost once',{'worker.js':1},'',2,2],['the worker file never comes',{'worker.js':1e9},'',0,0],
 ['no workers in this browser',{},'delete self.Worker',0,0],['workers forbidden',{},'self.Worker=class{constructor(){throw new Error("forbidden")}}',0,0],
 ['the first worker is silent',{},'{const W=Worker;let n=0;self.Worker=function(...a){if(n++)return new W(...a);return{postMessage(){},terminate(){}}}};{const s=setTimeout;self.setTimeout=(f,t,...a)=>s(f,t===15e3?1500:t,...a)}',2,2],
 ['the store never answers',{},'IDBFactory.prototype.open=()=>({})',2,-1],['no store',{},'IDBFactory.prototype.open=()=>{throw new Error("private")}',2,-1]];
const b=await chromium.launch(),bad=[];for(const[name,lose,pre,made,kept]of CASES){if(only&&!name.includes(only))continue;const c=await b.newContext(),p=await c.newPage(),left={...lose},errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 await c.route('**/*',r=>{const u=new URL(r.request().url()),f=u.pathname.startsWith(T)?u.pathname.slice(T.length):'';if(u.pathname==='/__toys.html')return r.fulfill({contentType:'text/html',body:PAGE});if(left[f]>0){left[f]--;return r.fulfill({status:503,body:''})}return r.continue()});
 await p.addInitScript(pre);await p.goto(base+'/__toys.html?keep=1');const t0=Date.now();
 const r=await p.evaluate(async()=>{const I=await import('/js/characters/toy/index.js'),L=await import('/js/characters/look.js'),long=(p,ms)=>Promise.race([p,new Promise(f=>setTimeout(f,ms,'HANGS'))]);const up=await long(I.begin().then(()=>'open',()=>'shut'),100000);if(up!=='open')return{up,toys:0,kept:0};
  const A=await long(Promise.all([L.defaultOf('duck'),L.PRESETS[1]].map(l=>I.get(l,0xe4402f))),100000);await new Promise(f=>setTimeout(f,600));let kept=-1;try{kept=await long(new Promise(ok=>{const q=indexedDB.open('slop-toys',1);q.onsuccess=()=>{try{const g=q.result.transaction('toys').objectStore('toys').count();g.onsuccess=()=>ok(g.result)}catch{ok(0)}};q.onerror=()=>ok(-1)}),1500)}catch{}if(kept==='HANGS')kept=-1;
  return{up,toys:A==='HANGS'?A:A.filter(Boolean).length,kept}});
 const ok=r.toys===made&&r.kept===kept&&!errs.length;if(!ok)bad.push(name);console.log(ok?'ok  ':'BAD ',name.padEnd(30),'workshop',r.up,'toys',r.toys,'kept',r.kept,((Date.now()-t0)/1000).toFixed(1)+' s',errs.join(' | '));await c.close()}
await b.close();console.log(bad.length?bad.length+' bad':'all good');process.exit(bad.length?1:0);
