// The new cast in the game: ask for a look and a team colour, get a finished toy (a promise), or see whether it is there already (peek). By Tobias. Used by js/game/puppet.js only.
// The clay is modelled in one or two workers. Finished toys stay in memory (24, on phones 12, the ones in use never leave) and in the browser's own store (40), so the second start of the game does not model anything.
import * as THREE from 'three';import {lookKey} from '../look.js';import {BONES} from './body.js';import * as SKIN from './skin.js';import {place,Face,aimedAt} from './face.js';import {Loose} from './loose.js';import {walkOf} from './shape.js';import {crumb as line} from '../../fx/standout.js';
/** Raise this number whenever anything in this folder changes how a toy looks: what browsers have kept is thrown away then. */
export const CODE=7;
const KEEP=24,STORE=40,V3=THREE.Vector3,phone=()=>{try{return matchMedia('(pointer:coarse)').matches||/[?&]phone=1/.test(location.search)}catch{return false}},local=/^(localhost|127\.|\[::1|192\.168\.)/.test(self.location?.hostname||'');
export {aimedAt,SKIN,Face,place,Loose};
export const keyOf=(look,team)=>lookKey(look)+'|'+team;
export const stats={made:0,kept:0,ms:[],size:0};
// ---- the store in the browser: {k: code|key, at, o}. Everything may fail (private windows, full disks): then there is no store
/** Two seconds of silence, but only those in which the page is awake: while an arena is built it stands still for seconds, and with a plain timer the disk's answer then always came "too late" and every toy was modelled again. */
const patience=(f,n=10)=>{const t=()=>--n>0?setTimeout(t,200):f(null);setTimeout(t,200)};
let db=null;const open=()=>db||=new Promise(ok=>{if(local&&!/[?&]keep=1/.test(location.search))return ok(null);      // while we work on the toys nothing old may come back
 try{const r=indexedDB.open('slop-toys',1);r.onupgradeneeded=()=>r.result.createObjectStore('toys',{keyPath:'k'}).createIndex('at','at');r.onsuccess=()=>{db=Promise.resolve(r.result);ok(r.result);setTimeout(()=>prune(r.result),8000)};r.onerror=r.onblocked=()=>ok(null);patience(ok)}catch{ok(null)}});      // Safari sometimes never answers: go on without
const ask=f=>open().then(d=>d?new Promise(ok=>{try{const r=f(d);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null);patience(ok)}catch{ok(null)}}):null).catch(()=>null);
const load=k=>ask(d=>d.transaction('toys').objectStore('toys').get(CODE+'|'+k)).then(r=>{if(r)ask(d=>d.transaction('toys','readwrite').objectStore('toys').put({...r,at:Date.now()}));return r?.o||null});
const save=(k,o)=>ask(d=>d.transaction('toys','readwrite').objectStore('toys').put({k:CODE+'|'+k,at:Date.now(),o}));
/** Only the newest 40 stay, and nothing of an older version. */
function prune(d){try{const s=d.transaction('toys','readwrite').objectStore('toys'),r=s.index('at').openKeyCursor(null,'prev');let n=0;r.onsuccess=()=>{const c=r.result;if(!c)return;if(!String(c.primaryKey).startsWith(CODE+'|')||++n>STORE)s.delete(c.primaryKey);c.continue()}}catch{}}
// ---- the workers. One that does not start (old browser, a file lost on the way) or goes silent (a phone short of memory gives no notice) is let go and its work done by the next; after the third in a row there are none, and everybody keeps the old toy
/** How many work side by side: one on a phone, two, or three where there are cores to spare (five rivals are then done in two rounds). */
const CREW=()=>phone()?1:(navigator.hardwareConcurrency||4)>7?3:2;
const pool=[],jobs=[],UP=15e3,LONG=30e3;let no=0,fails=0,broken=typeof Worker==='undefined';
function hire(){const w={w:null,job:null,race:'',up:false,t:0};try{w.w=new Worker(new URL('./worker.js',import.meta.url),{type:'module',name:'toys'})}catch(e){broken=true;console.warn('toy: no workers here',e.message||'');return null}
 w.w.onmessage=e=>{const m=e.data;clearTimeout(w.t);if(m.up){w.up=true;if(w.job)send(w);return}const j=w.job;w.job=null;fails=0;if(j)m.err?j.no(new Error(m.err)):j.ok(m.o);next();if(tired&&!w.job&&spare())leave(w)};
 w.w.onerror=e=>{e.preventDefault?.();fire(w,e.message||'did not start')};w.t=setTimeout(fire,UP,w,'is silent');pool.push(w);return w}
