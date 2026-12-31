// Match flow for one to six people and their rivals: who plays, where they start, score, each person's own card draft, coming back, winning and the silly awards.
// Two rules worth knowing: the gun in your hand is yours, also after a knockout; and a mode with its own file (modes.js) gets a `ctx` (contextOf below) and makes its own rules.
// What one person should read goes out as notice{a:that person,…}; a notice without `a` is for the whole room and never says "you" when several people sit here.
import {Vector3} from 'three';
import {OLD,load,save,bus,clamp,rand,pick,TAU,wrapPi} from '../util.js';import {G,makeActor} from './state.js';import {seatOf,home} from './seats.js';import {modeOf,targetFor} from './modes.js';import {WEAPONS,WEAPON_IDS} from '../weapons/index.js';import {rollGun} from './odds.js';import {PRESETS,RACE_IDS,randomLook,sanitize,lookKey,charOf,hexOf} from '../characters/look.js';
export {targetFor};
const M={};                                                          // the other game modules, loaded softly: a broken one must not stop the match
const FILES={stats:'./stats.js',combat:'./combat.js',bot:'./bot.js',puppet:'./puppet.js',fair:'./fair.js'};
/** Team colours, strongest contrasts first. startMatch({team}) takes an index into this list or a hex colour. */
export const TEAMS=[['RED',0xef4b3f],['BLUE',0x2f8bff],['YELLOW',0xffc629],['GREEN',0x3fb950],['PURPLE',0x9a5bd6],['ORANGE',0xff8a2b],['PINK',0xff78b4],['TEAL',0x19bdb4]].map(([name,c])=>({name,c}));
const CHARS=RACE_IDS.filter(r=>r!=='human').map(race=>charOf({race}));
/** How easily two toys are mixed up on the run: clothes and hats count most. */
const alike=(p,q)=>(p.top===q.top?2.2:0)+(p.hat!=='none'&&p.hat===q.hat?3:0)+(p.glasses!=='none'&&p.glasses===q.glasses?1.5:0)+(p.extra!=='none'&&p.extra===q.extra?.7:0)+(p.bottom===q.bottom&&p.bottomColor===q.bottomColor?1:0)+(p.build===q.build?.5:0)+(p.race===q.race?(p.coat?p.coat===q.coat?4:0:(p.skin===q.skin?.8:0)+(p.hair===q.hair?1.5:0)):0);
/** A name nobody here has yet: the same name twice becomes "Stan 2". */
const once=(name,here)=>{const L=here.map(a=>String(a.name).toLowerCase());let n=name,k=2;while(L.includes(String(n).toLowerCase()))n=name+' '+k++;return n};
/** A new face for a rival: {name,char,look}. teams = every shirt colour in this match, so no fur looks like somebody else's team. wild = an animal (of a race nobody here has yet, as long as there is one), otherwise a person. Somebody from the ready-made ones or a stranger, whoever looks least like those already here; no name and no look twice. */
export function stranger(here,team,wild,teams=here.map(a=>a.team)){const L=here.map(a=>a.look).filter(Boolean),names=new Set(here.map(a=>a.name)),keys=new Set(L.map(lookKey)),free=RACE_IDS.filter(r=>r!=='human'&&!L.some(l=>l.race===r)),race=wild?pick(free.length?free:RACE_IDS.filter(r=>r!=='human')):'human',known=Math.random()<.5?1.5:0;let best=null,low=1e9;
 for(const l of[...PRESETS.filter(p=>p.race===race),...Array.from({length:6},()=>randomLook(undefined,race))]){if(names.has(l.name)||keys.has(lookKey(l)))continue;let w=Math.random()*2.5-(PRESETS.includes(l)?known:0);for(const q of L)w+=alike(l,q);if(wild){const c=hexOf(l,'coat');if(gap(c,team)<130)w+=2;/* a red fox in a red shirt is one red blob from far away */for(const t of teams)if(t!==team&&gap(c,t)<100){w+=4;break}/* and a green frog in a red shirt looks like the green one */}if(w<low){low=w;best=l}}
 best||=randomLook(undefined,race);return{name:once(best.name,here),char:G.chars?.Person?'Person':charOf(best),look:best}}
const NAMES={Bear:'Kenneth',Cat:'Linda',Bunny:'Trevor',Fox:'Denise',Panda:'Howard',Frog:'Barbara',Duck:'Soggy Doug',Croc:'Keith',Dog:'Geoff'};
const START='PewPistol',SILLY=new Set(['BananaBlaster','PopcornSMG','GumballCannon','PirateCannon','Sticky','FlyingSaucers']);
const PRACTICE=['PewPistol','AssaultRifle','PumpShotgun','RocketLauncher','NosyNeighbour','Minigun','Smoothie','Vortex','CourtOrder'];   // keys 1-9; the wheel reaches the rest
// Seconds. BEAT = one countdown number, DRAFT_IN = knocked out to cards (HUMAN_IN for a person: first the laugh, then the cards), SOONEST = shortest time down, AFTER_PICK = card taken to playing, END_WAIT = winning KO to podium (END_LOOK when a rival wins: the camera shows you how). QUIET = the least time between two lines for the room, STALE = older news is no news, HUSH = this long after your own knockout nobody else's news lies on the number of the hit.
const T={BEAT:.8,LEAD:.6,RESPAWN:3,PRACTICE:.8,DRAFT_IN:.7,HUMAN_IN:1.3,AUTO:12,SOONEST:2.2,AFTER_PICK:.45,PROTECT:1.5,END_WAIT:2,END_LOOK:2.8,QUIET:1.6,STALE:5,HUSH:1.1,CREDIT:5,CHAIN:4};
// Each animal has a taste in cards, so a rival's build has a character you can learn.
const TASTE={Bear:['Giant','Beefy','CouchPotato','BrassKnuckles','Haymaker','Thorns'],Cat:['Backstab','GhostDash','DashMaster','QuickJab','Parry','Bloodthirst'],Bunny:['SpringLegs','DoubleJump','FeatherFall','HeadStomp','SkyHunter','Tiny'],Fox:['WallRunner','SpeedDemon','SlideBoost','FastFeet','LuckyDraw','NosyBullets'],
 Panda:['SoapBubble','LongGuard','HealingGuard','DoubleTake','VacuumGuard','ThickSkin'],Frog:['Bouncy','Pinball','ToxicRounds','GroundSlam','Jetpack','DoubleJump'],Duck:['BuddyDrone','Firecrackers','Deadeye','Sunflower','Marksman','ChainLightning'],Croc:['OnARoll','Vampire','TeacupCannon','Overdrive','ChunkyBullets','HeavyHitter'],Dog:['VictorySnack','BullRush','SnoozeButton','Adrenaline','FastFeet','FreshMag']};
const v1=new Vector3(),v2=new Vector3(),v3=new Vector3();
const gap=(a,b)=>Math.abs((a>>16)-(b>>16))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a&255)-(b&255));
const apart=()=>!!rules&&!G.match?.mode.race;                            // a mode that is no race between toys (Zombies): it has its own news, its own ending and no returning faces
const rounds=()=>G.mode==='rounds',solo=()=>G.seats.length<2,race=()=>rounds()||G.match?.target>0;      // race: there is something to win, so lead changes are news
const near=c=>TEAMS.reduce((p,q)=>gap(q.c,c)<gap(p.c,c)?q:p);
let cast=null;                                                         // who played last time: {mode,n,at,played,rivals:[{name,char,look,team,wins}] best first,people:{seat:wins},last:name of the last winner,lastSeat}
let rules=null,ctx=null;                                               // the running mode's own module, if it has one, and what we lent it
const newFun=()=>({longest:0,silly:0,melee:0,blast:0,heads:0,guns:{},best:0,wallrun:0,air:0,bounces:0,jumps:0,shots:0,hits:0,dealt:0,taken:0,blocks:0,falls:0,own:0,dmgBy:{},koBy:{},by:{},pads:0,dashes:0});

// ---------------------------------------------------------------- with friends in other browsers (js/net)
/** Who plays in an online match: the people in the room, then n rivals for the free places. Plain data [{n number, p whose browser, s seat there, name, char, look, team, bot}]: every browser makes the same toys out of it. */
export function castOnline(people,n){const L=[],teams=TEAMS.map(t=>t.c),take=c=>{const i=Math.max(0,teams.indexOf(c));return teams.splice(i,1)[0]??TEAMS[0].c};
 for(const p of people)L.push({n:L.length,p:p.p,s:p.s,name:once(p.name,L),char:p.char,look:p.look,team:take(p.team),bot:0});
 const odd=Math.random()<.5?1:0,shirts=[...L.map(a=>a.team),...teams.slice(0,n)];for(let i=0;i<n;i++){const team=take(),f=stranger(L,team,i%2!==odd,shirts);L.push({n:L.length,p:0,s:0,name:f.name,char:f.char,look:f.look,team,bot:1})}return L}
/** One toy of that list. Ours belongs to a seat or gets a brain; the others are ghosts that their own browser moves. */
function member(e,far){const c=CHARS.includes(e.char)?e.char:e.char==='Person'?'Person':'Bear',s=!far&&!e.bot?G.seats[e.s]:null,a=makeActor({name:e.name,char:G.chars?.Person?'Person':c,look:sanitize(M.puppet?.dressed?.(c,e.look)||e.look),team:e.team,teamName:near(e.team).name,isMe:!!s});
 a.nid=e.n;a.pid=e.p;a.seat=e.s|0;a.remote=far;a.npc=far&&!!e.bot;if(s){s.actor=a;s.team=e.team;s.draft=null}return a}
