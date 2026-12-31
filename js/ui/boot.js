// The boot picture's second half: fresh jokes while it stands, one press so that the music may start (press), and the way into the menu (the sky lifts, the logo flies to the menu's corner). The picture itself is plain HTML and CSS in index.html.
import {pick,seen,fill,RUDE,polite} from './jokes.js';import {load} from '../util.js';
const root=()=>document.getElementById('boot');
/** Each of the ten jokes gets a new text the moment it has faded out, so nobody reads one twice however slow the start is. */
export function jokes(){const P=root()?.querySelectorAll('.bt-card p');if(!P)return;seen([...P].map(p=>p._joke||p.textContent));for(const p of P){if(polite()&&RUDE.has(p._joke||p.textContent))fill(p,pick());p.addEventListener('animationiteration',()=>fill(p,pick()))}}
const done=()=>{root()?.remove();delete document.documentElement.dataset.boot};
const frames=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f();setTimeout(r,400)});

// ---- PRESS TO START ------------------------------------------------------------------------------------------------------------
// No browser plays a sound before the first click, key, tap or button. So the boot picture ends with one, and the menu opens with a bang and with its song. It must never be one step more than before:
// whoever comes through a friend's link, back from somewhere, after a crash, in the Windows app, or in a browser that already lets us play goes straight in. ?boot=press asks for it in any case (also ?boot=ask: only the picture), tests never see it.
const Q=new URLSearchParams(self.location?.search||''),PARTY=['#ef4b3f','#2f8bff','#ffc629','#3fb950','#9a5bd6','#ff8a2b','#fffaf0'],calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
async function wanted(A){if(Q.get('boot')==='press')return true;if(navigator.webdriver||location.port==='8123'||self.desktop||['boot','auto','bench','room','nohud'].some(k=>Q.has(k))||self.G?.phase!=='menu'||performance.getEntriesByType?.('navigation')[0]?.type==='back_forward')return false;
 if((await import('../alive.js')).news)return false;return !await A.soundFree()}
const CSS=`.bt-press{all:unset;position:absolute;right:5vw;bottom:5vh;display:flex;align-items:center;gap:.42em;font:400 calc(var(--b)*4)/1 BootNum,system-ui,sans-serif;color:#1f2a47;white-space:nowrap;cursor:pointer;transform-origin:78% 70%}.bt-press .pb-set{font-size:.8em;gap:.42em}.bt-press>.t{translate:0 -.04em}
#boot.ask{cursor:pointer;touch-action:manipulation}#boot.ask .bt-load{opacity:0;transform:translate3d(0,2em,0);transition:transform .26s cubic-bezier(.5,0,.9,.5),opacity .22s}#boot.go .bt-press{pointer-events:none}
.bt-wave{position:absolute;width:0;height:0}.bt-wave>*{position:absolute;opacity:0;will-change:transform,opacity}.bt-wave>b{width:20vmin;height:20vmin;margin:-10vmin;border-radius:50%;border:2.4vmin solid #fffaf0}.bt-wave>i{width:1.5em;height:.9em;margin:-.45em -.75em;border-radius:.24em}.bt-wave>i:nth-child(3n){width:1em;height:1em;border-radius:50%}
@media (hover:none) and (pointer:coarse){.bt-press{right:max(5vw,calc(env(safe-area-inset-right) + 12px));bottom:max(5vh,calc(env(safe-area-inset-bottom) + 10px));font-size:max(30px,calc(var(--b)*3.7))}}@media (max-aspect-ratio:1/1){.bt-press{left:6vw;right:6vw;justify-content:center;bottom:max(6vh,calc(env(safe-area-inset-bottom) + 12px));font-size:max(30px,calc(var(--b)*3.4))}}`;
/** The bang: a click of plastic, a thud, a pop that runs up. Nothing recorded: on an iPhone the samples are only fetched now. */
const bang=v=>v.noise({type:'bandpass',f:2600,f2:900,q:.8,t:.05,g:.5}).tone({type:'triangle',f:230,f2:96,t:.11,g:.5}).thump(.85,118,.3,.03).tone({f:250,f2:900,t:.17,g:.28,delay:.09,a:.008}).noise({type:'highpass',f:1500,f2:6500,t:.45,g:.13,delay:.06,a:.05});
/** Ask for one press of anything. Resolves as soon as it came; what it returns lets go of the keys. alone = there is no game behind the picture (?boot=ask). */
async function press(B,A,alone){const[K,T,F]=await Promise.all([import('./kit.js'),import('./press.js'),alone?{}:import('./full.js').catch(()=>({}))]);
 const css=document.createElement('style');css.textContent=CSS;document.head.append(css);
 const pads=()=>[...navigator.getGamepads?.()||[]].filter(p=>p?.connected&&p.buttons.length>9),I=self.G?.input,sofa=K.device()==='pad'||pads().length>0,face=I?.pads?.find(p=>p.on)?.kind||load('padKind','xbox');   // on the sofa only the pad's button, at a desk the mouse too
 const b=document.createElement('button'),t=document.createElement('span');t.className='t';b.className='bt-press';b.type='button';t.textContent=K.TOUCH?'Tap to start':'Press to start';b.append(T.pressSet(!K.TOUCH&&!sofa&&T.mouse(),T.toyButton(K.TOUCH?'go':face)),t);
 const wave=document.createElement('div');wave.className='bt-wave';if(!calm()){wave.append(document.createElement('b'));for(let i=0;i<34;i++){const c=document.createElement('i');c.style.background=PARTY[i%7];wave.append(c)}}   // built while nobody waits for it
 B.append(b,wave);B.classList.add('ask');b.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12,.92)',opacity:1,offset:.55},{transform:'scale(.97,1.04)',offset:.78},{transform:'none',opacity:1}],{duration:420,delay:140,fill:'backwards',easing:'ease-out'});
 return new Promise(ok=>{let over=false,scope=null;const pressed=()=>pads().filter(p=>p.buttons.some(x=>x.pressed)).map(p=>p.index),held=new Set(pressed());
  const go=()=>{if(over)return;over=true;clearInterval(poll);removeEventListener('pointerdown',down,true);B.removeEventListener('click',go);
   // Safari only opens the sound inside the very answer to the press, so this comes first and waits for nothing. (The song starts in the same event: music/player.js listens to it too.)
   A.startAudio();A.playFn(bang,{bus:'ui',vol:.9});if(load('wantfull',false)&&!F.isFull?.())F.setFull?.(true,true);
   burst(b,wave);setTimeout(()=>css.remove(),6000);ok(()=>scope?.release())};
  const down=e=>{if(e.pointerType!=='touch')go()},poll=setInterval(()=>{const now=pressed();for(const i of held)if(!now.includes(i))held.delete(i);if(now.some(i=>!held.has(i))){go();b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}},40);   // a button that was held when we asked does not count. A gamepad sends no event of its own, and the song waits for one
  addEventListener('pointerdown',down,true);B.addEventListener('click',go);                                             // a finger counts when it goes up, and only its last event (click): an earlier one would let the rest of the tap fall through onto the menu
  scope=K.focusScope(B,{key(e){if(/^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn|F\d+)$/.test(e.key))return false;if(!e.repeat)go();return true}});b.focus({preventScroll:true})})}
