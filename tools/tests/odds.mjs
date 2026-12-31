// The odds, checked: does rarity really decide what boxes and cards show? Fails (exit code 1) when somebody bends js/game/odds.js, goes round it, or lets what you hold push the roll again.
//   node tools/tests/odds.mjs                 100,000 rolls and more of every kind next to the target, and the rules of the boxes (about 20 s)
//   node tools/tests/odds.mjs --matches 6     plays that many Rounds matches too: what boxes showed, what people and rivals took (3 s a match; docs/BALANCE.md has the table of 200)
//   … --table                                 every gun and card, not only the sums
import fs from 'fs';import {boot} from './nodegame.mjs';
const has=n=>process.argv.includes('--'+n),num=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:+process.argv[i+1]},say=console.log;let bad=0;
const need=(ok,what)=>{say((ok?'  ok    ':'  WRONG ')+what);if(!ok)bad++};
const g=await boot({map:'Castle',mode:'rounds',bots:5,people:1,auto:false}),{G,M,WEAPONS,bus}=g,im=p=>import('../../js/'+p);
const O=await im('game/odds.js'),S=M.stats,Sh=M.shr,{makeActor}=await im('game/state.js'),{TIERS}=await im('weapons/index.js');
const IDS=Object.keys(WEAPONS),tier=id=>WEAPONS[id].tier,NT=O.SHARE.gun.map((_,t)=>IDS.filter(id=>tier(id)===t).length),pc=x=>(100*x).toFixed(1).padStart(5)+'%',pad=(s,n)=>String(s).padEnd(n);
/** Chi-square against a target; true when a fair roll would be that far off more often than once in a thousand times (Wilson and Hilferty). An honest deck stays far below that; a bent one shoots over it at once. */
const chi=(n,p)=>{const N=n.reduce((a,b)=>a+b,0),P=p.reduce((a,b)=>a+b,0);let x=0,k=-1;n.forEach((v,i)=>{const e=N*p[i]/P;if(e>0){x+=(v-e)**2/e;k++}else if(v)x=1e9});const crit=k*(1-2/(9*k)+3.09*Math.sqrt(2/(9*k)))**3;return{x,k,crit,ok:x<crit}};
const count=L=>{const m={};for(const x of L)m[x]=(m[x]||0)+1;return m};
/** Prints rolls by rarity next to the target, checks rarities and single guns. */
function guns(name,list,want=O.SHARE.gun,skip=[]){const c=count(list),T=want.map((_,t)=>IDS.filter(id=>tier(id)===t).reduce((s,id)=>s+(c[id]||0),0)),n=list.length,X=chi(T,want),of=IDS.filter(id=>!skip.includes(id)),left=want.map((_,t)=>of.filter(id=>tier(id)===t).length),Y=chi(of.map(id=>c[id]||0),of.map(id=>want[tier(id)]/left[tier(id)]));
 say(`${name}: ${n} rolls`);T.forEach((v,t)=>say('        '+pad(TIERS[t].name,9)+pc(v/n)+'  target '+pc(want[t]/100)+'   each gun '+pc(want[t]/100/left[t])+'  seen '+of.filter(id=>tier(id)===t).map(id=>pc((c[id]||0)/n).trim()).sort().filter((x,i,a)=>i===0||i===a.length-1).join(' to ')));
 if(has('table'))for(const id of of)say('          '+pad(id,16)+pc((c[id]||0)/n)+'  target '+pc(want[tier(id)]/100/left[tier(id)]));
 const W=want.reduce((a,b)=>a+b),off=Math.max(...T.map((v,t)=>Math.abs(100*v/n-100*want[t]/W)));need(X.ok||off<1.5,`rarities as promised (${off.toFixed(1)} points off at most, alarm at 1.5: six to nine circles never show the same gun twice, that costs the few basic guns about a point)`);need(Y.ok,`every gun within its rarity alike (chi-square ${Y.x.toFixed(1)}, alarm at ${Y.crit.toFixed(1)})`)}
/** No pattern: how often the gun n places later is the same one. */
const echo=(list,to=40)=>{let top=0,at=0;for(let k=1;k<=to;k++){let n=0;for(let i=k;i<list.length;i++)if(list[i]===list[i-k])n++;n/=list.length-k;if(n>top){top=n;at=k}}return{top,at}};

