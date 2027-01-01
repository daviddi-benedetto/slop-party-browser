// Boot and frame loop: loads everything, wires the modules together, runs the simulation in a fixed order.
import * as THREE from 'three';
import {bus,clamp,load,save,OLD} from './util.js';import {G} from './game/state.js';import {startAudio,setListeners} from './audio.js';import {modeOf} from './game/modes.js';
import {FrameClock,probe,gpuName} from './bench.js';import {phone,at,news,lost,guard,report} from './alive.js';import {loadWeapons,WEAPONS} from './weapons/index.js';import {loadSurfaces,paintAhead,stow} from './surfaces.js';import {dropBoxes} from './kit.js';import {withSeat,home,layout,join} from './game/seats.js';import {Level} from './level.js';
export const MAPS=['Castle','NeonYard','FrostLine','Suburb','Stadium','SlopPalace'],CHARS=['Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc','Dog'];
const params=new URLSearchParams(location.search),opt=(p)=>import(p).catch(e=>{if(!(MAYBE.test(p)&&/fetch|Cannot find module/.test(e.message)))console.error('module '+p,e.message);return null});   // a broken part must not stop the game
const FX=['particles','muzzle','shots','impacts','blast','hits','trails','auras','goo','podium'],UI=['banners','hud','zhud','draft','results','zend','playground','settings','online','menu'],SFX=['sfx/move','sfx/combat','sfx/ui','sfx/ambience','sfx/zombies','music/player'],
 MAYBE=/\/(goo|zhud|zend|zombies)\.js$/;   // parts of Zombies that may not be there yet: a missing file is no error, a broken one is
G.maps={};G.chars={};
const M={};
const real=!navigator.webdriver||params.has('warm');   // test browsers draw in software: getting everything ready costs them minutes and proves nothing, unless asked for with ?warm=1
const cold=params.has('cold');   // ?cold=1: without canary and rehearsal, to see in a test what they are worth
const say=(p,t)=>self.__boot?.(p,t);                      // progress on the boot picture (index.html), 0 to 1 and a few honest words
async function boot(){
 say(.04,'Waking the bear');const lap=stopwatch(G.startParts={});lap('page');   // for the bench report: where the seconds before the first match go
 const canvas=document.getElementById('game'),root=document.getElementById('ui');if(params.has('nohud'))root.style.display='none';   // ?nohud=1: a test without any text or buttons (desktop/pc/freezetest.py)
 M.settings=await opt('./ui/settings.js');G.settings=M.settings?.settings||{fov:90,sens:1,shake:1,quality:'high'};
 const [eng,inp,phys,mov,com,mat,nav,bot,pup,vm,cam,shr]=await Promise.all(['./engine.js','./input.js','./game/physics.js','./game/movement.js','./game/combat.js','./game/match.js','./game/nav.js','./game/bot.js','./game/puppet.js','./game/viewmodel.js','./game/camera.js','./game/shrine.js'].map(opt));
 Object.assign(M,{phys,mov,com,mat,nav,bot,pup,vm,cam,shr});
 G.clock=new FrameClock();if(!document.createElement('canvas').getContext('webgl2'))throw Error('this browser has no WebGL 2');G.engine=new eng.Engine(canvas);guard(canvas,comeBack);G.renderer=G.engine.renderer||G.renderer;G.scene=G.engine.scene||G.scene;home();slowBefore();lap('engine');
 G.renderer.debug.checkShaderErrors=!!navigator.webdriver;G.renderer.transmissionResolutionScale=.5;   // asking after shader errors makes the processor wait for the graphics card, so only tests do it; the black hole's lens redraws the whole arena: a half-size copy is enough for a bent picture
 G.input=new inp.Input(canvas);say(.12,'Loading 28 bad ideas');
 await Promise.all([loadWeapons(),loadSurfaces(),...MAPS.map(m=>import(`./maps/${m}.js`).then(x=>G.maps[m]=x.default).catch(e=>console.error('map '+m,e.message))),import('./characters/Person.js').catch(()=>{}).then(()=>Promise.all([...CHARS,'Person'].map(c=>import(`./characters/${c}.js`).then(x=>G.chars[c]=x.default).catch(e=>console.error('char '+c,e.message)))))]);
 lap('guns, maps, toys');say(.24,'Shaking the confetti');
 M.fx=[];for(const f of FX){const m=await opt(`./fx/${f}.js`);if(m){try{m.init?.(G.scene);M.fx.push(m);G.fx[f]=m}catch(e){console.error('fx '+f,e)}}}
 lap('effects');say(.3,'Ironing the buttons');
 M.ui={};for(const u of UI){const m=u==='settings'?M.settings:await opt(`./ui/${u}.js`);if(m){try{await m.init?.(root);M.ui[u]=m}catch(e){console.error('ui '+u,e)}}}
 M.snd={};for(const s of SFX)M.snd[s]=await opt(`./${s}.js`);M.stage=await opt('./ui/stage.js');M.cursor=await opt('./ui/cursor.js');M.cursor?.init?.(root);lap('screen text');
 for(const e of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,e=>{if(e.type!=='pointerdown'||e.pointerType!=='touch')startAudio()},{capture:true,passive:true});   // Safari: sound may start when a finger goes up, not when it comes down
 const box=document.createElement('div');box.id='seats';box.style.cssText='position:absolute;inset:0;pointer-events:none';root.prepend(box);layout(box);const fit=()=>{layout();G.engine.resize()};addEventListener('resize',fit);if(phone){self.visualViewport?.addEventListener('resize',fit);addEventListener('orientationchange',()=>{for(const t of[60,350,900])setTimeout(fit,t)})}   // Safari tells the new size late
 bus.on('seats',()=>G.engine.resize());G.engine.resize();
 for(let i=1;i<(+params.get('players')||1);i++)join({kind:'pad',pad:-1},{auto:true});   // ?players=4: a test sofa, bots at the pads
 bus.on('play',play);bus.on('menu',toMenu);
 // in a running match: somebody sits down in place of a bot (input.js holds the door), or person 1's pad died and a bot holds the toy until it is back
 bus.on('join',e=>{if(G.phase==='play'||G.phase==='countdown'){eyes(e.seat);home()}});
 bus.on('standin',e=>{const a=e.seat.actor,wait=G.phase==='countdown';if(!a||!wait&&G.phase!=='play')return;let b=null;if(e.on)try{b=new M.bot.Bot(a,G.match.difficulty)}catch(x){console.error('stand-in',x.message)}if(wait)a._m.brain=b;else a.bot=b});
bus.on('settings',()=>G.engine.setQuality?.(G.settings.quality));
 const auto=params.get('auto'),timed=params.get('bench');if(!auto&&timed===null)await getReady();requestAnimationFrame(frame);
 if(timed!==null){const g=k=>params.get(k)||undefined;self.__bench(+timed||30,{map:auto||g('map'),mode:g('mode'),bots:+(g('bots')??5),quality:g('quality'),limit:g('limit'),diff:g('diff'),char:g('char'),show:true}).then(r=>console.log('[bench] '+r.words?.join(' ')))}
 else if(auto)await play({mode:params.get('mode')||'practice',map:auto,bots:+(params.get('bots')??5),difficulty:params.get('diff')||'normal',target:params.has('target')?+params.get('target'):undefined,char:params.get('char')||'Bear',team:+(params.get('team')||0)});else{openMenu();at('menu');if(real)setInterval(()=>inviteAhead(),1000);if(news==='simpler'||news==='back')(await opt('./ui/kit.js'))?.toast?.(news==='back'?{text:'Back again',sub:'The picture was gone, so the game started fresh',icon:'restart',time:6}:{text:'The phone ran out of room',sub:'The picture is a bit simpler now. Settings can change it back.',icon:'gear',time:8});if(lost?.where==='match')report();if(real&&!cold)menuWarm().catch(e=>console.warn('menu warm',e.message))}
 say(1);self.__ready=1;self.__info=()=>({phase:G.phase,actors:G.actors.length})}
