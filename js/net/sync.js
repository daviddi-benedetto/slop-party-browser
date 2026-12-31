// One match shared by several browsers. Every toy belongs to one browser: that one moves it, fires its gun and has the last word on what hurts it. The host also owns the bots, the circles and the score.
// Positions travel 30 times a second on the quick channel and are shown a moment late, so they glide (drive). Everything that happens (shots, hits, knockouts, cards) travels on the sure channel and happens again in every other browser.
// The others' toys are ghosts here (a.remote): their shots fly and splash, but only the shooter's browser says that it hit, and only the victim's browser says what that did (combat.js: damage, forward).
import {Vector3} from 'three';
import {bus,clamp,lerp,damp,wrapPi} from '../util.js';import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';import {WEAPONS} from '../weapons/index.js';
import * as C from '../game/combat.js';import * as Match from '../game/match.js';import * as Shrine from '../game/shrine.js';
const now=()=>performance.now(),fin=v=>Number.isFinite(+v)?+v:0,r3=v=>Math.round(v*1000)/1000,V=(x,y,z)=>new Vector3(fin(x),fin(y),fin(z));
const HZ=30,REC=38;                                                    // snapshots a second, bytes per toy
/** What happens to a toy and everybody should see or hear. The owner's browser says it, the others say it again to their own ears and eyes. */
const SEEN=['jump','walljump','blastjump','dash','slide','wallrun','slamstart','slam','pad','vault','land','splash','wade','swing','shield','reload','reloaded','dry','heal','card','block','ghosted','react','frozen'];
const WIRED=new Set(['block','ghosted']);                              // these happen in every browser by themselves when a ghost's shot arrives; only what came over the wire has to be told
const TO=new Set(['d','v','f','i','u']);                               // words for one toy's owner only
const BIT={ground:1,crouch:2,sprint:4,slide:8,wall:16,side:32,shield:64,guard:128,dash:256,jet:512,slam:1024,safe:2048,burn:4096,poison:8192,bubble:16384,knocked:32768,stagger:65536,fire:131072,frost:262144};
export class Net{
 constructor(room,late){this.room=room;this.host=room.host;this.me=room.me;this.late=!!late;this.A=[];this.q=new Map;this.early=[];this.clock=new Map;this.fresh=new Map;this.ready_=new Set;this.waits=new Map;this.running=false;this.wire=false;this.snapT=0;this.bytes=0;this.off=[];G.net=this;
  for(const n of SEEN)this.off.push(bus.on(n,e=>this.say(n,e)));
  this.off.push(bus.on('spawn',e=>{const a=e.a;if(this.mine(a)&&!e.first&&!e.podium){a.life=(a.life||0)+1&255;this.send(['s',a.nid,a.life,r3(a.pos.x),r3(a.pos.y),r3(a.pos.z),r3(a.yaw),a.gun,a.cards,Math.round(a.hp),r3(a.protect)])}}),
   bus.on('equip',e=>{if(this.mine(e.a)&&e.def?.id)this.send(['e',e.a.nid,e.def.id])}),
   bus.on('hit',e=>{const v=e.v;if(this.mine(v))this.send(['h',v.nid,e.a?.nid??-1,r3(e.dmg),Math.ceil(v.hp),e.kind,e.def?.id||0,...this.xyz(e.pos),...this.xyz(e.dir),(e.head?1:0)|(e.melee?2:0)|(e.killed?4:0)|(e.back?8:0)|(e.ret&3)<<4,e.bank|0])}),
   bus.on('ko',e=>{const v=e.v;if(this.mine(v))this.send(['k',v.nid,e.a?.nid??-1,e.def?.id||0,...this.xyz(e.pos),...this.xyz(e.dir),(e.head?1:0)|(e.melee?2:0)|(e.fall?4:0)|(e.ret&3)<<3,e.kind||'fall',r3(e.force||8),e.bank|0,Math.round(e.dmg||0),e.shot|0])}),
   bus.on('finalko',e=>{if(this.host&&this.running)this.send(['fin',e.a?.nid??-1,e.v?.nid??-1,this.score(),(G.match._aw=Match.awards()).map(w=>[w.id,w.title,w.blurb,w.a.nid])])}),
   bus.on('matchend',()=>this.close(true)))}
 xyz(p){return p?[r3(p.x),r3(p.y),r3(p.z)]:[0,0,0]}
 mine(a){return!!a&&this.running&&!a.remote&&a.nid!==undefined}
 score(){return G.actors.map(a=>[a.nid,a.kos,a.deaths])}