/** The button goes down for good, a ring runs over the picture and confetti flies out of the logo. */
function burst(b,wave){const cap=b.querySelector('.pb-cap');for(const e of b.querySelectorAll('.pb-ring,.pb-mouse svg,.pb-mouse .k'))e.style.animation='none';if(cap){cap.style.animation='none';cap.animate([{transform:'translate3d(0,.36em,0) scale(1.06,.82)'},{transform:'translate3d(0,.3em,0) scale(1,.95)'}],{duration:90,fill:'forwards'})}
 b.animate([{transform:'none',opacity:1},{transform:'scale(1.09,.9)',opacity:1,offset:.2},{transform:'scale(.96,1.06)',opacity:1,offset:.45,easing:'cubic-bezier(.5,0,.9,.4)'},{transform:'scale(.4)',opacity:0}],{duration:430,delay:50,fill:'forwards'});
 const[ring,...bits]=wave.children;if(!ring)return;const r=b.querySelector('.pb').getBoundingClientRect(),L=root().querySelector('.bt-logo').getBoundingClientRect();ring.style.left=r.left+r.width/2+'px';ring.style.top=r.top+r.height/2+'px';
 ring.animate([{transform:'scale(.3)',opacity:.95},{transform:'scale(9)',opacity:0}],{duration:620,easing:'cubic-bezier(.1,.6,.4,1)'});const u=Math.min(innerWidth,innerHeight)/100;
 bits.forEach((c,i)=>{const a=-Math.PI/2+((i+.5)/bits.length-.5)*4.4,v=(34+(i*37%23))*u,x=L.left+L.width*(.5+.32*Math.cos(a)),y=L.top+L.height*.5,dx=Math.cos(a)*v*1.35,dy=Math.sin(a)*v,s=(i%2?1:-1)*(200+i*53%260);c.style.left=x+'px';c.style.top=y+'px';
  c.animate([{transform:'scale(.2)',opacity:1,easing:'cubic-bezier(.1,.7,.5,1)'},{transform:`translate3d(${dx*.75}px,${dy*.9}px,0) rotate(${s*.6}deg) scale(1.15)`,opacity:1,offset:.42,easing:'cubic-bezier(.5,0,.9,.7)'},{transform:`translate3d(${dx}px,${dy+48*u}px,0) rotate(${s}deg) scale(.8)`,opacity:0}],{duration:1050+i*31%260,delay:60})})}