const tick=()=>new Promise(r=>setTimeout(r,30)),picture=()=>new Promise(r=>{let t=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(t);r()})});
/** Wait for the driver without freezing the page: the boot or loading picture keeps moving. seen(done, of) = shaders finished. */
async function shadersReady(seen,most=20000){const t=performance.now();for(;;){const P=G.renderer.info.programs;let n=0;for(const p of P)if(!p.isReady||p.isReady())n++;seen?.(n,P.length);if(n>=P.length||performance.now()-t>most)return;await tick()}}
/** The graphics card was taken away and is back, empty (a phone does that while you are in another app). The engine has asked for sky, sun and shadows again; here everything else is built behind the cover of alive.js. Throws when the picture stays black: then the page starts again. */
async function comeBack(){const E=G.engine,g=G.renderer.getContext(),draw=()=>E.render(1/60),more=[M.pup?.samples,M.shr?.showcase?.()].filter(Boolean);G.scarred=true;await tick();
 if(lean())await gentle(draw,()=>{});else{E.prewarm([G.scene,...more]);await rehearse(draw);awake(()=>E.upload?.(more));await shadersReady(null,8000);await cardDone(5000)}for(const g of more)if(g!==M.pup?.samples)g.clear();for(const t=performance.now();E.skyBusy&&performance.now()-t<9000;)await tick();
 draw();await picture();draw();const d=new Uint8Array(4);let lit=0;for(const[x,y]of[[.5,.5],[.2,.8],[.8,.8],[.3,.3],[.7,.4]]){g.readPixels(g.drawingBufferWidth*x|0,g.drawingBufferHeight*y|0,1,1,g.RGBA,g.UNSIGNED_BYTE,d);if(d[0]+d[1]+d[2]>12)lit++}if(!lit||g.isContextLost())throw Error('the picture stayed black')}
/** Run something that draws, but only hand its scenes to the driver for compiling: shaders are then made side by side on other threads. Drawing them at once would wait for one after the other. */
async function rehearse(draw,seen){const r=G.renderer,was=r.render;r.render=(s,c)=>{try{r.compile(s,c)}catch(e){console.warn('rehearse',e.message)}};try{draw()}catch(e){console.warn('rehearse',e.message)}finally{r.render=was}await shadersReady(seen)}
/** The driver finishes a shader only when it really draws with it, on the graphics card's own time line, long after our orders are given. Wait (15 s at most) until the card reports that everything ordered so far is on the picture. */
async function cardDone(most=15000){const g=G.renderer.getContext(),f=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0),t=performance.now();if(!f)return;g.flush();for(;;){await tick();if(g.clientWaitSync(f,0,0)!==g.TIMEOUT_EXPIRED||performance.now()-t>most)break}g.deleteSync(f);return performance.now()-t}
/** What the browser itself paints (letters, buttons, soft edges) is rehearsed by js/ui/rehearsal.js, under the loading picture. */
async function air(){const R=await opt('./ui/rehearsal.js');if(!R)return;const cover=document.querySelector('.wl');const C=(await import('./game/stats.js')).CARDS||[],ids=['common','rare','epic'].map(r=>C.find(c=>c.rarity===r)?.id).filter(Boolean);
 G.aired=await R.air({ui:M.ui,bus,safe,cover,cards:[...ids,'weapon:'+Object.keys(WEAPONS)[0]]});await cardDone(8000)}
