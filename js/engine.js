// The look: renderer, sun and shadows, the sky with its baked clouds (fx/sky.js), environment light, haze, and the picture finish (AO, bloom, film grade, AA).
// Shadows: the arena is drawn ONCE into a big sun map; only moving things are redrawn (second map that follows you). A blurred height map
// from above dims the sky light under roofs. All three ride on directional lights so every normal three.js material gets them for free.
import {Fit} from './fit.js';
import * as THREE from 'three';
import {EffectComposer,RenderPass,EffectPass,Effect,EffectAttribute,BlendFunction,BloomEffect,SMAAEffect,SMAAPreset,EdgeDetectionMode,FXAAEffect} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';import {Shade,LAY} from './fx/shade.js';import {due} from './fx/due.js';
import './tidy.js';import {simpler} from './fx/simpler.js';import {Walls} from './fx/walls.js';import {SEAM,SHADE_GLSL,ASK,CHART,BOARD,Board,chart,blank} from './fx/chart.js';import {light as light_,rowLamps} from './still.js';import {G} from './game/state.js';import {seatOf,withSeat} from './game/seats.js';import {bus,clamp,damp,DEG,load,save,OLD,now,LIVE as LAB,PHONE as ON_PHONE} from './util.js';import {gather} from './fx/movers.js';import {Blur,COC_FN,PACK,NEW as LENS,JOIN,AROUND} from './fx/blur.js';import {shut,openBook,lay,BOOKS,TOP,BOOK_GLSL} from './fx/book.js';import {Sky,SKY_GLSL,lookOf,dropSkies,GRAIN} from './fx/sky.js';import {GpuClock,probe} from './bench.js';

/* ---------- 0. Phones and tablets (util.js decides which these are; everybody can ask G.phone) ---------- */
const PH=G.phone=ON_PHONE;
if(PH){                                                       // no second layer of lacquer and no fuzz: both make every dot work out the light and the mirrored sky once more. kit.js makes plastic a little shinier instead
 const P=THREE.MeshPhysicalMaterial.prototype,C=THREE.ShaderChunk,at='struct PhysicalMaterial {';for(const k of['clearcoat','sheen'])Object.defineProperty(P,k,{configurable:true,get(){return 0},set(v){this['_'+k]=v}});
 C.lights_physical_pars_fragment=C.lights_physical_pars_fragment.replace(at,at+`
#ifndef USE_CLEARCOAT
 float clearcoat;float clearcoatRoughness;
#endif
#ifndef USE_SHEEN
 vec3 sheenColor;float sheenRoughness;
#endif
`)}

/* ---------- 1. Sun rig shader: switched on only in scenes with exactly three shadow lights (ours); menus and card pictures keep stock lighting ---------- */
const WAS={edge:OLD('edge'),buf:OLD('buf'),glow:OLD('glow')};      // ?old=… in the address: the way it was, for measuring
/** The first picture, in real light: 4 bytes a dot instead of 8 (nobody reads its fourth channel). Six, six and five bits of fineness, so whoever paints wide soft gradients into it adds GRAIN. The small stand-in for compiling has the same format, because Apple's driver makes a program anew for every format. */
const slimLight=t=>{if(!WAS.buf){t.texture.format=THREE.RGBFormat;t.texture.type=THREE.UnsignedInt101111Type}return t};
const CALM=/^Apple/.test(globalThis.navigator?.vendor||'')&&/Mac/.test(navigator.platform||'')&&!ON_PHONE;      // Safari on a Mac: see calm()
const RIG='defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3',SC=THREE.ShaderChunk;
SC.dithering_fragment+=`
#if ${RIG}
 ${GRAIN('gl_FragColor.rgb')}
#endif
`;
const LOOK=PH?4:6,SOFT=PH?6:12;                       // looks into the shadow map: first to find what throws the shadow (one near the middle and three round the rim; only where one of those four is in shadow the others too), then to soften its edge. A phone's dots are so small that fewer are enough
const FEW=!OLD('sunlook'),TURN=!OLD('turn'),DARK=!OLD('dark'),disk=(name,n,o)=>`const vec2 ${name}[${n}]=vec2[${n}](${Array.from({length:n},(_,j)=>{const i=o?o[j]:j,q=Math.sqrt((i+.5)/n),t=i*2.3999632;return`vec2(${(q*Math.cos(t)).toFixed(7)},${(q*Math.sin(t)).toFixed(7)})`}).join()});`;      // the places of the looks: worked out once here, and only turned in the shader
const SUN_GLSL=`
#if ${RIG}
 #define BOOK_LOW .58\n #define BOOK_GAIN 2.
${BOOK_GLSL}${SHADE_GLSL} float slopFar=0.,slopFlat=0.;      // 0 near, 1 far: see farDiet
 float sunNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 ${disk('SUN4',4)}
 ${disk('SUNL',LOOK,FEW&&LOOK===6?[0,5,4,3,1,2]:0)}
 ${disk('SUNS',SOFT)}
 // Soft shadow that is crisp where the caster touches the ground and widens with distance. maxR: widest blur (uv), pen: blur per depth (uv).
 ${TURN?'mat2 sunTurn(){float a=sunNoise(gl_FragCoord.xy)*6.2831853,s=sin(a),c=cos(a);return mat2(c,s,-s,c);}':''}
 float sunSoft(sampler2D m,vec3 c,float maxR,float pen,float texel,float bias${TURN?',mat2 T':''}${CHART?',bool still':''}){
  if(c.x<=.001||c.y<=.001||c.x>=.999||c.y>=.999||c.z>=1.)return 1.;
  vec3 dx=dFdx(c),dy=dFdy(c);float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)>1e-18?vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det:vec2(0.);g=clamp(g,-3.,3.);
  float z=c.z-bias;${CHART?`if(still){${ASK}}`:''}${TURN?'':'float a=sunNoise(gl_FragCoord.xy)*6.2831853;mat2 T=mat2(cos(a),sin(a),-sin(a),cos(a));'}
  if(maxR<=0.){float s=0.;for(int i=0;i<4;i++){vec2 o=T*SUN4[i]*(texel*1.6);s+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,c.xy+o)));}return s*.25;}
  float n=0.,sum=0.;
  for(int i=0;i<${LOOK};i++){vec2 o=T*SUNL[i]*maxR;float d=unpackRGBAToDepth(texture2D(m,c.xy+o));if(d<z+dot(o,g)){n+=1.;sum+=d;}${FEW?'if(i==3&&n<.5)return 1.;':''}${FEW&&DARK&&LOOK===6?'if(i==3&&n>3.5&&(z-sum*.25)*pen<maxR*.6)return 0.;':''}}      // all four in shadow, and what throws it so near that its soft edge is narrower than their ring: dark for certain
  if(n<.5)return 1.;if(n>${LOOK-.5})return 0.;
  float r=clamp((z-sum/n)*pen,texel*1.5,maxR),s=0.;
  ${LOOK===6?'if(slopFar>=1.){for(int i=0;i<6;i++){vec2 o=T*SUNL[i]*r;s+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,c.xy+o)));}return s/6.;}':''}
  for(int i=0;i<${SOFT};i++){vec2 o=T*SUNS[i]*r;s+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,c.xy+o)));}
  return s/${SOFT}.;}
 // 0 = roofed over, 1 = open sky. The map holds blurred height and height squared; z is the height of this point in metres.
 float skyOpen(){vec3 c=vDirectionalShadowCoord[2].xyz;vec2 e=smoothstep(vec2(.5),vec2(.46),abs(c.xy-.5));vec2 m=texture2D(directionalShadowMap[2],c.xy).rg;
  float d=m.x-c.z-.35;if(d<=0.)return 1.;float v=max(m.y-m.x*m.x,.02);return mix(1.,v/(v+d*d),e.x*e.y);}
#endif
`;
if(!SC.slopRig){SC.slopRig='1';SC.shadowmap_pars_fragment+=SUN_GLSL;
 const from='#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',at=SC.lights_fragment_begin.indexOf(from),end=SC.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 if(at<0||end<0)console.error('engine: three.js light code changed, sun rig is off');else{const stock=SC.lights_fragment_begin.slice(at,end);
  SC.lights_fragment_begin=SC.lights_fragment_begin.slice(0,at)+`#if ${RIG} && defined( RE_Direct )
 DirectionalLight directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,directLight);
 float sunLit=1.,sunUp=dot(geometryNormal,directLight.direction);
 if(receiveShadow&&sunUp>0.){${TURN?'mat2 T=sunTurn();':''}
  sunLit=sunSoft(directionalShadowMap[0],vDirectionalShadowCoord[0].xyz,directionalLightShadows[0].shadowRadius,directionalLightShadows[0].shadowIntensity,1./directionalLightShadows[0].shadowMapSize.x,directionalLightShadows[0].shadowBias${TURN?',T':''}${CHART?',true':''});
  if(sunLit>0.${BOARD?'&&!nobody(vDirectionalShadowCoord[1].xy)':''})sunLit*=sunSoft(directionalShadowMap[1],vDirectionalShadowCoord[1].xyz,directionalLightShadows[1].shadowRadius,directionalLightShadows[1].shadowIntensity,1./directionalLightShadows[1].shadowMapSize.x,directionalLightShadows[1].shadowBias${TURN?',T':''}${CHART?',false':''});
  directLight.color*=sunLit;}
 ${OLD('lobes')?'':'if(sunLit>0.&&sunUp>0.)'}RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 #pragma unroll_loop_start
 for ( int i = 3; i < NUM_DIR_LIGHTS; i ++ ) {
  getDirectionalLightInfo(directionalLights[ i ],directLight);RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 }
 #pragma unroll_loop_end
#else
${stock}
#endif
`+SC.lights_fragment_begin.slice(end);
  // a small lamp costs nothing where it does not reach or where the surface looks away from it (the flashes of guns and blasts wait at zero all the time)
  SC.lights_pars_begin=SC.lights_pars_begin.replace(/light\.color = pointLight\.color;/,'if(dot(lVector,lVector)>=pointLight.distance*pointLight.distance&&pointLight.distance>0.||pointLight.color==vec3(0.)){light.color=vec3(0.);light.visible=false;return;}$&');
  const p0=SC.lights_fragment_begin.indexOf('getPointLightInfo('),p1=SC.lights_fragment_begin.indexOf('RE_Direct(',p0);if(p0>0&&p1>0)SC.lights_fragment_begin=SC.lights_fragment_begin.slice(0,p1)+'if(directLight.visible&&dot(geometryNormal,directLight.direction)>0.)'+SC.lights_fragment_begin.slice(p1);
  surfaceDiet();farDiet();SC.lights_fragment_begin=SC.lights_fragment_begin.replace('#if defined( USE_LIGHT_PROBES )',`#if defined( USE_LIGHT_PROBES ) && !( ${RIG} )`);rowLamps(SC);
  SC.lights_fragment_maps+=`
#if ${RIG} && defined( RE_IndirectDiffuse )
 float openSky;
 if(directionalLightShadows[2].shadowBias>.5){vec4 A=texture(slopBook,vDirectionalShadowCoord[2].xyz);vec3 D=texture(slopSide,vDirectionalShadowCoord[2].xyz).xyz*2.-1.;openSky=A.a;      // the book (fx/book.js)
  float roof=mix(BOOK_LOW,1.,openSky);irradiance*=roof;iblIrradiance=iblIrradiance*roof+A.rgb*A.rgb*(${TOP.toFixed(1)}*BOOK_GAIN*max(1.+2.*dot(D,(vec4(geometryNormal,0.)*viewMatrix).xyz),0.));
 }else{openSky=skyOpen();float roof=mix(.62,1.,openSky);irradiance*=roof;iblIrradiance*=roof;}
 #if defined( RE_IndirectSpecular )
  radiance*=mix(.42,1.,openSky);clearcoatRadiance*=mix(.42,1.,openSky);
 #endif
#endif
`}}

