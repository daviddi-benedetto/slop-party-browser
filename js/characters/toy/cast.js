// The cast: one look of the game (js/characters/look.js) in, everything the workshop (sew.js) needs out. By Tobias. Runs in the worker, in Node and in the page.
//
// ---- FOR EVERYBODY WHO WRITES A TABLE ----------------------------------------------------------------------------------------
// Export the table from your file (HEAD, HAIR, BEARD, HAT, GLASSES, TOP, EXTRA, BOTTOM, SHOES, TAIL, SHAPE) and it is used the next time the page is opened. A file that is missing or has a mistake in it, an id that is not there
// yet and an item that throws are left out or replaced by lab A's parts, and the console says which one: look there first when your work does not show.
//  HEAD[race](c)           from heads.js, heads_a.js, heads_b.js (each exports its own HEAD, I put them together)
//  HAIR[id](c,h) BEARD[id](c,h) HAT[id](c,h) GLASSES[id](c,h)   h = what the head gave (with h.f, h.face, h.skull, h.line, h.ears, h.earAt)
//  TOP[id](bd,c) BOTTOM[id](bd,c) SHOES[id](c)   SHOES.none(c) = bare feet of a person; an animal without shoes gets SHOES.paws(c) or SHOES['none_'+race](c) if there is one
//  EXTRA[id](bd,c,h,topf)  topf = outer surface of the top (its f)
//  TAIL[race][id](c)       or TAIL[race](c), or TAIL[race+'_'+id](c). A tail piece names its own weights: weigh(x,y,z,w) with w[B.tail], w[B.tail2], w[B.hips]
// Each gives one piece, or {pieces:[…],extras:[…]} (also {piece,extras}). Return null when there is nothing to show.
// Bones: `bone:B.head` or `bone:'head'`; without a bone the body's own soft weights are taken. hang:'hairL'|'hairR'|'hairB'|'hat' swings on a spring from its pivot:[x,y,z] (default: middle of the upper side of its box).
// HATTIE: face.js may export faceOf(c,h) -> {pieces,extras,…} (eyes, lids, brows, mouth; runs here in the worker, no three.js) and anything else it returns arrives in the page as toy.face. Until it exists lab A's eyes stand in.
import {body,hands,bareArms,BONES,B,JOINT} from './body.js';import {FAB,grow} from './sew.js';import {smax,st,hypot,mix} from './core.js';import {warpOf} from './warp.js';import {sanitize,hexOf,defaultOf} from '../look.js';
/** Raise this number when the clay itself changes: finished toys that the browser has kept are thrown away then. */
export const CODE=1;
export function mixHex(a,b,t){let r=0;for(const s of[16,8,0])r|=Math.round(mix(a>>s&255,b>>s&255,t))<<s;return r}
const said=new Set(),say=(n,e)=>{if(!said.has(n)){said.add(n);console.warn('toy: '+n+(e?' · '+(e.message||e):' is missing'))}};
const get=async f=>{try{return await import(f)}catch(e){say(f,/fetch|find|load|404/i.test(e.message||'')?null:e);return{}}};
const [HA,HB,HU,BE,HR,HT,GL,TP,EX,BT,SH,TL,SP,FC,OH,OB]=await Promise.all(['./heads_a.js','./heads_b.js','./heads.js','./beards.js','./hair.js','./hats.js','./glasses.js','./tops.js','./extra.js','./bottoms.js','./shoes.js','./tails.js','./shape.js','./face.js','../lab-a/heads.js','../lab-a/body.js'].map(get));
/** All tables in one place (for tests and lists). */
export const T={HEAD:{...HU.HEAD,...HA.HEAD,...HB.HEAD},HAIR:HR.HAIR||{},BEARD:BE.BEARD||{},HAT:HT.HAT||{},GLASSES:GL.GLASSES||{},TOP:TP.TOP||{},EXTRA:EX.EXTRA||{},BOTTOM:BT.BOTTOM||{},SHOES:SH.SHOES||{},TAIL:TL.TAIL||{},SHAPE:SP.SHAPE||{}};
// builds for the time without shape.js
const BUILD={slim:{body:{bw:.9,belly:.93,leg:.92,arm:.93},warp:{leg:1.12,shoulder:.95}},regular:{body:{}},round:{body:{bw:1.13,belly:1.16,chest:1.03,leg:1.1,arm:1.12}},chunky:{body:{bw:1.18,belly:1.1,chest:1.1,leg:1.14,arm:1.16},warp:{shoulder:1.1,hip:1.08}},pear:{body:{bw:1.04,belly:1.16,hipw:1.14,leg:1.12},warp:{shoulder:.9,hip:1.12}},buff:{body:{bw:1.06,chest:1.16,arm:1.25},warp:{shoulder:1.2,girth:1.1,hand:1.12}},tiny:{body:{belly:1.06},warp:{leg:.72,trunk:.84,arm:.85,head:1.2}}};
/** What all tables get: every colour of the look as a number. */
export function colours(look,team){const x=s=>{try{return hexOf(look,s)}catch{return 0xcccccc}};return{team,skin:x('skin'),coat:look.coat?x('coat'):x('skin'),coat2:look.coat2?x('coat2'):x('skin'),hair:x('hairColor'),hatColor:x('hatColor'),bottomColor:x('bottomColor'),shoeColor:x('shoeColor'),iris:x('eyeColor'),look,mix:mixHex}}
const list=r=>!r?{pieces:[],extras:[]}:r.f&&r.b?{pieces:[r],extras:[]}:Array.isArray(r)?{pieces:r,extras:[]}:{...r,pieces:(r.pieces||(r.piece?[r.piece]:[])).filter(Boolean),extras:(r.extras||[]).filter(Boolean)};
/** Call one entry of a table; if it is not there or falls over, the stand-in. */
const call=(name,f,args,spare)=>{if(typeof f==='function')try{const r=list(f(...args));for(const p of r.pieces)if(typeof p.f!=='function'||!p.b)throw new Error('a piece without f or b: '+p.name);return r}catch(e){say(name,e)}else say(name);try{return list(spare?.())}catch(e){say(name+' (stand-in)',e);return list(null)}};
// ---- lab A's parts, as long as something is missing
const lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11)/255;
const old={head(c,race){const s=c.skin,L=lum(s),dk=L<.34?1:L>.55?0:(.55-L)/.21,human=race==='human',coat=c.coat,pale=human?0:c.coat2,k=human?OH.person({hat:'bald',mouth:c.look.face==='bored'?'calm':'',skin:s,warm:mixHex(s,mixHex(0xe0452e,0xb04a2c,dk),.55-.2*dk),lip:mixHex(s,0xa5343a,.5),lit:mixHex(s,mixHex(0xffd9a0,0xd98a58,dk),.5),deep:mixHex(s,0x5a2416,.5),line:mixHex(s,0x2a100c,.82),lid:mixHex(s,0x7a3420,.2),hair:c.hair,hair2:mixHex(c.hair,0xd08a4a,.4),brow:mixHex(c.hair,0,.12),iris:c.iris,iris2:mixHex(c.iris,0x1a0d08,.5)}):OH[race==='fox'?'fox':'bear']({coat,pale,dark:mixHex(coat,0x20100c,.8),inner:mixHex(pale,0xf0a184,.45),lit:mixHex(coat,0xffffff,.25),deep:mixHex(coat,0x301008,.45),blush:0xff8f7a,iris:c.iris,iris2:mixHex(c.iris,0,.5),lid:mixHex(coat,0x3a140a,.26),brow:mixHex(coat,0x2a120a,.55)});if(human)k.pieces=k.pieces.filter(p=>p.name!=='hair');k.eyesIn=true;return k},
 hair:c=>OH.person({skin:c.skin,hair:c.hair,hair2:mixHex(c.hair,0xd08a4a,.4),brow:c.hair,style:/afro|curls|puffs/.test(c.look.hair)?'afro':'',hat:c.look.hat!=='none'?'cap':'',warm:0,lip:0,lit:0,deep:0,line:0,lid:0,iris:0,iris2:0}).pieces.filter(p=>p.name==='hair'),
 top(bd,c){const t=c.look.top,kind=/hoodie|jumper|puffer|robe/.test(t)?'hoodie':/varsity|suit|armor/.test(t)?'varsity':'tee',m=c.team,r=OB.top(bd,kind,{main:m,trim:kind==='varsity'?0xfff0d6:mixHex(m,0x3a0f16,.35),sleeve:0xfff0d6,stripe:t==='stripes'?0xfff3dc:undefined});return{pieces:[r.piece],extras:r.extras,f:r.f,neck:kind==='hoodie'?'hood':kind==='tee'?'round':'collar',sleeves:kind==='tee'?.135:.343}},
 bottom(bd,c){const r=OB.bottom(bd,/jogger|pants|short/.test(c.look.bottom)?'joggers':'jeans',{main:c.bottomColor,trim:mixHex(c.bottomColor,0xffffff,.35),stripe:mixHex(c.bottomColor,0xffffff,.7),stitch:0xe8b04a});return{pieces:[r.piece],extras:r.extras}},
 shoes(c){const r=OB.trainers({main:0xf4ead8,sole:0xfffaf0,toe:c.shoeColor,lace:0xffffff});return{pieces:[r.piece],extras:r.extras}},paws:c=>OB.paws({main:mixHex(c.coat,0x20100c,c.look.race==='fox'?.8:.35)}).piece};
