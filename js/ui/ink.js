// What moves in the HUD is drawn inside the game's own picture: the crosshair, its answers, the red arcs, and everything of inkhud.js. A browser that has to paint a piece of page again in every picture stops the line to the graphics card for it
// (MacBook Neo, six people, Chrome: 44 pictures a second with the HUD as page, 58 without it). Here it is one order of a few hundred small squares. All places and sizes are dots of the window. Whoever draws calls in every picture, draw() empties the list.
// Pictures and words are painted once by an ordinary 2D pen that lives in memory (never on the card) and then wait on one sheet on the card.
import * as THREE from 'three';
const MAX=1600,N=20,AW=2048,AH=1024;let n=0,mesh=null,cam,buf,data=new Float32Array(MAX*N),mat,sheet=null,full=false;
const VERT=`in vec4 iA,iB,iC,iD,iE;uniform vec2 uS;out vec2 q,t;flat out vec4 b,c,d,e;void main(){vec2 p=position.xy*iA.zw;q=p;t=(iB.xy+(position.xy*.5+.5)*iB.zw)/vec2(${AW}.,${AH}.);b=iB;c=iC;d=iD;e=iE;float s=sin(iE.y),k=cos(iE.y);p=vec2(p.x*k-p.y*s,p.x*s+p.y*k);gl_Position=vec4((iA.xy+p)/uS*2.-1.,0.,1.);gl_Position.y*=-1.;}`;
// e.x says what it is: 0 a ring with a dark breath, 1 a fat stroke with round ends, 2 a picture from the sheet, 3 a word from the sheet (red = the letters, the rest = their dark line), 4 a bar that fills, 5 a plain box with round corners, 6 the red edge of a view
const FRAG=`precision highp float;uniform sampler2D uA;in vec2 q,t;flat in vec4 b,c,d,e;out vec4 o;float s(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}
float box(vec2 p,vec2 h,float r){p=abs(p)-h+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}const vec3 INK=vec3(.1804,.2,.2392);
void main(){float r=length(q),A;
 if(e.x<.5){float t=abs(r-b.x),h=b.y*.5,L=1.-s((t-h+d.z*.5)/d.z),D=d.y*(1.-s((t-h)/(d.x+d.z)));A=L+(1.-L)*D;if(d.w<4.){float k=mod(atan(q.x,-q.y)+6.2831853,6.2831853);A*=clamp((d.w*2.-k)*r+.5,0.,1.)*clamp(k*r+.5,0.,1.);}
  if(A<.003)discard;o=vec4((c.rgb*L+vec3(.0863,.0941,.1176)*(1.-L)*D)/A,1.)*A*b.w;return;}
 if(e.x<1.5){float g=atan(q.y,q.x)-c.w;g=abs(mod(g+3.1415927,6.2831853)-3.1415927);float t=g<d.w?abs(r-b.x):length(vec2(r*cos(g-d.w)-b.x,r*sin(g-d.w)));o=vec4(c.rgb,1.)*clamp(b.y*.5-t+.5,0.,1.)*b.w;return;}
 if(e.x<2.5){o=texture(uA,t);float l=dot(o.rgb,vec3(.3,.59,.11));o.rgb=min(mix(vec3(l),o.rgb,d.x)*c.rgb,o.a);o*=c.a;return;}
 if(e.x<3.5){vec4 x=texture(uA,t);o=d.x>1.5?vec4(c.rgb*x.r,x.r):d.x>.5?vec4(INK*x.a,x.a):vec4(INK*(x.a-x.r)+c.rgb*x.r,x.a);o*=c.a;return;}
 if(e.x<4.5){vec2 h=b.xy*.5;float u=(q.x*d.z+h.x)/b.x;A=clamp(.5-box(q,h,b.z),0.,1.);vec3 k=vec3(.2941,.3176,.3686);float w=b.x*d.y,f=b.x*d.x,x=q.x*d.z+h.x;k=mix(k,vec3(1.,.9529,.8471),d.y>d.x?clamp(w-x+.5,0.,1.):0.);
  float g=clamp(.5-box(vec2(x-f*.5+h.x,q.y),vec2(f*.5+h.x,h.y),min(b.w,h.y)),0.,1.)*step(.001,d.x);k=mix(k,mix(c.rgb,vec3(1.),q.y<-h.y+b.y*e.z?d.w:0.)*c.a,g);o=vec4(min(k,1.),1.)*A*e.w;return;}
 if(e.x>5.5){r=length(q/b.xy/vec2(.76,.78));A=r<.88?mix(0.,.502,clamp((r-.62)/.26,0.,1.)):mix(.502,.8157,clamp((r-.88)/.2,0.,1.));A*=c.a;o=vec4(mix(vec3(.851,.1647,.1098),vec3(.7216,.1098,.0706),clamp((r-.88)/.2,0.,1.)),1.)*A;return;}
 A=clamp(.5-box(q,b.xy*.5,b.z),0.,1.)*clamp(b.y*(d.x-.5)-q.y+.5,0.,1.);o=vec4(c.rgb,1.)*A*c.a;}`;
