// Controls: mouse, keyboard, gamepads and touch. `Input` (G.input) is the front door and hears every device; each person at the screen has their own `Hands`
// (seat.hands) that turn what THEIR device does into THEIR toy's intent, yaw and pitch; a `Pad` reads one physical gamepad. Nothing personal lives in Input.
import {Vector3} from 'three';
import {bus,clamp,damp,lerp,smooth,wrapPi,load,save} from './util.js';import {G} from './game/state.js';import {seats,seatOf,join,leave,free,sitIn,MAX} from './game/seats.js';

/** Defaults for everything read from G.settings (js/ui/settings.js may leave any of them out). A person may have their own: seat.prefs={invertY:true}. */
const DEF={sens:1,aimSens:1,padSens:1,touchSens:1,invertY:false,toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,aimAssist:1,rumble:true,rawMouse:true,fov:90,pauseKey:'KeyP',touchSize:1,touchAlpha:.8,touchLeft:false,autoFire:false};
const opt=(n,s)=>s?.prefs?.[n]??G.settings?.[n]??DEF[n];
// physical keys (KeyboardEvent.code), so WASD stays in place on AZERTY and Dvorak
const KEYS={KeyW:'fwd',ArrowUp:'fwd',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ShiftLeft:'sprint',ShiftRight:'sprint',
 ControlLeft:'crouch',ControlRight:'crouch',KeyC:'crouch',KeyQ:'dash',KeyE:'shield',KeyF:'use',KeyV:'melee',KeyR:'reload',Tab:'playground'};
const MOUSE=['fire',null,'ads','dash','dash'];                                    // left, middle, right, back (mouse 4), forward
const PAD=['jump','crouch','reload','next','shield','dash','ads','fire','playground','pause','sprint','melee','next','next','prev','next'];   // standard mapping order
const BTN=['a','b','x','y','lb','rb','lt','rt','view','menu','l3','r3','up','down','left','right'];                                           // the same buttons by name: seat.tap
const MENUPAD=['Enter','Escape','KeyX','Slash','KeyQ','KeyE',null,null,null,'Escape'];
const PRESS=['jump','fire','reload','dash','shield','melee','use'];              // one-tap wishes
const TAP=.2;                                                                     // s: Zombies, X on a pad with something in front: let go earlier = reload, hold on = use it
const LEAVE=.8,GRACE=8,SIT=.8,MINE=5000;                                                           // s: hold B this long in the menu to leave; a pad that is gone gives up its place after this; hold A this long in a match to sit down; ms: a pad used this recently is not taken for a forgotten one
const NAMES={kb:{jump:'SPACE',fire:'LMB',ads:'RMB',aim:'RMB',reload:'R',dash:'Q',shield:'E',melee:'V',knife:'V',crouch:'C',slide:'C',sprint:'SHIFT',use:'F',playground:'TAB',pause:'ESC',next:'WHEEL',swap:'WHEEL',move:'WASD',look:'MOUSE',select:'ENTER',back:'ESC'},
 pad:{jump:0,crouch:1,slide:1,reload:2,use:2,next:3,swap:3,shield:4,dash:5,ads:6,aim:6,fire:7,playground:8,pause:9,sprint:10,melee:11,knife:11,select:0,back:1,move:'LS',look:'RS'},
 touch:{jump:'JUMP',fire:'FIRE',ads:'AIM',aim:'AIM',reload:'RELOAD',use:'TAP',dash:'DASH',shield:'SHIELD',melee:'KNIFE',knife:'KNIFE',crouch:'SLIDE',slide:'SLIDE',sprint:'PUSH',next:'SWAP',swap:'SWAP',playground:'TOYS',pause:'PAUSE',move:'STICK',look:'DRAG',select:'TAP',back:'BACK'}};
const PADNAMES={xbox:['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3'],sony:['CROSS','CIRCLE','SQUARE','TRIANGLE','L1','R1','L2','R2','SHARE','OPTIONS','L3','R3'],nintendo:['B','A','Y','X','L','R','ZL','ZR','MINUS','PLUS','L3','R3']};
const CODES={jump:'Space',reload:'KeyR',dash:'KeyQ',shield:'KeyE',melee:'KeyV',knife:'KeyV',crouch:'KeyC',slide:'KeyC',use:'KeyF'};
/** Safari. It says yes to the bare mouse, but from a Mac came the report of a view that no longer turns: here the bare mouse has to prove itself while the arena is being built, else the match gets the ordinary one. */
const SAFARI=/AppleWebKit/.test(navigator.userAgent||'')&&!/Chrom|Edg|OPR|Android/.test(navigator.userAgent||'');
const FIRSTPERSON=()=>G.phase==='play'||G.phase==='countdown';
/** This person has no screen of their own open that Escape should close first. Cards do not count: whoever is choosing may pause, too, and finds the same cards again. */
const mayStop=s=>!s?.busy||!!G.draft||!!s.el?.classList.contains('drafting');
const typing=t=>t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/range|checkbox|radio|button/.test(t.type)));
/** Circular dead zone: writes the stick into out {x,y,m}; m is 0..1 and starts from 0 at the edge of the dead zone. */
export function stick(x,y,out,inner=.13,outer=.95){const l=Math.hypot(x,y),m=clamp((l-inner)/(outer-inner),0,1);out.m=m;out.x=l?x/l*m:0;out.y=l?y/l*m:0;return out}
/** An analog trigger as ONE press per pull. From rest it fires at 30%, however slowly you pull, and lets go below 18%. Pumping it half way also works, but only as a quick, clear move:
 *  a fast drop of a third, then a fast squeeze of a quarter. Slow drift, a trembling finger or a trigger resting half pulled moves the marks along and never counts. m={on,peak,low}. */
export function trigger(m,v,dt=1/60){const d=dt*1.1;m.arm??=true;
 if(m.on){m.peak=Math.max(v,m.peak-d);if(v<.18||v<.5&&m.peak-v>.33){m.on=false;m.low=v;m.arm=v<.18}}
 else{if(v<.18)m.arm=true;m.low=Math.min(v,m.low+d);if(m.arm?v>.3:v>.35&&v-m.low>.25){m.on=true;m.arm=false;m.peak=v}}return m.on}
/** Look response: fine control in the middle, fast at the rim. */
export const curve=m=>.28*m+.72*m**2.7;
/** The same for a thumb on glass: radians for one centimetre at v centimetres per second. Slow = a fine hand at the ring, a flick turns you round. */
export const swipe=v=>.19+.2*smooth(v/14)+.2*smooth((v-14)/36);
/** Page pixels in a centimetre of glass: about 62 on every phone, whatever its resolution; a large iPad draws them bigger. */
const perCm=()=>/iPad|Macintosh/.test(navigator.userAgent)&&Math.min(screen.width,screen.height)>760?52:62;
const kindOf=id=>/054c|sony|dualsense|dualshock|playstation/i.test(id)?'sony':/057e|nintendo|joy-con/i.test(id)?'nintendo':'xbox';
const zero=s=>{s.x=s.y=s.m=0};const usable=p=>!!p?.connected&&p.buttons.length>9;

/** One physical gamepad: which buttons went down or up since the last picture, sticks with a dead zone. */
class Pad{
 constructor(i){this.i=i;this.on=false;this.id='';this.kind='xbox';this.raw=null;this.held=new Uint8Array(16);this.was=new Uint8Array(16);this.ls={x:0,y:0,m:0};this.rs={x:0,y:0,m:0};this.tr=[{on:false,peak:0,low:0},{on:false,peak:0,low:0}];
  this.used=false;this.aAt=-1e4;this.leaveOk=false;this.hold=0;this.navKey=null;this.navT=0;this.navWait=false;this.wasUi=true;this.usedAt=-1e9;this.sit=0;this.told=false;this.guest=false;this.busyAt=-1e4}
 read(p,dt){this.was.set(this.held);if(!usable(p)){if(this.on){this.on=false;this.held.fill(0);zero(this.ls);zero(this.rs);this.used=false}return}
  if(p.id!==this.id){this.id=p.id;this.kind=kindOf(p.id)}
  this.on=true;this.raw=p;stick(p.axes[0]||0,p.axes[1]||0,this.ls);stick(p.axes[2]||0,p.axes[3]||0,this.rs);let u=this.ls.m>.25||this.rs.m>.25;
  for(let n=0;n<16;n++){const b=p.buttons[n],v=b?(n===6||n===7?trigger(this.tr[n-6],b.value||+b.pressed,dt):b.pressed):false;this.held[n]=v?1:0;if(v)u=true}this.used=u;if(u)this.usedAt=performance.now();if(this.down(0)||this.down(9))this.aAt=performance.now()}
 down(n){return this.held[n]&&!this.was[n]}
 up(n){return!this.held[n]&&this.was[n]}
 shake(strong,weak,ms){this.raw?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:clamp(strong,0,1),weakMagnitude:clamp(weak,0,1)})?.catch?.(()=>{})}
}

/** One person's hands: everything that must never be shared. */
export class Hands{
 constructor(input,seat){this.input=input;this.seat=seat;
  this.down={};                        // action -> time it was pressed (0/undefined = up)
  this.queue={};this.seen={};          // taps waiting; taps now standing in the intent
  this.latch={crouch:false,sprint:false,ads:false};this.look={x:0,y:0};     // look = radians turned this frame
  this.slot=-1;this.slotI=-1;this.slotT=0;this.hold=0;this.x=0;this.xT=0;this.used=false;this.stamp=-1;this.rim=0;this.rumT=0;this.rumS=0;this.rumR=0;this.hitAt=-1;this.hitHead=false;this.wasBusy=false;this.wasSlide=false;
  this.auto=false;this.autoT=0;this.pressT=0;this.aim={v:null,n:9,d:0,yaw:0,ey:0,ep:0,dyaw:0,w:0,sees:false,at:0,snap:0};this.a=new Vector3();this.b=new Vector3()}
 get me(){return this.seat.actor||(this.seat===seats[0]?G.me:null)}
 /** What this person plays with: 'keyboard' | 'pad' | 'touch'. */
 get device(){const k=this.seat.device.kind,I=this.input;return k==='pad'?'pad':k==='kb'?I.desk:I.device}
 get pad(){const d=this.seat.device,I=this.input;return d.kind==='pad'?I.pads[d.pad]:d.kind==='any'&&I.device==='pad'?I.pads[I.padI]:null}
 /** Is their toy listening? Not in a screen, not paused, not choosing a card or a toy of their own. */
 get active(){return!this.input.menu&&!G.paused&&!this.seat.busy&&!(G.draft&&seats.length<2)&&FIRSTPERSON()}
 get near(){return this.seat.near??(this.seat===seats[0]?G.near:null)}
 /** Zombies: what stands in front of this person and waits for the button (zombies/tickets.js writes it), or null. */
 get offer(){return G.mode==='zombies'?this.seat.prompt||null:null}
 clear(){this.down={};this.queue={};this.x=0;this.auto=false;this.autoT=0;this.latch.crouch=this.latch.sprint=this.latch.ads=false;this.hold=0;this.slot=-1}

