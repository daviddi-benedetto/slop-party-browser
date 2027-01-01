// WHERE SUN AND SHADE ARE CERTAIN. A soft shadow asks the shadow map 4 to 18 times for every dot, and there are two maps: the arena's and the moving things'. But most of an arena lies in plain sun or deep in the shade, far from any edge, and most of the floor has no toy between it and the sun.
// 1. The chart: when an arena goes up, its finished shadow map is looked over once. For every 4 x 4 dots of it the chart says down to which depth the sun shines for certain and below which depth it is dark for certain. One look there, and only the seams between sun and shade are still worked out.
// 2. The board: 64 x 64 fields over the moving things' map. Whoever is drawn into that map ticks the fields its shadow can reach; a dot in an empty field asks nothing.
// The picture stays the same. ?old=chart, ?old=board
import * as THREE from 'three';
import {OLD} from '../util.js';
const none=(()=>{const t=new THREE.DataTexture(new Uint8Array([0,0,255,255]),1,1);t.needsUpdate=true;return t})();globalThis.slopChart={value:none};if(!OLD('seam'))globalThis.slopSeam={value:none};
export const CHART=!OLD('chart'),BOARD=!OLD('board'),SEAM=CHART&&!OLD('seam');
export const SHADE_GLSL=`
 uniform sampler2D slopChart${SEAM?',slopSeam':''};uniform highp uvec4 slopBits[32];
 bool nobody(vec2 c){ivec2 p=ivec2(clamp(c,0.,.99999)*64.);return (slopBits[p.y>>1][((p.y&1)<<1)+(p.x>>5)]>>uint(p.x&31)&1u)==0u;}
`;
/** At the top of the soft shadow (js/engine.js): z = depth of the dot, g = its slope, R = the widest the shadow is looked for. */
export const ASK='vec4 q=texture2D(slopChart,c.xy)*255.;float hq=z*65535.,tq=q.r*256.+q.g;if(tq>.5&&(hq<=tq||z<=unpackRGBAToDepth(texture2D(m,c.xy))))return 1.;if((z-dot(abs(g),vec2(maxR)))*65535.>q.b*256.+q.a)return 0.;'+(!SEAM?'':`{vec2 S=vec2(textureSize(m,0)),u=c.xy*S-.5,f=fract(u);ivec2 b=ivec2(floor(u));float w=0.,v=0.;vec4 k=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
   for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1);float d=unpackRGBAToDepth(texelFetch(m,b+o,0));if(d>=1.||z+dot((vec2(o)-f)/S,g)>d)k[i]=0.;}
   w=k.x+k.y+k.z+k.w;if(w>.999)return texture2D(slopSeam,c.xy).r;if(w>.25){for(int i=0;i<4;i++)if(k[i]>0.)v+=k[i]*texelFetch(slopSeam,b+ivec2(i&1,i>>1),0).r;return v/w;}}`);
const V='void main(){gl_Position=vec4(position.xy,0.,1.);}',pass=(f,uniforms)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false}),
 DEEP='#include <packing>\nuniform sampler2D m;float deep(ivec2 p){return unpackRGBAToDepth(texelFetch(m,clamp(p,ivec2(0),textureSize(m,0)-1),0));}',
 disk=(name,n,o=0)=>`const vec2 ${name}[${n}]=vec2[${n}](${Array.from({length:n},(_,i)=>{const q=Math.sqrt((i+.5)/n),t=i*2.3999632+o;return`vec2(${(q*Math.cos(t)).toFixed(5)},${(q*Math.sin(t)).toFixed(5)})`}).join()});`,CELL=4,
 MORE=b=>`bool more(vec2 a,vec2 b){return a.r>b.r||a.r==b.r&&a.g>b.g;}`+b;