function make(){buf=new THREE.InstancedInterleavedBuffer(data,N).setUsage(THREE.DynamicDrawUsage);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 ['iA','iB','iC','iD','iE'].forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(buf,4,i*4)));mat=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERT,fragmentShader:FRAG,uniforms:{uS:{value:new THREE.Vector2(1,1)},uA:{value:null}},transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false});
 mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.name='ink';mesh.matrixAutoUpdate=false;cam=new THREE.Camera()}
const C={};export const rgb=h=>C[h]||=(h=>{const v=h.length<5?[...h.slice(1)].map(x=>x+x):h.slice(1).match(/../g);return v.map(x=>parseInt(x,16)/255)})(h);
function put(x,y,w,h,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3,e0,e1=0,e2=0,e3=0){if(n>=MAX)return;const i=n++*N,D=data;D[i]=x;D[i+1]=y;D[i+2]=w;D[i+3]=h;D[i+4]=b0;D[i+5]=b1;D[i+6]=b2;D[i+7]=b3;D[i+8]=c0;D[i+9]=c1;D[i+10]=c2;D[i+11]=c3;D[i+12]=d0;D[i+13]=d1;D[i+14]=d2;D[i+15]=d3;D[i+16]=e0;D[i+17]=e1;D[i+18]=e2;D[i+19]=e3}
/** A ring: middle x y, radius, width, colour, how strong; breath d wide and k strong on both sides, e = how soft the edge is; part 0 to 1 of the round from the top, clockwise. */
export const round=(x,y,r,w,c,al=1,d=1.5,k=.5,e=1.25,part=1)=>{const[R,G,B]=rgb(c),h=r+w/2+d+e+1;put(x,y,h,h,r,w,0,al,R,G,B,0,d,k,e,part>=1?4:part*Math.PI,0)};
/** A fat stroke along a circle: middle, radius, width, colour, strength, where its middle lies (radians, 0 = right, clockwise) and half its length. */
export const arc=(x,y,r,w,c,al,at,half)=>{const[R,G,B]=rgb(c),h=r+w/2+2;put(x,y,h,h,r,w,0,al,R,G,B,at,0,0,0,half,1)};
/** A picture from the sheet with its middle at x y. k = size, at rest it sits on whole dots. sat = how colourful, light = how bright. */
export function picture(s,x,y,k=1,al=1,rot=0,sat=1,light=1){if(!s||al<.004)return;if(k===1&&!rot){x=Math.round(x-s.w/2)+s.w/2;y=Math.round(y-s.h/2)+s.h/2}put(x,y,s.w*k/2,s.h*k/2,s.x,s.y,s.w,s.h,light,light,light,al,sat,0,0,0,2,rot)}
const line=(s,x,y,k,al,c,rot,part)=>put(x,y,s.w*k/2,s.h*k/2,s.x,s.y,s.w,s.h,c[0],c[1],c[2],al,part,0,0,0,3,rot);
/** A bar inside its frame: left, top, width, height, round corners (frame, end of the filling), how full, how full the slow pale one is, colour; from = 1 fills from the left, -1 from the right; hl = the share of the height that shines, and how much. */
export const bar=(x,y,w,h,r,r2,f,pale,c,from=1,hl=.3,shine=.333,light=1,al=1)=>{const[R,G,B]=rgb(c);put(x+w/2,y+h/2,w/2,h/2,w,h,r,r2,R,G,B,light,f,pale,from,shine,4,0,hl,al)};
/** A box with round corners: left, top, width, height, corner, colour, strength, and how much of it from the top is there. */
export const box=(x,y,w,h,r,c,al=1,part=1)=>{const[R,G,B]=rgb(c);put(x+w/2,y+h/2,w/2,h/2,w,h,r,0,R,G,B,al,part,0,0,0,5)};