 press(a){this.down[a]=performance.now();if(!this.active)return;const L=this.latch,dev=this.device,soft=dev!=='keyboard',s=this.seat;
  if(a==='next'||a==='prev')return this.cycle(a==='next'?1:-1);
  if(a==='use'&&G.mode!=='zombies'&&!this.near){if(G.time-(this.me?._got??-9)<.45)return;if(this.me)this.me._tap=G.time;a='shield'}      // (a second nervous tap when you already have the gun is no shield; _tap: a circle round the next corner still counts, shrine.js) F: the shield, as ever; in Zombies it buys, opens and helps, and E is the shield
  if(a==='shield'&&this.near?.close&&!this.near.weaker&&dev!=='touch')a='use';                                                                     // standing at a mystery box: the shield key takes the toy
  if(a==='reload'&&soft&&this.near&&!this.near.slip){if(this.near.eta>0)this.queue.reload=1;a='use'}      // still on the way there: reload meanwhile, a new gun comes loaded
  if(a==='reload'&&dev==='pad'&&G.mode==='zombies'){this.x=this.offer?1:2;this.xT=0;this.used=false;if(this.x===1)return}      // x: 1 = reload or use? wish() and release() decide; 2 = it was a reload
  if(a==='crouch'&&(soft||opt('toggleCrouch',s)))L.crouch=!L.crouch;
  if(a==='sprint'&&(soft||opt('toggleSprint',s))){L.sprint=!L.sprint;L.crouch=false}
  if(a==='ads'&&(dev==='touch'||opt('toggleAim',s)))L.ads=!L.ads;
  if(a==='ads')this.aim.snap=.18;
  if(a==='jump')L.crouch=false;
  if(a==='fire')this.hold=.17;
  if(PRESS.includes(a))this.queue[a]=Math.min((this.queue[a]||0)+1,2)}
 release(a){this.down[a]=0;if(a!=='reload'||!this.x)return;const o=this.offer,need=o?.need||0;                       // let go early: it was a reload after all
  if(this.x===1&&!this.used&&this.active&&(this.xT<TAP||need<=.3&&this.xT<need))this.queue.reload=Math.min((this.queue.reload||0)+1,2);this.x=0}
 cycle(d){const me=this.me,n=me?.slots?.length||0;if(n<2)return;const now=performance.now();
  const from=this.slotT>now-400&&this.slotI>=0?this.slotI:Math.max(0,me.slots.indexOf(me.weapon?.def?.id));this.pickSlot((from+d+n)%n)}      // quick wheel clicks add up
 pickSlot(i){if(!(i<(this.me?.slots?.length||0)))return;this.slot=this.slotI=i;this.slotT=performance.now()}

 /** Once per picture. */
 update(dt){const me=this.me,on=this.active;this.look.x=this.look.y=0;
  const busy=!!this.seat.busy;if(busy!==this.wasBusy){this.wasBusy=busy;this.clear()}                     // whatever was held when the cards opened, or closed them, is over: no shot from it
  if(!me?.intent||this.seat.auto)return;                                                                  // a bot has these hands
  if(!on){this.idle(me.intent);return}
  if(me.alive)this.turn(me,dt);else if(this.input.deskHands===this){this.look.x=this.input.mx*-.002;this.look.y=this.input.my*-.002}
  this.wish(me,dt)}
 idle(i){i.x=i.z=0;i.jumpHeld=i.sprint=i.crouch=i.fireHeld=i.ads=false;for(const p of PRESS)i[p]=false;i.useHeld=false;i.slot=-1;this.seen={}}

 /** Mouse, stick and finger -> yaw and pitch. */
 turn(me,dt){const I=this.input,s=this.seat,ads=me.ads||0,z=clamp(me.zoomFov||1,.1,1)*lerp(1,opt('aimSens',s),ads);     // same hand movement = same distance on screen: camera.js shrinks the picture by exactly zoomFov
  const desk=I.deskHands===this,dev=this.device,pad=dev==='pad',touch=dev==='touch';let x=0,y=0;
  if(desk){x=-I.mx*.0021*opt('sens',s)*z;y=-I.my*.0021*opt('sens',s)*z;if(I.edge&&!I.locked)x-=I.edge*3.2*dt*z}
  if(pad||touch){const r=s.rs,T=I.t,k=this.assist(me,dt),zs=lerp(1,Math.max(.22,z),ads);let ax=0,ay=0;
   if(pad&&r.m>0){const c=curve(r.m)/r.m*opt('padSens',s);this.rim=r.m>.96&&Math.abs(r.x)>.7?Math.min(1,this.rim+dt*4):0;                                   // holding the rim speeds up for quick turns
    ax=-r.x*c*(4+2.6*this.rim*(1-ads))*dt;ay=-r.y*c*2.7*dt}else this.rim=0;
   if(touch){const cm=this.cm||=perCm(),l=Math.hypot(T.lx,T.ly)/cm,q=swipe(T.v=damp(T.v||0,l/Math.max(dt,.004),28,dt))*opt('touchSens',s)/cm;ax-=T.lx*q;ay-=T.ly*q*.85}      // speed per second, not per picture: the same flick turns you as far at 30 as at 120 pictures
   const go=touch&&k<1&&ax*this.aim.ey<0?lerp(k,1,.6):k;                                                     // the brake holds a thumb that comes, not one that wants away
   x+=ax*zs*go;y+=ay*zs*k;
   const a=this.aim,w=a.w||0,busy=r.m>.05||s.ls.m>.2||touch&&T.m>.2||ax||ay,hand=touch&&(T.eye||this.down.fire||this.auto);
   if(w>0){if(busy||hand)x+=clamp(a.dyaw,-.06,.06)*w*(touch?lerp(.5,.62,ads):lerp(.35,.55,ads));                                                                                          // walk with a target that crosses in front of you
    if(hand){const f=(1-Math.exp(-2.4*dt))*w;x+=a.ey*f;y+=a.ep*f*.6}                                                                                       // a thumb has no fingertips: a slow, gentle pull while it lies on the glass
    if(a.snap>0){const f=(1-Math.exp(-11*dt))*w;x+=a.ey*f;y+=a.ep*f}}}
  this.aim.snap-=dt;if(opt('invertY',s))y=-y;
  const p=clamp(me.pitch+y,-1.54,1.54);this.look.x=x;this.look.y=p-me.pitch;me.yaw+=x;me.pitch=p}
 /** Finds the enemy nearest the crosshair; returns the look speed scale (1 = free, about .5 = on a body). */
 assist(me,dt){const A=this.aim,s=me.weapon?.def?.cls==='melee'?0:opt('aimAssist',this.seat)*(1+(me.stats?.aimHelp||0));A.w=0;A.dyaw=0;if(!s&&!this.selfFire){A.v=null;return 1}
  const e=this.a.set(me.pos.x,me.pos.y+me.eye,me.pos.z),mates=G.mode==='zombies';let best=null,bn=3,by=0,bp=0,bt=0,bd=0;
  for(const v of G.actors){if(v===me||!v.alive||v.protect>0||me.side&&me.side===v.side||mates&&v.team===me.team||mates&&v.isMe)continue;const dx=v.pos.x-e.x,dy=v.pos.y+v.height*.62-e.y,dz=v.pos.z-e.z,d=Math.hypot(dx,dz);if(d>70||d<.6)continue;
   const ty=Math.atan2(-dx,-dz),ey=wrapPi(ty-me.yaw),ep=Math.atan2(dy,d)-me.pitch,n=Math.hypot(ey/Math.atan((v.radius+.25)/d+.012),ep/Math.atan(v.height*.55/d+.012));if(n<bn){bn=n;best=v;by=ey;bp=ep;bt=ty;bd=d}}
  if(!best){A.v=null;return 1}
  if(A.v!==best||G.time-A.at>.1||G.time<A.at){A.at=G.time;const same=A.v===best;A.sees=!G.world?.los||G.world.los(e,this.b.set(best.pos.x,best.pos.y+best.height*.62,best.pos.z))||this.atBoards(best,e);if(!same)A.yaw=bt;A.v=best}
  A.dyaw=wrapPi(bt-A.yaw);A.yaw=bt;A.ey=by;A.ep=bp;A.n=bn;A.d=bd;if(!A.sees||!s)return 1;
  A.w=smooth((2.1-bn)/1.3)*Math.min(s,1);if(A.snap>0)A.w=Math.max(A.w,smooth((3-bn)/1.5)*Math.min(s,1));
  return 1-smooth((2.1-bn)/1.3)*.52*Math.min(s,1.5)}

 /** Zombies: a guest at a window stands behind planks that stop the eye but not the shot. It counts as seen when you can see the inside of its window. */
 atBoards(v,e){const w=v.mode==='window'&&v.lane!=null&&v.win;return!!w&&G.world.los(e,this.b.set(w.x-Math.sin(w.ry)*.45,w.y+1.2,w.z-Math.cos(w.ry)*.45))}

 get selfFire(){return this.device==='touch'&&!!opt('autoFire',this.seat)}
 /** Settings, Touch: the gun shoots by itself while the ring lies on a rival. A human tenth of a second to notice, one pull per shot for guns that are not automatic, never into a reload, never a rocket at your own feet. */
 shoots(me,dt){const A=this.aim,w=me.weapon,d=w?.def;this.pressT-=dt;if(!this.selfFire||!d||!me.alive){this.auto=false;this.autoT=0;return}
  const blade=d.cls==='melee',far=blade?(d.melee?.reach||2)+.5:Math.min(d.range||60,60),on=!!A.v?.alive&&A.sees&&A.n<(blade?1.5:.75)&&A.d<far&&A.d>(d.proj?.explode||0)*.8;
  this.autoT=on?Math.min(this.autoT+dt,.24):Math.min(this.autoT,.24)-dt*1.6;if(this.autoT<0)this.autoT=0;this.auto=this.autoT>.1&&w.reload<0;
  if(this.auto&&on&&!d.auto&&w.cool<=.02&&w.equip>=.85&&this.pressT<=0){this.queue.fire=1;this.pressT=.17}}