/* ---------- 1b. The same light for less. Every solid dot of the picture runs this, so each line counts. ?old=lobes,lamps,mirror gives three.js' own way back ---------- */
function surfaceDiet(){const swap=(k,from,to,f)=>{const s=SC[k],a=s.indexOf(from),b=s.indexOf(to,a+1);if(a<0||b<0)return console.error('engine: three.js light code changed: '+k);SC[k]=s.slice(0,a)+f(s.slice(a,b))+s.slice(b)},ODD='defined( USE_ANISOTROPY ) || defined( USE_IRIDESCENCE )';
 // the shine of one light. The half-way vector is never built: |L+V|^2 = 2+2LV, so its angles follow from three dot products. Same result as three.js, body and lacquer share what they can
 if(!OLD('lobes'))swap('lights_physical_pars_fragment','void RE_Direct_Physical(','void RE_IndirectDiffuse_Physical(',stock=>`#if ${ODD}
${stock}
#else
float slopShine(float a,float nl,float nr,float h){float q=a*a,s=max(nl+nr,0.),d=min(s*s/h,1.)*(q-1.)+1.,v=saturate(nr),l=saturate(nl);return RECIPROCAL_PI*.5*q/(d*d*max(l*sqrt(q+(1.-q)*v*v)+v*sqrt(q+(1.-q)*l*l),EPSILON));}
void RE_Direct_Physical(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
 vec3 L=directLight.direction;float nl=dot(geometryNormal,L);if(nl<=0.)return;
 float h=max(2.+2.*dot(L,geometryViewDir),1e-5),vh=.5*sqrt(h),f=exp2((-5.55473*vh-6.98316)*vh);vec3 I=nl*directLight.color;
 reflectedLight.directDiffuse+=I*BRDF_Lambert(material.diffuseColor);
 reflectedLight.directSpecular+=I*(material.specularColor*(1.-f)+material.specularF90*f)*slopShine(material.roughness*material.roughness,nl,dot(geometryNormal,geometryViewDir),h);
 #ifdef USE_CLEARCOAT
  float cl=dot(geometryClearcoatNormal,L);clearcoatSpecularDirect+=directLight.color*(saturate(cl)*slopShine(material.clearcoatRoughness*material.clearcoatRoughness,cl,dot(geometryClearcoatNormal,geometryViewDir),h))*(material.clearcoatF0*(1.-f)+material.clearcoatF90*f);
 #endif
 #ifdef USE_SHEEN
  sheenSpecularDirect+=I*BRDF_Sheen(L,geometryViewDir,geometryNormal,material.sheenColor,material.sheenRoughness);
 #endif
}
#endif
`);
 // lamps: three sums and one question each, all else only within reach and on the side that faces it. What does not depend on the lamp is worked out once. Every lamp needs a reach (distance)
 if(!OLD('lamps'))swap('lights_fragment_begin','#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )','#if ( NUM_SPOT_LIGHTS > 0 )',stock=>`#if ${RIG} && NUM_POINT_LIGHTS > 0 && NUM_POINT_LIGHT_SHADOWS == 0 && defined( STANDARD ) && defined( RE_Direct ) && !defined( USE_SHEEN ) && !( ${ODD} )
 if(slopLit>0.){vec3 lit=vec3(0.),shine=vec3(0.);float nr=dot(geometryNormal,geometryViewDir),nv=saturate(nr),a=material.roughness*material.roughness,q=a*a,gv=sqrt(q+(1.-q)*nv*nv);
 #ifdef USE_CLEARCOAT
  vec3 coat=vec3(0.);float cr=dot(geometryClearcoatNormal,geometryViewDir),cv=saturate(cr),ca=material.clearcoatRoughness*material.clearcoatRoughness,cq=ca*ca,cg=sqrt(cq+(1.-cq)*cv*cv);
 #endif
${OLD('burn')?'\n #pragma unroll_loop_start\n for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {':' for(int i=0;i<NUM_POINT_LIGHTS;i++){if(float(i)>=slopLit)break;'}
  ${DARK?'if(pointLights[ i ].color.g>0.)':''}{vec3 l=pointLights[ i ].position-geometryPosition;float e=dot(l,l),w=pointLights[ i ].distance;w*=w;
  if(e<w){float nl=dot(geometryNormal,l);vec3 C=pointLights[ i ].color;if(nl>0.&&C.g>0.){
   float k=inversesqrt(e),t=e/w;nl*=k;t=1.-t*t;C*=t*t/max(pow(e,.5*pointLights[ i ].decay),.01);vec3 I=C*nl;lit+=I;
   float h=max(2.+2.*k*dot(l,geometryViewDir),1e-5),vh=.5*sqrt(h),f=exp2((-5.55473*vh-6.98316)*vh),s=max(nl+nr,0.),d=min(s*s/h,1.)*(q-1.)+1.;
   shine+=I*(material.specularColor*(1.-f)+material.specularF90*f)*(q/(d*d*max(nl*gv+nv*(nl*(1.-a)+a),EPSILON)));
   #ifdef USE_CLEARCOAT
    float cl=k*dot(geometryClearcoatNormal,l);s=max(cl+cr,0.);cl=saturate(cl);d=min(s*s/h,1.)*(cq-1.)+1.;coat+=C*(cl*(.04+.96*f)*cq/(d*d*max(cl*cg+cv*(cl*(1.-ca)+ca),EPSILON)));
   #endif
  }}}
 }
${OLD('burn')?'\n #pragma unroll_loop_end':''}
 reflectedLight.directDiffuse+=lit*BRDF_Lambert(material.diffuseColor);reflectedLight.directSpecular+=shine*(.5*RECIPROCAL_PI);
 #ifdef USE_CLEARCOAT
  clearcoatSpecularDirect+=coat*(.5*RECIPROCAL_PI);
 #endif
 }
#else
${stock}
#endif
`);
 // the mirrored sky: three.js reads two blurs of it and mixes them, for the body and again for the lacquer. Here the mix happens only in the middle of the way from one blur to the next, and matt things (4 percent mirror, blurred to nothing) take the read that lights them anyway
 // the light of the whole sky on a surface is so soft that nine numbers a colour hold all of it (skySums below): no look into its picture and no search for the right side of the cube. The body under a lacquer mirrors what the lacquer mirrors: one look for both
 if(!OLD('mirror')){const at=`#if ${RIG} && defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectSpecular ) && !defined( USE_ANISOTROPY ) && !defined( USE_LIGHTMAP )`;
  SC.lights_physical_pars_fragment+=`
#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
 #if ${RIG} && defined( USE_LIGHT_PROBES )
  #ifndef SUN_DIR
   #define SUN_DIR directionalLights[0].direction
   #define SUN_COL directionalLights[0].color
  #endif
  vec3 slopAir(vec3 v){float y=dot(v,viewMatrix[1].xyz),d=dot(v,SUN_DIR),yy=y*y,dd=d*d;return max(lightProbe[0]+y*lightProbe[1]+yy*lightProbe[2]+(yy*y)*lightProbe[3]+d*lightProbe[4]+dd*lightProbe[5]+(dd*d)*lightProbe[6]+(d*y)*lightProbe[7]+(d*yy)*lightProbe[8],0.)*envMapIntensity;}
 #else
  #define slopAir(v) slopSky(v,cubeUV_m0)
 #endif
 vec3 slopSky(vec3 d,float mip){return bilinearCubeUV(envMap,envMapRotation*inverseTransformDirection(d,viewMatrix),mip)*envMapIntensity;}
 vec3 slopMirror(vec3 V,vec3 N,float r){vec3 d=normalize(mix(reflect(-V,N),N,r*r));float m=clamp(roughnessToMip(r),cubeUV_m0,CUBEUV_MAX_MIP),i=floor(m),f=saturate((m-i)*4.-1.5);
  if(f<=0.)return slopSky(d,i);if(f>=1.)return slopSky(d,i+1.);return mix(slopSky(d,i),slopSky(d,i+1.),f);}
#endif
`;
  SC.lights_fragment_maps=at+`
 {vec3 air=slopAir(geometryNormal);iblIrradiance+=PI*air;bool matt=material.specularColor.g<.1;
 ${OLD('onecoat')?'':`#ifdef USE_CLEARCOAT
  if(material.clearcoat>0.)clearcoatRadiance+=slopMirror(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);
  if(matt&&material.clearcoat>.25)radiance+=clearcoatRadiance;else
 #endif
 `}if(matt&&material.roughness>=(slopFar>=1.?.5:.8))radiance+=air;else{vec3 see=slopMirror(geometryViewDir,geometryNormal,material.roughness);if(matt&&slopFar>0.&&material.roughness>=.5)see=mix(see,air,slopFar);radiance+=see;}}
 ${OLD('onecoat')?`#ifdef USE_CLEARCOAT
  clearcoatRadiance+=slopMirror(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);
 #endif`:''}
#else
`+SC.lights_fragment_maps+`
#endif
`}}

/** FAR AWAY (?old=far, live: self.__old.far=true): past FAR metres a scratch or a pore is smaller than a dot, yet its two pictures are the dearest reads of the whole surface. There a surface keeps its colour picture and its shape, and takes its evenness from the smallest copy; the last third of the way melts from one to the other. The distance sits in two unused numbers of the third sun (skyLight.shadow.radius and .intensity), so it can differ from view to view. */
// What is carved into a surface (its tiles, its bricks) shows for longer than scratches do: a roof 17 m away went flat without it. So that goes only at CARVED metres (melting from two thirds of the way).
export const FAR=15,CARVED=45;
function farDiet(){const swap=(k,a,b)=>{if(!SC[k].includes(a))return console.error('engine: three.js surface code changed: '+k);SC[k]=SC[k].replace(a,b)},far=`#if ${RIG}`;
 swap('roughnessmap_fragment','float roughnessFactor = roughness;',`float roughnessFactor = roughness;
${far}
 {float s=length(vViewPosition);slopFar=smoothstep(.68,1.,s/directionalLightShadows[2].shadowRadius);slopFlat=smoothstep(.68,1.,s/directionalLightShadows[2].shadowIntensity);}
#endif`);
 swap('roughnessmap_fragment','vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );',`${far}
 vec4 texelRoughness;if(slopFar<1.)texelRoughness=texture2D(roughnessMap,vRoughnessMapUv);if(slopFar>0.){vec4 q=textureLod(roughnessMap,vRoughnessMapUv,99.);texelRoughness=slopFar<1.?mix(texelRoughness,q,slopFar):q;}
#else
 vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
#endif`);
 swap('normal_fragment_maps','vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',`${far}
 if(slopFlat<1.){
#endif
 vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;`);
 swap('normal_fragment_maps','normal = normalize( tbn * mapN );',`${far}
 mapN=mix(mapN,vec3(0.,0.,1.),slopFlat);
#endif
 normal = normalize( tbn * mapN );
${far}
 }
#endif`)}

/** The blurriest picture of the sky (6 sides of 16 dots in the corner of the PMREM sheet) as nine numbers a colour, fitted by least squares. A sky changes with height (y) and toward the sun (d), so the nine go with 1, y, yy, yyy, d, dd, ddd, dy, dyy: 2 to 3 percent off, 6 in the dark Slop Palace (the usual x, y, z formula: 6 to 19). t: the sheet, sun: where it stands, out: nine vectors. Returns the mean error as a share of the mean light. */
export function skySums(r,t,sun,out){const g=r.getContext(),pb=g.getParameter(g.PIXEL_PACK_BUFFER_BINDING),px=new Float32Array(48*32*4),A=[...Array(9)].map(()=>new Float64Array(12)),B=new Float64Array(9),all=[];r.setRenderTarget(t);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.readPixels(288,t.height-64,48,32,g.RGBA,g.FLOAT,px);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,pb);
 for(let f=0;f<6;f++)for(let j=1;j<15;j++)for(let i=1;i<15;i++){const s=(i-.5)/7-1,q=(j-.5)/7-1,l=1/Math.sqrt(1+s*s+q*q),[x,y,z]=[[1,q,s],[-s,1,-q],[-s,q,1],[-1,q,-s],[-s,-1,q],[s,q,-1]][f].map(v=>v*l),o=((f>2?16:0)+j)*192+((f%3)*16+i)*4,c=[px[o],px[o+1],px[o+2]],w=l*l*l;
  const d=x*sun.x+y*sun.y+z*sun.z;B.set([1,y,y*y,y*y*y,d,d*d,d*d*d,d*y,d*y*y]);all.push([B.slice(),c]);for(let a=0;a<9;a++){for(let b=0;b<9;b++)A[a][b]+=w*B[a]*B[b];for(let k=0;k<3;k++)A[a][9+k]+=w*B[a]*c[k]}}
 for(let a=0;a<9;a++){let p=a;for(let b=a+1;b<9;b++)if(Math.abs(A[b][a])>Math.abs(A[p][a]))p=b;[A[a],A[p]]=[A[p],A[a]];for(let b=0;b<9;b++)if(b!==a){const k=A[b][a]/A[a][a];for(let c=a;c<12;c++)A[b][c]-=k*A[a][c]}}
 for(let a=0;a<9;a++)out[a].set(A[a][9]/A[a][a],A[a][10]/A[a][a],A[a][11]/A[a][a]);
 let e=0,m=0;for(const[b,c]of all){let v=0;for(let a=0;a<9;a++)v+=b[a]*out[a].y;e+=Math.abs(v-c[1]);m+=c[1]}return m>0?e/m:NaN}

/* ---------- 2. Sky: lives in fx/sky.js (colours of each arena, real clouds baked once, the dome) ---------- */

/* ---------- 3. Picture finish ---------- */
/** Haze: reads depth, mixes toward the sky colour in that direction, thinner high up. Runs first, before bloom. */
class HazeEffect extends Effect{constructor(sky,lens,n8=OLD('ao')){const v=()=>new THREE.Uniform(new THREE.Vector3());
 super('Haze',SKY_GLSL+`uniform vec3 uCam,uF,uR,uU,uFog,uMistCol,uRoofR;uniform vec2 uFogR;uniform vec4 uMist,uShade;uniform vec3 uHalf;uniform sampler2D uRoof;uniform highp sampler2D tShade,tDeep;
  /* how blurred this dot will be, for fx/blur.js: here depth and place are at hand anyway */
  uniform sampler2D tM;uniform vec4 uRect,uW,uStand;uniform vec2 uNF;uniform vec3 uFocus,uLens;uniform float uReady;uniform vec4 uGun;
`+COC_FN+PACK+JOIN()+(n8?`
  /* The ambient shadow comes from n8ao and is laid on here. It is worked out at half size. Of the four nearest spots only those lying on the same surface as this dot count, so its edges stay where the full-size depth has them; where none does (a rim one dot wide) the lightest one speaks, or dark specks would sit on outlines. */
  float shade(vec2 uv,float z){if(uHalf.z<=0.)return texture2D(tShade,uv).r;ivec2 n=textureSize(tShade,0);vec2 q=uv*vec2(n)-.5,f=fract(q),t;ivec2 b=ivec2(floor(q)),p;vec3 P=vec3((uv*2.-1.)*uHalf.xy,-1.)*z;float s=0.,g=0.,h=0.,k=1./(.004+.0025*z);
   for(int i=0;i<4;i++){ivec2 c=ivec2(i&1,i>>1);p=clamp(b+c,ivec2(0),n-1);vec4 a=texelFetch(tShade,p,0);t=((vec2(p)+.5)/vec2(n)*2.-1.)*uHalf.xy;float e=dot(vec3(t,-1.)*-getViewZ(texelFetch(tDeep,p,0).r)-P,a.gba*2.-1.)*k;
    vec2 l=mix(1.-f,f,vec2(c));float w=(l.x*l.y+.02)/(1.+e*e*e*e);s+=a.r*w;g+=w;h=max(h,a.r);}return mix(h,s/g,min(g*8.,1.));}`:LAY)+`
  void ${LENS?'airImage':'mainImage'}(const in vec4 src,const in vec2 uv,const in float depth,out vec4 o){vec4 i=src;${LENS?'':'if(uReady>0.)i.a=pack(uv,depth,uGun.x);'}${n8?'':LENS?'vec2 dQ=dG;':'vec2 dQ=vec2(dFdx(depth),dFdy(depth))*(1./cameraFar-1./cameraNear);'}if(depth>=.9999999){o=i;return;}
   vec3 ray=uF+(uv.x*2.-1.)*uR+(uv.y*2.-1.)*uU;float z=-getViewZ(depth);if(uShade.w>0.)i.rgb*=mix(uShade.rgb,vec3(1.),pow(shade(${n8?'uv,z':'1./z,dQ'}),uShade.w));vec3 w=ray*z;float dist=length(w),y=uCam.y+w.y;vec3 d=w/max(dist,.001);
   float x=max(dist-uFogR.x,0.)/max(uFogR.y-uFogR.x,1.);float f=1.-exp(-x*x*2.1-x*.2);f*=mix(1.,.55,smoothstep(8.,90.,y));f=max(f,.085*(1.-exp(-max(dist-6.,0.)/45.)));
   vec3 c=mix(uFog,skyColor(normalize(vec3(d.x,clamp(d.y,0.,.12),d.z))),.6);vec3 b=i.rgb;
   if(uMist.x>0.){float a=max(uCam.y,-1.)/uMist.y,e=max(y,-1.)/uMist.y,k=e-a,n=dist*(abs(k)>.01?(exp(-a)-exp(-e))/k:exp(-a));                     // fog on the ground at night: thin above the knees, only under the open sky, drifting in banks
    vec3 p=uCam+w;float t=uMist.z,open=1.-smoothstep(.4,1.8,texture2D(uRoof,vec2(p.x*uRoofR.x+uRoofR.y,uRoofR.z-p.z*uRoofR.x)).r-y),q=.62+.38*sin(p.x*.23+t*.21+1.6*sin(p.z*.17-t*.13))*sin(p.z*.29-t*.16+1.3*sin(p.x*.13+t*.09));
    b=mix(b,uMistCol*(.8+.2*q),min(1.-exp(-n*.085*q),.62)*uMist.x*mix(.12,1.,open));}
   o=vec4(mix(b,c,min(f,.97)),i.a);}`+AROUND,
  {blendFunction:BlendFunction.SRC,attributes:EffectAttribute.DEPTH,uniforms:new Map([...['uTop','uHor','uGround','uSunCol','uSunDir'].map(k=>[k,sky.u[k]]),['uCam',v()],['uF',v()],['uR',v()],['uU',v()],['uFog',new THREE.Uniform(new THREE.Color())],['uFogR',new THREE.Uniform(new THREE.Vector2(40,200))],['uMist',new THREE.Uniform(new THREE.Vector4(0,1,0,0))],['uMistCol',new THREE.Uniform(new THREE.Color())],['uRoof',new THREE.Uniform(null)],['uRoofR',new THREE.Uniform(new THREE.Vector3())],['tShade',new THREE.Uniform(null)],['uShade',new THREE.Uniform(new THREE.Vector4())],['tDeep',new THREE.Uniform(null)],['uHalf',new THREE.Uniform(new THREE.Vector3())],['uReady',new THREE.Uniform(0)],...['tM','uRect','uW','uStand','uNF','uFocus','uLens','uGun',...(LENS?['tFar','tN','uStep','uWide']:[])].map(k=>[k,lens.u[k]])])});if(LENS)lens.hazy(this.fragmentShader,this.uniforms)}
 aim(c){const U=this.uniforms,e=c.matrixWorld.elements,t=Math.tan(c.fov*DEG/2)/c.zoom;U.get('uCam').value.setFromMatrixPosition(c.matrixWorld);U.get('uF').value.set(-e[8],-e[9],-e[10]);U.get('uR').value.set(e[0],e[1],e[2]).multiplyScalar(t*c.aspect);U.get('uU').value.set(e[4],e[5],e[6]).multiplyScalar(t)}}
/** Film curve and grade. Colours stay saturated (toys), whites roll off softly, shadows lift toward cool blue, lights lean warm. Output is gamma 2 for AA. */
class FilmEffect extends Effect{constructor(){super('Film',`uniform float uExp,uGrey,uPop,uCool;uniform vec3 uTune;
  vec3 curve(vec3 x){const float P=1.,a=1.04,m=.2,l=.36,c=1.18;float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1);
   vec3 w0=1.-smoothstep(0.,m,x),w2=step(m+l0,x),w1=1.-w0-w2;return m*pow(x/m,vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(-C2*(x-S0)/P))*w2;}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=max(i.rgb,0.)*uExp*uTune.x*(1.+uPop*.22);if(!(c.r<1e5&&c.g<1e5&&c.b<1e5))c=vec3(0.);
   float pk=max(c.r,max(c.g,c.b));c=mix(c,vec3(pk),smoothstep(2.2,14.,pk)*.5);c=curve(c);                 // very bright things burn toward white
   float l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(.0065,.0085,.019)*pow(1.-l,5.);                       // lifted cool shadows
   c*=mix(vec3(1.),vec3(1.025,1.,.955),smoothstep(.12,.8,l))*mix(vec3(1.),vec3(.88,.985,1.13),uCool);   // uCool: the night, cooler the more you are hurt
   float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,(1.+.16*(1.-sat)+uPop*.15)*(1.-uGrey)*uTune.z);   // lift dull colours more than loud ones
   c=sqrt(clamp(c,0.,1.));if(uTune.y!=1.)c=clamp((c-.45)*uTune.y+.45,0.,1.);o=vec4(c,i.a);}`,{blendFunction:BlendFunction.SRC,uniforms:new Map([['uExp',new THREE.Uniform(1.16)],['uGrey',new THREE.Uniform(0)],['uPop',new THREE.Uniform(0)],['uCool',new THREE.Uniform(0)],['uTune',new THREE.Uniform(new THREE.Vector3(1,1,1))]])})}}
/** Smoothing edges from one look round the dot, so it fits into the pass that sharpens (which has fetched the four neighbours anyway). After Timothy Lottes' FXAA 3.11, with two changes: the edge is searched in the one colour channel that differs most, so a red outline on grass of the same brightness counts too, and thin lines keep more of their strength. Dots without an edge, four of five, cost nothing extra. */
const EDGE=`float along(vec3 q,int k){return k<1?q.r:k<2?q.g:q.b;}
  vec3 even(vec2 uv,vec3 c,vec3 a,vec3 b,vec3 d,vec3 f,vec3 lo,vec3 hi){vec3 g=hi-lo;float e=max(g.r,max(g.g,g.b));if(e<max(.05,.09*max(hi.r,max(hi.g,hi.b))))return c;
   int k=g.g>=g.r&&g.g>=g.b?1:g.r>=g.b?0:2;vec2 t=texelSize;float M=along(c,k),R=along(a,k),L=along(b,k),U=along(d,k),D=along(f,k);
   float ru=along(textureLod(inputBuffer,uv+t,0.).rgb,k),ld=along(textureLod(inputBuffer,uv-t,0.).rgb,k),rd=along(textureLod(inputBuffer,uv+vec2(t.x,-t.y),0.).rgb,k),lu=along(textureLod(inputBuffer,uv+vec2(-t.x,t.y),0.).rgb,k);
   bool flat_=abs(lu+ld-2.*L)+2.*abs(U+D-2.*M)+abs(ru+rd-2.*R)>=abs(lu+ru-2.*U)+2.*abs(L+R-2.*M)+abs(ld+rd-2.*D);
   float n=flat_?D:L,p=flat_?U:R,gn=abs(n-M),gp=abs(p-M);bool low=gn>=gp;float s=(flat_?t.y:t.x)*(low?-1.:1.),mid=.5*((low?n:p)+M),G=max(gn,gp),lim=.25*G;
   vec2 w=flat_?vec2(t.x,0.):vec2(0.,t.y),o=uv+(flat_?vec2(0.,s*.5):vec2(s*.5,0.));float dn=1.,dp=1.,en=0.,ep=0.,sn=0.,sp=0.;bool on=true,op=true;
   for(int i=0;i<10;i++){float r=i<5?0.:.17;if(on){en=along(textureLod(inputBuffer,o-w*(dn-r),0.).rgb,k)-mid;on=abs(en)<lim;}if(op){ep=along(textureLod(inputBuffer,o+w*(dp-r),0.).rgb,k)-mid;op=abs(ep)<lim;}if(!on&&!op)break;float q=i<4?1.:i<5?1.5:i<8?2.:4.;if(on){dn+=q;sn=q;}if(op){dp+=q;sp=q;}}
   if(!on){if(sn<1.2)dn-=.5;else{float q=along(textureLod(inputBuffer,o-w*(dn-.5),0.).rgb,k)-mid;if(abs(q)>=lim){en=q;dn-=sn>2.?2.:1.;}}}                    // from the sixth dot on each look sees two at once, the nearer one twice as strong (evenly, a crossing line one dot wide would cancel itself out); one more look at the nearer tells which is the end, or long edges get a dotted seam
   if(!op){if(sp<1.2)dp-=.5;else{float q=along(textureLod(inputBuffer,o+w*(dp-.5),0.).rgb,k)-mid;if(abs(q)>=lim){ep=q;dp-=sp>2.?2.:1.;}}}
   float near=min(dn,dp),x=((dn<dp?en:ep)<0.)!=(M<mid)?.5-near/(dn+dp):0.,v=clamp(abs((2.*(U+D+L+R)+ru+ld+rd+lu)/12.-M)/e,0.,1.);v=v*v*(3.-2.*v);x=max(x,v*v*.5);
   return textureLod(inputBuffer,uv+(flat_?vec2(0.,x*s):vec2(x*s,0.)),0.).rgb;}`;