 // ------------------------------------------------------------ before the start
 /** match.js has made the toys: number them. */
 cast(list){this.A=[];for(const a of list)this.A[a.nid]=a}
 /** Behind the loading picture: wait until everybody has built the arena. see(names) = who is still at it. False = it is over before it began. */
 async ready(see){this.built=true;const t0=now();if(this.host){this.ready_.add(0);for(;;){if(this.dead)return false;const L=this.room.people.filter(p=>p.p&&p.state==='loading'&&!this.ready_.has(p.p));if(!L.length||now()-t0>75000)break;see?.(L.flatMap(p=>p.seats.map(s=>s.name)));await new Promise(r=>setTimeout(r,60))}
   for(const p of this.room.people)if(p.state==='loading'&&(this.ready_.has(p.p)))p.state='match';this.start=true;const at=G.actors.map(a=>[a.nid,...this.xyz(a.pos),r3(a.yaw)]);const open=!!G.match.mode.opening&&G.settings?.firstCard!==false;this.room.all(['go',{at,w:Shrine.shown(),open}]);this.room.who();this.run();Match.opening(open);return true}
  this.room.send(['loaded']);while(!this.go&&!this.dead){if(now()-t0>90000){this.room.end('lost');return false}see?.([this.late?'':this.room.people[0]?.seats[0]?.name||'the host']);await new Promise(r=>setTimeout(r,40))}
  if(this.dead)return false;const g=this.go;for(const[n,x,y,z,yaw]of g.at||[]){const a=this.A[n];if(a){a.pos.set(fin(x),fin(y),fin(z));a.yaw=fin(yaw)}}this.run();(g.w||[]).forEach((id,i)=>Shrine.offers(i,id));if(g.now)this.catchUp(g.now);Match.opening(g.open===true);for(const m of this.early.splice(0))this.hear(m,0);return true}
 run(){this.running=true;this.t0=now()}
 /** Somebody comes into a running match: this is how it stands. */
 state(){return{t:r3(G.match.time),toys:G.actors.map(a=>[a.nid,a.kos,a.deaths,a.cards,a.gun,a.alive?1:0,...this.xyz(a.pos),r3(a.yaw),Math.round(a.hp),a.life||0,a.streak])}}
 catchUp(s){const mt=G.match;mt.time=fin(s.t);mt._cd=null;G.phase='play';for(const[n,k,d,cards,gun,alive,x,y,z,yaw,hp,life,streak]of s.toys||[]){const a=this.A[n];if(!a)continue;a.kos=k|0;a.deaths=d|0;a.cards=this.cards(cards);a.gun=WEAPONS[gun]?gun:a.gun;a.life=life|0;Match.revive(a,false);a.pos.set(fin(x),fin(y),fin(z));a.yaw=fin(yaw);a.streak=streak|0;
   if(!a.remote||!alive){a.alive=false;a._m.dead=0;if(!a.remote){a._m.picked=true;a._m.wait=.35}}else{a.hp=fin(hp);bus.emit('spawn',{a,first:true})}}
  let top=null;for(const a of G.actors)if(a.kos&&(!top||a.kos>top.kos))top=a;mt.leader=top}
 cards(L){return Array.isArray(L)?L.filter(c=>typeof c==='string'&&c.length<40).slice(0,80):[]}

