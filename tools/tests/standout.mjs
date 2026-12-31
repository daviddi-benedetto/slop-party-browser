// How well do rivals stand out from the map? Rivals are placed in plain sight at 6, 11, 17, 25 and 34 m, and along their outline the colour of the toy is compared with what is right behind it (OKLab distance, 2 = barely visible, below 9 = melts away).
// node tools/tests/standout.mjs Castle,Suburb /tmp/out/ [stations=4] [variants as JSON: {"name":{"key":value}} laid over G.stand, c:[r,g,b] = the colour of all lines] [--phone] [--old | --new = which cast]
import {start} from './lib.mjs';const A=process.argv.slice(2).filter(x=>!x.startsWith('--')),maps=(A[0]||'Castle').split(','),D=A[1]||'/tmp/so/',N=+(A[2]||4),V=JSON.parse(A[3]||'{"now":{}}'),ph=process.argv.includes('--phone');
const g=await start(`index.html?auto=${maps[0]}&mode=rounds&bots=5&diff=normal&nohud=1${ph?'&phone=1':''}${process.argv.includes('--new')?'&toys=new':process.argv.includes('--old')?'&toys=old':''}`,{w:ph?844:1280,h:ph?390:720}),p=g.p;const sum={};
await p.evaluate(()=>{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const V3=G.me.pos.constructor,DIST=[6,11,17,25,34];
 const free=(a,b)=>{const d=b.clone().sub(a),l=d.length();return!G.world.ray(a,d.multiplyScalar(1/l),l,true)};
 self.seed=n=>{s=n};
 /** One place to stand, a rival at each distance, spread over the picture. */
 self.station=()=>{const L=G.nav,n=L.sn.length,at=i=>new V3(L._x(i),L.sy[i],L._z(i)),pick=()=>{for(;;){const i=rnd()*n|0;if(L.sn[i]>=0&&L.dw[i]>.6)return at(i)}};
  for(let t=0;t<400;t++){const me=pick(),eye=me.clone();eye.y+=1.42;const yaw=rnd()*6.283,used=[],out=[];
   for(const d of DIST){let ok=null;for(let k=0;k<60&&!ok;k++){const w=pick(),dx=w.x-me.x,dz=w.z-me.z,h=Math.hypot(dx,dz);if(Math.abs(h-d)>d*.18||Math.abs(w.y-me.y)>d*.3)continue;let a=Math.atan2(-dx,-dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>.6||used.some(u=>Math.abs(u-a)<.6/h+.09))continue;
     const c=w.clone();c.y+=.25;if(!free(eye,c))continue;c.y=w.y+1.5;if(!free(eye,c))continue;ok=w;used.push(a)}out.push(ok)}
   if(out.filter(Boolean).length>=(t<200?4:3))return{me,yaw,out}}return null};
 self.pose=st=>{const R=G.actors.filter(a=>a!==G.me).slice(0,5);G.me.bot=null;G.me.pos.copy(st.me);G.me.vel.set(0,0,0);G.me.yaw=st.yaw;G.me.pitch=-.05;R.forEach((a,i)=>{a.bot=null;a.hp=a.maxHp||100;const w=st.out[i];if(w)a.pos.copy(w);else a.pos.set(0,300+i*9,0);a.vel.set(0,0,0);a.yaw=rnd()*6.283});
  run(.35,1/60,()=>{G.me.pos.copy(st.me);G.me.vel.set(0,0,0);R.forEach((a,i)=>{const w=st.out[i];if(w){a.pos.copy(w);a.vel.set(0,0,0)}else{a.pos.set(0,300+i*9,0);a.vel.set(0,0,0)}})});return R};
 const cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true}),src=()=>G.renderer.domElement;
 self.grab=()=>{const c=src();cv.width=c.width;cv.height=c.height;__R(1/60);x.drawImage(c,0,0);return x.getImageData(0,0,cv.width,cv.height).data};
 const lin=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<.04045?c/12.92:((c+.055)/1.055)**2.4}),cb=Math.cbrt;
 self.lab=d=>{const n=d.length/4,o=new Float32Array(n*3);for(let i=0;i<n;i++){const r=lin[d[i*4]],g=lin[d[i*4+1]],b=lin[d[i*4+2]],l=cb(.4122214708*r+.5363325363*g+.0514459929*b),m=cb(.2119034982*r+.6806995451*g+.1073969566*b),s=cb(.0883024619*r+.2817188376*g+.6299787005*b);o[i*3]=100*(.2104542553*l+.793617785*m-.0040720468*s);o[i*3+1]=100*(1.9779984951*l-2.428592205*m+.4505937099*s);o[i*3+2]=100*(.0259040371*l+.7827717662*m-.808675766*s)}return o};
 /** The toy's own dots, without its outline: what changes when it flashes white. */
 self.mask=R=>{const B=G.engine.bloom,k=B.intensity,S=G.stand,o=S?.on;B.intensity=0;if(S)S.on=0;const a=grab();for(const r of R)for(const q of r.puppet.rigs)q.flash.value=1;const b=grab();for(const r of R)for(const q of r.puppet.rigs)q.flash.value=8;const c=grab();for(const r of R)for(const q of r.puppet.rigs)q.flash.value=0;B.intensity=k;if(S)S.on=o;
  const n=a.length/4,m=new Uint8Array(n);for(let i=0;i<n;i++){const j=i*4,f=(u,v)=>Math.abs(u[j]-v[j])+Math.abs(u[j+1]-v[j+1])+Math.abs(u[j+2]-v[j+2]);m[i]=f(a,b)>24||f(a,c)>24?1:0}return m};
 self.measure=(L,m,R)=>{const W=cv.width,H=cv.height,cam=G.camera,q=new V3(),res=[];
  for(const r of R){if(r.pos.y>250)continue;q.set(r.pos.x,r.pos.y+.8,r.pos.z).project(cam);const cx=(q.x*.5+.5)*W,cy=(.5-q.y*.5)*H,d=r.pos.distanceTo(cam.position),px=H/2/Math.tan(cam.fov*Math.PI/360)/d,x0=Math.max(8,cx-px*.85|0),x1=Math.min(W-9,cx+px*.85|0),y0=Math.max(8,cy-px*1.15|0),y1=Math.min(H-9,cy+px*1.05|0),all=[];let n=0;
   for(let y=y0;y<=y1;y++)for(let X=x0;X<=x1;X++){const i=y*W+X;if(!m[i])continue;n++;if(m[i-1]&&m[i+1]&&m[i-W]&&m[i+W])continue;
    // three bands: just inside, just outside (where an outline would be), and the map behind
    const s=[0,0,0,0,0,0,0,0,0],k=[0,0,0];let near=0;for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){const e=u*u+v*v;if(e>36)continue;const j=i+v*W+u,o=m[j]?(e<=6?0:-1):e<=5?1:e>=14&&!m[j-1]&&!m[j+1]&&!m[j-W]&&!m[j+W]&&!m[j-3]&&!m[j+3]&&!m[j-3*W]&&!m[j+3*W]?2:-1;if(o<0)continue;k[o]++;for(let c=0;c<3;c++)s[o*3+c]+=L[j*3+c]}
    if(!k[0]||!k[1]||!k[2])continue;const D=(a,b)=>Math.hypot(s[a*3]/k[a]-s[b*3]/k[b],s[a*3+1]/k[a]-s[b*3+1]/k[b],s[a*3+2]/k[a]-s[b*3+2]/k[b]);all.push(Math.max(D(0,1),D(1,2),D(0,2)))}
   if(all.length<20)continue;all.sort((a,b)=>a-b);res.push({d:Math.round(d),who:r.name,px:n,mid:+all[all.length>>1].toFixed(1),low:+all[all.length*.2|0].toFixed(1),lost:+(all.filter(v=>v<9).length/all.length).toFixed(2)})}return res};
 self.jpg=()=>cv.toDataURL('image/jpeg',.9)});
