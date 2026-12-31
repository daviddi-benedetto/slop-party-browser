// Playing without the crosshair (settings.crosshair=false): your own hits, headshots, blocked shots and knocked-out zombies answer with a short ring where they landed, only for you, and with the ring on none of it is drawn.
//   node tools/tests/noring.mjs      The second half looks at the real HUD through the shared browser on port 8123 and is left out when that is not running.
import './nodegame.mjs';
const im=p=>import(new URL('../../'+p,import.meta.url).href),fails=[],ok=(c,t)=>{if(!c)fails.push(t)};
const THREE=await im('vendor/three.module.js'),{G,makeActor}=await im('js/game/state.js'),{bus}=await im('js/util.js'),seats=await im('js/game/seats.js'),hits=await im('js/fx/hits.js');
const scene=new THREE.Scene();G.scene=scene;G.phase='play';G.mode='rounds';G.settings={};G.fx={};hits.init(scene);const quads=scene.children.find(m=>m.renderOrder===20),at=quads.geometry.attributes;
const s0=seats.seats[0],me=s0.actor=makeActor({isMe:true,alive:true}),foe=makeActor({alive:true}),bot=makeActor({alive:true});G.actors=[me,foe,bot];G.me=me;G.camera=s0.camera;s0.camera.position.set(0,1.5,0);s0.camera.updateMatrixWorld();foe.pos.set(0,0,-9);bot.pos.set(3,0,-9);
const P=()=>new THREE.Vector3(foe.pos.x,1.1,foe.pos.z+.3),hit=(o={})=>bus.emit('hit',{a:me,v:foe,dmg:30,pos:P(),dir:new THREE.Vector3(0,0,-1),kind:'bullet',...o});
/** The rings drawn in this picture: [x, y, z, size, r, g, b, whose eyes]. */
const rings=()=>{const L=[];for(let i=0;i<quads.geometry.instanceCount;i++)if(at.iM.getZ(i)>2.5)L.push({x:at.iP.getX(i),y:at.iP.getY(i),z:at.iP.getZ(i),size:at.iR.getZ(i),c:[at.iC.getX(i),at.iC.getY(i),at.iC.getZ(i)],eye:at.iM.getW(i)});return L};
const run=(sec,f)=>{let n=0;const N=Math.round(sec*60);for(let i=0;i<N;i++){f?.(i);G.time+=1/60;hits.update(1/60);n+=rings().length?1:0}return n/N},one=()=>{hits.update(1/60);return rings()},still=()=>{hits.clear();run(.1)};
for(const c of[undefined,true]){G.settings={crosshair:c};hit();hit({head:true});bus.emit('block',{a:foe,by:me,pos:P()});ok(!one().length,'ring on ('+c+'): something is drawn in the world as well');still()}
G.settings={crosshair:false};
hit();let R=one();ok(R.length===1&&Math.abs(R[0].z+8.7)<.05&&Math.abs(R[0].y-1.1)<.05,'a hit has no ring where it landed');ok(R[0]?.eye===0,'alone at the screen: everybody sees it');foe.pos.x+=1;R=one();ok(Math.abs(R[0]?.x-1)<.05,'the ring does not follow the toy');foe.pos.x-=1;run(.5);ok(!rings().length,'a hit ring stays longer than half a second');
for(const kind of['burn','poison','frost']){hit({kind});ok(!one().length,kind+' damage makes a ring');still()}
bus.emit('hit',{a:bot,v:foe,dmg:30,pos:P(),kind:'bullet'});ok(!one().length,'somebody else hits and I get a ring');still();bus.emit('hit',{a:me,v:me,dmg:30,pos:P(),kind:'explode'});ok(!one().length,'hurting myself makes a ring');still();
for(let i=0;i<9;i++)hit({dmg:12});ok(one().length===1,'nine pellets make more than one ring');still();
const share=run(1,i=>i%3?0:hit({dmg:19}));ok(share>.95,'automatic fire: the ring blinks, seen in '+Math.round(share*100)+'% of the pictures');still();
hit({head:true});one();hit();R=one();ok(R.length===1&&R[0].c[2]<.3,'a body hit wipes the gold of a headshot');still();
bus.emit('ko',{a:me,v:foe,pos:P(),kind:'bullet'});ok(!rings().length&&!one().length,'a toy that bursts has its own ring and needs no second one');still();
foe.horde={};G.fx.goo={};bus.emit('ko',{a:me,v:foe,pos:P(),kind:'bullet'});hit();R=one();ok(R.length===1&&R[0].c[0]>.8&&R[0].c[1]<.3,'a zombie knocked out: no red ring');delete foe.horde;delete G.fx.goo;still();
bus.emit('block',{a:foe,by:me,pos:P()});R=one();const big=R[0]?.size;run(.15);ok(R.length===1&&rings()[0]?.size<big*.8,'a blocked shot: the blue ring does not fall inward');still();
const size=d=>{foe.pos.z=-d;hit();one();run(.1);const r=rings()[0]?.size/d;still();return r},a=size(4),b=size(40);foe.pos.z=-9;ok(Math.abs(a/b-1)<.12,'not the same size on the screen near and far: '+a.toFixed(4)+' '+b.toFixed(4));
const s1=seats.join({kind:'pad',pad:0},{});s1.actor=bot;bus.emit('hit',{a:bot,v:foe,dmg:30,pos:P(),kind:'bullet'});hit();R=one();ok(R.length===2&&R.map(r=>r.eye).sort().join()==='1,2','two at one screen: each sees only their own ring, got '+R.map(r=>r.eye));still();
/* ---- the HUD itself ---- */
const ask=async(q,js)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);try{const r=await(await fetch('http://127.0.0.1:8123',{method:'POST',signal:c.signal,body:JSON.stringify({url:'view.html?kind=ui&file=hud&wait=500&'+q,w:1280,h:720,max:60,steps:[{js}]})})).json();if(r.error||r.logs.length)fails.push(q+': '+(r.error||r.logs.join(' ')).slice(0,300));return r.res?.[0]}catch{return null}finally{clearTimeout(t)}};
const DOTS=`(()=>{const c=document.querySelector('.hud-seat').shadowRoot.querySelector('.xh'),k=c.width/2,d=c.getContext('2d').getImageData(k-60,k-60,120,120).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)n++;return n})()`,PROMPT=`(()=>{const e=document.querySelector('.hud-seat').shadowRoot.querySelector('.pr');return JSON.stringify([e.classList.contains('on'),e.innerText.replace(/\\s+/g,' ').trim(),!e.querySelector('.less').hasAttribute('hidden')&&getComputedStyle(e.querySelector('.less')).display!=='none'])})()`;
const on=await ask('state=normal',DOTS);if(on==null)console.log('no shared browser: HUD not looked at');else{
 const off=await ask('state=normal&bare=1',DOTS),aim=await ask('state=normal&bare=1&aim=RocketLauncher',DOTS),iron=await ask('state=normal&bare=1&aim=PewPistol',DOTS),re=await ask('state=reload&bare=1',DOTS),p=JSON.parse(await ask('state=prompt',PROMPT)||'[]'),w=JSON.parse(await ask('state=prompt&weaker=1',PROMPT)||'[]');
 console.log('dots in the middle: ring',on,'off',off,'aiming without a sight',aim,'with a sight',iron,'reloading',re,'| prompt',JSON.stringify(p),JSON.stringify(w));
 ok(on>150,'the ring is gone while it is on');ok(off===0,'off, but something stands in the middle');ok(aim>4&&aim<on*.6,'no tiny dot while aiming without a sight');ok(iron===0,'a dot in front of a real sight');ok(re===0,'the reload is drawn in the middle');
 ok(p[0]&&!/take/i.test(p[1])&&/Smoothie/.test(p[1])&&/F/.test(p[1])&&!p[2],'prompt at a box: '+p);ok(w[2]&&/Pew Pistol/.test(w[1]),'weaker gun without its arrow: '+w)}
console.log(fails.length?fails.map(f=>'- '+f).join('\n'):'all fine');console.log(fails.length+' problems');process.exit(fails.length?1:0);
