// SIMPLER SHAPES FAR AWAY. A chair across the street covers forty dots and still sent its four hundred corners to the graphics chip, six times with six people on one screen.
// A helper beside the game (simpler-work.js, another processor core) works out for every part of the arena which triangles it can do without before its outline moves by 3, 7 and 16 cm. The corners themselves stay as they are, only the lists of triangles get shorter, so colours and shine stay too.
// bundle.js takes the shorter list where that distance is less than a dot on this screen. Until the helper is done, or if it can't work here, everything is drawn in full. ?old=simpler
import {OLD,now} from '../util.js';
/** By how many metres an outline may be off in each step. */
export const OFF=[.015,.035,.08];
let worker=null,jobs=new Map(),id=0,broken=false;
const hire=()=>{if(worker||broken)return worker;try{worker=new Worker(new URL('./simpler-work.js',import.meta.url),{type:'module',name:'simpler'});worker.onmessage=e=>{const j=jobs.get(e.data.id);jobs.delete(e.data.id);if(j)j(e.data);if(!jobs.size){worker.terminate();worker=null}};worker.onerror=e=>{e.preventDefault?.();fire('simpler: '+(e.message||'no helper'))}}catch(e){fire(e.message)}return worker};
const fire=why=>{broken=true;console.warn(why);try{worker?.terminate()}catch{}worker=null;for(const j of jobs.values())j(null);jobs.clear()};
/** list: the bundles of an arena. drop(attribute): takes a list of triangles off the card. Resolves when all are done. */
export function simpler(list,drop){if(OLD('simpler'))return Promise.resolve();return Promise.all(list.map(b=>new Promise(done=>{const w=hire(),g=b.geometry,A=g.attributes;if(!w||!g.index||b.levels)return done();
 const raw=(n,k)=>{const a=A[n];return a?{a:a.array.slice(),z:a.itemSize,k}:null},job={id:++id,off:OFF,I:g.index.array.slice(),at:b.at,box:b.boxes,P:A.position.array.slice(),N:raw('normal',1/32767),K:raw('color',1/65535),X:raw('aFx',1/255),U:raw('uv',1),S:raw('aSf',1/255)};
 jobs.set(job.id,r=>{try{if(r&&r.I&&b.parent){const was=g.index;g.setIndex(new was.constructor(r.I,1));drop?.(was);b.levels=r.levels;b.ms=r.ms}}catch(e){console.warn('simpler',e.message)}done()});
 w.postMessage(job,[job.I.buffer,job.P.buffer,...['N','K','X','U','S'].map(k=>job[k]?.a.buffer).filter(Boolean)])})))}
/** Which step for a part whose box begins d metres away, when a dot is as big as dot*d there? -1: in full. */
export const step=(d,dot)=>{let k=-1;if(!now('simpler'))while(k<OFF.length-1&&OFF[k+1]<d*dot*.5)k++;return k};