/** The same as a pass of its own, for pictures softer than the screen (adaptive sharpness): edges are smoothed first and enlarged afterwards. Half of the sharpening happens here too, where the neighbours are true neighbours: what enlarging wipes away cannot be sharpened back. Costs nothing, the looks are there already. */
class EdgeEffect extends Effect{constructor(dial=new THREE.Uniform(0)){super('Edge',EDGE+`uniform float uSharp;
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=i.rgb,a=texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb,b=texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb,d=texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb,f=texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb;
   vec3 lo=min(c,min(min(a,b),min(d,f))),hi=max(c,max(max(a,b),max(d,f)));c=even(uv,c,a,b,d,f,lo,hi);o=vec4(clamp(c+(c-(a+b+d+f)*.25)*uSharp*.55,lo,hi),i.a);}`,{blendFunction:BlendFunction.SRC,attributes:EffectAttribute.CONVOLUTION,uniforms:new Map([['uSharp',dial]])})}}
/** Last pass: dash blur, sharpening, vignette, hurt edge, dither. twin: another one whose dials this one shares; it smooths the edges in the same go. */
class LensEffect extends Effect{constructor(twin){super('Lens',(twin?EDGE:'')+`uniform float uBlur,uSharp,uHurt,uLow,uVig,uDusk;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=i.rgb;vec2 q=uv-.5;float n=ign(gl_FragCoord.xy),e=dot(q,q);
   ${twin?'':'if(uSharp>0.)'}{vec3 a=texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb,b=texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb,d=texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb,f=texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb;
    vec3 lo=min(c,min(min(a,b),min(d,f))),hi=max(c,max(max(a,b),max(d,f)));${twin?'c=even(uv,c,a,b,d,f,lo,hi);':''}c=clamp(c+(c-(a+b+d+f)*.25)*uSharp,lo,hi);}
   if(uBlur>.004){vec2 g=q*q;float k=uBlur*smoothstep(.0162,.11,dot(g,g));                                 // a rounded frame: nothing inside the middle 60 percent, full only in the corners
    if(k>.004){vec3 s=c;float w=1.;for(int j=1;j<16;j++){float t=(float(j)-n)/15.,a=1.-t*.85;s+=texture2D(inputBuffer,uv-q*k*.055*t).rgb*a;w+=a;}c=s/w;}}                          // 15 looks along at most 3 percent of the picture, fading out: a pull, never a second copy
   c*=c;vec2 v=q*vec2(1.,.92);float g=smoothstep(.16,.62,dot(v,v)*1.15);c*=1.-uVig*g;
   float h=max(uHurt,uLow)*smoothstep(.1,.5,e);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.25,.22,.16)+vec3(.09,.004,.0),clamp(h,0.,.85));
   if(uDusk>0.){float t=min(1.,length((uv-vec2(.5,.48))/vec2(.5,.52))*.70710678);c=max(c,0.);                 // the dark behind the cards: the gradient of .dr-dusk (ui/draft.js, 1c4a7c59 to 0f2c508f), laid over the picture the way the page does it, in the screen's own numbers
    vec3 s=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));s=s*(1.-uDusk*mix(.349020,.560784,t))+uDusk*mix(vec3(.038324,.101284,.169720),vec3(.032987,.096763,.175932),t);c=mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(.04045,s));}
   c+=(n-.5)/255.*(2.*sqrt(c)+.03);o=vec4(max(c,0.),1.);}`,{blendFunction:BlendFunction.SRC,attributes:EffectAttribute.CONVOLUTION,
  uniforms:twin?new Map(twin.uniforms):new Map([['uBlur',new THREE.Uniform(0)],['uSharp',new THREE.Uniform(.35)],['uHurt',new THREE.Uniform(0)],['uLow',new THREE.Uniform(0)],['uVig',new THREE.Uniform(.3)],['uDusk',new THREE.Uniform(0)]])})}}

/* ---------- 4. Graphics options ---------- */
/** The four quality steps, as single options. The settings menu (ui/settings.js, PRESETS) has the last word; these stand in when it is not there. */
export const STEPS={low:{shadows:'low',ao:'off',aa:'fxaa',bloom:.7,dof:false,resScale:.8},medium:{shadows:'medium',ao:'low',aa:'smaa',bloom:1,dof:true,resScale:.9},
 high:{shadows:'high',ao:'high',aa:'smaa',bloom:1,dof:true,resScale:1},ultra:{shadows:'ultra',ao:'high',aa:'smaaultra',bloom:1,dof:true,resScale:1}},ORDER=['low','medium','high','ultra'];
const SHADOWS={off:{sun:0,live:0,every:1,soft:0},low:{sun:2048,live:1024,every:2,soft:0},medium:{sun:3072,live:1024,every:2,soft:1},high:{sun:4096,live:2048,every:1,soft:1},ultra:{sun:6144,live:3072,every:1,soft:1}};   // sun: the arena, drawn once. live: moving things. every: how many pictures one live map serves
/** The same four steps on a phone or tablet: a tenth of a PC's strength, dots a third the size. No contact shadows and no lens blur below 'high', smaller shadow maps, moving shadows every second picture. */
export const PHONE={low:{shadows:'low',ao:'off',aa:'fxaa',bloom:.7,dof:false,effects:'low',resScale:1},medium:{shadows:'medium',ao:'off',aa:'fxaa',bloom:.9,dof:false,effects:'medium',resScale:1},
 high:{shadows:'high',ao:'low',aa:'smaa',bloom:1,dof:true,effects:'high',resScale:1},ultra:{shadows:'ultra',ao:'low',aa:'smaa',bloom:1,dof:true,effects:'high',resScale:1}};
const SHADOWS_PH={off:SHADOWS.off,low:{sun:1536,live:512,every:2,soft:0},medium:{sun:2048,live:1024,every:2,soft:1},high:{sun:2560,live:1024,every:2,soft:1},ultra:{sun:3072,live:1536,every:1,soft:1}},
 DOTS_PH={low:.8e6,medium:1.15e6,high:1.5e6,ultra:2.2e6};       // dots of the whole picture; a tablet, whose page is up to three times as large, gets up to half as many again
const CAP={low:1,medium:1.25,high:1.5,ultra:2},DOTS={low:2.1e6,medium:3.7e6,high:5e6,ultra:8.3e6};   // resolution 'native' has a limit, or a 4K TV would draw four times as much as the eye can see from the sofa. A chosen number of lines ignores it
/** Picture dots per page dot. On a 4K screen the finished picture has a limit, whatever Windows' scale says; on phones and laptops (small screen, tiny dots) the page dot has one. */
export const density=(w,h,d,base,screenDots=w*h*d*d)=>screenDots>7e6?Math.min(d,Math.sqrt(DOTS[base]/(w*h))):Math.min(d,CAP[base]);
/** What gets cheaper with more views. All views together have as many dots as one big one, so sharpness is nearly free to keep; what costs is everything done once per view. */
const SPLIT=n=>n<2?{ao:2,dof:1,rush:1,glow:6,sharp:1}:n<3?{ao:1,dof:1,rush:1,glow:6,sharp:1}:n<5?{ao:0,dof:0,rush:0,glow:5,sharp:1}:{ao:0,dof:0,rush:0,glow:4,sharp:.9};
const r1=v=>Math.round(v*10)/10,num=(v,d)=>Number.isFinite(+v)&&v!==null&&v!==''?+v:d,GAP=0x141a24,SPARE=0x6fa8d8;

/** Adaptive sharpness: decides from many pictures, never from one, jumps straight to the size that fits, then waits. It only acts when pictures really come late AND the graphics card is the reason.
 *  A bored card lowers its own clock and then looks busy, and a slow screen makes every picture look late: neither is a reason to blur the game. */
const KEEP=OLD('keepdepth'),OLDCARDS=OLD('cards');
export class Pacer{
 constructor(quick=false,old=false){this.quick=quick;this.old=old||quick;this.few=quick?18:45;this.F=.24;this.B=.76;/* what a picture costs, split: the share that stays whatever the sharpness, and the share that goes with the dots (measured on an M4; tune() in class Engine puts in this machine's own) */this.iv=new Float32Array(60);this.g=new Float32Array(31);this.sort=new Float32Array(60);this.scale=1;this.relief=0;this.changes=0;this.rest=quick?12:20;this.forget();this.clear();this.hold=2}
 clear(){this.n=this.gn=0;this.calm=this.slow=0;this.test=null;this.up=null}
 /** Another map, window or quality: what was too much before may fit now. */
 forget(){this.fails=null;this.wall=2}
 /** It was too much at this scale and this load (share of the time one picture may take). Two such notes give the line cost = a + b * dots, one gives at least an upper limit: from then on nobody tries what cannot fit. */
 _failed(s,l){const F=this.fails||=[],o=F.find(f=>Math.abs(f.s-s)>.03);if(o){const b=(l-o.l)/(s*s-o.s*o.s),a=l-b*s*s;this.wall=b>0&&a<.9?Math.min(Math.sqrt((.95-a)/b),s-.04):s-.04}else this.wall=s/Math.sqrt(Math.max(l,1))-.04;this.fails=[{s,l},...o?[o]:[]]}
 /** The newest n answers of the graphics clock, their middle. */
 _now(n){const s=this.sort.subarray(0,n);for(let i=0;i<n;i++)s[i]=this.g[(this.gn-1-i)%31];s.sort();return s[n>>1]}
 /** The sharpness at which this moment's picture would need the share t of its time, when it needs l at the sharpness of now. */
 _fits(t,l){const m=l/(this.F+this.B*this.scale*this.scale);return Math.sqrt(Math.max(0,t/m-this.F)/this.B)}
 _median(a,n){const s=this.sort.subarray(0,n);s.set(a.subarray(0,n));s.sort();return s[n>>1]}
 _to(v,hold){this.scale=v;this.changes++;this.n=this.gn=0;this.calm=0;this.hold=hold;return true}
 /** Phones do not say how long their graphics card worked, so go by the time alone, in at most two steps: a fifth softer, then the floor. A step up that proved too much goes back to where it came from and is never tried again in this match: no pumping. */
 _drop(late,usual,want,floor,more){if(this.up&&this.up.t<20){const v=this.wall=this.up.from;this.up=null;return this._to(v,.5)}
  if(this.scale<=floor+.005){if(more&&this.relief<2&&usual>want*1.3){this.relief++;return this._to(this.scale,1)}return false}
  if(!this.test)this.test={scale:this.scale,relief:this.relief,late,usual,t:0};const far=usual>want*2.2;return this._to(Math.max(floor,this.test.t>0||far?floor:Math.round(this.scale*40)/50,this.scale>.99&&far?Math.round(Math.sqrt(want/usual)*48.5)/50:0),.25)}
 /** With a stopwatch for the graphics card three late pictures in a second are enough: straight to the sharpness that needs 80%, and from then on never above the one at which this moment would just have fitted (95%). So the next heavy moment finds the game prepared, and nothing goes up and down. */
 _ease(load,late,usual,floor,more){this.wall=Math.min(this.wall,Math.max(floor,this._fits(.95,load)));if(this.up&&this.up.t<20)this.rest=Math.min(this.rest*2,900);this.up=null;
  if(this.scale<=floor+.005){if(more&&this.relief<2&&load>.95){this.relief++;return this._to(this.scale,.6)}return false}
  if(!this.test)this.test={scale:this.scale,relief:this.relief,late,usual,t:0};return this._to(Math.max(floor,Math.min(this.scale-.04,Math.floor(this._fits(.8,load)*50)/50)),.4)}
 /** ms since the last picture, gpu = what the card needed (ms, 0 = unknown), want = time one picture may take, floor = lowest sharpness, more = may simpler effects help too? True when scale or relief changed. */
 step(ms,gpu,want,floor=.7,more=true,rare=false){if(!(ms>0)||ms>1500){this.clear();this.hold=Math.max(this.hold,1);return false}
  this.iv[this.n++%60]=ms;if(gpu>0)this.g[this.gn++%31]=gpu;const s=Math.min(ms,250)/1000;this.hold-=s;if(this.up)this.up.t+=s;const O=this.old,need=O?this.quick?6:15:rare?3:8;if(this.n<(!O&&this.gn>=need?20:rare?90:this.few)||this.hold>0)return false;
  const N=Math.min(this.n,60),usual=this._median(this.iv,N),know=this.gn>=need,load=know?(O?this._median(this.g,Math.min(this.gn,31)):this._now(rare?3:Math.min(this.gn,11)))/want:0;let late=0,even=0;for(let i=0;i<N;i++){if(this.iv[i]>want*1.4)late++;if(Math.abs(this.iv[i]/usual-1)<.08)even++}late/=N;even/=N;
  const screen=even>.85&&usual>want*1.25,busy=know&&!O?late>.04&&load>(screen?1:.9):late>.2&&(know?load>1||(load>.88&&!screen):true);this.load=load;this.late=late;     // screen: evenly late, so somebody else sets the beat
  if(this.test&&(this.test.t+=s)>(this.quick?.25:2.5)&&(!this.quick||this.scale<=floor+.005||late<.1)){const o=this.test;this.test=null;if(late>o.late*.75&&usual>o.usual*.9){this.relief=o.relief;this.rest=Math.min(this.rest*3,900);this.block=this.rest;return this._to(o.scale,3)}}      // smaller did not help: something else is slow. Back to the nice picture
  if(this.block>0){this.block-=s;return false}
  if(busy){this.calm=0;if((this.slow+=s)<(this.quick?.3:know&&!O?.1:.8))return false;this.slow=0;if(know&&!O)return this._ease(load,late,usual,floor,more);
   if(know&&load>1)this._failed(this.scale,load);
   if(this.quick&&!know)return this._drop(late,usual,want,floor,more);
   if(this.up&&this.up.t<20){this.rest=Math.min(this.rest*2,900);this.up=null}
   if(this.scale<=floor+.005){if(more&&this.relief<2&&(know?load>1.05:usual>want*1.5)){this.relief++;return this._to(this.scale,4)}return false}
   if(!this.test)this.test={scale:this.scale,relief:this.relief,late,usual,t:0};
   return this._to(Math.max(floor,Math.round(this.scale*Math.min(.94,know?Math.sqrt(.82/load):Math.sqrt(want/usual)*.97)*50)/50),2)}
  this.slow=Math.max(0,this.slow-s*2);this.calm+=s;if(this.scale>=1&&!this.relief||late>.05)return false;
  if(this.calm<(know?8:this.rest))return false;
  if(this.scale>=1){if(know&&load>.55||this.calm<this.rest)return false;this.relief--;this.up={t:0,from:1};return this._to(1,2)}
  const fit=know?Math.min(1,O?this.scale*Math.sqrt(.78/Math.max(load,.05)):this._fits(.78,Math.max(load,.05))):Math.min(1,this.scale+.1);this.up&&=this.up.t<20?this.up:null;if(know&&fit>this.wall+.08){if(O)this.forget();else if(this.calm>=90)this.wall+=.04}const try1=this.calm>=this.rest,to=Math.min(this.wall,try1?Math.min(1,Math.max(fit,this.scale+.1)):fit);if(to<this.scale+(O?.03:.05)&&to<1)return false;if(!try1&&fit<this.scale+.04&&fit<1)return false;   // a bored card always looks busy: every so often just try a little more
  this.up={t:0,from:this.scale};return this._to(Math.floor((O?to:Math.min(to,this.scale+.06))*50+.01)/50,this.quick?.5:2)/* down at once, up in small steps: in a quiet moment a jump would be seen */}}
/** Who may stand in the moving things' shadow map? three.js asks this instead of its own frustum: whoever is in the box of the map AND can throw a shadow into the picture. A shadow runs from the thing along the sun's rays down to the lowest floor; if all of that way lies outside of one side of the picture, nobody can see it.
 *  The picture is taken 6 degrees wider on every side and .6 m further back, because one map may serve up to three pictures (fx/due.js), and never narrower than without a sight. ?old=casters = everything in the box. */
/** How far the flesh of each bone reaches from its joint, in the bone's own measure; worked out once per shape. */
function reach(o){const g=o.geometry,I=g.attributes.skinIndex,W=g.attributes.skinWeight,P=g.attributes.position,V=o.skeleton.boneInverses;if(g.userData.reach)return g.userData.reach;if(!I||!W)return null;const R=new Float32Array(V.length),v=new THREE.Vector3(),step=Math.max(1,P.count/4000|0);
 for(let i=0;i<P.count;i+=step)for(let k=0;k<4;k++)if(W.getComponent(i,k)>.2){const b=I.getComponent(i,k);if(V[b])R[b]=Math.max(R[b],v.fromBufferAttribute(P,i).applyMatrix4(o.bindMatrix).applyMatrix4(V[b]).length())}return g.userData.reach=R}
