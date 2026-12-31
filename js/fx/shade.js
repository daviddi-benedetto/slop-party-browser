// Contact shadows: how much of the space around a spot (1.5 m) is taken, worked out at half size and laid on by HazeEffect (engine.js) with full-size outlines.
// Same sum as n8ao had (its 16 directions, a random length each, .21 m of depth counts fully), but about 30 texture reads per half-size dot instead of 100, and 16 bytes written instead of 25:
//   1. 1/distance of every second dot (one read). 1/distance is a straight line across every flat surface, so slope, facing and "is this still the same surface" cost next to nothing.
//   2. the same at an eighth of the size, for looks that go far across the picture (small enough to stay in the card's quick memory).
//   3. the sum: 8 of the 16 directions per dot, the neighbour takes the other 8. Nothing for the sky and what lies beyond 100 m.
//   4. two soft rounds of five looks, near and wide. Red: light left, green: 1/distance.
// ?old=ao in the address: n8ao as before.
import * as THREE from 'three';
import {Pass} from 'postprocessing';

const VERT='void main(){gl_Position=vec4(position.xy,1.,1.);}',R=1.5,THICK=.21;
const mat=(fragmentShader,uniforms,defines={})=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
const target=(format,type,f)=>new THREE.WebGLRenderTarget(4,4,{format,type,minFilter:f,magFilter:f,depthBuffer:false,generateMipmaps:false});
/** The 16 directions of a half dome: x y across, z along the surface's own up. */
const DOME=Array.from({length:16},(_,k)=>{const a=2.399963*k,r=Math.sqrt(k+.5)/4;return new THREE.Vector3(r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r))});

/** For the pass that lays it on (highp sampler2D tShade: this pass's picture). w: 1/distance of this dot, g: its change per dot (steeper than any floor: not a slope but an edge, so not used).
 *  Inside a surface one smooth look is enough: its mean 1/distance is then exactly our own. Only at outlines the four nearest spots are asked one by one, and only those of our own surface count; where none is (a rim one dot wide) the lightest one speaks, or dark specks would sit on outlines. */
export const LAY=`float shade(float w,vec2 g){ivec2 n=textureSize(tShade,0);float k=1.5*uHalf.y/float(n.y);vec2 h=gl_FragCoord.xy*.5+.25;vec2 a=texture2D(tShade,h/vec2(n)).rg;float tol=w*.01;if(abs(a.g-w)<tol)return a.r;
   vec2 q=h-.5,f=fract(q);ivec2 b=ivec2(floor(q));g*=vec2(lessThan(abs(g),vec2(k)));float s=0.,t=0.,m=0.;
   for(int i=0;i<4;i++){vec2 c=vec2(i&1,i>>1);a=texelFetch(tShade,clamp(b+ivec2(c),ivec2(0),n-1),0).rg;float e=min(abs(a.g-w-dot(g,(c-f)*2.)),abs(a.g-w))/tol;vec2 l=mix(1.-f,f,c);e*=e;float o=(l.x*l.y+.02)/(1.+e*e);s+=a.r*o;t+=o;m=max(m,a.r);}return mix(m,s/t,min(t*8.,1.));}
`;

