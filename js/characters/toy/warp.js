// The last step of every toy: from the ONE canonical body to a duckling or a giant. Written by Tobias, numbers by Colette (shape.js). Plain numbers only, runs in the worker.
//
// ---- THE AGREEMENT (read this, Colette) ------------------------------------------------------------------------------------------
// shape.js:  export const SHAPE={human:{regular:{body:{…},warp:{…}},slim:…,round:…,chunky:…,pear:…,buff:…,tiny:…},bear:{…7 builds…},cat:…,bunny:…,fox:…,panda:…,frog:…,duck:…,croc:…,dog:…}
//  body = what goes into body(o) of body.js: {bw trunk width, belly, chest, arm thickness, leg thickness, hipw} (all 1 = canonical; clay grows, clothes follow, folds stay the same size). Keep within .8 … 1.35.
//  warp = factors on the finished skin and its joints (1 = leave it, leave out what you do not need). Keep within .6 … 1.6:
//    leg      length of the legs, ankle to hip (canonical .37 m). The sole stays on the floor, everything above moves up or down
//    trunk    length of the trunk, hip to neck (canonical .455 m)
//    shoulder width of the chest and how far out the arms start       hip   width of the lower trunk and how far apart the legs stand
//    depth    how deep chest and belly are, front to back
//    arm      length of the arms, shoulder to wrist (canonical .364 m)  girth  thickness of the arms      thigh  thickness of the legs
//    hand     size of the hands      foot   size of the feet and shoes  tail   size of the tail
//    head     size of the head with hair, hat and face (1.07 = lab A's person)      neck  metres the head is lifted (+) or sunk (-), about -.03 … +.05
//  There is no overall size: the game scales every toy so that it stands exactly as tall as today's (forge.js, `size`). Only proportions count here.
// How it works: every bone has a simple map (stretch about its joint, then follow its parent), and a point takes the mix of the maps of the bones that pull on it, the same mix that bends an elbow later.
// So skin, clothes, buttons and scarf at one place always move the same way: nothing that fitted before can clip afterwards.
import {JOINT,PARENT,BONES,B} from './body.js';
export const WARP={leg:1,trunk:1,shoulder:1,hip:1,depth:1,arm:1,girth:1,thigh:1,hand:1,foot:1,tail:1,head:1.07,neck:0};
/** All the maps for one set of numbers: {M: Float64Array(bones*12) rows of 3x4, joint(name) -> [x,y,z] in the new body, JOINT}. */
export function warpOf(w={}){w={...WARP,...w};const n=BONES.length,M=new Float64Array(n*12),J={},A=[.6525,-.7578];
 // stretch: s = [x,y,z] along the axes, or along the arm (len) and across it (gir)
 const put=(b,m,from,to)=>{const o=B[b]*12;for(let r=0;r<3;r++){for(let c=0;c<3;c++)M[o+r*4+c]=m[r*3+c];M[o+r*4+3]=to[r]-(m[r*3]*from[0]+m[r*3+1]*from[1]+m[r*3+2]*from[2])}},diag=(x,y,z)=>[x,0,0,0,y,0,0,0,z],
  arm=(s,l,g)=>{const x=A[0]*s,y=A[1];return[g+(l-g)*x*x,(l-g)*x*y,0,(l-g)*x*y,g+(l-g)*y*y,0,0,0,g]},at=(b,p)=>{const o=B[b]*12;return[0,1,2].map(r=>M[o+r*4]*p[0]+M[o+r*4+1]*p[1]+M[o+r*4+2]*p[2]+M[o+r*4+3])};
 const ank=.1*w.foot,hipY=ank+(.47-.1)*w.leg,up=hipY+(.5-.47)*(w.leg*.5+.5);
 J.root=[0,0,0];put('root',diag(1,1,1),[0,0,0],[0,0,0]);
 // trunk from low to high: each part starts where the one below ends
 J.hips=[0,up,0];put('hips',diag(w.hip,w.trunk*.5+.5,w.depth),JOINT.hips,J.hips);const yb=up+.02*(w.trunk*.5+.5);J.body=[0,yb,0];put('body',diag((w.hip+w.shoulder)/2,w.trunk,w.depth),JOINT.body,J.body);
 const yc=yb+.18*w.trunk;J.chest=[0,yc,0];put('chest',diag(w.shoulder,w.trunk,w.depth),JOINT.chest,J.chest);M.copyWithin(B.belly*12,B.body*12,B.body*12+12);J.belly=at('body',JOINT.belly);
 const yh=yc+.255*w.trunk+w.neck;J.head=[0,yh,0];put('head',diag(w.head,w.head,w.head),JOINT.head,J.head);for(const b of['earL','earR','lidL','lidR','hairL','hairR','hairB','hat','earL2','earR2','spin'])if(b in B){M.copyWithin(B[b]*12,B.head*12,B.head*12+12);J[b]=at('head',JOINT[b])}
 for(const s of[-1,1]){const S=s<0?'L':'R',a='arm'+S,e='elbow'+S,h='hand'+S;J[a]=at('chest',JOINT[a]);J[a][2]=JOINT[a][2];put(a,arm(s,w.arm,w.girth),JOINT[a],J[a]);J[e]=at(a,JOINT[e]);put(e,arm(s,w.arm,w.girth),JOINT[e],J[e]);J[h]=at(e,JOINT[h]);put(h,diag(w.hand,w.hand,w.hand),JOINT[h],J[h]);
  const l='leg'+S,k='knee'+S,f='foot'+S,out=(w.hip-1)*JOINT[l][0];J[l]=[JOINT[l][0]+out,hipY,0];put(l,diag(w.thigh,w.leg,w.thigh),JOINT[l],J[l]);J[k]=at(l,JOINT[k]);J[k][0]=JOINT[k][0]+out;put(k,diag(w.thigh,w.leg,w.thigh),JOINT[k],J[k]);J[f]=[JOINT[f][0]+out,ank,JOINT[f][2]*w.foot];put(f,diag(w.foot,w.foot,w.foot),JOINT[f],J[f])}
 for(const[b,f]of[['bell','hips'],['loose1','chest'],['loose2','chest'],['loose3','hips']]){M.copyWithin(B[b]*12,B[f]*12,B[f]*12+12);J[b]=at(f,JOINT[b])}
 J.tail=at('hips',JOINT.tail);put('tail',diag(w.tail,w.tail,w.tail),JOINT.tail,J.tail);J.tail2=at('tail',JOINT.tail2);put('tail2',diag(w.tail,w.tail,w.tail),JOINT.tail2,J.tail2);
 const W={M,J,w,at};return w.size?fit(W,w.size):W}
