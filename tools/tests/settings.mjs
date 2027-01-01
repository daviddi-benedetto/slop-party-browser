// Settings, full screen and the pause key, with the real js/input.js, js/ui/full.js and js/ui/settings.js on an otherwise empty page: no match, no server, under a minute.
//   node tools/tests/settings.mjs            everything      node tools/tests/settings.mjs safari      only that browser (or defaults, clock, size)      OUT=/tmp/x: pictures of the pause menu
// The browsers are imitations of what Safari, Firefox and Chrome do with Escape in full screen (sources: WebKit blog on Safari 26.4, Mozilla bug 700123, developer.chrome.com "better full screen mode"); the real ones need a real Mac or PC.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'),root=path.resolve(import.meta.dirname,'../..'),only=process.argv[2]||'',HOST='http://127.0.0.1:8199/';
const T={html:'text/html',js:'text/javascript',css:'text/css',ttf:'font/ttf',json:'application/json',mp3:'audio/mpeg',png:'image/png',jpg:'image/jpeg'};
const MAP=/<script type="importmap">.*?<\/script>/s.exec(fs.readFileSync(root+'/view.html','utf8'))[0];
const PAGE=`<!doctype html><meta charset=utf8>${MAP}<link rel=stylesheet href="./js/ui/style.css"><style>body{margin:0;background:#4f9fe0}#game{display:block;width:100vw;height:100vh}#go{position:fixed;right:0;top:0;z-index:5}</style><canvas id=game></canvas><button id=go>go</button><div id=ui></div>`;
let bad=0,n=0;const ok=(what,is,want=true)=>{n++;const a=JSON.stringify(is),b=JSON.stringify(want);if(a!==b){bad++;console.log(`  WRONG ${what}: ${a}, wanted ${b}`)}};
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});setTimeout(()=>{console.log('too slow, stopped');process.exit(2)},110e3).unref();
const UA={safari:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15',safari264:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Safari/605.1.15',firefox:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0',firefox151:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:151.0) Gecko/20100101 Firefox/151.0'};
/** A page with the three files in it. kind: whose manners it has; saved: what the last visit left in the browser. */
async function open({kind='chrome',w=1280,h=720,saved,query='',touch=false,zoom}={}){
 const c=await b.newContext({viewport:{width:w,height:h},screen:{width:2560,height:1080},...(UA[kind]?{userAgent:UA[kind]}:{}),...(touch?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();p.on('pageerror',e=>{bad++;console.log('  PAGE ERROR',(e.stack||e).toString().slice(0,400))});
 await p.route(HOST+'**',r=>{const u=new URL(r.request().url());if(u.pathname==='/t.html')return r.fulfill({contentType:'text/html',body:PAGE});const f=path.join(root,decodeURIComponent(u.pathname));fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({contentType:T[f.split('.').pop()]||'application/octet-stream',body:fs.readFileSync(f)}):r.fulfill({status:404,body:''})});
 await p.addInitScript(([kind,saved,zoom])=>{if(saved&&!sessionStorage.seeded){sessionStorage.seeded=1;for(const k in saved)localStorage.setItem('slop.'+k,JSON.stringify(saved[k]))}
  if(zoom){Object.defineProperty(self,'innerWidth',{configurable:true,get:()=>Math.round(outerWidth/zoom)});Object.defineProperty(self,'outerWidth',{configurable:true,get:()=>1280})}
  // who has taken what: the browser's own full screen and mouse, driven by the manners of `kind`
  const D=Document.prototype,E=Element.prototype,exF=D.exitFullscreen,exP=D.exitPointerLock,rqF=E.requestFullscreen,rqP=E.requestPointerLock,S=self.B={log:[],keys:[],lock:false};let hand=-1e9,lost=-1e9,gave=false;
  const old=kind==='safari'||kind==='firefox',mac=/^safari/.test(kind),drop=()=>{if(document.pointerLockElement){lost=performance.now();gave=false;exP.call(document)}};
  Object.defineProperty(navigator,'keyboard',{configurable:true,value:kind==='chrome'?{lock:async k=>{S.keys=k||['all']},unlock(){S.keys=[]},getLayoutMap:async()=>new Map([['KeyP','p']])}:undefined});
  E.requestFullscreen=function(o){S.lock=!old&&kind!=='chrome'&&o?.keyboardLock==='browser';S.log.push('full'+(S.lock?' with Escape':''));if(mac)setTimeout(drop,60);return rqF.call(this,{navigationUI:'hide'})};      // Safari moves the page into another window and drops the mouse on the way
  E.requestPointerLock=function(){const t=performance.now(),fine=gave||t-hand<1000;S.log.push('mouse '+(fine&&t-lost>(gave?0:kind==='chrome'?1250:200)?'yes':'no'));if(S.log.at(-1)==='mouse yes'){const q=rqP.call(this);q?.then?.(()=>S.log.push('got'),e=>S.log.push('refused: '+e.message));return q}return Promise.reject(new DOMException('needs a gesture','NotAllowedError'))};document.addEventListener('pointerlockchange',()=>S.log.push(document.pointerLockElement?'HELD':'GONE'));
  D.exitPointerLock=function(){if(document.pointerLockElement)gave=true;exP.call(document)};
  addEventListener('mousedown',()=>hand=performance.now(),true);
  addEventListener('keydown',e=>{if(e.code!=='Escape'){hand=performance.now();return}const F=document.fullscreenElement,ours=kind==='chrome'?S.keys.includes('Escape'):S.lock;
   if(F&&!ours||kind==='chrome'&&!F&&document.pointerLockElement){e.stopImmediatePropagation();e.preventDefault();drop();if(F)exF.call(document);return}      // taken by the browser, the page never hears of it
   if(mac)drop();if(F&&kind==='safari264')setTimeout(()=>{if(!e.defaultPrevented)exF.call(document)})},true)},[kind,saved,zoom]);
 await p.goto(HOST+'t.html'+query);
 await p.evaluate(async()=>{const I=f=>import('./js/'+f),{G,makeActor}=await I('game/state.js'),{bus}=await I('util.js'),{seats}=await I('game/seats.js'),{Input}=await I('input.js'),full=await I('ui/full.js'),set=await I('ui/settings.js'),c=document.getElementById('game');
  const E={canvas:c,n:0,size:[0,0],resize(){this.n++;const o=G.settings,h=c.clientHeight,pr=(+o.resolution?+o.resolution/h:devicePixelRatio)*o.resScale;this._pr=pr;this.size=[Math.floor(c.clientWidth*pr),Math.floor(h*pr)]},get picture(){/* the menu paints in a size of its own */return{size:G.phase==='menu'?[640,360]:this.size,scale:1}}};
  Object.assign(self,{G,bus,full,set,E});G.engine=E;G.input=new Input(c);set.init(document.getElementById('ui'));E.resize();bus.on('settings',()=>E.resize());await(await I('ui/draft.js')).init(document.getElementById('ui'));
  G.mode='practice';G.me=seats[0].actor=makeActor({isMe:true,alive:true});go.onclick=()=>{if(!document.fullscreenElement)return full.setFull(true);go.hidden=true;G.phase='play';bus.emit('levelready',{});G.input.lock()};let t=performance.now();(function f(){const q=performance.now(),dt=(q-t)/1000;t=q;G.time+=dt;G.input.update(dt);set.update(dt);requestAnimationFrame(f)})();
  self.S=()=>{const q=s=>document.querySelector(s),see=e=>!!e&&!e.closest('[hidden]')&&!e.closest('.sp-out');return{paused:!!G.paused,full:!!document.fullscreenElement,mouse:!!document.pointerLockElement,menu:see(q('.st-pause')),click:see(q('.st-click')),say:see(q('.st-say'))?q('.st-say').textContent:'',stay:see([...document.querySelectorAll('.st-pause .sp-btn')].find(b=>/Stay in/.test(b.textContent)))}}});
 const st=()=>p.evaluate(()=>S()),nap=async ms=>{for(let t=0;t<ms;t+=70){await p.mouse.move(1000+t/70%2*14,420);await p.waitForTimeout(70)}};
 return{p,c,st,nap,log:()=>p.evaluate(()=>B.log.splice(0))}}
const PLAY={paused:false,full:true,mouse:true,menu:false,click:false,say:'',stay:false},STOP={paused:true,full:true,mouse:false,menu:true,click:false,say:'',stay:false};

// ---------------------------------------------------------------- 1. the new defaults, and who gets them
if(!only||only==='defaults'){console.log('defaults and saved settings');
 const NEW={fov:90,adaptive:false,frameRate:'display',speedBlur:0,sharpen:1},OLD={fov:85,adaptive:true,frameRate:'60',speedBlur:1,sharpen:.4},pick=s=>Object.fromEntries(Object.keys(NEW).map(k=>[k,s[k]]));
 const a=await open(),r=(o,q=a)=>q.p.evaluate(o=>set.restore(o),o);
 ok('a new player',pick(await r({})),NEW);ok('version is written',(await r({})).v,9);ok('fits itself from version 9 on, unless a quality was picked by hand',await a.p.evaluate(()=>[{},{v:8,quality:'high',autoQuality:false},{v:8,quality:'ultra',autoQuality:false},{v:8,quality:'custom',ao:'off',autoQuality:false},{v:9,quality:'high',autoQuality:false}].map(o=>set.restore(o).autoQuality)),[true,true,false,false,false]);
 ok('version 5, never touched',pick(await r({...OLD,v:5})),NEW);
 const mine={fov:104,adaptive:true,frameRate:'120',speedBlur:.5,sharpen:0};ok('version 5, everything chosen: only the row that stood on its default moves',pick(await r({...mine,v:5})),{...mine,adaptive:false});
 ok('version 5, two rows chosen',pick(await r({...OLD,fov:110,sharpen:.75,v:5})),{...NEW,fov:110,sharpen:.75});
 ok('version 6: whoever goes back to the old values keeps them',pick(await r({...OLD,v:6})),{...OLD,adaptive:false});
 ok('version 6, default quality: full sharpness, never softer by itself',await a.p.evaluate(()=>['high','ultra','custom'].map(q=>{const s=set.restore({v:6,quality:q,adaptive:false,adaptiveMin:.6});return[s.adaptive,s.adaptiveMin]})),[[false,.75],[false,.75],[false,.75]]);ok('version 7: full sharpness is the default again, a choice stays',await a.p.evaluate(()=>['high','ultra','custom','low'].map(q=>{const s=set.restore({...set.DEFAULTS,...set.PRESETS[q],...(q==='custom'?{shadows:'low'}:{}),v:7,quality:q,adaptive:true});return[s.quality,s.adaptive,s.resScale]})),[['high',false,1],['ultra',true,1],['custom',true,1],['low',true,.8]]);ok('one way of smoothing',await a.p.evaluate(()=>{const s=set.restore({v:6,quality:'low',aa:'fxaa'});return[s.quality,s.aa]}),['low','smaa']);
 ok('twice changes nothing',await a.p.evaluate(o=>JSON.stringify(set.restore(set.restore(o)))===JSON.stringify(set.restore(o)),{...OLD,fov:97,v:5}));
 ok('version 1 with the 100 degrees of old',pick(await r({fov:100,v:1})),NEW);
 const keep={v:5,quality:'ultra',sens:.8,resolution:'720',shake:.3,rawMouse:false,vignette:0,toggleAim:true};const k=await r(keep);for(const n in keep)if(n!=='v')ok('kept: '+n,k[n],keep[n]);
 ok('nonsense is ignored',pick(await r({v:5,fov:'x',sharpen:null,pauseKey:'KeyW'})),NEW);ok('rude jokes: on for everybody, off stays off, nonsense is on',await a.p.evaluate(()=>[{},{v:6,rude:false},{v:6,rude:'no'}].map(o=>set.restore(o).rude)),[true,false,true]);ok('a pause key that the game needs is refused',(await r({v:6,pauseKey:'KeyW'})).pauseKey,'KeyP');
 await a.c.close();
 const s=await open({saved:{settings:{...OLD,fov:85,outline:'strong',v:5}}});ok('from the browser\'s own memory, as at a real start',await s.p.evaluate(()=>[G.settings.fov,G.settings.adaptive,G.settings.frameRate,G.settings.outline]),[90,false,'display','strong']);
 ok('and written back once',await s.p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('slop.settings'));return[o.v,o.fov,o.sharpen]}),[9,90,1]);await s.c.close();
 const t=await open({query:'?phone=1',w:844,h:390,touch:true}),TEL={fov:90,adaptive:true,frameRate:'60',speedBlur:0,sharpen:.4};ok('phone, new',pick(await r({},t)),TEL);ok('phone, version 5',pick(await r({...OLD,v:5},t)),TEL);ok('phone, 30 pictures chosen',(await r({...OLD,frameRate:'30',v:5},t)).frameRate,'30');await t.c.close()}

