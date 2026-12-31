// An online room: one person hosts, friends come in with its code. This file knows who is here, what the host has chosen and when it starts; the match itself is sync.js.
// Everybody is connected to the host only; what friends need to know of each other goes through there. bus 'room' {what}: people | opts | state | gone (with words to show).
import {bus,load,save} from '../util.js';import {G} from '../game/state.js';import {seats} from '../game/seats.js';import {build} from '../alive.js';import {TEAMS,castOnline} from '../game/match.js';import {modeOf} from '../game/modes.js';import {RACE_IDS,sanitize} from '../characters/look.js';
import {Wires,newCode,readCode,spoken} from './wires.js';import {Link,canLink} from './link.js';import {Net} from './sync.js';
export {readCode,spoken};
export const MOST=8;
/** Is that a toy of mine and one of its four moves? */
const shows=(s,n)=>Number.isInteger(s)&&s>=0&&s<6&&Number.isInteger(n)&&n>=0&&n<4;
const num=(v,d=0)=>Number.isFinite(+v)?+v:d,line=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f<>&"]/g,'').trim().slice(0,n),dist=(a,b)=>Math.abs((a>>16)-(b>>16))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a&255)-(b&255));
/** What somebody else's browser says about a toy, made harmless: short plain words and numbers only. */
function cleanLook(l){if(!l||typeof l!=='object')return null;const o={};let n=0;for(const[k,v]of Object.entries(l)){if(!/^\w{1,24}$/.test(k)||k==='__proto__'||++n>40)continue;if(typeof v==='number'&&Number.isFinite(v)||typeof v==='boolean')o[k]=v;else if(typeof v==='string')o[k]=line(v,24)}return o}
const cleanSeat=s=>({name:line(s?.name,16)||'Friend',char:/^\w{1,16}$/.test(s?.char)?s.char:null,look:s?.look?sanitize(cleanLook(s.look)):null,like:Math.max(0,Math.min(0xffffff,num(s?.team,TEAMS[0].c)|0))});
/** The mode of a room: only what can be played online, else Chaos. */
const netMode=id=>{const m=modeOf(id);return m.net?m.id:'rounds'};
const cleanStart=(o,L)=>[{mode:netMode(o?.mode),seed:num(o?.seed)|0,map:line(o?.map,20),target:Math.max(0,Math.min(100,num(o?.target)|0)),difficulty:['easy','normal','hard','brutal'].includes(o?.difficulty)?o.difficulty:'normal',bots:num(o?.bots)|0},
 (Array.isArray(L)?L:[]).slice(0,MOST).map((e,i)=>({...cleanSeat(e),n:i,p:num(e?.p)|0,s:num(e?.s)|0,team:num(e?.team)|0,bot:e?.bot?1:0}))];
/** The people at this screen, as the others get to see them. */
export const mySeats=()=>seats.map((s,i)=>({name:s.name||s.look?.name||(i?'Friend '+(i+1):load('netname','')||'Friend'),char:s.char||'Bear',look:s.look||null,team:s.team}));
const words={version:'Your game and theirs are not the same version. Both of you: load the page again',full:'This room is full',nobody:'Nobody answered. Check the code, and that your friend still has the room open',
 blocked:'Found the room, but the two networks would not let you connect. Try another Wi-Fi, or let somebody else host',offline:'No way out to the internet right now',old:'This browser cannot play online',closed:'The host closed the room',lost:'The connection to the host broke',out:'The host took you out of the room'};