/** Points all over a shape, no more than 60 cm from any spot of it. */
function spots(g){if(g.userData.spots!==undefined)return g.userData.spots;const P=g.attributes.position,I=g.index,n=(I||P).count,S=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),v=new THREE.Vector3();
 for(let i=0;i<n&&S.size<1500;i+=3){const at=j=>I?I.getX(i+j):i+j;a.fromBufferAttribute(P,at(0));b.fromBufferAttribute(P,at(1)).sub(a);c.fromBufferAttribute(P,at(2)).sub(a);const k=Math.ceil(Math.max(b.length(),c.length())/.5)||1;
  for(let u=0;u<=k;u++)for(let w=0;w<=k-u;w++){v.copy(a).addScaledVector(b,u/k).addScaledVector(c,w/k);S.set(Math.round(v.x/.5)+','+Math.round(v.y/.5)+','+Math.round(v.z/.5),[Math.round(v.x/.5)*.5,Math.round(v.y/.5)*.5,Math.round(v.z/.5)*.5])}}
 return g.userData.spots=S.size<1500?new Float32Array([...S.values()].flat()):null}
class Casters{
 constructor(l){const h=l.shadow;this.box=h.getFrustum();this.on=false;this.all=OLD('casters');this.p=new Float64Array(16);this.d=new THREE.Vector3();this.low=0;this.s=new THREE.Sphere();this.left=this.kept=0;this.board=BOARD?new Board():null;this.M=h.matrix;h.getFrustum=()=>{this.board?.clear();return this}}
 /** Tick the fields of the board this ball can darken: its own shadow falls straight away from the sun, so on the map it lies under itself. A bit wider for the soft edge and for arms that reach out. */
 mark(x,y,z,r,s=r*1.15+.35){const b=this.board;if(!b)return;const e=this.M.elements;b.tick(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],s*this.k)}
 /** A body is not a ball of 1.6 metres: every bone ticks for the flesh it carries, and no field further out than the ball. */
 bones(o,c,r){const S=o.skeleton,B=S?.bones,R=B&&reach(o);if(!R||OLD('bones'))return this.mark(c.x,c.y,c.z,r);for(let i=0;i<B.length;i++){const q=R[i];if(!q)continue;const e=B[i].matrixWorld.elements,s=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]));this.mark(e[12],e[13],e[14],r,Math.min(r,q*s)*1.05+.27)}}
 /** Things nobody may leave out (many small ones in one body): each ticks for itself. */
 free(o){if(!this.board)return true;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const q=g.boundingSphere,s=this.s;if(!o.isInstancedMesh){s.copy(q).applyMatrix4(o.matrixWorld);if(o.isSkinnedMesh||!(s.radius<30))this.board.all();else this.mark3(o,s.center,s.radius);return true}
  if(o.count>400){this.board.all();return true}const m=this.m||=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);s.copy(q).applyMatrix4(m.premultiply(o.matrixWorld));if(s.radius>0)this.mark(s.center.x,s.center.y,s.center.z,s.radius)}return true}
 /** cam = the eye, sun = the way to the sun, low = height of the lowest floor. */
 look(cam,sun,low){if(this.all)return;const e=cam.matrixWorld.elements,P=cam.projectionMatrix.elements,p=this.p,v=Math.max(1/P[5],.6),w=v*P[5]/P[0],a=Math.atan(w)+.11,b=Math.atan(v)+.11;
  for(let i=0;i<4;i++){const c=i>>1?Math.cos(b):Math.cos(a),s=i>>1?Math.sin(b):Math.sin(a),k=i>>1?4:0,q=i&1?-c:c,x=e[k]*q-e[8]*s,y=e[k+1]*q-e[9]*s,z=e[k+2]*q-e[10]*s;p[i*4]=x;p[i*4+1]=y;p[i*4+2]=z;p[i*4+3]=.6-(x*e[12]+y*e[13]+z*e[14])}
  this.d.copy(sun).multiplyScalar(-1/Math.max(.05,sun.y));this.low=low;this.on=true;this.left=this.kept=0}
 intersectsObject(o){const s=this.s;if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere();s.copy(o.boundingSphere)}else{const g=o.geometry;if(g.boundingSphere===null)g.computeBoundingSphere();s.copy(g.boundingSphere)}s.applyMatrix4(o.matrixWorld);
  if(!this.box.intersectsSphere(s))return false;const own=o.isSkinnedMesh?this.bones:this.mark3;if(!this.on){own.call(this,o,s.center,s.radius);return true}const c=s.center,r=s.radius,p=this.p,d=this.d,h=Math.max(0,c.y+r-this.low);
  for(let i=0;i<16;i+=4){const a=p[i]*c.x+p[i+1]*c.y+p[i+2]*c.z+p[i+3]+r;if(a<0&&a+(p[i]*d.x+p[i+1]*d.y+p[i+2]*d.z)*h<0){this.left++;return false}}this.kept++;own.call(this,o,c,r);return true}
 /** Something long or hollow (a ring of boards, a drawbridge): metre by metre along its surface, not the whole ball around it. */
 mark3(o,c,r){const L=r>2.5&&this.board&&spots(o.geometry);if(!L)return this.mark(c.x,c.y,c.z,r);const m=o.matrixWorld,k=.6*m.getMaxScaleOnAxis()+.35,v=this.v||=new THREE.Vector3();for(let i=0;i<L.length;i+=3){v.set(L[i],L[i+1],L[i+2]).applyMatrix4(m);this.mark(v.x,v.y,v.z,0,k)}}
 intersectsSphere(s){return this.box.intersectsSphere(s)}}
/** What the graphics card has to remember: adds up every picture, drawing surface and shape the moment it is made and takes it off when it is thrown away. Megabytes in E.memory(). Only in tests (?phone=1, ?memory=1, ?bench=30). */
const BYTES={0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x8229:1,0x822B:2,0x822D:2,0x822F:4,0x8C3A:4,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8D48:1,0x1908:4,0x1907:4,0x1903:1,0x8051:3,0x8C41:3,0x8230:8,0x822E:4,0x8815:12};
class Ledger{
 constructor(gl){this.tex=new Map();this.buf=new Map();this.geo=new Map();const T=this.tex,B=this.buf,V=this.geo,on=(n,f)=>{const was=gl[n];if(was)gl[n]=function(...a){try{f(...a)}catch{}return was.apply(gl,a)}};
  const cube=t=>t===gl.TEXTURE_CUBE_MAP||t>=0x8515&&t<=0x851A,held=t=>gl.getParameter(cube(t)?gl.TEXTURE_BINDING_CUBE_MAP:t===gl.TEXTURE_3D?gl.TEXTURE_BINDING_3D:t===gl.TEXTURE_2D_ARRAY?gl.TEXTURE_BINDING_2D_ARRAY:gl.TEXTURE_BINDING_2D),put=(M,k,b,s)=>{if(k)M.set(k,{b,s})};
  on('texStorage2D',(t,l,f,w,h)=>put(T,held(t),w*h*(BYTES[f]||4)*(l>1?4/3:1)*(cube(t)?6:1),`${w}x${h}`));on('texStorage3D',(t,l,f,w,h,d)=>put(T,held(t),w*h*d*(BYTES[f]||4)*(l>1?8/7:1),`${w}x${h}x${d}`));
  on('texImage2D',(t,l,f,w,h,...r)=>{if(l||!r.length)return;put(T,held(t),w*h*(BYTES[f]||4)*(cube(t)?6:1),`${w}x${h}`)});on('generateMipmap',t=>{const e=T.get(held(t));if(e&&!e.m&&e.s){e.m=1;if(!e.f)e.b*=4/3}});
  on('renderbufferStorage',(t,f,w,h)=>put(B,gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*(BYTES[f]||4),`${w}x${h}`));on('renderbufferStorageMultisample',(t,n,f,w,h)=>put(B,gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*n*(BYTES[f]||4),`${w}x${h} x${n}`));
  on('bufferData',(t,d)=>put(V,gl.getParameter(t===gl.ELEMENT_ARRAY_BUFFER?gl.ELEMENT_ARRAY_BUFFER_BINDING:t===gl.UNIFORM_BUFFER?gl.UNIFORM_BUFFER_BINDING:gl.ARRAY_BUFFER_BINDING),typeof d==='number'?d:d.byteLength,''));
  on('deleteTexture',k=>T.delete(k));on('deleteRenderbuffer',k=>B.delete(k));on('deleteBuffer',k=>V.delete(k))}
 sum(){const f=M=>{let b=0;for(const e of M.values())b+=e.b;return Math.round(b/1048576)},by={};for(const M of[this.tex,this.buf])for(const e of M.values()){const q=by[e.s]||=[0,0];q[0]++;q[1]+=e.b/1048576}
  return{pictures:f(this.tex),surfaces:f(this.buf),shapes:f(this.geo),total:f(this.tex)+f(this.buf),top:Object.entries(by).sort((a,b)=>b[1][1]-a[1][1]).slice(0,9).map(([k,v])=>`${v[0]}x ${k} = ${v[1].toFixed(0)}`)}}}
const FULL={x:0,y:0,w:1,h:1},LIVE=PH?21:31,UP=new THREE.Vector3(0,1,0);                       // LIVE: metres either side covered by the moving-things shadow map (reaches 49 m ahead of you, 13 m behind; phones: 33 and 9, on a small screen a toy's shadow further off is a few dots)
const PX1=new Uint8Array(4),PX4=new Float32Array(4),_v2=new THREE.Vector2(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),c0=new THREE.Vector3();

/** Solid things are drawn from near to far in five rough steps, and only within a step sorted by material (three.js sorts by material first): what a wall or your gun hides is then never shaded. Same picture, a fifth to two fifths less work for the graphics card in this pass. */
const step5=z=>z<3?0:z<9?1:z<20?2:z<45?3:4,nearFirst=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||step5(a.z)-step5(b.z)||a.material.id-b.material.id||a.z-b.z||a.id-b.id;

/** A hidden toy skips its place-in-the-world sums; the first one after it shows again is always done. */
function lazyMatrix(force){if(!this.visible){this._stale=true;return}THREE.Object3D.prototype.updateMatrixWorld.call(this,force||this._stale);this._stale=false}

const shown=o=>{for(;o;o=o.parent){if(!o.visible)return false;if(o.isScene)return true}return false};