// ---------------------------------------------------------------- 2. every refresh of every screen
if(!only||only==='clock'){console.log('frame clock');const a=await open();
 for(const hz of[60,75,120,144])for(const limit of['display','max'])for(const round of[0,1]){const r=await a.p.evaluate(async([hz,limit,round])=>{const{FrameClock}=await import('./js/bench.js'),c=new FrameClock();let shown=0,sum=0,lo=9,hi=0,N=hz*20;for(let i=1;i<=N;i++){const t=1000+i*1000/hz+(Math.sin(i*7.1)*.3),d=c.next(round?Math.round(t):t,limit);if(d>0){shown++;if(i>hz*4){sum+=d;lo=Math.min(lo,d);hi=Math.max(hi,d)}}}return{shown:shown/N,time:sum/16,spread:(hi-lo)*1000}},[hz,limit,round]);      // round: Safari only tells whole milliseconds (and never more than about 75 pictures a second, so 144 is not asked to be even there)
  ok(`${hz} Hz, ${limit}${round?', whole ms':''}: pictures per refresh`,+r.shown.toFixed(3),1);ok(`${hz} Hz, ${limit}${round?', whole ms':''}: time runs true`,Math.abs(r.time-1)<.01);if(!round||hz<144)ok(`${hz} Hz, ${limit}${round?', whole ms':''}: even steps (${r.spread.toFixed(2)} ms apart)`,r.spread<1.1)}
 await a.c.close()}

