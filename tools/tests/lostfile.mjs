// node tools/tests/lostfile.mjs 'js/fx/shots.js@1@drop js/engine.js@3@503' 'index.html?boot=show' 90 out.png   Starts the game from a server that loses files on purpose (name@times@drop or 503@after how many good ones). Must end with "menu true".
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');import {spawn} from 'child_process';
const [,,rules='',url='index.html?boot=show',secs='60',shot='',mobile='']=process.argv;
const port=9000+Math.random()*900|0,s=spawn('python3',['-I',new URL('flaky.py',import.meta.url).pathname,port,process.cwd(),...rules.split(' ').filter(Boolean)],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(mobile?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}});
const R={},log=[];p.on('request',r=>{const f=new URL(r.url()).pathname.slice(1);(R[f]||=[]).push(r.resourceType()+(r.isNavigationRequest()?'*':''))});p.on('console',m=>{if(/error|warn/.test(m.type())&&!/GPU stall|GL Driver|Canvas2D/.test(m.text()))log.push(m.text().slice(0,200))});p.on('pageerror',e=>log.push('PAGE '+e.message.slice(0,300)));
const t0=Date.now();await p.goto(`http://127.0.0.1:${port}/${url}`);let done='';for(;;){if(Date.now()-t0>secs*1e3){done='time';break}
 const x=await p.evaluate(()=>({bad:document.querySelector('.bt-oops')?.innerText,boot:!!document.getElementById('boot'),menu:!!document.querySelector('.mn-play')})).catch(()=>({boot:1}));if(x.bad){done='SHEET: '+x.bad.replace(/\n+/g,' | ');break}if(!x.boot){done='menu '+x.menu;break}await new Promise(r=>setTimeout(r,100))}
const ms=Date.now()-t0;if(shot){await new Promise(r=>setTimeout(r,3500));await p.screenshot({path:shot})}
console.log(done,ms,'ms; page loads',R['index.html']?.length||R['']?.length,'\n',log.slice(0,12).join('\n '));
const L=await p.evaluate(()=>{const j=i=>JSON.parse(document.getElementById(i)?.textContent||'[]').map(x=>x[0]);return[j('bt-list'),j('bt-more')]}).catch(()=>[[],[]]),nl=Object.keys(R).filter(f=>/\.js$/.test(f)&&!L[0].includes(f)&&!L[1].includes(f));console.log('modules outside of both lists:',nl.join(' '));
await b.close();s.kill();