/** How many arenas besides the one we play in keep their shader programs (about 140 each, roughly 10 MB). 1: going back and forth between two arenas makes none again; an arena from longer ago makes its own again, as at the first visit. 0 saves those 10 MB, 5 keeps them all. */
const KEPT=1;
/** Which way of handing a picture over is the quick one on this computer: wait for the card at the end ('end') or not ('off')? Safari on a Mac begins with waiting, everybody else without. Only when a match stays clearly below what the screen could show for ten seconds, the other way is tried: four seconds to settle (an Apple chip needs them to wake up), six to measure. The better one stays and is remembered; the next question comes two minutes later, then ever more rarely. */
const LEAN=[1,.85,.7,.55],DOTSMALL=[1,2.5,4,6];
class Hand{
 constructor(){this.off=!!navigator.webdriver;this.rest=120;this._for(1)}
 /** One person and several have their own answer: what helps one view can hurt six. */
 _for(n){this.many=n>1;this.key=n>1?'wait.n':'wait.1';this.ways=n>1?['off','half']:[CALM?'end':'off',CALM?'off':'end'];this.way=load(this.key,this.ways[0]);if(!this.ways.includes(this.way))this.way=this.ways[0];this.t=this.n=0;this.skip=3;this.was=null;this.next=0}
 /** ms = time since the last picture, want = time the screen gives each of them. */
 see(ms,want){if(this.off||LAB.wait)return;const n=G.seats.length;if(G.phase!=='play'||G.paused||!n||document.hidden||ms>400){this.t=this.n=0;if(this.was)this._end(null);this.skip=Math.max(this.skip,2);return}
  if(n>1!==this.many){this._for(n);return}if(this.many&&!CALM)return;
  if(this.skip>0){this.skip-=ms/1000;return}this.t+=ms;this.n++;if(this.t<(this.was?6000:10000))return;const a=this.t/this.n;this.t=this.n=0;
  if(this.was){this._end(a);return}if(a<want*1.08)return;const other=this.ways.filter(w=>w!==this.way);this.was={way:this.way,a};this.way=other[this.next++%other.length];this.skip=4}
 _end(a){const w=this.was;this.was=null;if(a!==null&&a<w.a*.94){save(this.key,this.way);this.log=[w.way,w.a,this.way,a]}else this.way=w.way;this.skip=a===null?20:this.next%Math.max(1,this.ways.length-1)?12:this.rest;if(a!==null&&this.skip===this.rest)this.rest=Math.min(this.rest*3,3600)}
}
export class Engine{
 constructor(canvas){
  this.hand=new Hand();this.fit=new Fit(()=>!PH&&this.fits&&G.settings?.autoQuality!==false);this.fits=!navigator.webdriver||/[?&]fit\b/.test(location.search);this.fit.still=/[?&]bench=/.test(location.search);this.fit.tell=()=>{this._apply();this.views=0};const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,depth:false,powerPreference:'high-performance',stencil:false,alpha:false});this.canvas=canvas;if(navigator.webdriver||/[?&](phone|memory|bench)=/.test(location.search)){this.ledger=new Ledger(r.getContext());r.resetState()}
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;      // only for scenes others draw straight to the screen (menu stage, card pictures)
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setOpaqueSort(nearFirst);
  const S=this.scene=new THREE.Scene();light_(S);this.camera=new THREE.PerspectiveCamera(75,1,.03,900);this.camera.rotation.order='YXZ';S.add(this.camera);
  this.sunDir=new THREE.Vector3(.5,.6,.6).normalize();
  const light=(name)=>{const l=new THREE.DirectionalLight(0xffffff,0);l.name=name;l.castShadow=true;l.shadow.autoUpdate=false;l.shadow.needsUpdate=false;S.add(l,l.target);return l};
  this.sun=light('sun');this.sunLive=light('sunLive');this.casters=new Casters(this.sunLive);{const h=this.sunLive.shadow;let v=false;Object.defineProperty(h,'needsUpdate',{get:()=>v,set:x=>{if(v&&!x&&h.map&&r.getRenderTarget()===h.map){this._forgetDepth(h.map);this.casters.board?.done()}v=x}})}/* three.js says 'done' right after the last draw */this.skyLight=light('skyHeight');     // order matters: the shader uses them by number
  this.hemi=new THREE.HemisphereLight(0xbfe0ff,0x9c9468,.4);S.add(this.hemi);if(!OLD('skysum')&&!OLD('mirror'))S.add(this.air=new THREE.LightProbe());     // air: the soft light of the whole sky in nine numbers (skySums)
  this.sky=new Sky(S);this.pmrem=new THREE.PMREMGenerator(r);
  this._heightRig();this.q={...SHADOWS.high};
  const C=this.composer=new EffectComposer(r,{frameBufferType:THREE.HalfFloatType,multisampling:0});
  this.renderPass=new RenderPass(S,this.camera);C.addPass(this.renderPass);
  if(OLD('ao')){this.ao=new N8AOPostPass(S,this.camera,4,4);this.ao.autoDetectTransparency=false;Object.assign(this.ao.configuration,{aoRadius:1.5,distanceFalloff:.7,intensity:3.2,color:new THREE.Color(0x1d1626),gammaCorrection:false});this.ao.onlyShade=true}else this.ao=new Shade();C.addPass(this.ao);
  this.blur=new Blur();this.haze=new HazeEffect(this.sky,this.blur);this.film=new FilmEffect();this.lens=new LensEffect();
  this.bloom=new BloomEffect({blendFunction:BlendFunction.ADD,mipmapBlur:true,intensity:.75,radius:.72,levels:6});
  this._glow();
  this.mainPass=new EffectPass(this.camera,this.haze,this.bloom,this.film);C.addPass(this.mainPass);
  this.hazePass=new EffectPass(this.camera,this.haze);this.gradePass=new EffectPass(this.camera,this.bloom,this.film);C.addPass(this.hazePass);C.addPass(this.gradePass);this._studio();   // depth of field sits between haze and glow, so blurred lights glow as discs
  this.mid=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});if(LENS)slimLight(this.mid);   // the depth texture hangs on the first buffer, so the pass that reads it must write elsewhere
  this.fin=[0,1].map(()=>{const t=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});t.texture.internalFormat='RGB10_A2';t.texture.type='UNSIGNED_INT_2_10_10_10_REV';return t});   // after the film curve everything lies between 0 and 1: ten bits per colour are four times finer than the screen and half the data to move
  this.aaPasses={};if(!WAS.edge)C.addPass(this.edgeLens=new EffectPass(this.camera,new LensEffect(this.lens)));this.lensPass=new EffectPass(this.camera,this.lens);C.addPass(this.lensPass);slimLight(C.inputBuffer);      // last: addPass hands the format of this buffer on to every pass
  r.autoClear=true;                    // the composer turns this off; the menu stage needs it
  this.dusk=0;this.small=OLDCARDS||!LENS||PH?null:[C.inputBuffer,this.mid,this.fin[0]].map(t=>t.clone());       // dusk: 0 to 1, how dark it is behind the cards (ui/draft.js sets it). small: while the cards lie over a wide blur, the arena is drawn into these, half of the canvas each way
  G.renderer=r;G.scene=S;G.engine=this;
  this.pacer=new Pacer(PH,OLD('pacer'));this.autoScale=!navigator.webdriver;this.fps=60;this._n=0;this._t=performance.now();this.base='high';this.views=0;this.cell=new THREE.Vector2(4,4);this._cc=new THREE.Color();
  bus.on('seats',()=>this._place());this.gpu=new GpuClock(r.getContext());this._statics=[];
  this.setSky({});this.setQuality(G.settings?.quality||'high');
  const of=(n,f)=>bus.on(n,e=>{const s=seatOf(n==='hit'?e.v:e.a);if(s)f(s.fb,e)});
  of('hit',(b,e)=>{b.hurt=Math.min(1,b.hurt+.25+(e.dmg||0)/70)});
  of('dash',b=>{b.dash=1});of('pad',b=>{b.dash=Math.max(b.dash,.6)});of('slam',b=>{b.dash=Math.max(b.dash,.7)});
  of('ko',(b,e)=>{if(e.v!==e.a)b.pop=1});of('spawn',b=>{b.hurt=0});
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{dropSkies();shut();this.gpu=new GpuClock(r.getContext());this._size='';this.views=0;if(this.level)this.setLevel(this.level);else this.setSky({})});
 }
 /** Sky, sun, haze and reflections from a map's sky block. */
 setSky(s={},id){s=lookOf(id,s);this.skyDef=s;const az=(s.sun?.az??40)*DEG,el=Math.max(4,s.sun?.el??40)*DEG;this.sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();
  this.sun.color.set(s.sun?.color??0xffe6c4);this.sun.intensity=(s.sun?.intensity??3)*1.3;this.sunLive.color.set(0);this.skyLight.color.set(0);
  const amb=typeof s.ambient==='number'&&s.ambient<=8?s.ambient:1;this.hemi.color.set(s.top??0x88bbee).lerp(new THREE.Color(0xffffff),.35);this.hemi.groundColor.set(s.ground??0x9c9468);this.hemi.intensity=.3*amb;if(s.hemi){this.hemi.color.set(s.hemi.top);this.hemi.groundColor.set(s.hemi.ground);this.hemi.intensity=s.hemi.k}
  this._calm={sun:this.sun.intensity,hemi:this.hemi.intensity};this.night=!!s.night;
  this.film.uniforms.get('uExp').value=1.16*(s.exposure??1)*(1+.38*clamp((28-el/DEG)/18,0,1));   // low sun: open the lens so toys stay readable in the shade
  const f=this.haze.uniforms;f.get('uFog').value.set(s.fog?.color??s.horizon??0xcfe6f5);f.get('uFogR').value.set(s.fog?.near??45,s.fog?.far??220);const m=s.mist;f.get('uMist').value.set(m?.amount||0,m?.height||1,0,0);if(m)f.get('uMistCol').value.set(m.color??0x8fb0e8).multiplyScalar(.6);f.get('uRoof').value=this._hB?.texture;
  this.envK=.5*(amb*.5+.5);this.skyBusy=(s.clouds??.5)>0;this.sky.set(s,this.sunDir,()=>{this.skyBusy=false;this._env()});this._env()}
 /** The night breathes (zombies/night.js, every step): moonlight and the light that is everywhere, as shares of what the map's sky asks for. */
 nightMood(moon,all){if(this._calm){this.sun.intensity=this._calm.sun*moon;this.hemi.intensity=this._calm.hemi*all}}
 /** What shiny things reflect: the sky as it is now. Drawn again when the clouds are ready. */
 _env(){const old=this.env;this.env=this.pmrem.fromScene(this.sky.envScene,.025,1,900);this.scene.environment=this.env.texture;this.scene.environmentIntensity=this.envK;old?.dispose();const t=this.renderer.getRenderTarget();this._depthless(this.env);if(this.air){const a=this.air.sh.coefficients;if(!((this.airMiss=skySums(this.renderer,this.env,this.sunDir,a))<.15)){for(const v of a)v.set(0,0,0);a[0].set(this.hemi.color.r,this.hemi.color.g,this.hemi.color.b);a[0].multiplyScalar(.6);console.warn('engine: sky light could not be read')}}this.renderer.setRenderTarget(t)}
 /** Shader programs are made for the lamps of one arena, and the next one has other lamps: every arena left 170 programs behind for good. renew(roots): all paint in these scenes lets go of its programs. They stay on the card at least until the function that comes back is called, when the new arena stands and has all it needs: whatever it needs too was found again by then, so nothing is made twice and nothing is missing. The arena before this one keeps its own a while longer (KEPT). The menu's own programs stay for ever (house). */
 renew(...roots){const P=this.renderer.info.programs,held=P.filter(p=>p.usedTimes>(p.held||0)),M=new Set();for(const p of held){p.usedTimes++;p.held=(p.held||0)+1}for(const r of this._worn||[]){const m=r.deref();if(m)M.add(m)}this._worn=null;
  for(const R of[...roots,this._cast])R?.traverse?.(o=>{for(const m of[o.material,o.customDepthMaterial,o.customDistanceMaterial].flat())if(m)M.add(m)});for(const m of M)m.dispose();
  return()=>{const K=this._held||=[];K.push([P,held]);let n=0;while(K.length>KEPT){const[Q,H]=K.shift();if(Q!==this.renderer.info.programs)continue;/* the card was lost: they are gone */for(const p of H)if(p.held--,!--p.usedTimes){const i=Q.indexOf(p);if(i>=0){Q[i]=Q[Q.length-1];Q.pop()}p.destroy();n++}}return n}}
 /** menu = true: a match begins, and every program that no match has made belongs to the menu. Without it: the programs of now that are not the menu's are the match's, and everybody's paint is noted for renew(), because the toys of a match are gone by then. */
 house(menu){const S=this._ours||=new WeakSet();if(!menu){const W=new Set();for(const r of this._worn||[]){const m=r.deref();if(m)W.add(m)}this.scene.traverse(o=>{for(const m of[].concat(o.material||[]))W.add(m)});this._worn=[...W].map(m=>new WeakRef(m))}for(const p of this.renderer.info.programs)if(!p.house&&!S.has(p)){if(menu){p.house=true;p.usedTimes++}else S.add(p)}}
 /** Called once per map, after Level.finish(): takes the map's sky and bakes the shadows of everything that never moves. */
 setLevel(L){if(!L)return;this.pacer.forget();this._dark();const old=this.level;if(old&&old!==L&&old.root?.parent===this.scene)this.scene.remove(old.root);if(old&&old!==L){old.sheet?.drop();old.movers?.drop()}L.sheet?.paint(this.renderer,L.root);L.sheet?.slant(this.fit.cap('slant',(this._nv||1)>2&&!OLD('slant')?2:16));try{gather(L,this)}catch(e){console.warn('movers',e.message)}if(L.boxes){L.walls=new Walls(L.boxes);L.boxes=null}if(!L.simpler&&L.root){const B=[];L.root.children[0]?.traverse(o=>{if(o.boxes)B.push(o)});L.simpler=simpler(B,a=>this.renderer.dropAttribute(a))}this.level=L;if(L.root&&!L.root.parent)this.scene.add(L.root);
  this.setSky(L.sky||{},L.map?.id);
  // the part people play in: spawns and pick-ups plus a margin, not the hills behind it
  const b=this.area=new THREE.Box3();for(const p of[...L.spawns||[],...L.pads||[],...L.shrines||[],...L.healths||[]])b.expandByPoint(X.set(p.x,p.y,p.z));if(b.isEmpty())b.set(X.set(-22,0,-22),Y.set(22,6,22));
  b.min.x-=8;b.min.z-=8;b.max.x+=8;b.max.z+=8;b.min.y-=1.5;b.max.y=Math.max(b.max.y+7,12);
  const far=clamp(Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z)-78,0,40);if(far&&!this.night){const f=this.haze.uniforms.get('uFogR').value;f.x+=far*.7;f.y+=far*.7}      // maps grew: the far wall keeps the clear air it had when it stood nearer
  const base=old===L&&this._statics.length?null:(this._statics.length=0,L.root?.children[0]);   // the same arena again (the graphics card was away): its walls no longer say that they throw shadows, so keep the list
  base?.traverse(m=>{if(m.isMesh&&m.castShadow)this._statics.push(m)});for(const m of L.dynamic?.children||[])if(m.isInstancedMesh&&m.castShadow)this._statics.push(m);
  this.opened=this._open(L);this._bakeSun();this._bakeHeight();this.blur.setLevel(L,G.nav,this.area);
  this._fx=null;L.root.traverse(o=>{if(o.isLight)o.layers.mask|=6})}                                    // the map's own lamps in both passes from the first picture on, or every effect would need a second set of shaders
 /** The menu's scenes throw shadows too (32 MB on the card). A match needs none of that: the maps go, and three.js makes new ones when the menu draws again. */
 _dark(){for(const s of this._sets||[])s.traverse(o=>{const h=o.isLight&&o.shadow;if(h?.map){h.map.dispose();h.map=null}})}
 /** The menu's toy studio draws itself (ui/stage.js) into its own picture, then grades it. Slip in between the two: give that picture a depth map and blur its background. */
 _studio(){const r=this.renderer,draw=r.render;r.render=(s,c)=>{if(G.phase==='menu'&&s!==this.scene&&c.isPerspectiveCamera)(this._sets||=new Set()).add(s);const t=G.phase==='menu'&&c.isPerspectiveCamera&&G.settings?.dof!==false?r.getRenderTarget():null,on=t&&t.samples>0&&(t.stage||t.texture.generateMipmaps)&&t.width===r.domElement.width&&t.height===r.domElement.height;   // only the stage itself, not the card and gun photos
  
   if(on&&!t.depthTexture){t.dispose();t.depthTexture=new THREE.DepthTexture(t.width,t.height,THREE.UnsignedIntType);r.setRenderTarget(t)}
   draw.call(r,s,c);if(on){try{this.blur.stage(r,t,c,this.dof)}catch(e){if(!this._bad){this._bad=1;console.error('menu blur',e)}}r.setRenderTarget(t)}}}
 _aim(l,center,half,depth,up=UP){const s=l.shadow,c=s.camera;c.up.copy(up);l.target.position.copy(center);l.position.copy(center).addScaledVector(this.sunDir,depth*.6);l.updateMatrixWorld();l.target.updateMatrixWorld();c.left=c.bottom=-half;c.right=c.top=half;c.near=.5;c.far=depth;c.updateProjectionMatrix();
  const W=half*2,D=depth-.5,soft=this.q.soft&&!(PH&&l===this.sunLive);s.radius=soft?(l===this.sun?PH?.22:.34:.2)/W:0;s.intensity=.05*D/W;s.bias=.02/D;s.normalBias=.035;if(l===this.sunLive)this.casters.k=1/W}      // for our shader: radius = widest blur, intensity = blur per depth
 /** Draw the arena's shadow map once. Afterwards its meshes stop casting, so per-frame shadow work is toys only. */
 _bakeSun(){const L=this.level,b=this.area;if(!L)return;if(!this.q.sun){this._noSun();return}const c=b.getCenter(new THREE.Vector3());X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);
  // turn the square map until the arena fits it best: an oblong arena seen at a slant would waste a fifth of its sharpness
  let half=1e9,best=0;const box=t=>{const ct=Math.cos(t),st=Math.sin(t);let hx=0,hy=0;for(let i=0;i<8;i++){Z.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(c);const x=Z.dot(X),y=Z.dot(Y);hx=Math.max(hx,Math.abs(x*ct+y*st));hy=Math.max(hy,Math.abs(y*ct-x*st))}return Math.max(hx,hy)};
  for(let i=0;i<45;i++){const h=box(i*2*DEG);if(h<half-1e-6){half=h;best=i*2*DEG}}const up=this._sunUp||=new THREE.Vector3();up.copy(Y).multiplyScalar(Math.cos(best)).addScaledVector(X,-Math.sin(best));
  const sun=this.sun,px=Math.min(this.q.sun,this.renderer.capabilities.maxTextureSize);if(sun.shadow.mapSize.x!==px||sun.shadow.map){sun.shadow.mapSize.set(px,px);sun.shadow.map?.dispose();sun.shadow.map=null}this._slim(sun);
  this._sunC=c;this._sunH=half+.5;this._aim(sun,c,this._sunH,220,up);
  const hid=[],hide=o=>{if(o.visible){o.visible=false;hid.push(o)}};for(const o of this.scene.children)if(o!==L.root&&!o.isLight)hide(o);for(const o of L.dynamic?.children||[])if(!this._statics.includes(o)&&!o.isLight)hide(o);
  for(const m of this._statics)m.castShadow=true;sun.shadow.needsUpdate=true;
  const r=this.renderer,rt=this._tiny||=new THREE.WebGLRenderTarget(4,4),ac=r.autoClear;this._topCam.updateMatrixWorld();r.setRenderTarget(rt);this.scene.overrideMaterial=this._flat||=new THREE.MeshBasicMaterial({fog:false,toneMapped:false});r.render(this.scene,this._topCam);this._depthless(sun.shadow.map);let front=null;const far=sun.shadow.map;if(SEAM)try{front=this._fronts(L,sun,rt)}catch(e){console.warn('fronts',e.message)}finally{sun.shadow.map=far}this.scene.overrideMaterial=null;r.setRenderTarget(null);r.autoClear=ac;   // only the shadow map matters: one plain material instead of a set of throwaway shaders
 
  for(const o of hid)o.visible=true;for(const m of this._statics)m.castShadow=false;try{chart(r,sun.shadow.map,sun.shadow.camera.far-sun.shadow.camera.near,sun.shadow.radius*px,sun.shadow.intensity,front)}catch(e){blank();console.warn('chart',e.message)}front?.dispose()}
 /** The arena once more from the sun, this time the sides that face it: where the light really lands (fx/chart.js, seams). */
 _fronts(L,sun,rt){const r=this.renderer,S=new Map();L.root.traverse(o=>{const m=o.material;if(!o.isMesh||Array.isArray(m)||!o.castShadow)return;if(!S.has(m))S.set(m,m.shadowSide);m.shadowSide=m.side});
  sun.shadow.map=null;this._slim(sun);sun.shadow.needsUpdate=true;try{r.setRenderTarget(rt);r.render(this.scene,this._topCam);return sun.shadow.map}finally{for(const[m,s]of S)m.shadowSide=s}}
 /** The arena's shadow map in two bytes a dot instead of four: three.js writes how far away a thing is as four bytes, the coarsest first, and two of them are steps of 3.4 mm; the shader allows for 20. It reads them with the same line as before. Saves 72 MB on ultra. Phones keep theirs until somebody has looked at one. */
 _slim(l,live){const h=l.shadow,w=h.mapSize.x;if(PH||h.map||!live&&this.fatShadows)return;const t=h.map=new THREE.WebGLRenderTarget(w,w,{format:live&&OLD('toymap')?THREE.RGBAFormat:THREE.RGFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});if(live)t.depthTexture=new THREE.DepthTexture(w,w,THREE.UnsignedShortType);t.texture.name=l.name+'.shadowMap';h.camera.updateProjectionMatrix()}
 /** This map is drawn once and then only read: its depth buffer (144 MB on ultra) can go. Every byte counts: at about 1.9 GB for the whole page Safari was seen compiling the game's code anew every 30 seconds, with a late picture each time (its memory guard looks every 30 s, from about 1.55 GB on). A new bake starts with a new map. */
 _depthless(t){const r=this.renderer,g=r.getContext(),p=t&&r.properties.get(t),b=p?.__webglDepthbuffer;if(!b||Array.isArray(b)||Array.isArray(p.__webglFramebuffer))return;r.setRenderTarget(t);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,null);g.deleteRenderbuffer(b);p.__webglDepthbuffer=undefined;
  const pb=g.getParameter(g.PIXEL_PACK_BUFFER_BINDING);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,null);t.texture.type===THREE.HalfFloatType?g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,PX4):g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,PX1);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,pb)}      // Safari's driver keeps what was hung off until the frame is used once more: without this one dot the 144 MB stayed (seen with vmmap)
 /** Shadows off: every point lies outside both maps, so the shader leaves at its first line. No new shaders, no stutter. */
 _noSun(){blank();const z=l=>{l.shadow.needsUpdate=false;l.shadow.matrix.elements.fill(0)};z(this.sun);z(this.sunLive)}
 _heightRig(){const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false};
  this._hA=new THREE.WebGLRenderTarget(256,256,o);this._hB=new THREE.WebGLRenderTarget(256,256,{...o,depthBuffer:false});this._topCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,200);this._topCam.rotation.set(-Math.PI/2,0,0);
  this._hMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float vY;void main(){vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nw=modelMatrix*w;vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,vY*vY,0.,1.);}'});
  this._bMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=texture2D(t,u+d*float(i))*k;w+=k;}gl_FragColor=s/w;}'});
  this._quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this._bMat);this._quad.frustumCulled=false;this._quadScene=new THREE.Scene().add(this._quad);
  const s=this.skyLight.shadow;s.map=this._hB;s.mapSize.set(256,256);s.updateMatrices=()=>{};s.needsUpdate=false}
 /** Height of the arena seen from above, blurred by about a metre: tells the shader how much sky each point can see. */
 _bakeHeight(){const b=this.area,L=this.level,c=b.getCenter(new THREE.Vector3()),h=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2+3,k=this._topCam,r=this.renderer;k.left=k.bottom=-h;k.right=k.top=h;k.position.set(c.x,b.max.y+30,c.z);k.updateProjectionMatrix();k.updateMatrixWorld();
  const hid=[];for(const o of L.dynamic?.children||[])if(!this._statics.includes(o)&&o.visible){o.visible=false;hid.push(o)}
  const T=new THREE.Scene();T.overrideMaterial=this._hMat;const root=L.root,cc=r.getClearColor(new THREE.Color()),ca=r.getClearAlpha(),se=r.shadowMap.enabled;T.children=[root];T.matrixWorldAutoUpdate=true;r.shadowMap.enabled=false;   // borrowed, not re-parented
  r.setRenderTarget(this._hA);r.setClearColor(new THREE.Color(0,0,0),1);r.clear();r.render(T,k);r.shadowMap.enabled=se;for(const o of hid)o.visible=true;
  const step=.28/(h*2);for(let i=0;i<2;i++){this._bMat.uniforms.t.value=(i?this._hC||=this._hB.clone():this._hA).texture;this._bMat.uniforms.d.value.set(i?0:step,i?step:0);r.setRenderTarget(i?this._hB:(this._hC||=this._hB.clone()));r.render(this._quadScene,k)}
  r.setRenderTarget(null);r.setClearColor(cc,ca);T.children=[];
  const w=1/(h*2);this.haze.uniforms.get('uRoof').value=this._hB.texture;this.haze.uniforms.get('uRoofR').value.set(w,.5-c.x*w,.5+c.z*w);(this._hM||=new THREE.Matrix4()).set(w,0,0,.5-c.x*w, 0,0,-w,.5+c.z*w, 0,1,0,0, 0,0,0,1);this._page(true)}
 /** Baked light on or off (fx/book.js). The third sun's unused numbers carry it: bias = on, normalBias = how far in front of a surface it is read, matrix = place in the box. With it on, the map's own lamps are out: their light is in the book. */
 _page(force){const on=!!this.book&&!now('book');if(!force&&on===this._on)return;this._on=on;const s=this.skyLight.shadow;s.bias=on?1:0;s.normalBias=on?.3:0;s.matrix.copy(on?this.book.m:this._hM);for(const l of this._lamps||[]){if(l.userData.burn===undefined)l.userData.burn=l.intensity;l.intensity=on?0:l.userData.burn}}
 /** The arena's book, as soon as it is here. */
 async _open(L){this.book=null;this._lamps=[];if(this.night||L.night||!BOOKS.has(L.map?.id)||OLD('book'))return;L.root.traverse(o=>{if(o.isPointLight)this._lamps.push(o)});const b=await openBook(L.map.id);if(!b||this.level!==L)return;lay(b);this.book=b;this._page(true)}
 /** Options changed: read them all from G.settings. q: 'low' | 'medium' | 'high' | 'ultra' = that step's values, 'custom' = every option as it is set. Live, only what changed is built again. */
 setQuality(q){const S=G.settings||{},P=PH?PHONE:{...STEPS,...self.M?.settings?.PRESETS};if(this._byItself(q))q=this.phoneTier||=load('phoneTier','medium');if(q!=='custom'&&!STEPS[q])q='high';if(q!=='custom')this.base=q;if(q!==this.wanted){this.wanted=q;this.pacer.relief=0;this.pacer.scale=1;this.pacer.forget();this.pacer.clear()}
  const o=this.opt={...STEPS[this.base],...S,...(q==='custom'?null:P[q])};if(S.dof===false)o.dof=false;if(!PH&&q!=='custom'&&q===S.quality&&S.resScale)o.resScale=S.resScale;
  if(S.adaptive===false){this.pacer.scale=1;this.pacer.relief=0}
  this._place();this._apply();this.resize()}
 /** Sharpness the frame rate allows right now, 1 = full. */
 get scale(){return this.pacer.scale}
 /** Megabytes on the graphics card, for tests and the benchmark (null where nobody counts). */
 memory(){return this.ledger?this.ledger.sum():null}
 set scale(v){this.pacer.scale=v}
 /** How sparing the picture is with what is small or far away: 0 = everything, 3 = only what one would miss. Many views begin at 1: each of them is small, and the processor has to ask for every thing once per view. */
 get thrift(){return Math.min(3,Math.max(this.views>2?1:0,this.fit?.thrift||0))}
 get tier(){return this.wanted==='custom'?'custom':this.wanted}
 /** What is really on the screen, for the settings page and the benchmark: dots of the window, of the picture, of one person's view. */
 get picture(){const r=this.renderer,d=devicePixelRatio||1;r.getDrawingBufferSize(_v2);return{window:[Math.round(this.canvas.clientWidth*d),Math.round(this.canvas.clientHeight*d)],size:[_v2.x,_v2.y],view:[this.composer.inputBuffer.width,this.composer.inputBuffer.height],views:this.views||1,scale:this.pacer.scale*this.fit.sharp,fit:[this.fit.card,this.fit.proc],relief:this.pacer.relief,changes:this.pacer.changes,load:this.pacer.load||0,gpuMs:this.gpu.ms}}
 _apply(n=this._nv||1){const o=this.opt,C=this.composer,k=SPLIT(n),R=this.pacer.relief,T=PH?SHADOWS_PH:SHADOWS,sh=T[o.shadows]||T.high,old=this.q,q=this.q={...sh};
  if(n>1)q.live=q.live&&Math.max(1536,n<3?Math.min(3072,sh.live*1.5):sh.live);
  const F=this.fit;this.level?.sheet?.slant(F.cap('slant',n>2&&!OLD('slant')?2:16));q.every=F.least('every',q.every);if(q.live)q.live=F.cap('live',q.live);const ao=Math.max(0,Math.min({off:0,low:1,high:2}[o.ao]??2,PH?1:2,F.cap('ao',k.ao))-R*2),aoMode=ao>1?'Medium':'Performance';if(ao!==this._ao){this._ao=ao;this.ao.enabled=ao>0;if(ao&&this.ao.draw)this.ao.fine=ao>1?8:4;else if(ao&&aoMode!==this._aoMode){this._aoMode=aoMode;this.ao.configuration.halfRes=true;this.ao.setQualityMode(aoMode)}}      // worked out at half size, laid on with the full-size outlines (HazeEffect): at 100 % nobody can tell it from full size, and it costs a third
  if(PH&&R)q.every=R+1;this.dof=o.dof!==false&&F.cap('dof',k.dof)&&R<2?PH?'medium':(this.base==='ultra'?'ultra':this.base==='high'?'high':'medium'):'';
  const aa=o.aa==='off'?'':!WAS.edge&&!(o.aa==='smaaultra'&&n<3&&!PH)?'edge':o.aa==='fxaa'||PH&&R?'fxaa':PH?'low':o.aa==='smaaultra'&&n<3?'ultra':this.base==='medium'&&this.wanted!=='custom'?'low':'medium';
  {const was=this.aa;this.aa=aa?this._smooth(aa):null;if(was!==this.aa)this.views=0}      // _fit gives it full-size pictures

  const glow=clamp(num(o.bloom,1),0,1.5);this.bloom.blendMode.opacity.value=1;this.bloom.intensity=.75*glow;this.glow=glow>0;this.fine=!WAS.glow&&o.shadows!=='low'&&o.shadows!=='off';{const L=Math.max(3,k.glow-this.fine-F.least('glow',0));if(this.bloom.mipmapBlurPass.levels!==L){this.bloom.mipmapBlurPass.levels=L;this.views=0}}const br=this.fine?.25:o.shadows==='low'||o.shadows==='off'?.35:.5;if(this.bloom.resolution.scale!==br){this.bloom.resolution.scale=br;this.views=0}
  this.rush=k.rush*clamp(num(o.speedBlur,o.shake??1),0,1);this.lens.uniforms.get('uSharp').value=clamp(num(o.sharpen,.4),0,1)*.875;this.lens.uniforms.get('uVig').value=clamp(num(o.vignette,.5),0,1)*.6;
  this.film.uniforms.get('uTune').value.set(clamp(num(o.brightness,1),.5,1.6),clamp(num(o.contrast,1),.6,1.4),clamp(num(o.saturation,1),0,1.6));
  if(q.live){const s=this.sunLive.shadow;if(s.mapSize.x!==q.live){s.mapSize.set(q.live,q.live);s.map?.dispose();s.map=null}this._slim(this.sunLive,true);s.needsUpdate=true}
  if(old.sun!==q.sun||old.soft!==q.soft||!!old.live!==!!q.live)this._bakeSun();this.renderer.autoClear=true}
 /** One way of smoothing edges, built when first asked for: behind the loading picture, see _finishes. */
 _smooth(aa){if(!this.aaPasses[aa]){let e;if(aa==='edge')e=new EdgeEffect(OLD('crisp')?undefined:this.lens.uniforms.get('uSharp'));else if(aa==='fxaa')e=new FXAAEffect();else{e=new SMAAEffect({preset:{low:SMAAPreset.LOW,medium:SMAAPreset.MEDIUM,ultra:SMAAPreset.ULTRA}[aa],edgeDetectionMode:EdgeDetectionMode.COLOR});e.edgeDetectionMaterial.edgeDetectionThreshold=.06}const C=this.composer;C.addPass(this.aaPasses[aa]=new EffectPass(this.camera,e),C.passes.length-1);this.views=0}return this.aaPasses[aa]}
 /** Behind the loading picture: draw every finish the match may fall back to once (without ambient shadow, without depth of field, cheaper smoothing), so their shaders exist before a slow moment asks for them. */
 _finishes(){if(!this._nv||!this.blur)return;const r=this.renderer,C=this.composer,A=C.inputBuffer,M=this.mid,[P,Q]=this.fin,tm=r.toneMapping,ac=r.autoClear;r.toneMapping=THREE.NoToneMapping;
  try{if(!WAS.edge)this._smooth('edge');else{if(this.opt.aa==='smaaultra')this._smooth('medium');if(this.aa)this._smooth('fxaa')}if(this.views!==this._nv){const n=this._nv,s=G.seats;this.views=0;this._fit(n,n<2?FULL:s[0].view)}
   r.setRenderTarget(A);if(G.glass)this._under(A);else this._drawGlass(A);this.camera.layers.mask=7;this.hazePass.render(r,A,M,0);for(const p of[this.mainPass,this.gradePass])p.render(r,A,P,0);for(const k in this.aaPasses)this.aaPasses[k].render(r,P,Q,0);if(this.edgeLens){r.setRenderTarget(null);r.setScissor(0,0,1,1);r.setScissorTest(true);for(const p of[this.lensPass,this.edgeLens])p.render(r,P,null,0);r.setScissorTest(false)}this.blur.warm(r,this.dof)}catch(e){console.warn('finishes',e.message)}
  finally{r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null)}}
 /** Two people: side by side, or one above the other (splitLayout 'stacked'). game/seats.js only knows side by side, so the boxes are turned here. */
 _place(){const L=G.seats;if(L.length!==2)return;const up=G.settings?.splitLayout==='stacked';if((L[1].view.y>0)===up)return;
  L.forEach((s,i)=>{Object.assign(s.view,up?{x:0,y:i/2,w:1,h:.5}:{x:i/2,y:0,w:.5,h:1});const v=s.view,e=s.el;if(e){e.style.left=v.x*100+'%';e.style.top=v.y*100+'%';e.style.width=v.w*100+'%';e.style.height=v.h*100+'%';e.style.setProperty('--vw',innerWidth*v.w/100+'px');e.style.setProperty('--vh',innerHeight*v.h/100+'px')}});this.views=0;bus.emit('seats',{n:2})}
 /** The canvas: lines from the resolution option times resScale. Adaptive sharpness does not touch it (only the pictures before the last pass), so the screen never flickers and the lines between views stay crisp. */
 resize(){const c=this.canvas,w=Math.max(2,c.clientWidth||innerWidth),h=Math.max(2,c.clientHeight||innerHeight),o=this.opt,d=devicePixelRatio||1,lines=+o.resolution||0,pr=clamp((lines?Math.min(lines/h,d*2):PH?Math.min(d,Math.sqrt(DOTS_PH[this.base]*clamp(Math.sqrt(w*h/335e3),1,1.5)/(w*h))):density(w,h,d,this.base,Math.max(w*h,(self.screen?.width||0)*(self.screen?.height||0))*d*d))*clamp(num(o.resScale,1),.4,1.5),.2,8192/Math.max(w,h));
  const r=this.renderer;if(this._w!==w||this._h!==h||this._pr!==pr||r.getPixelRatio()!==pr){if(this._w!==w||this._h!==h||this._pr!==pr)this.pacer?.forget();this._w=w;this._h=h;this._pr=pr;r.setPixelRatio(1);r.setSize(w,h,false);r.setPixelRatio(pr)}this.views=0;r.autoClear=true}
 /** Size of one view and of all pictures behind it. Cheap when nothing changed. */
 _fit(n,v){const r=this.renderer;if(n!==this.fit.people&&G.phase!=='over'&&G.phase!=='menu'&&this.fit.begin(n))this._nv=0;const s=this.pacer.scale*this.fit.sharp;r.getDrawingBufferSize(_v2);const W=_v2.x,H=_v2.y;if(n===this.views&&s===this._s&&W===this._W&&H===this._H)return;if(n!==this._nv){this._nv=n;this._apply(n)}
  this.views=n;this._s=s;this._W=W;this._H=H;const cols=Math.round(1/v.w),rows=Math.round(1/v.h),gap=n>1?Math.max(2,Math.round(H/540)):0,cw=Math.floor((W-gap*(cols-1))/cols),ch=Math.floor((H-gap*(rows-1))/rows);this.cell.set(cw,ch);
  const k=s*(n>1?SPLIT(n).sharp:1),x=Math.max(2,Math.round(cw*k)),y=Math.max(2,Math.round(ch*k)),C=this.composer;this._one=!!this.aa&&this.aa===this.aaPasses.edge&&x===cw&&y===ch;self.slopCrisp=Math.max(-1,Math.min(0,Math.log2(x/cw)));for(const t of[C.inputBuffer,this.mid,this.fin[0]])t.setSize(x,y);this.aa&&!this._one?this.fin[1].setSize(x,y):this.fin[1].setSize(4,4);C.outputBuffer.setSize(1,1);if(this.small){const on=n<2&&!!this.dof,sx=on?Math.max(2,Math.round(cw*.5)):4,sy=on?Math.max(2,Math.round(ch*.5)):4;if(this.small[0].width!==sx||this.small[0].height!==sy)for(const t of this.small){t.setSize(sx,sy);r.setRenderTarget(t);r.clear();r.setRenderTarget(null)}}/* wiped once: they exist before the first card */const idle=Object.values(this.aaPasses).filter(p=>p!==this.aa);for(const q of C.passes)idle.includes(q)?q.setSize(4,4):q.setSize(x,y);      // the ways of smoothing nobody uses now stay ready, but small (28 MB at 1440 lines)

  this.camera.aspect=cw/ch;this.camera.updateProjectionMatrix()}
 /** Compile the materials of things that are hidden or not in the scene yet (weapons, effects), so their first appearance does not stutter.
  *  Same target and tone mapping as the real picture, or three.js would build a different shader and compile again later. */
 prewarm(list){const r=this.renderer,tm=r.toneMapping,rt=r.getRenderTarget();r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(this.composer.inputBuffer);
  for(const o of list||[])try{r.compile(o,this.camera,this.scene)}catch(e){console.warn('prewarm',e.message)}r.setRenderTarget(rt);r.toneMapping=tm}
 /** Every kind of thing that can throw a shadow, as one empty triangle each (still, bending or repeated; with or without a texture; one- or two-sided): the shadow shaders of whatever turns up later are then ready. */
 _casters(){if(this._cast)return this._cast;const g=new THREE.BufferGeometry(),f=(n,k,A=Float32Array)=>g.setAttribute(n,new THREE.BufferAttribute(new A(3*k),k));f('position',3);f('normal',3);f('uv',2);f('skinIndex',4,Uint16Array);f('skinWeight',4);const map=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);map.needsUpdate=true;
  const G0=this._cast=new THREE.Group(),bone=new THREE.Bone(),sk=new THREE.Skeleton([bone]);G0.add(bone);for(const t of[null,map])for(const side of[THREE.FrontSide,THREE.BackSide,THREE.DoubleSide]){const m=new THREE.ShaderMaterial({side,colorWrite:false,vertexShader:'void main(){gl_Position=vec4(0.,0.,2.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});m.map=t;
   const skin=new THREE.SkinnedMesh(g,m),many=new THREE.InstancedMesh(g,m,1),tint=new THREE.InstancedMesh(g,m,1);skin.bind(sk,new THREE.Matrix4());tint.setColorAt(0,new THREE.Color());for(const o of[new THREE.Mesh(g,m),skin,many,tint]){o.castShadow=true;G0.add(o)}}return G0}
 /** Behind the loading picture: draw everything once into a tiny picture, also what is hidden or behind the camera, so every shape, texture and shadow shader is on the card before it first appears. */
 upload(more=[]){const extra=more,r=this.renderer,S=this.scene,cam=this.camera,rt=this._thumb||=slimLight(new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType})),hid=[],cull=[],dark=[],lod=[],tm=r.toneMapping,ac=r.autoClear,mask=cam.layers.mask;for(const o of extra)S.add(o);
  S.traverse(o=>{if(!o.isLight)return;let on=true;for(let k=o;k;k=k.parent)on&&=k.visible;if(!on)dark.push([o,o.visible])});                  // hidden lamps stay off: another number of lamps would mean other shaders
  S.traverse(o=>{if(!o.visible&&!o.isLight){o.visible=true;hid.push(o)}if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;cull.push(o)}});for(const d of dark)d[0].visible=false;S.traverse(o=>{if(o.isLOD&&o.autoUpdate){o.autoUpdate=false;o.whole?.();lod.push(o)}});      // both the near and the far shape of everything
  try{cam.layers.mask=7;r.toneMapping=THREE.NoToneMapping;r.autoClear=true;this.sunLive.shadow.needsUpdate=true;r.setRenderTarget(rt);r.render(S,cam)}catch(e){console.warn('upload',e.message)}
  finally{for(const o of lod)o.autoUpdate=true;for(const o of hid)o.visible=false;for(const o of cull)o.frustumCulled=true;for(const d of dark)d[0].visible=d[1];cam.layers.mask=mask;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null);for(const o of extra)S.remove(o)}
  this._shadowKinds();this._finishes();this._drawn=1}
 /** What upload() does, but in helpings of about 25 ms with a breath in between: the page goes on listening, so the toy workshops next door get their next job at once (one big drawing kept them waiting for seconds). Whatever has its shaders is drawn first, while the driver still makes the others.
  *  wear(f) calls f(things that are not in the scene) and puts them away again. Every helping leaves the scene as it found it: a match is being put together in it meanwhile. */
 async bits(wear){const P=this.renderer.properties,S=this.scene,lamps=[],breath=()=>new Promise(f=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();f()};c.port2.postMessage(0)}),nap=()=>new Promise(f=>setTimeout(f,12)),id=o=>[].concat(o.material)[0].id,out={pieces:0,things:0,waits:0,longest:0};let left=[],k=8;
  const list=o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.material&&![].concat(o.material).some(m=>m.transmission>0))left.push(o)};S.traverseVisible(o=>{if(o.isLight&&o.layers.mask&7)lamps.push(o)});S.traverse(list);wear(X=>{for(const x of X)x.traverse(list)});left.sort((a,b)=>id(a)-id(b));out.things=left.length;
  for(const t0=performance.now();left.length&&performance.now()-t0<(navigator.webdriver?1e6:15e3);){const seen=new Map(),some=[],rest=[],ready=p=>{let v=seen.get(p);if(v===undefined)seen.set(p,v=!p.isReady||p.isReady());return v};
   for(const o of left)if(some.length<k&&[].concat(o.material).every(m=>{const L=P.get(m).programs;return L&&[...L.values()].every(ready)}))some.push(o);else rest.push(o);
   if(!some.length){if(![...seen.values()].includes(false))break;out.waits++;await nap();continue}      // what never got a shader here is upload()'s business
   left=rest;const a=performance.now();wear(X=>this._bit(some,lamps,X));const ms=performance.now()-a;out.pieces++;out.longest=Math.max(out.longest,Math.round(ms));k=Math.round(clamp(k*clamp(25/ms,.3,2),3,400));await breath()}
  this._shadowKinds();out.left=left.length;return out}
 _bit(some,lamps,extra){const r=this.renderer,S=this.scene,cam=this.camera,L=7,back=[],lend=(o,k,v)=>{if(o[k]!==v){back.push(o,k,o[k]);o[k]=v}},mask=cam.layers.mask,tm=r.toneMapping,ac=r.autoClear;for(const x of extra)S.add(x);
  try{lend(S,'onBeforeRender',()=>{});lend(S,'matrixWorldAutoUpdate',false);for(const o of lamps)o.layers.enable(L);
   for(const o of some){const g=o.geometry;o.layers.enable(L);lend(o,'frustumCulled',false);for(let q=o;q&&q!==S;q=q.parent){lend(q,'visible',true);if(q.isLOD)lend(q,'autoUpdate',false)}if(o.isInstancedMesh&&!o.count&&o.instanceMatrix.count)lend(o,'count',1);if(g?.isInstancedBufferGeometry&&g.instanceCount===0)lend(g,'instanceCount',1);if(g?.drawRange.count===0)lend(g.drawRange,'count',3)}
   cam.layers.set(L);r.toneMapping=THREE.NoToneMapping;r.autoClear=true;this.sunLive.shadow.needsUpdate=true;r.setRenderTarget(this._thumb||=slimLight(new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType})));r.render(S,cam)}catch(e){console.warn('bit',e.message)}
  finally{for(let i=back.length-3;i>=0;i-=3)back[i][back[i+1]]=back[i+2];for(const o of some)o.layers.disable(L);for(const o of lamps)o.layers.disable(L);cam.layers.mask=mask;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null);for(const x of extra)S.remove(x)}}
 /** The passes after the picture (haze, blur, glow, smoothing, lens) do not depend on the arena or on who plays: ready before the first person stands there. */
 finish(){const n=Math.max(1,G.seats.length);this._fit(n,n<2?FULL:G.seats[0].view);this._finishes()}
 /** Phones, Zombies: machines that never move cost 400,000 triangles in the shadow map, mostly under a roof. */
 _still(){if(G.mode==='zombies')for(const o of this.scene.children)if(/^(drink |zpower|prizebox|barriers)/.test(o.name))o.traverse(m=>{m.castShadow=false})}
 /** PHONES. An iPhone closes the page without a word when too much is asked of its graphics chip at once, and upload() above asks for everything in one picture. So here only what can really be seen goes to the card, a handful of things at a time: their shaders first (idle() waits until those are made), then their shapes and pictures, then a pause in which the card finishes and the phone can sweep up.
  *  idle(kind) = wait for 'shaders' or for the 'card'; seen(done, of) for the loading bar. */
 async gently(idle,seen,size=26){const r=this.renderer,S=this.scene,cam=this.camera,rt=this._thumb||=slimLight(new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType})),L=7,all=[],lamps=[];this._still();S.updateMatrixWorld();
  S.traverseVisible(o=>{if(o.isLight){if(!o.layers.isEnabled(L)){o.layers.enable(L);lamps.push(o)}}else if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.material)all.push(o)});
  const id=o=>[].concat(o.material)[0].id;all.sort((a,b)=>id(a)-id(b));                                                    // the same paint together: then a handful needs few new shaders
  const mode=f=>{const tm=r.toneMapping,ac=r.autoClear,mask=cam.layers.mask,was=r.getRenderTarget();r.toneMapping=THREE.NoToneMapping;r.autoClear=true;try{f()}catch(e){console.warn('gently',e.message)}finally{r.toneMapping=tm;r.autoClear=ac;cam.layers.mask=mask;r.setRenderTarget(was)}};
  try{for(let i=0;i<all.length;i+=size){const some=all.slice(i,i+size),few={traverse(f){some.forEach(f)},traverseVisible(){}};mode(()=>{r.setRenderTarget(this.composer.inputBuffer);r.compile(few,cam,S)});await idle('shaders');
    const cull=some.map(o=>o.frustumCulled);for(const o of some){o.layers.enable(L);o.frustumCulled=false}
    mode(()=>{cam.layers.set(L);this.sunLive.shadow.needsUpdate=true;r.setRenderTarget(rt);r.render(S,cam)});some.forEach((o,k)=>{o.layers.disable(L);o.frustumCulled=cull[k]});await idle('card');seen?.(Math.min(all.length,i+size),all.length)}}
  finally{for(const o of lamps)o.layers.disable(L)}this._drawn=1;return all.length}
 /** PHONES. Take everything of these scenes off the graphics card. three.js puts back by itself whatever is drawn again. */
 forget(...roots){const T=new Set(),M=new Set(),g=new Set(),see=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture)T.add(t)};for(const R of roots)R?.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const m of[].concat(o.material||[])){M.add(m);for(const k in m){const t=m[k];see(t)}if(m.uniforms)for(const k in m.uniforms)see(m.uniforms[k]?.value)}});
  for(const x of[...T,...M,...g])x.dispose();return[T.size,M.size,g.size]}
 /** The shadow shaders of _casters(), and nothing but them: they stand where the sun's shadow camera sees them, while the picture is taken by a camera that looks at nothing. Their own 24 looks are never compiled. */
 _shadowKinds(){if(!this.q.live)return;const K=this._casters(),S=this.scene;S.add(K);K.position.copy(this.sunLive.target.position);K.updateMatrixWorld(true);try{this._shadowOnly()}catch(e){console.warn('casters',e.message)}finally{S.remove(K)}}
 /** Keeps the frame rate by changing the sharpness, seldom and only when that helps (class Pacer). G.clock.budget is the time the screen really gives a picture. */
 _pace(){const t=performance.now(),ms=t-this._t,got=this.gpu.poll(probe.gpu);this._t=t;this.gpu.idle=(!this.autoScale||this.opt.adaptive===false)&&!probe.gpu;if(document.hidden){this.pacer.clear();return}if(ms>0&&ms<1500)this.fps=damp(this.fps,1000/ms,1.5,ms/1000);
  if(!this.autoScale||this.opt.adaptive===false||G.phase!=='play'||G.paused||this._low/* cards: a small picture says nothing about the fight */){this.pacer.n=this.pacer.gn=0;return}
  const P=this.pacer,R=P.relief;if(P.step(ms,got?this.gpu.ms:0,G.clock?.budget||1000/60,this._floor(),this.wanted!=='custom',this.gpu.rare)&&P.relief!==R)this._apply()}
 /** Phones only: may the game choose the quality itself? Yes until somebody picks one by hand (settings: autoQuality; without that switch: as long as it stands on the default). */
 _byItself(q){const S=G.settings||{};return PH&&q!=='custom'&&(typeof S.autoQuality==='boolean'?S.autoQuality:q==='medium')}
 /** Phones hide what they are, so ask with the real thing: behind the loading picture the first view of the match is drawn six times and the card must hand back one dot, which it can only do when all is finished.
  *  Too slow for 60 with some air: one step simpler, or softer. Never nicer by itself: a phone that is bored may still have no room (an iPhone closes the page), so 'high' is picked by hand. The answer is kept for the next start. E.tried = what it found. */
 _choose(dt){const r=this.renderer,g=r.getContext(),px=new Uint8Array(4),dot=()=>{r.setRenderTarget(null);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},look=n=>{this.render(dt);this.render(dt);dot();const t=performance.now();for(let i=0;i<n;i++)this.render(dt);dot();return(performance.now()-t)/n},
   T=this.tried=[],own=this._byItself(G.settings?.quality),go=t=>{this.phoneTier=t;this.setQuality(G.settings?.quality)};let ms=look(4);T.push([this.base,Math.round(ms*10)/10]);
  if(own){if(ms>14.5&&this.base!=='low'){go(this.base==='high'?'medium':'low');ms=look(4);T.push([this.base,Math.round(ms*10)/10])}
   else if(ms<6.5&&this.base==='medium'&&!PH){go('high');const m=look(4);T.push(['high',Math.round(m*10)/10]);if(m>11)go('medium');else ms=m}
   save('phoneTier',this.phoneTier)}
  if(ms>14.5&&this.opt.adaptive!==false){this.pacer.scale=Math.max(this._floor(),Math.round(Math.sqrt(12.5/ms)*50)/50);T.push(['sharpness',this.pacer.scale])}this.pacer.clear();this.pacer.hold=1.5}
 /** Computers: with what sharpness should this match begin? Behind the loading picture the first view is drawn at full sharpness and at 70%, and the card must hand back one dot each time, which it can only do when all is finished. Two measurements give what stays and what goes with the dots. It begins with the sharpness that needs at most 72% of the time (a busy moment costs about 1.3 times the first view), and the Pacer never goes above the one that needs 85%.
  *  At most .4 s, in two pieces. Kept per arena, window and people for this visit, together with what the match itself taught us. E.tried = what it found. ?old=tune: begin with full sharpness and find out in the fight. */
 async tune(force=false){const P=this.pacer,S=G.settings||{},r=this.renderer,g=r.getContext();if(PH||OLD('tune')||!force&&!this.autoScale||this.opt.adaptive===false||document.hidden)return null;const own=this.wanted==='custom';      // a mix of your own: only the sharpness moves, nothing you picked is made simpler

  r.getDrawingBufferSize(_v2);const look=[_v2.x,_v2.y,S.quality,S.frameRate,G.seats.length].join(),key=[G.map?.id||G.map?.name,G.mode,!!this.level?.night,look].join(),M=this._tunes||=new Map(),was=this._tuned,T=S.frameRate==='30'?1000/30:Math.min(1000/60,G.clock?.budget||17),floor=this._floor();
  if(was&&was.look===look){was.scale=P.scale;was.relief=P.relief}
  const set=v=>{const R=P.relief;P.scale=v.scale;P.relief=v.relief;P.F=v.F;P.B=v.B;P.fails=null;P.wall=v.wall;P.clear();P.hold=.7;if(R!==P.relief)this._apply();this._tuned=v;return v},had=M.get(key);if(had)return set(had);
  const px=new Uint8Array(4),t0=performance.now(),now=()=>performance.now(),dot=()=>{r.setRenderTarget(null);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},time=(s,warm)=>{P.scale=s;for(let i=0;i<warm;i++)this.render(1/60);dot();const a=now();this.render(1/60);dot();const one=now()-a,n=Math.max(1,Math.min(4,Math.floor(80/one))),b=now();for(let i=0;i<n;i++)this.render(1/60);dot();return(now()-b)/n};
  const had1=P.scale,rel=P.relief;let v=null;try{if(rel){P.relief=0;this._apply()}const full=time(1,5);await new Promise(f=>setTimeout(f));if(now()-t0>400&&full<T*.72)return set({scale:1,relief:0,F:.24,B:.76,wall:2,look});const soft=now()-t0>280?full*.6124:time(.7,2),b=(full-soft)/.51,a=full-b;this.tried=[[this.base,r1(full)],['at 70%',r1(soft)]];
   if(b<full*.12)v={scale:1,relief:0,F:.24,B:.76,wall:2};      // sharpness changes next to nothing: something else is slow
   else{const fit=t=>Math.sqrt(Math.max(0,t*T-a)/b),s=Math.floor(fit(.72)*50)/50,w=fit(.85);v={scale:clamp(s,floor,1),relief:0,F:clamp(a/full,.05,.7),B:0,wall:w>=1?2:Math.max(floor,w)};v.B=1-v.F;
    if(s<floor&&!own)for(let need=a+b*floor*floor;need>T*.72&&v.relief<2;){v.relief++;if(now()-t0>280){need*=.88;continue}P.relief=v.relief;this._apply();need=time(floor,2);this.tried.push(['simpler '+v.relief,r1(need)])}}
   if(v.scale<1)this.tried.push(['sharpness',v.scale])}catch(e){console.warn('tune',e.message)}
  v||={scale:had1,relief:rel,F:.24,B:.76,wall:2};v.look=look;v.took=Math.round(now()-t0);if(P.relief!==v.relief){P.relief=v.relief;this._apply()}M.set(key,v);return set(v)}
 /** Behind the loading picture: does this computer draw the first view in time? If not, it starts on a simpler step, but only on one that is clearly quicker here than the full picture, and never with less sharpness, unless the full picture needs three times its time. One slow answer proves nothing (a chip that just woke up is slow at everything), so the quickest of several counts. What the fight itself finds out (class Fit) is remembered, this guess is not. At most a second and a half. E.suited = what it found. */
 async suit(force=false){const F=this.fit;if(!F.on||F.still||!force&&document.hidden)return null;const n=G.seats.length||1,r=this.renderer,g=r.getContext(),T=1000/60,t0=performance.now(),now=()=>performance.now(),px=new Uint8Array(4),dot=()=>{r.setRenderTarget(null);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},L=this.suited=[],rest=()=>new Promise(f=>setTimeout(f,8)),
  time=()=>{this.render(1/60);this.render(1/60);dot();let a=now();this.render(1/60);dot();const one=now()-a;if(one>45)return one;const n=Math.max(2,Math.min(4,Math.floor(45/one)));a=now();for(let i=0;i<n;i++)this.render(1/60);dot();return Math.min(one,(now()-a)/n)},look=()=>{const c=time();L.push([F.card,r1(c)]);return c},to=k=>{F.card=k;F.tell()},left=()=>1500-(now()-t0);
  if(n!==F.people){F.begin(n);this._apply();this.views=0}const from=F.card;try{let c=look();for(let i=0;i<2&&c>T*.85&&left()>500;i++){await rest();c=Math.min(c,look())}
   const hard=F.ladder.findIndex(s=>s.sharp);
   if(c>T*3&&from<hard){to(F.ladder.length-(c>T*5?1:2));await rest();if(look()>c*.75)to(from);else F.guess=true}
   else if(c>T*.85&&from<hard-1){let best=c,k=from;for(let i=from+1;i<hard&&left()>300;i++){to(i);await rest();const q=look();if(q<best*.95){best=q;k=i;if(q<T*.8)break}}to(from);if(k>from){await rest();if(Math.min(c,look())*.93>best){to(k);F.guess=true}}}
   else while(F.card&&c<T*.5&&left()>300){to(F.card-1);await rest();c=look();if(c>T*.72){to(F.card+1);break}}}catch(e){console.warn('suit',e.message)}F.fresh();return L}
 _floor(){return clamp(num(this.opt.adaptiveMin,.7),.5,.9)}
 /** Glows, smoke, tracers and shields leave no depth, so over a blurred sky they would melt with it: they get their own layer and are drawn after the blur. */
 _sortFx(){const L=this._fx||=[];L.length=0;for(const c of this.scene.children)if(!c.isCamera&&c!==this.sky.group)c.traverse(o=>{if(o.isLight){o.layers.mask|=6;return}const m=o.material;if(o.isMesh&&m&&m.transparent&&!m.depthWrite&&!m.polygonOffset&&(m.isShaderMaterial||m.isMeshBasicMaterial)){o.layers.set(1);L.push(o)}})}
 /** One picture: every person's view, each drawn with this.camera (the lens), which borrows that person's eyes. After the match the winner gets one big picture. */
 render(dt=1/60){if(PH&&this._drawn&&this.level!==this._asked&&G.phase!=='menu'&&++this._drawn>2){this._asked=this.level;try{this._choose(dt)}catch(e){console.warn('choose',e.message)}}const r=this.renderer,S=this.scene,all=G.seats,one=all.length>1&&G.phase==='over',n=one?1:all.length,W=()=>this._W,H=()=>this._H;this.level?.sheet?.look();this._pace();this._n++;this._fit(n,one?FULL:all[0].view);this.gpu.begin(this._n);r.info.autoReset=false;r.info.reset();
  const pr=r.getPixelRatio(),cw=this.cell.x,ch=this.cell.y;
  try{if(n>1){for(const t of all){t.camera.visible=true;if(t.actor?.puppet?.root)t.actor.puppet.root.visible=true}S.updateMatrixWorld();this._shareSun();S.matrixWorldAutoUpdate=false;this._gaps(all)}      // places of all things and the moving shadows: once for everybody
   for(let i=0;i<n;i++){const s=all[i],v=s.view;
    if(all.length>1)for(const t of all){t.camera.visible=t===s;const p=t.actor?.puppet;if(p?.root)p.root.visible=one||t!==s||!!t.rig?.third}     // nobody sees their own body, everybody sees the others'
    if(n>1){const x=Math.round(v.x*(W()-cw)/(1-v.w)||0),y=Math.round(v.y*(H()-ch)/(1-v.h)||0),b=H()-y-ch;r.setViewport(x/pr,b/pr,cw/pr,ch/pr);r.setScissor(x/pr,b/pr,cw/pr,ch/pr);r.setScissorTest(true)}
    this._lens(s);withSeat(s,this._draw||=(d,q,m)=>this._view(d,q,m),dt,s,n);if(n>1&&i===(n>>1)-1&&this.waits==='half')this._mark()}}
  finally{S.matrixWorldAutoUpdate=true;r.setScissorTest(false);r.setViewport(0,0,this._w,this._h);for(const t of all)t.camera.visible=true;r.info.autoReset=true;const w=this.waits;if(w==='end'||w==='half'&&n<2||w!=='off'&&!this._dot)this._mark();this.gpu.end()}}
 /** WAITING FOR THE CARD. Safari on a small Apple chip falls into a slow state of 2 to 4 times the work per picture as soon as script and card take turns resting; while somebody waits for the card it stays fast (measured on a MacBook Neo, full screen: 22 to 35 pictures a second without, 47 with). So at the very end of a picture one dot is asked back, which the card can only answer when it is done.
  *  'end': after everything. 'half': the dot is made after the first half of the views, so the card draws the second half while the script already works on the next picture, and still somebody waits every time. 'mid': the dot is made right after the solid pass, so the last passes run while the browser already puts the page together. flush: what is there so far goes to the card at once. One view only: with several it made things worse. Live: self.__old.wait='off' | 'end' | 'mid', self.__old.flush=true | false; ?old=wait: off. */
 get waits(){return LAB.wait||(OLD('wait')?'off':G.phase==='menu'?this.hand.many?CALM?'end':'off':this.hand.way:G.seats.length>1===this.hand.many?this.hand.way:'off')}
 /** The menu draws itself (ui/stage.js) and tells us when it is done. */
 stageDone(){if(this.waits!=='off'){this._mark();this.renderer.setRenderTarget(null)}}
 _mark(){const r=this.renderer;r.setRenderTarget(this._dot||=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}));r.clear(true,false,false)}
 calm(){if(this.waits==='off'||document.hidden)return 0;const r=this.renderer,g=r.getContext();if(!this._dot)return 0;const t=performance.now(),pb=g.getParameter(g.PIXEL_PACK_BUFFER_BINDING);r.setRenderTarget(this._dot);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,PX1);if(pb)g.bindBuffer(g.PIXEL_PACK_BUFFER,pb);r.setRenderTarget(null);return this.waited=performance.now()-t}
 /** Dark lines between the views and a quiet blue where nobody sits (the standings lie on top of it: ui/results.js). */
 _gaps(L){const r=this.renderer,c=r.getClearColor(this._cc),a=r.getClearAlpha(),pr=r.getPixelRatio(),W=this._W,H=this._H,cw=this.cell.x,ch=this.cell.y,cols=Math.round(1/L[0].view.w),rows=Math.round(1/L[0].view.h);r.setRenderTarget(null);r.setScissorTest(false);r.setClearColor(GAP,1);r.clear(true,true,false);
  for(let i=L.length;i<cols*rows;i++){const x=i%cols,y=i/cols|0;r.setScissor(Math.round(x*(W-cw)/Math.max(1,cols-1))/pr,(H-Math.round(y*(H-ch)/Math.max(1,rows-1))-ch)/pr,cw/pr,ch/pr);r.setScissorTest(true);r.setClearColor(SPARE,1);r.clear(true,false,false)}r.setScissorTest(false);r.setClearColor(c,a)}
 /** Several people: one map of all moving things over the whole arena, drawn once with every body in it. A camera that looks at nothing makes three.js do just the shadow part. */
 _shareSun(){if(!this.q.live){this._noSun();return}if(!this._sunC||this._n%this.q.every)return;this._aim(this.sunLive,this._sunC,this._sunH,220,this._sunUp);this._shadowOnly()}
 /** Draws the moving things' shadow map and no picture. */
 _shadowOnly(){const r=this.renderer,c=this._void||=(()=>{const k=new THREE.OrthographicCamera(-.01,.01,.01,-.01,.1,.2);k.position.set(0,-4000,0);k.updateMatrixWorld();k.blind=!OLD('bundle');return k})(),tm=r.toneMapping,S=this.scene,au=S.matrixWorldAutoUpdate;
  this.sunLive.shadow.needsUpdate=true;S.matrixWorldAutoUpdate=false;r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(this._thumb||=slimLight(new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType})));try{r.render(S,c)}finally{r.toneMapping=tm;S.matrixWorldAutoUpdate=au;r.setRenderTarget(null)}}
 /** Draw one more layer of the scene onto what is already there. 1 = solid things, 2 = glows and smoke, 4 = glass. */
 _more(A,mask){const r=this.renderer,S=this.scene,c=this.camera,au=S.matrixWorldAutoUpdate,ac=r.autoClear;c.layers.mask=mask;S.matrixWorldAutoUpdate=false;r.autoClear=false;r.setRenderTarget(A);try{r.render(S,c)}finally{S.matrixWorldAutoUpdate=au;r.autoClear=ac}}
 /** Glass that bends what is behind it (the black hole's lens). For that three.js draws the whole arena a second time, a quarter of all the work. The arena is already there: so glass gets a layer and a turn of its own, and the one solid thing in that layer is the finished picture. */
 _toGlass(o){const L=this._glass||=[];if(!L.includes(o)){o.layers.set(2);L.push(o)}}
 /** The same for less (?old=lens: the way above): glass that asks for it (G.glass) gets a half-size copy of the finished picture and is drawn among the glows, in the turn they have anyway. No depth, no smaller sizes, four bytes a dot. */
 _under(from){const r=this.renderer,ac=r.autoClear,w=Math.max(2,from.width>>1),h=Math.max(2,from.height>>1),q=this._copy||=(()=>{const m=new THREE.ShaderMaterial({uniforms:{tC:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:THREE.NoBlending,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D tC;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(tC,u).rgb,1.);}'}),o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);o.frustumCulled=false;
   return{o,m,c:new THREE.Camera(),t:slimLight(new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false}))}})();
  if(q.t.width!==w||q.t.height!==h)q.t.setSize(w,h);q.m.uniforms.tC.value=from.texture;r.autoClear=false;r.setRenderTarget(q.t);r.render(q.o,q.c);r.autoClear=ac;for(const o of G.glass)o.material.uniforms.tC.value=q.t.texture}
 _drawGlass(A){const q=this._behind||=(()=>{const m=new THREE.ShaderMaterial({uniforms:{tC:{value:null},uOn:{value:0}},depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:THREE.NoBlending,vertexShader:'uniform float uOn;varying vec2 u;void main(){u=uv;gl_Position=uOn>0.?vec4(position.xy,0.,1.):vec4(2.,2.,2.,1.);}',fragmentShader:'uniform sampler2D tC;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(tC,u).rgb,1.);}'}),
   q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;q.visible=false;q.layers.set(2);this.scene.add(q);
   q.onBeforeRender=r=>{const t=r.getRenderTarget(),on=!!q.A&&t!==q.A;if(on&&t.samples)q.soft=t;m.uniforms.tC.value=on?q.A.texture:null;m.uniforms.uOn.value=on?1:0;m.uniformsNeedUpdate=true};return q})();                              // three.js draws it twice: into the picture the glass looks at (yes) and into the real one (nothing: a picture cannot be painted with itself)
  q.A=A;q.visible=true;try{this._more(A,4)}finally{q.visible=false;q.A=null}if(q.soft){q.soft.samples=0;q.soft.dispose();q.soft=null}}      // that picture is smooth already: no need to take four samples of it
 /** Bloom in our own order: picking out what shines (strongest channel, not brightness: a pure blue glow counts too, sunlit white does not) and the first halving are one step, and the soft pictures are kept in the small float format. */
 _glow(){const b=this.bloom,P=b.mipmapBlurPass,m=new THREE.ShaderMaterial({uniforms:{tC:{value:null}},depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`uniform sampler2D tC;varying vec2 u;void main(){ivec2 n=textureSize(tC,0);int w=dFdx(u.x)*float(n.x)<2.2?2:4;ivec2 b=ivec2(floor(u*vec2(n)+.25))-w/2;vec3 s=vec3(0.);for(int i=0;i<w*w;i++){vec3 c=texelFetch(tC,clamp(b+ivec2(i%w,i/w),ivec2(0),n-1),0).rgb;float m=max(c.r,max(c.g,c.b));if(m>1.55&&m<1e5)s+=c*(min(1.,5./m)*smoothstep(1.55,2.6,m));}s/=float(w*w);gl_FragColor=vec4(s,1.);}`});
  const small=t=>{if(t.texture.format!==THREE.RGBFormat){t.texture.format=THREE.RGBFormat;t.texture.type=THREE.UnsignedInt101111Type;t.dispose()}};
  b.update=(r,input)=>{const D=P.downsamplingMipmaps,U=P.upsamplingMipmaps,d=P.downsamplingMaterial,u=P.upsamplingMaterial,go=(M,to)=>{P.fullscreenMaterial=M;r.setRenderTarget(to);r.render(P.scene,P.camera)};let from=D[0];for(const t of D)small(t);for(const t of U)small(t);
   m.uniforms.tC.value=input.texture;go(m,from);for(let i=1;i<D.length;i++){d.setSize(from.width,from.height);d.inputBuffer=from.texture;go(d,D[i]);from=D[i]}
   for(let i=U.length-1;i>=0;i--){u.setSize(from.width,from.height);u.inputBuffer=from.texture;u.supportBuffer=D[i].texture;u.radius=!i&&this.fine?P.radius*P.radius:P.radius;go(u,U[i]);from=U[i]}u.radius=P.radius}}
 /** The first buffer without its depth: the blur reads that depth and may write its result straight back, no copy needed before the glows are drawn on top. */
 _deep(M,A){const r=this.renderer,g=r.getContext(),q=r.properties,D=A.depthTexture,c=q.get(M.texture).__webglTexture,d=q.get(D).__webglTexture,f=this._deepRT||={rt:slimLight(new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}))};
  if(f.c!==c||f.d!==d||f.g!==g){if(f.fb)g.deleteFramebuffer(f.fb);f.c=c;f.d=d;f.g=g;f.fb=g.createFramebuffer();f.rt.setSize(M.width,M.height);r.state.bindFramebuffer(g.FRAMEBUFFER,f.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,c,0);g.framebufferTexture2D(g.FRAMEBUFFER,D.format===THREE.DepthStencilFormat?g.DEPTH_STENCIL_ATTACHMENT:g.DEPTH_ATTACHMENT,g.TEXTURE_2D,d,0);r.setRenderTargetFramebuffer(f.rt,f.fb)}return f.rt}
 /** Nobody reads the depth of this surface any more before it is wiped: so the chip need not write it back to memory at the end of the pass (4 bytes a dot, 2 in the live shadow map). Only works right after the last draw into it. ?old=keepdepth. */
 _forgetDepth(t){if(KEEP||!t)return;const r=this.renderer,g=r.getContext(),was=r.getRenderTarget();if(was!==t)r.setRenderTarget(t);g.invalidateFramebuffer(g.FRAMEBUFFER,[t.dstencil?g.DEPTH_STENCIL_ATTACHMENT:g.DEPTH_ATTACHMENT]);if(was!==t)r.setRenderTarget(was)}
 _bare(A){const r=this.renderer,g=r.getContext(),t=r.properties.get(A.texture).__webglTexture,f=this._bareRT||={rt:new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false})};
  if(f.t!==t||f.g!==g){if(f.fb)g.deleteFramebuffer(f.fb);f.t=t;f.g=g;f.fb=g.createFramebuffer();f.rt.setSize(A.width,A.height);r.state.bindFramebuffer(g.FRAMEBUFFER,f.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);r.setRenderTargetFramebuffer(f.rt,f.fb)}return f.rt}
 _lens(s){const c=this.camera,e=s.camera;e.aspect=c.aspect;c.position.copy(e.position);c.quaternion.copy(e.quaternion);c.fov=e.fov;c.near=e.near;c.far=e.far;c.updateProjectionMatrix()}
 _view(dt,seat,n){const r=this.renderer,cam=this.camera,S=this.scene,me=seat.actor,b=seat.fb;
  // feedback the picture itself gives
  const k=Math.min(dt,.05);b.hurt=Math.max(0,b.hurt-k*2.2);b.dash=Math.max(0,b.dash-k*4);b.pop=Math.max(0,b.pop-k*3.5);
  const hp=me&&me.alive&&G.phase==='play'?me.hp/(me.maxHp||100):1,low=G.mode==='practice'?0:clamp((.35-hp)/.35,0,1);b.low=damp(b.low||0,low,5,k);b.grey=damp(b.grey,me&&!me.alive&&G.phase==='play'?.45:low*.22,4,k);
  const l=this.lens.uniforms,f=this.film.uniforms;b.pull=damp(b.pull||0,b.dash*b.dash,34,k);l.get('uBlur').value=b.pull*this.rush;l.get('uHurt').value=b.hurt*.55;const lift=me?.alive?1-b.pop:1;l.get('uLow').value=b.low*lift*(.32+.1*Math.sin(performance.now()*.006));f.get('uGrey').value=b.grey*lift;b.cool=damp(b.cool||0,this.night?.3+.7*clamp((.9-hp)/.6,0,1):0,3,k);f.get('uCool').value=b.cool;this.haze.uniforms.get('uMist').value.z=G.time;   /* your own knockout never darkens: it lifts the red edge and the grey of low health for a moment */
  f.get('uPop').value=b.pop*b.pop*.5;l.get('uDusk').value=n<2&&!OLDCARDS?clamp(+this.dusk||0,0,1):0;
  if(PH&&this._n%60===0)this._still();
  if(!cam.parent)S.add(cam);cam.updateMatrixWorld();this.sky.update(cam,seat===G.seats[0]?k:0);if(n>1)this.sky.group.updateMatrixWorld();this.haze.aim(cam);
  const gun=G.vm?.gun;if(gun!==seat._gun||this._n%90===0){seat._gun=gun;for(const c of seat.camera.children)c.traverse(o=>{if(o.castShadow&&o.isMesh)o.castShadow=false});       // your own gun is too close to the eye for the shadow map
   if(G.vm?.guns)for(const e of G.vm.guns.values())if(e.g&&!e.g._lazy){e.g._lazy=true;e.g.updateMatrixWorld=lazyMatrix}}                                              // the 27 guns you are not holding need no sums either
  {const s=this.skyLight.shadow,o=now('far'),own=n>1&&!now('perview'),lean=now('thrift')?0:this.thrift,h=(own?seat.view.h:1)*LEAN[lean];THREE.THRIFT.dots=DOTSMALL[lean];G.lean=LEAN[lean];s.radius=o?1e6:FAR*h;s.intensity=o?1e6:(LAB.carved||CARVED)*h;cam.userData.tall=h;      // in a view of half the height everything is half as big: its details end at half the way
   if(n>1)for(const a of G.actors)for(const r of a.puppet?.rigs||[])if(own)r.view(seat,seat.i);else r.lod(r.near||0)}this._page();
  if(!this.q.live){if(n<2)this._noSun()}else if(n<2&&this._n%this.q.every===0&&due(cam,dt)){       // moving-things shadow (fx/due.js: only when its lateness would show): a box ahead of the camera, snapped to whole texels so edges never crawl
   const e=cam.matrixWorld.elements;c0.set(-e[8],0,-e[10]).normalize().multiplyScalar(LIVE*.58);c0.x+=e[12];c0.y=e[13]-1;c0.z+=e[14];X.set(0,1,0).cross(this.sunDir).normalize();Y.copy(this.sunDir).cross(X);const tx=LIVE*2/this.q.live;
   const a=Math.round(c0.dot(X)/tx)*tx,b=Math.round(c0.dot(Y)/tx)*tx,d=c0.dot(this.sunDir);c0.copy(X).multiplyScalar(a).addScaledVector(Y,b).addScaledVector(this.sunDir,d);this._aim(this.sunLive,c0,LIVE,110);this.sunLive.shadow.needsUpdate=true;this.casters.look(cam,this.sunDir,this.area?this.area.min.y:-3)}
  const tm=r.toneMapping,ac=r.autoClear;r.toneMapping=THREE.NoToneMapping;
  try{let A=this.composer.inputBuffer,M=this.mid,[P,Q]=this.fin,low=false;const F=A,dof=this.blur.aim(cam,k,this.dof,A.height,A.width,seat),late=dof&&!this.blur.w.all,ao=this.small&&dof&&n<2?1-Math.min(1,this.blur.w.all/.7):1;/* the contact shadows leave while the blur comes and are gone before the small picture takes over */
   if(this.small&&dof&&n<2&&G.draft&&this.blur.w.all>=.7&&this.small[0].width>4&&this.small[0].width<A.width&&!G.glass?.some(shown)&&!this._glass?.some(shown)){low=true;[A,M,P]=this.small}this._low=low;if(late&&this._n%40===1&&seat===G.seats[0]||!this._fx)this._sortFx();const orb=!!G.glass?.some(shown),lens=orb||this._glass?.some(shown);cam.layers.mask=late||lens?1:3;
   THREE.THRIFT.walls=this.level?.walls?.look(cam)||null;this.renderPass.render(r,A,M,k);if(this.waits==='mid')this._mark();if(LAB.flush)r.getContext().flush();this.casters.on=false;for(const e of r.renderLists.get(S,0).transmissive)this._toGlass(e.object);if(lens){if(!orb)this._drawGlass(A);if(!late){if(orb)this._under(A);this._more(A,2)}}{const h=this.haze.uniforms,w=h.get('uShade').value,o=this.ao;if(ao<=0)w.w=0;else if(o.enabled&&o.draw){const t=Math.tan(cam.fov*DEG/2)/cam.zoom,c=this._cc.set(0x1d1626).convertSRGBToLinear();o.draw(r,cam,t*cam.aspect,t);h.get('tShade').value=o.map;h.get('uHalf').value.set(t*cam.aspect,t,2);w.set(c.r,c.g,c.b,3.2*ao)}else if(o.enabled){o.render(r,A,M,k);h.get('tShade').value=o.writeTargetInternal.texture;const t=Math.tan(cam.fov*DEG/2)/cam.zoom,f=o.configuration.halfRes;h.get('uHalf').value.set(t*cam.aspect,t,f?1:0);h.get('tDeep').value=f?o.depthDownsampleTarget.textures[0]:null;const c=this._cc.copy(o.configuration.color).convertSRGBToLinear();w.set(c.r,c.g,c.b,o.configuration.intensity)}else w.w=0}
   this.haze.uniforms.get('uReady').value=dof?1:0;if(dof&&LENS){const D=low?A.depthTexture:this.composer.depthTexture,H=this.hazePass.fullscreenMaterial;this.blur.far3(r,A,D,this.dof,undefined,F);H.depthBuffer=D;this.hazePass.render(r,A,M,k);if(low)H.depthBuffer=this.composer.depthTexture;if(late&&(orb||this._fx.some(o=>shown(o)&&o.count!==0))){if(orb)this._under(M);const D=this._deep(M,A);D.dstencil=A.depthTexture.format===THREE.DepthStencilFormat;this._more(D,2);this._forgetDepth(D)}this.gradePass.render(r,M,P,k)}
   else if(dof){this.hazePass.render(r,A,M,k);const more=late&&this._fx.some(o=>o.visible);this.blur.render(r,M,this.composer.depthTexture,more?A:this._bare(A),this.dof,undefined,true,more);
    if(more){if(orb)this._under(A);this._more(A,2)}
    this.gradePass.render(r,A,P,k)}
   else this.mainPass.render(r,A,P,k);const aa=this._one||low?null:this.aa;if(aa)aa.render(r,P,Q,k);(this._one&&!low?this.edgeLens:this.lensPass).render(r,aa?Q:P,null,k)}finally{THREE.THRIFT.walls=null;S.matrixWorldAutoUpdate=n<2;cam.layers.mask=7;r.toneMapping=tm;r.autoClear=ac;r.setRenderTarget(null)}}
}