/** Somebody comes into a running match, in place of a rival: with everything it had, from its next start on. */
export async function replace(old,e){const mt=G.match,a=member(e,!!e.remote);try{await M.puppet?.knit?.(a)}catch(x){console.error('knit',x)}
 const i=G.actors.indexOf(old);if(i<0||G.match!==mt)return null;Object.assign(a,{gun:old.gun,cards:old.cards.slice(),kos:old.kos,deaths:old.deaths,fun:old.fun});enlist(a);revive(a,true);a.pos.copy(old.pos);a.yaw=old.yaw;a.alive=false;a._m.dead=0;
 G.actors[i]=a;if(mt.leader===old)mt.leader=a;if(mt.point===old)mt.point=a;mt.points=mt.points.map(p=>p===old?a:p);for(const b of G.actors){if(b.lastHitBy===old)b.lastHitBy=a;if(b._m?.nemesis===old)b._m.nemesis=a;if(b._m?.hitBy===old)b._m.hitBy=a}
 try{old.puppet?.dispose?.()}catch(x){console.error('puppet dispose',x)}old.puppet=old.bot=null;old.alive=false;sew(a);return a}
/** From now on this toy thinks for itself, here. */
export function think(a){if(!a._m)return;a._m.pickAt=(a._m.dead||0)+.5;a.bot=brain(a);if(G.phase==='countdown')hold(a)}

// ---------------------------------------------------------------- who comes
/** How many rivals. */
const crowd=(def,o)=>clamp(Math.round(o.bots??def.botsDefault),solo()?def.bots[0]:0,Math.min(def.bots[1],8-G.seats.length));
/** The shirts: everybody on the sofa keeps their own; if two want the same, the later one gets the strongest free one. rest = what is left for the rivals. */
function shirts(o){const rest=TEAMS.slice(),own=G.seats.map((s,i)=>{let c=!i&&o.team!=null?(o.team>7?o.team:(TEAMS[o.team]||TEAMS[0]).c):s.team,t=near(c);if(!rest.includes(t)){t=rest[0];c=t.c}rest.splice(rest.indexOf(t),1);return{c,name:t.name}});return{own,rest}}
const wear=(c,look)=>sanitize(M.puppet?.dressed?.(c,look)||look);
/** Whoever played here before lies finished on the browser's shelf (characters/toy/index.js) and is there in a moment, a stranger takes seconds of modelling. So the first match of a visit is played mostly against old acquaintances (three in four, so new faces come every time), as far as there are any in the right shirt; every later one against strangers, whose toys are made while nobody waits. PALS: a few less than the shelf has room for. ?old=pals = always strangers. */
const PALS=OLD('pals')?0:30,pals=()=>{if(met||!PALS)return[];if(!friends){const l=load('pals',[]);friends=(Array.isArray(l)?l:[]).filter(q=>typeof q?.name==='string'&&q.look&&q.team).map(q=>({...q,look:sanitize(q.look)}))}return friends};let met=false,friends=null;
const recall=L=>{if(!PALS)return;const k=q=>q.team+lookKey(q.look),now=L.map(q=>({name:q.name.replace(/ \d+$/,''),look:q.look,team:q.team})),had=new Set(now.map(k)),was=load('pals',[]);met=true;friends=null;save('pals',[...now,...(Array.isArray(was)?was:[]).filter(q=>q?.look&&!had.has(k(q)))].slice(0,PALS))};
/** One of them for this shirt, or null. The same rules as for a stranger: nobody who looks like somebody here, no fur in somebody else's colour. */
function pal(here,team,wild,teams){const L=here.map(a=>a.look).filter(Boolean),names=new Set(here.map(a=>a.name)),l=pals().filter(q=>q.team===team&&(q.look.race!=='human')===wild&&!names.has(q.name)&&!L.some(p=>alike(p,q.look)>5||wild&&p.race===q.look.race)&&!(wild&&teams.some(t=>gap(hexOf(q.look,'coat'),t)<(t===team?0:100))));if(!l.length)return null;const q=pick(l);return{name:q.name,char:G.chars?.Person?'Person':charOf(q.look),look:sanitize(q.look)}}
let guests=null;                                                       // the rivals of the next match, if they are invited already: {key,at,odd,colours,list:[{name,char,look,team,teamName,old,on}]}. on = false: does not come after all
/** People and animals take turns; who begins? Whatever brings more acquaintances. */
const turnFor=(teams,n)=>{const l=pals(),c=o=>teams.slice(0,n).filter((t,i)=>l.some(q=>q.team===t.c&&(q.look.race!=='human')===(i%2!==o))).length,a=l.length?c(0):0,b=l.length?c(1):0;return a===b?null:a>b?0:1};
/** Who plays against you (in Zombies: with you): every colour once, people and animals in turn, everybody dressed differently. here = the people [{name,look,team}], teams = the free colours. Whoever is invited already stays, only those who no longer fit are replaced: then no toy is made in vain. */
function rivals(id,n,here,teams,fresh){const at=cast?.at||0,key=[id,n,at,...here.map(p=>p.team+(p.look?lookKey(p.look):''))].join('|');if(guests?.key===key)return guests.list;
 const was=guests?.at===at?guests:null,odd=was?was.odd:turnFor(teams,n)??(Math.random()<.5?1:0),old=fresh?[]:oldFaces(id,n),gone=old.length?cast.rivals.map(q=>q.name):[],free=teams.slice(),colours=[...here.map(a=>a.team),...teams.slice(0,n).map(t=>t.c)],L=here.slice(),list=[],take=t=>free.splice(free.indexOf(t),1)[0],add=(q,t)=>{q.name=once(q.name,L);q.team=t.c;q.teamName=t.name;q.on=true;L.push(q);list.push(q)};
 for(const q of old)add({name:q.name,char:q.char,look:q.look,old:true},take(free.find(t=>t.c===q.team)||free.find(t=>!old.some(b=>b.team===t.c))||free[0]));
 const fits=q=>!L.some(p=>p.look&&alike(p.look,q.look)>5)&&!(q.look.race!=='human'&&colours.some(c=>c!==q.team&&!was.colours.includes(c)&&gap(hexOf(q.look,'coat'),c)<100));
 for(let i=old.length;i<n;i++){const t=take(free[0]);let f=was?.list.find(q=>!q.old&&q.team===t.c&&!gone.includes(q.name)&&fits(q)),k=0;if(!f&&!gone.length&&Math.random()<.75)f=pal(L,t.c,i%2!==odd,colours);if(!f)do f=stranger(L,t.c,i%2!==odd,colours);while(gone.includes(f.name)&&++k<6);add(f,t)}      // a new face is new: not the one who just left
 for(const q of guests?.list||[])if(!list.includes(q)){q.on=false;if(!list.some(p=>p.team===q.team&&lookKey(p.look)===lookKey(q.look)))M.puppet?.dismiss?.(q)}
 guests={key,at,odd,colours,list};return list}
/** Long before anybody waits (main.js): decide who comes and have their toys made next door. From the menu with later = true: whatever somebody looks at goes first. Right after Play without it: your own toy first, then the rivals. Online the host's list says who plays. */
export async function invite(o,later){if(!o||o.roster)return;if(!M.puppet)try{M.puppet=await import(FILES.puppet)}catch{return}
 const def=modeOf(o.mode),{own,rest}=shirts(o),here=G.seats.map((s,i)=>{const c=s.char||(i?'':o.char||'Bear'),look=s.char?s.look:i?null:o.look;return{name:s.name||!i&&o.name||'',char:c,look:wear(c,look),team:own[i].c}}),L=rivals(def.id,crowd(def,o),here,rest,!!def.file&&!def.race);
 later?M.puppet.order?.(L,2,q=>!q.on):M.puppet.order?.([...here.filter(p=>p.char),...L],0)}
