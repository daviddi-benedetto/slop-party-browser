// Recorded throats for the zombie nights: growls, moans, barks, cries and last gurgles (audio/z_*.mp3, who made them: audio/SOURCES.md).
// They are fetched when a night begins, so nobody else waits for them. Until they are here a zombie stays silent.
import {actx} from '../audio.js';import {rand} from '../util.js';
const TAKES={snarl:6,moan:6,bark:4,hurt:4,die:4,boss:2},bank={},last={},ALT={bark:'snarl',die:'hurt',boss:'snarl'},REST=4;let asked=0,night=0;
const slim=!!self.matchMedia?.('(hover:none) and (pointer:coarse)').matches;   // a phone unpacks a few at a time
export function fetchThroats(){const c=actx();if(!c||asked)return;asked=1;const me=night,todo=Object.entries(TAKES).flatMap(([n,k])=>Array.from({length:k},(_,i)=>[n,i+1])).sort((a,b)=>a[1]-b[1]);   // the first take of each comes first
 const go=async()=>{for(let q;q=todo.shift();){const[n,i]=q;for(let t=0;t<2;t++)try{const r=await fetch(`./audio/z_${n}_${i}.mp3`);if(!r.ok)break;const b=await c.decodeAudioData(await r.arrayBuffer());if(me!==night)return;(bank[n]||=[]).push(b);break}catch{await new Promise(r=>setTimeout(r,900))}}};
 for(let i=slim?3:8;i>0;i--)go()}
/** Back in the menu: other modes have no zombies, and unpacked they take 6 MB. */
export function forgetThroats(){for(const n in bank)delete bank[n];for(const n in last)delete last[n];asked=0;night++}
export const throatsReady=()=>Object.values(bank).reduce((n,a)=>n+a.length,0);
/** Play one take of a kind on a voice: always the one that has rested longest. None may come back within REST seconds; is every one of them still fresh, a related kind helps out (ALT), else this mouth stays shut. rate = speed and pitch together (a big head .7, a small one 1.3), lp = heard through cloth. The voice's own pitch (v.p) and the size of its head (v.k) are on top; v.wall = heard through a wall. Writes v.len = seconds until it is over. */
export function throat(v,n,{rate=1,g=1,delay=0,lp,take}={}){const a=bank[n],c=actx();if(!a?.length||!c)return v;const t=c.currentTime,L=last[n]||=[];let i=take;
 if(i===undefined){let b=1e9;for(let k=0;k<a.length;k++){const x=(L[k]??-99-Math.random()*50)+Math.random()*.5;if(x<b){b=x;i=k}}if(t-(L[i]??-99)<REST)return ALT[n]?throat(v,ALT[n],{rate,g,delay,lp}):v}
 i%=a.length;L[i]=t;
 const o=c.createBufferSource(),e=c.createGain(),r=Math.max(.45,Math.min(2,rate*(v.k||1)*(v.p||1)*rand(.95,1.06)));o.buffer=a[i];o.playbackRate.value=r;e.gain.value=g;let k=o;if(v.wall)lp=Math.min(lp||950,950);if(lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;o.connect(b);k=b}
 k.connect(e);e.connect(v.g);o.start(v.t+delay);v.len=Math.max(v.len||0,delay+a[i].duration/r);return v}