/** Move a finished level (sew.js build) into the new body, in place: points, normals, and nothing else. */
export function warp(L,W){const{M}=W,P=L.position,N=L.normal,I=L.skinIndex,S=L.skinWeight,m=new Float64Array(12);for(let i=0,n=P.length/3;i<n;i++){m.fill(0);for(let j=0;j<4;j++){const w=S[i*4+j];if(!w)continue;const o=I[i*4+j]*12;for(let q=0;q<12;q++)m[q]+=w*M[o+q]}
  const a=i*3,x=P[a],y=P[a+1],z=P[a+2],u=N[a],v=N[a+1],t=N[a+2];P[a]=m[0]*x+m[1]*y+m[2]*z+m[3];P[a+1]=m[4]*x+m[5]*y+m[6]*z+m[7];P[a+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
  // normals go with the cofactors
  const X=(m[5]*m[10]-m[6]*m[9])*u+(m[6]*m[8]-m[4]*m[10])*v+(m[4]*m[9]-m[5]*m[8])*t,Y=(m[2]*m[9]-m[1]*m[10])*u+(m[0]*m[10]-m[2]*m[8])*v+(m[1]*m[8]-m[0]*m[9])*t,Z=(m[1]*m[6]-m[2]*m[5])*u+(m[2]*m[4]-m[0]*m[6])*v+(m[0]*m[5]-m[1]*m[4])*t,l=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1);N[a]=X*l;N[a+1]=Y*l;N[a+2]=Z*l}return L}
/** One point through the map of one bone (eyes, mouth, nose tip: all head). */
export const through=(W,bone,p)=>W.at(bone,p);
/** All joints in the new body; own = joints a toy brought along (eyes, dangling parts), they sit on the head, unless they say on what: [x,y,z,'chest']. */
export function jointsOf(W,own={}){const J={...W.J};for(const b in own)J[b]=W.at(own[b][3]||(b==='tail2'?'tail':'head'),own[b]);return J}

/** The whole toy bigger or smaller, soles on the floor. */
export function fit(W,k){for(let i=0;i<W.M.length;i++)W.M[i]*=k;for(const b in W.J)W.J[b]=W.J[b].map(v=>v*k);W.k=k;return W}
