// Everything on a toy that swings by itself: capes, scarves, ties, medals, the ball of wool, skirts, the tips of long ears, the end of a tail, propellers. By Tobias.
// Plain numbers only (no three.js), nothing is made after the constructor. A thing hangs from its joint like a pendulum: it wants to where down is, stays behind when its toy sets off, flies on when it stops, streams back when it runs
// and up when it falls. Angles: x > 0 = the lower end comes to the front, z > 0 = it goes to the toy's right. Asked to move by puppet.js: shift, turn, hit, then update once per picture.
const {sin,cos,abs,min,max,exp,sqrt,ceil,atan2,random}=Math,cl=(v,a,b)=>v<a?a:v>b?b:v;
/** k = how much it hurries back, c = how soon it calms down, go = how far a start or a stop throws it, air = how far 10 m/s of running press it back, up = how far it rises in a fall (m/s 10), side = furthest to a side, x = furthest back and furthest forward, back = it hangs behind (turning throws it the other way). */
export const KIND={
 cape:{k:42,c:3.1,go:1.15,air:-.85,up:-.95,side:.55,x:[-1.5,.02],back:1},cape2:{k:55,c:2.6,go:1.5,air:-.35,up:-.7,side:.5,x:[-1.1,.5],back:1},
 scarf:{k:60,c:2.6,go:1.35,air:.28,up:1.15,side:1.1,x:[-.03,2.1]},scarf2:{k:48,c:2.3,go:1.55,air:.35,up:1.3,side:1.2,x:[-.03,2.2]},tie:{k:70,c:2.4,go:1.5,air:.3,up:1.5,side:1,x:[-.02,2.4]},medal:{k:85,c:1.9,go:1.35,air:.12,up:.9,side:.9,x:[-.02,1.6]},whistle:{k:110,c:1.7,go:1.6,air:.12,up:1,side:1.1,x:[-.02,1.8]},
 yarn:{k:60,c:1.5,go:1.6,air:-.35,up:-.5,side:1.3,x:[-1.2,1.2],out:1},strap:{k:75,c:2.1,go:1.5,air:.2,up:1.1,side:1.1,x:[-.02,1.9]},belt:{k:70,c:2.2,go:1.4,air:.15,up:.9,side:1,x:[-.02,1.5]},
 skirt:{k:95,c:3.4,go:.6,air:-.1,up:0,side:.42,x:[-.42,.42],bell:1}};