// ---------------------------------------------------------------- start and stop
export async function startMatch(o={}){
 clearMatch();
 await Promise.all(Object.entries(FILES).map(async([k,p])=>{if(!M[k])try{M[k]=await import(p)}catch(e){console.error('match: '+p,e.message)}}));
 let def=modeOf(o.mode),mod=null;
 if(def.file)try{mod=await import(def.file)}catch(e){console.error('mode '+def.id,e.message);def=modeOf('rounds')}      // a mode that will not load: play Rounds instead of nothing
 const seats=G.seats,alone=solo(),n=crowd(def,o);
 G.mode=def.id;G.slow=1;G.paused=false;G.draft=null;
 const goal=def.target?Math.max(0,Math.round(+(o.target??(def.follow?targetFor(n+seats.length-1):def.targetDefault)))||0):0;                                    // 0 = endless, in both modes
 const mt=G.match={mode:def,target:goal,time:0,leader:null,point:null,winner:null,difficulty:o.difficulty||'normal',table,draft:null,podium:null,awards:null,opts:o,rivals:n,points:[],online:!!o.roster,_called:new Set(),_three:false,_news:[],_said:-9,_led:new Map(),_half:null,_cd:null,_over:-1,_done:false};
 // the people first: their own character, name and colour, or a surprise. No two share a colour
 const list=[],{own:mine,rest:teams}=shirts(o),chars=shuffle(CHARS.slice()),drop=(l,x)=>{const i=l.indexOf(x);if(i>=0)l.splice(i,1)};
 const known=c=>c==='Person'?!!G.chars?.Person:CHARS.includes(c);
 if(mt.online){for(const q of guests?.list||[]){q.on=false;M.puppet?.dismiss?.(q)}guests=null;for(const s of seats)s.draft=null;for(const e of o.roster)list.push(member(e,e.p!==G.net?.me))}else{
 for(const s of seats)drop(chars,s.char||s===seats[0]&&o.char);
 for(const[i,s]of seats.entries()){const first=!i,{c:col,name:teamName}=mine[i];s.draft=null;
  let c=s.char||(first?o.char:null),look=s.char?s.look:first?o.look:null;if(!known(c))c=first?'Bear':chars.pop()||pick(CHARS);
  s.team=col;                                               // the menu's shades differ a little: no rival may get your green
  const a=makeActor({isMe:true,name:once(s.name||first&&o.name||(alone?'You':'Player '+(s.i+1)),list),char:G.chars?.Person?'Person':c,look:wear(c,look),team:col,teamName});s.actor=a;list.push(a)}
 // then the rivals: those invited while the arena was built, or whoever is found now
 const own1=!!mod&&!def.race,L=rivals(def.id,n,list.slice(),teams,own1),back=L.some(q=>q.old);guests=null;if(!own1&&!back&&!again(def.id,n))cast=null;mt.back=back?cast.last:null;recall(L);
 for(const q of L)list.push(makeActor({name:once(q.name,list),char:q.char,look:q.look,team:q.team,teamName:q.teamName}))}
 M.puppet?.order?.(list,0);for(const a of list)await M.puppet?.knit?.(a);                       // sewn one by one with a breath in between, so the loading picture keeps moving
 for(const a of list)enlist(a);
 G.actors.length=0;G.actors.push(...list);home();
 for(const a of list){place(a,true);revive(a,true)}
 for(const a of list){sew(a);if(!a.remote&&(!a.isMe||seatOf(a)?.auto))a.bot=brain(a)}
 if(mt.online)G.net?.cast(list);
 rules=mod;ctx=mod?contextOf(mt):null;
 if(def.countdown!==false&&!o.late){G.phase='countdown';mt._cd={t:-T.LEAD,n:4,open:(o.opening??(def.opening&&G.settings?.firstCard!==false))&&rounds()&&!mt.online?.001:0};for(const a of list)if(!a.remote)hold(a)}      // late: into a match that runs already (net/sync.js)
 // without a countdown we stay in 'loading' until main.js has drawn the first picture, then play at once
 if(mod)await mod.start?.(o,ctx);
 for(const a of G.actors)if(a._m)bus.emit('spawn',{a,first:true})}
/** The same mode with as many rivals within ten minutes: the same faces again, only whoever came last makes room for a stranger (never somebody who has beaten you). */
const again=(mode,n)=>!!cast&&cast.mode===mode&&cast.n===n&&Date.now()-cast.at<=6e5;
function oldFaces(mode,n){if(!again(mode,n))return[];const L=cast.rivals.slice(0,n);if(n>2&&L.length===n)for(let i=L.length-1;i>0;i--)if(!L[i].wins){L.splice(i,1);break}return L}
/** After a match: who was here, who won, and how it stands between you. */
function remember(mt){if(apart()||!mt.winner||mt.online)return;const L=table(),w=mt.winner,ws=seatOf(w),was=cast||{rivals:[],people:{},played:0},P={...was.people};if(ws&&w.kos)P[ws.i]=(P[ws.i]||0)+1;
 const old=a=>was.rivals.find(q=>q.name===a.name)?.wins||0;
 cast={mode:mt.mode.id,n:mt.rivals,at:Date.now(),played:was.played+1,people:P,last:w.name,lastSeat:ws?ws.i:-1,rivals:L.filter(r=>!r.isMe).map(r=>({name:r.name,char:r.char,look:r.a.look,team:r.team,wins:old(r.a)+(r.a===w&&w.kos?1:0)}))}}
/** What the match remembers about a toy. */
function enlist(a){a.gun||=START;a.fun||=newFun();a._m||={dead:-1,wait:0,hand:null,handAt:0,pickAt:-1,picked:false,nemesis:null,hitBy:null,hitT:-99,koT:-99,chain:0,lost:0,wx:0,wz:0,card:null,brain:null};return a}
const sew=a=>{if(M.puppet&&!a.puppet)try{a.puppet=new M.puppet.Puppet(a)}catch(e){console.error('puppet '+a.char,e)}};
const brain=(a,d=G.match.difficulty)=>{if(M.bot)try{return new M.bot.Bot(a,d)}catch(e){console.error('bot',e)}return null};
const hold=a=>{a._m.brain=a.bot;a.bot=new Hold(a)};
/**
 * What a mode with its own file gets, once, in start(o,ctx). Its module may export
 *   start(o,ctx)  everybody stands on the map, armed and full of life; await is fine
 *   step(dt)      each step while the match runs (not during the countdown, not after the end)
 *   ko(e)         somebody was knocked out; match.js already counted it and set v.alive=false. Nobody comes back by itself: call ctx.revive
 *   clear()       the match is thrown away: remove everything you made
 *   table()       optional: your own standings, same rows as table() here
 *   over()        optional: called at the end; what it returns goes along with the event 'matchend'
 */
const contextOf=mt=>({match:mt,mods:M,seatOf,
 /** the toys of the people at this screen, in seat order */
 get people(){return G.seats.map(s=>s.actor).filter(Boolean)},
 /** everybody who belongs to the team: people and their helping bots */
 get team(){return G.actors.filter(a=>a._m)},
 /** Move a toy to a good start (first = spread out, otherwise near the others but out of sight), or to {x,y,z,yaw}. */
 place(a,at){if(at&&at!==true){a.pos.set(at.x,at.y,at.z);if(at.yaw!=null)a.yaw=at.yaw}else place(a,!!at)},
 /** Back to life: full health, full magazine, the gun it had. o = {at:{x,y,z,yaw} or false to stay on the spot, gun:id, protect:s} */
 revive(a,{at,gun,protect=T.PROTECT}={}){if(gun)a.gun=gun;enlist(a);if(at!==false)this.place(a,at);revive(a,false);a.protect=protect;bus.emit('spawn',{a})},
 /** Put a gun in its hands; it stays its gun after a knockout. */
 arm(a,id){a.gun=id;try{M.combat?.giveWeapon?.(a,id)}catch(e){console.error('giveWeapon',e)}},
 /** One more toy with a brain: {name,char,look,team,at,gun,difficulty, bot:false for one you steer yourself}. */
 add(o={}){const c=o.char||'Bear',look=M.puppet?.dressed?.(c,o.look)||o.look,a=makeActor({name:once(o.name||look?.name||NAMES[c]||'Kenneth',G.actors),char:look&&G.chars?.Person?'Person':c,look,team:o.team??TEAMS[0].c,teamName:near(o.team??TEAMS[0].c).name});if(o.gun)a.gun=o.gun;enlist(a);a._armed=1;G.actors.push(a);sew(a);if(o.bot!==false)a.bot=brain(a,o.difficulty);if(G.phase==='countdown')hold(a);this.revive(a,{at:o.at});return a},
 remove:dismiss,
 bot:brain,
 /** The end: {winner, wait:s before the podium}. Standings, photo and results follow as in every mode. */
 finish(o={}){if(o.wait!=null)mt._wait=o.wait;finish(o.winner||standings()[0]?.a||G.me,o.v||null)},
 /** For a mode with `race`, after it has set a.kos: doubles, payback, the lead, half time, the last point (its own words: export point(a,n,you)) and the win. */
 score:(a,v)=>news(mt,a,v),
 /** Words for one person (a) or, without a, for the room. */
 notice:(text,sub='',color,a)=>bus.emit('notice',{text,sub,color,...(a&&{a})})});
/** Takes a rival out of the match for good. */
function dismiss(a){const i=G.actors.indexOf(a);if(i<0)return;try{a.puppet?.dispose?.()}catch(e){console.error('puppet dispose',e)}a.puppet=null;a.bot=null;a.alive=false;G.actors.splice(i,1);const mt=G.match;if(mt?.leader===a)mt.leader=null;if(mt?.point===a)mt.point=null;if(mt)mt.points=mt.points.filter(p=>p!==a);for(const b of G.actors){if(b.lastHitBy===a)b.lastHitBy=null;if(b._m?.nemesis===a)b._m.nemesis=null;if(b._m?.hitBy===a)b._m.hitBy=null}}
const own=(f,...x)=>{try{return rules?.[f]?.(...x)}catch(e){console.error('mode '+G.mode+' '+f,e.stack||e)}};

/** Throws the match away: toys, shots, open cards. Safe to call at any time. */
export function clearMatch(){
 own('clear');rules=ctx=null;closeDrafts();if(G.draft)bus.emit('drafted',{a:G.me,id:null});
 for(const a of G.actors)try{a.puppet?.dispose?.()}catch(e){console.error('puppet dispose',e)}
 G.actors.length=0;for(const s of G.seats)s.actor=null;home();G.match=null;try{M.combat?.clearProjectiles?.()}catch(e){console.error('clearProjectiles',e)}}