/** THE CANARY. Nobody can ask the graphics driver whether it is busy. So send in a bird: a tiny program it has never seen, and look how long it takes. Three quick ones in a row (under 20 ms) = nothing in the way.
 *  On the owner's PC (NVIDIA, Direct3D 11, test of 2026-12-30) every bird took 150 to 190 ms for 25 s and never got quicker: waiting is useless there. So it is a measurement now, not a wait: 10 birds and 2 s at most, 6 if they are all equally slow.
 *  Slow = this computer needs that long for every little program: self.__slow (milliseconds, 0 = quick), kept for the next start, and told to the app, which may draw through OpenGL next time (desktop/app/switches.js).
 *  Never blocks: the loading picture keeps moving. self.__canary keeps every flight as [milliseconds to build, milliseconds to draw one dot]. */
const flights=self.__canary=[],napping=()=>new Promise(r=>setTimeout(r,4));let birds=0;const middle=L=>[...L].sort((a,b)=>a-b)[L.length>>1]||0;
function slowBefore(){const s=load('slowPrograms',null);self.__slow=s&&s.gpu===gpuName()?+s.ms||0:0}   // another card, driver or way of drawing: ask again
function slowNow(ms){self.__slow=ms;save('slowPrograms',{gpu:gpuName(),ms});try{self.desktop?.setSwitch?.('slow',ms)?.catch?.(()=>{})}catch{}}
async function canary(where,most=2000,{quick=20,seen,stop}={}){const g=G.renderer.getContext(),x=g.getExtension('KHR_parallel_shader_compile'),F={where,ms:[],ok:false,waited:0},t0=performance.now(),past=()=>performance.now()-t0;flights.push(F);if(flights.length>30)flights.shift();if(g.isContextLost())return F;if(!x)F.note='asked the slow way';   // without the extension the question itself waits
 const was=g.getParameter(g.FRAMEBUFFER_BINDING),fb=g.createFramebuffer(),rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.RGBA8,1,1);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,rb);g.bindFramebuffer(g.FRAMEBUFFER,was);g.bindRenderbuffer(g.RENDERBUFFER,null);
 let good=0;try{while(good<3&&F.ms.length<10&&past()<most&&!stop?.()){
  const u=()=>(Math.random()*.9+.05).toFixed(9),make=(k,src)=>{const s=g.createShader(k);g.shaderSource(s,src);g.compileShader(s);return s},p=g.createProgram(),t=performance.now();   // a number nobody has ever used: neither our disk nor the driver knows this program
  const v=make(g.VERTEX_SHADER,`#version 300 es\nvoid main(){gl_Position=vec4(${u()}*.01,0.,0.,1.);gl_PointSize=1.;}`),f=make(g.FRAGMENT_SHADER,`#version 300 es\nprecision highp float;out vec4 o;void main(){o=vec4(${u()},fract(gl_FragCoord.x*${u()}),${u()},1.);}`);
  g.attachShader(p,v);g.attachShader(p,f);g.linkProgram(p);g.flush();const ready=()=>g.getProgramParameter(p,x?x.COMPLETION_STATUS_KHR:g.LINK_STATUS);while(!ready()&&past()<most)await napping();const built=performance.now()-t;
  if(ready()){G.renderer.resetState();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,1,1);g.useProgram(p);g.drawArrays(g.POINTS,0,1);const s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();G.renderer.resetState();while(s&&g.clientWaitSync(s,0,0)===g.TIMEOUT_EXPIRED&&past()<most)await napping();if(s)g.deleteSync(s)}
  g.deleteProgram(p);g.deleteShader(v);g.deleteShader(f);birds++;const drawn=performance.now()-t-built;F.ms.push([Math.round(built*10)/10,Math.round(drawn*10)/10]);
  good=built<quick&&drawn<quick*3?good+1:0;const T=F.ms.map(m=>m[0]);if(T.length>5&&steady(T))break;
  seen?.(Math.min(1,past()/most));await picture()}
  const T=F.ms.map(m=>m[0]),m=middle(T);F.ok=good>=3||T.length>5&&m<=40;if(F.ok)slowNow(0);else if(T.length>2&&steady(T)){F.slow=Math.round(m);F.note='every little program takes this long here, waiting would not help';slowNow(F.slow)}}
 catch(e){console.warn('canary',e.message);F.note=e.message}finally{g.deleteFramebuffer(fb);g.deleteRenderbuffer(rb);G.renderer.resetState();F.waited=Math.round(past())}return F}