say('\n1. The table itself');
for(const k of['gun','card'])need(Math.abs(O.SHARE[k].reduce((a,b)=>a+b,0)-100)<1e-9&&O.SHARE[k].every((x,i,a)=>!i||x<a[i-1]),`${k}: ${O.SHARE[k].join(' / ')} adds up to 100, rarer is less likely`);
need(O.SHARE.gun[0]/NT[0]>=3*O.SHARE.gun[3]/NT[3]&&O.SHARE.gun[0]/NT[0]>=5*O.SHARE.gun[4]/NT[4],`one Basic gun (${(O.SHARE.gun[0]/NT[0]).toFixed(1)}%) comes at least 3 times as often as one Ultimate (${(O.SHARE.gun[3]/NT[3]).toFixed(1)}%), 5 times as often as one Magical (${(O.SHARE.gun[4]/NT[4]).toFixed(1)}%)`);
for(const l of[-O.LEAN,O.LEAN]){const s=O.shares('gun',l),c=O.shares('card',l);need([s,c].every(q=>q.every(x=>x>0)&&Math.abs(q.reduce((a,b)=>a+b,0)-100)<1e-6)&&s[1]>s[3]&&s[2]>s[3]&&s[3]>s[4]&&c[0]>c[1]&&c[1]>c[2],`luck ${l.toFixed(2)} leans it (${s.map(x=>x.toFixed(0)).join(' / ')}, cards ${c.map(x=>x.toFixed(0)).join(' / ')}) and turns nothing over`)}
{const src=f=>fs.readFileSync(new URL('../../js/'+f,import.meta.url),'utf8');for(const[f,w]of[['game/shrine.js','rollGun('],['game/zombies/prizebox.js','rollGun('],['game/stats.js','rollGun('],['game/match.js','rollGun(']])need(src(f).includes(w),`${f} rolls with odds.js`)}

say('\n2. The boxes of Rounds, the real ones (Castle, six circles)');
const me=G.me,rivals=G.actors.filter(a=>a!==me),far=()=>rivals.forEach((a,i)=>{a.bot=null;a.pos.set(500+i*9,0,500)}),c0=G.level.shrines[0];far();G.phase='play';me.bot=null;me.alive=true;
const list=[[],[],[],[],[],[]];bus.on('shrine',e=>{if(!e.taken&&e.def){const i=G.level.shrines.findIndex(s=>s.x===e.pos.x&&s.z===e.pos.z);list[i]?.push(e.def.id)}});
const boxes=(s,dt=.1,f)=>{for(let t=0;t<s;t+=dt){G.time+=dt;Sh.stepSpots(dt);if(f&&f()===false)return t}return s},clear=()=>list.forEach(l=>l.length=0),hold=id=>{me.weapon.def=WEAPONS[id];me.weapon.fireT=0;me._m.hitT=-99},stand=d=>me.pos.set(c0.x+d,c0.y,c0.z);
let twin=0;stand(300);boxes(31000,.1,()=>{const ids=Sh.shown().map(x=>x[0]);if(new Set(ids).size<ids.length)twin++});need(!twin,'never the same gun in two circles at once (each gun has one model: the other circle would stand empty)');guns('nobody near',list.flat());{const e=echo(list[0]);need(e.top<.09&&!list.some(l=>l.some((x,i)=>i&&x===l[i-1])),`one box is no repeating sequence: never the same twice in a row, the same again after ${e.at} turns in at most ${pc(e.top).trim()}`);say('        a box in a row: '+list[0].slice(0,14).join(' '))}
for(const gun of['PewPistol','Smoothie','Vortex']){clear();hold(gun);stand(.4);boxes(78000);const L=list[0],T=O.SHARE.gun.map((_,t)=>L.filter(id=>tier(id)===t).length),dev=Math.max(...T.map((v,t)=>Math.abs(100*v/L.length-O.SHARE.gun[t])));
 need(dev<3.5&&!L.includes(gun)&&IDS.every(id=>id===gun||L.includes(id)),`standing in it with ${gun}: ${T.map(v=>(100*v/L.length).toFixed(0)).join(' / ')} (${L.length} rolls), all the others come, your own never`)}
{hold('Vortex');stand(.4);const s=Sh.__shrines()[0];const press=w=>{me.intent.use=true;Sh.stepSpots(1/60);G.time+=1/60;me.intent.use=false;return me.weapon.def.id};stand(20);boxes(6,1/60);Sh.offers(0,['PopcornSMG',0]);boxes(.3,1/60);stand(.4);boxes(1/60,1/60);need(me.weapon.def.id==='Vortex'&&G.near?.weaker,'a weaker gun is marked as one, and only a tap takes it (more: grab.mjs)');
 boxes(12,1/60,()=>!(me._stood>1.1&&tier(s.id)===0&&s.t>.3));const show=s.id;need(G.near?.def?.id===show&&press()===show,'whoever stands there calmly may take a weaker one: '+show);
 boxes(.1,1/60);need(s.left>0&&!G.near,'an empty box offers nothing');stand(60);boxes(20,1/60);stand(.4);boxes(1.9,1/60);const a=s.wait;boxes(9,1/60);need(s.wait>a*1.5,`waiting for a better one costs more and more: ${a.toFixed(1)} s, later ${s.wait.toFixed(1)} s a gun`);
 const b=rivals[0];stand(60);boxes(16,1/60);b.weapon.def=WEAPONS.Smoothie;b.bot={gunT:G.time};b.alive=true;b.pos.set(c0.x+.4,c0.y,c0.z);Sh.offers(0,['PopcornSMG',0]);let k=0;boxes(1.2,1/60,()=>{k++;return tier(b.weapon.def.id)>=3&&s.id==='PopcornSMG'});need(tier(b.weapon.def.id)>=3,'a rival keeps its better gun');b.weapon.def=WEAPONS.PewPistol;s.left=0;Sh.offers(0,['Magnum',0]);boxes(.5,1/60);need(b.weapon.def.id==='Magnum','a rival takes a better one');b.bot=null;b.pos.x=500}