/** The face of lab A on a head that has none. */
function oldFace(c,h){const F=h.face;if(!F||h.eyesIn||!OH.eyes)return null;const w=c.look.race!=='human',skin=w?c.coat:c.skin,ex=OH.eyes({x:F.ex,y:F.ey,z:F.ez,r:F.r||.06,sc:F.sc||[1,1.12,1],dir:[.2,.02],look:[-.03,.02],iris:c.iris,iris2:mixHex(c.iris,0,.5),lidc:F.lidc??mixHex(skin,0x3a140a,.2),lids:w?FAB.flock:FAB.skin,lash:0x24130f,up:.72,low:-1,tilt:F.tilt||0,pupil:.46,irisR:.84}),P=[];
 if(F.front){for(let i=0;i<=8;i++){const t=i/4-1,x=(F.mx||0)+t*(F.mw||.06),y=F.my+.02*t*t;P.push([x,y,F.front(x,y)-.0005])}try{ex.push({g:li=>OS.tube(P,.0042,5),c:0x2a1412,s:FAB.vinyl,bone:B.head})}catch{}}return{pieces:[],extras:ex}}
import * as OS from './sew.js';
/** A look of the game and a team colour in, a complete recipe out: {bones,weigh,pieces,extras,joints,warp,look,face,info}. */
export function make(raw,team=0xe4402f){if(typeof raw==='string')raw={race:raw};const look=sanitize(raw),race=look.race,wild=race!=='human',c=colours(look,team),sh=T.SHAPE[race]?.[look.build]||T.SHAPE[race]?.regular||BUILD[look.build]||BUILD.regular,o={...sh.body},bd=body(o),out={pieces:[],extras:[]},bk=JSON.stringify(o);
 const add=(r,key)=>{for(const p of r.pieces){p.key=key+'/'+p.name+'/'+(p.paint?.length||0);out.pieces.push(p)}for(const e of r.extras)out.extras.push(e);return r},vk=[race,look.head,look.nose,look.ears,look.muzzle,look.marks,look.cheeks,look.face,look.eyes].join('.'),hk=[race,look.head,look.ears,look.muzzle].join('.');
 // head first: everything on it asks for it
 const h=call('HEAD.'+race,T.HEAD[race],[c],()=>old.head(c,race));h.f||=()=>1;h.skull||={c:[0,JOINT.head[1]+.29,.012],r:[.225,.215,.21]};h.line||={y:JOINT.head[1]+.352,rx:.235,rz:.23,z:.014,tilt:.1};h.ears||=wild?'top':'side';h.earAt||=[.225,JOINT.head[1]+.2,.02];h.muzzle??=-.25;
 for(const p of[...h.pieces,...h.extras])p.bone??=p.weigh?undefined:p.name==='head'||/head$/.test(p.name||'')?undefined:B.head;add(h,'head'+vk);
 let hat=null;if(look.hat!=='none')hat=call('HAT.'+look.hat,T.HAT[look.hat],[c,h]);
 if(look.hair&&look.hair!=='bald'){const r=call('HAIR.'+look.hair,T.HAIR[look.hair],[c,h],wild?null:()=>old.hair(c));if(hat?.cut)for(const p of r.pieces){const f=p.f,k=hat.cut;p.f=(x,y,z)=>smax(f(x,y,z),k(x,y,z),.008)}for(const p of[...r.pieces,...r.extras])p.bone??=B.head;add(r,'hair'+look.hair+hk+(hat?.cut?look.hat:''))}
 if(hat){for(const p of[...hat.pieces,...hat.extras])p.bone??=B.head;add(hat,'hat'+look.hat+hk)}
 if(look.beard&&look.beard!=='none'){const r=call('BEARD.'+look.beard,T.BEARD[look.beard],[c,h]);for(const p of[...r.pieces,...r.extras])p.bone??=B.head;add(r,'beard'+look.beard+hk)}
 if(look.glasses&&look.glasses!=='none'){const r=call('GLASSES.'+look.glasses,T.GLASSES[look.glasses],[c,h]);for(const p of[...r.pieces,...r.extras])p.bone??=B.head;add(r,'glasses'+look.glasses+hk)}
 let face=null;if(h.face&&!h.eyesIn){let r=null;if(FC.faceOf)try{r=FC.faceOf(c,h);const{pieces,extras,...more}=r;face=more;r=list(r)}catch(e){say('faceOf',e);r=null}r||=oldFace(c,h);if(r){for(const p of[...r.pieces||[],...r.extras||[]])p.bone??=B.head;add(list(r),'face'+vk)}}
 // clothes
 const t=call('TOP.'+look.top,T.TOP[look.top],[bd,c],()=>old.top(bd,c));add(t,'top'+look.top+bk);const topf=t.f||t.pieces[0]?.f||bd.upper;add(call('BOTTOM.'+look.bottom,T.BOTTOM[look.bottom],[bd,c],()=>old.bottom(bd,c)),'bottom'+look.bottom+bk);
 if(look.shoes==='none')add(call(wild?'SHOES.paws':'SHOES.none',wild?T.SHOES['none_'+race]||T.SHOES.paws||T.SHOES.none:T.SHOES.none,[c],()=>wild?old.paws(c):old.shoes(c)),'feet'+race);else add(call('SHOES.'+look.shoes,T.SHOES[look.shoes],[c],()=>old.shoes(c)),'shoes'+look.shoes);
 const hd=hands({sz:1.1,paw:wild?1:0});hd.c=wild?race==='fox'?mixHex(c.coat,0x20100c,.8):c.look.marks==='socks'?c.coat2:c.coat:c.skin;hd.s=wild?FAB.flock:FAB.skin;hd.e=.003;if(wild)hd.uv=(x,y,z)=>[x+z,y];add(list((t.sleeves??.343)<.3?{...bareArms(bd,hd)}:hd),'hands'+(wild?1:0)+(t.sleeves??.343)+bk);
 if(look.extra&&look.extra!=='none')add(call('EXTRA.'+look.extra,T.EXTRA[look.extra],[bd,c,h,topf]),'extra'+look.extra+look.top+hk+bk);
 let tl=null;if(wild&&look.tail&&look.tail!=='none'){const q=T.TAIL[race];tl=add(call('TAIL.'+race+'.'+look.tail,typeof q==='function'?q:q?.[look.tail]||T.TAIL[race+'_'+look.tail],[c,look],()=>race==='fox'?OH.brush({coat:c.coat,pale:c.coat2,deep:mixHex(c.coat,0x301008,.4)}):null),'tail'+race+look.tail+look.marks)}
 // bones by name; what dangles gets its own
 const joints={};if(h.eye){joints.lidL=[-h.eye[0],h.eye[1],h.eye[2]];joints.lidR=[...h.eye]}else if(h.face){joints.lidL=[-h.face.ex,h.face.ey,h.face.ez];joints.lidR=[h.face.ex,h.face.ey,h.face.ez]}if(h.joints)Object.assign(joints,h.joints);if(tl?.joints)Object.assign(joints,tl.joints);
 for(const p of[...out.pieces,...out.extras]){if(typeof p.bone==='string')p.bone=B[p.bone];if(p.hang&&p.hang in B){const b=p.b,v=joints[p.hang]=joints[p.hang]||p.pivot||(b?[(b[0]+b[3])/2,b[4]-.02,(b[2]+b[5])/2]:JOINT[p.hang]),n=B[p.hang];p.bone=undefined;p.weigh=(x,y,z,w)=>{const d=st(.0,.12,hypot(x-v[0],y-v[1],z-v[2]));w[n]=d;w[B.head]=1-d}}}
 return{bones:BONES,weigh:bd.weigh,pieces:out.pieces,extras:out.extras,joints,shape:sh.warp||{},look,face,info:{ears:h.ears,skullTop:h.skull.c[1]+h.skull.r[1],eye:h.face?.ey??h.eye?.[1]??JOINT.head[1]+.23,muzzle:h.muzzle,wild,faceAt:h.face?Object.fromEntries(Object.entries(h.face).filter(([,v])=>typeof v!=='function')):null}}}
