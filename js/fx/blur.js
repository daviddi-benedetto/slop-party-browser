// Depth of field, one lens for the whole game: beyond the map's edge, behind the menu and podium toys, behind the cards, the near end of your gun, outside a scope.
// FAR LAYER, at half size: every spot collects a round disc of what is blurred around it. Two passes share the work: rings of 25 / 49 / 81 samples, then a small ring that melts the gaps between those,
//   which together equal 225 / 441 / 729 samples, all at fixed places, so there is no grain and nothing swims while you turn. Sharp things count nothing in it: behind their outline the background simply goes on.
// IN BETWEEN: the first few dots of blur are made from the full-size picture with a disc that grows from zero. Nothing is ever laid half sharp over half blurred, so no double edges and no step.
// NEAR LAYER: your gun. Its close end melts over what is behind it, and what is behind it shows through its rim.
// DISCS: a small bright thing in the blurred part opens into a round coin of light with a clean, slightly brighter edge. Two sources, both drawn as real round shapes onto the far layer (a sharp thing in front cuts them off, its outline stays clean):
//   what the picture itself holds (lamps, windows, glints): a coarse grid collects what is far brighter than its surroundings; every dot is shared between neighbouring cells by distance, so nothing jumps when you turn;
//   lights placed far outside the arena (fx/sky.js distantLights, the menu's own in ui/stage.js), which exist only through this lens.
// Everything happens in real light before glow and film curve.
import * as THREE from 'three';
import {G} from '../game/state.js';import {clamp,smooth,OLD} from '../util.js';import {distantLights,GRAIN} from './sky.js';
const RES=256,PAD=14,IN=4,SPAN=17,CLOSE=3.5;                    // outline map: texels, metres round the arena, metres stored inside / in total, gaps up to 7 m wide count as arena
const MAX=.036,RINGS={medium:2,high:3,ultra:4};                 // widest blur radius (share of the picture's width: 69 px at 1080p), rings of 8, 16, 24, 32 samples round the middle one
const EDGE=.026,COIN=.019,GRID={medium:48,high:96,ultra:96};     // beyond the arena: the blur, the widest coin of light there; cells across the picture in which bright spots are looked for
const CARDS=.024,PODIUM=.034,MENU=.032,SCOPE=.014,GUN=7;         // how wide it gets: behind the cards, behind the winners, in the menu, outside a scope (shares of the width), the close end of the gun (px at 1080p)
const EASE=.25;

/** Squared distance (in cells) to the nearest cell where on(i) is true: Felzenszwalb's two sweeps. */
function edt(on,n){const INF=1e9,d=new Float32Array(n*n),f=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1);for(let i=0;i<n*n;i++)d[i]=on(i)?0:INF;
 for(let ax=0;ax<2;ax++)for(let l=0;l<n;l++){const at=q=>ax?l*n+q:q*n+l;for(let q=0;q<n;q++)f[q]=d[at(q)];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
  for(let q=1;q<n;q++){let s;for(;;){const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*(q-p));if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=INF}
  k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[at(q)]=(q-v[k])**2+f[v[k]]}}return d}
/** Signed distance to the outline of the playable area (metres, negative inside), as a small texture over world x / z. level.sharp = [[x0,z0,x1,z1], …]: places nobody walks that stay sharp all the same (the stands with the crowd). */
export function bakeOutline(nav,level,area){const P=[];
 if(nav?.sn?.length){for(let s=0;s<nav.sn.length;s++)if(nav.sn[s]>=0)P.push(nav._x(s),nav._z(s))}            // every 25 cm of floor somebody can reach
 for(const p of[...level?.spawns||[],...level?.pads||[],...level?.shrines||[],...level?.healths||[]])P.push(p.x,p.z);
 const keep=(level?.sharp||[]).filter(q=>q?.length>3).map(q=>[Math.min(q[0],q[2]),Math.min(q[1],q[3]),Math.max(q[0],q[2]),Math.max(q[1],q[3])]);
 if(P.length<200&&area)for(let x=area.min.x+7;x<area.max.x-7;x+=.3)for(let z=area.min.z+7;z<area.max.z-7;z+=.3)P.push(x,z);
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+1]);z1=Math.max(z1,P[i+1])}for(const q of keep){x0=Math.min(x0,q[0]);z0=Math.min(z0,q[1]);x1=Math.max(x1,q[2]);z1=Math.max(z1,q[3])}
 const S=Math.max(x1-x0,z1-z0)+PAD*2,cx=(x0+x1)/2-S/2,cz=(z0+z1)/2-S/2,c=S/RES,n=RES,on=new Uint8Array(n*n);
 for(let i=0;i<P.length;i+=2){const a=(P[i]-cx)/c|0,b=(P[i+1]-cz)/c|0;for(let y=b-1;y<=b+1;y++)for(let x=a-1;x<=a+1;x++)if(x>=0&&y>=0&&x<n&&y<n)on[y*n+x]=1}
 const grow=edt(i=>on[i],n),R=(CLOSE/c)**2,out=new Uint8Array(n*n),q=[0];out[0]=1;                                 // grow, flood from the corner: whatever the flood cannot reach is a hole, so inside
 while(q.length){const i=q.pop(),x=i%n,y=i/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,w=y+b,j=w*n+u;if(u<0||w<0||u>=n||w>=n||out[j]||grow[j]<=R)continue;out[j]=1;q.push(j)}}
 const back=edt(i=>out[i],n),lim=((CLOSE-.35)/c)**2,room=new Uint8Array(n*n);for(let i=0;i<n*n;i++){const x=cx+(i%n+.5)*c,z=cz+((i/n|0)+.5)*c;room[i]=(!out[i]&&back[i]>lim)||keep.some(q=>x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3])?1:0}
 const ins=i=>room[i],dO=edt(ins,n),dI=edt(i=>!ins(i),n),px=new Uint8Array(n*n);      // shrink back, but leave the thickness of a wall
 for(let i=0;i<n*n;i++)px[i]=clamp(((ins(i)?.5-Math.sqrt(dI[i]):Math.sqrt(dO[i])-.5)*c+IN)/SPAN,0,1)*255;
 const t=new THREE.DataTexture(px,n,n,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return{tex:t,rect:new THREE.Vector4(cx,cz,1/S,1/S),px}}