/** Everybody's open hand of cards goes away unanswered. */
function closeDrafts(){for(const s of G.seats){const a=s.actor;if(!s.draft&&!a?._m?.hand)continue;s.draft=null;if(a){a._m.hand=null;bus.emit('drafted',{a,id:null})}}if(G.match)G.match.draft=null}

/** Play the same match again. */
export const rematch=()=>{if(G.room)return G.room.host&&G.room.start();const{roster,late,...o}=G.playOpts||G.match?.opts||{mode:G.mode};bus.emit('play',roster?{...o,bots:Math.max(1,Math.min(7,roster.length-G.seats.length))}:o)};   // the room is gone: the same match with bots alone

// ---------------------------------------------------------------- every step
export function stepMatch(dt){
 const mt=G.match;if(!mt)return;
 if(G.phase==='countdown')return countdown(mt,dt);
 if(G.phase==='over')return ending(mt,dt);
 if(G.phase!=='play')return;
 mt.time+=dt;
 const killY=G.level?.killY??-12;
 for(const a of G.actors){
  if(!a._m)continue;                                                   // something a mode put here and looks after itself
  if(a.remote){if(a.alive)track(a,dt);else a._m.dead+=dt;continue}      // its own browser says when it falls, picks and comes back
  if(a.alive){M.fair?.step?.(a,dt);track(a,dt);if(a.pos.y<killY||!Number.isFinite(a.pos.y))fall(a);continue}
  if(!rules)down(a,dt);else a._m.dead+=dt;if(G.phase!=='play')return}
 if(rules)own('step',dt);if(!apart())tidings(mt)}

/** The first card (`opening` in modes.js, and the setting "Card at the start"): everybody takes one before 3-2-1, like people around a table. Rivals look at theirs for a moment, people have T.AUTO seconds. True as long as somebody is choosing.
 *  Online every browser deals to its own toys and hears what the others took (dealt, from net/sync.js); the host says when it goes on, and nobody waits for a lost word longer than a few seconds. */
function choosing(mt,c,dt){c.open+=dt;if(c.open<.4)return true;                       // the loading picture lifts first
 const net=mt.online&&G.net?.running?G.net:null,late=c.open>T.AUTO+(net?.host?2.5:9);let far=0,busy=0,who=null,n=0;
 for(const a of G.actors){const m=a._m;if(!m||m.first)continue;if(a.remote){m.hand||=[];far++;if(!a.npc){who=a;n++}continue}      // an empty hand: somebody else's screen knows the cards
  const s=seatOf(a),man=s&&!s.auto;
  if(!m.hand?.length){let hand=[];try{hand=(M.stats?.drawHand?.(a,3,{guns:false})||[]).map(idOf).filter(Boolean)}catch(e){console.error('drawHand',e)}if(!hand.length){m.first=true;m.hand=null;continue}
   m.hand=hand;m.pickAt=c.open+rand(.7,2.4)}
  if(man&&!s.draft){s.draft={hand:m.hand,left:T.AUTO,max:T.AUTO};if(s===G.seats[0])mt.draft=s.draft;bus.emit('draft',{a,hand:m.hand,seat:s,title:'Your first card'})}      // also for somebody who sat down in a toy that was just choosing
  if(man&&s.draft?(s.draft.left-=dt)<=0:c.open>=m.pickAt)pickCard(a,taste(a,m.hand));else{busy++;if(man){who=a;n++}}}
 if(net?!(net.host?!busy&&!far:c.go)&&!late:busy){                       // whoever is done sees who is not
  if(n&&(c.told=(c.told??1.2)-dt)<=0){c.told=5;for(const s of G.seats)if(!s.draft&&s.actor?._m?.first)bus.emit('notice',{a:s.actor,text:n>1?n+' are still choosing':who.name+' is still choosing',color:who.team})}
  return true}
 for(const a of G.actors){const m=a._m;if(!m?.hand)continue;if(a.remote||!m.hand.length)m.hand=null;else pickCard(a,taste(a,m.hand))}      // the host's clock was quicker than ours
 net?.host&&net.send(['cd']);c.open=0;c.t=-T.LEAD-.3;return false}
/** Online: this match begins with a card (the host's setting, said to everybody with "go"). */
export const opening=on=>{const c=G.match?._cd;if(c&&on)c.open||=.001};
/** Online: the host says that everybody has a card, or (a, id) what somebody else took. */
export function dealt(a,id){const c=G.match?._cd;if(!c)return;if(!a){c.go=true;return}const m=a._m;if(!m||m.first)return;m.first=true;m.hand=null;if(id){addCard(a,id);tune(a,false)}}
function countdown(mt,dt){const c=mt._cd;if(c.open&&choosing(mt,c,dt)){for(const a of G.actors)if(a._m)a.vel.x=a.vel.z=0;return}c.t+=dt;const n=3-Math.floor(c.t/T.BEAT);
 for(const a of G.actors)if(a._m)a.vel.x=a.vel.z=0;                    // hop as much as you like, but nobody gets a head start
 if(c.t<0||n>=c.n)return;c.n=n;
 if(n>0){bus.emit('countdown',{n});return}
 for(const a of G.actors)if(a._m){if(!a.remote){a.bot=a._m.brain;a._m.brain=null}a.protect=T.PROTECT}
 G.phase='play';mt._cd=null;bus.emit('countdown',{n:0})}

/** One knocked-out toy: cards, then back in, while everybody else plays on. A person has T.AUTO seconds to choose, a bot (also one that sits in for a person) takes a moment. */
function down(a,dt){const m=a._m;m.dead+=dt;
 if(!rounds()){a.respawn=Math.max(0,T.PRACTICE-m.dead);if(a.respawn<=0)respawn(a);return}
 if(!m.hand&&!m.picked&&m.dead>=(a.isMe&&!seatOf(a)?.auto?T.HUMAN_IN:T.DRAFT_IN))deal(a);
 if(m.hand){const s=seatOf(a);
  if(s&&!s.auto&&!s.draft){s.draft={hand:m.hand,left:T.AUTO,max:T.AUTO};m.handAt=m.dead;if(s===G.seats[0])G.match.draft=s.draft;bus.emit('draft',{a,hand:m.hand,seat:s})}      // somebody sat down in a toy that was just choosing: now they choose
  const left=T.AUTO-(m.dead-m.handAt);if(s?.draft)s.draft.left=left;
  if(s&&!s.auto){a.respawn=left;if(left<=0)pickCard(a,taste(a,m.hand))}
  else{a.respawn=Math.max(.1,T.RESPAWN-m.dead);if(m.dead>=m.pickAt)pickCard(a,taste(a,m.hand))}
  return}
 if(m.picked||m.dead>T.RESPAWN){a.respawn=Math.max(0,m.wait-m.dead);if(a.respawn<=0)respawn(a)}}

function deal(a){const m=a._m;let hand=[];
 a.weapon.def=WEAPONS[a.gun]||a.weapon.def;a.slots=[a.gun];          // cards are judged against the gun you come back with
 try{hand=(M.stats?.drawHand?.(a)||[]).map(idOf).filter(Boolean)}catch(e){console.error('drawHand',e)}
 if(!hand.length){m.picked=true;m.wait=T.RESPAWN;return}             // no deck: simply come back
 const s=seatOf(a);m.hand=hand;m.handAt=m.dead;m.pickAt=m.dead+(s?rand(1.6,2.8):rand(.6,1.5));
 if(s){s.draft={hand,left:T.AUTO,max:T.AUTO};if(s===G.seats[0])G.match.draft=s.draft;bus.emit('draft',{a,hand,seat:s})}}
const idOf=c=>typeof c==='string'?c:c?.id;

/** Takes a card. During a draft it also starts the way back; at any other time (Practice playground) it works at once. */
export function pickCard(a,cardId){
 if(!a||!cardId||!G.match||G.phase==='over')return false;const m=a._m,id=idOf(cardId);
 if(a.alive){const s=m?.hand&&seatOf(a),hand=m?.hand;if(hand){if(!hand.includes(id))return false;m.hand=null;m.first=true;if(s){s.draft=null;if(s===G.seats[0])G.match.draft=null}}addCard(a,id);tune(a,false);if(hand)bus.emit('drafted',{a,id});bus.emit('card',{a,id});return true}      // with a hand: the opening card
 if(!m.hand||!m.hand.includes(id))return false;
 m.hand=null;m.picked=true;m.card=id;m.read=m.dead-m.handAt;addCard(a,id);
 const s=seatOf(a);m.wait=s?Math.max(T.SOONEST,m.dead+T.AFTER_PICK):Math.max(T.RESPAWN+rand(-.2,.4),m.dead+.3);
 if(s){s.draft=null;if(s===G.seats[0])G.match.draft=null}
 a.respawn=m.wait-m.dead;bus.emit('drafted',{a,id});return true}
/** A gun card changes the gun you come back with; a power-up joins the stack. */
const gunOf=id=>WEAPONS[id]?id:M.stats?.cardById?.(id)?.weapon||null;
function addCard(a,id){const g=gunOf(id);if(g&&WEAPONS[g]){a.gun=g;if(a.alive)arm(a)}else a.cards.push(id)}