/** All about equally slow, and the last ones no quicker than the first. */
const steady=T=>middle(T)>40&&middle(T.slice(-3))>middle(T.slice(0,3))*.7;
let fought=false;const aired=new Set();   // has there been a match since the start, and which kinds of match have had their dress rehearsal (Zombies or not, how many people): once is enough, the small programs stay on the card
/** While somebody looks at the menu and presses nothing: fetch what the first match needs, as long as it cannot be felt (files, no drawing, no sewing), and send a bird once the menu has settled. The first key or click ends it. */
async function menuWarm(){let last=performance.now();const on=()=>{last=performance.now()},ev=['pointerdown','keydown','wheel','gamepadconnected'];for(const e of ev)addEventListener(e,on,{capture:true,passive:true});
 const calm=()=>G.phase==='menu'&&!busy&&!fought&&performance.now()-last>1200,when=async()=>{while(!calm()){if(fought||busy)return false;await new Promise(r=>setTimeout(r,250))}return true};
 try{for(const f of['./game/zombies/index.js','./game/zombies/night.js','./game/stats.js','./ui/rehearsal.js']){if(!await when())return;await self.__boot?.later?.();await opt(f)}
  for(let i=0;i<4;i++){if(!await when())return;const F=await canary('menu',2000,{stop:()=>!calm()});if(F.ok||F.slow)return;await new Promise(r=>setTimeout(r,1500))}}finally{for(const e of ev)removeEventListener(e,on,{capture:true})}}
/** Effects that have not happened yet consist of zero pieces, and nothing with zero pieces is ever really drawn. The driver finishes a shader only at its first real use, so the first shot of a match would pay for all of them at once.
 *  Lend each of them one piece while f draws. Returns how many were asleep. */
function awake(f){const back=[],lend=(o,k,v)=>{back.push(o,k,o[k]);o[k]=v};lend(G.scene,'onBeforeRender',()=>{});   // effects that ask just before every picture "does this person see me?" would switch themselves off again and never be drawn
 G.scene.traverse(o=>{const g=o.geometry;if(!g)return;if(o.isInstancedMesh&&!o.count&&o.instanceMatrix.count)lend(o,'count',1);if(g.isInstancedBufferGeometry&&g.instanceCount===0)lend(g,'instanceCount',1);if(g.drawRange.count===0)lend(g.drawRange,'count',3)});
 try{f()}finally{for(let i=0;i<back.length;i+=3)back[i][back[i+1]]=back[i+2]}return back.length/3-1}
/** Behind the boot picture: everything the menu shows is built, compiled and on the graphics card, and the guns of the rivals are sewn. A single gun takes 20 to 200 ms and cannot be cut into slices, so none of it may happen while somebody looks at the menu.
 *  G.bootParts = milliseconds of each step. */
async function getReady(){const P=G.bootParts={},lap=stopwatch(P);G.phase='menu';if(!real){safe('stage in',()=>M.stage?.enterStage?.());return}
 say(.36,'Building the island');await tick();safe('stage in',()=>M.stage?.enterStage?.());lap('stage');
 const draw=()=>M.stage?.renderStage?.(1/60);say(.42,'Mixing the paint');await tick();await rehearse(draw,(n,of)=>say(.42+.2*n/(of||1),`Mixing the paint, ${n} of ${of} pots`));lap('shaders');
 const ids=Object.keys(WEAPONS);let t=performance.now();for(let i=0;i<ids.length;i++){safe('sew',()=>M.pup?.warm?.([ids[i]]));if(performance.now()-t>40){say(.62+.2*i/ids.length,`Packing toy ${i+1} of ${ids.length}`);await tick();t=performance.now()}}lap('guns');
 inviteAhead(true);say(.83,'Drawing the circles');await tick();safe('spots',()=>M.shr?.prepare?.());lap('spots');
 say(.88,'Hanging up the clouds');for(let i=0;i<3;i++){safe('stage',draw);await picture()}lap('upload');G.booting=true;t=performance.now();let more=true;const since=()=>performance.now()-t;   // the graphics card bakes the clouds in small helpings, so the processor paints walls meanwhile
 const sign=M.ui?.menu?.plan?.()?.map,paint=phone?PAINT.slice(0,5):[...new Set([...(WALLS[sign]||[]),...PAINT])];   // every wall is 8 MB of canvas and iPhones give a page only a few hundred: there each arena paints its own when it is built
 while(more&&since()<1200){if(more){more=paintAhead(paint);say(.88+.08*Math.min(1,since()/1200),'Painting the walls')}await tick()}if(!G.phone&&sign==='FrostLine')safe('rock',()=>G.maps.FrostLine?.ahead?.());lap('paint');
 safe('stage',draw);await shadersReady(null,3000);await cardDone(6000);G.booting=false;lap('clouds');say(.98,'Opening the door');if(more&&!phone)setTimeout(paintQuietly,3000)}