/** The red edge of somebody's view when they are hit or nearly done for: left, top, width, height, how strong. */
export const edge=(x,y,w,h,al)=>put(x+w/2,y+h/2,w/2,h/2,w,h,0,0,1,1,1,al,0,0,0,0,6);

/* ---------- the sheet ---------- */
const book=new Map(),rows=[],todo=[];let low=0,pen=null,fonts=0;
function paper(w,h){if(!pen||pen.canvas.width<w||pen.canvas.height<h){const c=document.createElement('canvas');c.width=Math.max(w,pen?.canvas.width||256);c.height=Math.max(h,pen?.canvas.height||256);pen=c.getContext('2d',{willReadFrequently:true})}pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';pen.shadowColor='transparent';pen.shadowBlur=pen.shadowOffsetX=pen.shadowOffsetY=0;pen.clearRect(0,0,w,h);return pen}
/** Everything forgotten: a new match, new letters, a card that came back, or a full sheet. */
export function wipe(){book.clear();rows.length=todo.length=0;low=0;full=false}
/** The picture with this name, painted on first use: paint(pen,w,h). null = no room right now (the next picture starts with an empty sheet). */
export function sprite(key,w,h,paint){let s=book.get(key);if(s)return s;w=Math.max(1,Math.ceil(w));h=Math.max(1,Math.ceil(h));if(w>AW-2||h>512)return null;let r=rows.find(r=>r.h>=h+1&&r.h<=h*1.35+4&&r.x+w+1<=AW);if(!r){if(low+h+1>AH){full=true;return null}rows.push(r={y:low,h:h+1,x:0});low+=h+1}
 const g=paper(w,h);g.save();try{paint(g,w,h)}finally{g.restore()}const d=g.getImageData(0,0,w,h),D=d.data;for(let i=0;i<D.length;i+=4){const a=D[i+3];if(a<255){D[i]=D[i]*a/255;D[i+1]=D[i+1]*a/255;D[i+2]=D[i+2]*a/255}}
 s={x:r.x,y:r.y,w,h};r.x+=w+1;todo.push([s,new Uint8Array(D.buffer,D.byteOffset,D.length)]);book.set(key,s);return s}
export const has=key=>book.has(key);export const drop=key=>book.delete(key);

/* ---------- words ---------- */
const FACES={big:'400 %px "Lilita One",Fredoka,sans-serif',small:'600 %px Fredoka,system-ui,sans-serif'},size={};
const fontOf=(f,px)=>FACES[f].replace('%',px.toFixed(2)),ruler=()=>pen||paper(8,8);
/** How high a letter stands over and under its line, and how wide a text runs (as on a page: nothing for the dark line around it). */
export const tall=(f,px)=>size[f+px]||=(()=>{const g=ruler();g.font=fontOf(f,px);const m=g.measureText('Hg');return[m.fontBoundingBoxAscent,m.fontBoundingBoxDescent]})();
export const wide=(t,f,px)=>size[f+px+'='+t]??=(()=>{const g=ruler();g.font=fontOf(f,px);if('letterSpacing'in g)g.letterSpacing=f==='big'?(px*.01).toFixed(3)+'px':'0px';const w=g.measureText(t).width;if('letterSpacing'in g)g.letterSpacing='0px';return w})();
function wordOf(t,f,px,w,sh){const m=Math.ceil(w/2+sh*7+1),[a,d]=tall(f,px);return sprite('"'+f+px.toFixed(2)+'|'+w.toFixed(1)+'|'+t,wide(t,f,px)+m*2,a+d+m*2,g=>{g.font=fontOf(f,px);if('letterSpacing'in g)g.letterSpacing=f==='big'?(px*.01).toFixed(3)+'px':'0px';g.lineJoin='miter';g.miterLimit=4;const y=m+a;
 if(w){g.lineWidth=w;g.strokeStyle='#000';if(sh){g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=sh*6;g.shadowOffsetY=sh*4;g.strokeText(t,m,y);g.restore();g.strokeText(t,m,y+sh*2)}g.strokeText(t,m,y)}g.fillStyle='#f00';g.fillText(t,m,y);if('letterSpacing'in g)g.letterSpacing='0px'})}
/** A text: x = its left edge (at 0, .5 middle, 1 right), y = the line the letters stand on. w = the dark line around it, sh = one design dot for its shadow. Around ox oy it grows by k. Numbers are put together from ten digits, everything else is one picture. Returns how wide it is. */
export function word(t,f,px,x,y,{at=0,c='#fffaf0',al=1,w=0,sh=0,k=1,ox=0,oy=0}={}){t=String(t);if(!t||al<.004)return 0;const W=wide(t,f,px),col=rgb(c),m=Math.ceil(w/2+sh*7+1),[a,d]=tall(f,px);let X=x-W*at;const one=(s,X,part)=>{if(!s)return;let cx=X-m+s.w/2,cy=y-a-m+s.h/2;if(k===1){cx=Math.round(cx-s.w/2)+s.w/2;cy=Math.round(cy-s.h/2)+s.h/2}else{cx=ox+(cx-ox)*k;cy=oy+(cy-oy)*k}line(s,cx,cy,k,al,col,0,part)};
 if(!/^[\d/]+$/.test(t)){one(wordOf(t,f,px,w,sh),X,0);return W}
 const L=[...t].map((q,i)=>[wordOf(q,f,px,w,sh),X+(i?wide(t.slice(0,i),f,px):0)]);if(w)for(const[s,x]of L)one(s,x,1);for(const[s,x]of L)one(s,x,2);return W}

/* ---------- a drawing (SVG) as a picture ---------- */
const drawings=new Map();
/** svg = its text, or a function that returns it. It has to be read first, so the first calls return null. */
export function drawing(key,w,h,svg){const s=book.get(key);if(s)return s;let D=drawings.get(key);if(D){if(!D.ok)return null}else{D={ok:false};if(drawings.size>160)drawings.delete(drawings.keys().next().value);drawings.set(key,D);let t=typeof svg==='function'?svg():svg;if(!/xmlns=/.test(t.slice(0,300)))t=t.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');t=t.replace('<svg',`<svg width="${Math.ceil(w)}" height="${Math.ceil(h)}"`);
  D.im=new Image;D.im.onload=()=>{D.ok=true;if(t.includes('<image'))for(const ms of[200,900])setTimeout(()=>drop(key),ms)};D.im.onerror=()=>console.warn('ink',key);D.im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t);return null}      // pictures inside a drawing: Safari has them a moment later
 return sprite(key,w,h,g=>g.drawImage(D.im,0,0,Math.ceil(w),Math.ceil(h)))}