function fire(w,why){const i=pool.indexOf(w);if(i<0)return;pool.splice(i,1);clearTimeout(w.t);w.w.terminate();console.warn('toy: a worker '+(w.up?'fell over: ':'did not come: ')+why);const j=w.job;w.job=null;if(j){j.n=(j.n||0)+1;j.n>2?j.no(new Error('no worker could do it')):jobs.unshift(j)}if(++fails>2)broken=true;setTimeout(next,broken?0:500*fails)}
const leave=w=>{const i=pool.indexOf(w);if(i>=0){pool.splice(i,1);clearTimeout(w.t);w.w.terminate()}},spare=()=>pool.length>(phone()?0:1);let tired=false,rested=false;
/** The match begins: the workers go home as soon as they have nothing to do, each takes about 80 MB of clay with it (measured in Node). On computers one stays: with its pieces the next match is there a second sooner. */
export function rest(on=true){tired=on;rested||=on;if(on)for(const w of[...pool])if(w.up&&!w.job&&spare())leave(w)}
/** Somebody is dressing: one worker keeps their hands free for what they click on or rest their hand on (ranks under 1), pictures for the drawers get the others. Not on phones: they have only one. */
let desk=false;export function counter(on){desk=on&&CREW()>1;if(desk)while(!broken&&pool.length<CREW()&&hire());if(jobs.length)next()}
/** The next piece of work goes to whoever made the same race last: most of its pieces lie ready there. Never in the page itself: one toy would stop the game for a second. */
function next(){if(broken){for(const j of jobs.splice(0))j.no(new Error('no workers'));return}while(jobs[0]?.late?.())jobs.shift().ok(null);if(!jobs.length)return;if(desk&&jobs[0].rank>=1&&pool.filter(w=>!w.job).length+Math.max(0,CREW()-pool.length)<2)return;
 let w=pool.find(w=>!w.job&&w.race===jobs[0].look?.race)||pool.find(w=>!w.job);if(!w&&pool.length<CREW()&&!(rested&&pool.length&&jobs[0].rank>1))w=hire();/* after the first match work for later gets by with whoever is there: nobody waits for it, and every worker is 80 MB */if(!w)return broken?next():undefined;const j=jobs.shift();w.job=j;w.race=j.look?.race||w.race;if(w.up)send(w);if(jobs.length)next()}
/** Not before it says it is there: what is sent while its files are still loading is lost. */
const send=w=>{const j=w.job;w.t=setTimeout(fire,LONG,w,'is silent');w.w.postMessage({id:++no,look:j.look,team:j.team,sheet:j.sheet})};
/** Who comes first: rank 0 = a match waits for it, 1 = somebody looks at it, 2 = for later (rivals invited while you are still in the menu). First come, first served among equals. */
const enter=j=>{const i=jobs.findIndex(q=>(q.rank??1)>(j.rank??1));i<0?jobs.push(j):jobs.splice(i,0,j)},work=j=>new Promise((ok,no)=>{j.ok=ok;j.no=no;enter(j);next()});
// ---- finished toys
const mem=new Map(),going=new Map();
let ready=null;/** The cloth sheet first: made next door, so the page does not stop for it. */
export const begin=()=>ready||=work({sheet:1}).then(d=>{SKIN.sheetTex(d)});      // fails where there are no workers: then the old cast plays
/** There already? Then at once. */
export function peek(look,team){const k=keyOf(look,team),A=mem.get(k);if(A){mem.delete(k);mem.set(k,A)}return A||null}
/** A finished toy, sooner or later; null if it could not be made. late = nobody wants it any more (asked just before the work starts). rank: see enter. */
export function get(look,team,late,rank=1){const k=keyOf(look,team),A=peek(look,team);if(A)return Promise.resolve(A);let g=going.get(k);if(g){const was=g.late,j=g.job;g.late=late&&was?()=>late()&&was():null;if(rank<j.rank){j.rank=rank;const i=jobs.indexOf(j);if(i>=0){jobs.splice(i,1);enter(j);next()}}return g.p}g={late,job:{look,team,rank,late:()=>g.late?.()}};
 g.p=(async()=>{await begin();let o=await load(k);if(o)stats.kept++;else{if(g.late?.())return null;o=await work(g.job);if(!o)return null;stats.made++;stats.ms.push(Math.round(o.ms));save(k,o)}const A=cast(o,look,team);mem.set(k,A);sweep();return A})().catch(e=>{console.warn('toy: '+(look?.name||look?.race||'?'),e.message||e);return null}).finally(()=>going.delete(k));going.set(k,g);return g.p}