/** World textures, the ones most arenas share first: 100 ms each, nearly all of an arena's building time. The boot picture gives them 1.2 s, the walls of the arena on the sign (WALLS) first; the rest is painted while the window is hidden, or when an arena needs it, behind its loading picture. Never in the menu you can see: every wall was a hiccup of 80 to 180 ms. */
const WALLS={Suburb:['plaster','woodboard','planks','rooftile','concrete','brick','hazard','tiles','stone','asphalt','grass'],Castle:['stone','fabric','grass','woodboard','tiles','sand','rooftile','planks','cobble'],Stadium:['woodboard','planks','rubber','grass','tiles'],FrostLine:['planks','fabric','concrete','carpet','snow','tiles','stone','ice'],NeonYard:['concrete','planks','metalpanel','grate','brick','plaster','grass'],SlopPalace:['plaster','planks','rubber','woodboard','hazard','tiles','marble','concrete','metalpanel','grate','carpet','brick','asphalt']};
const PAINT=['stone','grass','planks','plaster','woodboard','metalpanel','concrete','tiles','cobble','rooftile','brick','snow','asphalt','dirt','rubber','grate','ice','sand','hazard','marble','carpet','fabric'];
function paintQuietly(){if(G.phase==='menu'&&!busy&&document.hidden&&!paintAhead(PAINT))return;setTimeout(paintQuietly,document.hidden?100:3000)}
/** The rivals of the next match are invited while nobody waits for them: from the menu, and from the podium for the rematch. Their toys are modelled next door (seconds of work), so they are there when Play is pressed. Asked once a second, and only when nothing has changed for a second. Not on phones: they have no room for toys nobody sees. */
let asked='';function inviteAhead(now){if(G.phone||busy||G.net||G.room||document.hidden)return;const o=G.phase==='menu'?M.ui?.menu?.plan?.():G.phase==='over'&&G.match?._done?G.playOpts:null;if(!o){asked='';return}
 const k=JSON.stringify([G.phase,o,G.seats.map(s=>[s.team,s.name,s.char])]);if(k===asked||now)M.mat?.invite?.(o,true).catch(e=>console.warn('invite',e.message));asked=k}
/** Dress rehearsal: somebody wears every power-up whose gear is only put together when it is first worn (the jet pack took 40 ms in mid-air). Returns the way back. */
function tryOn(){const a=G.actors.find(a=>!a.isMe&&a.puppet)||G.me,t=G.fx.trails;if(!a||!t||a.cards.includes('Jetpack'))return()=>{};a.cards.push('Jetpack');safe('try on',()=>t.update(1e-4));a.puppet?.root?.traverse(o=>{if(o.userData.pack)o.traverse(x=>{x.visible=true})});
 return()=>{const i=a.cards.lastIndexOf('Jetpack');if(i>=0)a.cards.splice(i,1);safe('take off',()=>t.update(1e-4))}}
/** Every shape a fighter can wear: close by, further off, far away, and the same for every gun in their paws. Behind the loading picture only one of the three was ever drawn, so the rest reached the graphics card when somebody first came near: 14 shapes at once in the middle of a fight. One plain paint is enough to send them.
 *  On the way the raw corners go that the guns were melted from (puppet.js, soup): 45 MB nobody reads again. */
function wardrobe(){const g=new THREE.Group(),seen=new Set(),plain=new THREE.MeshBasicMaterial(),add=x=>{if(x?.isBufferGeometry&&!seen.has(x)){seen.add(x);g.add(new THREE.Mesh(x,plain))}};let first=true;
 for(const a of G.actors)for(const R of a.puppet?.rigs||[]){const A=R.A;if(A.toy)for(const x of A.toy.geo||[])add(x.body);else{for(const x of A.parts){add(x.near);add(x.far)}add(A.whole)}
  if(first&&R.setGun){first=false;const had=a.weapon?.def;for(const id in WEAPONS){R.setGun(WEAPONS[id]);for(const x of R.gunT?.parts||[]){delete x.near.soup;delete x.far.soup;add(x.near);add(x.far)}if(R.gunT?.one){delete R.gunT.one.geo.soup;add(R.gunT.one.geo)}}R.setGun(had)}}return g}
/** We leave an arena: nothing of it is needed again, a second visit builds it anew (its map file does so anyway). Its shapes leave the card and the page before the next one is built, so the two never weigh at the same time. The map file itself still holds on to parts of it (Castle, Stadium and others remember their toys to know who was hit), and through one part to all the others: 20 to 40 MB per arena for good. So everything the arena was made of (own, noted right after finish) is taken apart. Tiny shapes stay whole: a map may keep one for the next visit.
 *  Comes back with what the arena wore, for strip(). */
function leave(old){const pics=new Set(),big=g=>{let b=g.index?.array?.byteLength||0;for(const k in g.attributes)b+=g.attributes[k].array?.byteLength||0;return b>65536};
 old.root.traverse(o=>{for(const m of[].concat(o.material||[])){for(const k in m)if(m[k]?.isTexture)pics.add(m[k]);for(const k in m.uniforms)if(m.uniforms[k]?.value?.isTexture)pics.add(m.uniforms[k].value)}if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});
 old.dynamic?.clear();old.root.clear();for(const o of old.own||[]){const g=o.geometry;if(g&&big(g)){g.attributes={};g.index=null;g.userData={}}o.parent=null;o.children.length=0}
 old.tick.length=0;old.collision=old.own=old.map=null;return pics}