/* ---------- to the card ---------- */
function load(r){if(!sheet){sheet=new THREE.DataTexture(new Uint8Array(AW*AH*4),AW,AH);sheet.minFilter=sheet.magFilter=THREE.LinearFilter;sheet.generateMipmaps=false;sheet.needsUpdate=true;r.initTexture(sheet);mat.uniforms.uA.value=sheet;r.domElement.addEventListener('webglcontextrestored',()=>{sheet=null;wipe()},{once:true})}
 const g=r.getContext();r.state.activeTexture(g.TEXTURE0);r.state.bindTexture(g.TEXTURE_2D,r.properties.get(sheet).__webglTexture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);for(const[s,d]of todo)g.texSubImage2D(g.TEXTURE_2D,0,s.x,s.y,s.w,s.h,g.RGBA,g.UNSIGNED_BYTE,d);todo.length=0}
/** The engine calls this when the picture is done. The list stays until hud.js begins a new one: a picture drawn twice has its HUD twice. */
export function draw(r){if(n){if(!mesh)make();if(todo.length||!sheet)load(r);const ac=r.autoClear,t=r.getRenderTarget();mesh.geometry.instanceCount=n;buf.clearUpdateRanges();buf.addUpdateRange(0,n*N);buf.needsUpdate=true;r.getDrawingBufferSize(mat.uniforms.uS.value);r.autoClear=false;if(t)r.setRenderTarget(null);try{r.render(mesh,cam)}catch(e){console.warn('ink',e.message);(self.__old??={}).ink=true}finally{r.autoClear=ac;if(t)r.setRenderTarget(t)}}
 if(full){wipe()}}
