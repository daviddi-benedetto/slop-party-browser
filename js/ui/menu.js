// Main menu: one narrow quiet column (logo, Play, Customize, the match, Settings), everything else is sky and characters (stage.js).
// While the Mode row is selected, one line about it lies over the map picture. A small P1..P6 tag hangs at each person (back row: over the head): A on your own tag opens the wardrobe (customize.js) for you alone, X deals a random look.
// The map is picked on its own picture. Text sizes are the --t of style.css; a window that is low for its letters gets the class `low` (two columns).
// In an online room (net/room.js) this same menu is the lobby: the code stands where the logo was, everybody's toys stand on the island, the rows are the host's choice and Play starts for all.
// The match rows and Play listen to player 1 only. Emits `play` {mode,map,bots,difficulty,target,char,team,look}. Built once, nothing is measured per frame.
import {fullButton,playFull} from './full.js';import {h,button,stepper,focusable,panel,icon,focusScope,onTop,setDevice,device,hex,replay,toast,TOUCH} from './kit.js';
import {bus,save,load} from '../util.js';import {G} from '../game/state.js';import {seats,COLORS,MAX} from '../game/seats.js';import {MODES,modeOf,targetWord,targetFor} from '../game/modes.js';
import * as stage from './stage.js';import * as wardrobe from './customize.js';import * as net from '../net/room.js';import * as online from './online.js';import {toyButton,oneMore,pressSet} from './press.js';
// [id, name, rivals that fill it in Rounds until you pick a number yourself]
const MAPS=[['Castle','Castle'],['NeonYard','Neon Yard'],['FrostLine','Winter Wonderland'],['Suburb','Suburb',7],['Stadium','Toybox Stadium'],['SlopPalace','Slop Palace']],own=new Set(MODES.flatMap(m=>m.maps||[])),mapList=m=>[...(m.maps||[]),...MAPS.map(x=>x[0]).filter(id=>!own.has(id))].map(id=>({value:id,label:MAPS.find(x=>x[0]===id)[1]})),LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard'],['brutal','Brutal']],CHARS=wardrobe.WHO,
 ROOMS=MODES.filter(m=>m.net).map(m=>({...m,id:m.id==='rounds'?'online':'online '+m.id,of:m.id,bots:[0,7],room:true})),ONLINE=ROOMS[0];                  // what a room can play; its numbers are remembered on their own
/** The room we are in, once it stands. */
const R=()=>{const r=net.room;return r&&(r.state==='lobby'||r.state==='match')?r:null},guest=()=>{const r=R();return!!r&&!r.host},mode=()=>{const r=R(),id=r&&(r.host?o.net:r.opts?.mode);return r?ROOMS.find(m=>m.of===id)||ONLINE:modeOf(o.mode)},crowd=()=>R()?.seatsTaken||seats.length;

// ---- what was chosen last time. Bots and kills to win are remembered per mode: ten kills in Rounds must not follow you into the Playground.
// In Rounds both follow by themselves (rivals the size of the map, kills the number of rivals) until you pick a number: `my` says which ones you picked. What version 1.4 saved without being asked (5 rivals, 10 kills) does not count as picked
const old=load('menu',{})||{},o={mode:'rounds',net:'rounds',map:'Castle',difficulty:'normal',per:{}},among=(l,v,d)=>l.includes(v)?v:d;
o.mode=among(MODES.map(m=>m.id),old.mode,o.mode);o.net=among(ROOMS.map(m=>m.of),old.net,o.net);o.map=among(MAPS.map(m=>m[0]),old.map,o.map);o.difficulty=among(LEVELS.map(l=>l[0]),old.difficulty,o.difficulty);
for(const m of[...MODES,...ROOMS]){const p=old.per?.[m.id]||(old.per?{}:m.id==='rounds'?old:{});o.per[m.id]={bots:p.bots>=m.bots[0]&&p.bots<=m.bots[1]?p.bots|0:m.botsDefault,target:m.target?among(m.target,p.target,m.targetDefault):0,map:p.map||m.mapDefault||'',my:p.my||{bots:p.bots!=null&&p.bots!==m.botsDefault,target:p.target!=null&&p.target!==10}}}
const keep=()=>save('menu',o);
let el,cz=null,scope=null,busy=false,ui={},tags=[],calm=new Map(),back=null,sheet=null,W=1280,H=720,rem=12;                     // calm: seconds a person's buttons rest after joining or closing a panel, so one press never does two things

// ---- people ----------------------------------------------------------------------------------------------------------------
const nameOf=s=>s.name||s.look?.name||G.chars?.[s.char]?.name||s.char||'';
/** Everybody gets a character and a colour of their own; the wardrobe remembers them per place on the sofa. The choice made in version 1.2 moves over once. */
function seatUp(s){if(s===seats[0]&&!s.char&&old.char&&!load('who',null)){s.char=old.char;if(old.team)s.team=old.team}wardrobe.recall(s);
 if(seats.some(t=>t!==s&&t.team===s.team))s.team=COLORS.find(c=>!seats.some(t=>t!==s&&t.team===c))??s.team}
/** Tell the island who stands there; it rebuilds only what changed. */
function people(how='',whom=null){if(!el)return;stage.setPeople(folks(),how,whom);label();if(how&&R()){clearTimeout(told);told=setTimeout(()=>bus.emit('dressed'),250)}}
let told=0;
/** Who stands on the island: the people at this screen, and in a room everybody else (they carry `far`). The host deals the colours there. */
const folks=()=>{const r=R();if(!r)return seats;const L=[],mine=new Map;for(const t of r.toys)if(t.mine)mine.set(t.s,t.team);else L.push({i:10+t.p*8+t.s,char:t.char||'Person',look:t.look,team:t.team,name:t.name,far:t});
 return[...seats.map((s,k)=>({i:s.i,char:s.char,look:s.look,team:mine.get(k)??s.team,name:s.name,seat:s})),...L].slice(0,8)};
/** Somebody presses X: a new face, their colour stays. */
function surprise(s){if(s.busy||cz.isOpen(s))return;wardrobe.shuffle(s);people('random',s);stage.react('random',s);const t=tags[s.i];if(t)replay(t,'pop')}
/** Open the wardrobe for one person. */
function customize(s=seats[0],from=ui.cz){if(busy)return;if(s===seats[0])back=from;cz.open(s);sync()}
const dressing=()=>seats.length===1&&!!cz?.isOpen(seats[0]);