const VERT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
/** coc(): how blurred the thing at this spot is, 0..1 of the widest radius. Every ramp starts and ends flat, so you never see where it begins. */
export const COC_FN=` float viewZ(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
 float coc(vec2 p,float d){float z=viewZ(d),k=uW.y;vec3 ray=uF+(p.x*2.-1.)*uR+(p.y*2.-1.)*uU,w=uCam+ray*z;
  if(uW.x>0.){float o=d>=.999999?.42-.19*smoothstep(.08,.5,ray.y/length(ray)):smoothstep(.0,1.,(texture2D(tM,(w.xz-uRect.xy)*uRect.zw).r*${SPAN}.-${IN}.8)/11.)*(1.-.58*smoothstep(50.,130.,z));k=max(k,uW.x*${(EDGE/MAX).toFixed(3)}*o);}      // sharp up to 1 m outside, full 12 m out, then hills and mountains (70 m and more) get more than half of it back and keep their outline. The sky behind them melts just as much (more, and it would eat them); high up the clouds keep their shape
  if(uW.z>0.){float o=max((z-uFocus.x)*uFocus.y,uStand.w*(length(w.xz-uStand.xy)-uStand.z));k=max(k,uW.z*uFocus.z*smoothstep(0.,1.,o));}
  if(uW.w>0.){vec2 q=(p-.5)*vec2(uLens.x,1.);k=max(k,uW.w*uLens.z*smoothstep(uLens.y,uLens.y+.12,length(q)));}
  return z<.42&&uW.y<=0.?0.:k;}
`;
const COC=`uniform highp sampler2D tD;uniform sampler2D tM;uniform vec4 uRect;uniform vec3 uCam,uF,uR,uU;uniform vec2 uNF;uniform vec4 uW;uniform vec3 uFocus;uniform vec4 uStand;uniform vec3 uLens;
`+COC_FN;
/** Where the engine's haze pass came before, it has left the blur of every dot in the picture's fourth channel (here depth and place are at hand anyway). Your own gun, which is blurred by its distance: minus (blur in 30 steps + distance as the fraction). So the last pass needs no depth picture and may draw where that depth is in use. */
export const PACK=`float pack(vec2 p,float d,float gun){float k=coc(p,d),z=viewZ(d);return gun>0.&&z<.42?-(floor(min(k,1.)*30.+.5)+.01+z/.42*.98):k;}
`;
const READY=`float blurOf(float a){return a<0.?floor(-a)/30.:a;}float gunZ(float a){return a<0.?(fract(-a)-.01)*.42/.98:1.;}
`;
/** THE SHORT WAY (?old=dof: the long one, which wrote the full-size picture twice more). Haze and lens are one step: a sharp dot is only read and hazed, a far dot takes the finished far layer (hazed already) and skips its own haze, the few dots in between make their own small disc. The far layer is a third of the size, two rings instead of three. Nothing is kept in the picture's fourth channel. */
export const NEW=!OLD('dof'),THIRD=3,SOFTGUN=false,      // SOFTGUN: your gun's close end melts (NEAR LAYER above). It has been sharp on the screen since the morning of Dec 31, because the last pass before cut off the negative numbers that carried its distance; true brings the melting back for one small pass and 16 looks per dot of its rim
 JOIN=()=>!NEW?'':kernel('kS',spiral(10,.7))+(SOFTGUN?kernel('kN',spiral(16,.2)):'')+`uniform sampler2D tFar,tN;uniform vec2 uStep;uniform float uWide;vec2 dG;
  vec3 melt(vec3 c,vec2 u,float r){float R=min(r,5.);vec4 s=vec4(c,1.);for(int i=0;i<10;i++){vec2 p=u+kS[i].xy*R*uStep;float q=clamp(coc(p,readDepth(p))*uWide-kS[i].z*R+1.,0.,1.);if(q>0.)s+=vec4(texture2D(inputBuffer,p).rgb*q,q);}return s.rgb/s.a;}
`+(!SOFTGUN?'':`  vec3 nearGun(vec3 c,vec2 u,float z,float R){bool gun=z<uGun.w;vec4 g=vec4(0.),b=vec4(0.);if(gun)g=vec4(c,1.);
   for(int i=0;i<16;i++){vec2 p=u+kN[i].xy*R*uStep;float e=viewZ(readDepth(p));vec3 q=texture2D(inputBuffer,p).rgb;
    if(e<uGun.w){float w=clamp(clamp((uGun.z-e)/(uGun.z-uGun.y),0.,1.)*uGun.x-kN[i].z*R+1.,0.,1.);g+=vec4(q*w,w);}else b+=vec4(q,1.);}
   if(g.a<=0.)return c;float A=g.a/(g.a+b.a);vec3 back=gun?(b.a>0.?b.rgb/b.a:g.rgb/g.a):c;return mix(c,mix(back,g.rgb/g.a,A),smoothstep(.35,1.2,R));}
`),
 /** The haze effect's own picture function is called airImage then, and this one stands around it. */
 AROUND=!NEW?'':`
  void mainImage(const in vec4 src,const in vec2 uv,const in float depth,out vec4 o){dG=vec2(dFdx(depth),dFdy(depth))*(1./cameraFar-1./cameraNear);float r=uReady>0.?coc(uv,depth)*uWide:0.,m=smoothstep(2.5,5.,r);vec4 i=src,b=vec4(0.);
   if(m>0.){b=texture2D(tFar,uv);if(b.a<=.0005)m=0.;}if(r>.4&&m<1.)i.rgb=melt(i.rgb,uv,r);
   if(m<1.)airImage(i,uv,depth,o);else o=i;if(m>0.){vec3 x=b.rgb/b.a;${GRAIN('x')}o.rgb=mix(o.rgb,x,m);}
   ${SOFTGUN?'if(uReady>0.&&uGun.x>0.){float R=texture2D(tN,uv).r;if(R>.35)o.rgb=nearGun(o.rgb,uv,viewZ(depth),R);}':''}o.a=1.;}`;