/** The pictures only the old arena wore leave the card. three.js puts them back by itself when somebody returns. */
function strip(pics,...roots){const keep=new Set();for(const R of roots)R?.traverse(o=>{for(const m of[].concat(o.material||[])){for(const k in m)if(m[k]?.isTexture)keep.add(m[k].source);for(const k in m.uniforms)if(m.uniforms[k]?.value?.isTexture)keep.add(m.uniforms[k].value.source)}});for(const t of pics)if(!t.isRenderTargetTexture&&!keep.has(t.source))t.dispose()}
const stopwatch=P=>{let t=performance.now();const t0=t;return k=>{const n=performance.now();P[k]=Math.round((P[k]||0)+n-t);P.total=Math.round(n-t0);t=n}};
/** Eyes and a gun for one person. */
const eyes=s=>{s.rig||=new M.cam.CameraRig(s);s.vm||=new M.vm.ViewModel(s);if(!s.camera.parent)G.scene.add(s.camera)};
let busy=false;   // a match is being set up: nothing moves and nothing is drawn by itself until the loading picture lifts. Drawing in between would make the driver finish one shader after the other while everybody waits
let next=null,away=false;const onward=()=>{const o=next;next=null;if(o&&G.net)play(o)};   // the host started while we were still on our way back to the lobby
export async function play(o){if(busy){if(o.roster)next=o;return}busy=true;away=false;const from=G.phase;G.phase='loading';at('match');const ban=M.ui.banners,md=G.maps[o.map]||Object.values(G.maps)[0],night=!!modeOf(o.mode).night;M.stage?.leaveStage?.();const lap=stopwatch(G.loadParts={});if(!G.phone)M.mat.invite?.(o).catch(e=>console.warn('invite',e.message));await ban?.loading?.(.05,md.name,modeOf(o.mode).name);await picture();if(night)await self.__boot?.later?.();const small=lean();let shed=null,early=null;
 try{if(!small)G.engine.house(!fought||from==='menu');M.mat.clearMatch?.();if(small){at('match','sweep');G.swept=G.engine.forget(...M.stage?.scenes?.()||[],G.scene);await cardDone(3000)}at('match','build');
  if(G.level?.map!==md||!!G.level.night!==night||night){const was=G.level;let worn;if(was){G.scene.remove(was.root);worn=leave(was);self.gc?.()}
   const L=new Level();L.night=night;L.sky=(night&&(await opt('./game/zombies/night.js'))?.sky?.(md))||md.sky||{};L.map=md;md.build(L);lap('build');await tick();ban?.loading?.(.35);at('match','melt');L.finish();dropBoxes();L.own=[];L.root.traverse(o=>{L.own.push(o)});if(was)strip(worn,L.root,G.scene);lap('melt');G.level=L;G.map=md;ban?.loading?.(.5);await tick();
   G.world=new M.phys.World(L.collision);lap('walls');ban?.loading?.(.6);await tick();G.nav=await M.nav?.buildNavGently(L,()=>new Promise(r=>setTimeout(r)));lap('paths');ban?.loading?.(.66);await tick();G.scene.add(L.root);M.shr?.buildSpots(L,false,o.mode);lap('spots');at('match','light');G.engine.setLevel(L);lap('light');if(small)await cardDone(4000);else{if(was){const s=M.shr?.showcase?.();shed=G.engine.renew(G.scene,M.pup?.samples,s);s?.clear()}if(real&&!OLD('load'))early=ahead();else G.engine.prewarm([G.scene]);lap('shaders')}await tick()}   // the graphics driver starts on the shaders now, side by side with the toys being sewn below
  for(const s of G.seats)eyes(s);home();
  at('match','toys');G.mode=o.mode;G.playOpts=o;await M.mat.startMatch(o);ban?.loading?.(.7);await tick();bus.emit('levelready',{level:G.level});for(const v of real?G.seats:[])for(let n=-1;v.vm.guns&&v.vm.guns.size>n;){n=v.vm.guns.size;v.vm.warm?.();await tick()}step(1/60);const undress=small?()=>{}:tryOn();lap('toys');if(early){await early;lap('shaders')}   // every gun of every person: one that is built when you pick it up is a hiccup
  const E=G.engine,more=[M.pup?.samples,M.shr?.showcase?.()].filter(Boolean),draw=()=>E.render(1/60),bar=(n,of)=>ban?.loading?.(.7+.22*n/(of||1));if(small)await gentle(draw,bar);else{E.prewarm([G.scene,...more]);if(real)await rehearse(draw,bar);else await shadersReady()}lap('shaders');await Promise.race([G.engine.opened,new Promise(r=>setTimeout(r,4000))]);lap('book');      // baked light: a megabyte that was asked for right after the walls stood
  if(real&&!small){const all=safe2(wardrobe);G.asleep=awake(()=>E.upload?.([...more,...all]));await shadersReady(bar);await cardDone();lap('upload');const kind=(o.mode==='zombies')+' '+G.seats.length;if(!cold&&!aired.has(kind)){await air().catch(e=>console.warn('air',e.message));aired.add(kind);lap('screen text')}}undress();for(const g of more)if(g!==M.pup?.samples)g.clear();M.pup?.tidy?.();
  for(let t=performance.now();E.skyBusy&&real&&performance.now()-t<9000;)await tick();lap('clouds');at('match','first pictures');   // the clouds are painted behind the loading picture, not during the fight
  draw();await tick();draw();if(small)safe2(wardrobe);if(real)G.stowed=Math.round(stow(G.level.root));self.gc?.();if(real&&!small&&!cold&&(!fought&&!self.__slow||params.has('bench'))){await canary(md.name,phone?700:2000,{seen:p=>ban?.loading?.(.92+.07*p)});lap('canary')}fought=true;if(shed){G.shed=shed();shed=null}if(!small)G.engine.house();if(real){await settle(draw);await G.engine.tune().catch(e=>console.warn('tune',e.message))}lap('first pictures');   // building an arena leaves up to 170 MB of scraps: swept now where the app allows it (--expose-gc), not in the middle of a fight
  if(o.roster&&G.net){const all=await G.net.ready(L=>ban?.waits?.(L));if(!all){busy=false;toMenu();if(!busy)onward();return}heart()}      // online: nobody starts before everybody has built the arena
  if(real){await M.ui.hud?.portraits?.(1000);lap('faces')}      // the portraits of everybody here: nearly always there by now, and never worth more than a second
  busy=false;ban?.loading?.(1);ban?.loaded?.();if(away){if(next&&G.net)onward();else{next=null;G.phase='loading';toMenu()}return}      // somebody asked for the menu while the arena was still being built (the host stopped): the game must not take the mouse from it now
  if(G.phase==='loading')G.phase='play';if(small)later();M.snd['music/player']?.start?.('match');if(!params.has('auto')&&!o.auto)G.input.lock?.()}
 catch(e){busy=false;shed?.();console.error('play',e.stack||e);toMenu()}}
