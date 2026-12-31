// The odds, one standard for the whole game: rarity decides, for guns and for cards, and nothing else in the game rolls them on its own.
// Used by: the mystery boxes of Rounds (shrine.js), the prize box of Zombies (zombies/prizebox.js), the cards after a knockout and the guns among them (stats.js drawHand), rivals (whatever a box or a hand shows them) and the surprise gun of a rival in the Playground (match.js).
// Proof and alarm: node tools/tests/odds.mjs (it fails when somebody bends the odds). Why these numbers: docs/BALANCE.md, "The odds". Players never see a number.
import {WEAPONS} from '../weapons/index.js';
/** Per cent for each rarity. Within one rarity everything has the same chance.
 *  gun: Basic, Rare, Epic, Ultimate, Magical. One Pew Pistol, Popcorn gun… shows up about as often as four Smoothies or eight Vortexes. card: Common, Rare, Epic (there are twice as many rare cards as common ones, so one rare card is three times as rare as one common card). */
export const SHARE={gun:[38,30,20,8,4],card:[55,33,12]};
export const RANK={common:0,rare:1,epic:2};
/** How many hands of cards bring a gun along (it takes the place of one card). */
export const GUN_HAND=.25;
/** Luck leans the table, it never turns it over: -LEAN (the leader) … 0 (the standard) … LEAN (whoever is last, a late night in Zombies). The shares always add up to 100, and good and bad luck cancel out: over a match the standard comes out again. */
export const LEAN=1/3;
export function shares(kind,luck=0){const S=SHARE[kind],l=Math.max(-LEAN,Math.min(LEAN,luck));let sum=0,mid=0;for(let t=0;t<S.length;t++){sum+=S[t];mid+=S[t]*t}mid/=sum;return S.map((s,t)=>s*(1+l*(t-mid)))}
/** The guns of each tier, [[ids],…]. Fresh every time weapons are loaded (a broken weapon file only takes that weapon out). */
let shelf=null,shelfN=-1;
export function guns(){const n=Object.keys(WEAPONS).length;if(n!==shelfN){shelfN=n;shelf=SHARE.gun.map(()=>[]);for(const id in WEAPONS)shelf[Math.max(0,Math.min(4,WEAPONS[id].tier|0))].push(id)}return shelf}
/**
 * A deck: rolls that stay honest over time, like a shuffled bag and not like a die. It remembers what it owes. A rarity that came up too often for its share gets a little less likely, one that is overdue a little more, so every share comes out exactly and nobody has to wait for ever. Within a rarity whatever came up least comes first (not strictly: `soft`), so everything gets its turn and no order repeats.
 *   kind 'gun' | 'card' · slack: how far luck may run before the deck pulls it back, in rolls (big = a plain die, 2 = never the same rarity for long)
 */
export class Deck{
 constructor(kind,{slack=8,soft=.22}={}){this.kind=kind;this.slack=slack;this.soft=soft;this.owes=SHARE[kind].map(()=>0);this.came=new Map();this.w=[]}
 /** The next one. pool = [[things of the lowest rarity],…]; fit(thing) = 0 not now … 1 normal (guns that hang elsewhere, cards you just saw: something in between). A rarity in which nothing fits is left out. null = nothing fits at all. */
 draw(pool,{luck=0,fit=null}={}){const p=shares(this.kind,luck),o=this.owes,k=this.slack;let open=0;
  for(let t=0;t<p.length;t++){if(!(pool[t]||[]).some(x=>!fit||fit(x)>0))p[t]=0;open+=p[t]}if(!(open>0))return null;
  let sum=0;for(let t=0;t<p.length;t++){p[t]/=open;o[t]+=p[t];this.w[t]=p[t]>0?Math.max(0,p[t]*k+o[t]):0;sum+=this.w[t]}
  if(!(sum>0)){for(let t=0;t<p.length;t++)this.w[t]=p[t];sum=1}
  const t=spin(this.w,p.length,sum);o[t]-=1;return this.from(pool[t],fit)}
 /** One thing out of a list, whatever was seen least first. */
 from(list,fit){const C=this.came;let low=1e9,top=0;for(const x of list){const n=C.get(x)||0;if(n>top)top=n;if((!fit||fit(x)>0)&&n<low)low=n}
  const w=this.w2||=[];let sum=0;list.forEach((x,i)=>{const f=fit?fit(x):1;sum+=w[i]=f>0?f*this.soft**Math.min(8,(C.get(x)||0)-low):0});
  const x=list[spin(w,list.length,sum)],n=(C.get(x)||0)+1;C.set(x,n);for(const y of list)if((C.get(y)||0)<n-2)C.set(y,n-2);return x}}      // what could not come for a while is owed two turns at most
/** Index into the weights w[0..n), each as likely as it is heavy. Never one that weighs nothing. */
function spin(w,n,sum){let r=Math.random()*sum,last=0;for(let i=0;i<n;i++){if(!(w[i]>0))continue;last=i;if((r-=w[i])<0)return i}return last}
const own={gun:new WeakMap(),card:new WeakMap()};
/** The deck of one person or one map. It lives as long as they do: a new match brings new toys and new decks. */
export function deckOf(who,kind,o){let d=own[kind].get(who);if(!d)own[kind].set(who,d=new Deck(kind,o));return d}
/** One gun for `who` (anything that lives as long as the deck should): its id. */
export const rollGun=(who,o={},deck)=>deckOf(who,'gun',deck).draw(guns(),o);