/** Places on concentric rings: 8 on the first, 16 on the second, ... Each stands for the same area, so the disc is even; every other ring is turned by half a step. */
const rings=n=>{const o=[];for(let i=1;i<=n;i++)for(let j=0;j<8*i;j++){const a=(j+(i&1?.5:0))/(8*i)*Math.PI*2,r=i/(n+.5);o.push(`vec3(${(Math.cos(a)*r).toFixed(5)},${(Math.sin(a)*r).toFixed(5)},${r.toFixed(5)})`)}return o},
 kernel=(name,L)=>`const vec3 ${name}[${L.length}]=vec3[${L.length}](${L.join()});`,
 spiral=(n,p=0)=>Array.from({length:n},(_,i)=>{const r=Math.sqrt((i+.5)/n),a=i*2.39996323+p;return`vec3(${(Math.cos(a)*r).toFixed(5)},${(Math.sin(a)*r).toFixed(5)},${r.toFixed(5)})`});
const pass=(frag,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});

/** Lights that only the lens sees, ready to draw: [x,y,z, r,g,b, strength, twinkle 0..1, 1 = hangs in the air round the camera (x y z = direction)] per light. */
function lampMesh(L,mat){const n=L.length,g=new THREE.InstancedBufferGeometry(),A=new Float32Array(n*4),B=new Float32Array(n*4);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 L.forEach((l,i)=>{A.set([l[0],l[1],l[2],(l[7]||0)*.98+(l[8]?2:0)],i*4);B.set([l[3],l[4],l[5],l[6]],i*4)});g.setAttribute('aP',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('aC',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;const m=new THREE.Mesh(g,mat);m.frustumCulled=false;return m}
/** One coin: even inside, a clean edge, the last sixth of the way a little brighter. It lies on the far layer only as far as that is blurred (blending by the layer's own a), so sharp things stay in front. */
const COIN_F=`varying vec2 q;varying vec4 c;varying float e;void main(){float r=length(q),a=smoothstep(1.+e,1.-e,r);if(a<=0.)discard;gl_FragColor=vec4(c.rgb*a*(.94+.2*smoothstep(.74,.95,r)),a*c.a);}`,
 coin=(vertexShader,uniforms)=>new THREE.ShaderMaterial({vertexShader,fragmentShader:COIN_F,uniforms,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}),
 PUT=`varying vec2 q;varying vec4 c;varying float e;uniform vec2 uPx;uniform float uR0;
 void put(vec2 at,float R,vec4 col){e=1.1/max(R,1.);q=position.xy*(1.+e*1.5);c=col;gl_Position=vec4((at+q*R*uPx)*2.-1.,0.,1.);}
 void none(){q=vec2(0.);c=vec4(0.);e=1.;gl_Position=vec4(2.,2.,2.,1.);}`;

export class Blur{
 constructor(){const v=(x)=>({value:x}),V3=()=>v(new THREE.Vector3()),V4=()=>v(new THREE.Vector4());
  this.w={edge:0,all:0,focus:0,lens:0,gun:0};this.scene=new THREE.Scene();this.cam=new THREE.Camera();this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);
  const U=this.u={tD:v(null),tM:v(null),uRect:V4(),uCam:V3(),uF:V3(),uR:V3(),uU:V3(),uNF:v(new THREE.Vector2(.03,900)),uW:V4(),uFocus:V3(),uStand:V4(),uLens:V3(),tC:v(null),tH:v(null),tN:v(null),uPx:v(new THREE.Vector2()),uR0:v(10),uGun:V4(),tG:v(null),uCell:V4(),uVP:v(new THREE.Matrix4()),uTime:v(0),uCoin:v(1),uBare:v(1),uFine:v(1),tFar:v(null),uStep:v(new THREE.Vector2()),uWide:v(0),cameraNear:v(.03),cameraFar:v(900)};
  // 1. half size: colour times blur in rgb, blur in a. Averaging that (mip levels too) gives the right colour of the blurred things alone. Lamps (brighter than any sunlit wall) get their real strength back, the more the wider they open.
  const down=k=>pass((k?READY:COC)+`varying vec2 u;uniform sampler2D tC;uniform vec2 uPx;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 p=u+(vec2(i&1,i>>1)-.5)*uPx;${k?'vec4 q=texture2D(tC,p);float k=blurOf(q.a);vec3 c=min(q.rgb,vec3(24.));':'float k=coc(p,texture2D(tD,p).r);vec3 c=min(texture2D(tC,p).rgb,vec3(24.));'}if(!(c.r+c.g+c.b<1e5))c=vec3(0.);
    c*=1.+3.*k*smoothstep(1.5,4.,max(c.r,max(c.g,c.b)));s+=vec4(c*k,k);}gl_FragColor=s*.25;}`,U);this.down=down(1);this.down0=down(0);
  // 2. the big disc. How wide: the most blurred of this dot and its neighbours, or a thin sharper line would run round every sharp thing. A sample counts only if its own disc reaches this far.
  this.gathers={};for(const n of[2,3,4])this.gathers[n]=pass(kernel('K',rings(n))+`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;
   void main(){vec4 c=texture2D(tH,u);if(c.a<.004&&textureLod(tH,u,1.5).a<.001){gl_FragColor=vec4(0.);return;}
    float k=max(c.a,max(max(texture2D(tH,u+uPx*vec2(1.5,.5)).a,texture2D(tH,u+uPx*vec2(-1.5,-.5)).a),max(texture2D(tH,u+uPx*vec2(-.5,1.5)).a,texture2D(tH,u+uPx*vec2(.5,-1.5)).a)));if(k<.004){gl_FragColor=vec4(0.);return;}
    float R=k*uR0,lod=clamp(log2(R/${(n+.5).toFixed(1)}*.55),0.,4.),soft=1./max(1.,R*.2);vec4 s=c;
    for(int i=0;i<${rings(n).length};i++){vec4 q=textureLod(tH,u+K[i].xy*R*uPx,lod);s+=q*clamp((q.a*uR0-K[i].z*R)*soft+1.,0.,1.);}
    gl_FragColor=s.a>.0005?vec4(s.rgb/s.a*k,k):vec4(0.);}`,U);
  // 3. the small ring that fills the gaps between the samples of the big one
  this.fills={};for(const n of[2,3,4])this.fills[n]=pass(kernel('K',spiral(8,.4))+`uniform sampler2D tH;uniform vec2 uPx;uniform float uR0;varying vec2 u;void main(){vec4 c=texture2D(tH,u);if(c.a<.004){gl_FragColor=vec4(0.);return;}
    float r=max(.8,c.a*uR0*${(.78/(n+.5)).toFixed(4)});vec4 s=c;for(int i=0;i<8;i++)s+=texture2D(tH,u+K[i].xy*r*uPx);gl_FragColor=vec4(s.rgb/max(s.a,.0001)*c.a,c.a);}`,U);
  // 3b. bright spots of the picture: per cell where they are (middle of weight, from the cell's own middle) and how much light they hold (dots times strength). By day snow and white walls in the sun are no lamps, and neither are the bright rims of the clouds: up there only the sun counts
  //   Every spot of the 8 times finer grid belongs to four cells, so it is judged once (seek) and then added up along the rows (row) and the columns (find): the same sum as looking at 256 places per cell, for an eighth of the work.
  this.seek=pass(`uniform sampler2D tH;uniform highp sampler2D tD;uniform float uBare,uFine;uniform vec4 uCell;varying vec2 u;void main(){float o=0.;vec4 h=textureLod(tH,u,uCell.z);if(h.a>=.06){
    vec4 m=textureLod(tH,u,uCell.z+3.6);float l=max(h.r,max(h.g,h.b))/h.a,n=max(m.r,max(m.g,m.b))/max(m.a,.02),x=max(0.,l-max(mix(3.4,1.25*uFine*sqrt(uFine),uBare),1.45*n));if(uBare<1.&&x>0.&&textureLod(tD,u,0.).r>=.999999)x=mix(max(0.,l-6.),x,uBare);o=min(x,30.)*smoothstep(.06,.25,h.a);}
    gl_FragColor=vec4(o,0.,0.,1.);}`,U);
  const add=(at,sum,N=16)=>pass(`uniform highp sampler2D tG;uniform vec4 uCell;void main(){ivec2 p=ivec2(gl_FragCoord.xy),n=textureSize(tG,0)-1;vec3 s=vec3(0.);for(int i=0;i<${N};i++){float o=(float(i)+.5)/${N/2}.-1.,w=1.-abs(o);${at}}gl_FragColor=vec4(s${sum},1.);}`,U);
  this.row=add('float v=texelFetch(tG,ivec2(clamp(p.x*8-4+i,0,n.x),p.y),0).r*w;s+=vec3(o*v,0.,v);','');
  this.find=add('vec3 v=texelFetch(tG,ivec2(p.x,clamp(p.y*8-4+i,0,n.y)),0).rgb*w;s+=vec3(v.x,o*v.z,v.z);','*uCell.w');
  if(NEW){this.row6=add('float v=texelFetch(tG,ivec2(clamp(p.x*6-3+i,0,n.x),p.y),0).r*w;s+=vec3(o*v,0.,v);','',12);this.find6=add('vec3 v=texelFetch(tG,ivec2(p.x,clamp(p.y*6-3+i,0,n.y)),0).rgb*w;s+=vec3(v.x,o*v.z,v.z);','*uCell.w',12)}
  this.spot=new THREE.Mesh(new THREE.InstancedBufferGeometry(),coin(`uniform sampler2D tG,tH;uniform vec4 uCell;uniform float uCoin,uFine;${PUT}
   void main(){ivec2 n=ivec2(uCell.xy),i=ivec2(gl_InstanceID%n.x,gl_InstanceID/n.x);vec3 g=texelFetch(tG,i,0).rgb;if(g.z<.02){none();return;}vec2 at=(vec2(i)+.5+g.xy/g.z)/uCell.xy;vec4 h=textureLod(tH,at,uCell.z);float R=min(h.a*uR0,uCoin);if(R<3.*uFine){none();return;}
    float x=g.z*26./(R*R),b=x*x/(.02+x)/(1.+.62*x);if(b<.015){none();return;}vec3 k=h.rgb/max(max(h.r,max(h.g,h.b)),.0001);put(at,R,vec4(k*k*b,min(.45,b*.4)));}`,U));this.spot.frustumCulled=false;{const g=this.spot.geometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3])}
  // 3c. the lights far away. Hidden by blurred things in front of them (looked up at eight places inside the coin); sharp things cut them off dot by dot. By day a light also needs a hill, a tree or a house behind it: before open sky it fades away. Far lamps open as wide as near ones, although the hills behind them stay clearer
  this.lampM=coin(COC+`attribute vec4 aP,aC;uniform mat4 uVP;uniform float uTime,uCoin,uBare,uFine;${PUT}
   void main(){bool air=aP.w>1.5;float tw=air?aP.w-2.:aP.w,ph=fract(aP.x*7.31+aP.z*3.17+aP.y*1.7)*6.283,on=1.;vec3 w=air?uCam+aP.xyz*20.:aP.xyz;vec4 s=uVP*vec4(w,1.);float z=s.w;vec2 at=s.xy/max(z,.001)*.5+.5;if(z<1.||abs(at.x-.5)>.6||abs(at.y-.5)>.65){none();return;}
    float k;if(air){k=max(uW.y,uW.z*uFocus.z);on=smoothstep(.12,.4,k);}else{float d=uNF.y*(z-uNF.x)/(z*(uNF.y-uNF.x));k=coc(at,min(d,.99999))/(1.-.58*smoothstep(50.,130.,z));}
    float R=min(k*uR0,uCoin);if(R<2.5*uFine||on<=0.){none();return;}
    if(!air){float a=0.,n=0.,sky=0.;for(int i=0;i<8;i++){float t=float(i)*2.4,g=sqrt((float(i)+.5)/8.)*.75;vec2 p=clamp(at+vec2(cos(t),sin(t))*g*R*uPx,.001,.999);float d=texture2D(tD,p).r;if(coc(p,d)<.12)continue;n+=1.;if(d>=.999999)sky+=1.;else a+=viewZ(d)>z*.9?1.:0.;}if(n>0.)on*=(a+sky*uBare)/n;}
    float b=aC.a*on*mix(1.,tw>.8?pow(.5+.5*sin(uTime*(.5+ph*.13)+ph*9.),5.)*1.5:.8+.2*sin(uTime*(.7+ph*.2)+ph*5.),tw>0.?1.:0.);if(b<.01){none();return;}put(at,R,vec4(aC.rgb*b,min(.5,b*.4)));}`,U);
  // 4. a quarter-size map of the gun: how far its blur reaches here (dots of the full picture), also a little outside its outline
  this.near=pass(kernel('K',[...rings(1).map((_,i)=>{const a=i*Math.PI/4;return`vec3(${(Math.cos(a)*.95).toFixed(4)},${(Math.sin(a)*.95).toFixed(4)},0.)`}),...[0,1,2,3].map(i=>{const a=i*Math.PI/2+.39;return`vec3(${(Math.cos(a)*.5).toFixed(4)},${(Math.sin(a)*.5).toFixed(4)},0.)`})])+COC+`varying vec2 u;uniform vec2 uPx;uniform vec4 uGun;
   float g(vec2 p){float z=viewZ(texture2D(tD,p).r);return z<uGun.w?clamp((uGun.z-z)/(uGun.z-uGun.y),0.,1.)+.001:0.;}
   void main(){float a=g(u),s=a,n=a>0.?1.:0.;for(int i=0;i<12;i++){a=g(u+K[i].xy*(uGun.x+1.)*uPx);s+=a;n+=a>0.?1.:0.;}gl_FragColor=vec4(n>0.?s/n*uGun.x:0.);}`,U);
  // 5. put together at full size
  const mix=k=>pass(kernel('S',spiral(10,.7))+kernel('N',spiral(16,.2))+(k?READY:COC)+`varying vec2 u;uniform sampler2D tC,tH,tN;uniform vec2 uPx;uniform float uR0;uniform vec4 uGun;
   void main(){vec4 q0=texture2D(tC,u);vec3 c=q0.rgb;${k?'vec2 sz=vec2(textureSize(tC,0));float z=gunZ(q0.a);':'float d=texture2D(tD,u).r,z=viewZ(d);'}bool gun=z<uGun.w;
    float r=${k?'blurOf(q0.a)':'coc(u,d)'}*uR0*2.;                                                        // radius in full-size dots
    if(r>.4){float m=smoothstep(2.5,5.,r);vec3 a=c;
     if(m<1.){float R=min(r,5.);vec4 s=vec4(c,1.);for(int i=0;i<10;i++){vec2 p=u+S[i].xy*R*uPx;vec4 t=texture2D(tC,p);float q=clamp(${k?'blurOf(texelFetch(tC,ivec2(clamp(p,0.,.99999)*sz),0).a)':'coc(p,texture2D(tD,p).r)'}*uR0*2.-S[i].z*R+1.,0.,1.);s+=vec4(t.rgb*q,q);}a=s.rgb/s.a;}
     vec4 b=texture2D(tH,u);c=b.a>.0005?mix(a,b.rgb/b.a,m):a;}
    if(uGun.x>0.){float R=texture2D(tN,u).r;if(R>.35){vec4 g=vec4(0.),b=vec4(0.);if(gun)g=vec4(c,1.);
      for(int i=0;i<16;i++){vec2 p=u+N[i].xy*R*uPx;float e=${k?'gunZ(texelFetch(tC,ivec2(clamp(p,0.,.99999)*sz),0).a)':'viewZ(texture2D(tD,p).r)'};vec3 q=texture2D(tC,p).rgb;
       if(e<uGun.w){float w=clamp(clamp((uGun.z-e)/(uGun.z-uGun.y),0.,1.)*uGun.x-N[i].z*R+1.,0.,1.);g+=vec4(q*w,w);}else b+=vec4(q,1.);}
      if(g.a>0.){float A=g.a/(g.a+b.a);vec3 back=gun?(b.a>0.?b.rgb/b.a:g.rgb/g.a):c;c=mix(c,mix(back,g.rgb/g.a,A),smoothstep(.35,1.2,R));}}}
    ${k?GRAIN('c'):''}gl_FragColor=vec4(c,1.);}`,U);this.mix=mix(1);this.mix0=mix(0);
  this.copy=pass('uniform sampler2D tC;varying vec2 u;void main(){gl_FragColor=texture2D(tC,u);}',U);
  const o={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.ClampToEdgeWrapping};
  this.h0=new THREE.WebGLRenderTarget(4,4,{...o,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.h1=new THREE.WebGLRenderTarget(4,4,o);this.h2=new THREE.WebGLRenderTarget(4,4,o);this.n0=new THREE.WebGLRenderTarget(4,4,{...o,format:THREE.RedFormat});{const t=(f=THREE.RGBAFormat)=>new THREE.WebGLRenderTarget(4,4,{...o,format:f,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.g0=t();this.g1=t(THREE.RedFormat);this.g2=t()}this.coins=new THREE.Scene()}
 /** The first step of the short way: nine dots of the picture to one of the far layer, with their haze already on (contact shadows come straight from their small map: uDim). air = the haze effect's shader, so both do the same sums. */
 hazy(air,uniforms){this.down3=pass(`uniform sampler2D tC;uniform highp sampler2D tD;uniform float cameraNear,cameraFar;uniform vec4 uDim;varying vec2 u;
#define inputBuffer tC
  float readDepth(vec2 p){return texture2D(tD,p).r;}float getViewZ(float d){return cameraNear*cameraFar/((cameraFar-cameraNear)*d-cameraFar);}
`+air+`
  void main(){ivec2 n=textureSize(tC,0),c=ivec2(u*vec2(n));vec4 land=vec4(0.),sky=vec4(0.);float far=0.;for(int i=0;i<9;i++){ivec2 q=clamp(c+ivec2(i%3,i/3)-1,ivec2(0),n-1);float d=texelFetch(tD,q,0).r,k=coc((vec2(q)+.5)/vec2(n),d);if(k<=0.)continue;
    vec3 x=min(texelFetch(tC,q,0).rgb,vec3(24.));if(!(x.r+x.g+x.b<1e5))x=vec3(0.);x*=1.+3.*k*smoothstep(1.5,4.,max(x.r,max(x.g,x.b)));if(d>=.9999999)sky+=vec4(x*k,k);else{land+=vec4(x*k,k);far+=d*k;}}
   if(land.a>0.){vec4 o;dG=vec2(0.);airImage(vec4(uDim.w>0.?land.rgb/land.a*mix(uDim.rgb,vec3(1.),pow(texture2D(tShade,u).r,uDim.w)):land.rgb/land.a,1.),u,min(far/land.a,.9999998),o);land.rgb=o.rgb*land.a;}gl_FragColor=(land+sky)/9.;}`,{...this.u,...Object.fromEntries(uniforms),uDim:uniforms.get('uShade'),uShade:{value:new THREE.Vector4()}})}
 /** The short way: far layer and gun map only. The haze effect puts them into the picture (AROUND). src = the picture as drawn. */
 far3(r,src,depth,tier,lamps=this.far,full=src){/* full: the far layer keeps the size it has for this picture, even when src is a smaller one */const W=src.width,H=src.height,w=Math.max(2,Math.round(full.width/THIRD)),h=Math.max(2,Math.round(full.height/THIRD)),U=this.u,ac=r.autoClear,n=tier==='ultra'?3:2,W4=U.uW.value;if(this.h0.width!==w||this.h0.height!==h){for(const t of[this.h0,this.h1,this.h2])t.setSize(w,h);this.n0.setSize(Math.max(2,full.width>>2),Math.max(2,full.height>>2))}
  r.autoClear=false;U.tD.value=depth;U.tC.value=src.texture;U.uWide.value=MAX*W;U.uStep.value.set(1/W,1/H);U.cameraNear.value=U.uNF.value.x;U.cameraFar.value=U.uNF.value.y;U.uFine.value=2/THIRD;
  if(W4.x+W4.y+W4.z+W4.w>0){U.uR0.value=MAX*w;U.uPx.value.set(1/w,1/h);this._draw(r,this.down3,this.h0);U.tH.value=this.h0.texture;this._draw(r,this.gathers[n],this.h1);
   const X=GRID[tier]||96,Y=Math.max(2,Math.round(X*h/w));if(this.g0.width!==X||this.g0.height!==Y||this.g2.height!==Y*6){this.g0.setSize(X,Y);this.g1.setSize(X*6,Y*6);this.g2.setSize(X,Y*6)}U.uCoin.value=W4.x>0&&W4.y+W4.z<=.001?COIN*w:1e4;const q=w/X/6;U.uCell.value.set(X,Y,Math.max(0,Math.log2(q)),q*q);
   this._draw(r,this.seek,this.g1);U.tG.value=this.g1.texture;this._draw(r,this.row6,this.g2);U.tG.value=this.g2.texture;this._draw(r,this.find6,this.g0);U.tG.value=this.g0.texture;
   U.tH.value=this.h1.texture;this._draw(r,this.fills[n],this.h2);U.tH.value=this.h0.texture;this.spot.geometry.instanceCount=X*Y;this._coins(r,this.spot,this.h2);if(lamps)this._coins(r,lamps,this.h2);U.tFar.value=this.h2.texture}
  if(SOFTGUN&&U.uGun.value.x>0){U.uPx.value.set(1/W,1/H);this._draw(r,this.near,this.n0);U.tN.value=this.n0.texture}U.uFine.value=1;r.autoClear=ac}
 /** A new map: draw its outline once. */
 setLevel(L,nav,area){this.map?.tex.dispose();this.map=null;try{this.map=bakeOutline(nav,L,area);this.u.tM.value=this.map.tex;this.u.uRect.value.copy(this.map.rect);
   const S=1/this.map.rect.z,far=distantLights(L.map?.id,L.night||!!L.sky?.night,this.map.rect.x+S/2,this.map.rect.y+S/2,S/2-PAD);this.bare=far.bare??1;this._lamps('far',far)}catch(e){console.error('blur outline',e)}}
 _lamps(k,L){this[k]?.geometry.dispose();this[k]=L?.length?lampMesh(L,this.lampM):null}
 /** Decide what is out of focus for this person now and ease toward it (each seat keeps its own focus). tier: '' = off, 'medium', 'high' or 'ultra'. Returns false when the whole pass can be skipped. */
 aim(cam,dt,tier,H,W,seat=G.seat){const w=this.w=seat.focus||={edge:0,all:0,focus:0,lens:0,gun:0},U=this.u,on=!!RINGS[tier],me=G.me,ph=G.phase,over=ph==='over'&&!!G.match?.podium,ads=clamp(me?.ads||0,0,1);
  if(this.st){this.st.dispose();this.st=null}                                         // the menu's spare picture is not needed in a match
  if(!on){for(const k in w)w[k]=0;return false}
  const pg=!!document.querySelector?.('.pg-open'),go=(k,t,q=EASE)=>w[k]=w[k]<t?Math.min(t,w[k]+dt/q):Math.max(t,w[k]-dt/q),d=me?.weapon?.def;
  go('edge',this.map?1:0);go('all',G.draft||seat.draft||(seat.busy&&G.seats.length>1)||pg?1:0);go('focus',over?1:0,.5);go('lens',me?.alive&&d?.cls==='sniper'&&d.zoom<.6?clamp((ads-.55)/.35,0,1):0,.12);w.gun=me?.alive&&!over?(1-smooth(ads)):0;
  if(over){const p=G.match.podium.pos,e=cam.matrixWorld.elements,z=-((p.x-e[12])*e[8]+(p.y+.8-e[13])*e[9]+(p.z-e[14])*e[10]);U.uFocus.value.set(z+1.6,1/11,PODIUM/MAX);U.uStand.value.set(p.x,p.z,3,0)}
  this._eye(cam);U.uBare.value=this.bare??1;U.uW.value.set(smooth(w.edge),smooth(w.all)*CARDS/MAX,smooth(w.focus),w.lens);U.uLens.value.set(W/H,.345,SCOPE/MAX);
  const sk=G.vm?.shrink??1;U.uGun.value.set(w.gun*(1-smooth(Math.min(1,w.all*3)))*GUN*H/1080,.14*sk,.55*sk,.42);return w.edge+w.all+w.focus+w.lens+w.gun>0}
 _eye(cam){const U=this.u,e=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;U.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uTime.value=performance.now()/1000%3600;U.uNF.value.set(cam.near,cam.far);U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
  const R=U.uR.value.set(e[0],e[1],e[2]).multiplyScalar(1/p[0]),Y=U.uU.value.set(e[4],e[5],e[6]).multiplyScalar(1/p[5]);U.uF.value.set(-e[8],-e[9],-e[10]).addScaledVector(R,p[8]).addScaledVector(Y,p[9])}
 /** One full picture. keep: the target already holds something that must stay (its depth); otherwise it is wiped first, which tells the graphics card that it need not fetch the old contents. */
 _draw(r,m,to,keep=false){this.quad.material=m;r.autoClear=!keep;r.setRenderTarget(to);r.render(this.scene,this.cam);r.autoClear=false}
 /** Behind the loading picture: every pass once into its own small picture, so the shaders are ready before the first blurred moment. */
 warm(r,tier){const n=RINGS[tier],U=this.u,ac=r.autoClear;if(!n)return;for(const k of['tC','tD','tH','tN','tFar'])U[k].value=null;r.autoClear=false;for(const m of[this.down,this.gathers[n],this.fills[n],this.near,this.mix,this.down0,this.mix0,this.copy,this.seek,this.row,this.find,...(NEW?[this.down3,this.row6,this.find6,this.gathers[tier==='ultra'?3:2],this.fills[tier==='ultra'?3:2]]:[])])this._draw(r,m,this.h1);U.tG.value=null;U.uCell.value.set(1,1,0,0);this.spot.geometry.instanceCount=1;const l=this._warm||=lampMesh([[0,-1,0,0,0,0,0]],this.lampM);for(const m of[this.spot,l])this._coins(r,m,this.h1);r.autoClear=ac}
 _coins(r,m,to){this.coins.children.length=0;this.coins.children.push(m);r.setRenderTarget(to);r.render(this.coins,this.cam)}
 /** src (haze done) + depth -> out. ready: src carries the blur of every dot. onDepth: out has a depth that must stay, more will be drawn on top in the same go. */
 render(r,src,depth,out,tier,lamps=this.far,ready=true,onDepth=false,few=0){const W=src.width,H=src.height,w=Math.max(2,W>>1),h=Math.max(2,H>>1),U=this.u,ac=r.autoClear;if(this.h0.width!==w||this.h0.height!==h){for(const t of[this.h0,this.h1,this.h2])t.setSize(w,h);this.n0.setSize(Math.max(2,W>>2),Math.max(2,H>>2))}
  const n=few?Math.min(few,RINGS[tier]||3):RINGS[tier]||3;
  r.autoClear=false;U.tD.value=depth;U.tC.value=src.texture;U.uR0.value=MAX*W/2;const W4=U.uW.value,any=W4.x+W4.y+W4.z+W4.w>0;
  if(any){U.uPx.value.set(1/W,1/H);this._draw(r,ready?this.down:this.down0,this.h0);U.uPx.value.set(1/w,1/h);U.tH.value=this.h0.texture;this._draw(r,this.gathers[n],this.h1);U.tH.value=this.h1.texture;this._draw(r,this.fills[n],this.h2);
   const X=GRID[tier]||96,Y=Math.max(2,Math.round(X*h/w));if(this.g0.width!==X||this.g0.height!==Y||this.g2.height!==Y*8){this.g0.setSize(X,Y);this.g1.setSize(X*8,Y*8);this.g2.setSize(X,Y*8)}U.uCoin.value=W4.x>0&&W4.y+W4.z<=.001?COIN*w:1e4;U.tH.value=this.h0.texture;const q=w/X/8;U.uCell.value.set(X,Y,Math.max(0,Math.log2(q)),q*q);
   this._draw(r,this.seek,this.g1);U.tG.value=this.g1.texture;this._draw(r,this.row,this.g2);U.tG.value=this.g2.texture;this._draw(r,this.find,this.g0);U.tG.value=this.g0.texture;this.spot.geometry.instanceCount=X*Y;this._coins(r,this.spot,this.h2);if(lamps)this._coins(r,lamps,this.h2);U.tH.value=this.h2.texture}
  U.uPx.value.set(1/W,1/H);if(U.uGun.value.x>0){this._draw(r,this.near,this.n0);U.tN.value=this.n0.texture}if(onDepth){r.autoClearDepth=false;try{this._draw(r,this.mix,out)}finally{r.autoClearDepth=true}}else this._draw(r,ready?this.mix:this.mix0,out);r.autoClear=ac}
 /** The menu's toy studio: everything but the toys and their stands (cam.userData.sharp={x,z,r}: where they stand, written by ui/stage.js). Works in place on the studio's own picture. */
 stage(r,rt,cam,tier){if(!RINGS[tier])return;const U=this.u,W=rt.width,H=rt.height;this._eye(cam);
  const e=cam.matrixWorld.elements,p=cam.userData.sharp||{x:0,z:0,r:1.3},z=(e[12]-p.x)*e[8]+(e[13]-.6)*e[9]+(e[14]-p.z)*e[10];U.uW.value.set(0,0,1,0);U.uFocus.value.set(z+p.r,1/8,MENU/MAX);U.uStand.value.set(p.x,p.z,p.r,1/3);U.uGun.value.set(0,0,0,0);
  if(!this.st||this.st.width!==W||this.st.height!==H){this.st?.dispose();this.st=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false})}
  U.uBare.value=1;const L=cam.userData.lights;if(L!==this._own){this._own=L;this._lamps('own',L)}this.render(r,rt,rt.depthTexture,this.st,tier,this.own||null,false,false,rt.rings||0);if(rt.stage)rt.final=this.st.texture;else this.over(r,this.st,rt)}
 /** Copy a picture onto another target, leaving its depth alone. */
 over(r,from,to){this.u.tC.value=from.texture;const ac=r.autoClear;r.autoClear=false;this._draw(r,this.copy,to,true);r.autoClear=ac}
}
