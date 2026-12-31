// The real game on a pretended phone (Chromium with touch, notch insets, no element full screen on iPhones, as in Safari). Waits for one of two places, so many agents can share it.
//   node tools/phone.mjs <out-prefix> [--screen iphone|se|max|android|ipad|port] [--url "index.html?auto=Castle&mode=rounds&bots=3"] [--dpr 1] "step" "step" ...
// Steps: menu | play | cards (knocks you out) | results (ends the match) | down:<x>,<y> | to:<x>,<y> | up | shot:<name> | wait:<ms> | tap:<css selector> | tapxy:<x>,<y> | drag:<x>,<y>,<x2>,<y2>,<ms> | hold:<x>,<y>,<ms> | js:<expression> | until:<expression>
// Without --url it starts like a stranger does: page, menu, Play. Example: node tools/phone.mjs /tmp/me/a menu shot:menu tap:.mn-play play shot:play cards wait:2500 shot:cards
import fs from 'fs';import {createRequire} from 'module';const {chromium,devices}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const A=process.argv.slice(2),pre=A.shift(),opt=(n,d)=>{const i=A.indexOf('--'+n);return i<0?d:A.splice(i,2)[1]};
const screen=opt('screen','iphone'),url=opt('url',''),dpr=+opt('dpr',1.5),max=+opt('max',300);
const S={iphone:[852,393,{left:59,right:59,bottom:21}],se:[667,375,{}],max:[932,430,{left:59,right:59,bottom:21}],android:[800,360,{left:32}],ipad:[1180,820,{bottom:20}],port:[393,852,{top:59,bottom:34}]}[screen];
const places=['/tmp/phone.place1','/tmp/phone.place2'];let mine=null;const alive=p=>{try{process.kill(p,0);return true}catch{return false}};
const grab=()=>{for(const f of places){try{fs.writeFileSync(f,String(process.pid),{flag:'wx'});return mine=f}catch{const p=+fs.readFileSync(f,'utf8').trim()||0;if(p&&!alive(p))try{fs.unlinkSync(f)}catch{}}}};
const t0=Date.now();while(!grab())await new Promise(r=>setTimeout(r,1500+Math.random()*1500));const bye=()=>{try{fs.unlinkSync(mine)}catch{}};process.on('exit',bye);process.on('SIGTERM',()=>process.exit(1));process.on('SIGINT',()=>process.exit(1));
const waited=Math.round((Date.now()-t0)/1e3),t1=Date.now(),L=[],kill=setTimeout(()=>{console.log('stopped after '+max+' s');console.log([...new Set(L)].join('\n'));process.exit(1)},max*1e3);
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-blink-features=AutomationControlled']});
const d=devices[screen==='android'?'Pixel 7 landscape':screen==='ipad'?'iPad Pro 11 landscape':'iPhone 15 landscape'],c=await b.newContext({userAgent:d.userAgent,isMobile:true,hasTouch:true,deviceScaleFactor:dpr,viewport:{width:S[0],height:S[1]}}),p=await c.newPage();
p.on('pageerror',e=>L.push('PAGEERROR '+e.message.slice(0,300)));p.on('console',m=>m.type()==='error'&&L.push(m.text().slice(0,240)));p.on('response',r=>r.status()>=400&&L.push(r.status()+' '+r.url()));
const cdp=await c.newCDPSession(p);if(screen!=='android'&&screen!=='ipad')await p.addInitScript(()=>{delete Element.prototype.requestFullscreen;delete Element.prototype.webkitRequestFullscreen});
await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:S[2]}).catch(e=>L.push('inset '+e.message.slice(0,90)));
const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))}),nap=ms=>p.waitForTimeout(ms);
const until=(f,ms=200000)=>p.waitForFunction(f,null,{timeout:ms}).catch(()=>L.push('never came: '+String(f).slice(0,120)));
await p.goto('http://127.0.0.1:8123/'+(url||'index.html'),{waitUntil:'commit'});
for(const s of A.length?A:['menu','shot:menu']){const i=s.indexOf(':'),k=i<0?s:s.slice(0,i),v=i<0?'':s.slice(i+1),n=v.split(',').map(Number);
 try{if(k==='menu'){await until(()=>document.querySelector('#boot.ask')||self.G?.phase==='menu'&&!document.documentElement.hasAttribute('data-boot'));if(await p.$('#boot.ask .bt-press'))await p.tap('.bt-press').catch(()=>{});await until(()=>self.G?.phase==='menu'&&document.querySelector('.mn-play')&&!document.documentElement.hasAttribute('data-boot'));await nap(2500)}
 else if(k==='play'){await until(()=>self.G?.phase==='play'&&!document.documentElement.hasAttribute('data-boot'));await nap(2000)}
 else if(k==='cards')await p.evaluate(async()=>{const C=await import(new URL('js/game/combat.js',location.href));const f=G.actors.find(a=>!a.isMe);for(let i=0;i<9&&G.me.alive;i++){G.me.protect=0;C.damage(G.me,9999,{a:f,def:f.weapon?.def,pos:G.me.pos.clone(),dir:G.camera.position.clone().set(0,0,1)});await new Promise(r=>setTimeout(r,400))}}),await until(()=>G.seats[0].draft?.open||document.querySelector('.dr.open'),60000);
 else if(k==='results')await p.evaluate(async()=>{const C=await import(new URL('js/game/combat.js',location.href));for(let i=0;i<60&&G.phase!=='over';i++){G.me.kos=Math.max(G.me.kos,(G.match?.target||20)-1);const f=G.actors.find(a=>!a.isMe&&a.alive!==false&&!a.dead);if(f&&G.me.alive!==false&&!G.me.dead){f.protect=0;C.damage(f,9999,{a:G.me,def:G.me.weapon?.def,pos:f.pos.clone(),dir:G.camera.position.clone().set(0,0,1)})}await new Promise(r=>setTimeout(r,500))}}),await until(()=>document.querySelector('.rs.in'),90000),await nap(2500);
 else if(k==='shot')await p.screenshot({path:`${pre}-${v}.jpg`,type:'jpeg',quality:88,timeout:90000});
 else if(k==='wait')await nap(n[0]);else if(k==='tap')await p.tap(v,{timeout:15000});else if(k==='tapxy')await p.touchscreen.tap(n[0],n[1]);
 else if(k==='hold'){await touch('touchStart',[[n[0],n[1]]]);await nap(n[2]||500);await touch('touchEnd',[])}
 else if(k==='drag'){await touch('touchStart',[[n[0],n[1]]]);const N=8;for(let j=1;j<=N;j++){await nap((n[4]||400)/N);await touch('touchMove',[[n[0]+(n[2]-n[0])*j/N,n[1]+(n[3]-n[1])*j/N]])}await touch('touchEnd',[])}
 else if(k==='down')await touch('touchStart',[[n[0],n[1]]]);else if(k==='to')await touch('touchMove',[[n[0],n[1]]]);else if(k==='up')await touch('touchEnd',[]);
 else if(k==='js')console.log('js',JSON.stringify(await p.evaluate(v)));else if(k==='until')await until(v,90000);else L.push('unknown step '+s)}catch(e){L.push(s.slice(0,60)+': '+e.message.slice(0,200))}}
console.log(`waited ${waited} s, took ${Math.round((Date.now()-t1)/1e3)} s`);console.log([...new Set(L)].filter(l=>!/GPU stall|swiftshader|GL Driver/i.test(l)).join('\n')||'no errors');clearTimeout(kill);await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(0);