 // ------------------------------------------------------------ talking
 /** Tell the others. The host sorts the post: a word for one toy goes to its owner only. */
 send(m,but){if(!this.host){this.box(0).push(m);return}if(TO.has(m[0])){const p=this.A[m[1]]?.pid;if(p)this.box(p).push(m);return}for(const p of this.room.people)if(p.p&&p.p!==but&&(p.state==='match'||this.ready_.has(p.p)))this.box(p.p).push(m)}
 box(p){let L=this.q.get(p);if(!L)this.q.set(p,L=[]);return L}
 flush(){for(const[p,L]of this.q)if(L.length){const m=['b',L.splice(0)];if(this.host)this.room.to(p,m);else this.room.link?.word(m)}}
 /** A bus event about one of our toys, for everybody's eyes and ears. */
 say(n,e){const a=e.a||e.v;if(!this.mine(a)||WIRED.has(n)!==this.wire&&WIRED.has(n))return;if(n==='heal'&&!e.rest&&!e.wind&&!e.tin&&e.amount<3)return;const o={};for(const k in e){const v=this.pack(e[k]);if(v!==undefined)o[k]=v}this.send(['x',n,o])}
 pack(v){if(v===null||typeof v==='boolean'||typeof v==='string')return v;if(typeof v==='number')return Number.isFinite(v)?r3(v):0;if(typeof v!=='object')return;if(v.nid!==undefined)return{n:v.nid};if(v.id&&WEAPONS[v.id]===v)return{w:v.id};const i=G.level?.pads?.indexOf(v)??-1;if(i>=0)return{p:i};if(typeof v.x==='number'&&typeof v.z==='number')return this.xyz(v)}
 open(v){if(Array.isArray(v))return V(...v);if(v&&typeof v==='object')return v.n!==undefined?this.A[v.n]||null:v.w?WEAPONS[v.w]||null:v.p!==undefined?G.level?.pads?.[v.p]:null;return v}
 /** One pull of a trigger (combat.js). */
 shot(a,def,q){if(this.mine(a))this.send(['b',a.nid,def.id,...this.xyz(q.o),r3(q.aim.x),r3(q.aim.y),r3(q.aim.z),q.line.equals(q.aim)?0:this.xyz(q.line),r3(q.cone),q.seed,r3(q.dmg),(q.last?1:0)|(q.empower?2:0)|(q.trick?4:0)])}
 /** Harm for somebody else's toy: its owner decides. */
 harm(v,n,o,spell){this.send(['d',v.nid,o.a?.nid??-1,r3(n),o.kind||0,o.def?.id||0,...this.xyz(o.pos),...this.xyz(o.dir),(o.head?1:0)|(o.melee?2:0)|(o.back?4:0)|(o.ret&3)<<3,r3(o.knock??1),r3(o.throwBy||0),r3(o.up||0),o.bank|0,o.shot|0])}
 shove(v,d,s,up,quick,by){this.send(['v',v.nid,...this.xyz(d),r3(s),r3(up),quick?1:0,by.nid])}
 freeze(v,slow,t,by){this.send(['f',v.nid,r3(slow),r3(t),by.nid])}
 ignite(v,dps,by,t,def){this.send(['i',v.nid,r3(dps),r3(t),by.nid,def?.id||0])}
 /** Ran into them, or landed on their head. */
 nudge(v,x,z,up,kn){this.send(['u',v.nid,r3(x),r3(z),r3(up),r3(kn)])}