import fs from 'fs';console.log('boot',g.boot);
for(const map of maps){if(map!==maps[0])await p.evaluate(async map=>{await M_play({mode:'rounds',map,bots:5,difficulty:'normal',target:10})},map);
 const ok=await p.evaluate(()=>{const brain=new M.bot.Bot(G.me,'hard');run(14,1/30,()=>{if(G.match?.draft&&G.me._m.hand&&G.match.draft.left<11)M.mat.pickCard(G.me,G.me._m.hand[0]);if(G.phase==='play')return false});return G.phase});
 for(let n=0;n<N;n++){const t0=Date.now(),r=await p.evaluate(([n,V])=>{seed(1000+n*77);const st=station();if(!st)return null;const R=pose(st),m=mask(R),out={};for(const k in V){if(G.stand){Object.assign(G.stand,V[k]);G.stand.apply?.();if(V[k].c)for(const r of R)for(const q of r.puppet.rigs)q.line.material.uniforms.uC.value.setRGB(...V[k].c)}const d=grab();out[k]={r:measure(lab(d),m,R),jpg:jpg()}}return out},[n,V]);
  if(!r){console.log(map,n,'no place');continue}for(const k in r){fs.writeFileSync(`${D}${map}-${n}-${k}.jpg`,Buffer.from(r[k].jpg.split(',')[1],'base64'));for(const q of r[k].r)(sum[k]||=[]).push({map,...q})}console.log(map,ok,n,Date.now()-t0,'ms',Object.entries(r).map(([k,v])=>k+': '+v.r.map(q=>`${q.d}m ${q.mid}/${q.low} lost ${q.lost}`).join(', ')).join(' | '))}}
const avg=L=>(L.reduce((a,b)=>a+b,0)/L.length);for(const k in sum){const L=sum[k],row=(n,f)=>{const Q=L.filter(f);return Q.length?`${n}: ${avg(Q.map(q=>q.mid)).toFixed(1)} (weak fifth ${avg(Q.map(q=>q.low)).toFixed(1)}, melts ${(100*avg(Q.map(q=>q.lost))).toFixed(0)}%)`:''};console.log('SUM',k,[row('all',()=>1),...maps.map(m=>row(m,q=>q.map===m)),row('near',q=>q.d<14),row('far',q=>q.d>=14)].join(' · '))}
fs.writeFileSync(D+'sum-'+maps.join('')+'.json',JSON.stringify(sum));console.log(g.flush().filter(l=>!/404/.test(l)));await g.b.close();