/** Which card a bot takes: rarity first, then its own taste, then what fits its state. */
export function taste(a,hand){const like=TASTE[a.look?charOf(a.look):a.char]||[],held=WEAPONS[a.gun]?.tier||0,low=a.maxHp<90;let best=hand[0],top=-1;
 for(const id of hand){const c=M.stats?.cardById?.(id)||{},g=gunOf(id);const up=g?(WEAPONS[g]?.tier||0)-held:0;let w=g?(up>0?up*1.6+(held===0?2:.4):.5):({common:1.6,rare:2.6,epic:3.6}[c.rarity]||1.5);   // a gun of the same rarity is no reason to pass up a card
  if(like.includes(id))w+=2.4;if(low&&(id==='TeacupCannon'||id==='Tiny'))w-=2.5;
  if(id==='Giant'&&a.cards.includes('Tiny')||id==='Tiny'&&a.cards.includes('Giant'))w-=3;
  if(id==='LuckyDraw'&&G.match?.target>0&&G.match.target-a.kos<=2)w-=2;                // no time left to enjoy it
  if(c.once&&a.cards.includes(id))w-=9;
  w+=rand(1.8);if(w>top){top=w;best=id}}return best}

// ---------------------------------------------------------------- coming back
function respawn(a){const card=a._m.card,slow=seatOf(a)?clamp((a._m.read-1)*.5||0,0,2):0;place(a,false);revive(a,false);a.protect=T.PROTECT+slow;      // whoever reads the cards gets half of that time back as start protection (it ends with your first shot)
 bus.emit('spawn',{a});if(card){a._m.card=null;bus.emit('card',{a,id:card})}}

/** Recomputes stats and body size (stats.js). full = a new life: all health, fresh bubble and second winds. */
function tune(a,full){try{const f=full?M.stats?.resetLife:M.stats?.refreshStats;if(f){f(a);return}}catch(e){console.error('stats',e)}
 a.stats||={maxHp:100,scale:1};if(full)a.hp=a.maxHp}

/** Hands out the guns: the one you had, with a full magazine. In the Playground people carry the whole shelf, and every rival brings a surprise and keeps it. */
function arm(a){let id=a.gun,slots;
 if(G.mode==='practice'){const all=WEAPON_IDS.filter(w=>WEAPONS[w]);
  if(a.isMe){const nine=PRACTICE.filter(w=>WEAPONS[w]);slots=[...nine,...all.filter(w=>!nine.includes(w))];id=a.gun=slots.includes(a.weapon.def?.id)?a.weapon.def.id:slots[0]}
  else if(!a._armed){a._armed=1;const free=all.filter(w=>!G.actors.some(b=>b!==a&&b.gun===w));id=a.gun=rollGun(G.match,{fit:w=>free.includes(w)?1:0})||pick(all)||START}}
 a.slots=slots?slots.slice():[id];const def=WEAPONS[id]||null;
 try{M.combat?.giveWeapon?.(a,id)}catch(e){console.error('giveWeapon',e)}
 if(slots&&a.slots.length<slots.length)a.slots=slots.slice();
 if(a.weapon.def!==def&&def)Object.assign(a.weapon,{def,ammo:def.mag||1,reload:-1,cool:0,spin:0,fireT:0,equip:0,bloom:0,shots:0})}

export function revive(a,first){const m=a._m;
 Object.assign(m,{dead:-1,wait:0,hand:null,picked:false,hitBy:null,hitT:-99,wall:0});
 a.vel.set(0,0,0);a.onGround=true;a.groundNormal?.set(0,1,0);a.hitWall=null;a.crouch=a.sprint=false;a.slide.on=false;a.slide.t=0;a.wall.on=false;a.wall.t=0;a.dash.t=a.dash.cd=0;a.jumps=0;a.airTime=0;
 a.shield.on=false;a.shield.t=a.shield.cd=0;a.melee.t=-1;a.melee.cd=0;for(const k in a.status)a.status[k]=k==='burnBy'?null:0;
 a.streak=0;a.lastHitBy=null;a.respawn=0;a.ads=0;a.zoomFov=1;a.protect=first?0:T.PROTECT;for(const k in a.intent)a.intent[k]=typeof a.intent[k]==='number'?(k==='slot'?-1:0):false;
 a.alive=true;arm(a);tune(a,true);if(a.weapon.def)a.weapon.ammo=Math.max(1,Math.round((a.stats.mag>=1?a.stats.mag:a.weapon.def.mag)||1));a.fuel=a.stats.jetpack||0}

/** Picks a start: a short run from the action (15 to 28 m), never in an enemy's sight, never on top of someone, and turned to open space.
 *  On the way in everybody spreads out instead. d = to the nearest rival, hot = to the nearest place where somebody was hurt in the last seconds. */
export function place(a,first){const S=G.level?.spawns?.length?G.level.spawns:[{x:0,y:1,z:0,yaw:0}],W=G.world,heat=first?null:G.match?.heat;let best=S[0],top=-1e9;
 for(const s of S){let d=60,seen=0,shy=0,hot=99;
  for(const b of G.actors){if(b===a||!b.alive||(b.side&&b.side===a.side))continue;const q=Math.hypot(b.pos.x-s.x,b.pos.z-s.z,(b.pos.y-s.y)*1.5);d=Math.min(d,q);
   if(!first){v1.set(b.pos.x,b.pos.y+b.eye,b.pos.z);v2.set(s.x,s.y+1.1,s.z);if(sees(W,v1,v2)){seen++;shy=Math.max(shy,q<12?90:q<30?40:22)}}}
  if(heat)for(const h of heat)if(G.time-h.t<7)hot=Math.min(hot,Math.hypot(h.x-s.x,h.z-s.z));
  let w=first?d+rand(3):spread(d)+(hot<99?spread(hot)*.5:0)+rand(3)-shy-Math.max(0,seen-1)*12;
  if(d<2)w-=500;if(!first&&a._m?.spawn===s)w-=6;if(!first&&Math.hypot(a.pos.x-s.x,a.pos.z-s.z)<8)w-=8;
  if(w>top){top=w;best=s}}
 if(a._m)a._m.spawn=best;let y=best.y;try{const g=W?.ground?.(best.x,best.y+1,best.z);if(g!=null&&Math.abs(g-y)<2)y=g}catch{}
 a.pos.set(best.x,y+.02,best.z);a.pitch=0;a.yaw=face(a,best.yaw||0)}
/** How good a distance is for a start: best at 15 to 22 m, still fine to 28, then every metre is only a longer walk. */
const spread=d=>d<15?d*1.2-3:d<22?15:d<28?15-(d-22)*.6:11.4-(d-28)*.9;
const sees=(W,p,q)=>{try{return W?.los?!!W.los(p,q):false}catch{return false}};
const free=(p,yaw,max)=>{try{v3.set(-Math.sin(yaw),0,-Math.cos(yaw));const h=G.world?.ray?.(p,v3,max,true);return h?h.dist:max}catch{return max}};
/** The best way to look from here: far view first, then the map maker's own direction and the way to the nearest rival. */
function face(a,yaw0){const p=v1.set(a.pos.x,a.pos.y+1.3,a.pos.z);let foe=null,fd=1e9;for(const b of G.actors)if(b!==a&&b.alive){const d=b.pos.distanceToSquared(a.pos);if(d<fd){fd=d;foe=b}}
 const fy=foe?Math.atan2(-(foe.pos.x-a.pos.x),-(foe.pos.z-a.pos.z)):yaw0;let best=yaw0,top=-1e9;
 for(let i=0;i<16;i++){const y=yaw0+i*TAU/16,open=Math.min(free(p,y,24),free(p,y+.22,24)+3,free(p,y-.22,24)+3),w=open+4*Math.cos(wrapPi(y-yaw0))+3*Math.cos(wrapPi(y-fy));if(w>top){top=w;best=y}}
 return wrapPi(best)}

// ---------------------------------------------------------------- knockouts and score
function fall(a){const m=a._m,by=m.hitBy&&m.hitBy!==a&&G.time-m.hitT<T.CREDIT?m.hitBy:null;
 if(G.mode==='practice'&&a.isMe){place(a,false);a.vel.set(0,0,0);a.airTime=0;a.protect=T.PROTECT;bus.emit('spawn',{a});return}
 if(!Number.isFinite(a.pos.y))a.pos.set(0,0,0);
 a.fun.falls++;a._m.fell=true;
 if(M.combat?.kill)try{M.combat.kill(a,{a:by,kind:'fall'})}catch(e){console.error('kill',e)}
 if(a._m.dead>=0||a.alive)return;                                               // no combat module, or something saved it: count the fall here
 a.hp=0;a.alive=false;bus.emit('ko',{a:by,v:a,def:by?.weapon?.def||null,pos:a.pos.clone(),dir:new Vector3(0,-1,0),head:false,melee:false,fall:true})}