let M=null,T=null,Q=null;
/** m = the arena's shadow map (a render target), depth = metres it reaches, R = the widest look, in dots of the map, pen = how fast a shadow widens (see sunSoft). */
export function chart(r,m,depth,R,pen,front){if(!CHART)return;const S=m.width,n=S/CELL,U={m:{value:m.texture},f:{value:null},g:{value:null},k:{value:new THREE.Vector4(.03/depth,Math.max(R,1.6),pen*S,3/S)},w:{value:Math.min(8,Math.ceil((R+1)/CELL))}};
 M||=[// every second dot: is the topmost thing there in full sun? The same sum as sunSoft does, with more looks and without the dice
  pass(`${DEEP}${disk('A',24)}${disk('B',14,1)}uniform vec4 k;float flat2(float a,float b){return abs(a)<abs(b)?a:b;}void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;float d=deep(p),z=d-k.x;if(d>=1.){gl_FragColor=vec4(1.);return;}
   vec2 g=clamp(vec2(flat2(deep(p+ivec2(6,0))-d,d-deep(p-ivec2(6,0))),flat2(deep(p+ivec2(0,6))-d,d-deep(p-ivec2(0,6))))/6.,-k.w,k.w);float n=0.,s=0.;for(int i=0;i<24;i++){vec2 o=A[i]*k.y;ivec2 q=ivec2(round(o));float e=deep(p+q);if(e<z+dot(vec2(q),g)){n+=1.;s+=e;}}
   float lit=1.;if(n>0.){float w=clamp((z-s/n)*k.z,1.5,k.y);for(int i=0;i<14;i++){ivec2 q=ivec2(round(B[i]*w));if(deep(p+q)<z+dot(vec2(q),g))lit=0.;}}gl_FragColor=vec4(lit);}`,{m:null,k:null}),
  // per field: how deep its deepest dot lies, and whether all of it is in the sun
  pass(`${DEEP}uniform sampler2D f;void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d=0.,l=1.;for(int i=0;i<16;i++)d=max(d,deep(p*4+ivec2(i&3,i>>2)));for(int i=0;i<4;i++)l=min(l,texelFetch(f,p*2+ivec2(i&1,i>>1),0).r);int q=int(ceil(d*65535.));gl_FragColor=vec4(float(q>>8),float(q&255),l*255.,255.)/255.;}`,{m:null,f:null}),
  // certain is only what lies above its highest dot; for the rest of a field in full sun one look at its own dot of the map decides (0 = not all of it is in the sun)
  // a field beside one that is not all sunny counts as unsure as well: the shadow of a cable is so thin that some looks miss it
  // the deepest of the neighbours too, as far as a shadow is looked for: along the rows, then along the columns
  pass(MORE('uniform sampler2D f;uniform int w;void main(){ivec2 p=ivec2(gl_FragCoord.xy);int e=textureSize(f,0).x-1;vec2 a=vec2(0.);for(int x=-w;x<=w;x++){vec2 q=texelFetch(f,ivec2(clamp(p.x+x,0,e),p.y),0).rg;if(more(q,a))a=q;}gl_FragColor=vec4(a,0.,1.);}'),{f:null,w:null}),
  pass(DEEP+MORE('uniform sampler2D f,g;uniform int w;uniform vec4 k;void main(){ivec2 p=ivec2(gl_FragCoord.xy);int e=textureSize(f,0).y-1;vec2 a=vec2(0.);for(int y=-w;y<=w;y++){vec2 q=texelFetch(f,ivec2(p.x,clamp(p.y+y,0,e)),0).rg;if(more(q,a))a=q;}vec4 o=texelFetch(g,p,0);float l=o.b;for(int i=0;i<9;i++)l=min(l,texelFetch(g,clamp(p+ivec2(i%3,i/3)-1,ivec2(0),ivec2(e)),0).b);vec2 t=vec2(0.);if(l>.5){float h=1.;for(int i=0;i<16;i++)h=min(h,deep(p*4+ivec2(i&3,i>>2)));int j=max(1,int(h*65535.));t=vec2(float(j>>8),float(j&255))/255.;}gl_FragColor=vec4(t,a);}'),{m:null,f:null,g:null,w:null,k:null}),
  // 3. The seams, settled once: how much sun the topmost thing gets, for every dot of the map, with so many looks that no grain is left. One byte a dot. three.js draws the far sides of things into the shadow map, so where the topmost surface really lies comes from a second drawing (front) that is thrown away afterwards
  pass(`${DEEP}${disk('A',24)}${disk('B',40,1)}uniform sampler2D f,g;uniform vec4 k;float face(ivec2 p){return unpackRGBAToDepth(texelFetch(g,clamp(p,ivec2(0),textureSize(g,0)-1),0));}float flat2(float a,float b){return abs(a)<abs(b)?a:b;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d=face(p),s=1.;if(d<1.&&dot(texelFetch(f,p>>2,0).rg,vec2(1.))<=0.){float z=d-k.x;
   vec2 v=clamp(vec2(flat2(face(p+ivec2(4,0))-d,d-face(p-ivec2(4,0))),flat2(face(p+ivec2(0,4))-d,d-face(p-ivec2(0,4))))/4.,-k.w,k.w);float n=0.,e=0.;for(int i=0;i<24;i++){ivec2 q=ivec2(round(A[i]*k.y));float h=deep(p+q);if(h<z+dot(vec2(q),v)){n+=1.;e+=h;}}
   if(n>0.){float w=clamp((z-e/n)*k.z,1.5,k.y);s=0.;for(int i=0;i<40;i++){ivec2 q=ivec2(round(B[i]*w));s+=step(z+dot(vec2(q),v),deep(p+q));}s/=40.;}}gl_FragColor=vec4(s);}`,{m:null,f:null,g:null,k:null})];
 const near={depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false},rt=(w,o)=>new THREE.WebGLRenderTarget(w,w,{...near,...o}),A=rt(S>>1,{format:THREE.RedFormat}),B=rt(n),C=rt(n);T?.dispose();T=rt(n);T.texture.name='chart';
 Q?.dispose();Q=SEAM&&front?rt(S,{format:THREE.RedFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}):null;if(Q)Q.texture.name='seams';const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),c=new THREE.Camera(),was=r.getRenderTarget(),ac=r.autoClear;q.frustumCulled=false;r.autoClear=false;const go=(i,to,f,g)=>{U.f.value=f;U.g.value=g||null;const m=M[i];for(const k in m.uniforms)m.uniforms[k]=U[k];q.material=m;m.uniformsNeedUpdate=true;r.setRenderTarget(to);r.render(q,c)};
 try{go(0,A,null);go(1,B,A.texture);go(2,C,B.texture);go(3,T,C.texture,B.texture);if(Q)go(4,Q,T.texture,front.texture)}finally{r.setRenderTarget(was);r.autoClear=ac;for(const t of[A,B,C])t.dispose();q.geometry.dispose()}
 globalThis.slopChart.value=T.texture;if(Q)globalThis.slopSeam.value=Q.texture}