 /** Buttons -> intent. */
 wish(me,dt){const i=me.intent,D=this.down,L=this.latch,s=this.seat,T=this.input.t,dev=this.device,soft=dev!=='keyboard',touch=dev==='touch',ls=s.ls;
  if(this.x){const w=this.xT;this.xT+=dt;if(this.x===1&&this.offer&&w<TAP&&this.xT>=TAP)this.queue.use=1;if(this.x===1&&!this.used&&!this.offer){this.x=2;this.queue.reload=1}}                // X is down and the thing in front is gone (you ran past): reload
  this.shoots(me,dt);const ran=G.time!==this.stamp;this.stamp=G.time;                                                        // has the game stepped since the last frame? (freeze frames, slow motion)
  for(const p of PRESS){if(this.seen[p]&&!ran)continue;                                                   // not looked at yet: leave it standing
   if(this.queue[p]>0&&me.alive){this.queue[p]--;i[p]=this.seen[p]=true}else{i[p]=this.seen[p]=false;if(!me.alive)this.queue[p]=0}}
  if(ran||this.slot>=0){i.slot=this.slot;this.slot=-1}
  let x=axis(D.right,D.left),z=axis(D.fwd,D.back);if(x&&z){x*=Math.SQRT1_2;z*=Math.SQRT1_2}
  if(ls.m>0){x+=ls.x;z-=ls.y}if(touch&&T.m>0){x+=T.x;z+=T.z}const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}i.x=x;i.z=z;
  if(L.sprint&&(z<.3||L.crouch))L.sprint=false;
  if(this.wasSlide&&!me.slide?.on&&soft)L.crouch=false;this.wasSlide=me.slide?.on;                        // pad and touch: one tap slides, then you stand up again
  i.sprint=!!(L.sprint||(!soft&&!opt('toggleSprint',s)&&D.sprint)||(opt('autoSprint',s)&&z>.6)||(touch&&T.m>.93&&z>.5));
  i.crouch=!!(L.crouch||(!soft&&!opt('toggleCrouch',s)&&D.crouch));
  i.jumpHeld=!!D.jump||i.jump;
  i.useHeld=!!D.use||this.x===1||this.x===2&&this.offer?.cost===0&&this.offer.ok;                                         // a reload that was already running may turn into helping a friend, never into a purchase
  this.hold=me.alive?this.hold-dt:0;i.fireHeld=!!D.fire||i.fire||this.hold>0||this.auto;                              // a quick tap stays pressed until the gun has really fired (at most .17 s)
  i.ads=!!(L.ads||(!touch&&!opt('toggleAim',s)&&D.ads))}

 /** Shake this person's gamepad (heavy and light motor 0..1, milliseconds) or buzz the phone. rank says what the news is worth: 0 what your own toy does (shots, steps), 1 what you did to somebody, 2 what happens to you.
  *  Better news always cuts in, so a hit is felt through the shot that made it; of the same worth a weaker shake never cuts off a stronger one. */
 rumble(strong,weak=0,ms=100,force=false,rank=1){if(!opt('rumble',this.seat)||this.input.menu&&!force)return;const now=performance.now(),s=strong+weak*.5;if(now<this.rumT&&(rank<this.rumR||rank===this.rumR&&s<this.rumS))return;this.rumT=now+ms;this.rumS=s;this.rumR=rank;
  const d=this.device;if(d==='pad')this.pad?.shake(strong,weak,ms);else if(d==='touch'&&s>.4)navigator.vibrate?.(Math.min(60,ms*.35)|0)}
}

export class Input{
 constructor(canvas){this.canvas=canvas;this.device=matchMedia?.('(hover:none) and (pointer:coarse)').matches?'touch':'keyboard';   // what was touched last
  this.desk=this.device;               // the same without gamepads: 'keyboard' (with the mouse) or 'touch'
  this.menu=true;                      // true: a screen for everybody has the controls (UI called unlock)
  this.want=false;this.locked=false;   // we want the mouse / we have it
  this.framed=self!==self.top;this.free=!canvas.requestPointerLock;   // free: this page may never take the mouse (a frame that forbids it): steer with the plain cursor. Nothing else makes it free: a browser that says no today says yes at the next click
  this.rawOk=null;this.raw=false;this.again=0;this.askT=-1e4;         // rawOk: does this browser hand over the bare mouse (null: not known yet, true: it moved the view); raw: the mouse we hold is bare; again: a second try is on its way
  this.soft=false;this.noes=0;this.swap=false;this.swaps=0;this.lockT=0;this.moves=this.empty=this.clicks=this.keys=this.byPen=0;this.viaPointer=false;this.last='';   // soft: free for now, every click asks again; noes: clicks that did not bring the mouse; moves, empty: what the mouse we hold has told us; last: the same in words, for the settings page
  this.mx=this.my=0;this.edge=0;this.wheel=0;this.wheelT=0;this.lostAt=-1e4;this.avg=0;
  this.escAt=-1e4;this.gave=false;this.escOurs=false;                 // when Escape was last pressed; gave: we let go of the mouse ourselves, so we may take it back without a click; escOurs: in this full screen (or the last one) Escape comes to us
  this.pads=[];this.padI=-1;this.kind='xbox';this.layout=null;this.touchAt=-1e4;                          // padI: the gamepad of somebody playing alone
  this.deskAt=this.padAt=-1e6;this.t={x:0,z:0,m:0,lx:0,ly:0,v:0,eye:false};this.waiting=[];                                                         // touch stick; seats whose gamepad is gone
  for(let i=0;i<4;i++)this.pads.push(new Pad(i));
  for(const s of seats)this.of(s);this.listen();this.touch=new TouchPad(this);this.haptics();navigator.keyboard?.getLayoutMap?.().then(m=>{this.layout=m},()=>{})}
 /** This person's hands. */
 of(s){return s.hands||=new Hands(this,s)}
 /** The hands on mouse, keyboard and touch screen; null when everybody has a gamepad. */
 get deskHands(){for(const s of seats)if(s.device.kind!=='pad')return this.of(s);return null}
 get latch(){return(this.deskHands||this.of(seats[0])).latch}
 get look(){return this.of(G.seat||seats[0]).look}

 // ---------------------------------------------------------------- who has the controls
 /** Playing right now: not in a screen, not paused, not choosing a card (the current person: inside withSeat that one, else the first). */
 get active(){return this.of(G.seat||seats[0]).active}
 /** Give the controls to the game (and take the mouse). Call it from a click or key press when you can. With a seat and several people: only that person's panel closes. */
 lock(seat){if(seat&&seats.length>1&&!this.menu){seat.busy=false;const d=this.deskHands;if(d?.seat===seat&&this.desk!=='touch'){this.want=true;this.grab()}return}
  if(seat)seat.busy=false;this.menu=false;const d=this.deskHands;this.want=!!d&&d.device!=='touch';this.mx=this.my=this.edge=0;for(const s of seats)this.of(s).queue={};this.sync();this.lockT=performance.now();this.moves=this.empty=this.clicks=this.keys=0;
  if(this.locked&&this.want&&SAFARI&&this.raw&&!this.rawOk)this.renew();else if(this.want)this.grab()}
 /** Give the mouse back to a screen. Does not pause. With a seat and several people: only that person gets a panel, the others play on. */
 unlock(seat){if(seat&&seats.length>1&&!this.menu&&FIRSTPERSON()){seat.busy=true;if(this.deskHands?.seat===seat)this.letGo();return}
  this.menu=true;this.clear();this.letGo()}
 letGo(){this.want=false;clearTimeout(this.again);this.again=0;this.canvas.style.cursor='';if(document.pointerLockElement){this.gave=!(SAFARI&&performance.now()-this.escAt<700);document.exitPointerLock?.()}}   // Safari lets go at every Escape by itself, and then wants a click
 clear(){this.touch?.dropAll();for(const s of seats)this.of(s).clear();this.edge=0;this.mx=this.my=0}
 /** The click on PLAY takes the mouse at once and it stays ours while the arena is built. Safari hands it over only within about a second of a click, so asking when the arena stands (2 to 40 seconds later) came too late.
  *  Must be called straight from the click or key press. */
 early(){const d=this.deskHands;if(!d||this.device!=='keyboard')return;this.want=true;this.grab()}
 grab(){if(this.free&&!this.soft||this.locked||!this.want||this.asking)return;const raw=opt('rawMouse')&&this.rawOk!==false&&(!SAFARI||this.rawOk||this.menu),hand=performance.now()-this.deskAt<900;let told=false;clearTimeout(this.again);this.again=0;
  this.asking=true;const at=this.askT=performance.now(),done=()=>{if(at===this.askT)this.asking=false},no=e=>{if(told||at!==this.askT)return;told=true;done();const m=(e?.name||'')+' '+(e?.message||'');
   if(raw&&/NotSupported/.test(m)){this.rawOk=false;return this.grab()}                                   // no raw movement on this system
   if(this.framed&&/SecurityError|sandbox/i.test(m))return this.setFree();
   if(performance.now()-this.lostAt<1700&&this.want){this.again=setTimeout(()=>{this.again=0;this.grab()},250);return}
   if(hand&&!this.menu&&++this.noes>=2)this.setFree(true)};   // Chrome refuses for a good second after Esc. Any other no: settings.js holds the game and asks for a click
  this.refused=null;try{let read=false;const p=this.canvas.requestPointerLock(raw?{get unadjustedMovement(){read=true;return true}}:undefined);this.wasRaw=raw&&read;if(raw&&!read)this.rawOk=false;if(p?.then)p.then(done,no);else{this.refused=no;setTimeout(done,400)}
   setTimeout(()=>{this.sync();if(at===this.askT&&this.asking){this.noes++;no()}},1500)}catch(e){no(e)}}                    // a browser that never answers has said no
 /** We want the mouse, do not have it, and nothing is on its way that could still bring it. */
 get lacking(){return this.want&&!this.locked&&!this.free&&!this.asking&&!this.again&&this.device==='keyboard'}
 /** The mouse we hold tells us nothing: let go and take it again. `plain`: from now on without the bare mouse. */
 renew(plain){if(plain)this.rawOk=false;this.swaps++;this.swap=true;document.exitPointerLock?.()}
 /** Once a picture while we hold the mouse. Reported from Safari on a Mac with the bare mouse as the default (1.5.3): the cursor is gone and the view does not turn: nobody may be left without a mouse. */
 watch(){if(this.moves||this.viaPointer||performance.now()-this.lockT<350)return;
  if(this.empty>=8&&this.raw)this.renew(true);                                                              // bare, and nothing but zeros: the ordinary way
  else if(this.empty>=16||!this.menu&&this.clicks+this.keys/3>=3&&performance.now()-this.lockT>3000){if(this.swaps<2)this.renew(this.raw);else if(this.empty>=16){this.setFree(true);this.soft=false;this.swap=true;document.exitPointerLock?.()}}}
 /** Our idea of who has the mouse, from the browser itself: also when it forgot to tell us. */
 sync(){const had=this.locked,c=this.canvas;this.locked=document.pointerLockElement===c;if(had===this.locked)return;this.asking=false;
  if(this.locked){this.raw=!!this.wasRaw;this.free=this.soft=false;this.noes=0;this.lockT=performance.now();this.moves=this.empty=this.clicks=this.keys=this.byPen=0;clearTimeout(this.again);this.again=0;this.mx=this.my=this.edge=0;if(!this.want)document.exitPointerLock();return}
  this.last=`${this.raw?'raw':'ordinary'}, ${this.moves} moves, ${this.empty} empty, ${Math.round((performance.now()-this.lockT)/1000)} s`;
  if(this.swap){this.swap=false;if(this.want&&!this.free)this.grab();return}
  this.lostAt=performance.now();if(this.want)this.gave=false;if(this.want&&!this.menu)this.pause(true,this.deskHands?.seat)}              // the player pressed Esc or left the window
 setFree(soft=false){if(this.free)return;this.free=true;this.soft=soft;if(soft)bus.emit('notice',{text:'Your browser keeps the mouse',sub:'You can still turn with it. Each click asks again',color:'#ffb52e'});else bus.emit('notice',{text:'This window can\'t hold your mouse',sub:'Open the game in its own tab for full control. Here, the edge of the picture keeps turning',color:'#ffb52e'})}
 pause(on=true,seat=null){if(on===!!G.paused||(on&&!FIRSTPERSON()))return;bus.emit('pause',{on,seat})}
 setDevice(d,kind){if(d!=='pad')this.desk=d;if(seats[0].device.kind!=='any'&&!this.menu&&!G.paused)return;             // several people play on several devices: nothing on screen should flip back and forth
  if(this.device===d&&(!kind||kind===this.kind))return;this.device=d;if(kind)this.kind=kind;bus.emit('device',{device:d})}
 /** Name of the key or button for an action on this person's device: prompt('jump') -> 'SPACE' | 'A' | 'JUMP'. Without a seat: the person being drawn, or the device last used. */
 prompt(a,seat=G.seat){const h=seats.length>1&&seat?this.of(seat):null,d=h?h.device:this.device,kind=h?.pad?.kind||this.kind;
  if(d==='pad'){const n=NAMES.pad[a];return typeof n==='number'?PADNAMES[kind][n]:n??a.toUpperCase()}
  if(d==='touch')return NAMES.touch[a]??a.toUpperCase();
  const l=CODES[a]&&this.layout?.get(CODES[a]);return l&&l.trim().length===1?l.toUpperCase():NAMES.kb[a]??a.toUpperCase()}