/** ?boot=ask: only the picture, for looking at it. */
export async function ask(){const A=await import('../audio.js'),B=root();(await press(B,A,true))()}

/** Leave the boot picture. now = without the show (tests). */
export async function leave(now){const B=root();if(!B)return;self.__boot?.(1,'Go');if(now)return done();let free=null;
 try{const A=await import('../audio.js');if(await wanted(A)){free=await press(B,A);const w=innerWidth;await new Promise(r=>setTimeout(r,170));if(load('wantfull',false))for(let i=0;i<10&&innerWidth===w&&!document.fullscreenElement;i++)await new Promise(r=>setTimeout(r,50))}}catch(e){console.warn('press',e.message)}   // the full screen changes where the logo has to land
 if(free)setTimeout(free,420);                                                                                              // the press that opened the menu must not press Play as well
 await frames(2);   // the menu has drawn itself once: what we uncover is really there
 const L=B.querySelector('.bt-logo'),to=document.querySelector('#ui .mn-logo .slogo')||document.querySelector('#ui .mn-logo'),r=to?.getBoundingClientRect(),shows=r&&r.width>20&&r.height>10&&self.G?.phase==='menu';
 B.classList.add('go');
 // letters caught in mid-hop come down softly instead of snapping
 for(const b of L.querySelectorAll('.slogo b,.bt-l>i')){const t=getComputedStyle(b).transform;b.style.animation='none';if(t!=='none')b.animate([{transform:t},{transform:'none'}],{duration:260,easing:'ease-out'})}
 if(shows){const a=L.getBoundingClientRect(),k=Math.min(r.width/a.width,r.height/a.height*1.12),x=r.left+(r.width-a.width*k)/2-a.left,y=r.top+(r.height-a.height*k)/2-a.top;
  const fly=L.animate([{transform:'none',easing:'cubic-bezier(.4,0,.8,.5)'},{transform:`translate(${-x*.03}px,${a.height*.05}px) scale(1.04,.95)`,offset:.16,easing:'cubic-bezier(.5,0,.15,1)'},{transform:`translate(${x}px,${y}px) scale(${k*1.05},${k*.96})`,offset:.84},{transform:`translate(${x}px,${y}px) scale(${k})`}],{duration:900,fill:'forwards'});
  await Promise.race([fly.finished,new Promise(f=>setTimeout(f,1600))]).catch(()=>{});
  delete document.documentElement.dataset.boot;await L.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).finished.catch(()=>{})}
 else{await L.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.06)'}],{duration:420,fill:'forwards',easing:'ease-in'}).finished.catch(()=>{});await new Promise(f=>setTimeout(f,450))}
 done()}
/** iPhones and iPads show a white page while a game from the Home Screen opens, unless there is a start picture in exactly the size of the screen. There are thirty sizes, so this very device draws its own: sky and logo. It is read at the moment somebody chooses Add to Home Screen. */
export async function startPicture(){const ua=navigator.userAgent;if(!(/iPhone|iPad|iPod/.test(ua)||/Mac/.test(ua)&&navigator.maxTouchPoints>1)||navigator.standalone||self.desktop)return;
 try{const im=new Image();im.src='./img/logo/logo-1200.png';await im.decode();const k=devicePixelRatio||1,a=Math.min(screen.width,screen.height)*k,b=Math.max(screen.width,screen.height)*k,c=document.createElement('canvas'),g=c.getContext('2d');
  for(const[w,h,o]of[[a,b,'portrait'],[b,a,'landscape']]){c.width=w;c.height=h;const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#4f9fe0');s.addColorStop(.34,'#7fbdec');s.addColorStop(.66,'#bfe3fb');s.addColorStop(1,'#dceefa');g.fillStyle=s;g.fillRect(0,0,w,h);
   const q=Math.min(w*.7,h*.62*im.width/im.height)/im.width;g.drawImage(im,(w-im.width*q)/2,h*.46-im.height*q/2,im.width*q,im.height*q);const l=document.createElement('link');l.rel='apple-touch-startup-image';l.media=`(orientation:${o})`;l.href=c.toDataURL('image/jpeg',.82);document.head.append(l);await new Promise(r=>setTimeout(r,400))}c.width=c.height=0}catch(e){console.warn('start picture',e.message)}}