function onKo(e){const mt=G.match,v=e?.v,m=v?._m;if(!mt||!v)return;const a=e.a&&e.a!==v?e.a:null;
 if(!m){if(rules&&G.phase==='play'){if(a?._m){a.kos++;a.streak++;tally(a,v,e,false)}own('ko',e)}return}      // a mode's own creature: count it for whoever did it, the rest is the mode's business
 if(m.dead>=0)return;                                                   // counted once, whatever is sent
 if(v.isMe&&G.mode==='practice'){v.alive=true;v.hp=Math.max(1,v.hp);return}                   // Practice: you cannot be knocked out
 v.alive=false;v.hp=0;m.dead=0;m.picked=false;m.hand=null;m.card=null;m.read=0;m.lost=v.streak;v.gun=v.weapon.def?.id||v.gun;      // what you hold when you go down is what you come back with
 v.respawn=rules?0:rounds()?T.RESPAWN:T.PRACTICE;v.shield.on=false;v.slide.on=false;v.wall.on=false;v.ads=0;v.weapon.spin=0;v.weapon.reload=-1;
 if(G.phase!=='play')return;
 v.deaths++;v.streak=0;const fell=e.fall||m.fell;m.fell=false;if(rules){if(a?._m){a.kos++;a.streak++;tally(a,v,e,fell)}else if(!a&&!fell)v.fun.own++;own('ko',e);return}
 if(!a){if(!fell)v.fun.own++;return}
 a.kos++;a.streak++;tally(a,v,e,fell);news(mt,a,v)}
/** What a counted knockout sets off: doubles, revenge, and the news of the race. */
function news(mt,a,v){const am=a._m;am.chain=mt.time-am.koT<T.CHAIN?am.chain+1:1;am.koT=mt.time;v._m.nemesis=a;
 if(am.chain>=2)bus.emit('streak',{a,n:am.chain});
 score(mt,a,v,am)}

function tally(a,v,e,fell){if(v.fun?.by)v.fun.by[a.id]=(v.fun.by[a.id]||0)+1;const f=a.fun,id=e.def?.id||a.weapon.def?.id,d=Math.hypot(a.pos.x-v.pos.x,a.pos.y-v.pos.y,a.pos.z-v.pos.z);
 if(!fell)f.longest=Math.max(f.longest,d);if(e.melee||e.def?.cls==='melee')f.melee++;else if(id)f.guns[id]=1;
 if(SILLY.has(id)&&!e.melee)f.silly++;if(e.kind==='explode'||e.kind==='blast'||e.def?.proj?.explode)f.blast++;if(e.head)f.heads++;
 if(id&&!e.melee)f.koBy[id]=(f.koBy[id]||0)+1;f.best=Math.max(f.best,a.streak)}

const hush=mt=>solo()&&mt.time-(G.me?._m?.koT??-9)<T.HUSH;
/** Lines for the room come one at a time: what does not fit now waits a moment, and is dropped when it is old or no longer true (ok). */
function say(n,e,ok){const mt=G.match;if(!mt._news.length&&mt.time-mt._said>=T.QUIET&&(n==='lead'&&e.a?.isMe||!hush(mt))){mt._said=mt.time;bus.emit(n,e)}else mt._news.push({n,e,ok,t:mt.time})}
function tidings(mt){
 if(mt.back&&mt.time>1.4){const n=mt.back;mt.back=null;const a=G.actors.find(b=>b.name===n&&!b.isMe),d=a&&solo()?duel(a):null;if(a)say('notice',{text:`${a.name} is back`,sub:d?d.text:'Won the last one',color:a.team});else if(solo()&&cast?.lastSeat===0){const b=G.actors.find(b=>b.name===cast.rivals[0]?.name);if(b)say('notice',{text:`${b.name} wants revenge`,sub:'You won the last one',color:b.team})}}
 while(mt._news.length&&mt.time-mt._said>=T.QUIET&&!hush(mt)){const x=mt._news.shift();if(mt.time-x.t>T.STALE||x.ok&&!x.ok())continue;mt._said=mt.time;bus.emit(x.n,x.e)}}
const tell=(a,text,sub,c)=>say('notice',{a,text,sub,color:c.team});
/** Under 'Payback!': the truth about the two of you, this one counted. */
const even=(a,v)=>{const me=v.fun?.by?.[a.id]||0,them=a.fun?.by?.[v.id]||0;return me<them?`${them-me} more and you are even`:me===them&&me>1?`${me} : ${them}. Now you are even`:`${v.name} had it coming`};
const PLACE=['','first','second','third','fourth','fifth','sixth','seventh','last'],placeOf=a=>table().findIndex(r=>r.a===a)+1;
/** Lead, half time, comeback, match point, the win, and one short line for each person this knockout meant something to. Endless (target 0): a leader, but never a last point. */
function score(mt,a,v,am){const goal=mt.target,left=goal>0?goal-a.kos:Infinity,old=mt.leader,you=a.isMe&&solo(),name=you?'You':a.name;
 if(left<=0){if(!mt.online||!G.net||G.net.host)finish(a,v);return}      // online the host has the last word (net/sync.js, fin)
 const lead=a!==old&&(!old||a.kos>old.kos);if(lead){if(old)mt._led.set(old.id,mt.time);mt.leader=a}
 if(left===1&&!mt._called.has(a.id)){mt._called.add(a.id);mt.points.push(a);mt.point=a;const n=mt.points.length;mt._news.length=0;mt._said=mt.time+.7;
  bus.emit('matchpoint',{a,n,text:n>1?`MATCH POINT x${n}`:'MATCH POINT',sub:n>1?'Next one wins':you?'One more and you win':`Stop ${a.name}!`,...own('point',a,n,you)});am.nemesis=am.nemesis===v?null:am.nemesis;return}
 if(goal>=10&&!mt._half&&a.kos*2>=goal){mt._half=new Map(table().map(r=>[r.id,r.rank]));say('notice',{text:'Halfway',sub:`${name} lead${you?'':'s'} with ${a.kos}`,color:a.team});return}
 if(left<=3&&left>1&&!mt._three&&!mt._called.size&&goal>5){mt._three=true;say('notice',{text:you?`You need ${left} more`:`${a.name} needs ${left} more`,sub:'',color:a.team},()=>!mt._called.size&&goal-a.kos===left);return}
 if(lead&&old&&a.kos>1&&race()){const up=!mt._up&&mt._half?.get(a.id)===G.actors.length&&G.actors.length>2;if(up)mt._up=true;say('lead',{a,...(up&&{text:'From last to first',sub:you?'What a comeback':`${a.name} was last at half time`,big:you})},()=>mt.leader===a);return}
 if(!mt._hunt&&a===mt.leader&&race()&&G.actors.length>2){let n=0;for(const q of G.actors)if(q!==a&&q.kos>n)n=q.kos;const d=a.kos-n;if(d>=4){mt._hunt=true;      // the rivals go for a runaway leader (crown() in bot.js): say so, once
  say('notice',{text:you?'They want your crown':`${a.name} is running away with it`,sub:`${word(d)} ahead. ${!you?'Go for the crown':mt.difficulty==='easy'?'Keep it':'Everybody is after you'}`,color:a.team},()=>mt.leader===a);return}}
 let said=0;
 if(a.isMe&&am.nemesis===v){am.nemesis=null;said=1;tell(a,'Payback!',even(a,v),a)}
 else if(a.isMe&&v._m.lost>=4){said=1;tell(a,'Party over',`${v.name} had ${v._m.lost} in a row`,v)}
 if(v.isMe&&v._m.lost>=4){said=1;tell(v,'Streak over',`${a.name} ended your ${v._m.lost} in a row`,a)}
 if(!said&&race()&&(a.streak===5||a.streak===10))say('notice',{text:you?`${a.streak} in a row!`:`Nobody stops ${a.name}`,sub:you?'Nobody can stop you':`${a.streak} in a row. Somebody try`,color:a.team},()=>a.streak>=5)}

// ---------------------------------------------------------------- the end
export function finish(a,v){const mt=G.match;if(!mt||G.phase==='over')return;
 mt.winner=mt.leader=a;mt.point=null;G.phase='over';mt._over=0;
 mt._news.length=0;closeDrafts();for(const b of G.actors)if(b._m){b._m.hand=null;b.respawn=0}
 if(!apart()&&a?.bot&&a.alive){a.protect=6;a.bot=new Cheer(a,0,a.yaw,.7)}                          // the winner stands still for a breath, then jumps: the camera may be looking
 if(mt._wait==null&&!apart()&&v&&solo()&&!seatOf(a))mt._wait=T.END_LOOK;
 bus.emit('finalko',{a,v})}
/** Ends the match now (the pause menu, the only end of an endless one); whoever leads wins, with podium and results as always. */
export function endMatch(){const mt=G.match;if(!mt||mt._done||G.phase==='over'||G.net&&!G.net.host)return;if(mt._cd)for(const a of G.actors)if(a._m&&!a.remote)a.bot=a._m.brain;mt._cd=null;G.paused=false;finish(standings()[0]?.a||G.me,null)}
const standings=()=>own('table')||table();

function ending(mt,dt){if(mt._done)return;mt._over+=Math.min(.1,dt/Math.max(.02,G.slow||1));      // real seconds: the slow motion must not stretch the wait
 if(mt._over<(mt._wait??T.END_WAIT))return;mt._done=true;
 try{M.combat?.clearProjectiles?.()}catch{}
 const tab=standings(),aw=mt.awards=mt._aw||awards(tab),more=own('over')||{};
 try{podium(tab)}catch(e){console.error('podium',e)}
 for(const r of tab)r.awards=aw.filter(w=>w.a===r.a);shown=[aw.map(w=>w.id),...shown].slice(0,2);
 let extra={};if(!apart())try{remember(mt);for(const r of tab)if(r.isMe)r.story=own('story',mt,tab,r)||story(mt,tab,r);const me=G.seats[0]?.actor,foe=mt.winner===me?tab.filter(r=>!r.isMe).sort((p,q)=>winsOf(q.a)-winsOf(p.a)||p.rank-q.rank)[0]?.a:mt.winner;extra={cast,duel:solo()&&me&&foe&&!mt.online?duel(foe):null,story:solo()&&me?tab.find(r=>r.a===me)?.story||null:null}}catch(e){console.error('story',e)}
 bus.emit('matchend',{winner:mt.winner,table:tab,awards:aw,time:mt.time,podium:mt.podium,...extra,...more})}