// ---- the tags below the characters -------------------------------------------------------------------------------------------
const light=c=>(c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11>165;
function tagFor(f){return tags[f.i]||=(()=>{const n=h('b'),s=f.seat||f,t=f.far?h('div.mn-tag.far',h('i'),n,h('small')):focusable(h('button.mn-tag',{type:'button'},h('i','P'+(s.i+1)),n),{click:e=>customize(s,t)});t._seat=s;t.n=n;t.x=t.y=-1;ui.tags.append(t);return t})()}
function label(){const F=folks();ui.tags.classList.toggle('many',F.length>3);ui.tags.classList.toggle('crowd',F.length>5);for(const i in tags)tags[i].hidden=!F.some(f=>f.i===+i)||!!cz?.isOpen(tags[i]._seat);for(const s of F){const t=tagFor(s),n=nameOf(s);if(t.n.textContent!==n)t.n.textContent=n;
 if(s.far){const q=s.far;if(t.hostly!==q.host){t.hostly=q.host;t.firstChild.replaceChildren(...q.host?[icon('crown')]:[])}t.classList.toggle('plain',!q.host);t.lastChild.textContent=q.state!=='lobby'&&!R()?.host?'playing':q.ping>1?Math.round(q.ping)+' ms':'';t.style.setProperty('--c',hex(s.team));t.style.setProperty('--t',light(s.team)?'#2e333d':'#fff');continue}
 t.firstChild.textContent=R()&&seats.length<2?'You':'P'+(s.i+1);t.style.setProperty('--c',hex(s.team));t.style.setProperty('--t',light(s.team)?'#2e333d':'#fff');t.setAttribute('aria-label',`Player ${s.i+1}, ${n}: customize`)}}
/** Follow the camera: the island says where each pedestal is on the screen; only a tag that moved is touched. */
function hang(){const F=R()?folksNow():seats,n=F.length;for(let k=0;k<n;k++){const s=F[k],t=tags[s.i];if(!t)continue;const up=n>5&&k>3,p=stage.spot(s,up?'head':''),x=p.on?Math.round(p.x*W):-999,y=Math.round(up?Math.max(p.y*H-rem*1.5,rem*1.8):Math.min(p.y*H+rem*.3,H*.95));if(up!==t.up){t.up=up;t.classList.toggle('up',up)}if(x!==t.x||y!==t.y){t.x=x;t.y=y;t.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`}}}

let nowF=null,nowAt=0;const folksNow=()=>{if(!nowF||T0()-nowAt>300){nowF=folks();nowAt=T0()}return nowF},T0=()=>performance.now();                                    // the list only changes with a letter from the host

// ---- a toy button that presses itself: 'pick up a gamepad', and with a toy beside it 'one more can join' (press.js) ------------------
/** The pad that would join, else the one used last, also last time: its own symbol is on the button. */
const padKind=taken=>{const I=G.input,on=(I?.pads||[]).filter(p=>p.on),free=on.find(p=>!taken.includes(p.i)&&p.i!==I.padI);return(free||on[0])?.kind||load('padKind','xbox')};
/** Shows exactly what works: a pad in use starts the match with A, so only another one can join with it; next to a keyboard a single pad joins with Menu. No pad yet: the button alone, because browsers only show us a pad once it is pressed. */
function joinHint(){if(R()&&(TOUCH||innerWidth<innerHeight||crowd()>=net.MOST)){ui.join.hidden=true;return}const n=seats.length,pads=[...navigator.getGamepads?.()||[]].filter(p=>p?.connected&&p.buttons.length>9).length,own=seats.filter(s=>s.device.kind==='pad').map(s=>s.device.pad);
 if(ui.join.hidden=n>=MAX||dressing()||G.input?.device==='touch')return;
 const more=n>1||pads>0,face=n<2&&pads===1&&device()==='kb'?'menu':padKind(own),c=more?hex(COLORS.find(c=>!folks().some(t=>t.team===c))??COLORS[0]):'',k=face+c;if(ui.join._k===k)return;ui.join._k=k;   // the same picture as before keeps its beat
 ui.join.setAttribute('aria-label',more?'Another gamepad: press the button to join':'Gamepad: press the button');ui.join.replaceChildren(pressSet(toyButton(face),more&&oneMore(c)))}

// ---- the match rows ------------------------------------------------------------------------------------------------------------
const botList=m=>{const n=crowd(),lo=n>1?0:m.bots[0],hi=Math.min(m.bots[1],8-n);return Array.from({length:Math.max(1,hi-lo+1)},(_,i)=>i+lo)};
const killList=m=>(m.target||[]).map(v=>v?{value:v,label:targetWord(v,m)}:{value:0,label:'',icon:'infinity'});
/** Numbers and limits that follow from the mode and from how many people are here. */
const auto=()=>targetFor(ui.bots.value+crowd()-1);
function rows(tell){if(guest())return theirs();ui.set.inert=false;const m=mode(),p=o.per[m.id],maps=mapList(m),was=o.map;o.map=[p.map,o.map,maps[0].value].find(id=>maps.some(x=>x.value===id));ui.map.setOptions(maps,o.map);if(was!==o.map)picture();const b=botList(m),want=m.follow&&!p.my.bots?(MAPS.find(x=>x[0]===o.map)[2]||m.botsDefault)+(m.room?1-crowd():0):p.bots,k=ui.kills.value;ui.bots.setOptions(b,Math.max(b[0],Math.min(b[b.length-1],want)));ui.kills.hidden=!m.target;if(m.target){ui.kills.setOptions(killList(m),m.follow&&!p.my.target?auto():p.target);if(tell&&k!==ui.kills.value)replay(ui.kills.querySelector('.sp-step-val'),'sp-nudge-r')}const none=!ui.bots.value&&m.id!=='zombies';ui.diff.setAttribute('aria-disabled',none);ui.line.textContent=m.line;modes(m);{const t=ui.kills.querySelector('.sp-row-label>span');if(t)t.textContent=m.goal||'First to'}if(!m.room)ui.diff.set(o.difficulty);choose()}
/** The Mode row: everything, or in a room what can be played online. */
const modes=m=>ui.mode.setOptions((m.room?ROOMS:MODES).map(x=>({value:x.of||x.id,label:x.name})),m.of||m.id);
/** The host's rows go to everybody. */
function choose(){const r=R();if(!r?.host)return;const q={mode:mode().of,map:o.map,target:ui.kills.value,bots:ui.bots.value,difficulty:o.difficulty},k=JSON.stringify(q);if(k!==r.said){r.said=k;r.choose(q)}}
/** A guest sees what the host has chosen. */
function theirs(){const q=R().opts||{},m=mode();ui.set.inert=true;modes(m);{const t=ui.kills.querySelector('.sp-row-label>span');if(t)t.textContent=m.goal||'First to'}ui.line.textContent=m.line;ui.map.setOptions(mapList(ONLINE),q.map);ui.bots.setOptions(Array.from({length:8},(_,i)=>i),q.bots);ui.kills.hidden=false;ui.kills.setOptions(killList(m),q.target);ui.diff.set(q.difficulty);ui.diff.setAttribute('aria-disabled',!q.bots);picture(q.map)}
function picture(on=o.map){for(const id in ui.pics)ui.pics[id].classList.toggle('on',id===on)}
/** Everything that depends on who is here and which screen is open. */
function sync(){if(!el)return;const d=dressing();el.classList.toggle('dress',d);el.classList.toggle('new',!R()&&!Object.keys(load('ztips',{})?.n||{}).length);rows();plate();label();joinHint();layout()}
/** The buttons and the plate with the code: alone, as host, as guest. */
function plate(){const r=R(),g=guest();el.classList.toggle('room',!!r);el.classList.toggle('guest',g);nowF=null;ui.leave.hidden=!r;if(ui.quit)ui.quit.hidden=!!r;const put=(b,x)=>{const k=JSON.stringify(x);if(b._k!==k){b._k=k;b.set(x)}};
 if(!r){put(ui.play,{label:'PLAY',icon:'play',disabled:false});put(ui.net,{label:'Play online',icon:null});return}
 const host=r.people.find(p=>p.p===0)?.seats[0]?.name||'the host',n=crowd(),free=net.MOST-n;
 put(ui.play,r.host?{label:'START',icon:'play',disabled:false}:r.running?{label:asking?'Going in':'JOIN IN',icon:asking?null:'play',disabled:!!asking}:{label:'Waiting for '+host,icon:null,disabled:true});ui.play.classList.toggle('calm',g&&!r.running);
 put(ui.net,{label:copied?'Link copied':TOUCH&&navigator.share?'Invite friends':'Copy link',icon:copied?'check':null});
 if(ui.code.textContent!==r.code)ui.code.replaceChildren(...[...r.code].map(c=>h('span',c)));
 ui.how.textContent=g&&r.running?'They are playing. You can jump in.':n<2?'Send the link to your friends, or tell them the code.':free?`${n} here, room for ${free} more`:`${n} here, the room is full`}
let copied=0,asking=0;
async function invite(){const r=R();if(!r)return online.openOnline({first});if(await online.share(r.code)){clearTimeout(copied);copied=setTimeout(()=>{copied=0;plate()},2200);if(R())plate()}}
/** What a new room starts with: the numbers of the last one. */
const first=()=>{const m=ROOMS.find(m=>m.of===o.net)||ONLINE,p=o.per[m.id];return{mode:m.of,map:p.map||o.map,target:p.target,bots:p.bots,difficulty:o.difficulty}};
/** Somebody came, left, changed; the host chose; the room closed. */
bus.on('room',e=>{if(!el)return;if(e.what==='toy'){if(!el.hidden)stage.showOff(10+e.p*8+e.s,e.n);return}if(e.what==='gone'){online.note('');if(e.text&&!online.isOpen()&&(!el.hidden||G.phase==='over'))toast({text:e.text,icon:'home',time:7})}else if(e.what==='people'&&!el.hidden){const x=e.came||e.left;if(x&&R()?.host&&x.seats[0])bus.emit('ui',{name:e.came?'confirm':'back'})}
 if(el.hidden)return;const was=el.classList.contains('room');sync();stage.setPeople(folks());label();if(was!==!!R()){cz.close(seats[0]);replay(el,'come');if(onTop(scope))(guest()?ui.cz:ui.play).focus({preventScroll:true})}});
/** The column takes the left quarter; the characters stand in the middle of what is left. */
function layout(){W=innerWidth;H=innerHeight;rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||12;const on=dressing(),low=W>=H&&H/rem<51,full=R()&&folks().length>5;el.classList.toggle('low',low);el.classList.toggle('tall',W<H);
 if(W/H<1){if(on)stage.frameStage(.5,.2,5.2);else{const b=ui.play?.offsetTop?ui.col.offsetTop+ui.play.offsetTop:H*.42,q=R(),t=(parseFloat(getComputedStyle(ui.col).top)||0)+(q?ui.room.offsetHeight:0),room=Math.max(120,b-t);stage.frameStage(q?.5:.66,(t+room*(full?.6:.46))/H,1.95*H/(room*(full?.62:.7)))}}   // upright: the logo has the left, the toy the right of what is free above Play
 else if(low){const r=ui.col?.offsetWidth?ui.col.offsetLeft+ui.col.offsetWidth:41*rem;stage.frameStage(on?.775:Math.min(.85,(r/W+1)/2-(TOUCH?.012:0)),on?.45:full?.5:.42,on?3:full?4.1:3.75)}else{const c=ui.col?.offsetWidth?(ui.col.offsetLeft+ui.col.offsetWidth)/W:0;stage.frameStage(on?.635:Math.min(.75,Math.max(.645,(c+1)/2)),.43,on?3:3.5)}
 if(sheet&&!on&&W>=H){const r=(sheet.offsetLeft+sheet.offsetWidth)/W;if(r<.76)stage.frameStage((r+1)/2+.005,.43,3.6)}}   // 4:3: nobody stands behind the column

const CSS=`.mn{position:absolute;inset:0;pointer-events:none;overflow:hidden}.mn>*{pointer-events:auto}
.mn-stage{position:absolute;inset:0;cursor:grab;touch-action:none}.mn-stage.hot{cursor:pointer}.mn-stage:active{cursor:grabbing}
.mn-col{position:absolute;left:var(--mx);top:var(--my);bottom:var(--my);width:calc(22rem + 6rem*var(--text));display:flex;flex-direction:column;justify-content:center;gap:.62rem;pointer-events:none!important}.mn-col>*{pointer-events:auto;flex:none}
.mn-col>.mn-logo{flex:0 1 13rem;min-height:5rem;aspect-ratio:1.53;align-self:flex-start;margin:0 0 .5rem -.3rem;display:flex;align-items:center}.mn-logo>*{display:block;max-width:100%}
.mn-plain{margin:0;font:400 var(--t6)/.86 var(--num);color:var(--cream);text-shadow:var(--edge)}.mn-plain b{display:block;font-weight:400;color:#ff7468;margin-left:.35em}
.mn .mn-play{--d:.42rem}.mn-play .sp-cap{font-size:var(--t5)!important;min-height:4.7rem!important;padding-block:.2rem!important;letter-spacing:.05em!important;gap:.4em!important;color:#3a2405}.mn-play .sp-cap>.sp-ico{font-size:.84em!important}.mn-play .sp-btn-text{margin-right:-.05em}
.mn .mn-soft{--d:.28rem;border-radius:.9rem}.mn-soft .sp-cap{min-height:3.25rem;font-size:var(--t3)!important;padding:.2rem .9rem}
.mn .mn-set{padding:.6rem .6rem .9rem;border-radius:1.1rem;background:var(--cream);box-shadow:inset 0 .1rem 0 #fff,0 .28rem 0 var(--cream-side),0 .36rem 0 rgba(22,40,66,.22),0 .9rem 1.6rem rgba(22,48,84,.24)}.mn-set::before{display:none}.mn-set .sp-panel-body{gap:.34rem;height:23.4rem}
.mn-set .sp-row{min-height:max(3.35rem,calc(1.28*var(--t3) + 1.1rem));padding:0 .1rem 0 .9rem;gap:.4rem;border-radius:.75rem;background:#fbe9c6;box-shadow:inset 0 0 0 .06rem rgba(170,120,40,.16);transition:background .1s,opacity .15s}.mn-set .sp-row:hover{background:#ffefcf}
.mn-set .sp-row-label{font-size:var(--t3);font-weight:600;color:#4d4536}.mn-set .sp-stepper .sp-row-ctl{width:calc(12.6rem + 2.8rem*var(--text));flex:none;gap:0}.mn-set .sp-step-val{font-size:var(--t3);line-height:1.05;min-height:1.05em}.mn-set .sp-step-mid{position:relative;align-self:stretch;justify-content:center;gap:.24rem;overflow:visible}.mn-set .sp-step-mid::before{display:none}
.mn-set .sp-stepper .sp-row-ctl{align-self:stretch;align-items:center}.mn-set .sp-step-btn{width:2.6rem;height:100%;margin:0;border-radius:.6rem;font-size:1.02rem;color:#8a6a34;background:none;box-shadow:none}.mn-set .sp-step-btn:hover{color:var(--ink);background:none}.mn-set .sp-step-btn:active,.mn-set .sp-step-btn.is-press{transform:scale(1.35);background:none;box-shadow:none;color:var(--ink)}
.mn-set .sp-pips{position:absolute;bottom:.4rem;height:.24rem;gap:.22rem}.mn-set .sp-pips i{width:.42rem;height:.24rem}.mn-set .sp-pips i.on{width:1rem;background:var(--amber-side)}
.mn-set .sp-row[aria-disabled=true]{opacity:.5}.mn-set .sp-row[aria-disabled=true] .sp-step-btn,.mn-set .sp-row[aria-disabled=true] .sp-pips{visibility:hidden}
.mn-set .sp-row.mn-map{flex:1 1 0;min-height:0;padding:0;background:#9cc9ec!important;box-shadow:0 0 0 .1rem #fffaf0}.mn-map>.sp-row-label{position:absolute;opacity:0;pointer-events:none}
.mn-strip{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none}.mn-strip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;opacity:0;transform:scale(1.1);transition:opacity .18s,transform .9s var(--out)}.mn-strip img.on{opacity:1;transform:none}
.mn-strip::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,34,60,.42),transparent 17% 83%,rgba(18,34,60,.42)),linear-gradient(transparent 48%,rgba(18,34,60,.62))}
.mn .mn-line{position:absolute;z-index:1;inset:0 0 auto;margin:0;padding:.5rem .8rem 1.3rem;font-size:var(--t1);line-height:1.15;font-weight:600;text-align:center;text-wrap:balance;color:var(--cream-hi);background:linear-gradient(rgba(18,34,60,.82) 45%,transparent);opacity:0;transform:translateY(-.5rem);transition:opacity .16s,transform .2s var(--out)}:is(.mn.new,.mn-set:has(.mn-mode:is(:hover,:focus))) .mn-line{opacity:1;transform:none}
.mn-set .mn-map.sp-stepper .sp-row-ctl{position:absolute;inset:0;width:auto;align-items:stretch}.mn-set .mn-map .sp-step-btn{width:3.6rem;height:auto;font-size:1.35rem}.mn-set .mn-map .sp-step-btn,.mn-set .mn-map .sp-step-btn:hover{color:#fffaf0}.mn-map .sp-step-btn .sp-ico{filter:drop-shadow(0 .1rem .1rem rgba(16,28,50,.75));transition:transform .14s var(--pop)}.mn-map .sp-step-btn:hover .sp-ico{transform:scale(1.2)}
.mn-set .mn-map .sp-step-mid{justify-content:flex-end;padding-bottom:1.05rem}.mn-set .mn-map .sp-pips{bottom:.55rem}.mn-set .mn-map .sp-step-val{font-size:var(--t4);color:var(--cream-hi);text-shadow:var(--edge)}.mn-map .sp-pips i{background:rgba(255,250,240,.72)}.mn-set .mn-map .sp-pips i.on{background:var(--amber)}[data-nav=keys] .mn-set .mn-map:focus .sp-step-btn{color:var(--amber)}
.mn-two{display:flex;gap:.6rem}.mn-two>*{flex:1}
[data-nav=keys] .mn .sp-row:focus::after{inset:-.22rem;border-radius:.98rem}[data-nav=keys] .mn .mn-play:focus::after{border-radius:1.75rem;inset:-.34rem}[data-nav=keys] .mn .mn-soft:focus::after{border-radius:1.2rem;inset:-.32rem}[data-nav=keys] .mn .mn-tag:focus::after{border-radius:1.05rem;inset:-.34rem}
[data-nav=keys] .mn-set .sp-row:focus{background:var(--amber)}[data-nav=keys] .mn-set .sp-row:focus .sp-row-label,[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-step-btn{color:#3a2405}[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-pips i{background:rgba(90,50,0,.3)}[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-pips i.on{background:#5a3200}
.mn-tags{position:absolute;inset:0;pointer-events:none!important;transition:opacity .15s}
.mn .mn-tag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:.55rem;min-height:2.5rem;padding:0 .85rem 0 .28rem!important;border-radius:.75rem;background:var(--cream)!important;box-shadow:inset 0 .08rem 0 #fff,0 .22rem 0 var(--cream-side),0 .5rem .8rem rgba(22,48,84,.25);font:600 var(--t2)/1.2 var(--font)!important;white-space:nowrap;pointer-events:auto;will-change:transform}
.mn-tag i{display:grid;place-items:center;height:1.45em;min-width:2.6rem;padding:0 .45rem;border-radius:.52rem;background:var(--c);color:var(--t);font:400 var(--t2)/1 var(--num)}.mn-tag b{font-weight:600;max-width:11rem;overflow:hidden;text-overflow:ellipsis}.mn-tags.many b{max-width:8rem}.mn-tags.many .up b{max-width:11rem}.mn-tag:hover{filter:brightness(1.05)}.mn-tag.pop i{animation:mn-pop .3s var(--pop)}@keyframes mn-pop{35%{scale:1.3}}
.mn-join{position:absolute;right:calc(var(--mx) + .6rem);bottom:calc(var(--my) + .6rem);font-size:2.3rem;pointer-events:none!important}.mn.low .mn-join{font-size:1.8rem}
.mn-col{transition:opacity .16s}.mn.aside .mn-col{opacity:0}
.mn.dress .mn-col,.mn.dress .mn-tags,.mn.dress .mn-join{display:none!important}
/* the room */
.mn-room{display:none;flex:0 1 auto;flex-direction:column;align-items:center;gap:.1rem;padding:.7rem 1rem .9rem;margin:0 0 .3rem;border-radius:1.2rem;background:var(--cream);box-shadow:inset 0 .1rem 0 #fff,0 .28rem 0 var(--cream-side),0 .9rem 1.6rem rgba(22,48,84,.24);text-align:center}.mn-room small{font-size:var(--t2);font-weight:600;line-height:1.2;color:#6a5636;text-wrap:balance}
.mn-code{display:flex;gap:.12em;font:400 calc(var(--t6)*.98)/1.02 var(--num);color:var(--ink);user-select:text;-webkit-user-select:text}.mn.room .mn-room{display:flex}.mn.room .mn-logo{display:none!important}
.mn.guest .mn-set .sp-step-btn,.mn.guest .mn-set .sp-pips{visibility:hidden}.mn-play.calm .sp-cap{font-size:var(--t3)!important;letter-spacing:0!important}.mn .mn-play.calm[aria-disabled=true]{--c:var(--cream);--hi:var(--cream-hi);--side:var(--cream-side);--d:.16rem;opacity:1;filter:none}.mn .mn-play.calm[aria-disabled=true] .sp-cap{transform:none;filter:none;color:#5a4a30}
.mn-play.calm .sp-btn-label{flex-direction:row;align-items:center;gap:.4em}.mn-play.calm .sp-btn-text{margin:0;overflow:hidden;text-overflow:ellipsis}.mn-play.calm .sp-btn-label{min-width:0}.mn-play.calm .sp-btn-label::after{content:"";flex:none;width:1.3em;height:.62em;margin-top:.1em;--o:radial-gradient(circle,var(--amber-side) 62%,transparent 70%);background:var(--o) 0 100%/.3em .3em no-repeat,var(--o) 50% 100%/.3em .3em no-repeat,var(--o) 100% 100%/.3em .3em no-repeat;animation:mn-wait 1.1s ease-in-out infinite}@keyframes mn-wait{0%,60%,to{background-position:0 100%,50% 100%,100% 100%}15%{background-position:0 0,50% 100%,100% 100%}30%{background-position:0 100%,50% 0,100% 100%}45%{background-position:0 100%,50% 100%,100% 0}}
.mn-mid{display:flex;gap:.6rem}.mn-mid>*{flex:1}.mn-away{margin:0;display:grid;place-content:center;padding:.1rem .7rem;border-radius:.9rem;background:rgba(255,250,240,.5);font-size:var(--t1);font-weight:600;line-height:1.12;text-align:center;text-wrap:balance;color:#24405c}   /* the Windows app never goes online */.mn .mn-tag.far{padding-right:.8rem!important;pointer-events:none}.mn .mn-tag.far.plain i{min-width:1.45em;width:1.45em;padding:0;border-radius:50%}.mn-tag small{font-size:var(--t1);font-weight:600;color:#8a7650}.mn-tag small:empty{display:none}.mn-tags.crowd b{max-width:6.5rem}.mn-tags.crowd small{display:none}
/* six and more on a small window: the plates are only the name on the person's colour */
.mn.low .mn-tags.crowd .mn-tag,.mn.tall .mn-tags.crowd .mn-tag{min-height:0;gap:.2rem;padding:.12rem .4rem!important;background:var(--c)!important;color:var(--t);box-shadow:0 .14rem 0 rgba(14,34,64,.35);font-size:14px!important}.mn.low .mn-tags.crowd .far.plain i,.mn.tall .mn-tags.crowd .far.plain i,.mn.low .mn-tags.crowd .mn-tag:not(.far) b,.mn.tall .mn-tags.crowd .mn-tag:not(.far) b{display:none}.mn.low .mn-tags.crowd .mn-tag i,.mn.tall .mn-tags.crowd .mn-tag i{min-width:0;padding:0;height:auto;font-size:14px}.mn.low .mn-tags.crowd b,.mn.tall .mn-tags.crowd b{max-width:58px;text-overflow:clip}
.mn.go .mn-col{animation:mn-gl .3s ease-in forwards}.mn.go .mn-tags,.mn.go .mn-join{opacity:0}@keyframes mn-gl{25%{transform:translateX(.5rem)}to{transform:translateX(-36rem)}}
.mn.come .mn-col{animation:mn-in .36s var(--out)}@keyframes mn-in{from{transform:translateX(-3rem);opacity:0}}
.mn.low .mn-col{width:40rem;gap:.55rem;display:grid;grid-template-columns:1fr 1fr;align-content:center}.mn.low .mn-logo{height:8rem;min-height:0;margin:0;grid-row:1/3;align-self:center;justify-self:center}.mn.low .mn-play .sp-cap{min-height:3.7rem!important;font-size:var(--t4)!important}.mn.low .mn-soft .sp-cap{min-height:2.8rem}
.mn.low .mn-set,.mn.low .mn-two{grid-column:1/3}.mn.low .mn-room{grid-row:1/3;align-self:stretch;justify-content:center;margin:0;padding:.3rem .8rem}.mn.low .mn-code{font-size:var(--t6)}.mn.low .mn-room small{font-size:var(--t1)}.mn.low.room .mn-set .sp-row:nth-child(2){grid-column:2}.mn.low.room .mn-set .sp-row.mn-map{grid-row:1/4}.mn.low .mn-set .sp-panel-body{height:auto;display:grid;grid-template-columns:1fr 1fr}.mn.low .mn-set .sp-row{min-height:3rem}.mn.low .mn-set .sp-step-btn{width:2.4rem}.mn.low .mn-set .sp-row-label{font-size:var(--t2)}.mn.low .mn-set .sp-stepper .sp-row-ctl{width:10.4rem}.mn.low .mn-set .sp-row:first-child .sp-row-ctl{width:13rem}.mn.low .mn-set .sp-row:first-child:has(+[hidden]){grid-column:1/3}
.mn.low .mn-set .sp-row.mn-map{grid-column:1;grid-row:2/4}.mn.low .mn-set .mn-map.sp-stepper .sp-row-ctl{width:auto}.mn.low .mn-set .mn-map .sp-step-btn{width:3rem;height:auto}.mn.low .mn-set .mn-map .sp-step-val{font-size:var(--t3)}
@media (max-aspect-ratio:1/1){.mn-col{left:50%;translate:-50% 0;top:max(var(--my),env(safe-area-inset-top));bottom:max(var(--my),env(safe-area-inset-bottom));width:min(calc(22rem + 6rem*var(--text)),94vw);justify-content:flex-end}.mn-col>.mn-logo{flex:0 1 auto;width:43%;min-height:0;align-self:flex-start;margin:.2rem 0 auto}.mn.mn .mn-join{bottom:auto;top:1.1rem;right:5.6rem;font-size:1.25rem}}
/* fingers: nothing under 14 px, nothing to hit under 44 px, 8 px between, clear of the notch and the home bar. The arrows reach the edges of their row */
@media (hover:none) and (pointer:coarse){.mn{--mx:max(1rem,env(safe-area-inset-left),2.4vw);--t1:max(14px,calc(1.12rem*var(--text)*var(--k)));--t2:max(15px,calc(1.34rem*var(--text)*var(--k)))}
 .mn-set .sp-row{min-height:46px}.mn-set .sp-row:hover{background:#fbe9c6}.mn-set .sp-row.is-press{background:#ffe3a6}.mn-set .sp-step-btn,.mn.low .mn-set .sp-step-btn{width:44px;min-height:44px}.mn-set .sp-step-btn::before{inset:0 -3px}.mn-set .sp-step-btn.is-press .sp-ico{scale:1.3}.mn .mn-soft .sp-cap,.mn.low .mn-soft .sp-cap{min-height:44px}.mn .mn-tag{min-height:44px}.mn-line{font-size:var(--t1)!important}}
@media (hover:none) and (pointer:coarse) and (min-aspect-ratio:1/1){.mn.low .mn-col{top:max(var(--my),env(safe-area-inset-top));bottom:max(var(--my),calc(env(safe-area-inset-bottom) - .3rem));width:min(41rem,72vw);grid-template-columns:repeat(6,1fr);gap:8px}
 .mn.low .mn-logo,.mn.low .mn-room{grid-area:1/1/3/4;height:7.6rem}.mn.low .mn-room{height:auto}.mn.low .mn-play{grid-area:1/4/2/7}.mn.low .mn-mid{grid-area:2/4/3/6;gap:8px}.mn.low .mn-two{grid-area:2/6/3/7}.mn.low.room .mn-gear{display:none}.mn.low .mn-soft .sp-cap{padding:.2rem .3rem;font-size:var(--t2)!important}.mn.low .mn-set{grid-area:3/1/4/7}
 .mn.low .mn-set .sp-panel-body{gap:6px;grid-template-columns:1fr 1.06fr}.mn.low .mn-set .sp-row:not(.mn-map){padding-left:.75rem;gap:.2rem;min-height:clamp(46px,13.4vh,54px)}.mn.low .mn-play .sp-cap{min-height:clamp(48px,15vh,60px)!important}.mn.low .mn-set .sp-stepper:not(.mn-map) .sp-row-ctl,.mn.low .mn-set .sp-row:first-child .sp-row-ctl{width:calc(88px + 5rem*var(--text))}}
@media (hover:none) and (pointer:coarse) and (max-aspect-ratio:1/1){.mn-col{display:grid!important;grid-template-columns:1fr 1fr;gap:8px;grid-template-rows:1fr auto auto auto}.mn-col>.mn-logo{grid-area:1/1/2/3;width:41%;align-self:start}.mn-col>.mn-room{grid-area:1/1/2/3;align-self:start;margin:0 52px}.mn-play{grid-area:2/1/3/3}.mn-mid{grid-area:3/1/4/3;gap:8px}.mn .mn-set{grid-area:4/1/5/3}.mn-two{grid-area:5/1/6/3}.mn .mn-set{padding:8px 8px 13px}.mn-set .sp-panel-body{height:auto!important;gap:6px!important}.mn-set .sp-row.mn-map{flex:none;height:clamp(92px,13vh,130px)}.mn-set .sp-stepper .sp-row-ctl{width:calc(88px + 7rem*var(--text))}}
@media (prefers-reduced-motion:reduce){.mn *{animation:none!important}}`;

const openSettings=t=>import('./settings.js').then(m=>m.openSettings(t)).catch(e=>console.warn('settings',e.message));
function go(){if(busy)return;const q=R();if(q&&!q.host){if(!q.running||asking)return;G.input?.early?.();playFull();q.send(['in']);asking=setTimeout(()=>{asking=0;if(!el.hidden)plate()},9000);plate();return}
 busy=true;G.input?.early?.();playFull();keep();for(const t of seats)cz.close(t);el.classList.remove('come');el.classList.add('go');stage.cheer();
 setTimeout(()=>{busy=false;if(q)return q===net.room?q.start():show();bus.emit('play',what())},300)}
const what=()=>{const s=seats[0];return{mode:o.mode,map:o.map,difficulty:o.difficulty,bots:ui.bots.value,target:modeOf(o.mode).target?ui.kills.value:0,char:s.char,team:s.team,name:nameOf(s),look:s.char==='Person'?s.look:undefined}};
/** What Play would start right now (main.js invites the rivals early); null in an online room: there the host's list says who plays. */
export const plan=()=>R()||!ui.bots?null:what();
/** The mark is @wordmark's; if it cannot load, the name in plain letters stands in. */
async function mark(){const box=h('div.mn-logo',{'aria-label':'Slop Party',role:'img'});try{const m=await import('./logo.js');box.append(m.logo({w:'100%'}))}catch(e){box.append(h('h1.mn-plain','SLOP',h('b','PARTY')))}return box}

const onMode=v=>{if(R())o.net=v;else o.mode=v;keep();rows()},onMap=v=>{for(const id in o.per)if(!modeOf(id).mapDefault||id===mode().id)o.per[id].map=v;o.map=v;keep();picture();rows(true)},shot=id=>h('img',{src:new URL(`./mapshots/${id}.jpg`,import.meta.url).href,alt:'',decoding:'async',fetchpriority:'low',draggable:false});
/** The rows and their looks, built once: for this menu, and for the results screen, which works them from afar (nextMatch). */
function fields(){if(ui.mode)return;document.head.append(h('style',CSS));const set=(k,f)=>v=>{o[k]=v;keep();f?.()},per=k=>v=>{const p=o.per[mode().id];p[k]=v;p.my[k]=k==='bots'||v!==auto();keep();if(k==='bots')rows(true)};   // back on the number that fits = it follows the rivals again
 ui.mode=stepper({label:'Mode',options:MODES.map(m=>({value:m.id,label:m.name})),value:o.mode,onChange:onMode});ui.kills=stepper({label:'First to',options:[0],onChange:per('target')});
 ui.map=stepper({label:'Map',options:MAPS.map(([value,label])=>({value,label})),value:o.map,onChange:onMap});ui.bots=stepper({label:'Bots',options:[0],onChange:per('bots')});ui.diff=stepper({label:'Difficulty',options:LEVELS.map(([value,label])=>({value,label})),value:o.difficulty,onChange:set('difficulty',()=>choose())});
 ui.pics=Object.fromEntries(MAPS.map(([id])=>[id,shot(id)]));const strip=h('div.mn-strip',{'aria-hidden':'true'},Object.values(ui.pics),ui.line=h('p.mn-line'));ui.mode.classList.add('mn-mode');ui.map.classList.add('mn-map');ui.map.prepend(strip);ui.map.setAttribute('aria-label','Map');
 ui.set=panel({class:'mn-set',screws:false},ui.mode,ui.kills,ui.map,ui.bots,ui.diff)}
/** The two rows of the results screen (results.js): the same lists, rules and memory as here, so what is chosen there stands in the menu too. In a room the host chooses and everybody sees it happen.
 *  now = {mode,map} of the match that just ended, changed() = something else is chosen, paint your button. Gives {el, paint(), turn(d): the next map, pick(): null = the same again, else its names {mode,map}, start()}. */
export function nextMatch(now,changed){fields();let c={mode:now.mode,map:now.map},own=false,far=false;const pics=Object.fromEntries(MAPS.map(([id])=>[id,shot(id)])),same=()=>c.mode===now.mode&&c.map===now.map,
  begin=()=>{if(own||R())return;own=true;o.mode=now.mode;ui.mode.set(o.mode);for(const id in o.per)if(!modeOf(id).mapDefault||id===now.mode)o.per[id].map=now.map;o.map=now.map},          // from the match that was, not from what the menu showed last
  done=()=>{c={mode:R()?R().opts?.mode||now.mode:o.mode,map:o.map};paint();changed?.()},
  A=stepper({label:'Mode',options:MODES.map(m=>({value:m.id,label:m.name})),value:c.mode,onChange(v){begin();onMode(v);ui.mode.set(v);done()}}),B=stepper({label:'Map',options:mapList(modeOf(c.mode)),value:c.map,onChange(v){begin();onMap(v);done()}});
 A.classList.add('mn-mode');B.classList.add('mn-map');B.setAttribute('aria-label','Map');B.prepend(h('div.mn-strip',{'aria-hidden':'true'},Object.values(pics)));const el=panel({class:'mn-set',screws:false},A,B);
 const paint=()=>{const r=R();if(r){far=true;c={mode:r.opts?.mode||now.mode,map:r.opts?.map||c.map}}else if(far){far=own=false;c={mode:now.mode,map:now.map}}A.hidden=!!r&&!r.opts?.mode;A.setOptions(MODES.filter(m=>!r||m.net).map(m=>({value:m.id,label:m.name})),c.mode);B.setOptions(mapList(r?ONLINE:modeOf(c.mode)),c.map);for(const id in pics)pics[id].classList.toggle('on',id===c.map);el.inert=guest()};paint();
 return{el,paint,turn(d,rep){if(!guest())B._adjust(d,rep)},pick:()=>same()?null:{mode:modeOf(c.mode).name,map:MAPS.find(x=>x[0]===c.map)?.[1]||c.map},start(){keep();bus.emit('play',what())}}}
export async function init(root){const [logo]=await Promise.all([mark(),document.fonts?.load('20px "Lilita One"','PLAY').catch(()=>{})]);fields();
 const catcher=h('div.mn-stage');stage.bindStage(catcher,r=>wardrobe.voice?(wardrobe.voice(r),true):false,shown);
 ui.play=button({label:'PLAY',icon:'play',kind:'primary',size:'lg',class:'mn-play',onClick:go});ui.net=button({label:'Play online',class:'mn-soft mn-net',onClick:invite});ui.cz=button({label:'Customize',class:'mn-soft mn-cz',onClick:()=>customize()});
 ui.room=h('div.mn-room',h('small','Room code'),ui.code=h('b.mn-code'),ui.how=h('small'));
 const bye=button({label:'Leave room',class:'mn-soft',sfx:'back',onClick(){const r=R();if(!r)return;if(off||crowd()<=seats.length){clearTimeout(off);off=0;bye.set({label:'Leave room'});r.end();return}bye.set({label:TOUCH?'Sure?':r.host?'Close it for all?':'Really leave?'});replay(bye,'sp-no');off=setTimeout(()=>{off=0;bye.set({label:'Leave room'})},2600)}});let off=0;ui.leave=bye;
 const gear=button({label:'Settings',class:'mn-soft mn-gear',onClick:()=>openSettings()}),quit=self.desktop?.quit&&button({label:'Quit',class:'mn-soft',sfx:'back',onClick(){if(sure){self.desktop.quit();return}quit.set({label:'Really quit?'});replay(quit,'sp-no');sure=setTimeout(()=>{sure=0;quit.set({label:'Quit'})},2600)}});let sure=0;ui.quit=quit;
 ui.tags=h('div.mn-tags');ui.join=h('div.mn-join',{hidden:true,role:'img'});
 cz=wardrobe.create({stage,change:(s,how)=>people(how,s),
  close(s){calm.set(s,.25);sync();people();if(s===seats[0]&&scope)(back?.isConnected&&!back.hidden?back:ui.cz).focus({preventScroll:true})}});
 el=h('div.mn',{hidden:true},catcher,ui.tags,ui.col=h('div.mn-col',logo,ui.room,ui.play,h('div.mn-mid',self.desktop?h('p.mn-away','Online play is in the browser version'):ui.net,ui.cz),ui.set,h('div.mn-two',gear,bye,quit)),ui.join,fullButton(),cz.el);root.append(el);
 for(const s of seats)seatUp(s);picture();sync();people();
 bus.on('join',({seat})=>{seatUp(seat);calm.set(seat,.4);if(el.hidden)return;sync();people('join')});bus.on('leave',({seat})=>{if(el.hidden)return;sync();people('leave')});
 bus.on('device',e=>{save('lastDevice',e.device==='pad'?'pad':'');if(e.device==='pad'&&G.input?.kind)save('padKind',G.input.kind);if(!el.hidden)joinHint()});for(const n of['gamepadconnected','gamepaddisconnected'])addEventListener(n,()=>el.hidden||joinHint());addEventListener('resize',()=>el.hidden||layout());bus.on('play',hide);bus.on('sheet',e=>{sheet=e.el;el.classList.toggle('aside',!!sheet);if(!el.hidden)layout()});   // settings are open: the column makes room, the toys step out from behind the panel
 if(load('lastDevice','')==='pad')setDevice('pad','keys')}                                       // on the sofa the ring around Play is there from the first picture

let came=false;
export function show(){if(!el)return;busy=false;clearTimeout(asking);asking=0;el.hidden=false;el.classList.remove('go');for(const s of seats)seatUp(s);sync();people();hang();replay(el,'come');
 scope?.release();if(!came){came=true;const code=online.asked();if(code)setTimeout(()=>online.openOnline({code,first,go:!!load('netname','')}),300)}
 scope=focusScope(el,{first:guest()?ui.cz:ui.play,only:()=>seats[0],back(){(guest()?ui.cz:ui.play).focus({preventScroll:true})},key(e){if(dressing())return false;const c=e.code,d=c==='KeyQ'?-1:c==='KeyE'?1:0;if(/^(KeyX|Minus|KeyR)$/.test(c)){if(!e.repeat)surprise(seats[0]);return true}
  if(cz.isOpen(seats[0]))return false;if(d){if(!guest())ui.map._adjust(d,e.repeat);return true}                                    // the shoulders leaf through the maps from anywhere
  if(c==='Slash'&&e.pad){if(!e.repeat)boast(seats[0]);return true}return false}})}
export function hide(){if(!el)return;G.home=false;for(const s of seats)cz.close(s);scope?.release();scope=null;el.hidden=true}
export function update(dt){if(!el||el.hidden)return;cz.update(dt);hang();G.home=onTop(scope)&&!dressing();                       // input.js: only the bare menu lets guests leave with B and a single pad split off with Menu
 if(G.home&&!busy)for(const s of seats){if(s.busy||cz.isOpen(s))continue;const t=s.tap,d=t.has('lt')?-9:t.has('rt')?9:0;if(d){stage.turnToy(d,s);bus.emit('ui',{name:'tick'})}if(t.has('view'))hello(seats);if(t.has('y')&&s!==seats[0])boast(s)}
 for(let k=0;k<seats.length;k++){const s=seats[k],c=calm.get(s)||0;if(c>0){calm.set(s,c-dt);continue}if(!k||s.busy||s.auto||busy)continue;                      // player 1 works through the focus ring, the others with their own pad
  if(s.tap.has('a'))customize(s);else if(s.tap.has('x'))surprise(s)}}
/** Y, or a click on it: your toy shows off, and in a room everybody sees it. */
function boast(s){const n=stage.showOff(s);if(n===-2)return hello([s]);bus.emit('ui',{name:'boop'});if(n>=0)shown(s.i,n)}
const shown=(i,n)=>R()?.show(seats.findIndex(s=>s.i===i),n);
/** View: everybody waves. */
function hello(L){for(const s of L)stage.wave(s);bus.emit('ui',{name:'boop'})}
/** view.html?kind=ui&file=menu&state=zombies,NeonYard : drives the stage by itself; with `flat` only the page over a painted sky, quick to load. */
export async function preview(state=''){const c=G.renderer.domElement;c.style.cssText='position:fixed;inset:0;width:100%;height:100%';document.body.prepend(c);G.chars={};G.maps={};for(const s of state.split(',')){if(MODES.some(m=>m.id===s)){o.mode=s;ui.mode.set(s)}if(ui.pics[s]){o.map=s;ui.map.set(s);picture()}if(CHARS.includes(s)){seats[0].char=s;wardrobe.recall(seats[0])}}
 const id=seats[0].char;await import(`../characters/${id}.js`).then(m=>G.chars[id]=m.default).catch(e=>console.warn(id,e.message));self.__mn={update,seats,o,ui,cz,bus,G};show();if(/flat/.test(state)){c.style.visibility='hidden';document.body.style.background='linear-gradient(#4f9fe0,#bfe3fb)';return}stage.enterStage();await stage.ready;self.__st=stage;for(let i=0;i<150;i++)stage.stepStage(1/60);stage.renderStage(1/60);update(.02)}