say('\n3. The cards after a knockout');
{const A=[];G.actors.length=0;for(let i=0;i<6;i++){const a=makeActor({name:'T'+i});a.alive=true;a.kos=i*2;a.weapon.def=WEAPONS.PlasmaRifle;a.slots=['PlasmaRifle'];a.stats={draw:3};G.actors.push(a);A.push(a)}G.mode='rounds';
 const by=A.map(()=>[0,0,0]),cards={},gl=[];let hands=0,same=0,gunHands=0;for(let r=0;r<9000;r++)A.forEach((a,i)=>{const h=S.drawHand(a);hands++;if(new Set(h).size!==3)same++;let w=0;for(const c of h){if(c.weapon){w++;gl.push(c.weapon)}else{by[i][O.RANK[c.rarity]]++;cards[c.id]=(cards[c.id]||0)+1}}if(w)gunHands++;if(w>1)same++});
 const T=[0,1,2].map(t=>by.reduce((s,b)=>s+b[t],0)),n=T.reduce((a,b)=>a+b),W=O.SHARE.card,X=chi(T,W),N=W.map((_,t)=>S.CARDS.filter(c=>O.RANK[c.rarity]===t).length);say(`everybody together: ${n} cards in ${hands} hands`);['Common','Rare','Epic'].forEach((w,t)=>say('        '+pad(w,9)+pc(T[t]/n)+'  target '+pc(W[t]/100)+`   each of ${N[t]} cards `+pc(W[t]/100/N[t])));
 if(has('table'))for(const c of S.CARDS)say('          '+pad(c.id,18)+pc((cards[c.id]||0)/n)+'  target '+pc(W[O.RANK[c.rarity]]/100/N[O.RANK[c.rarity]]));
 need(X.ok,`rarities as promised, luck of the last and of the leader evened out (chi-square ${X.x.toFixed(1)}, alarm at ${X.crit.toFixed(1)})`);const Y=chi(S.CARDS.map(c=>cards[c.id]||0),S.CARDS.map(c=>W[O.RANK[c.rarity]]/N[O.RANK[c.rarity]]));need(Y.ok,`every card within its rarity alike (chi-square ${Y.x.toFixed(1)}, alarm at ${Y.crit.toFixed(1)})`);need(!same,'never the same card twice in a hand, never two guns');
 const ep=by.map(b=>b[2]/(b[0]+b[1]+b[2]));need(ep[0]>ep[5]*1.8&&ep[0]<.2,`epics: ${pc(ep[0]).trim()} for the last, ${pc(ep[5]).trim()} for the leader`);
 need(Math.abs(gunHands/hands-O.GUN_HAND*(100-O.SHARE.gun[0])/100)<.02,`a gun lies in ${pc(gunHands/hands).trim()} of the hands of somebody with a Rare gun (never a weaker one: ${gl.every(id=>tier(id)>=1)})`)}

say('\n4. The prize box of Zombies');
{const P=await im('game/zombies/prizebox.js'),{Z}=await im('game/zombies/state.js');for(const n of[1,5,12]){Z.round=n;const a=makeActor({name:'Z'});a.slots=['PewPistol'];a.weapon.def=WEAPONS.PewPistol;const L=[];for(let i=0;i<100000;i++)L.push(P.draw(a));guns('round '+n,L,P.odds(n),['PewPistol']);let two=0;for(let i=1;i<L.length;i++)if(tier(L[i])===0&&tier(L[i-1])===0)two++;need(two/L.length<.09,`two Basics in a row for your tickets: ${pc(two/L.length).trim()} (a plain die: ${pc((P.odds(n)[0]/100)**2).trim()})`)}}

const want=num('matches',0);if(want){say(`\n5. ${want} whole matches`);const shown=[],took=[],bots=[];for(let i=0;i<want;i++){const m=['Castle','Suburb','Stadium','NeonYard','FrostLine'][i%5],q=await boot({map:m,mode:'rounds',bots:5,people:1,seed:500+i,opts:{target:20}}),off=q.bus.on('shrine',e=>(e.taken?e.a===q.G.me?took:bots:shown).push(e.def.id));for(let t=0;t<900&&q.G.phase!=='over';t+=1/60)q.step(1/60);off?.()}
 guns('shown by the boxes',shown);const line=(n,L)=>say(`        ${n} took ${L.length}: `+O.SHARE.gun.map((_,t)=>TIERS[t].name+' '+pc(L.filter(id=>tier(id)===t).length/Math.max(1,L.length)).trim()).join(', '));line('the person',took);line('rivals',bots)}
say(bad?`\n${bad} WRONG`:'\nall right');process.exit(bad?1:0);