function sweep(){const most=phone()?KEEP/2:KEEP;if(mem.size<=most)return;for(const[k,A]of mem){if(mem.size<=most)break;if(A.toy.use>0)continue;scrap(k,A)}}
function scrap(k,A){mem.delete(k);for(const g of A.toy.geo){g.body.dispose();for(const p of g.pile||[])p.dispose()}}
/** A match stands: whoever is not in it leaves the page and the card, 3 to 4 MB each (the rivals of older matches piled up to 24 of them). They come back from the shelf on the disk (load) in a moment. */
export function tidy(){for(const[k,A]of mem)if(!(A.toy.use>0))scrap(k,A)}
/** An invited rival who does not come after all leaves the memory at once, unless somebody wears that toy. */
export function drop(look,team){const k=keyOf(look,team),A=mem.get(k);if(A&&!(A.toy.use>0))scrap(k,A)}
// ---- the skeleton, in the same shape as every toy of puppet.js: root > hips > body > chest > head, arms; legs stand on the root. body and chest turn about the hips there, so their bones sit there too
const UPP={hips:'root',body:'hips',chest:'body',belly:'body',head:'chest',armL:'chest',armR:'chest',elbowL:'armL',elbowR:'armR',handL:'elbowL',handR:'elbowR',legL:'root',legR:'root',kneeL:'legL',kneeR:'legR',footL:'kneeL',footR:'kneeR',tail:'hips',tail2:'tail',earL:'head',earR:'head',lidL:'head',lidR:'head',hairL:'head',hairR:'head',hairB:'head',hat:'head',earL2:'earL',earR2:'earR',bell:'hips',loose1:'chest',loose2:'chest',loose3:'hips',spin:'head'},DANGLE=['hairL','hairR','hairB','hat'];
/** Old chest space: today's grips are written down for a shoulder .365 above the hips. */
const SHOULDER=.365;
const basis=(x,y)=>{const X=x.clone().normalize(),Z=new V3().crossVectors(X,y).normalize(),Y=new V3().crossVectors(Z,X);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z))};
function cast(o,look,team){const{J,F,info}=o,at={...J,root:[0,0,0],body:J.hips,chest:J.hips},root=new THREE.Group(),N={root},bones=[root];root.userData={bone:0,part:[]};
 const up={...UPP};for(const t of info.loose)up[t.name]=t.hold;let jig=0;const hats=[];for(let i=1;i<BONES.length;i++){const b=BONES[i],g=N[b]=new THREE.Group();bones.push(g);g.userData={bone:i,part:[b]};if(DANGLE.includes(b)&&info.used[i]){g.userData.part.push('jig'+jig++);hats.push(b==='hat'?1:0)}}
 for(let i=1;i<BONES.length;i++){const b=BONES[i],p=up[b];N[p].add(N[b]);N[b].position.set(at[b][0]-at[p][0],at[b][1]-at[p][1],at[b][2]-at[p][2])}
 for(const[b,i]of[['tail',18],['tail2',19],['earL',20],['earR',21],['tail2',19]])if(!info.used[i]){N[b].userData.part=[]}
 const rack=new THREE.Group(),hand=new THREE.Group(),sy=J.armR[1]-J.hips[1];rack.position.set(0,sy-SHOULDER,J.armR[2]);rack.userData={part:['rack']};hand.userData={part:['hand']};N.chest.add(rack);rack.add(hand);
 const inv=bones.map((b,i)=>new THREE.Matrix4().makeTranslation(-at[BONES[i]][0],-at[BONES[i]][1],-at[BONES[i]][2])),geo=o.G.map(l=>{const g=SKIN.geometry(l);g.body.setAttribute('aOut',new THREE.BufferAttribute(l.out,4,true));return g}),V=(a,b)=>new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),arm={};
 // arms: how long, which way they point at rest, where the elbow points then (back), where the middle of the palm is
 for(const s of['L','R']){const u=V(J['arm'+s],J['elbow'+s]),f=V(J['elbow'+s],J['hand'+s]),back=new V3(0,0,1),d=f.clone().normalize(),z=(info.scale||1)*.062;arm[s]={a:u.length(),b:f.length(),qu:basis(u,back).invert(),qf:basis(f,back).invert(),qh:basis(f,new V3(0,0,-1)).invert(),palm:d.multiplyScalar(z*(o.hand||1))}}
 // how a hand lies on a gun, in the gun's own space: right = round the grip, left0 = round the right hand, left1 = under the barrel, palm up
 const on=(s,F,T)=>basis(new V3(...F),new V3(...T)).multiply(arm[s].qh),under=(F,P)=>{const f=new V3(...F),t=new V3(...P).cross(f);return[f.x,f.y,f.z,t.x,t.y,t.z]},u=under([.28,.05,-.96],[.5,.86,0]),grip={R:on('R',[-.1,-.34,-1],[0,1,0]),L0:on('L',[.38,-.26,-.95],[-.1,1,0]),L1:on('L',u.slice(0,3),u.slice(3))};
 const hip=J.hips[1],l1=J.legR[1]-J.kneeR[1],l2=J.kneeR[1]-J.footR[1],reach=arm.R.a+arm.R.b;
 const A={toy:{geo,F,J,info,arm,loose:info.loose.map(t=>({...t})),tips:[...info.tips,...(info.used[19]?[{name:'tail2',of:'tail',kind:'tail'}]:[])],spin:info.spin,jelly:1+Math.min(.75,info.belly*6),rack:rack.position.clone(),reach,grip,walk:walkOf(info.race,look?.build),cheek:cheekOf(geo[geo.length-1].body,J,info),use:0,l1,l2,ank:J.footR[1]},root,parts:[{kind:'toy',mat:null,shadow:true,near:geo[0].body,far:geo[1].body}],whole:geo[2].body,inv,hats,jig,legs:J.legR[1],shape:tumble(J,info,reach),name:look?.name||'',n:bones.length,colors:[],wild:info.wild,
  push:Math.max(-.12,Math.min(.15,info.front-.23+(reach-.42))),back:info.back||.29,flop:Math.min(1.5,Math.max(.8,info.ears/.17)),wag:Math.min(1.7,Math.max(.8,info.tail/.3)),fold:info.fold,team,si:0,eyeY:(info.skullTop-J.head[1])*.52,ms:o.ms,tris:o.tris};      // eyeY: the middle of the head, that is where a head shot is aimed
 return A}
