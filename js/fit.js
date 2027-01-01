// The game fits itself to the computer it runs on. Everybody begins with the full picture at full sharpness; only a machine that really can't keep up gives something up, in the order in which one misses it least.
// Two ladders, because two things can be too slow: the graphics chip (every dot) and the processor (every thing that has to be asked for). A step stays only when it made the game quicker; if it did not, two more are tried together with it, and if that does not help either, all of them are taken back. Less sharpness has to prove itself three times: a quiet corner of the map also makes a game quicker.
// Behind the loading picture the engine measures the first view and may guess a simpler start (engine.js suit()); in the fight this class watches, and a guess that was too careful is taken back step by step. What it found is kept per number of people for the next start. Whoever picks a quality by hand switches it off (settings: autoQuality). ?old=fit
import {OLD,load,save} from './util.js';
/** ao 2 fine, 1 coarse, 0 none · every: pictures one map of moving shadows serves · live: its size · dof · glow: steps less · fx: steps fewer bits · slant: looks at slanted ground · sharp: share of the dots each way · thrift: how soon far and small things get simpler. up: only when a picture takes longer than this (ms). The last step is for chips that would otherwise stay below 30 pictures a second: a rough picture, but one you can play. */
const ONE=[{},{ao:1,every:2,slant:2},{ao:0,every:2,slant:2,glow:1},{ao:0,every:2,slant:2,glow:1,dof:0,live:1024},{ao:0,every:2,slant:2,glow:1,dof:0,live:1024,fx:1,sharp:.85,up:20.5},{ao:0,every:2,slant:2,glow:1,dof:0,live:1024,fx:1,sharp:.72,up:22},{ao:0,every:3,slant:2,glow:2,dof:0,live:1024,fx:2,sharp:.6,up:28},{ao:0,every:3,slant:1,glow:2,dof:0,live:1024,fx:2,sharp:.46,up:33}],
 MANY=[{},{every:2,slant:2,glow:1},{every:3,slant:2,glow:1,live:1024,fx:1},{every:3,slant:2,glow:1,live:1024,fx:1,sharp:.94,up:17.3},{every:3,slant:2,glow:1,live:1024,fx:1,sharp:.85,up:20.5},{every:3,slant:2,glow:2,live:1024,fx:1,sharp:.72,up:22},{every:3,slant:2,glow:2,live:1024,fx:2,sharp:.6,up:28},{every:3,slant:1,glow:2,live:1024,fx:2,sharp:.46,up:33}],
 PROC=[{},{thrift:1,every:2},{thrift:2,every:3,fx:1},{thrift:3,every:3,fx:2}],NONE={};