/** Whoever follows another bone: k, c, and how much of its turn it adds on top. */
const TIP={ear:{k:75,c:3.1,go:.5,m:1.15,lim:1.35},tail:{k:58,c:2.7,go:.55,m:1.0,lim:1.2}};
export class Loose{
 /** things = [{name: part of the rig, kind, len: metres}], tips = [{name, of: the bone it follows, kind:'ear'|'tail'}], spin = 'y' | 'z' | '' */
 constructor(things=[],tips=[],spin=''){this.T=things.map(t=>({name:t.name,K:KIND[t.kind]||KIND.tie,g:cl(.3/max(.12,t.len||.3),.7,1.7)*(.92+random()*.16),s:t.side||0,x:0,z:0,u:0,w:0}));this.F=tips.map(t=>({name:t.name,of:t.of,K:TIP[t.kind],x:0,z:0,y:0,u:0,w:0,v:0,px:0,pz:0,py:0,on:0}));this.spin=spin;this.a=random()*6;this.rate=0;this.flare=0;this.fv=0;this.whirl=0;this.any=this.T.length+this.F.length+(spin?1:0)}
 /** The toy's own speed changed by this much (m/s, own frame: x right, z back). */
 shift(dx,dy,dz){if(!this.any)return;dx=cl(dx,-9,9);dy=cl(dy,-14,14);dz=cl(dz,-9,9);for(const t of this.T){const K=t.K,g=K.go*t.g;t.u+=(dz+(K.back?-1:1)*max(0,dy)*.42)*g;t.w-=(dx-(dy>2?(random()-.5)*dy*.5:0))*g}for(const t of this.F){t.u+=(dz*.55-dy*.35)*t.K.go;t.w-=dx*.5*t.K.go}if(dy>2)this.fv+=dy*.32;this.rate+=(abs(dx)+abs(dy)+abs(dz))*.5}
 /** It turned by dy radians: what hangs in front stays behind the other way round than what hangs at the back. A skirt opens. */
 turn(dy){if(!this.any)return;dy=cl(dy,-.5,.5);for(const t of this.T)t.w+=(t.K.back?-1:1)*dy*7*t.K.go*(t.K.bell?0:1);for(const t of this.F)t.v-=dy*4*t.K.go;this.whirl+=abs(dy);this.rate+=abs(dy)*4}
 /** Pushed toward (x,z) by so much damage. */
 hit(x,z,dmg){const k=1.6+min(1,dmg/45)*4.5;this.shift(x*k,k*.5,z*k)}
 /** down = where the floor is, in the frame of the chest (unit x,y,z). fw, rt = running speed forward and to the right, vy = up. */
 update(dt,gx,gy,gz,fw=0,rt=0,vy=0){if(!this.any||!(dt>0))return;const n=min(4,ceil(dt/.0125)),h=min(dt,.05)/n,run=fw*abs(fw)/(fw*fw+55),siderun=rt*abs(rt)/(rt*rt+70),fall=vy<0?min(1.6,-vy/10):-min(.5,vy/20),l=max(.25,sqrt(gx*gx+gy*gy+gz*gz)),hx=atan2(-gz,max(.12,-gy/l)),hz=atan2(gx,max(.12,-gy/l));
  for(const t of this.T){const K=t.K,X=cl(hx+run*K.air*1.25+fall*K.up*1.0,K.x[0]-.2,K.x[1]+.2),Z=cl(hz-siderun*.5+(K.out?max(0,fall)*.8:0),-K.side,K.side),k=K.k*t.g;let{x,z,u,w}=t;for(let i=0;i<n;i++){u+=((X-x)*k-u*K.c)*h;w+=((Z-z)*k-w*K.c)*h;x+=u*h;z+=w*h;
    // where the body is in the way it bounces off
    if(x<K.x[0]){x=K.x[0];if(u<0)u*=-.35}else if(x>K.x[1]){x=K.x[1];if(u>0)u*=-.35}if(z<-K.side){z=-K.side;if(w<0)w*=-.35}else if(z>K.side){z=K.side;if(w>0)w*=-.35}}t.x=x;t.z=K.out&&z<-.04?-.04:z;t.u=u;t.w=w}
  const open=min(1.1,max(0,fall)*.75+min(.5,this.whirl/dt*.045)+abs(run)*.16);this.whirl=0;for(let i=0;i<n;i++){this.fv+=((open-this.flare)*90-this.fv*5.5)*h;this.flare=cl(this.flare+this.fv*h,-.12,1.25)}
  this.rate*=exp(-.8*dt);this.a=(this.a+(1.2+abs(fw)*1.7+max(0,-vy)*2.6+min(30,this.rate))*dt)%6.2832;this.n=n;this.h=h}
 /** Hand it on to the bones. After everything else has turned ears and tail. */
 apply(p,rest){if(!this.any)return;for(const t of this.T){const o=p[t.name];if(!o)continue;o.rotation.x=t.x;o.rotation.z=t.z;if(t.K.bell){const f=this.flare;o.scale.set(1+f*.75,max(.3,1-f*.62),1+f*.75)}}
  const n=this.n||1,h=this.h||0;for(const t of this.F){const o=p[t.name],b=p[t.of];if(!o||!b)continue;const r=rest[t.of].r,X=(b.rotation.x-r.x)*t.K.m,Y=(b.rotation.y-r.y)*t.K.m,Z=(b.rotation.z-r.z)*t.K.m,{k,c,lim}=t.K;
   // the tip comes after its root: when the root jerks one way it bends the other way first
   if(t.on&&h){const q=.55/h/n;t.u-=cl((X-t.px)*q*.12,-6,6);t.w-=cl((Z-t.pz)*q*.12,-6,6);t.v-=cl((Y-t.py)*q*.12,-6,6)}t.on=1;t.px=X;t.pz=Z;t.py=Y;for(let i=0;i<n;i++){t.u+=((X-t.x)*k-t.u*c)*h;t.w+=((Z-t.z)*k-t.w*c)*h;t.v+=((Y-t.y)*k-t.v*c)*h;t.x=cl(t.x+t.u*h,-lim,lim);t.z=cl(t.z+t.w*h,-lim,lim);t.y=cl(t.y+t.v*h,-lim,lim)}o.rotation.set(t.x,t.y,t.z)}
  if(this.spin&&p.spin)p.spin.rotation[this.spin]=this.a}
 calm(){for(const t of this.T)t.x=t.z=t.u=t.w=0;for(const t of this.F)t.x=t.y=t.z=t.u=t.v=t.w=t.on=0;this.flare=this.fv=this.rate=0}
}