 // ---------------------------------------------------------------- presses
 /** An action goes down on this person's device (no person given: mouse, keys, touch). */
 press(a,h=this.deskHands){const seat=h?.seat||null;if(a==='pause')return setTimeout(()=>this.pause(true,seat));    // after this event, so the same Esc cannot also close the menu. Never a switch: Safari takes the mouse away at the same Escape, and that pauses too
  if(a==='playground'){if(FIRSTPERSON()&&!G.paused&&!seat?.busy)bus.emit('playground',{seat,book:G.mode!=='practice'});return}   // book: look things up, take nothing
  h?.press(a)}
 release(a,h=this.deskHands){h?.release(a)}

 // ---------------------------------------------------------------- browser events
 listen(){const on=(t,e,f,o)=>t.addEventListener(e,f,o),c=this.canvas,ours=e=>e.target===c||e.target===document.body||e.target===document.documentElement||e.target===document||this.touch?.el.contains(e.target);
  const ghost=()=>performance.now()-this.touchAt<900,live=()=>!!this.deskHands?.active;                   // ghost: mouse events a browser makes up after a tap
  on(window,'keydown',e=>{if(!e.pad&&e.isTrusted){this.deskAt=performance.now();if(e.code==='Escape'){this.escAt=this.deskAt;e.preventDefault()}this.setDevice('keyboard')}},true);   // screens swallow keys, so notice the device first. An Escape nobody cancels also ends the full screen in Safari
  on(window,'keydown',e=>{if(e.pad||typing(e.target))return;const a=KEYS[e.code],on=live();
   const stop=()=>{if(!e.repeat&&!this.menu&&!G.paused&&FIRSTPERSON()&&mayStop(this.deskHands?.seat))this.press('pause')};
   if(e.code==='Escape')return stop();
   if(e.code==='Tab'&&FIRSTPERSON()&&!G.paused&&!this.menu){e.preventDefault();if(!e.repeat)this.press('playground');return}
   if(e.metaKey||e.altKey&&!a)return;
   if(e.code===opt('pauseKey')){if(FIRSTPERSON())e.preventDefault();return stop()}                            // the key that pauses in every browser and never leaves full screen. Ctrl (slide) + P must not print
   if(on&&(a||e.code==='Slash'||e.code==='Quote'))e.preventDefault();                                     // no page scroll, no quick find
   if(e.repeat)return;
   if(on&&/^(Digit|Numpad)\d$/.test(e.code)){this.deskHands.pickSlot((+e.code.slice(-1)+9)%10);return}
   if(on)this.keys++;if(a)this.press(a)});
  on(window,'keyup',e=>{if(e.pad)return;if(/^Meta/.test(e.code)){const h=this.deskHands;if(h)h.down={};return}                     // macOS sends no key-up for keys held with Cmd
   const a=KEYS[e.code];if(a)this.release(a)});
  on(window,'mousedown',e=>{if(e.seat||ghost())return;this.deskAt=performance.now();this.setDevice('keyboard');if(!live()||!(this.locked||ours(e)))return;
   e.preventDefault();window.focus?.();
   if(this.locked)this.clicks++;else if(this.soft){this.want=true;this.grab()}
   if(!this.locked&&!this.free){this.want=true;this.grab();if(!this.free)return}                          // this click takes the mouse, it does not shoot
   const a=MOUSE[e.button];if(a)this.press(a)});
  on(window,'mouseup',e=>{if(e.seat)return;const a=MOUSE[e.button];if(a)this.release(a);if(e.button>2&&FIRSTPERSON())e.preventDefault()});
  on(window,'auxclick',e=>{if(FIRSTPERSON())e.preventDefault()});
  on(window,'contextmenu',e=>{if(FIRSTPERSON()||this.device==='touch')e.preventDefault()});
  const move=e=>{if(e.seat||ghost())return;const x=e.movementX||0,y=e.movementY||0,m=Math.abs(x)+Math.abs(y);if(this.locked){if(m){this.moves++;if(this.raw)this.rawOk=true}else this.empty++}if(this.device!=='keyboard'){if(m<4)return;this.setDevice('keyboard')}   // not deskAt: a nudged mouse on the TV table is nobody at the desk, a click or a key is
   
   if(!live())return;if(!this.locked){const out=e.clientX<0||e.clientY<0||e.clientX>=innerWidth||e.clientY>=innerHeight;if(out||!ours(e)||!(this.free||this.asking||this.again)){this.edge=0;return}      // a mouse that is not ours turns nothing; outside of the picture (a held button still reports from there) nothing goes on turning
    const f=clamp(e.clientX/innerWidth*2-1,-1,1);this.edge=this.free&&Math.abs(f)>.8?Math.sign(f)*((Math.abs(f)-.8)/.2)**1.5:0}
   if(m>(this.locked&&this.raw?4000:600)&&m>14*(this.avg+6)){this.avg=m*.2;return}this.avg=lerp(this.avg,m,.35);   // Chrome on Windows reports one wild jump now and then, but never with the bare mouse. A quick flick from rest is no jump: 300 in one picture is an ordinary hand
   this.mx+=x;this.my+=y};
  on(window,'mousemove',e=>{if(!this.viaPointer)move(e)});
  on(window,'pointermove',e=>{if(e.pointerType!=='mouse')return;if(this.viaPointer)move(e);else if(this.locked&&!this.moves&&(e.movementX||e.movementY)&&++this.byPen>12)this.viaPointer=true});   // a browser that tells only the other kind of event
  for(const t of[document,document.documentElement])for(const n of['mouseleave','pointerleave'])on(t,n,()=>{this.edge=0});on(window,'mouseout',e=>{if(!e.relatedTarget)this.edge=0});     // Safari tells only some of these
  on(window,'wheel',e=>{if(!live())return;e.preventDefault();const now=performance.now();if(now-this.wheelT>250)this.wheel=0;this.wheelT=now;
   this.wheel+=e.deltaMode?e.deltaY*40:e.deltaY;if(Math.abs(this.wheel)>=40){this.deskHands.cycle(Math.sign(this.wheel));this.wheel=0}},{passive:false});
  on(document,'pointerlockchange',()=>this.sync());
  on(document,'pointerlockerror',()=>{if(this.asking)this.refused?.({name:'',message:''})});    // only for browsers that answer without a promise: the others would count one no twice
  bus.on('play',()=>this.early());
  on(window,'blur',()=>{this.clear()});
  on(document,'visibilitychange',()=>{if(!document.hidden)return;this.touch.dropAll();if(this.touch.waits)this.touch.pauseMenu();else if(!this.menu)this.pause()});
  on(window,'beforeunload',e=>{if(FIRSTPERSON()&&this.deskHands?.down.crouch&&this.desk==='keyboard')e.preventDefault()});   // Ctrl (slide) + W would close the tab
  on(document,'fullscreenchange',()=>{const k=navigator.keyboard;if(document.fullscreenElement){this.escOurs=false;k?.lock?.(['Escape','KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','KeyF','KeyQ','KeyC','KeyV','KeyP','Tab']).then(()=>{this.escOurs=!!document.fullscreenElement},()=>{})}else k?.unlock?.()});
  bus.on('fullout',()=>{const s=this.deskHands?.seat;if(!this.menu&&!G.paused&&mayStop(s)&&this.device==='keyboard')this.pause(true,s)});   // Escape left the full screen and told nobody else
  bus.on('pause',e=>{const o=!!e?.on;G.paused=o;if(o)this.unlock();else if(FIRSTPERSON())this.lock()});on(document,'fullscreenchange',()=>{if(this.want)this.grab()});
  bus.on('levelready',()=>{this.menu=false;for(const s of seats)s.busy=false;this.clear()});bus.on('menu',()=>{for(const s of seats){s.busy=false;if(s.standin)this.standIn(s,false)}this.unlock()});bus.on('matchend',()=>this.unlock());
  bus.on('draft',e=>{const s=e?.a?seatOf(e.a):seats[0],h=s&&this.of(s);if(h){h.queue={};h.latch.ads=h.latch.crouch=false;h.down.fire=0;h.hold=0}});
  for(const n of['shot','swing'])bus.on(n,e=>{const h=seatOf(e.a)?.hands;if(h)h.hold=0});
  // somebody sat down: from now on every device has one owner. The first person keeps what they were holding
  bus.on('join',e=>{const s=e.seat,f=seats[0],h=this.of(s);h.clear();s.busy=false;s.lostT=0;if(f!==s&&f.device.kind==='any'&&!s.auto){const mine=this.padAt>this.deskAt&&this.pads[this.padI]?.on&&this.padI!==s.device.pad;f.device=mine?{kind:'pad',pad:this.padI}:{kind:'kb',pad:-1};this.of(f).clear()}
   if(s.device.pad>=0)h.rumble(.5,.6,160,true)});
  bus.on('leave',e=>{const s=e.seat;s.busy=false;s.hands?.clear();s.tap.clear();zero(s.ls);zero(s.rs);const q=this.pads[s.device.pad];if(q){q.guest=FIRSTPERSON();q.sit=0}
   if(seats.length===1){this.of(seats[0]).clear();if(e.first?.kind==='pad'&&FIRSTPERSON()){this.padI=e.first.pad;this.padAt=performance.now();this.device='pad';this.kind=this.pads[this.padI]?.kind||this.kind}else if(FIRSTPERSON()&&this.padI===s.device.pad){this.padI=-1;this.device=this.desk}}})}