/** While the toys are being modelled next door (seconds in which this page only waits) the graphics driver gets the arena, the guns and the shrines: first all their shaders at once, side by side, and as soon as those are there one drawing of everything. That first drawing is what takes long: for every shader and kind of picture the driver finishes a pipeline of its own, one after the other. upload() at the end then only has the people left. (?old=load: everything at the end. ?old=bits: ahead, but in one go.) */
async function ahead(){const E=G.engine,all=f=>{const s=M.shr?.showcase?.(),L=[M.pup?.samples,s].filter(Boolean);try{f(L)}finally{s?.clear()}};all(L=>E.prewarm([G.scene,...L]));const t=performance.now();if(!OLD('bits')){const f=rehearse(()=>E.finish());try{G.bits=await E.bits(all);await f;E.finish()}catch(e){console.warn('bits',e.stack||e)}G.ahead=Math.round(performance.now()-t);return}await shadersReady(null,8000);try{all(L=>awake(()=>E.upload(L)))}catch(e){console.warn('ahead',e.message)}G.ahead=Math.round(performance.now()-t)}
/** Phones get what they can see and nothing else, in small helpings (engine.js, gently). at() leaves a note of every step: if the phone closes the page all the same, the menu can say where. */
const lean=()=>!!G.phone&&real;
async function gentle(draw,seen){const E=G.engine,idle=k=>k==='card'?cardDone(4000):shadersReady(null,6000);at('match','upload');await E.gently(idle,(n,of)=>{seen(n,of);at('match','upload '+n+'/'+of)});at('match','finish');
 const r=G.renderer,was=r.render;r.render=(s,c)=>{if(s!==G.scene)try{r.compile(s,c)}catch(e){console.warn('finish',e.message)}};try{draw()}catch(e){console.warn('finish',e.message)}finally{r.render=was}await shadersReady(null,6000)}
/** What was hidden while the arena opened (a flame, a card's gear, somebody else's gun) gets its shaders during the match, one look every half second, so its first appearance does not jerk. The driver makes them on its own threads. Every few seconds the note is renewed. */
let slowly=0;function later(){clearInterval(slowly);const E=G.engine,P=G.renderer.properties,seen=new WeakSet();let L=[],n=0;at('match','play');
 slowly=setInterval(()=>{if(G.phase==='menu'||busy){clearInterval(slowly);return}if(++n%8===0)at('match','play');if(document.hidden||G.paused||G.phase!=='play'&&G.phase!=='countdown')return;
  if(!L.length&&n%20===1)G.scene.traverse(o=>{const m=o.material;if((o.isMesh||o.isPoints)&&m&&!Array.isArray(m)&&!seen.has(m)){seen.add(m);if(!P.get(m).programs)L.push(o)}});
  while(L.length){const o=L.shift();if(P.get(o.material).programs)continue;const p=G.renderer.info.programs.length;E.prewarm([{traverse:f=>f(o),traverseVisible(){}}]);if(G.renderer.info.programs.length>p)break}},500)}