 // ------------------------------------------------------------ listening
 word(m,from){const k=m[0];if(k==='b'){if(!Array.isArray(m[1]))return;for(const x of m[1])if(Array.isArray(x)){if(!this.running){if(from===0&&this.early.length<4000&&this.go)this.early.push(x);continue}
    if(this.host&&from){const a=this.A[x[1]];if(TO.has(x[0])){if(a?.pid)this.send(x);else this.hear(x,from)}else{this.send(x,from);this.hear(x,from)}}else this.hear(x,from)}if(this.host)this.flush();return}
  if(k==='go'){this.go=m[1]||{};return}
  if(k==='stop'){if(from===0&&!this.host){const on=this.running;this.close();if(on){bus.emit('notice',{text:'Back to the lobby',sub:'The host ended the match',color:'#ffb52e'});bus.emit('menu')}}return}
  if(k==='loaded'&&this.host){this.ready_.add(from);if(this.start)this.settle(from)}}
 hear(m,from){try{this.act(m,from)}catch(e){if(!(this.said||={})[m[0]]){this.said[m[0]]=1;console.error('net '+m[0],e.stack||e)}}}
 act(m,from){const k=m[0],a=this.A[m[1]];
  if(k==='x'){const e={};for(const q in m[2])e[q]=this.open(m[2][q]);const t=e.a||e.v;if(!t?.remote||!SEEN.includes(m[1]))return;if(m[1]==='card'&&G.phase==='countdown')Match.dealt(t,this.cards([e.id])[0]);C.ghostEvent(t,m[1],e);bus.emit(m[1],e);return}
  if(k==='cd'){if(from===0&&!this.host)Match.dealt();return}                                    // everybody has the first card: 3-2-1
  if(k==='w'){Shrine.offers(m[1]|0,m[2]);return}if(k==='t'){Shrine.taken(m[1]|0,this.A[m[2]],m[3]);return}if(k==='n'){Shrine.tinTaken(m[1]|0,this.A[m[2]]);return}
  if(k==='sc'){for(const[n,ko,de]of m[1]){const b=this.A[n];if(b){b.kos=ko|0;b.deaths=de|0}}return}
  if(k==='fin'){if(this.host)return;for(const[n,ko,de]of m[3]||[]){const b=this.A[n];if(b){b.kos=ko|0;b.deaths=de|0}}if(G.match){G.match._aw=(m[4]||[]).map(([id,title,blurb,n])=>{const b=this.A[n];return b&&{id,title:String(title),blurb:String(blurb),a:b,name:b.name,char:b.char,team:b.team,isMe:b.isMe}}).filter(Boolean);Match.finish(this.A[m[1]]||G.actors[0],this.A[m[2]]||null)}return}
  if(k==='swap'){if(this.host)return;const e=m[2];if(a&&e)this.swap(a,e,e.p!==this.me);return}
  if(!a)return;
  switch(k){
   case'b':{const def=WEAPONS[m[2]];if(!a.remote||!a.alive||!def)return;const aim=V(m[6],m[7],m[8]).normalize();C.ghostShot(a,def,{o:V(m[3],m[4],m[5]),aim,line:Array.isArray(m[9])?V(...m[9]).normalize():aim.clone(),cone:fin(m[10]),seed:m[11]|0,dmg:fin(m[12]),last:!!(m[13]&1),empower:!!(m[13]&2),trick:!!(m[13]&4)});return}
   case'd':{if(a.remote)return;const by=this.A[m[2]]||null,f=m[12]|0;this.wire=true;try{C.damage(a,fin(m[3]),{a:by,kind:m[4]||undefined,def:WEAPONS[m[5]]||null,pos:V(m[6],m[7],m[8]),dir:V(m[9],m[10],m[11]),head:!!(f&1),melee:!!(f&2),back:!!(f&4),knock:fin(m[13]),throwBy:fin(m[14])||undefined,up:fin(m[15])||undefined,bank:m[16]|0,ret:f>>3&3,shot:m[17]|0,wire:true})}finally{this.wire=false}return}
   case'v':if(!a.remote){if(a.melee.lunge>0&&m[5]<13)a.melee.lunge=0;C.shove(a,V(m[2],m[3],m[4]),fin(m[5]),fin(m[6]),!!m[7]);a.lastHitBy=this.A[m[8]]||a.lastHitBy;a.lastHitT=G.time}return;
   case'f':if(!a.remote)C.freeze(a,fin(m[2]),fin(m[3]),this.A[m[4]]||null);return;
   case'i':if(!a.remote)C.ignite(a,fin(m[2]),this.A[m[4]]||null,fin(m[3]),WEAPONS[m[5]]||null);return;
   case'u':if(!a.remote&&a.alive&&!(a.protect>0)){a.vel.x+=fin(m[2]);a.vel.z+=fin(m[3]);if(m[4]){a.vel.y=Math.max(a.vel.y,fin(m[4]));a.onGround=false}a.knocked=Math.max(a.knocked||0,fin(m[5]))}return;
   case'e':if(a.remote&&WEAPONS[m[2]]&&a.weapon.def?.id!==m[2])C.giveWeapon(a,m[2]);return;
   case'h':{if(!a.remote)return;const by=this.A[m[2]]||null,f=m[13]|0,own=by&&!by.remote,e={a:by,v:a,dmg:fin(m[3]),head:!!(f&1),pos:V(m[7],m[8],m[9]),dir:V(m[10],m[11],m[12]),def:WEAPONS[m[6]]||null,killed:!!(f&4),melee:!!(f&2),kind:m[5],back:!!(f&8),bank:m[14]|0,ret:f>>4&3};
    a.hp=fin(m[4]);a.hurtT=G.time;if(by&&by!==a){a.lastHitBy=by;a.lastHitT=G.time}if(!e.killed)a.flinch=1;if(own){if(by.stats?.lifesteal&&by.alive&&by!==a)C.heal(by,e.dmg*by.stats.lifesteal);if(e.kind!=='burn'&&e.kind!=='poison'){if(!e.killed)return;e.dmg=0}}      // our own hits were shown the moment they happened
    bus.emit('hit',e);return}
   case'k':{if(!a.remote||!a.alive)return;const f=m[10]|0;C.fell(a,{a:this.A[m[2]]||null,v:a,def:WEAPONS[m[3]]||null,pos:V(m[4],m[5],m[6]),dir:V(m[7],m[8],m[9]),head:!!(f&1),melee:!!(f&2),...(f&4&&{fall:true}),kind:m[11],force:clamp(fin(m[12]),0,30),bank:m[13]|0,dmg:fin(m[14]),ret:f>>3&3,shot:m[15]|0});return}
   case's':{if(!a.remote)return;a.life=m[2]&255;a.gun=WEAPONS[m[7]]?m[7]:a.gun;a.cards=this.cards(m[8]);if(a.alive&&a._m.dead<0)a.alive=false;Match.revive(a,false);a.pos.set(fin(m[3]),fin(m[4]),fin(m[5]));a.yaw=fin(m[6]);a.pitch=0;a.hp=fin(m[9]);a.protect=fin(m[10]);a.snaps&&(a.snaps.length=0);bus.emit('spawn',{a});return}
   case'bot':a.pid=0;a.npc=true;a.snaps&&(a.snaps.length=0);return}}