export class Shade extends Pass{
 constructor(){super('Shade');this.needsDepthTexture=true;this.needsSwap=false;this.size=new THREE.Vector2(4,4);this.fine=8;
  this.a=target(THREE.RedFormat,THREE.FloatType,THREE.NearestFilter);this.b=target(THREE.RedFormat,THREE.FloatType,THREE.NearestFilter);
  this.c=target(THREE.RGFormat,THREE.HalfFloatType,THREE.LinearFilter);this.out=target(THREE.RGFormat,THREE.HalfFloatType,THREE.LinearFilter);
  const view=this.view=new THREE.Vector4();this.uD={tD:{value:null},uNF:{value:new THREE.Vector2()}};
  this.mD=mat('uniform highp sampler2D tD;uniform vec2 uNF;void main(){float d=texelFetch(tD,ivec2(gl_FragCoord.xy)*2,0).r;gl_FragColor=vec4(d>=.9999999?0.:(1.-d)*uNF.x+uNF.y,0.,0.,1.);}',this.uD);
  this.mC=mat('uniform highp sampler2D tW;void main(){gl_FragColor=vec4(texelFetch(tW,min(ivec2(gl_FragCoord.xy)*4+2,textureSize(tW,0)-1),0).r,0.,0.,1.);}',{tW:{value:this.a.texture}});
  const sum=n=>mat(`uniform highp sampler2D tW,tC;uniform vec4 uV;uniform vec3 uS[16];
#define W(x,y) texelFetch(tW,clamp(p+ivec2(x,y),ivec2(0),m),0).r
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tW,0)-1;float w=texelFetch(tW,p,0).r;if(w<.01){gl_FragColor=vec4(1.,w,0.,1.);return;}   // the sky, and hills beyond 100 m (from 70 m on the shade fades)
 float l=w-texelFetch(tW,max(p-ivec2(1,0),0),0).r,r=texelFetch(tW,min(p+ivec2(1,0),m),0).r-w,d=w-texelFetch(tW,max(p-ivec2(0,1),0),0).r,u=texelFetch(tW,min(p+ivec2(0,1),m),0).r-w;
 if(p.x==0)l=r;if(p.x==m.x)r=l;if(p.y==0)d=u;if(p.y==m.y)u=d;
 bvec2 far=lessThan(abs(vec2(r,u)),abs(vec2(l,d)));if(abs(l-r)+abs(d-u)>w*.004){float l2=W(-1,0)-W(-2,0),r2=W(2,0)-W(1,0),d2=W(0,-1)-W(0,-2),u2=W(0,2)-W(0,1);far=lessThan(abs(vec2(r-r2,u-u2)),abs(vec2(l-l2,d-d2)));}      // at an edge or a crease: the side that runs on straight is ours
 vec2 P=vec2(p),g=vec2(far.x?r:l,far.y?u:d)/uV.xy,q=P*uV.xy+uV.zw;vec3 N=normalize(vec3(-g,w-dot(g,q))),V=vec3(q,-1.)/w;      // the surface's own up, straight from how 1/distance changes
 int j=(p.x^p.y)&1;float a=fract(52.9829189*fract(dot(P,vec2(.06711056,.00583715))))*6.2831853,c=cos(a),s=sin(a),e=N.z<0.?-1.:1.,h=-1./(e+N.z),k=N.x*N.y*h;
 vec3 T=vec3(1.+e*N.x*N.x*h,e*k,-e*N.x),B=vec3(k,e+N.y*N.y*h,-N.y),A=T*c+B*s;B=B*c-T*s;float f=fract(dot(P,vec2(.7548777,.5698403))),o=0.,t=0.;
 for(int i=0;i<FINE;i++){vec3 D=uS[i*STEP+OFF];vec3 S=V+(A*D.x+B*D.y+N*D.z)*(${R}*fract(f+float(i)/float(FINE)));if(S.z>-.03)continue;float z=-1./S.z;vec2 y=(S.xy*z-uV.zw)/uV.xy;ivec2 i2=ivec2(floor(y+.5));
  if(any(lessThan(i2,ivec2(0)))||any(greaterThan(i2,m)))continue;t+=1.;y-=P;float v=dot(y,y)<1024.?texelFetch(tW,i2,0).r:texelFetch(tC,i2>>2,0).r;
  if(v>z&&i2!=p){float b=min(${THICK}*v*z/(v-z),1.);o+=b*b*(3.-2.*b);}}
 gl_FragColor=vec4(1.-o/max(t,float(FINE)*.375)*min((w-.01)*250.,1.),w,0.,1.);}`,{tW:{value:this.a.texture},tC:{value:this.b.texture},uV:{value:view},uS:{value:DOME}},{FINE:n,STEP:16/n,OFF:n===8?'j':'(j+(p.y&1)*2)'});
  this.sums={8:sum(8),4:sum(4)};
  /* Two soft rounds, near and wide: the middle and four smooth looks (of four dots each) in a pinwheel. Opposite looks tell how the surface slopes. */
  const soft=(from,x,y,sure)=>mat(`uniform highp sampler2D tA;uniform vec4 uV;const vec2 O=vec2(${x},${y});void main(){vec2 n=1./vec2(textureSize(tA,0)),u=gl_FragCoord.xy*n,o=O*n,p=vec2(-O.y,O.x)*n;vec2 c=texelFetch(tA,ivec2(gl_FragCoord.xy),0).rg;float w=c.g;if(w<.01){gl_FragColor=vec4(1.,w,0.,1.);return;}
 vec2 l=texture2D(tA,u-o).rg,r=texture2D(tA,u+o).rg,d=texture2D(tA,u-p).rg,t=texture2D(tA,u+p).rg;vec4 e=vec4(l.g,r.g,d.g,t.g)-w;float x=abs(e.x)<abs(e.y)?-e.x:e.y,y=abs(e.z)<abs(e.w)?-e.z:e.w,k=uV.y*1.5*length(O);if(abs(x)>k)x=0.;if(abs(y)>k)y=0.;
 e=(e-vec4(-x,x,-y,y))/(w*(.03+.3*w));e=max(1.-e*e,0.)*4.;float q=dot(e,vec4(1.));float s=(c.r+dot(e,vec4(l.r,r.r,d.r,t.r)))/(1.+q);gl_FragColor=vec4(${sure?'s':'mix(1.,s,smoothstep(0.,2.,q))'},w,0.,1.);}`,{tA:{value:from.texture},uV:{value:view}});      // a spot that no neighbour confirms (a loose dot on a ragged outline) is noise, not shade
  this.near=soft(this.c,1.5,1.5);this.wide=soft(this.out,1.5,4.5,true)}      // these two steps leave a third less of the pattern than 1.5,.5 and 1.5,-3.5 did, and no slanting stripes on plain floors
 setDepthTexture(t){this.uD.tD.value=t}
 setSize(w,h){this.size.set(w,h);const x=Math.ceil(w/2),y=Math.ceil(h/2);for(const t of[this.a,this.c,this.out])t.setSize(x,y);this.b.setSize(Math.ceil(x/4),Math.ceil(y/4))}
 /** What HazeEffect lays on. */
 get map(){return this.c.texture}
 /** tx, ty: how far the eye sees to the side and up at distance 1. */
 draw(r,cam,tx,ty){const{x,y}=this.size,go=(m,t)=>{this.fullscreenMaterial=m;r.setRenderTarget(t);r.render(this.scene,this.camera)};this.uD.uNF.value.set(1/cam.near-1/cam.far,1/cam.far);this.view.set(4*tx/x,4*ty/y,tx/x-tx,ty/y-ty);
  go(this.mD,this.a);go(this.mC,this.b);go(this.sums[this.fine],this.c);go(this.near,this.out);go(this.wide,this.c)}
}