export let room=null;
export class Room{
 /** code = the five letters people read to each other; full = all fifteen, for the link (just the five for a guest who typed them, until the host tells). */
 constructor(host,code){this.host=host;this.full=code;this.code=spoken(code);this.me=host?0:-1;this.people=[];this.guests=new Map;this.opts=null;this.state=host?'opening':'calling';this.gone=false;this.running=false;this.born=performance.now();this.beat=setInterval(()=>this.pulse(),1000)}
 tell(what,x){bus.emit('room',{what,room:this,...x})}
 go(state,x){this.state=state;this.tell('state',x)}
 get seatsTaken(){return this.people.reduce((n,p)=>n+p.seats.length,0)}
 /** Everybody's toys in one list, for the lobby and the start. */
 get toys(){return this.people.flatMap(p=>p.seats.map((s,i)=>({...s,p:p.p,s:i,ping:p.ping,mine:p.p===this.me,host:p.p===0,state:p.state})))}
 // ------------------------------------------------------------ the host
 openUp(){this.people=[{p:0,seats:[],ping:0,state:'lobby'}];this.setMine();this.wires=new Wires([this.full,this.code],'host',(l,door)=>this.letter(l,door));const t=setInterval(()=>{if(this.gone||this.wires.up){clearInterval(t);if(!this.gone)this.go('lobby')}else if(this.wires.broken||performance.now()-this.born>15000){clearInterval(t);this.end(this.wires.broken?'old':'offline')}},100)}
 letter(l,door){const id=l.k,box=l.id;if(typeof id!=='string'||id.length>40||typeof box!=='string'||box.length>40)return;let g=this.guests.get(id);const back=m=>this.wires.send(box,{...m,k:id},door);      // box = where they get their letters, k = which of their calls this is, door = the code they came with
  if(l.t==='ice'){g?.link.ice(l.c);return}if(l.t!=='offer'||typeof l.sdp!=='string')return;
  if(g){back(g.answer?{t:'answer',sdp:g.answer}:{t:'here'});return}
  const no=l.v!==build?'version':this.seatsTaken+Math.max(1,Math.min(6,l.n|0))>MOST||this.guests.size>20?'full':'';if(no)return void back({t:'no',why:no,v:build});
  back({t:'here'});g={id,p:-1,link:new Link(back)};this.guests.set(id,g);const k=g.link;
  k.onword=m=>this.word(m,g);k.onsnap=b=>{if(g.p>0)G.net?.snap(b,g.p)};k.onend=()=>this.lost(g);setTimeout(()=>{if(g.p<0)k.end('slow')},30000);
  k.pickUp(l.sdp).then(sdp=>{g.answer=sdp;back({t:'answer',sdp})}).catch(e=>{console.warn('pick up',e.message);k.end('failed')})}
 lost(g){if(!this.guests.delete(g.id)||g.p<0||this.gone)return;const p=this.people.find(p=>p.p===g.p);this.people=this.people.filter(q=>q!==p);G.net?.left(g.p,p);this.who();this.tell('people',{left:p})}
 /** The host tells everybody who is here. Two of one colour: whoever came later gets the next free one. */
 who(){const used=[];for(const p of this.people)for(const s of p.seats){const free=TEAMS.filter(t=>!used.includes(t.c)),best=free.reduce((a,b)=>dist(b.c,s.like)<dist(a.c,s.like)?b:a,free[0]);s.team=(best||TEAMS[0]).c;used.push(s.team)}
  this.all(['who',this.people.map(p=>({p:p.p,seats:p.seats,ping:p.ping|0,state:p.state})),this.running?1:0]);this.tell('people')}
 all(m,but){for(const g of this.guests.values())if(g.p>0&&g.p!==but)g.link.word(m)}
 to(p,m){for(const g of this.guests.values())if(g.p===p)g.link.word(m)}
 snapAll(make){for(const g of this.guests.values())if(g.p>0){const b=make(g.p);if(b)g.link.snap(b)}}
 choose(o){this.opts={...this.opts,...o};this.all(['opts',this.opts]);this.tell('opts')}
 /** Everybody who is here now plays; bots take the free places. */
 start(){if(!this.host||this.gone)return;const n=Math.max(0,Math.min(MOST-this.seatsTaken,Math.round(this.opts.bots??0))),roster=castOnline(this.toys,this.seatsTaken<2?Math.max(1,n):n),o={mode:netMode(this.opts.mode),seed:Math.random()*2**31|0,map:this.opts.map,target:this.opts.target,difficulty:this.opts.difficulty,bots:n};
  this.running=true;for(const p of this.people)p.state='loading';this.all(['start',o,roster]);this.who();this.begin(o,roster)}
 begin(o,roster,late){G.net?.close();new Net(this,late);this.go('match');bus.emit('play',{...o,roster,late:!!late})}
 /** The match is over or everybody left it: the door to the next one is open. */
 ended(){if(this.gone)return;if(this.state==='match')this.go('lobby');if(this.host&&this.running){this.running=false;for(const p of this.people)p.state='lobby';this.who()}}
 // ------------------------------------------------------------ a guest
 async callIn(){const id='g'+Array.from(crypto.getRandomValues(new Uint8Array(9)),x=>x.toString(36)).join(''),T=()=>performance.now();let here=0,tries=0,sdp='';const post=m=>this.wires.send('host',{...m,id,k:id+tries});
  const dial=async()=>{tries++;const k=this.link=new Link(post);k.onopen=()=>{clearInterval(this.redial);k.word(['hi',{v:build,seats:mySeats()}])};k.onword=m=>this.word(m,null);k.onsnap=b=>G.net?.snap(b,0);
   k.onend=(why,was)=>{if(this.gone||k!==this.link)return;if(this.me>=0||was)return this.end('lost');if(tries<2){here=0;dial()}else this.end('blocked')};
   sdp='';sdp=await k.call();if(k===this.link&&!k.dead)post({t:'offer',sdp,v:build,n:seats.length})};
  this.wires=new Wires([this.full],id,l=>{const k=this.link;if(l.k!==id+tries)return;if(l.t==='no')return this.end(words[l.why]?l.why:'full');if(!here){here=T();this.tell('state',{found:true})}if(l.t==='answer'&&typeof l.sdp==='string')k.answered(l.sdp).catch(e=>console.warn('answer',e.message));else if(l.t==='ice')k.ice(l.c)});
  try{await dial()}catch(e){console.warn('call',e.message);return this.end('old')}
  let last=T();this.redial=setInterval(()=>{if(this.gone||this.link.open)return clearInterval(this.redial);const t=T();
   if(!here&&t-this.born>20000)return this.end(this.wires.broken?'old':this.wires.up?'nobody':'offline');if(here&&t-here>16000){here=T();this.link.end('slow');return}
   if(sdp&&t-last>(here?5000:2500)){last=t;post({t:'offer',sdp,v:build,n:seats.length})}},250)}
 // ------------------------------------------------------------ words
 word(m,g){if(!Array.isArray(m)||this.gone)return;const[k,x,y]=m,from=g?g.p:0;try{switch(k){
  case'p':(g?g.link:this.link).word(['q',x]);return;
  case'q':{const p=g?this.people.find(q=>q.p===g.p):null,ms=performance.now()-num(x);if(p)p.ping=p.ping?p.ping*.7+ms*.3:ms;else if(!g)this.ping=this.ping?this.ping*.7+ms*.3:ms;return}}
  if(this.host){if(g.p<0){if(k!=='hi')return;const L=(Array.isArray(x?.seats)?x.seats:[]).slice(0,6).map(cleanSeat);if(x.v!==build||!L.length||this.seatsTaken+L.length>MOST){g.link.word(['no',x.v!==build?'version':'full']);setTimeout(()=>g.link.end('no'),400);return}
    let p=1;while(this.people.some(q=>q.p===p))p++;g.p=p;this.people.push({p,seats:L,ping:0,state:'lobby'});g.link.word(['welcome',p,this.opts,this.running?1:0,this.full]);this.who();this.tell('people',{came:this.people.at(-1)});return}
   const p=this.people.find(q=>q.p===g.p);if(k==='me'){const L=(Array.isArray(x)?x:[]).slice(0,6).map(cleanSeat);if(p&&L.length&&this.seatsTaken-p.seats.length+L.length<=MOST&&(p.state==='lobby'||L.length===p.seats.length)){p.seats=L;this.who()}return}
   if(k==='t'){const t=performance.now();if(p&&shows(x,y)&&p.seats[x]&&!(t-(g.showT||-1e9)<250)){g.showT=t;this.all(['t',p.p,x,y],p.p);this.tell('toy',{p:p.p,s:x,n:y})}return}
   if(k==='bye')return g.link.end('bye');if(k==='in'){if(this.running)G.net?.letIn(g.p,p);return}if(k==='out'){if(p)p.state='lobby';G.net?.left(g.p,p,true);this.who();return}}
  else switch(k){case'welcome':this.me=x|0;this.opts=y||{};this.running=!!m[3];{const c=readCode(m[4]);if(spoken(c)===this.code)this.full=c}save('lastroom',{code:this.full,at:Date.now()});setTimeout(()=>this.wires.close(),3000);this.go('lobby');return;case'no':this.end(words[x]?x:'full');return;case'bye':this.end('closed');return;
   case'who':this.people=(Array.isArray(x)?x:[]).slice(0,8).map(p=>({p:p.p|0,ping:num(p.ping),state:line(p.state,8),seats:(Array.isArray(p.seats)?p.seats:[]).slice(0,6).map(s=>({...cleanSeat(s),team:num(s.team)|0}))}));this.running=!!y;this.tell('people');return;
   case't':if(shows(y,m[3])&&x!==this.me&&this.people.some(p=>p.p===x&&p.seats[y]))this.tell('toy',{p:x,s:y,n:m[3]});return;
   case'opts':if(x&&typeof x==='object'){this.opts=x;this.tell('opts')}return;case'start':this.running=true;this.begin(...cleanStart(x,y),m[3]);return}
  G.net?.word(m,from)}catch(e){console.error('room '+k,e.stack||e)}}
 /** The people at this screen changed clothes, names or number. */
 setMine(){const L=mySeats();if(this.host){this.people[0].seats=L.map(cleanSeat);this.who()}else if(this.me>=0)this.link.word(['me',L])}
 send(m){if(this.host)this.all(m);else this.link?.word(m)}
 /** One of my toys shows off (menu, results): s = which of my people, n = which move, 0 to 3. Three a second at most; the ones in between only I see. */
 show(s,n){const t=performance.now();if(this.gone||this.me<0||!shows(s,n)||t-(this.shown||-1e9)<340)return;this.shown=t;this.send(this.host?['t',0,s,n]:['t',s,n])}
 pulse(){if(this.gone)return;const t=performance.now(),nap=t-(this.woke??t),links=[this.link,...[...this.guests.values()].map(g=>g.link)].filter(Boolean),dead=k=>k.open&&t-k.heard>(document.hidden?60000:20000);this.woke=t;this.n=(this.n||0)+1;
  if(nap>4000)for(const k of links)k.heard=Math.min(t,k.heard+nap);   // our own page stood still (a map being built): the letters of that time are still in the box, nobody else is silent
  if(this.host){for(const g of[...this.guests.values()]){g.link.word(['p',t]);if(dead(g.link))g.link.end('silent')}if(this.n%3===0&&this.people.length>1)this.who()}
  else if(this.link?.open){this.link.word(['p',t]);if(dead(this.link))this.link.end('silent')}}
 /** why = a word of the list above, or nothing when you left by yourself. */
 end(why){if(this.gone)return;this.send(['bye']);this.gone=true;clearInterval(this.beat);clearInterval(this.redial);this.wires?.close();const L=[this.link,...[...this.guests.values()].map(g=>g.link)];setTimeout(()=>{for(const k of L)if(k){k.onend=null;k.end('left')}},250);
  if(room===this)G.room=room=null;G.net?.alone();this.state='gone';this.tell('gone',{why,text:why?words[why]||words.lost:''})}}
/** Open a room of your own. o = the first choice {map,target,bots,difficulty}. */
export function host(o){if(!canLink())return null;room?.end();room=G.room=new Room(true,newCode());room.opts={...o};room.openUp();return room}
export function enter(code){code=readCode(code);if(!code||!canLink())return null;room?.end();room=G.room=new Room(false,code);room.callIn();room.tell('state');return room}
export const possible=canLink;
addEventListener('pagehide',()=>room?.end());
bus.on('dressed',()=>room?.setMine());bus.on('seats',()=>{if(room&&G.phase==='menu')room.setMine()});