/** Another arena, or no sun: nothing is certain. */
export function blank(){globalThis.slopChart.value=none;Q?.dispose();Q=null;if(SEAM)globalThis.slopSeam.value=none}
/** The board, kept by whoever decides what goes into the moving things' map (js/engine.js Casters). */
export class Board{
 constructor(){this.row=globalThis.slopLive||{a:new Uint32Array(128),touch(){}};this.b=new Uint32Array(128);this.all(true)}
 clear(){this.b.fill(0)}
 all(now){this.b.fill(0xffffffff);if(now)this.done()}
 /** A ball (place on the map 0..1, half width) ticks every field it touches: row by row, as wide as the circle is there. */
 tick(x,y,r){x*=64;y*=64;r*=64;const b=this.b,y1=Math.min(63,Math.floor(y+r));for(let j=Math.max(0,Math.floor(y-r));j<=y1;j++){const d=j>y?j-y:j+1<y?y-j-1:0,h=Math.sqrt(Math.max(0,r*r-d*d)),x0=Math.max(0,Math.floor(x-h)),x1=Math.min(63,Math.floor(x+h));if(x1<x0)continue;
   if(x0<32)b[j*2]|=-1<<x0&-1>>>31-Math.min(31,x1);if(x1>31)b[j*2+1]|=-1<<Math.max(0,x0-32)&-1>>>63-x1}}
 done(){const a=this.row.a,b=this.b;let n=false;for(let i=0;i<128;i++)if(a[i]!==b[i]){a[i]=b[i];n=true}if(n)this.row.touch()}
}