/** Draw real pictures behind the loading picture until they come evenly (three quick ones in a row, 3 s at most): the graphics card wakes up from its low clock and finishes what the driver put off. */
async function settle(draw){let good=0,last=performance.now();const t0=last;while(good<3&&last-t0<3000){draw();await picture();const n=performance.now();good=n-last<Math.max(45,G.clock.tick*1500)?good+1:0;last=n}}
/** Phones: the arena leaves the card before the menu comes back, and the menu's own shaders are made behind a loading picture. */
async function home2(){busy=true;const ban=M.ui.banners;at('back');G.paused=false;G.slow=1;G.phase='loading';safe('hud',J.update,M.ui.hud,.016);await ban?.loading?.(.2,'Menu');try{M.mat?.clearMatch?.();G.engine.forget(G.scene);await cardDone(3000);M.stage?.enterStage?.();ban?.loading?.(.6);await rehearse(()=>M.stage?.renderStage?.(1/60))}catch(e){console.error('back',e.stack||e)}busy=false;G.phase='menu';at('menu');openMenu();ban?.loaded?.();onward()}
export function toMenu(){if(busy)away=true;G.net?.quit();if(G.scarred){location.reload();return}if(lean()&&!busy&&G.phase!=='menu'){home2();return}if(G.phase!=='menu'&&!lean())G.engine.house();G.phase='menu';at('menu');G.paused=false;G.slow=1;M.mat?.clearMatch?.();M.stage?.enterStage?.();openMenu()}
function openMenu(){G.phase='menu';M.snd['music/player']?.start?.('menu');G.input.unlock?.();M.ui.menu?.show?.()}
const fail={};
const safe2=f=>{try{return[f()]}catch(e){console.error(f.name,e.stack||e);return[]}};
const safe=(n,f,a,b)=>{try{f(a,b)}catch(e){if(!fail[n]){fail[n]=1;console.error('step '+n,e.stack||e)}}};
// one named function per job, made once: nothing in the loop leaves rubbish behind for the browser to sweep up in the middle of a fight
const J={think:(a,dt)=>a.bot.think(dt),move:(a,dt)=>a.remote?G.net?.drive(a,dt):M.mov.stepMovement(a,dt),shoot:(a,dt)=>a.remote?M.com.stepGhost(a,dt):M.com.stepWeapon(a,dt),net:dt=>G.net?.frame(dt),proj:dt=>M.com.stepProjectiles(dt),match:dt=>M.mat.stepMatch(dt),spots:dt=>M.shr?.stepSpots(dt),tick:(f,dt)=>f(G.time,dt),
 input:dt=>G.input.update(dt),stage:dt=>M.stage?.renderStage?.(dt),puppet:(a,dt)=>a.puppet?.update(dt),camera:dt=>G.rig?.update(dt),vm:dt=>G.vm?.update(dt),eyes:(s,real,dt)=>withSeat(s,J.look,real,dt),look:(real,dt)=>{safe('camera',J.camera,real);safe('vm',J.vm,dt)},update:(m,dt)=>m?.update?.(dt),draw:dt=>G.engine.render(dt),ears:()=>setListeners(G.seats),cursor:dt=>M.cursor?.update?.(dt)};
function step(dt){G.dt=dt;G.time+=dt;const A=G.actors;
 for(const a of A)if(a.bot&&a.alive&&!a.horde)safe('bot',J.think,a,dt);
 if(G.pre)safe('pre',G.pre,dt);                                         // a mode may bend what people want before they move
 for(const a of A)if(a.alive&&!a.horde)safe('move',J.move,a,dt);
 for(const a of A)if(a.alive&&!a.horde)safe('weapon',J.shoot,a,dt);
 safe('proj',J.proj,dt);safe('match',J.match,dt);safe('spots',J.spots,dt);
 const T=G.level?.tick;if(T)for(const f of T)safe('tick',J.tick,f,dt)}
/** An online match goes on while this window is hidden: browsers stop drawing then, and slow down every clock except a worker's. */
let pulse=null;function heart(){const need=!!G.net&&document.hidden;if(!need){pulse?.terminate();pulse=null;return}if(pulse)return;
 try{pulse=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),30)'],{type:'text/javascript'})))}catch(e){console.warn('heart',e.message);return}
 let last=performance.now();pulse.onmessage=()=>{const n=performance.now(),dt=Math.min(.3,(n-last)/1000);last=n;if(!document.hidden||!G.net)return heart();if(busy||G.phase==='menu'||G.phase==='loading')return;for(let l=dt;l>.001;l-=1/50)step(Math.min(l,1/50));safe('net',J.net,dt)}}
document.addEventListener('visibilitychange',heart);
let _t=0;const mark=k=>{const n=performance.now();probe[k]=n-_t;_t=n};
/** The clock leaves out screen refreshes that would break the beat and hands over an even step, so motion does not shiver. The newest mouse movement is read at the start of every picture. */
let shown=0;function frame(t){requestAnimationFrame(frame);if(self.__hold)return;const dt=G.clock.next(t,G.settings?.frameRate);if(!dt)return;const a=performance.now();if(shown)G.engine?.hand?.see(a-shown,G.clock.budget||1000/60);shown=a;tickFrame(dt);const ms=performance.now()-a;G.clock.worked(ms);G.engine?.calm();probe.on?.(t,ms)}
/** One rendered frame of dt seconds (tests call it directly: self.__frame(1/60)). */
function tickFrame(real){_t=performance.now();safe('input',J.input,real);safe('cursor',J.cursor,real);mark('input');
 if(busy){safe('banners',J.update,M.ui.banners,real);return}
 if(G.phase==='menu'){safe('stage',J.stage,real);safe('uimenu',J.update,M.ui.menu,real);return}
 const live=!G.paused||!!G.net,dt=live?real*G.slow:0;if(dt>0&&G.phase!=='loading'){const n=dt>.02?2:1;for(let i=0;i<n;i++)step(dt/n)}if(G.net)safe('net',J.net,real);mark('sim');      // friends in other browsers do not wait while you look at the menu
 if(live){for(const a of G.actors)safe('puppet',J.puppet,a,dt);for(const s of G.seats)J.eyes(s,real,dt);for(const f of M.fx)safe('fx',J.update,f,dt)}
 safe('ears',J.ears);mark('toys');
 for(const k in M.ui)safe(k,J.update,M.ui[k],real);mark('ui');safe('render',J.draw,real);mark('draw')}
self.__frame=tickFrame;self.__warm={air,awake,cardDone,canary,wardrobe,leave,strip,stow};self.__jobs=J;self.M_play=play;self.G=G;self.M=M;self.bus=bus;
boot().catch(e=>{console.error('boot',e.stack||e);self.__why=e;self.__ready=1});