/** Half the width of the front of the head between chin and brow, ears and hat aside: a raised fist has to pass beside it. */
function cheekOf(g,J,I){const{position:P,skinIndex:B,skinWeight:W}=g.attributes,h=BONES.indexOf('head');let x=.15;for(let i=0;i<P.count;i++)if(B.getX(i)===h&&W.getX(i)>.6&&P.getZ(i)<-.05&&P.getY(i)>J.head[1]&&P.getY(i)<I.eye+.08)x=Math.max(x,Math.abs(P.getX(i)));return Math.min(x,.46)}
/** Its rag doll: eight balls and sticks between them (see Doll in puppet.js), measured on this very body. */
function tumble(J,I,reach){const h=J.hips[1],hd=(I.skullTop+J.head[1]+.06)/2,sx=J.armR[0],sy=J.armR[1],k=Math.max(.13,Math.min(.33,I.skull)),t=Math.max(.12,Math.min(.3,(I.front+I.back)*.47)),px=sx+reach*.62,py=sy-reach*.76,fx=J.footR[0],at=[[0,h,0],[0,hd,0],[-sx,sy,0],[sx,sy,0],[-px,py,-.05],[px,py,-.05],[-fx,.075,0],[fx,.075,0]],D=(a,b)=>Math.hypot(at[a][0]-at[b][0],at[a][1]-at[b][1],at[a][2]-at[b][2]),S=[];
 const st=(a,b,lo,hi)=>{const d=D(a,b);if(lo)S.push([a,b,d*lo,1]);if(hi)S.push([a,b,d*hi,-1])};
 st(0,1,.72,1.02);st(1,2,.84,1.08);st(1,3,.84,1.08);st(0,2,.86,1.05);st(0,3,.86,1.05);st(2,3,.9,1.04);st(2,4,.5,1.04);st(3,5,.5,1.04);st(0,4,.8);st(0,5,.8);st(1,4,.75);st(1,5,.75);st(4,5,.42);const f=h-.075;S.push([0,6,f*1.06,-1],[0,7,f*1.06,-1],[0,6,f*.5,1],[0,7,f*.5,1],[1,6,(hd-.075)*.62,1],[1,7,(hd-.075)*.62,1],[6,7,fx*1.6,1],[6,7,Math.max(.4,f*1.4),-1],[2,7,(sy-.075)*.62,1],[3,6,(sy-.075)*.62,1]);
 return{rb:[t,k,.13,.13,.075,.075,.08,.08],at,hip:h,up:hd-h,fold:h+.1,star:.2+k,st:S}}
/** Two crumbs of the material (body and pile) for the list that the graphics card prepares while loading. */
let crumbs=null;export function crumb(){if(!crumbs){const one=(w,T=Float32Array)=>new T(3*w),l={position:one(3),normal:one(4,Int8Array),aTint:one(4,Uint8Array),aSurf:one(4,Uint8Array),uv:one(2),skinIndex:one(4,Uint8Array),skinWeight:one(4,Uint8Array),index:new Uint16Array([0,1,2]),fur:new Uint16Array([0,1,2])};crumbs=SKIN.geometry(l);crumbs.body.setAttribute('aOut',new THREE.BufferAttribute(new Int8Array(12),4,true))}
 const g=new THREE.Group(),bone=new THREE.Bone(),sk=new THREE.Skeleton([bone]),U=SKIN.knobs();g.add(bone);for(const m of SKIN.wear([crumbs],U)){m.bind(sk,new THREE.Matrix4());m.visible=true;g.add(m);if(!g.userData.line)g.add(g.userData.line=line(crumbs.body,sk))}g.name='toy crumbs';return g}