const CLEAR=.87,clear=(soft,full,want,sharp)=>sharp>.9?soft<full*.93||soft<want*1.035&&full>want*1.045:soft<full*CLEAR||soft<want*1.05&&full>want*1.15;      // with three to six people there is one tiny step (6 dots in 100 each way, nobody sees it) for games that miss 60 by a hair: it only has to get them there. less sharpness must make a picture at least this much quicker, three times over, or bring the game to full speed. Four seconds of the same fight differ by 5 % by chance alone (MacBook, Safari: 23 dots in 100 given away for nothing)
export class Fit{
 constructor(on=()=>true){this.ask=on;this.card=this.proc=0;this.people=1;this.saved=load('fit.1',{})||{};this.still=false;this.tell=null;this.log=[];this.reset()}
 get on(){return !OLD('fit')&&this.ask()}
 get ladder(){return this.people>2?MANY:ONE}
 /** What may be drawn at most right now. */
 get caps(){return this.on?this.ladder[this.card]||NONE:NONE}
 get work(){return this.on?PROC[this.proc]:NONE}
 get thrift(){return this.work.thrift||0}
 get sharp(){return this.caps.sharp||1}
 get fx(){return Math.max(this.caps.fx||0,this.work.fx||0)}
 cap(k,v){for(const c of[this.caps,this.work])if(c[k]!==undefined)v=Math.min(v,c[k]);return v}
 least(k,v){for(const c of[this.caps,this.work])if(c[k]!==undefined)v=Math.max(v,c[k]);return v}
 reset(){this.t=this.n=this.b=0;this.slow=0;this.test=null;this.no={card:0,proc:0};this.bad={card:0,proc:0};this.up=this.proof=null;this.sure=null;this.guess=false;this.calm=this.ups=0;this.skip=3}
 /** The loading is over: count from here, and remember whether the step we are on is only a guess. */
 fresh(){const g=this.guess;this.reset();this.guess=g}
 _key(){return this.people<2?'1':this.people<3?'2':this.people<5?'4':'6'}
 /** A match with this many people begins: go back to what fitted last time. True when something changes. */
 begin(people){const a=this.ladder,c=this.card,p=this.proc;this.people=people;this.reset();const s=this.saved[this._key()]||[0,0];this.card=Math.min(s[0]|0,this.ladder.length-1);this.proc=Math.min(s[1]|0,PROC.length-1);return a!==this.ladder||c!==this.card||p!==this.proc}
 keep(){this.saved[this._key()]=[this.card,this.proc];save('fit.1',this.saved)}
 /** One step on a ladder (1 down, -1 back up); ms = how long a picture takes now. False when there is none left, or the next one is only for slower games. */
 step(k,d,ms=1e3){const L=k==='card'?this.ladder:PROC,i=this[k]+d;if(i<0||i>=L.length||d>0&&L[i].up>ms)return false;this[k]=i;this.tell?.();return true}
 crawl=0;
 _go(i){this.card=i;this.tell?.()}
 /** After every picture of a fight. ms since the last one, busy = how long the processor worked on it, want = what the screen gives each. Looks at four seconds at a time. */
 see(ms,busy,want){if(!this.on||this.still)return;if(!(ms<400)){this.t=this.n=this.b=0;this.skip=Math.max(this.skip,2);
   if(ms<4000&&++this.crawl>7&&this.card<this.ladder.length-1){this.crawl=0;this.log.push(['card',this.card,+ms.toFixed(1),0,'crawls']);this._go(this.ladder.length-1);this.keep()}return}      // one such picture is a hiccup, eight in a row are a computer without a graphics card: straight to the last step
  this.crawl=0;
  if(this.skip>0){this.skip-=ms/1000;return}for(const k in this.no)this.no[k]-=ms/1000;this.t+=ms;this.b+=busy;this.n++;if(this.t<4000)return;const a=this.t/this.n,b=this.b/this.n;this.t=this.n=this.b=0;this.now=[a,b];
  const U=this.up;if(U){this.up=null;const good=a<want*1.03;this.log.push([U,this[U],0,+a.toFixed(1),good?'nicer':'back']);if(good)this.keep();else{this.step(U,1);this.calm=-240*++this.ups;this.skip=2;return}}
  const S=this.sure;if(S){this.sure=null;const good=clear(a,S.m,want,this.sharp);this.log.push(['card',this.card,+S.m.toFixed(1),+a.toFixed(1),good?'sure':'no use']);if(good)this.slow=1;else{this._go(S.from);this.no.card=240;this.skip=1.5}this.keep();return}
  const V=this.proof;if(V){this.proof=null;const m=(V.was+a)/2,good=clear(V.a,m,want,this.ladder[V.to].sharp);this.log.push([V.k,this[V.k],+V.a.toFixed(1),+a.toFixed(1),good?'proved':'no use']);if(good){this._go(V.to);this.sure={m,from:V.from};this.skip=1.5}else{this.keep();this.no[V.k]=240}return}
  const T=this.test;if(T){this.test=null;const good=T.k==='card'&&this.caps.sharp?clear(a,T.a,want,this.sharp):a<T.a*.93||a<want*1.035&&a<T.a*.985;this.log.push([T.k,this[T.k],+T.a.toFixed(1),+a.toFixed(1),good?'kept':'back']);if(this.log.length>24)this.log.shift();if(good){this.bad[T.k]=0;this.slow=1;if(T.k==='card'&&this.caps.sharp){this.proof={k:'card',a,was:T.a,to:this.card,from:T.from};this._go(T.from);this.skip=1.5;return}this.keep()}else{if(T.more-->0&&this.step(T.k,1,a)){this.test=T;this.skip=1.5;return}this[T.k]=T.from;this.tell?.();this.no[T.k]=120*4**Math.min(3,this.bad[T.k]++);this.skip=2;return}}
  if(a<want*1.045){this.slow=0;this._better(a,b,want);return}this.calm=Math.min(this.calm,0);if(++this.slow<(a<want*1.1?3:2)&&a<want*1.8)return;      // 57 pictures a second are not 60 yet: worth a try, but only after twelve seconds of it
 
  const first=b>want*.72&&b>a*.7?'proc':'card',may={proc:b>want*.5,card:b<a*.93},from={card:this.card,proc:this.proc},k=[first,first==='card'?'proc':'card'].find(k=>may[k]&&!(this.no[k]>0)&&this.step(k,1,a));if(!k)return;this.test={k,a,from:from[k],more:2};this.slow=0;this.skip=1.5}
 /** A minute of smooth pictures: try the nicer step once, four seconds long. Too much? Back, and the next try comes minutes later, then ever more rarely. */
 _better(a,b,want){const k=this.card?'card':this.proc&&b<want*.5?'proc':'';if(!k||a>want*1.04)return;if((this.calm+=4)<(this.guess?16:60))return;this.calm=0;this.up=k;this.step(k,-1);this.skip=1.5}
}