/** Once behind the loading picture, so that the first shot builds nothing. */
export const warm=r=>{n=0;round(-9,-9,2,1,'#fff',0);draw(r);n=0};
export const empty=()=>{n=0};export const count=()=>n;
document.fonts?.addEventListener?.('loadingdone',()=>{for(const k in size)delete size[k];wipe()});

/* ---------- small moves: what Element.animate() does, for things that are not on the page ---------- */
const IDLE={x:0,y:0,px:0,s:1,r:0,o:1,l:1},num=(t,k)=>{const m=new RegExp(k+'\\((-?[\\d.]+)').exec(t);return m?+m[1]:null};
const pose=f=>{const t=f.transform||'',s=num(t,'scale')??1,b=/^scale/.test(t)?s:1,px=/translateX\(-?[\d.]+px/.test(t);return{x:px?0:(num(t,'translateX')||0)/100*b,px:px?num(t,'translateX'):0,y:(num(t,'translateY')||0)/100*b,s,r:(num(t,'rotate')||0)*Math.PI/180,o:f.opacity??1,l:num(f.filter||'','brightness')??1,at:f.offset,e:f.easing}};
const curves={},curve=e=>curves[e]||=(()=>{const m=/cubic-bezier\(([^)]*)\)/.exec(e||'')?.[1].split(',').map(Number)||{ease:[.25,.1,.25,1],'ease-out':[0,0,.58,1],'ease-in':[.42,0,1,1],'ease-in-out':[.42,0,.58,1]}[e];if(!m)return t=>t;const[a,b,c,d]=m,B=(t,p,q)=>3*(1-t)*(1-t)*t*p+3*(1-t)*t*t*q+t*t*t;return x=>{let l=0,h=1;for(let i=0;i<18;i++){const t=(l+h)/2;B(t,a,c)<x?l=t:h=t}return B((l+h)/2,b,d)}})();
export function move(e,frames,o){const F=frames.map(pose),L=F.length-1;F.forEach((f,i)=>f.at??=i/L);(e._moves||=[]).push({F,ms:o.duration,wait:o.delay||0,e:curve(o.easing),t:performance.now()})}
/** Where it is right now: x y = shift in its own widths and heights, px = shift in dots, s = size, r = turn, o = see-through, l = bright. */
export function pos(e){const L=e._moves;if(!L?.length)return IDLE;const now=performance.now(),R={x:0,y:0,px:0,s:1,r:0,o:1,l:1};for(let i=L.length;i--;){const m=L[i],t=(now-m.t-m.wait)/m.ms;if(t>=1){L.splice(i,1);continue}const u=m.e(Math.max(0,t));let j=1;while(j<m.F.length-1&&m.F[j].at<u)j++;const a=m.F[j-1],b=m.F[j],k=curve(a.e)((u-a.at)/((b.at-a.at)||1)),v=p=>a[p]+(b[p]-a[p])*k;for(const p of['x','y','px','r'])R[p]+=v(p);for(const p of['s','o','l'])R[p]*=v(p)}return R}
export const moving=e=>!!e._moves?.length;