// ---------------------------------------------------------------- 3. the picture follows the window, and says what it is
if(!only||only==='size'){console.log('resolution');const a=await open({w:1298,h:900}),{p,nap}=a,at=()=>p.evaluate(()=>E.size.join(' x '));
 ok('native in a window',await at(),'1298 x 900');await p.setViewportSize({width:2560,height:1080});await nap(250);ok('native, window grown',await at(),'2560 x 1080');
 await nap(2200);await p.evaluate(()=>{document.getElementById('game').style.width='1920px'});await nap(250);ok('the canvas changed and no resize event came',await at(),'1920 x 1080');await p.evaluate(()=>{document.getElementById('game').style.width=''});await nap(250);
 const rows=(n,c='native',w=16/9)=>p.evaluate(([n,c,w])=>set.sizes(n,c,v=>Math.round(v*w)+' x '+v,Math.round(n*w)+' x '+n),[n,c,w]);
 ok('choices at 1080 lines',(await rows(1080,'native',64/27)).map(r=>r[1]),['Softer, faster (1707 x 720)','Softer, faster (2133 x 900)','Native (2560 x 1080)','Sharper, slower (3413 x 1440)','Sharper, slower (5120 x 2160)']);
 ok('choices at 1440 lines',(await rows(1440)).map(r=>r[0]),['720','900','1080','native','2160']);ok('a fixed choice as tall as the screen has its own words',(await rows(1080,'1080')).map(r=>r[1])[3],'Always 1080 lines (1920 x 1080)');
 ok('why it is soft',await p.evaluate(()=>[set.softer({resolution:'native',resScale:1},1080),set.softer({resolution:'720',resScale:.8},1080,.9).length,set.softer({resolution:'1080',resScale:1},1080)]),[[],3,[]]);
 // the owner's screen: 720 lines picked in a small window, then full screen
 await p.setViewportSize({width:1298,height:900});await p.evaluate(()=>{G.settings.resolution='720';E.resize()});await nap(300);ok('720 lines in a window of 1298 x 900: the "1038x720"',await at(),'1038 x 720');await p.setViewportSize({width:2560,height:1080});await nap(300);ok('the same choice in full screen: the "1706x720"',await at(),'1706 x 720');
 await p.evaluate(()=>set.openSettings('display'));await nap(500);const plate=()=>p.evaluate(()=>[document.querySelector('.st-plate').className.includes('warn'),document.querySelector('.st-plate b').textContent,!!document.querySelector('.st-plate .sp-btn')]);
 ok('the plate warns',await plate(),[true,'The game draws 1706 x 720 of your 2560 x 1080 dots.',true]);await p.click('.st-plate .sp-btn');await nap(700);ok('one press puts it right',await plate(),[false,'Your window has 2560 x 1080 dots. The game draws every one of them.',false]);ok('and the picture is whole',await at(),'2560 x 1080');
 await p.click('.sp-row[data-k=resolution] .sp-row-label');await nap(300);ok('a click on the row only explains it',await p.evaluate(()=>[G.settings.resolution,document.querySelector('.st-tell b').textContent]),['native','Resolution']);
 await p.click('.sp-row[data-k=resolution] .sp-step-btn');await nap(600);ok('its arrow changes it',await p.evaluate(()=>G.settings.resolution),'900');await a.c.close();
 for(const[kind,zoom,want]of[['safari',1.5,1.5],['safari',1.15,1.15],['safari',1,1],['safari',1.32,1],['safari264',1.5,1]]){const z=await open({kind,zoom});ok(`${kind}, page zoom ${zoom}: dots per point`,await z.p.evaluate(()=>+devicePixelRatio.toFixed(3)),want);await z.c.close()}}      // 26.4 counts the zoom in by itself; 1.32 is no step of Safari's: something else narrows the page (a side bar)