const winsOf=a=>cast?.rivals.find(q=>q.name===a.name)?.wins||0;
/** Matches won since you play against these faces: {name,team,them,you,text:'Zuri 2 : 1 You'}, or null as long as nobody has won. */
function duel(a){const them=winsOf(a),you=cast?.people[G.seats[0].i]||0;return them+you?{name:a.name,team:a.team,look:a.look,char:a.char,them,you,text:`${a.name} ${them} : ${you} You`}:null}
const word=n=>['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n]||String(n),clock=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
/** How it went for one person, in one line {text,kind}: the first thing that is true and worth a sentence. */
function story(mt,tab,r){const a=r.a,w=tab[0],n=tab.length,f=a.fun,half=mt._half?.get(a.id)||0,L=(kind,text)=>({kind,text});
 if(n<2)return null;
 if(r.rank===1){const gap=r.kos-tab[1].kos;if(gap===1)return L('close','By one knockout');if(half===n&&n>2)return L('comeback','From last at half time to first');if(!r.deaths)return L('clean','Nobody ever got you');return L('ahead',gap?`${word(gap)} knockouts ahead of ${tab[1].name}`:`Level with ${tab[1].name}, but you went down less often`)}
 const gap=w.kos-r.kos,led=mt._led.get(a.id)??-99,by=Object.entries(f.by||{}).sort((p,q)=>q[1]-p[1])[0],foe=by&&tab.find(q=>q.id===+by[0]),back=foe?.a.fun?.by?.[a.id]||0;
 if(gap<=2)return L('close',gap?`${word(gap)} knockout${gap===1?'':'s'} short`:'Level, but they went down less often');
 if(mt.time-led<40&&led>10)return L('led',`You had the lead until ${clock(led)}`);
 if(half===n&&n>3&&r.rank<=3)return L('climb',`From last at half time to ${PLACE[r.rank]}`);
 if(half===1&&r.rank>2)return L('fell',`First at half time, ${r.rank===n?'last':PLACE[r.rank]} at the end`);
 if(foe&&by[1]>=3)return L('nemesis',`${foe.name} got you ${by[1]} times. You got ${foe.name} ${back===1?'once':back===2?'twice':back?back+' times':'never'}`);
 const prey=tab.filter(q=>q.a!==a).map(q=>({q,n:q.a.fun?.by?.[a.id]||0})).sort((p,q)=>q.n-p.n)[0],[gid,gn]=Object.entries(f.koBy||{}).sort((p,q)=>q[1]-p[1])[0]||[],tool=WEAPONS[gid]?.name,L2=[];      // what only this match can say; the record book beside it knows the longest shot and the best run
 if(prey?.n>=5&&prey.n>=r.kos*.3)L2.push(L('prey',`You got ${prey.q.name} ${prey.n} times. They noticed`));if(tool&&gn>=5&&gn>=r.kos*.45)L2.push(L('gun',`${/^(the|twins|throwing)/i.test(tool)?tool:'The '+tool} did ${gn} of your ${r.kos}. You held it`));if(L2.length)return pick(L2);
 if(f.longest>=22)return L('best',`Your longest shot: ${Math.round(f.longest)} m`);if(f.best>=3)return L('best',`Your best run: ${f.best} in a row`);
 return L('gap',`${word(gap)} knockouts behind ${w.name}`)}


/** The best three stand side by side on an open spot and celebrate; nobody can shoot any more. */
function podium(tab){const w=tab[0].a,spots=[];if(w.alive&&w.onGround)spots.push({x:w.pos.x,y:w.pos.y,z:w.pos.z,yaw:w.yaw,home:3});
 for(const s of G.level?.spawns||[])spots.push(s);if(!spots.length)spots.push({x:0,y:0,z:0,yaw:0});
 let best=null;for(const s of spots){v1.set(s.x,s.y+1.2,s.z);let sum=s.home||0,front=0,yaw=s.yaw||0;for(let i=0;i<16;i++){const y=i*TAU/16,d=free(v1,y,9);sum+=Math.min(d,5);const f=Math.min(d,free(v1,y+.3,9),free(v1,y-.3,9));if(f>front){front=f;yaw=y}}
  let flat=1;for(const k of[-1.5,1.5]){const g=floorAt(s.x+Math.cos(yaw)*k,s.y,s.z-Math.sin(yaw)*k);if(g==null)flat=0}
  // the camera swings a little from side to side in front of the three: nothing may stand between it and them (a door post, a crate)
  let seen=0;const e=Math.min(5.5,free(v1,yaw,6))-.2;for(const t of[-.2,.2]){v2.set(s.x-Math.sin(yaw+t)*e,s.y+1.5,s.z-Math.cos(yaw+t)*e);for(const k of[-1.45,0,1.45])if(sees(G.world,v2,v3.set(s.x+Math.cos(yaw)*k,s.y+1.1,s.z-Math.sin(yaw)*k)))seen++}
  const q=sum+front*3+flat*25+seen*12;if(!best||q>best.q)best={q,yaw,x:s.x,y:s.y,z:s.z}}
 const {x,y,z,yaw}=best,R=[Math.cos(yaw),-Math.sin(yaw)],F=[-Math.sin(yaw),-Math.cos(yaw)],top=tab.slice(0,3).map(r=>r.a);
 for(const b of G.actors){if(!b._m)continue;const i=top.indexOf(b);
  if(i>=0){const side=[0,1.45,-1.45][i],back=i?-.35:.25,px=x+R[0]*side+F[0]*back,pz=z+R[1]*side+F[1]*back;if(!b.alive){revive(b,true);bus.emit('spawn',{a:b,podium:true})}
   b.pos.set(px,(floorAt(px,y,pz)??y)+.02,pz);b.yaw=yaw;b.pitch=0}
  else if(b.alive&&Math.hypot(b.pos.x-x,b.pos.z-z)<6)scoot(b,x,z);
  b.vel.set(0,0,0);b.shield.on=false;b.ads=0;b.protect=0;b.weapon.spin=0;b.bot=new Cheer(b,i<0?9:i,b.yaw)}
 G.match.podium={pos:new Vector3(x,y,z),yaw}}
const floorAt=(x,y,z)=>{try{const g=G.world?.ground?G.world.ground(x,y+1,z):y;return g!=null&&Math.abs(g-y)<.5?g:null}catch{return null}};
/** Moves a bystander out of the photo, to the free start farthest from it. */
function scoot(b,x,z){let top=0,t=null;for(const s of G.level?.spawns||[]){const d=Math.hypot(s.x-x,s.z-z);if(d>top&&!G.actors.some(o=>o!==b&&Math.hypot(o.pos.x-s.x,o.pos.z-s.z)<1.2)){top=d;t=s}}if(t)b.pos.set(t.x,t.y+.02,t.z)}

const still=i=>{for(const k in i)i[k]=typeof i[k]==='number'?(k==='slot'?-1:0):false};
/** Before FIGHT: nobody walks or shoots, everybody may hop on the spot; rivals do because they cannot wait. It drives you too, but leaves your view and your jump alone. */
class Hold{constructor(a){this.a=a;this.t=rand(.4,1.8)} think(dt){const a=this.a,i=a.intent,J=i.jump,H=i.jumpHeld;still(i);if(a.isMe){i.jump=J;i.jumpHeld=H;return}this.t-=dt;if(this.t<0){i.jump=true;this.t=rand(.75,1.5)}i.jumpHeld=!a.onGround||i.jump}}
/** After the match: the winner jumps for joy, second place hops politely, the rest sulk. */
class Cheer{constructor(a,rank,yaw,t){this.a=a;this.r=rank;this.yaw=yaw;this.t=t??(rank?rand(.5,1.2):.15);this.n=0}
 think(dt){const {a,r}=this,i=a.intent;still(i);if(a.puppet?.soul?.show>=0)return;this.t-=dt;      // it shows off just now (results.js): no jumping in between
  if(r===0){a.yaw=this.yaw+Math.sin(this.n*Math.PI/2)*.35;a.pitch=.12;if(this.t<0&&a.onGround){i.jump=i.jumpHeld=true;this.n++;this.t=this.n%4?.95:1.7}else if(this.n%4===0&&!a.onGround&&a.vel.y>1.5&&a.airTime>.12&&!this.dbl){i.jump=true;this.dbl=1}if(a.onGround)this.dbl=0}
  else if(r===1){a.yaw=this.yaw-.22;if(this.t<0&&a.onGround){i.jump=true;this.t=rand(1.6,2.4)}}
  else if(r===2){a.yaw=this.yaw+.22;i.crouch=this.t<.35;if(this.t<0)this.t=rand(1.1,1.8)}
  else{a.pitch=-.35;i.crouch=true}}}

// ---------------------------------------------------------------- table and awards
/** Standings, best first: {a,id,name,char,team,teamName,isMe,rank,kos,deaths,cards,gun,fav,best,fun}. */
export function table(){return G.actors.filter(a=>a._m).sort((p,q)=>q.kos-p.kos||(q===G.match?.winner)-(p===G.match?.winner)||p.deaths-q.deaths||(q.fun?.dealt||0)-(p.fun?.dealt||0)).map((a,i)=>({a,id:a.id,name:a.name,char:a.char,team:a.team,teamName:a.teamName,isMe:a.isMe,rank:i+1,kos:a.kos,deaths:a.deaths,cards:a.cards.slice(),gun:a.gun,fav:fav(a),best:a.fun?.best||0,fun:a.fun}))}
const fav=a=>{const f=a.fun||{};let id=null,top=0;for(const k in f.dmgBy){const w=f.dmgBy[k]+(f.koBy[k]||0)*60;if(w>top){top=w;id=k}}return id||a.gun||null};
const s1=(n,w)=>`${n} ${w}${n===1?'':'s'}`,m0=n=>Math.round(n),times=n=>(n=m0(n))===1?'once':n===2?'twice':n+' times';
// [id, title, what the best toy usually reaches, value, line, per]. per:1 = grows with the length of the match, so the number is for one to 20 knockouts. From 70% of it on it counts; the value over it decides which awards are the most special in this match.
// The numbers are the best of six toys in the median match (107 matches in Node, December 2026). Too low, and the same four stand there every evening: tools/tests/words.mjs counts it.
const AWARDS=[
 ['sniper','Eagle eye',26,f=>f.longest,n=>`Knocked someone out from ${m0(n)} m away`],
 ['clown','Clown',5,f=>f.silly,n=>`${n} knockouts with the silliest guns`,1],
 ['melee','Too close',6,f=>f.melee,n=>`${n} knockouts at hugging distance`,1],
 ['streak','Untouchable',8,f=>f.best,n=>`${n} in a row without going down`],
 ['boom','Kaboom',12,f=>f.blast,n=>`${n} explosive knockouts. Neighbours complained`,1],
 ['guns','Gun hoarder',5,f=>G.match?.ladder?0:Object.keys(f.guns).length,n=>`Knockouts with ${n} different guns`],
 ['heads','Headhunter',2.8,f=>f.heads,n=>`${n} knockouts right between the ears`],
 ['wall','Wallflower',11,f=>f.wallrun,n=>`Ran ${m0(n)} m along one wall. Floors are for losers`],
 ['air','Frequent flyer',5,f=>f.air,n=>`${n.toFixed(1)} s in the air in one go`],
 ['bounce','Bank robber',180,f=>f.bounces,n=>`${n} bounces, some of them on purpose`,1],
 ['jumps','Kangaroo',90,f=>f.jumps,n=>`${n} jumps. Has never met a floor it liked`,1],
 ['pads','Trampoline kid',11,f=>f.pads,n=>`${s1(n,'ride')} on the jump pads`,1],
 ['aim','Spray and pray',1,f=>f.shots>=60&&f.hits/f.shots<.085?.085/Math.max(.02,f.hits/f.shots):0,(n,f)=>`Hit ${m0(100*f.hits/f.shots)}% of ${f.shots} shots. The wall is very dead`],
 ['sharp','Sharp shooter',1,f=>f.shots>=25&&f.hits/f.shots>.3?f.hits/f.shots/.3:0,(n,f)=>`Hit with ${m0(100*Math.min(1,f.hits/f.shots))}% of all shots`],
 ['block','Brick wall',26,f=>f.blocks,n=>`${n} hits stopped cold`,1],
 ['own','Own goal',1,f=>f.own*1.3,n=>`Blew up their own bottom ${times(n/1.3)}`],
 ['fall','Gravity tester',1,f=>f.falls*1.2,n=>`Fell off the map ${times(n/1.2)}. It still works`],
 ['sponge','Bullet sponge',4000,f=>f.taken,n=>`Soaked up ${m0(n)} damage`,1],
 ['bag','Punching bag',19,(f,a)=>a.deaths,n=>`Knocked out ${n} times. Brave`,1],
 ['cat','Nine lives',1,(f,a,mt)=>a.kos>0&&a.deaths<=mt.time/60?1.4+(a.deaths?0:1.5):0,(n,f,a)=>a.deaths?`Went down only ${times(a.deaths)}`:'Never went down'],
 ['snack','Here for the snacks',1,(f,a)=>a.kos===0?1.5:0,()=>'Zero knockouts, lovely company']];
let shown=[];                                                          // the awards of the last two matches, newest first: they step back, so the wall looks different every time
/** Up to four awards: the most unusual feats of this match, spread over different toys. */
export function awards(tab=table()){const mt=G.match||{time:0},c=[],long=clamp((tab[0]?.kos||0)/20,.2,4);
 for(const [id,title,usual,val,line,per] of AWARDS){const min=per?Math.max(2.8,usual*long):usual;let who=null,top=0;for(const r of tab){const n=val(r.fun||newFun(),r.a,mt)||0;if(n>=min*.7&&n>top){top=n;who=r}}
  if(who)c.push({id,title,blurb:line(top,who.fun,who.a),a:who.a,name:who.name,char:who.char,team:who.team,isMe:who.isMe,w:Math.min(3,top/min)*rand(.85,1.15)*(shown[0]?.includes(id)?.4:shown[1]?.includes(id)?.7:1)+(who.isMe?.25:0)})}
 c.sort((p,q)=>q.w-p.w);const out=[],seen=new Set();for(let pass=0;pass<2;pass++)for(const w of c)if(out.length<4&&!out.includes(w)&&(pass||!seen.has(w.a))){out.push(w);seen.add(w.a)}
 return out}

/** Longest wall run and longest flight, measured while they happen. */
function track(a,dt){const f=a.fun,m=a._m;
 if(a.wall.on){if(m.wall)m.wall+=Math.hypot(a.pos.x-m.wx,a.pos.z-m.wz);else m.wall=.001;m.wx=a.pos.x;m.wz=a.pos.z;if(m.wall>f.wallrun)f.wallrun=m.wall}else m.wall=0;
 m.air=a.onGround||a.wall.on?0:(m.air||0)+dt;if(m.air>f.air)f.air=m.air}
const shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l};