 // ------------------------------------------------------------ people come and go
 /** A guest is gone (or went back to the lobby): a bot plays on with everything the toy has. */
 left(p,who,quiet){this.ready_.delete(p);this.q.delete(p);this.waits.delete(p);if(this.dead)return;for(const a of G.actors)if(a.pid===p&&a.remote){if(this.host){this.take(a);this.send(['bot',a.nid])}}if(this.running&&who?.seats.length)bus.emit('notice',{text:who.seats.map(s=>s.name).join(' and ')+' left',sub:'A bot plays on',color:'#ffb52e'})}
 /** From now on this browser plays this toy, with a brain. */
 take(a){a.remote=a.npc=false;a.pid=this.me;a.snaps=null;Match.think(a)}
 /** The door during a match: the newcomer builds the arena first, then takes the place of a bot. */
 letIn(p,who){if(this.running&&G.phase==='countdown'&&this.room.people.includes(who)){setTimeout(()=>this.letIn(p,who),400);return}if(!this.running||G.phase!=='play'||!who||this.waits.has(p))return;const busy=new Set([...this.waits.values()].flat().map(e=>e.n)),free=G.actors.filter(a=>a.bot&&!a.isMe&&!a.remote&&!busy.has(a.nid)),out=[];
  who.seats.forEach((s,i)=>{const L=free.filter(a=>!out.some(e=>e.n===a.nid)),old=L.find(a=>a.name===s.name)||L.reduce((q,a)=>!q||a.kos<q.kos?a:q,null);if(old)out.push({n:old.nid,p,s:i,name:s.name,char:s.char,look:s.look,team:old.team,bot:0})});
  if(!out.length){this.room.to(p,['full']);return}this.waits.set(p,out);who.state='loading';const mt=G.match,o={mode:mt.mode.id,seed:mt.opts.seed|0,map:mt.opts.map,target:mt.target,difficulty:mt.difficulty,bots:mt.opts.bots};
  this.room.to(p,['start',o,G.actors.map(a=>out.find(e=>e.n===a.nid)||{n:a.nid,p:a.pid,s:a.seat||0,name:a.name,char:a.char,look:a.look,team:a.team,bot:a.bot||a.npc?1:0}),1]);this.room.who()}
 async settle(p){const L=this.waits.get(p),who=this.room.people.find(q=>q.p===p);if(!who)return;this.waits.delete(p);who.state='match';if(L)for(const e of L){const old=this.A[e.n];if(old&&!old.remote&&!old.isMe){for(const q of this.room.people)if(q.p&&q.p!==p&&q.state==='match')this.box(q.p).push(['swap',e.n,e]);await this.swap(old,e,true)}}
  if(this.dead)return;this.room.to(p,['go',{w:Shrine.shown(),now:this.state()}]);this.room.who()}
 async swap(old,e,far){const a=await Match.replace(old,{...e,remote:far});if(!a)return;this.A[e.n]=a;bus.emit('notice',{text:a.name+' is here',sub:'In place of '+old.name,color:a.team})}