 // ---------------------------------------------------------------- once per rendered frame
 update(dt){this.sync();if(this.locked)this.watch();this.poll(dt);this.touch.update(dt);const d=this.deskHands,on=d?.active&&d.me,hideIt=on?!this.locked&&d.device!=='touch':!d&&!this.menu&&!G.paused,cur=hideIt?'none':'';if(this.cur!==cur)this.canvas.style.cursor=this.cur=cur;
  for(const s of seats)this.of(s).update(dt);
  this.mx=this.my=this.t.lx=this.t.ly=0}

 // ---------------------------------------------------------------- gamepads
 ownerOf(i){for(const s of seats)if(s.device.kind==='pad'&&s.device.pad===i&&!s.auto)return s;return seats[0].device.kind==='any'&&this.padI===i?seats[0]:null}
 poll(dt){const raw=navigator.getGamepads?.()||[],P=this.pads,first=seats[0],alone=first.device.kind==='any';let n=0;
  while(P.length<raw.length)P.push(new Pad(P.length));
  for(const p of P){p.read(raw[p.i],dt);if(p.on)n++}
  // alone at the screen: whichever pad you pick up is yours. In the menu a second pad does not take over, it may join
  if(alone){const cur=P[this.padI],inMenu=G.phase==='menu',fight=FIRSTPERSON()&&!G.paused,now=performance.now();if(!cur?.on)this.padI=-1;
   if(!cur?.used)for(const p of P)if(p.on&&p.used&&(this.padI<0||!inMenu&&p.i!==this.padI)){
    if(fight&&(p.guest||this.padI>=0&&now-cur.usedAt<MINE))continue;                                         // you are playing and a friend picks up another pad: it does not take your toy, stray() answers it
    this.padI=p.i;if(inMenu&&document.documentElement?.dataset?.nav!=='keys'&&!(p.down(9)&&this.deskAt>this.padAt)){p.was.set(p.held);p.navWait=true}break}     // no ring on the screen yet: the first press only wakes the pad, it starts nothing
   const c=P[this.padI];if(c?.used){this.fresh=this.deskAt>this.padAt;this.padAt=now;this.setDevice('pad',c.kind)}
   if(cur&&!cur.on&&this.device==='pad'&&!this.menu)this.gone(first)}
  for(const p of P){if(!p.on)continue;const s=this.ownerOf(p.i);if(s){if(!alone&&p.used)this.setDevice('pad',p.kind);this.feed(s,p,dt,n)}else this.stray(p,dt)}
  this.lost(dt);
  for(const s of seats){const h=this.of(s);if(!h.pad?.on||s.auto){s.tap.clear();zero(s.ls);zero(s.rs)}}}

 /** A pad that nobody owns: it finds its old seat, or A (or Menu) in the menu sits down next to you. In a match you hold it: a friend takes over from a bot, but a pad under a cushion never splits the picture. */
 stray(p,dt=1/60){if(p.sit>0)return this.asks(p,dt);if(!(p.down(0)||p.down(9)||p.used&&this.waiting.length))return;
  const w=this.waiting.find(s=>s.padId===p.id)||this.waiting[0];if(w){w.device=w.device.kind==='any'?w.device:{kind:'pad',pad:p.i};if(w.device.kind==='any')this.padI=p.i;p.was.set(p.held);p.navWait=true;return}
  if(!(p.down(0)||p.down(9)))return;if(FIRSTPERSON()&&!G.paused){p.sit=1e-6;p.told=false;return}if(G.phase!=='menu')return;
  for(const o of this.pads)if(o!==p&&o.on&&performance.now()-o.aAt<70&&this.twin(o,p))return;  // Steam and some drivers show ONE gamepad twice: no ghost at the table
  if(seats.length>=MAX){bus.emit('ui',{name:'error'});return}
  join({kind:'pad',pad:p.i});p.was.set(p.held);p.navWait=true}
 /** Somebody without a toy presses A in a running match: answer at once, and let them in when they keep holding. */
 asks(p,dt){const on=p.held[0]||p.held[9];p.sit+=dt;if(!FIRSTPERSON()||G.paused){p.sit=0;return}
  if(!p.told&&(p.sit>.12||!on)){p.told=true;for(const o of this.pads)if(o!==p&&o.on&&Math.abs(o.aAt-p.aAt)<120){p.sit=0;return}          // one gamepad that the system shows twice, or two people jumping: not a request
   const full=seats.length>=MAX,ok=!full&&free().length>0,A=PADNAMES[p.kind][0],now=performance.now();if(!ok)p.sit=0;
   if(now-(this.saidAt??-1e4)>(ok?1200:4000)){this.saidAt=now;bus.emit('notice',ok?{text:`Hold ${A} to join`,sub:'You take over from a bot',color:'#ffb52e'}:{text:full?'All six seats are taken':'You can join after this match',color:'#ffb52e'})}p.shake(.1,.4,70);if(!ok)return}
  if(!on){p.sit=0;return}if(p.sit<SIT)return;p.sit=0;const s=sitIn({kind:'pad',pad:p.i});if(!s)return;p.guest=false;p.was.set(p.held);p.navWait=true;
  bus.emit('notice',{a:s.actor,text:'You are '+s.actor.name,sub:s.actor.kos?`With ${s.actor.kos} knockout${s.actor.kos>1?'s':''} already`:'Go get them',color:'#ffb52e'})}
 twin(a,b){for(let n=0;n<16;n++)if(a.held[n]!==b.held[n])return false;return Math.abs(a.ls.x-b.ls.x)+Math.abs(a.ls.y-b.ls.y)+Math.abs(a.rs.x-b.rs.x)+Math.abs(a.rs.y-b.rs.y)<.02}

 /** A person's pad -> their sticks and taps, then their toy, their panel or the screen for everybody. */
 feed(s,p,dt,n){const h=this.of(s),T=s.tap;T.clear();s.padId=p.id;s.kind=p.kind;for(let b=0;b<16;b++)if(p.up(b))h.release(PAD[b]);
  if(this.device!=='pad'&&s.device.kind==='any'){zero(s.ls);zero(s.rs);return}
  Object.assign(s.ls,p.ls);Object.assign(s.rs,p.rs);const live=h.active,ui=!live,own=s.busy&&!G.paused,home=G.phase==='menu',i=seats.indexOf(s);
  if(!(own===false&&s.busy))for(let b=0;b<16;b++)if(p.down(b))T.add(BTN[b]);                              // a panel lying behind the pause screen hears nothing
  // the ring (ui/cursor.js) owns A and the right trigger while it is out; moving the focus puts it away
  const C=ui&&s.cursor?.on?s.cursor:null;if(C){if(p.down(0)||p.down(7))C.press=true;if(p.up(0)||p.up(7))C.release=true;T.delete('a');T.delete('rt')}
  // somebody at mouse and keyboard, then a pad: Menu makes it player 2, Menu again gives it back. Nobody touched mouse or keyboard since: you are alone on the sofa, and Menu only shows where the ring is
  if(home&&p.down(9)&&G.home!==false){if(i===0&&s.device.kind==='any'&&this.fresh){T.clear();const q=join({kind:'pad',pad:p.i});if(q){q.split=true;bus.emit('split',{seat:q});p.navWait=true}return}
   if(i>0&&s.split){this.goodbye(s,p);return}}
  // B held in the menu: get up from the sofa
  if(s.busy)p.busyAt=performance.now();
  if(p.down(1))p.leaveOk=home&&i>0&&!s.busy&&!(performance.now()-p.busyAt<500);                        // the B that closed the wardrobe, pressed once too often, sends nobody home
  if(home&&p.leaveOk&&p.held[1]){p.hold+=dt;s.leaving=clamp((p.hold-.15)/(LEAVE-.15),0,1);if(p.hold>LEAVE){this.goodbye(s,p);return}}else{if(p.hold>0&&p.hold<.35&&p.leaveOk&&home&&G.home===true&&!s.busy){this.goodbye(s,p);return}p.hold=0;s.leaving=0}
  for(let b=0;b<16;b++){if(!p.down(b))continue;
   if(b===9&&FIRSTPERSON()&&!G.paused&&!this.menu){this.press('pause',h);continue}
   if(b===8){if(!own)this.press('playground',h);continue}
   if(live)h.press(PAD[b]);
   else{h.down[PAD[b]]=0;if(!own&&b<10&&MENUPAD[b]&&!(b===0&&C)&&!(b===1&&home&&i>0&&G.home===true)){if(this.key(MENUPAD[b],s)&&b===2)this.key('Minus',s)}}}
  // screens: stick and d-pad become arrow keys that repeat while held
  const B=p.held,ls=p.ls,k=ui?B[12]?'ArrowUp':B[13]?'ArrowDown':B[14]?'ArrowLeft':B[15]?'ArrowRight':ls.m>.5?(Math.abs(ls.x)>Math.abs(ls.y)?(ls.x>0?'ArrowRight':'ArrowLeft'):(ls.y>0?'ArrowDown':'ArrowUp')):null:null;
  if(ui!==p.wasUi){p.wasUi=ui;p.navWait=ui}if(p.navWait){if(k||ls.m>.3)return;p.navWait=false}             // a stick still pushed from the fight must not move the menu
  if(k&&C)s.cursor.on=false;
  if(own){p.navKey=null;return}
  if(k!==p.navKey){p.navKey=k;p.navT=.36;if(k)this.key(k,s)}else if(k&&(p.navT-=dt)<0){p.navT=.11;this.key(k,s,true)}}
 goodbye(s,p){p.hold=0;s.leaving=0;s.split=false;p.navWait=true;p.shake(.2,.5,120);if(this.padI===p.i&&seats.length<=2)this.padI=-1;leave(s);bus.emit('ui',{name:'back'})}