// ---------------------------------------------------------------- 4. Escape, P and full screen
for(const kind of['chrome','safari264','firefox151','safari','firefox'])if(!only||only===kind){const T0=Date.now(),a=await open({kind,query:'?mouse=1'}),{p,st,nap}=a,keeps=!/^(safari|firefox)$/.test(kind),mac=kind.startsWith('safari');let extra=0;
 const key=k=>()=>p.keyboard.press(k),hit=t=>()=>p.click(`.st-pause .sp-btn:has-text("${t}")`),plate=()=>p.click('.st-click');
 /** Do it, wait until things are as they should be (3 s at most), and look again a moment later: they must stay so. more: a "Click to play" on the way is allowed and counted. */
 const want=async(name,act,w,more)=>{await act();let s,b=JSON.stringify(w);for(let t=Date.now();Date.now()-t<3000;){await nap(120);s=await st();if(JSON.stringify(s)===b)break;if(more&&s.click){extra++;await plate()}}await nap(280);ok(name,await st(),w)};
 await p.click('#go');await nap(350);await want('in the match',()=>p.click('#go'),PLAY);await a.log();
 await want('P pauses',key('p'),STOP);await want('P plays on',key('p'),PLAY);
 const OUT={...STOP,full:false,say:'P pauses without leaving full screen.',stay:true};
 await want('Escape',key('Escape'),keeps?{...STOP,say:'Hold Escape to leave full screen.'}:OUT);if(process.env.OUT)await p.screenshot({path:`${process.env.OUT}/pause-${kind}.jpg`,type:'jpeg',quality:85});await want('Resume brings everything back',hit('Resume'),PLAY,true);await want('Escape again: told only once',key('Escape'),keeps?STOP:OUT);
 if(keeps){await want('Escape in the menu plays on'+(mac?' (Safari asks for a click)':''),key('Escape'),mac?{...PLAY,paused:true,mouse:false,click:true}:PLAY);if(mac)await want('that click',plate,PLAY)}
 else{await want('or stay in the window',hit('Stay in the window'),{...PLAY,full:false});await want('and P is quiet about it',key('p'),{...STOP,full:false});await want('Resume stays there too',hit('Resume'),{...PLAY,full:false})}
 await p.evaluate(()=>{G.settings.pauseKey='KeyO'});const F={full:keeps};await want('another pause key: P is free again',key('p'),{...PLAY,...F});await want('and O pauses',key('o'),{...STOP,...F});await want('and O plays on',key('o'),{...PLAY,...F});
 ok('clicks on "Click to play" that Resume needed',extra,0);console.log(`${kind}: ${Math.round((Date.now()-T0)/1e3)} s`);await a.c.close()}
await b.close();console.log(bad?`${bad} of ${n} WRONG`:`all ${n} right`);process.exit(bad?1:0);