/** Remembers where people get hurt: the last 12 places, one per second and spot. Starts and lonely bots look here. */
function warm(p){const L=G.match.heat||=[];for(const h of L)if(G.time-h.t<9&&Math.abs(h.x-p.x)+Math.abs(h.z-p.z)<4){h.t=G.time;return}let o=L.length<12?null:L[0];if(o)for(const h of L)if(h.t<o.t)o=h;if(!o)L.push(o={});o.x=p.x;o.y=p.y;o.z=p.z;o.t=G.time}
const on=(n,f)=>bus.on(n,e=>{if(G.match&&G.phase==='play'&&e)f(e)}),count=(n,k)=>on(n,e=>{if(e.a?.fun)e.a.fun[k]++});
bus.on('ko',onKo);
// a gun is yours from the moment you hold it: from a mystery box, a card or the Playground's shelf
on('pad',e=>{if(e.a)e.a.offPad=true});for(const n of['land','spawn','ko'])on(n,e=>{const a=n==='ko'?e.v:e.a;if(a)a.offPad=false});      // for the stamp (words.js, feats): still in the air from a jump pad
on('shrine',e=>{const a=e.a,o=e.from;if(!e.taken||!o||!race())return;for(const[x,text,sub,snd]of[[a,'Snatched!',`${o.name} wanted that one`,'snatch'],[o,'Snatched',`${a.name} was faster`,'missed']]){const m=x._m;if(!x.isMe||!seatOf(x)||!m||G.time-(m.snT??-99)<20)continue;m.snT=G.time;say('notice',{a:x,text,sub,color:(x===a?o:a).team,snd})}});      // two hands, one gun: who got it, who did not
bus.on('equip',e=>{if(G.match&&e?.a?._m&&e.a.alive&&e.def?.id)e.a.gun=e.def.id});
// somebody gets up in the middle of a match: their toy plays on by itself
bus.on('leave',()=>{if(!G.match)return;for(const a of G.actors)if(a.isMe&&!seatOf(a)){a.isMe=false;const m=a._m;if(m?.hand)m.pickAt=m.dead+.5;if(G.phase==='countdown'&&m)m.brain=brain(a);else if(G.phase==='play')a.bot=brain(a)}home()});
on('hit',e=>{const {a,v}=e,d=e.dmg||0;if(a&&v&&a!==v)warm(v.pos);if(v?._m&&a&&a!==v){v._m.hitBy=a;v._m.hitT=G.time}if(v?.fun)v.fun.taken+=d;
 if(a?.fun&&a!==v){a.fun.dealt+=d;const id=e.def?.id;if(id&&!e.melee)a.fun.dmgBy[id]=(a.fun.dmgBy[id]||0)+d;if(!e.melee&&(!e.kind||e.kind==='shot'||e.kind==='bullet'||e.kind==='direct'))a.fun.hits+=1/Math.max(1,e.def?.pellets||1)}});
count('shot','shots');count('jump','jumps');count('pad','pads');count('dash','dashes');count('block','blocks');
on('bounce',e=>{const a=e.a||e.owner;if(a?.fun)a.fun.bounces++});