 /** Batteries. The game waits; the pad finds its seat again by itself. In the menu an empty place is cleared after a while. */
 gone(s){if(this.waiting.includes(s))return;this.waiting.push(s);s.lostT=0;this.of(s).clear();bus.emit('padlost',{seat:s});if(FIRSTPERSON()&&!G.paused)this.pause(true,s)}
 lost(dt){for(const s of seats)if(s.device.kind==='pad'&&!s.auto&&!this.pads[s.device.pad]?.on)this.gone(s);const W=this.waiting;
  for(let k=W.length-1;k>=0;k--){const s=W[k];let back=!seats.includes(s);
   if(s.device.kind==='any')back||=this.pads[this.padI]?.on||this.device!=='pad'||G.phase==='menu';
   else if(this.pads[s.device.pad]?.on)back=true;
   else if(G.phase==='menu'&&(s.lostT+=dt)>GRACE){back=true;if(seats.indexOf(s)>0)leave(s);else s.device={kind:'kb',pad:-1}}
   else if(FIRSTPERSON()&&!G.paused&&!s.standin&&(s.lostT+=dt)>GRACE){const who=s.name||'Player '+(s.i+1);bus.emit('notice',{text:who+' is away',sub:'A bot plays on',color:'#ffb52e'});                    // the others chose to play on: no statue in the arena, no dead view
    if(seats.indexOf(s)>0){back=true;leave(s)}else this.standIn(s,true)}
   if(back){W.splice(k,1);if(s.standin)this.standIn(s,false);bus.emit('padback',{seat:s})}}}
 /** The first seat cannot get up: a bot holds the toy until the pad is back. main.js owns the brains. */
 standIn(s,on){s.standin=s.auto=on;this.of(s).clear();bus.emit('standin',{seat:s,on})}

 /** Sends a real key press to the screen that is open, so every menu works with a gamepad. e.pad=true, e.seat = who pressed it. Returns true if no screen wanted it. */
 key(code,seat=null,repeat=false){const t=document.activeElement||document.body,key={Minus:'-',Slash:'/',KeyQ:'q',KeyE:'e',KeyX:'x'}[code]||code,mk=n=>{const e=new KeyboardEvent(n,{key,code,repeat,bubbles:true,cancelable:true});e.pad=true;e.seat=seat;return e};
  const free=t.dispatchEvent(mk('keydown'));t.dispatchEvent(mk('keyup'));if(!free)return false;
  if(code==='Enter'&&t.matches?.('button,a,[role=button],input[type=checkbox]'))t.click();                // browsers ignore made-up Enter and arrows, so do what they would
  else if(t.type==='range'&&/Left|Right/.test(code)){code==='ArrowRight'?t.stepUp():t.stepDown();t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))}
  return true}
 /** Shake somebody's gamepad: rumble(strong, weak, ms, seat). Without a seat: the person being handled now. */
 rumble(strong,weak=0,ms=100,seat=G.seat||seats[0]){this.of(seat).rumble(strong,weak,ms)}
 haptics(){const on=(n,f)=>bus.on(n,f),h=a=>a&&seatOf(a)?.hands,go=(a,strong,weak,ms,rank=0)=>h(a)?.rumble(strong,weak,ms,false,rank),SOFT=/burn|poison|thorns/;
  on('shot',e=>{const k=e.def?.kick??1;go(e.a,.16+k*.24,.25+k*.15,45+k*45)});
  // a miss is a dull thud, a hit answers sharp and light on top of it, once per step however many pellets land. Fire and poison tick on without a word
  on('hit',e=>{const soft=SOFT.test(e.kind);if(soft)go(e.v,.1,.25,70);else go(e.v,.35+(e.dmg||0)/70,.4,120,2);if(e.a===e.v||soft)return;const H=h(e.a);if(!H)return;
   if(e.melee)H.rumble(.6,.5,90);else if(H.hitAt!==G.time||e.head&&!H.hitHead){H.hitAt=G.time;H.hitHead=!!e.head;H.rumble(e.head?.5:.3,e.head?1:.8,e.head?90:60)}});
  on('ko',e=>{go(e.v,1,1,380,2);if(e.a!==e.v)go(e.a,.8,.7,160,1)});on('streak',e=>go(e.a,.9,1,260,1));
  on('explode',e=>{for(const s of seats){const m=s.actor;if(!m||!e.pos)continue;const d=Math.hypot(e.pos.x-m.pos.x,e.pos.y-m.pos.y,e.pos.z-m.pos.z),k=1-d/((e.r||3)*3+4);if(k>0)this.of(s).rumble(k,k*.6,140+k*180)}});
  // your own moves: each has its own touch, all of them soft
  on('land',e=>{if(e.speed>4)go(e.a,clamp(e.speed/26,.12,.9),.1,80)});on('jump',e=>{if(e.n>1)go(e.a,.1,.3,50)});on('walljump',e=>go(e.a,.35,.3,80));on('wallrun',e=>{if(e.on)go(e.a,.15,.25,60)});
  on('slide',e=>{if(e.on)go(e.a,.25,.35,110)});on('vault',e=>go(e.a,.2,.2,60));on('dash',e=>go(e.a,.35,.5,110));on('nodash',e=>go(e.a,0,.2,35));on('pad',e=>go(e.a,.6,.4,140));on('slam',e=>go(e.a,1,.6,220));
  on('bump',e=>{const k=e.kind==='slide'?.5:.7;go(e.a,k,.4,110,1);go(e.v,k,.5,130,2)});
  on('shield',e=>{if(e.on)go(e.a,.2,.4,70);else if(e.broken)go(e.a,.7,.5,160,2)});on('block',e=>e.parry?go(e.a,.7,1,130,2):go(e.a,.5,.8,90,2));
  on('heal',e=>{if(e.rest?e.rest!=='more':e.amount>=8)go(e.a,0,.3,90)});on('stuck',e=>go(e.v,.3,.6,200,2));on('frozen',e=>go(e.v,.4,.6,180,2));on('reloaded',e=>go(e.a,.2,.45,40));
  on('z:nope',e=>go(e.a,.12,.3,55));on('z:buy',e=>go(e.a,.3,.5,90));on('z:gift',e=>go(e.to,.2,.5,90));on('z:up',e=>{go(e.a,.4,.6,200,1);if(e.by!==e.a)go(e.by,.3,.5,120,1)})}
}
/** Two opposite keys: the one pressed last wins, so quick left-right strafes never stall. */
const axis=(a,b)=>a&&b?(a>b?1:-1):a?1:b?-1:0;

// ------------------------------------------------------------------ phone controls: moulded toy buttons
const ic=(p,w=5)=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,F='fill="currentColor"';
const ICON={fire:ic(`<path ${F} stroke-width="3" d="M15 24c0-9 4-15 9-19 5 4 9 10 9 19v7H15z"/><path ${F} stroke-width="3" d="M14 37h20v6H14z"/>`),
 jump:ic('<path d="M11 24 24 11l13 13M24 13v17M12 39h24"/>',6),slide:ic('<path d="M11 21l13 13 13-13M24 32V9M12 42h24"/>',5.5),dash:ic('<path d="M24 11l14 13-14 13M36 24H19M12 15H7M11 24H5M12 33H7"/>',5.5),
 shield:ic(`<path d="M24 6c5 4 10 5 15 5 0 15-4 25-15 31C13 36 9 26 9 11c5 0 10-1 15-5z"/><path ${F} stroke="none" d="M24 14c3 2 6 3 8 3-.5 9-3 14-8 17z"/>`),
 reload:ic('<path d="M38 24a14 14 0 1 1-5-10.700"/><path d="M34.500 5v9.500H25"/>',5.5),next:ic('<path d="M8 17h29l-8-8M40 31H11l8 8"/>',5.5),ads:ic(`<circle cx="24" cy="24" r="12"/><path d="M24 5v9M24 34v9M5 24h9M34 24h9"/><circle cx="24" cy="24" r="1.500" ${F}/>`,4.5),
 melee:ic(`<path ${F} stroke-width="3" d="M20 26 38 6c4 9 1 18-9 26z"/><path d="M15 25l12 12M19 33l-9 9"/>`,6),pause:ic('<path d="M17 12v24M31 12v24"/>',8),playground:ic(`<g ${F} stroke-width="3"><rect x="9" y="9" width="11" height="11" rx="2"/><rect x="28" y="9" width="11" height="11" rx="2"/><rect x="9" y="28" width="11" height="11" rx="2"/><circle cx="33.500" cy="33.500" r="6"/></g>`)};