 // ------------------------------------------------------------ positions
 /** Once per picture, after the simulation. */
 frame(dt){if(!this.running||this.dead){this.flush();return}
  this.snapT+=dt;if(this.snapT>=1/HZ-.002){this.snapT=Math.min(this.snapT-1/HZ,1/HZ);this.n=(this.n||0)+1;const b=this.write();
   if(this.host){this.fresh.set(0,b);const F=this.fresh;this.room.snapAll(p=>{let n=0,c=0;for(const[q,x]of F)if(q!==p){n+=3+x.byteLength;c++}if(!c)return null;const o=new Uint8Array(1+n),d=new DataView(o.buffer);o[0]=c;let i=1;for(const[q,x]of F)if(q!==p){o[i]=q;d.setUint16(i+1,x.byteLength);o.set(new Uint8Array(x),i+3);i+=3+x.byteLength}this.bytes+=o.length;return o.buffer});F.clear();if(this.n%60===0)this.send(['sc',this.score()])}
   else{this.bytes+=b.byteLength;this.room.link?.snap(b)}}
  this.flush()}
 write(){const L=G.actors.filter(a=>!a.remote&&a.nid!==undefined),b=new ArrayBuffer(4+L.length*REC),d=new DataView(b);d.setUint32(0,now()>>>0);let i=4;for(const a of L){const w=a.weapon,s=a.status,I=a.intent,i16=(o,v)=>d.setInt16(i+o,clamp(Math.round(v),-32767,32767)),u8=(o,v)=>d.setUint8(i+o,clamp(Math.round(v),0,255));
   u8(0,a.nid);u8(1,a.life||0);d.setFloat32(i+2,a.pos.x);d.setFloat32(i+6,a.pos.y);d.setFloat32(i+10,a.pos.z);i16(14,a.vel.x*200);i16(16,a.vel.y*200);i16(18,a.vel.z*200);i16(20,wrapPi(a.yaw)*10000);i16(22,a.pitch*10000);d.setUint16(i+24,clamp(Math.ceil(a.hp*8),0,65535));
   d.setUint32(i+26,(a.onGround?1:0)|(a.crouch?2:0)|(a.sprint?4:0)|(a.slide.on?8:0)|(a.wall.on?16:0)|(a.wall.side>0?32:0)|(a.shield.on?64:0)|(a.guard?128:0)|(a.dash.t>0?256:0)|(a.jet?512:0)|(a.slam?1024:0)|(a.protect>0?2048:0)|(s.burn>0?4096:0)|(s.poison>0?8192:0)|(s.bubble>0?16384:0)|(a.knocked>0?32768:0)|(a.stagger>0?65536:0)|(I.fireHeld?131072:0)|(s.frostT>0?262144:0));
   u8(30,a.ads*255);u8(31,(s.frost||0)*255);u8(32,(w.spin||0)*255);u8(33,(wrapPi(Math.atan2(a.wall.normal.x,a.wall.normal.z))+Math.PI)*40);d.setInt8(i+34,clamp(Math.round(I.x*100),-127,127));d.setInt8(i+35,clamp(Math.round(I.z*100),-127,127));d.setUint16(i+36,clamp(Math.round(a.maxHp),0,65535));i+=REC}return b}
 /** A packet of positions. from = who sent it to us; the host's packets hold everybody's. */
 snap(b,from){if(this.dead)return;if(this.host){if(b.byteLength<4||(b.byteLength-4)%REC)return;this.fresh.set(from,b);this.read(new DataView(b),from);return}
  const u=new DataView(b);let i=1;for(let c=u.getUint8(0);c-->0&&i+3<=b.byteLength;){const p=u.getUint8(i),n=u.getUint16(i+1);if(i+3+n>b.byteLength)return;this.read(new DataView(b,i+3,n),p);i+=3+n}}
 read(d,p){if(d.byteLength<4)return;const t=d.getUint32(0),k=now(),c=this.clock.get(p)||{lo:1e18,lo2:1e18,at:k,jit:20,delay:70,last:0};this.clock.set(p,c);const gap=k-t;
  if(k-c.at>4000){c.lo2=c.lo;c.lo=gap;c.at=k}if(gap<c.lo)c.lo=gap;c.off=Math.min(c.lo,c.lo2);c.jit=lerp(c.jit,gap-c.off,gap-c.off>c.jit?.2:.02);                     // the quickest packet of the last seconds sets their clock, the slow ones say how much patience we need
  if(!this.built)return;
  for(let i=4;i+REC<=d.byteLength;i+=REC){const a=this.A[d.getUint8(i)];if(!a?.remote||a.pid!==p)continue;const L=a.snaps||=[],last=L[L.length-1];if(last&&t<=last.t)continue;const s=L.length>14?L.shift():{};
   s.t=t;s.life=d.getUint8(i+1);s.x=d.getFloat32(i+2);s.y=d.getFloat32(i+6);s.z=d.getFloat32(i+10);if(!Number.isFinite(s.x+s.y+s.z))continue;s.vx=d.getInt16(i+14)/200;s.vy=d.getInt16(i+16)/200;s.vz=d.getInt16(i+18)/200;s.yaw=d.getInt16(i+20)/10000;s.pitch=d.getInt16(i+22)/10000;s.hp=d.getUint16(i+24)/8;s.f=d.getUint32(i+26);s.ads=d.getUint8(i+30)/255;s.frost=d.getUint8(i+31)/255;s.spin=d.getUint8(i+32)/255;s.wall=d.getUint8(i+33)/40-Math.PI;s.ix=d.getInt8(i+34)/100;s.iz=d.getInt8(i+35)/100;s.max=d.getUint16(i+36);L.push(s)}}
 /** Somebody else's toy, once per step in place of stepMovement: glides between the last two reports, a moment behind. */
 drive(a,dt){const L=a.snaps,c=this.clock.get(a.pid);if(!L?.length||!c)return;c.stamp===G.time||(c.stamp=G.time,c.delay=damp(c.delay,clamp(36+c.jit*1.6,50,220),1.5,dt));const T=now()-c.off-c.delay;
  while(L.length>2&&L[1].t<=T)L.shift();const p=L[0],q=L[1]||p;if(p.life!==(a.life||0)&&q.life!==(a.life||0))return;const two=q!==p&&p.life===q.life,far=two&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>5,k=two&&!far?clamp((T-p.t)/Math.max(1,q.t-p.t),0,1):0,s=!two&&q.life===(a.life||0)||far&&T>=q.t||k>.5?q:p,more=clamp((T-(L[L.length-1].t))/1000,0,.15),v=a.vel,x0=a.pos.x,z0=a.pos.z;
  if(two&&!far){a.pos.set(lerp(p.x,q.x,k),lerp(p.y,q.y,k),lerp(p.z,q.z,k));v.set(lerp(p.vx,q.vx,k),lerp(p.vy,q.vy,k),lerp(p.vz,q.vz,k));a.yaw=p.yaw+wrapPi(q.yaw-p.yaw)*k;a.pitch=lerp(p.pitch,q.pitch,k)}else{a.pos.set(s.x,s.y,s.z);v.set(s.vx,s.vy,s.vz);a.yaw=s.yaw;a.pitch=s.pitch}
  if(more>0&&L.length<3){a.pos.x+=v.x*more;a.pos.z+=v.z*more;if(!(s.f&BIT.ground))a.pos.y+=v.y*more}      // nothing new yet: carry on the same way for a moment
  const f=s.f,B=b=>(f&b)!==0,g=B(BIT.ground),low=B(BIT.crouch)||B(BIT.slide),sc=a.scale||1,st=a.status,I=a.intent;
  a.airTime=g?0:a.airTime+dt;if(g)a.jumps=0;a.onGround=g;a.crouch=low;a.sprint=B(BIT.sprint);a.slide.t=B(BIT.slide)?a.slide.t+dt:0;a.slide.on=B(BIT.slide);const w=a.wall;w.t=B(BIT.wall)?w.t+dt:0;w.on=B(BIT.wall);w.side=B(BIT.side)?1:-1;if(w.on)w.normal.set(Math.sin(s.wall),0,Math.cos(s.wall));w.lean=damp(w.lean||0,w.on?w.side:0,10,dt);
  a.dash.t=B(BIT.dash)?Math.max(.03,a.dash.t-dt):0;a.jet=B(BIT.jet);a.slam=B(BIT.slam);a.shield.on=B(BIT.shield);a.guard=B(BIT.guard);a.protect=B(BIT.safe)?Math.max(.1,a.protect-dt):0;a.hp=s.hp;if(s.max)a.maxHp=s.max;a.ads=s.ads;a.weapon.spin=s.spin;st.frost=s.frost;st.frostT=B(BIT.frost)?.5:0;st.burn=B(BIT.burn)?.5:0;st.poison=B(BIT.poison)?1:0;st.bubble=B(BIT.bubble)?1:0;if(B(BIT.knocked))a.knocked=Math.max(a.knocked||0,.05);if(B(BIT.stagger))a.stagger=Math.max(a.stagger||0,.05);
  I.x=s.ix;I.z=s.iz;I.fireHeld=B(BIT.fire);a.height=(low?1.23:1.65)*sc;a.eye=damp(a.eye,(low?1:1.42)*sc,18,dt);
  if(g&&!a.slide.on||w.on){a.stride=(a.stride||0)+Math.min(1,Math.hypot(a.pos.x-x0,a.pos.z-z0));const len=(a.crouch?1.5:a.sprint||w.on?3.1:2.5)*Math.sqrt(sc);if(a.stride>len){a.stride%=len;bus.emit('step',{a})}}else a.stride=1}

 // ------------------------------------------------------------ the end
 /** Back to the menu in the middle of it (main.js): a guest leaves alone and a bot takes over; when the host goes, everybody is back in the lobby. */
 quit(){if(this.dead)return;if(this.host)this.room.all(['stop']);else this.room.send(['out']);this.close()}
 /** The host is gone in the middle of a match: play on alone, bots take over the others. */
 alone(){if(this.dead)return;const on=this.running&&G.match&&(G.phase==='play'||G.phase==='countdown'),names=G.actors.filter(a=>a.remote&&!a.npc).map(a=>a.name);this.close();if(on&&names.length)bus.emit('notice',{text:'The line is gone',sub:'You play on, bots take the other places',color:'#ffb52e'})}
 /** Over: every browser goes on by itself (the podium, or a match without the others). */
 close(done){if(this.dead)return;this.flush();this.dead=true;this.running=false;for(const f of this.off)f();if(G.net===this)G.net=null;for(const a of G.actors)if(a.remote){if(done){a.remote=false;a.snaps=null}else this.take(a)}this.room.ended()}}