// [x, y, size] of each centre, counted from the lower corner in units (--u). Fire lies under the resting thumb, the other six on one ring around it, a small gap apart; reload and the next gun are the ammo and the gun's name (hud.js, data-b)
const FIRE=[2.2,1.8,1.7],RING=[['jump',-27,1.2],['ads',22,1.12],['melee',69,1.12],['shield',116,1.12],['dash',163,1.12],['slide',210,1.12]],REACH=1.62;
const SPOTS={fire:FIRE};for(const[n,a,s]of RING){const w=a*Math.PI/180;SPOTS[n]=[FIRE[0]-Math.cos(w)*REACH,FIRE[1]+Math.sin(w)*REACH,s]}
const WIDE=4.32,STICKW=3.2,ACT={slide:'crouch'};                                    // how far the buttons and the stick reach in from their edge (units)
const CSS=`#touch{--k:1;--ta:.8;--u:calc(clamp(44px,13.4vmin,66px)*var(--k));--ink:#22304a;--milk:#fff6e4;position:fixed;inset:0;display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font:600 15px/1.15 Fredoka,system-ui,sans-serif}
#touch.show{display:block}
#touch .hub,#touch .base{transition:opacity .25s}#touch.out .hub,#touch.out .base{opacity:.22!important}
#touch .hub{position:absolute;right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px)}#touch.left .hub{right:auto;left:env(safe-area-inset-left,0px)}
#touch .b{position:absolute;width:max(44px,calc(var(--s)*var(--u)));aspect-ratio:1;border-radius:50%;color:var(--milk);opacity:var(--ta)}
#touch .hub .b{right:calc(var(--x)*var(--u));bottom:calc(var(--y)*var(--u));transform:translate(50%,50%)}#touch.left .hub .b{right:auto;left:calc(var(--x)*var(--u));transform:translate(-50%,50%)}
#touch .cap{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 36%,#33456873,#22304aa0);box-shadow:inset 0 0 0 2px #fff6e4d8,inset 0 5px 7px -3px #ffffff70,inset 0 -6px 8px -4px #0b142460,0 0 0 1px #22304a55,0 2px 5px #0b142440;transition:transform .09s cubic-bezier(.3,1.6,.5,1)}
#touch svg{width:58%;height:58%;display:block;overflow:visible;filter:drop-shadow(0 0 1px #22304a) drop-shadow(0 1px 1px #22304ab0)}
#touch .fire .cap{background:radial-gradient(circle at 50% 36%,#4a628c80,#22304a99);box-shadow:inset 0 0 0 3px #fff6e4,inset 0 7px 9px -4px #ffffffa0,inset 0 -8px 10px -5px #0b142450,0 0 0 1px #22304a66,0 3px 7px #0b142448}#touch .fire svg{width:46%;height:46%}
#touch .b.latched{opacity:1}#touch .latched .cap{background:#fff6e4d8}#touch .latched svg,#touch .b.on svg{color:var(--ink);filter:none}
#touch .b.on{opacity:1}#touch .b.on .cap{background:radial-gradient(circle at 50% 40%,#fffaf0,#f7e6c4);transform:scale(.93);transition-duration:0s}
#touch .cd{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#22304ae6 calc(var(--c,0)*1turn),transparent 0);-webkit-mask:radial-gradient(circle,transparent 60%,#000 62%);mask:radial-gradient(circle,transparent 60%,#000 62%)}
#touch .wait svg{opacity:.4}
#touch .top{position:absolute;left:calc(env(safe-area-inset-left,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;gap:10px}#touch .top .b{position:relative;--s:.9;--u:clamp(49px,13.4vmin,56px)}
#touch .base{position:absolute;width:calc(2.5*var(--u));height:calc(2.5*var(--u));margin:calc(-1.25*var(--u)) 0 0 calc(-1.25*var(--u));border-radius:50%;background:radial-gradient(circle,#22304a24 0 54%,#22304a59 66%,#fff6e4c0 67% 69.500%,#22304a40 70.500%,transparent 71%);opacity:calc(var(--ta)*.8)}
#touch .base.on{opacity:1}#touch .base.run{background:radial-gradient(circle,#22304a24 0 54%,#22304a59 63%,#fff6e4 64% 69.500%,#22304a66 70.500%,transparent 71%)}
#touch .knob{left:50%;top:50%;width:calc(1.1*var(--u));margin:calc(-.55*var(--u));will-change:transform;opacity:1;pointer-events:none}#touch .knob .cap{background:radial-gradient(circle at 50% 36%,#fffaf0d0,#f3e2c0b0)}
#touch .use{display:none;position:absolute;border-radius:16px;min-height:56px}#touch .use.on{background:#fff1d633}
#touch .tip{position:absolute;display:flex;align-items:center;gap:8px;padding:5px 11px 6px;border-radius:14px;background:#22304ab8;color:var(--milk);white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,4px);transition:opacity .25s,transform .25s}#touch .tip.see{opacity:1;transform:translate(-50%,0)}
#touch .t-move{left:calc(env(safe-area-inset-left,0px) + 1.9*var(--u));bottom:calc(3.15*var(--u) + env(safe-area-inset-bottom,0px))}#touch.left .t-move{left:calc(100% - env(safe-area-inset-right,0px) - 1.9*var(--u))}
#touch .t-look{left:70%;top:30%}#touch.left .t-look{left:30%}#touch .t-look i{width:12px;height:12px;border-radius:50%;background:var(--milk);animation:tdrag 1.5s infinite alternate cubic-bezier(.5,0,.4,1);margin:0 11px 0 0}@keyframes tdrag{to{transform:translateX(14px)}}
#touch .t-fire{right:calc(2.2*var(--u) + env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + .12*var(--u));transform:translate(50%,4px)}#touch .t-fire.see{transform:translate(50%,0)}#touch.left .t-fire{right:auto;left:calc(2.2*var(--u) + env(safe-area-inset-left,0px));transform:translate(-50%,0)}
#turn{position:fixed;inset:0;display:none;place-content:center;justify-items:center;gap:12px;padding:24px;background:linear-gradient(#4f9fe0,#bfe3fb);color:#22304a;font:400 26px/1.15 "Lilita One",system-ui,sans-serif;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#turn.show{display:grid}
#turn i{width:104px;height:58px;margin:26px 0 34px;border-radius:13px;background:#fff6e4;box-shadow:inset 0 0 0 7px #22304a,0 7px 0 #22304a40;animation:tturn 2.4s infinite cubic-bezier(.5,0,.2,1)}@keyframes tturn{0%,20%{transform:rotate(-90deg)}55%,100%{transform:none}}
#turn p{margin:0;max-width:19em;font:500 17px/1.35 Fredoka,system-ui,sans-serif}#turn button{margin-top:18px;min-height:48px;padding:0 22px;border:0;border-radius:16px;background:#fff6e4;color:#22304a;font:600 18px Fredoka,system-ui,sans-serif;box-shadow:0 4px 0 #22304a33}#turn button:active{transform:translateY(3px);box-shadow:none}#turn.back i{animation:none}#turn.back p,#turn.back button{visibility:hidden}`;
/** The glass of a phone. Every finger is followed on its own from the moment it lands: one holds the stick, the others press buttons or look around, or both. */
export class TouchPad{
 constructor(input){this.i=input;this.f=new Map();this.edge=0;this.live=this.waits=false;this.backT=0;this.useT=0;this.lesson=load('thumbs',null)||{};
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  const b=(n,s='')=>`<div class="b ${n}" data-b="${ACT[n]||n}" style="${s}"><div class="cap">${ICON[n]}</div>${n==='dash'||n==='shield'?'<div class="cd"></div>':''}</div>`;
  const el=this.el=document.createElement('div');el.id='touch';
  el.innerHTML=`<div class="base"><div class="b knob"><div class="cap"></div></div></div><div class="use" data-b="use"></div><div class="hub">${Object.entries(SPOTS).map(([n,[x,y,s]])=>b(n,`--x:${x.toFixed(3)};--y:${y.toFixed(3)};--s:${s}`)).join('')}</div><div class="top">${b('pause')}${b('playground')}</div><div class="tip t-move">Push to run</div><div class="tip t-look"><i></i>Drag to look</div><div class="tip t-fire">Shoot</div>`;
  document.body.insertBefore(el,document.getElementById('ui'));const q=n=>el.querySelector(n);this.base=q('.base');this.knob=q('.knob');this.use=q('.use');this.hub=q('.hub');this.tips={move:q('.t-move'),look:q('.t-look'),fire:q('.t-fire')};this.q={};for(const n of['dash','shield','ads','crouch'])this.q[n]=q(`[data-b=${n}]`);
  const turn=this.turn=document.createElement('div');turn.id='turn';turn.innerHTML='<i></i><span></span><p>The match waits. If nothing turns, switch off the rotation lock.</p><button type="button">Pause menu</button>';document.body.append(turn);turn.querySelector('button').addEventListener('click',()=>this.pauseMenu());
  const on=(t,n,f,o)=>t.addEventListener(n,f,o),finger=f=>e=>{if(e.pointerType!=='mouse')f(e)};
  on(window,'pointerdown',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();input.setDevice('touch')}},true);
  on(window,'pointerup',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();if(input.deskHands?.active)this.full()}},true);
  on(window,'pointerdown',finger(e=>this.start(e)),true);on(window,'pointermove',finger(e=>this.move(e)),true);for(const n of['pointerup','pointercancel'])on(window,n,finger(e=>this.end(e)),true);
  // Safari: no pinch, no double tap zoom, no loupe, no swipe back to the last page, no rubber band. Only while the fight has the glass, so that lists in menus still scroll
  this.block=e=>{if(this.live&&e.cancelable&&(e.type==='touchmove'||this.ours(e)))e.preventDefault()};this.count=e=>this.ghosts(e.touches);
  for(const n of['gesturestart','gesturechange'])on(document,n,e=>e.preventDefault(),{passive:false});for(const n of['dblclick','selectstart'])on(document,n,e=>{if(this.live)e.preventDefault()});
  for(const n of['fullscreenchange','webkitfullscreenchange'])on(document,n,()=>{this.asked=true});           // somebody has chosen already: never fill the screen against their will
  on(window,'pagehide',()=>this.dropAll());on(window,'resize',()=>this.fit());bus.on('settings',()=>this.fit());this.home()}
 /** Size, see-through and hand from the settings; where the thumbs' part of the picture begins (viewmodel.js keeps the gun out of it). */
 fit(){const o=n=>opt(n,seats[0]),k=clamp(+o('touchSize')||1,.8,1.3),left=!!o('touchLeft'),c=this.el.classList;this.el.style.setProperty('--k',k);this.el.style.setProperty('--ta',clamp(+o('touchAlpha')||.8,.3,1));c.toggle('left',left);this.left=left;
  const W=innerWidth,u=clamp(Math.min(W,innerHeight)*.134,44,66)*k,r=this.live?this.hub.getBoundingClientRect():null,inset=r?(left?r.left:W-r.right):0;this.edge=1-((left?STICKW:WIDE)*u+inset)/W;for(const[n,x]of[['l',left?WIDE:STICKW],['r',left?STICKW:WIDE]])document.documentElement.style.setProperty('--thumb-'+n,`calc(${(x*u).toFixed(1)}px + env(safe-area-inset-${n==='l'?'left':'right'},0px))`);if(![...this.f.values()].some(f=>f.stick))this.home()}
 /** Phones: fill the screen and stay in landscape, once, on the first tap in a match. */
 full(){if(this.asked)return;this.asked=true;if(load('nofull',false))return;const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!document.fullscreenElement&&!document.webkitFullscreenElement&&f)try{f.call(d,{navigationUI:'hide'})?.then?.(()=>screen.orientation?.lock?.('landscape'))?.catch?.(()=>{})}catch{}}
 home(){this.base.style.left=this.left?'calc(100% - env(safe-area-inset-right,0px) - 1.9*var(--u))':'calc(env(safe-area-inset-left,0px) + 1.9*var(--u))';this.base.style.top='calc(100% - env(safe-area-inset-bottom,0px) - 1.6*var(--u))';this.knob.style.transform='';this.base.classList.remove('on','run')}
 /** Is this touch for the fight? The glass, the picture and marked parts of the HUD are; a button of some other screen is not. */
 ours(e){const t=e.target;return!t?.closest||!!t.closest('#touch,[data-b]')||!t.closest('#ui *,#turn')}
 start(e){if(!this.live||!this.ours(e)||this.f.has(e.pointerId))return;if(e.cancelable)e.preventDefault();this.take(e,e.target.closest?.('[data-b]')||this.onHud(e.clientX,e.clientY))}
 /** The ammo and the gun's name in the HUD are buttons too (hud.js lays boxes with data-b over them; they take no touches themselves). */
 onHud(x,y){const L=this.i.deskHands?.seat.el?.querySelectorAll?.('[data-b]')||[];for(const b of L){const r=b.getBoundingClientRect();if(r.width&&x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4)return b}return null}
 take(e,b){try{this.el.setPointerCapture(e.pointerId)}catch{}
  const x=e.clientX,y=e.clientY,W=innerWidth,f={x,y,px:x,py:y,b,stick:false,dx:0,dy:0,slop:b&&b.dataset.b!=='fire'?7:0};this.f.set(e.pointerId,f);
  if(b){b.classList.add('on');if(this.i.device==='touch'&&opt('rumble',seats[0]))navigator.vibrate?.(8);if(b.dataset.b==='fire')this.learn('fire');this.i.press(b.dataset.b)}
  else if((this.left?x>W*.58:x<W*.42)&&![...this.f.values()].some(o=>o.stick)){f.stick=true;const m=this.r=this.base.offsetWidth*.36;f.x=clamp(x,m+8,W-m-8);f.y=clamp(y,m+8,innerHeight-m-8);   // the stick appears under the thumb
   this.base.style.left=f.x+'px';this.base.style.top=f.y+'px';this.base.classList.add('on');this.steer(f,x,y)}}
 move(e){const f=this.f.get(e.pointerId);if(!f){if(this.live&&(e.buttons||e.pressure)&&this.ours(e))this.take(e,null);return}                     // a thumb that already lay there when the cards closed counts at once
  const x=e.clientX,y=e.clientY,dx=x-f.px,dy=y-f.py;f.px=x;f.py=y;if(f.stick)return this.steer(f,x,y);
  if(f.slop>0){if(Math.hypot(x-f.x,y-f.y)<f.slop)return;f.slop=0}f.dx+=dx;f.dy+=dy}                       // every button also looks around while you drag it; only a rolling thumb on Jump does not move the ring
 steer(f,X,Y){const T=this.i.t,R=this.r;let x=X-f.x,y=Y-f.y,l=Math.hypot(x,y);if(l>R*1.5){const k=(l-R*1.5)/l;f.x+=x*k;f.y+=y*k;this.base.style.left=f.x+'px';this.base.style.top=f.y+'px';x-=x*k;y-=y*k;l=R*1.5}   // and follows it
  const c=l>R?R/l:1;this.knob.style.transform=`translate(${x*c}px,${y*c}px)`;const m=clamp((l/R-.12)/.8,0,1);T.m=m;T.x=l?x/l*m:0;T.z=l?-y/l*m:0;this.base.classList.toggle('run',m>.93&&T.z>.5)}
 end(e){const f=this.f.get(e.pointerId);if(f){this.f.delete(e.pointerId);this.drop(f)}}
 drop(f){if(f.b){f.b.classList.remove('on');this.i.release(f.b.dataset.b)}if(f.stick){const T=this.i.t;T.m=T.x=T.z=0;this.home()}}
 dropAll(){const F=[...this.f.values()];this.f.clear();for(const f of F)this.drop(f)}
 /** The system counts fingers too. One of ours that is not on its list was taken away without a word (a call, the control centre, the edge of the glass): let go of it. */
 ghosts(L){let more=this.f.size-L.length;if(more<=0)return;const far=f=>{let d=1e9;for(let i=0;i<L.length;i++)d=Math.min(d,Math.hypot(L[i].clientX-f.px,L[i].clientY-f.py));return d};for(const[id,f]of[...this.f].sort((a,b)=>far(b[1])-far(a[1]))){if(more--<=0)break;this.f.delete(id);this.drop(f)}}
 set(k,n,v){const c=this.c||={};if(c[k]===v)return;c[k]=v;n(v)}                                              // touch the page only when something changed
 /** The first lesson: a word beside the stick, the free glass and Fire, each until you have used it once. Remembered for good. */
 learn(k){if(this.lesson[k])return;this.lesson[k]=1;save('thumbs',this.lesson)}
 teach(dt){const L=this.lesson,T=this.i.t;if(L.move&&L.look&&L.fire&&this.taught)return;const h=this.lt||={move:0,look:0};
  if(!L.move&&T.m>.5&&(h.move+=dt)>.35)this.learn('move');if(!L.look&&(h.look+=Math.hypot(T.lx,T.ly))>70)this.learn('look');
  const see={move:!L.move&&!T.m,look:!L.look,fire:!L.fire&&!!L.look};for(const k in see)this.set('tip'+k,v=>this.tips[k].classList.toggle('see',v),see[k]);this.taught=true;for(const k in see)if(see[k])this.taught=false}
 /** A phone held upright in a fight: everything waits, no pause menu, until it lies on its side; then half a second for the thumbs to find their place. Cards may be chosen upright. */
 upright(){const i=this.i,s=seats[0],fight=FIRSTPERSON(),tall=innerHeight>innerWidth,mine=fight&&seats.length<2&&i.device==='touch'&&!i.menu;
  if(!this.waits){if(!mine||!tall||G.paused||G.draft||s.draft?.open||s.busy)return;this.waits=true;G.paused=true;i.clear();const big=Math.min(innerWidth,innerHeight)>700;this.turn.querySelector('span').textContent=`Turn your ${big?'tablet':'phone'} sideways`;this.turn.className='show';this.backT=0;return}
  if(!mine){this.waits=false;this.turn.className='';if(fight&&!i.menu)G.paused=false;return}
  if(tall){this.backT=0;this.turn.className='show'}else{const now=performance.now();this.backT||=now;this.turn.className='show back';if(now-this.backT>500){this.waits=false;this.turn.className='';G.paused=false}}}
 /** From the waiting picture to the real pause menu (also when the app goes to the background meanwhile). */
 pauseMenu(){if(!this.waits)return;this.waits=false;this.turn.className='';G.paused=false;this.i.pause(true,seats[0])}
 show(v){this.live=v;this.el.classList.toggle('show',v);document.body.classList.toggle('touch',v);const f=v?'addEventListener':'removeEventListener';for(const n of['touchstart','touchmove'])document[f](n,this.block,{passive:false});for(const n of['touchstart','touchend','touchcancel'])document[f](n,this.count,{passive:true});if(v)this.fit();else this.dropAll()}
 update(dt=1/60){this.upright();const i=this.i,H=i.deskHands,on=!!H&&H.device==='touch'&&H.active,T=i.t;T.eye=false;this.set('on',v=>this.show(v),on);if(!on)return;
  // one finger turns the head: the one that moved most since the last picture. Two never add up, so a second thumb on the glass cannot make the view jump
  let best=0;for(const f of this.f.values()){if(f.stick)continue;T.eye=true;const l=Math.hypot(f.dx,f.dy);if(l>best){best=l;T.lx=f.dx;T.ly=f.dy}f.dx=f.dy=0}this.teach(dt);
  const me=H.me,q=this.q,dial=(n,cd,max)=>this.set(n,v=>{q[n].style.setProperty('--c',v);q[n].classList.toggle('wait',v>0)},Math.ceil(clamp(cd/max,0,1)*40)/40);
  if(me){this.set('out',v=>this.el.classList.toggle('out',v),me.alive===false);dial('dash',me.dash?.cd||0,me.stats?.dashCd||3);dial('shield',me.shield?.cd||0,me.stats?.blockCd||4);this.set('ads',v=>q.ads.classList.toggle('latched',v),H.latch.ads);this.set('crouch',v=>q.crouch.classList.toggle('latched',v),H.latch.crouch)}
  const o=H.offer||(H.near&&H.near.ready!==false?H.near:null);this.set('use',v=>{this.use.style.display=v?'block':'none';this.useT=0;if(!v)for(const[id,f]of this.f)if(f.b===this.use){this.f.delete(id);this.drop(f)}},!!o);
  if(o&&(this.useT-=1)<0){this.useT=12;const r=H.seat.el?.querySelector?.('[data-use]')?.getBoundingClientRect?.(),k=r?.width>0?[r.left-14,r.top-12,r.width+28,r.height+24]:[innerWidth*.5-130,innerHeight*.6,260,72];     // the prompt itself is the button (zhud.js marks it with data-use)
   this.set('useAt',v=>{this.use.style.cssText+=';'+v},`left:${k[0]|0}px;top:${k[1]|0}px;width:${k[2]|0}px;height:${k[3]|0}px`)}}
}
