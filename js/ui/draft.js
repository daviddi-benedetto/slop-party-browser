// The knockout draft, the heart of Rounds: thick toy cards are dealt onto your view, you grab one, it slams down and you are back.
// Every person at this screen has a dealer of their own (class Deal) inside seat.el: up to six people choose at once while the others play on.
// A card has one shape, 5 to 7 like a real one, and is designed once, in its own unit --u (1% of its height). On every screen it is the same card, only nearer or further away: see CARD, spread() and layout().
// Also exports cardEl(id): the same card lying flat, sized with --u. tools/tests/draftfit.mjs lays out every card there is and reports words that do not fit.
import {bus,clamp,rand,pick,Spring,DEG,OLD} from '../util.js';
import {G} from '../game/state.js';import {seatOf,seats,join,layout as layViews} from '../game/seats.js';
import {WEAPONS,TIERS} from '../weapons/index.js';
import {cardImage,weaponImage,pictureBox,warmPictures,setIcon} from './cardpics.js';import {soft,stops} from './soft.js';
const RAR={common:{name:'Common',c:'#3fae6a',w:'#2f8f5b'},rare:{name:'Rare',c:'#3b86e2',w:'#2f6fc4'},epic:{name:'Epic',c:'#9450dc',w:'#6b3aa8'}};
let stats=null,match=null;
const hex=(h,t,k)=>{const n=parseInt(h.slice(1),16);return'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*(1-k)+t*k).toString(16).padStart(2,'0')).join('')};   // mix towards black (0) or white (255)
/** Everything a card face needs, for a power-up id or a weapon card. For everybody: {name, text (one line), color '#rrggbb', rarity common|rare|epic|weapon}. */
export function cardInfo(id){const i=facts(id);i.color=i.c;i.text=i.desc.replace(/\n(?=[+\-(])/g,', ').replace(/, \(/g,' (').replace(/\n/g,' ');i.line=flow(i);return i}
function facts(id){const c=stats?.cardById?.(id)||{},wid=c.weapon?.id||c.weapon||String(id).replace(/^(weapon|gun|w)[:_]/i,''),w=!stats?.CARDS?.some(x=>x.id===id)&&WEAPONS[wid];
 if(w){const t=TIERS[w.tier]||TIERS[0];return{id,weapon:wid,name:w.name,desc:w.desc||'',label:t.name+' weapon',rarity:'weapon',tier:w.tier,c:t.c,w:hex(t.c,0,.3)}}
 const R=stats?.RARITY?.[c.rarity],r=RAR[c.rarity]||(R?{name:R.name,c:R.c,w:hex(R.c,0,.3)}:RAR.common);if(c.icon)setIcon(id,c.icon);return{id,name:c.name||String(id).replace(/([a-z])([A-Z])/g,'$1 $2'),desc:c.desc||'',label:r.name,rarity:c.rarity||'common',c:r.c,w:r.w}}
const el=(cls,...kids)=>{const d=document.createElement('div');d.className=cls;d.append(...kids);return d};
// one block a line, each broken into even halves; numbers stand out and never lose the word they count: gains in green, costs in red
function words(d){return d.split('\n').map(line=>{const row=document.createElement('p');for(const p of line.split(/([+\-]?\d+(?:\.\d+)?(?:%|x|\s?HP\/s)?)/)){if(!p)continue;if(/^[+\-\d]/.test(p)&&/\d/.test(p)){const b=document.createElement('b');if(p[0]==='-')b.className='bad';else if(p[0]==='+')b.className='good';b.textContent=p.replace('-','\u2212');row.append(b)}else row.append(row.lastChild?.nodeName==='B'?p.replace(/^ /,'\u00a0'):p)}return row})}
/** o = {px: dots of the picture, count: 'x2' badge, info: a cardInfo with words of your own}. */
export function cardEl(id,o={}){const i=o.info||cardInfo(id),e=el('sc sc-'+i.rarity),s=e.style;for(const[k,v]of[['--c',i.c],['--l',hex(i.c,255,.42)],['--d',hex(i.c,0,.32)],['--dd',hex(i.c,0,.55)],['--w',i.w],['--wl',hex(i.w,255,.34)],['--wd',hex(i.w,0,.42)]])s.setProperty(k,v);
 const pic=i.weapon?weaponImage(i.weapon,o.px):cardImage(id,o.px);pic.classList.add('sc-pic');if(i.rest===undefined)split(i,i.line);
 e.append(el('sc-win'),pic,el('sc-plate',el('sc-name',i.name),el('sc-desc',...speak(i))),el('sc-tag',i.label));if(o.count>0)e.append(el('sc-own','\u00d7'+o.count));aim(e,(i.weapon?'w:':'c:')+(i.weapon||id));e.dataset.id=id;return e}
// ---------------------------------------------------------------- style
/** The one card, in units of 1% of its height (--u): 5 to 7. edge = the frame, window = height of the picture, head/rule/foot = air above the name, the fine line under it, air at the bottom, column = room for a line of words, name/text/number/tag = letters. */
export const CARD={w:500/7,edge:3.4,window:51.2,column:59.8,name:7.5,text:4.95,number:10.4,tag:3.9,head:3.7,rule:2.8,foot:1.6};
const u=n=>`calc(var(--u,3px)*${+n.toFixed(3)})`,LINE=u(CARD.edge+CARD.window+.8);     // LINE = where picture and words meet: the tag, the count and the key sit on it
const old=OLD('layers'),neu=!old&&!OLD('cards');      // ?old=layers: every part of a card keeps its layer all the time, as it was
const CSS=`
.sc{position:relative;width:${u(CARD.w)};height:${u(100)};border-radius:${u(6.4)};flex:none;color:#2e333d;font-family:Fredoka,sans-serif;user-select:none;-webkit-user-select:none;
 /* the frame: a thick moulded lip that catches the light. Rare has a silver edge, epic and guns a golden one and gold light behind the toy */
 --e1:#fff9;--e2:#fff4;background:linear-gradient(158deg,var(--l),var(--c) 26%,var(--c) 58%,var(--d));box-shadow:inset 0 ${u(.5)} ${u(.2)} var(--e1),inset ${u(.4)} 0 ${u(.2)} var(--e2),inset ${u(-.4)} 0 ${u(.2)} var(--e2),inset 0 ${u(-.44)} ${u(.16)} var(--e2),inset 0 ${u(-1.3)} ${u(.6)} #0004}
.sc-rare{--e1:#e9f5ff;--e2:#cfe6fa}.sc-epic,.sc-weapon{--e1:#ffe08a;--e2:#e2a53a}
.sc-win{position:absolute;left:${u(CARD.edge)};right:${u(CARD.edge)};top:${u(CARD.edge)};height:${u(CARD.window)};border-radius:${u(4.1)};overflow:hidden;background:radial-gradient(circle at 60% 34%,var(--wl),var(--w) 58%,var(--wd));box-shadow:0 0 0 ${u(.45)} #0003,0 ${u(.5)} 0 #fff7}
.sc-epic .sc-win,.sc-weapon .sc-win{box-shadow:0 0 0 ${u(.65)} #ffcf5c,0 ${u(1)} 0 #8a5a12}.sc-rare .sc-win{box-shadow:0 0 0 ${u(.5)} #d9ecfb,0 ${u(.9)} 0 #2b5488}
.sc-win:before{content:'';position:absolute;left:50%;top:50%;width:${u(84)};height:${u(84)};margin:${u(-42)} 0 0 ${u(-42)};background:repeating-conic-gradient(#ffffff1c 0 11deg,#fff0 13deg 22.5deg);-webkit-mask:radial-gradient(closest-side,#0000 14%,#000 45%,#0006);mask:radial-gradient(closest-side,#0000 14%,#000 45%,#0006)}
.sc-win:after{content:'';position:absolute;inset:0;border-radius:inherit;background:radial-gradient(circle at 50% 48%,#ffffff42,#0000 52%);box-shadow:inset 0 ${u(1.8)} ${u(3.6)} #0008,inset 0 ${u(-.7)} ${u(1.7)} #fff3}.sc-epic .sc-win:after,.sc-weapon .sc-win:after{background:radial-gradient(circle at 50% 48%,#ffdf8f8c,#ffc95a2e 34%,#0000 60%)}
.sc-pic{position:absolute;left:calc(var(--u,3px)*var(--px));top:calc(var(--u,3px)*var(--py));width:calc(var(--u,3px)*var(--ps));height:calc(var(--u,3px)*var(--ps));opacity:0;transition:opacity .15s;pointer-events:none}.sc-pic.ready{opacity:1}
.sc-plate{position:absolute;box-sizing:border-box;left:${u(CARD.edge)};right:${u(CARD.edge)};top:${u(CARD.edge+CARD.window+1.6)};bottom:${u(CARD.edge*1.15)};border-radius:${u(4.1)};padding:${u(CARD.head)} 0 ${u(CARD.foot)};background:linear-gradient(#fff9ea,#fff1d6 45%,#f4dfb9);box-shadow:inset 0 ${u(.45)} 0 #fff,inset 0 ${u(-.7)} ${u(.3)} #c9a56e66,0 ${u(.45)} ${u(.6)} #0005;display:flex;flex-direction:column;align-items:center;text-align:center}
.sc-name{flex:none;max-width:${u(CARD.column+2)};font:${u(CARD.name)}/1 'Lilita One',Fredoka,sans-serif;text-wrap:balance}
.sc-plate:before{content:'';position:absolute;inset:${u(1.15)} ${u(1.15)} ${u(1.75)};border-radius:${u(3)};border:${u(.22)} solid #c49a5a59;pointer-events:none}
/* a fine line with a stone in the card's colour between the name and what it does */
.sc-name:after{content:'';display:block;width:${u(48)};height:${u(CARD.rule-.9)};margin:${u(.9)} auto 0;background:linear-gradient(90deg,#c49a5a00,#c49a5ab0 26% 46%,var(--c) 47% 53%,#c49a5ab0 54% 74%,#c49a5a00);clip-path:polygon(0 43%,48% 43%,50% 0,52% 43%,100% 43%,100% 57%,52% 57%,50% 100%,48% 57%,0 57%)}
.sc-desc{flex:1;min-height:0;width:${u(CARD.column)};align-content:center;font-weight:600;font-size:${u(CARD.text)};line-height:1.14;color:#434955;text-wrap:balance}
.sc-desc b{font-weight:700;font-size:1.16em;line-height:0;color:#2e333d}.sc-desc b.good{color:#1d8a4d}.sc-desc b.bad{color:#d8402f}.sc-desc b.big{display:block;font:${u(CARD.number)}/.95 'Lilita One',Fredoka,sans-serif}.sc-desc i{display:block;font-style:normal;font-size:.9em;color:#8a6a35}.sc-desc i.pair{color:#a86a00;font-weight:700}.sc-desc p{margin:0;text-wrap:balance}
.sc-tag,.sc-own,.sc .dr-key{position:absolute;top:${LINE};transform:translateY(-50%)}
.sc-tag{left:50%;transform:translate(-50%,-50%);padding:.2em .95em .24em;border-radius:1em;white-space:nowrap;font-weight:700;font-size:${u(CARD.tag)};line-height:1.3;color:#fff;text-shadow:0 .08em 0 #0006;background:linear-gradient(var(--c),var(--d));box-shadow:inset 0 .12em 0 #fff6,0 .16em 0 var(--dd),0 .3em .4em #0005}
.sc-own,.sc .dr-key{height:1.5em;min-width:1.5em;font-size:${u(5.2)};line-height:1.44em}.sc-own{right:${u(CARD.edge*1.5)}}.sc .dr-key{left:${u(CARD.edge*1.5)}}
.sc-own{box-sizing:border-box;padding:0 .3em;text-align:center;border-radius:1em;font-family:'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#ffd778,#ffb52e);box-shadow:inset 0 .1em 0 #fff9,0 .14em 0 #9a640c,0 .3em .5em #0006}
/* dealt: the same card with a thickness, a back, light and motion */
.dc{position:absolute;left:0;top:0;width:${u(CARD.w)};height:${u(100)};transform-style:preserve-3d;will-change:transform}
.dc>.sc{transition:filter .14s}.dc>.sc-pic{transform:translateZ(${u(5.4)});transition:filter .14s,opacity .1s,transform .3s cubic-bezier(.25,1.9,.45,1)}.dc.sel>.sc-pic{transform:translateZ(${u(10.6)}) scale(1.035)}.dr.some .dc:not(.sel)>.sc,.dr.some .dc:not(.sel)>.sc-pic{filter:brightness(.92)}.dr.some.near .dc:not(.sel)>.sc,.dr.some.near .dc:not(.sel)>.sc-pic{filter:brightness(.74) saturate(.92)}
.dc.sel>.sc{outline:${u(.95)} solid #fffaf0;outline-offset:${u(-.95)}}
.dc .sc-win:before{will-change:transform;animation:drspin 70s linear infinite paused}.dc.sel .sc-win:before,.dc .sc-epic .sc-win:before{animation-play-state:running}.dr.low .sc-win:before{animation:none}@keyframes drspin{to{transform:rotate(360deg)}}
.dc-mote{position:absolute;left:var(--x);top:78%;width:var(--z);height:var(--z);background:#ffe9a8;opacity:0;clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%);animation:drmote var(--t) linear var(--w8) infinite}.dr.low .dc-mote{display:none}
@keyframes drmote{0%{transform:translateY(0) scale(.3) rotate(0)}18%{opacity:.95}70%{opacity:.8}to{transform:translateY(${u(-37)}) scale(1) rotate(150deg);opacity:0}}
.dc-e{position:absolute;inset:0;border-radius:${u(6.4)};background:var(--dd)}.dc-e.l{background:var(--d)}
.dc-back{position:absolute;inset:0;border-radius:${u(6.4)};transform:translateZ(${u(-5.2)}) translateY(${u(.95)}) rotateY(180deg);background:linear-gradient(160deg,#8fcbf7,#4f9fe0 40%,#2f74b4);box-shadow:inset 0 ${u(.5)} ${u(.3)} #fff8,inset 0 ${u(-.9)} ${u(.6)} #0004,0 ${u(3)} ${u(7)} ${u(.6)} #0a1f3d8c}
.dc-back:before{content:'';position:absolute;inset:${u(3.6)};border-radius:${u(4.1)};background:radial-gradient(circle at ${u(2.8)} ${u(2.8)},#ffffff38 ${u(.95)},#0000 ${u(1.1)}) 0 0/${u(5.6)} ${u(5.6)},#3a84c6;box-shadow:inset 0 ${u(.95)} ${u(1.9)} #0005,0 0 0 ${u(.65)} #fff1d6}
.dc-back:after{content:'';position:absolute;left:calc(50% - ${u(21)});top:calc(50% - ${u(21)});width:${u(42)};height:${u(42)};background:linear-gradient(#fffaf0,#fff1d6 60%,#e3c792);clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)}
.dc-glow{position:absolute;inset:${u(-16)};transform:translateZ(${u(-5.7)});background:radial-gradient(closest-side,var(--l) 45%,#0000);opacity:0;transition:opacity .14s}.dc.sel .dc-glow{opacity:.7}.dc.star{z-index:4}.dc.star .dc-glow{opacity:1;inset:${u(-28)};transform:translateZ(${u(3.2)})}.dc.star .dc-back{box-shadow:inset 0 ${u(.5)} ${u(.3)} #fff8,inset 0 ${u(-.9)} ${u(.6)} #0004,0 0 0 ${u(.95)} var(--l),0 0 ${u(7.5)} ${u(1.6)} var(--l)}
.dc-clip{position:absolute;inset:0;border-radius:${u(6.4)};overflow:hidden;pointer-events:none}.dc-shine{position:absolute;left:-60%;top:-30%;width:70%;height:160%;background:linear-gradient(90deg,#fff0,#ffffff12 25%,#ffffff5e 48%,#ffffff24 56%,#fff0);will-change:transform}
.sc-epic .dc-shine,.sc-weapon .dc-shine{background:linear-gradient(90deg,#fff0,#ffd98a2e 22%,#ffffff70 46%,#ffe9b84a 60%,#fff0)}
.dc-shine.rim{width:46%;background:linear-gradient(90deg,#fff0,#ffffffd9 44% 56%,#fff0)}.sc-epic .dc-shine.rim,.sc-weapon .dc-shine.rim{background:linear-gradient(90deg,#fff0,#ffe39a 30%,#fffdf2 46% 54%,#ffe39a 70%,#fff0)}
.dc-flash{position:absolute;inset:0;border-radius:${u(6.4)};pointer-events:none;background:#fffbe9;opacity:0}
/* the view of one person: what the cards leave free shows the game, a little darker */
.dr{position:absolute;inset:0;z-index:40;display:none;overflow:hidden;font-family:Fredoka,sans-serif;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}.dr.on{display:block}.dr.locked{cursor:none}
/* alone at the screen: the score strip and the name of the song would look out from behind the cards */
#hud{transition:opacity .16s}.drafting>#hud,.drafting>.np{opacity:0!important}
.dr-dim{position:absolute;inset:0;opacity:0;transition:opacity .22s;background:radial-gradient(ellipse at 50% 52%,#1c4a7c59,#0f2c508f)}.dr.multi .dr-dim{background:#12325a80}.dr.open .dr-dim{opacity:1}
.dr-head{position:absolute;left:50%;top:0;z-index:9;display:flex;align-items:center;gap:.5em;padding:.3em .8em .38em;border-radius:0 0 .7em .7em;white-space:nowrap;background:linear-gradient(#3a404cf2,#2a2f39f2);box-shadow:inset 0 -.1em 0 #fff2,0 .14em 0 #14171d,0 .4em .7em #0006;transition:opacity .16s,transform .22s cubic-bezier(.3,1.5,.5,1);opacity:0;transform:translate(-50%,-110%)}.dr.open .dr-head{opacity:1;transform:translate(-50%,0)}
/* two people: the race stands on the line between the views, so the title keeps to the outer half */
.dr.outl .dr-head{left:2%;transform:translate(0,-110%)}.dr.outr .dr-head{left:auto;right:2%;transform:translate(0,-110%)}.dr.outl.open .dr-head,.dr.outr.open .dr-head{transform:none}
.dr-oops{display:flex;font:1.4em/1 'Lilita One',Fredoka;color:var(--me);letter-spacing:.02em}.dr-oops span{display:block;white-space:pre;animation:drdrop .42s cubic-bezier(.3,1.7,.5,1) both}
.dr-sub{font-weight:600;line-height:1;color:#fffaf0}
@keyframes drdrop{from{transform:translateY(-1.6em) rotate(var(--a)) scale(1.3);opacity:0}60%{opacity:1}to{transform:rotate(calc(var(--a)*.35))}}
.dr-row{position:absolute;inset:0;pointer-events:none}
.dr-key{display:none;padding:0 .3em;box-sizing:border-box;border-radius:.45em;text-align:center;font-family:'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#fffaf0,#f3dfbb);box-shadow:inset 0 .1em 0 #fff,0 .16em 0 #a98553}.dr.keys .dr-key{display:block}.touch .dr .dr-key,:root[data-device=pad] .dr:not(.multi) .dr-key{display:none}
.dr.dr.pad .dr-key,.dr.dr.dr .dr-a{display:none}.dr.dr.pad .dc.sel .dr-a{display:block;border-radius:50%;padding:0;color:#fff;background:radial-gradient(circle at 38% 28%,#fff6,#0000 46%),var(--kc,#5fb548);box-shadow:inset 0 .08em 0 #fff8,0 .16em 0 #0005,0 .3em .5em #0006}
.dr-gun{display:none;width:2.6em;height:2.6em;margin:-.6em -.1em -.6em -.3em;flex:none}.dr-gun.on{display:block}
.dr-time{display:none;min-width:1.5em;height:1.5em;padding:0 .3em;border-radius:.75em;box-sizing:border-box;text-align:center;font:1.1em/1.46em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#ffd778,#ffb52e)}.dr-time.on{display:block}
.dr-bit{position:absolute;left:0;top:0;opacity:0;pointer-events:none}.dr-ring{position:absolute;left:0;top:0;width:20em;height:20em;margin:-10em;border-radius:50%;border:1.6em solid #fff3d0;box-sizing:border-box;opacity:0;pointer-events:none}
.dr-cur{position:absolute;left:0;top:0;width:28px;height:28px;display:none;pointer-events:none;filter:drop-shadow(0 2px 1px #0008)}.dr.locked .dr-cur{display:block}
.dr .toypic{image-rendering:auto}
/* fingers: a slim line above the cards says who got you and what a tap does. First tap lifts, second tap takes */
.dc-take{display:none}.dr.finger .dr-dim{background:linear-gradient(#10294ad9,#10294a99 calc(var(--top) + var(--bar)*1.5))}
.dr.finger .dr-head{padding:0 .5em;gap:.55em;background:none;box-shadow:none;border-radius:0;height:var(--bar);top:var(--top)}.dr.finger .dr-oops{font-size:1.16em}.dr.finger .dr-gun{width:2em;height:2em;margin:0 -.1em 0 0}.dr.finger .dr-sub{font-size:1.08em;color:#e4eff8}.dr.finger.some .dr-sub{color:#ffd778}
.dr.finger .dr-key{display:none}
.dr.finger .dc.sel .sc-tag{visibility:hidden}.dr.finger .dc.sel .dc-take{position:absolute;z-index:3;left:50%;top:${LINE};display:flex;align-items:center;justify-content:center;gap:.4em;box-sizing:border-box;min-width:min(8.4em,80%);height:max(39px,${u(9)});padding:0 1em .1em;border-radius:.8em;white-space:nowrap;font:400 max(17px,${u(4.8)})/1 'Lilita One',Fredoka,sans-serif;color:#2e333d;
 background:linear-gradient(#ffd778,#ffb52e 55%);box-shadow:inset 0 .12em 0 #fff9,0 .22em 0 #a96b0e,0 .5em .7em #0007;transform:translate(-50%,-68%) translateZ(${u(13.6)});animation:drtake .24s cubic-bezier(.3,1.9,.5,1)}
.dc-take svg{width:1.05em;height:1.05em;flex:none}.dr.finger .dc.press .dc-take{transform:translate(-50%,-62%) translateZ(${u(13.6)}) scale(1.02,.93);box-shadow:inset 0 .1em 0 #fff7,0 .06em 0 #a96b0e,0 .2em .3em #0007}
.dr.finger.some .dc:not(.sel)>.sc,.dr.finger.some .dc:not(.sel)>.sc-pic{filter:brightness(.72) saturate(.92)}
@keyframes drtake{from{transform:translate(-50%,-50%) translateZ(${u(13.6)}) scale(.4);opacity:0}}`+(old?'':`
/* every part that moves by itself is a picture of its own in the graphics card, as large as the card: so each is only there while it is seen. The shadow lies on the lowest edge, the back leaves once the card shows its face, and light, flash, ring and shreds come and go */
.dc-back{box-shadow:inset 0 ${u(.5)} ${u(.3)} #fff8,inset 0 ${u(-.9)} ${u(.6)} #0004}.dc-e.z{box-shadow:0 ${u(2.94)} ${u(7)} ${u(.6)} #0a1f3d8c}.dc.star .dc-e.z{box-shadow:none}.dc.flat .dc-back,.dc.flat .dc-e.m{display:none}
.dc-glow{visibility:hidden;transition:opacity .14s,visibility 0s .14s}.dc.sel .dc-glow,.dc.star .dc-glow{visibility:visible;transition:opacity .14s}.dc-glow.on{visibility:visible;transition:opacity .14s}.dc-flash,.dr-bit,.dr-ring{display:none}.dc-flash.on,.dr-bit.on,.dr-ring.on{display:block}img.dc-shine{background:none!important;max-width:none}
.dc .sc-win:before{transform:rotate(var(--turn,0deg))}.dc:not(.sel) .sc:not(.sc-epic) .sc-win:before{will-change:auto;animation:none}@keyframes drspin{from{transform:rotate(var(--turn,0deg))}to{transform:rotate(calc(var(--turn,0deg) + 360deg))}}
/* the dark behind the cards is one soft gradient: a tiny picture of it, stretched */
.dr-dusk{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .22s;will-change:opacity}.dr.open .dr-dusk{opacity:1}.dr.multi .dr-dusk,.dr.finger .dr-dusk,.dr:not(.multi):not(.finger) .dr-dim{display:none}`)+(neu?`
/* a card that lies is ONE picture (its thickness, its shadow and the light on it are painted into it) and the toy on top a second one. Only the card in your hand is taken apart, so that light and rays can move in it (.lit): what the graphics card blends is area on the screen, not dots of the pictures.
   The painted edges stand where perspective puts the real ones: 1.26 and 5.04 units back, 0.4 and 1.5% smaller, seen a little from above */
.dc-p{display:none;position:absolute;left:${u(.53)};right:${u(.53)};top:${u(1.87)};bottom:${u(-.37)};border-radius:${u(6.3)};background:var(--dd);box-shadow:0 ${u(2.9)} ${u(6.9)} ${u(.59)} #0a1f3d8c}.dc-p.l{left:${u(.13)};right:${u(.13)};top:${u(.47)};bottom:${u(-.09)};background:var(--d);box-shadow:none}.dc.flat .dc-p{display:block}.dc-one,.dc-halo{position:absolute;inset:0}.dc.sel>.dc-one>.sc{outline:${u(.95)} solid #fffaf0;outline-offset:${u(-.95)}}
.dc-halo{inset:${u(-15.5)};background:radial-gradient(closest-side,var(--l) 45%,#0000);opacity:0;visibility:hidden;transition:opacity .14s,visibility .14s}.dc.flat.sel .dc-halo{opacity:.7;visibility:visible}
.dc.front:not(.star) .dc-back,.dc.broad .dc-e.m,.dc.flat .dc-e{display:none}.dc.rear>.dc-one{opacity:0}.dc.flat.fall .dc-e.z,.dc.flat.fall .dc-e.b{display:block;box-shadow:none}.dc.flat .dc-glow:not(.on){display:none}
.dc-top{position:absolute;left:0;right:0;top:${u(48)};bottom:0}.dc-top>.sc-plate{top:${u(CARD.edge+CARD.window+1.6-48)}}.dc-top>.sc-tag,.dc-top>.sc-own,.dc-top>.dr-key{top:${u(CARD.edge+CARD.window+.8-48)}}
.dc .sc-win{overflow:visible}.dc .sc-win:before{display:none}.dc-ray,.dc-dust{position:absolute;inset:0;overflow:hidden;border-radius:inherit}.dc-ray img{position:absolute;left:50%;top:50%;width:${u(84)};height:${u(84)};margin:${u(-42)} 0 0 ${u(-42)};max-width:none;transform:rotate(var(--turn,0deg))}
.dc-dust{left:${u(CARD.edge)};right:${u(CARD.edge)};top:${u(CARD.edge)};bottom:auto;height:${u(CARD.window)}}.dc img.dc-shine{top:-12%;height:124%}.dc img.dc-shine.rim{top:-9%;height:118%}.dc.flat:not(.lit) img.dc-shine{will-change:auto}
.dc-dust .dc-mote{clip-path:none;background:var(--star) 0 0/100% 100%}.dc.lit .sc-win,.dc.lit .dc-top{will-change:opacity}.dc.lit .dc-ray{z-index:1;border-radius:0}.dc.lit .dc-ray img{will-change:transform;animation:drspin 70s linear infinite}.dr.low .dc .dc-ray img{animation:none}
/* the others step back: a thin dark over the card and the shape of the toy in the same dark (a filter would draw each of them twice) */
.dr.dr.dr.some .dc:not(.sel)>.sc-pic{filter:none}.dc-shade{position:absolute;inset:0;border-radius:${u(6.4)};background:#000;opacity:0;transition:opacity .14s;pointer-events:none}.dr.near .dc-shade,.dr.finger .dc-shade{background:#252525}
.dc>.sc-pic.dc-dark{visibility:hidden;transition:opacity .14s,visibility .14s,transform .3s cubic-bezier(.25,1.9,.45,1)}.dr.some .dc:not(.sel)>.dc-dark{visibility:visible}
.dr.some .dc:not(.sel) .dc-shade,.dr.some .dc:not(.sel)>.dc-dark{opacity:.08}.dr.some.near .dc:not(.sel) .dc-shade,.dr.some.near .dc:not(.sel)>.dc-dark{opacity:.319}.dr.finger.some .dc:not(.sel) .dc-shade,.dr.finger.some .dc:not(.sel)>.dc-dark{opacity:.338}
/* the letters of the title are one picture again once they have dropped in; the dark behind the cards is in the arena's own picture (engine.js, uDusk) */
.dr-head.set .dr-oops span{animation:none;transform:rotate(calc(var(--a)*.35))}.dr.clear .dr-dusk{display:none}`:'');
/** The turning rays behind the toy: 16 beams of 11 degrees with a soft edge of 2, faint in the middle and towards the corners (the gradient and the mask of .sc-win:before in one picture). */
let rayUrl;const rays=()=>{if(!rayUrl){const s=document.createElement('canvas'),y=s.getContext('2d');s.width=s.height=64;y.fillStyle='#ffe9a8';y.beginPath();for(const m of STAR.matchAll(/([\d.]+)%? ([\d.]+)%/g))y.lineTo(m[1]*.64,m[2]*.64);y.fill();document.documentElement.style.setProperty('--star',`url(${s.toDataURL()})`);const n=384,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n),D=I.data,h=n/2;
 for(let j=0,o=0;j<n;j++)for(let i=0;i<n;i++,o+=4){const X=i+.5-h,Y=j+.5-h,r=Math.sqrt(X*X+Y*Y),t=r/h,m=t<.14?0:t<.45?(t-.14)/.31:t<1?1-(t-.45)*1.0909:.4;if(!m)continue;const q=(Math.atan2(X,-Y)*57.29578+360)%22.5,e=28.65/r,k=q<11?Math.min(1,.5+q/e/2):q<13?1-(q-11)/2:q>22.5-e?.5-(22.5-q)/e/2:0;D[o]=D[o+1]=D[o+2]=255;D[o+3]=28*m*Math.max(0,k)+.5}
 x.putImageData(I,0,0);rayUrl=c.toDataURL()}return Object.assign(new Image(),{src:rayUrl,alt:'',draggable:false})};
const softs={},light=(gold,rim)=>{const k=(gold?'g':'w')+(rim?'r':'s'),g=()=>stops(rim?gold?[[0,'ffffff00'],[.3,'ffe39aff'],[.46,'fffdf2ff'],[.54,'fffdf2ff'],[.7,'ffe39aff'],[1,'ffffff00']]:[[0,'ffffff00'],[.44,'ffffffd9'],[.56,'ffffffd9'],[1,'ffffff00']]:gold?[[0,'ffffff00'],[.22,'ffd98a2e'],[.46,'ffffff70'],[.6,'ffe9b84a'],[1,'ffffff00']]:[[0,'ffffff00'],[.25,'ffffff12'],[.48,'ffffff5e'],[.56,'ffffff24'],[1,'ffffff00']]);return(softs[k]||=soft('dc-shine'+(rim?' rim':''),128,1,g(),neu?rim?460:317:rim?624:410))()};
/** The same gradient as .dr-dim has: an ellipse at 50% 52% out to the corners. */
const dusk=()=>{const g=stops([[0,'1c4a7c59'],[1,'0f2c508f']]);return(softs.dusk||=soft('dr-dusk',160,96,(x,y)=>g(Math.hypot((x-.5)/.5,(y-.52)/.52)/Math.SQRT2)))()};
/** Plays an effect on a part that is not there otherwise. */
const flare=(e,frames,o)=>{const a=e.animate(frames,o),n=e._n=(e._n||0)+1;e.classList.add('on');a.onfinish=a.oncancel=()=>{if(e._n===n)e.classList.remove('on')};return a};
// ---------------------------------------------------------------- one dealer per person
let root,fake=false;
const STAR='polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)',SHAPES=[STAR,STAR,'inset(0 round 35%)','inset(22% 0 round 30%)','circle(50%)'];
const sp=(k,c,x)=>new Spring(k,c,x),deals=new Map(),hx=c=>'#'+(c??0xef4b3f).toString(16).padStart(6,'0'),many=()=>seats.length>1,f2=v=>v.toFixed(2);
// ---- how big can the words be? Measured with a canvas, so nothing in the page has to be laid out for it
const pen=document.createElement('canvas').getContext('2d'),wide=new Map();
/** Width of a text in em. */
const em=(t,f)=>{const k=f+t;let v=wide.get(k);if(v===undefined){pen.font=f==='n'?"100px 'Lilita One',Fredoka":'700 100px Fredoka';v=pen.measureText(t).width/100*1.04;if(document.fonts?.check?.("20px 'Lilita One'"))wide.set(k,v)}return v};
/** Lines a text needs in a column of w em. */
const rowsOf=(t,w,f)=>{let n=0;for(const part of t.split('\n')){let x=0;n++;for(const q of part.split(' ')){const e=em(q,f)*(f==='d'&&/^[+\-]?\d/.test(q)?1.18:1);if(x&&x+.26+e>w){n++;x=e}else x+=(x?.26:0)+e}}return n};
/** The words of a card as running text: the line breaks in the lists are made for narrow cards, only the ones before a number stay. Two thoughts get a comma. */
const flow=i=>i.desc.replace(/([^\n])\n(?![+\-])(\w+)/g,(m,p,q)=>p+(/[.,:;!?]/.test(p)||!i.weapon&&!/^(refuels|no)$/.test(q)||/^(and|from|with|that|then)$/.test(q)?' ':', ')+q);
/** A line that begins with a number: the number stands alone and big above the words, it is what decides. Only where two lines are enough for the rest. */
const LEAD=/^([+\-]?\d+(?:\.\d+)?(?:%|x)?)\s+(?=[a-z])/,split=(i,line)=>{const m=LEAD.exec(line),rest=m?line.slice(m[0].length):'',big=m&&rowsOf(rest,CARD.column/CARD.text,'d')+(i.swap||i.pair?1:0)<=2;i.line=line;i.big=big?m[1]:'';i.rest=big?rest:line;return i};
/** What a card says to this person: the text of the next copy when they hold one, and which gun a new gun would replace. */
export function tell(id,who){const i=cardInfo(id),gun=who?.gun;if(!i.weapon)i.desc=stats?.cardText?.(who,id)||i.desc;else if(gun&&gun!=='PewPistol'&&gun!==i.weapon&&WEAPONS[gun])i.swap='Swaps your '+WEAPONS[gun].name;
 const C=who?.cards||[],mate=!i.weapon&&!C.includes(id)&&stats?.pairOf?.(C,id);if(mate)i.pair='Pairs with '+cardInfo(mate).name;return split(i,flow(i))}                    // does something together with a card you have: what, stands beside its picture once you took it
function speak(i){const L=words(i.rest);if(i.big){const b=document.createElement('b');b.className='big '+(i.big[0]==='-'?'bad':'good');b.textContent=i.big.replace('-','\u2212');L.unshift(b)}if(i.swap)L.push(Object.assign(document.createElement('i'),{textContent:i.swap}));if(i.pair)L.push(Object.assign(document.createElement('i'),{textContent:i.pair,className:'pair'}));return L}
/** Where the picture goes, in card units: the toy itself (not its square photo) fills the window, a little over the edge of the frame at the top and the sides, and stops above the tag. */
function pose(key){const[x0,y0,x1,y1]=pictureBox(key),W=x1-x0,H=y1-y0,{w,edge:b,window:wh}=CARD,bw=w-b,top=b*.95,bh=b+wh-3.6-top,size=Math.min(bw/W,bh/H,bh*1.55);return{size,x:w/2-size*(x0+x1)/2,y:top+bh/2-size*(y0+y1)/2}}
const aim=(face,key)=>{const p=pose(key);face.style.setProperty('--ps',p.size.toFixed(2));face.style.setProperty('--px',p.x.toFixed(2));face.style.setProperty('--py',p.y.toFixed(2))};
/** How n cards lie in a view of W x H px (win = height of the whole window, finger = touch): as large as fits under the line with the names, with one small even gap and a little more air above and below, never another shape. A second row only where it makes them clearly larger.
    -> rows, per (cards in a row), w, h (one card), g (gap), hf (letters of that line), bar (its height), near = how much the chosen one comes forward: its words have to be large enough to read, also in a sixth of a television. */
export function spread(n,W,H,win=H,finger=false){const g=clamp(Math.min(W,H)*.014,5,24),hf=H<400&&!finger?13:clamp(Math.min(H*.034,W*.042),15,finger?30:64),bar=Math.round(hf*(finger?1.75:1.9)),o={g,hf,bar,h:0};H-=bar;const air=finger?g:Math.max(g,H*.026);
 for(let rows=1;rows<=n;rows++){const per=Math.ceil(n/rows),h=Math.min((H-2*air-g*(rows-1))/rows,(W-g*(per+1))/per/CARD.w*100);if(h>o.h*1.08)Object.assign(o,{rows,per,h})}
 o.w=o.h*CARD.w/100;o.near=Math.max(1,Math.min((finger?18:Math.max(15,win*.021))*100/CARD.text,H-2*g,(W-2*g)*100/CARD.w)/o.h);return o}
const onPad=s=>(s.device?.kind==='any'?G.input?.device||document.documentElement.dataset.device:s.device?.kind)==='pad';
/** Does this person choose with a finger? */
const byHand=s=>s.device?.kind!=='pad'&&(!many()||s.device?.kind==='any'||s.device?.kind==='kb')&&(G.input?G.input.device==='touch':!!self.__touch);
/** The parts of the screen that belong to the phone: notch, round corners, home bar (px). */
let edge0=null;const insets=()=>{if(!edge0){edge0=el('');edge0.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:'+['top','right','bottom','left'].map(n=>`max(env(safe-area-inset-${n},0px),var(--sa${n[0]},0px))`).join(' ');document.body.append(edge0)}const s=getComputedStyle(edge0),f=k=>parseFloat(s[k])||0;return{t:f('paddingTop'),r:f('paddingRight'),b:f('paddingBottom'),l:f('paddingLeft')}};
const TICK='<svg viewBox="0 0 24 24"><path d="M4 13l5.500 5.500L20 7" fill="none" stroke="#2e333d" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** Whose keyboard and mouse is it? Alone at the screen: yours. */
const desk=s=>!many()||s.device?.kind==='kb'||s.device?.kind==='any';
class Deal{
 constructor(s){this.seat=s;this.cards=[];this.open=false;this.sel=-1;this.age=0;this.picked=null;this.pt=0;this.left=99;this.W=this.H=1;this.ox=this.oy=0;this.mouse={x:0,y:0,on:false};this.last=[0,''];this.pads={};this.stick=0;this.shake=new Spring(420,17);this.slammed=false;this.bits=[];
  const dr=this.dr=el('dr');this.row=el('dr-row');this.head=el('dr-head');this.time=el('dr-time');this.ring=el('dr-ring');this.cur=el('dr-cur');this.cur.innerHTML='<svg viewBox="0 0 40 40" width="100%" height="100%"><path d="M7 5 L33 18 L21 22.5 L16 35 Z" fill="#fffaf0" stroke="#2e333d" stroke-width="4" stroke-linejoin="round"/></svg>';
  this.oops=el('dr-oops');this.pic=el('dr-gun');this.sub=el('dr-sub','Pick one');this.head.append(this.pic,this.oops,this.sub,this.time);
  for(let i=0;i<24;i++){const b=el('dr-bit');b.style.clipPath=SHAPES[i%SHAPES.length];this.bits.push(b)}
  dr.append(el('dr-dim'),...old?[]:[dusk()],this.head,this.row,this.ring,...this.bits,this.cur)}
 get live(){return this.open&&!this.picked&&!G.paused}
 /** A press that was still a shot (or a jump) takes nothing: the cards have to lie, and whoever keeps on clicking has to pause for a moment first. The numbers are meant, they only wait for their card. */
 get ready(){return this.live&&this.age>this.calm&&(this.age>(this.touch?2.6:1.6)||this.age-this.quiet>.3)}
 refuse(i=this.sel){this.quiet=this.age;const c=this.cards[i];if(c?.landed){c.rz.kick(20);this.tick('hover',{rarity:c.info.rarity})}}
 tick(name,e){bus.emit('ui',{name,seat:this.seat,card:true,...e})}
 /** Tells the rest of the game whether this person is choosing: their buttons belong to the cards now. */
 hold(on){const s=this.seat;if(on||this.held)s.busy=!!on;this.held=on;s.el?.classList.toggle('drafting',on);const one=on&&!many();root.classList.toggle('drafting',one);G.draft=one?{hand:this.cards.map(c=>c.id)}:null}
 show(hand,time=12,o={}){this.hide();const ids=(hand||[]).map(h=>typeof h==='string'?h:h?.id).filter(Boolean),s=this.seat,dr=this.dr;if(!ids.length)return;const host=s.el||root;if(dr.parentNode!==host)host.append(dr);
  Object.assign(this,{open:true,age:0,sel:-1,picked:null,slammed:false,left:time,stick:0,quiet:0,tip:null,o,why:this.by,said:'',onPad:null});this.by=null;this.mouse.on=false;this.pads={any:1};dr.className='dr on'+(G.settings?.quality==='low'?' low':'');const team=s.actor?.team??s.team;this.me=hex(hx(team),255,.22);
  const who=s.actor||G.me,own=who?.cards||[],gun=who?.gun,low=G.settings?.quality==='low'||seats.length>2;
  this.plan(ids.length);const unit=this.h*this.near/100*(devicePixelRatio||1);
  this.cards=ids.map((id,i)=>{const info=tell(id,who),key=info.weapon?'w:'+info.weapon:'c:'+id,d=el('dc'),top=info.rarity==='epic'||info.tier>=2?2:info.rarity==='rare'||info.tier===1?1:0;this.row.append(d);
   return{id,i,d,face:null,shine:null,rim:null,flash:null,info,top,key,dealt:false,landed:false,wait:0,x:sp(210,21),y:sp(210,20),z:sp(230,20),s:sp(330,20,1),rx:sp(170,15),ry:sp(150,17),rz:sp(190,15),ph:i*1.7}});
  // a card is thirty small pieces and a picture: three of them at once took 10 to 13 ms of one frame. So each is put together in a frame of its own, just before it flies in (update); the frame of the event itself gets none (null)
  this.fill=c=>{if(c.face)return;const{id,i,d,info,key,top}=c,face=cardEl(id,{info,px:Math.round(clamp(unit*pose(key).size,192,768)),count:own.filter(x=>x===id).length}),gold=info.rarity==='epic'||info.rarity==='weapon',shine=old?el('dc-shine'):light(gold),rim=old?el('dc-shine rim'):light(gold,1),flash=el('dc-flash');for(const v of['--c','--l','--d','--dd'])d.style.setProperty(v,face.style.getPropertyValue(v));
   const edge=[.4,.8,1.2,1.6].map((z,j)=>{const e=el('dc-e'+(j<1?' l':j<3?j<2?' m b':' m':' z'));e.style.transform=`translate3d(0,calc(var(--u)*${(z*.63).toFixed(2)}),calc(var(--u)*${(-z*3.15).toFixed(2)}))`;return e});
   const pic=face.querySelector('.sc-pic'),body=neu?el('dc-one',el('dc-halo'),el('dc-p'),el('dc-p l'),face):face;d.append(el('dc-glow'),el('dc-back'),...edge.reverse(),body,pic);face.prepend(el('dc-clip',rim));face.insertBefore(el('dc-clip',shine),face.querySelector('.sc-plate'));const win=face.querySelector('.sc-win'),up=neu?el('dc-top'):face,dust=neu?el('dc-dust'):win;if(neu){up.append(...face.querySelectorAll('.sc-plate,.sc-tag,.sc-own'));win.append(el('dc-ray',rays()));face.append(up,el('dc-shade'),dust)}
   if(top>1&&!low)for(let j=0;j<7;j++){const m=el('dc-mote');m.style.cssText=`--x:${6+j*13+rand(-3,3)}%;--z:calc(var(--u)*${rand(2.6,4.8).toFixed(2)});--t:${rand(2.6,4.4).toFixed(2)}s;--w8:${(-j*.7).toFixed(2)}s`;dust.append(m)}const go=el('dc-take');go.innerHTML=TICK;go.append('Take it');up.append(el('dr-key',String(i+1)),el('dr-key dr-a'));face.append(flash);d.append(go);Object.assign(c,{face,shine,rim,flash,pic});if(this.onPad!==null)this.padKey(c)};
  // they land in order of worth, the best one last. An epic one or a strong gun takes its time: it hangs there with its back to you and its light comes first
  const rank=[...this.cards].sort((a,b)=>a.top-b.top||a.i-b.i),beat=Math.min(.065,.2/rank.length),best=rank.at(-1);rank.forEach((c,r)=>{c.wait=.03+r*beat;c.land=c.wait+.2});this.todo=[null,...rank];if(best.top>1&&rank.length>1){best.star=true;best.land+=.22;best.d.classList.add('star')}this.calm=Math.max(.7,best.land+.1);
  this.hold(true);this.layout();const {W,H}=this;for(const c of this.cards){c.x.x=W/2+(c.hx-W/2)*.15;c.y.x=H+c.h*.7;c.z.x=320;c.ry.x=-200;c.rz.x=(c.i%2?1:-1)*38;c.rx.x=40;c.d.style.visibility='hidden'}
  this.mouse.x=W/2;this.mouse.y=H*.94;void dr.offsetWidth;dr.classList.add('open');this.place()}
 hide(){if(!this.cards.length&&!this.open)return;this.open=false;this.hold(false);for(const c of this.cards)c.d.remove();this.cards=[];this.dr.className='dr';if(this.clear){this.dp=0;G.engine.dusk=0}this.set=false;this.head.classList.remove('set');this.time.classList.remove('on')}
 /** Measures this person's view: how large n cards are in it and where they start. Writes the unit every card is drawn in: as large as the chosen one gets, the others are held further away, so nothing is ever blown up. */
 plan(n){const v=this.seat.el&&!fake||many()?this.seat.view:{x:0,y:0,w:1,h:1},W=this.W=innerWidth*v.w,H=this.H=innerHeight*v.h,dr=this.dr;this.ox=innerWidth*v.x;this.oy=innerHeight*v.y;const T=this.touch=byHand(this.seat),I=insets(),l=v.x<.01?I.l:0,r=v.x+v.w>.99?I.r:0,top=v.y<.01?I.t:0,low=v.y+v.h>.99?I.b:0;
  const two=G.seats.length===2&&v.w<.9&&!T;this.side=two;dr.classList.toggle('outl',two&&v.x<.01);dr.classList.toggle('outr',two&&v.x>=.01);dr.classList.toggle('finger',T);const clear=neu&&!fake&&!many()&&!T&&typeof G.engine?.dusk==='number';if(this.clear&&!clear)G.engine.dusk=0;this.clear=clear;dr.classList.toggle('clear',clear);dr.classList.toggle('multi',many());dr.classList.toggle('keys',desk(this.seat)&&!T);this.brief=H<400;
  const aw=W-l-r,o=spread(n,aw,H-top-low,innerHeight,T),{hf,bar,g}=o;
  Object.assign(this,o,{k:clamp(o.w*o.near/300,.3,2.4),room:{x:l,y:top+bar,w:aw,h:H-top-low-bar}});const s=dr.style;s.fontSize=hf+'px';s.setProperty('--bar',bar+'px');s.setProperty('--top',top+(T?g*.4:0)+'px');s.setProperty('--u',(o.h*o.near/100).toFixed(3)+'px');dr.classList.toggle('near',o.near>1.04);this.title(hf,aw)}
 layout(){const n=this.cards.length;if(!n)return;this.plan(n);const{w,h,g,per,rows,near,room:R}=this,y0=R.y+(R.h-rows*h-(rows-1)*g)/2;
  for(const c of this.cards){const r=c.i/per|0,m=Math.min(per,n-r*per),i=c.i-r*per;c.w=w;c.h=h;c.hx=R.x+R.w/2+(i-(m-1)/2)*(w+g);c.hy=y0+h/2+r*(h+g);
   const a=w*near/2+g,b=h*near/2+g;c.fx=clamp(c.hx,R.x+a,R.x+R.w-a);c.fy=clamp(c.hy,R.y+b,R.y+R.h-b);aim(c.d,c.key);if(!this.picked){const s=c.i===this.sel;c.x.target=s?c.fx:c.hx;c.y.target=s?c.fy:c.hy}}}
 /** Who got you stands on top of the cards, in their colour, with their gun beside it. As much of it as fits. */
 title(hf,aw){const y=this.why,o=this.o,T=this.touch,first=o.title&&!o.color,nm=first&&many()&&this.seat.actor?.name,W=(T?aw-8:this.W*(this.side?.57:.94))/hf,big=T?1.16:1.4,t=(nm?nm+', '+o.title[0].toLowerCase()+o.title.slice(1):o.title)||(!y?'OOPS!':y.self?'You got yourself':y.name+' got you'),w=em(t,'n')*big+1.7,sub=T||!this.brief&&w+4.6<W,gun=!T&&!!y?.gun&&!o.title&&w+(sub?4.6:0)+2.6<W,text=T&&!o.title?'':w<W||!y||y.self?t:y.name;const long=T?'Tap one. It stays all match':'Pick one. It stays all match';this.long=first&&!nm&&w+em(long,'b')*(T?1.08:1)+1.2<W?long:'';if(T)this.ask();else this.sub.textContent=this.long||'Pick one'
  this.sub.style.display=sub?'':'none';this.oops.style.fontSize=!T&&text===t&&w>W?Math.max(.85,big*W/w).toFixed(2)+'em':'';this.pic.classList.toggle('on',gun);      /* a long name: smaller letters, never over the race */
  this.oops.style.display=text?'':'none';if(this.said===text)return;this.said=text;this.pic.replaceChildren();if(gun)try{const c=weaponImage(y.gun,128);c.style.cssText='width:100%;height:100%;display:block';this.pic.append(c)}catch{}
  this.dr.style.setProperty('--me',o.title?o.color||(nm?this.me:'#ffc95a'):y&&!y.self?hex(hx(y.team),255,.34):this.me);
  this.oops.replaceChildren(...[...text].map((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.cssText=`--a:${text==='OOPS!'?[-9,6,-5,8,12][i]:0}deg;animation-delay:${(i*.17/text.length).toFixed(3)}s`;return s}))}
 ask(){const t=this.sel<0?this.long||'Tap a card':'Tap again to take it';if(this.sub.textContent!==t)this.sub.textContent=t}
 choose(i,quiet){if(i===this.sel||!this.open||this.picked)return;const t=performance.now(),o=this.cards[this.sel],q=this.cards[i];if(!neu&&o&&o.info.rarity!=='epic'&&!this.dr.classList.contains('low'))o.d.style.setProperty('--turn',(o.turn=((o.turn||0)+(t-o.t0)*.36/70)%360).toFixed(2)+'deg');if(q)q.t0=t;this.sel=i;if(this.touch)this.ask();this.dr.classList.toggle('some',i>=0);this.cards.forEach((c,j)=>{c.d.classList.toggle('sel',j===i);c.d.style.zIndex=j===i?5:''});if(i<0)return;const c=this.cards[i];c.s.kick(quiet?.2:.45);if(!quiet){c.rz.kick((i%2?1:-1)*14);this.tick('hover',{rarity:c.info.rarity})}}
 /** What you see is what you touch: the card that came forward lies over its neighbours. */
 at(x,y){const s=this.near>1.04&&this.cards[this.sel];if(s&&Math.abs(x-s.fx)<s.w*this.near*.5&&Math.abs(y-s.fy)<s.h*this.near*.5)return this.sel;return this.cards.findIndex(c=>Math.abs(x-c.hx)<c.w*.51&&Math.abs(y-c.hy)<c.h*.51)}
 point(e,press){const m=this.mouse,lock=!!document.pointerLockElement&&!e.seat;
  if(lock){if(!press){if(!e.movementX&&!e.movementY)return false;m.x=clamp(m.x+e.movementX,0,this.W-8);m.y=clamp(m.y+e.movementY,0,this.H-8);m.on=true}else if(!m.on)return false}
  else{m.x=e.clientX-this.ox;m.y=e.clientY-this.oy;m.on=e.pointerType!=='touch'}
  return true}
 move(e){if(!this.live||!this.point(e))return;const i=this.at(this.mouse.x,this.mouse.y);if(this.age>.2&&(i>=0||!many()))this.choose(i)}
 down(e){if(!this.live||e.button>0)return;if(!this.ready)return this.refuse();if(!this.point(e,true))return;const i=this.at(this.mouse.x,this.mouse.y);if(i<0)return;this.choose(i);this.take(this.cards[i])}
 /** A finger. Down on a card lifts it at once and it leans to the finger; sliding on goes to the next card; a second, new tap on the lifted card takes it when it lets go (slide off = changed your mind). A finger that was down before the cards lay still is a stranger here: only the one in `tip` counts. */
 finger(e){const c=this.cards,t=this.tip,y=e.type;if(y==='pointerdown'){if(!this.live||t)return;if(!this.touch)this.layout();this.point(e,true);const i=this.at(this.mouse.x,this.mouse.y);if(!this.ready)return this.refuse(i);if(i<0)return;
   this.tip={id:e.pointerId,i,had:this.sel===i};this.mouse.on=true;this.choose(i);c[i].d.classList.add('press');c[i].s.kick(-.5);return}
  if(!t||t.id!==e.pointerId)return;if(y==='pointermove'){if(!this.live)return;this.point(e);this.mouse.on=true;const i=this.at(this.mouse.x,this.mouse.y);if(i===t.i)return;c[t.i]?.d.classList.remove('press');t.had=false;if(i>=0){t.i=i;this.choose(i);c[i].d.classList.add('press')}return}
  this.tip=null;this.mouse.on=false;const o=c[t.i];o?.d.classList.remove('press');if(y==='pointerup'&&this.live&&o&&t.had&&this.sel===t.i&&this.at(e.clientX-this.ox,e.clientY-this.oy)===t.i)this.take(o)}
 act(what){const t=performance.now(),{last,cards,sel}=this,n=cards.length;if(last[1]===what&&t-last[0]<70)return;this.last=[t,what];if(!this.live)return;this.mouse.on=false;   // the same press may arrive as a key and as a pad button
  if(what==='left')this.choose(sel<0?(n-1)/2|0:(sel+n-1)%n);else if(what==='right')this.choose(sel<0?n/2|0:(sel+1)%n);else if(what==='up'||what==='down'){if(this.rows>1){const c=cards[Math.max(0,sel)],o=cards.filter(q=>what==='up'?q.hy<c.hy-9:q.hy>c.hy+9).sort((a,b)=>Math.abs(a.hy-c.hy)-Math.abs(b.hy-c.hy)||Math.abs(a.hx-c.hx)-Math.abs(b.hx-c.hx))[0];if(o)this.choose(o.i)}}
  else if(what==='take'){if(!this.ready)this.refuse();else if(sel<0)this.choose((n-1)/2|0);else this.take(cards[sel])}}
 key(e){if(!this.live||e.repeat)return;const k=e.code,n=/^(Digit|Numpad)([1-9])$/.exec(k);if(n){const c=this.cards[n[2]-1];if(c?.landed&&this.age>.42){this.choose(c.i);this.take(c)}}
  else if(k==='KeyA'||k==='ArrowLeft')this.act('left');else if(k==='KeyD'||k==='ArrowRight')this.act('right');else if(k==='KeyW'||k==='ArrowUp')this.act('up');else if(k==='KeyS'||k==='ArrowDown')this.act('down');else if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key==='Enter')this.act('take');else return;e.preventDefault()}
 /** This person's gamepad. Alone at the screen every pad counts. */
 pad(){const s=this.seat,o=this.pads,t=s.tap;let l=0,r=0,a=0,u=0,d=0;
  if(!many())for(const p of navigator.getGamepads?.()||[]){if(!p?.connected)continue;const x=p.axes[0]||0,b=i=>p.buttons[i]?.pressed;l|=x<-.55||b(14)||b(4);r|=x>.55||b(15)||b(5);a|=b(0);const y=p.axes[1]||0;u|=y<-.6||b(12);d|=y>.6||b(13)}
  else if(s.device?.kind!=='kb'){const x=s.ls?.x||0;const y=s.ls?.y||0;l=x<-.55;r=x>.55;u=y<-.6;d=y>.6;if(!o.any&&t){if(t.has('up'))this.act('up');if(t.has('down'))this.act('down');if(t.has('left')||t.has('lb'))this.act('left');if(t.has('right')||t.has('rb'))this.act('right');if(t.has('a'))this.act('take')}}
  this.pads={l,r,a,u,d};if(o.any)return;if(l&&!o.l)this.act('left');if(r&&!o.r)this.act('right');if(u&&!o.u)this.act('up');if(d&&!o.d)this.act('down');if(a&&!o.a)this.act('take')}
 /** Grab a card. auto = the clock ran out and the match already chose it for us. */
 take(c,auto){if(this.picked||!c)return;for(const o of this.todo.splice(0))if(o)this.fill(o);const {W,H}=this;this.choose(c.i,true);this.picked=c;this.pt=0;if(!auto&&this.left<.3){auto=true;this.give(c.id)}this.slammed=!!auto&&'auto';      /* chosen in the last blink: it counts now, or the clock would hand out another one before the card has landed */this.tick('grab',{rarity:c.info.rarity});
  if(neu)for(const o of this.cards)o.d.classList.add('fall');c.x.k=c.y.k=420;c.x.c=c.y.c=30;c.x.target=W/2+(c.hx-W/2)*.35;c.y.target=H*.5;c.z.target=330;c.z.k=520;c.z.c=34;c.rx.target=-16;c.rz.target=-5;c.s.target=.8*this.near;
  for(const o of this.cards)if(o!==c){const s=Math.sign(o.hx-c.hx)||1;o.x.k=o.y.k=26;o.x.c=o.y.c=3;o.x.target=o.hx+s*W*.75;o.y.target=H*1.7;o.rz.k=20;o.rz.c=2;o.rz.target=s*110;o.y.kick(-H*1.1);o.x.kick(s*W*.35);o.ry.target=s*70}}
 slam(){const c=this.picked,auto=this.slammed==='auto',{ring}=this,w=c.w*this.near,h=c.h*this.near;this.slammed=true;c.z.k=900;c.z.c=30;c.z.target=40;c.z.v=-5200;c.rx.target=0;c.rx.kick(260);c.rz.target=0;c.rz.kick(-160);this.shake.kick(620*this.k);c.s.k=520;c.s.c=15;c.s.kick(-3.2);
  flare(c.flash,[{opacity:.95},{opacity:0}],{duration:240,easing:'ease-out'});
  const x=c.x.target,y=c.y.target,col=c.top>1?['#ffcf5c',c.info.c,'#fff3d0','#ffb52e',hex(c.info.c,255,.5)]:[c.info.c,hex(c.info.c,255,.5),'#bfe3fb','#fffaf0','#ffb52e'];
  ring.style.fontSize=w/14+'px';ring.style.borderColor=hex(c.info.c,255,.6);flare(ring,[{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:.95},{transform:`translate(${x}px,${y}px) scale(2.6)`,opacity:0,borderWidth:'.1em'}],{duration:380,easing:'cubic-bezier(.1,.7,.3,1)'});
  this.bits.forEach((b,i,B)=>{if(many()&&i%2)return;const a=i/B.length*6.283+rand(-.1,.1),R=w*rand(.95,2),s=w*rand(.07,.17),bx=x+Math.cos(a)*w*.42-s/2,by=y+Math.sin(a)*h*.42-s/2,r=rand(-400,400);b.style.width=b.style.height=s+'px';b.style.background=col[i%5];
   flare(b,[{transform:`translate(${bx}px,${by}px) scale(.4)`,opacity:1},{transform:`translate(${bx+Math.cos(a)*R*.8}px,${by+Math.sin(a)*R*.7}px) rotate(${r*.7}deg) scale(1.15)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${bx+Math.cos(a)*R}px,${by+Math.sin(a)*R*.8+h*.4}px) rotate(${r}deg) scale(.2)`,opacity:0}],{duration:rand(480,700),easing:'cubic-bezier(.1,.8,.4,1)'})});
  const own=c.d.querySelector('.sc-own');if(own){own.textContent='\u00d7'+(+own.textContent.slice(1)+1);own.animate([{scale:'1.9'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.3,1.8,.5,1)'})}
  this.tick('pick',{rarity:c.info.rarity,weapon:c.info.weapon});this.hold(false);this.dr.classList.remove('open');withPad(this.seat);if(!auto)this.give(c.id)}
 give(id){try{this.o.pick?this.o.pick(id):fake||match?.pickCard?.(this.seat.actor||G.me,id)}catch(e){console.error('pick',e)}}
 /** A card that lies is one picture. The one in your hand (and for a moment the one you let go) is taken apart, its light runs on from where it stood. */
 rest(c,dt){if(!c.dark&&c.pic.classList.contains('ready')){const q=c.dark=document.createElement('canvas'),n=q.width=q.height=Math.min(320,c.pic.width),x=q.getContext('2d');q.className='sc-pic dc-dark';x.drawImage(c.pic,0,0,n,n);x.globalCompositeOperation='source-in';x.fillStyle=this.near>1.04||this.touch?'#252525':'#000';x.fillRect(0,0,n,n);c.pic.after(q)}
  c.cool=c.i===this.sel?.4:Math.max(0,(c.cool||0)-dt);c.go=(c.go||0)*Math.exp(-dt*10);const on=c.cool>0;if(on===!!c.lit)return;c.lit=on;c.d.classList.toggle('lit',on);const t=performance.now();if(on){c.go=(c.g??0)-(c.ry.x*9-c.rx.x*3);c.t0=t}else if(!this.dr.classList.contains('low')){c.turn=((c.turn||0)+(t-c.t0)*.36/70)%360;c.d.style.setProperty('--turn',c.turn.toFixed(2)+'deg')}}
 /** The dark behind the cards, as much as it takes .22 s to come and go. */
 veil(dt){const E=G.engine,to=this.dr.classList.contains('open')?1:0,p=this.dp=clamp((this.dp||0)+(to?dt:-dt)/.22,0,1),f=x=>1-(1-x)**2.3;E.dusk=to?f(p):1-f(1-p)}
 /** The button that takes this card, in the colours of the gamepad in your hand. */
 padKey(c){const k=G.input?.of?.(this.seat)?.pad?.kind||G.input?.kind,e=c.d.querySelector('.dr-a');e.textContent=k==='sony'?'\u2715':k==='nintendo'?'B':'A';e.style.setProperty('--kc',k==='sony'?'#5b86d6':'#5fb548')}
 update(dt){if(!this.cards.length)return;const next=this.todo.shift();if(next)this.fill(next);this.age+=dt;const {age,cards,mouse,dr,W,H}=this;if(this.live)this.pad();if(!this.cards.length)return;const s=this.seat;this.left=this.o.left?.()??s.draft?.left??(!many()?G.match?.draft?.left:null)??this.left-dt;
  if(this.sel>=0&&!this.picked&&this.left<=.12){const c=cards[this.sel];this.take(c,true);this.give(c.id)}      // the clock takes the card in your hand (a little early, or the match would choose)
  const pad=onPad(s);if(pad!==this.onPad){this.onPad=pad;dr.classList.toggle('pad',pad);for(const c of cards)if(c.face)this.padKey(c)}
  if(this.sel<0&&age>.45&&!this.picked&&!mouse.on&&(many()||document.documentElement.dataset.device==='pad'))this.choose((cards.length-1)/2|0,true);      // with a gamepad one card is always in your hand
  const lock=!!document.pointerLockElement&&mouse.on&&!this.picked;if(lock!==dr.classList.contains('locked'))dr.classList.toggle('locked',lock);
  if(!this.picked){const q=Math.ceil(this.left),on=this.left<5&&this.left>0;this.time.classList.toggle('on',on);if(on&&this.time._s!==q){this.time._s=q;this.time.textContent=q;this.tick('tick')}}
  for(const c of cards){if(age<c.wait)continue;if(!c.dealt){this.fill(c);c.dealt=true;c.d.style.visibility=''}
   if(c.landed&&!c.flat&&Math.abs(c.ry.x)<12&&(!neu||!this.picked&&age>c.land+.45)){c.flat=true;c.g=c.ry.x*9-c.rx.x*3;c.d.classList.add('flat')}if(neu&&c.flat)this.rest(c,dt);
   if(!c.landed&&age>c.land){c.landed=true;c.d.classList.remove('star');c.s.kick(-2.2-c.top*.5);c.rx.kick(-120-c.top*30);if(c.top){flare(c.flash,[{opacity:c.top>1?.45:.3},{opacity:0}],{duration:c.top>1?260:200,easing:'ease-out'});flare(c.d.firstChild,[{opacity:1},{opacity:0}],{duration:c.top>1?900:450,easing:'ease-out'});if(c.top>1)this.shake.kick(150*this.k)}this.tick('deal',{i:c.i,rarity:c.info.rarity});for(const o of cards)if(o.landed&&o!==c){const d=Math.sign(o.i-c.i)/Math.abs(o.i-c.i);o.rz.kick(d*14);o.y.kick(-60*this.k/Math.abs(o.i-c.i))}}
   if(!this.picked){const s=c.i===this.sel,t=age*1.3+c.ph;let rx=1.4+Math.sin(t)*.7,ry=Math.cos(t*.8)*1.3;
    const near=s?this.near:1,hx=s?c.fx:c.hx,hy=s?c.fy:c.hy;if(mouse.on){const nx=clamp((mouse.x-hx)/(c.w*near*.5),-3,3),ny=clamp((mouse.y-hy)/(c.h*near*.5),-3,3);if(s){ry=nx*6;rx=1-ny*3.5}else{ry+=nx*.6;rx-=ny*.4}}else if(s){ry=Math.sin(age*2.1)*4.5;rx=Math.cos(age*1.7)*2}
    c.ry.target=ry;c.rx.target=rx;c.rz.target=0;c.z.target=this.sel>=0&&!s?-46:0;c.s.target=s?near*1.006:1;c.y.target=hy+Math.sin(t*1.1)*c.h*.0015;c.x.target=hx;
    if(c.star&&!c.landed&&age<c.land-.17){c.ry.target=-180;c.rx.target=8;c.rz.target=Math.sin(age*46)*3.5;c.z.target=90;c.y.target=c.hy+c.h*.1;c.s.target=.94}}}
  if(this.picked){this.pt+=dt;const c=this.picked;if(this.pt>.12&&this.slammed!==true)this.slam();if(this.pt>.4&&!c.gone){c.gone=true;c.x.k=c.y.k=150;c.x.c=c.y.c=22;c.x.target=W*.5;c.y.target=H+c.h*this.near;c.z.k=120;c.z.target=-900;c.rx.target=50;c.s.target=.5*this.near;c.s.k=120;c.s.c=20}if(this.pt>.78){this.hide();return}}
  for(const c of cards)if(c.dealt){c.x.update(dt);c.y.update(dt);c.z.update(dt);c.s.update(dt);c.rx.update(dt);c.ry.update(dt);c.rz.update(dt)}
  this.shake.update(dt);if(this.clear)this.veil(dt);if(neu&&age>.8&&!this.set){this.set=true;this.head.classList.add('set')}this.place()}
 place(){const sy=this.shake.x*.6,{k,near}=this,P=(1400*k).toFixed(0);this.row.style.transform=Math.abs(sy)>.05?`translate3d(0,${sy.toFixed(1)}px,0)`:'';
  for(const c of this.cards){if(!c.dealt)continue;const q=Math.max(.05,c.s.x/near).toFixed(3);c.d.style.transform=`translate(${f2(c.x.x-c.w*near/2)}px,${f2(c.y.x-c.h*near/2)}px) perspective(${P}px) translateZ(${f2(c.z.x*k)}px) rotateZ(${f2(c.rz.x)}deg) rotateX(${f2(c.rx.x)}deg) rotateY(${f2(c.ry.x)}deg) scale3d(${q},${q},${q})`;
   if(neu&&!c.flat){const k=Math.cos(c.ry.x*DEG),v=(k>.06?1:0)|(k<-.77?2:0)|(Math.abs(k)>.77?4:0);if(v!==c.side){c.side=v;const L=c.d.classList;L.toggle('front',!!(v&1));L.toggle('rear',!!(v&2));L.toggle('broad',!!(v&4))}}      /* in flight: the side you do not see is not drawn, and the two middle edges only while it stands on its edge */
   if(neu&&c.flat&&!c.lit)continue;const g=c.g=c.ry.x*9-c.rx.x*3+(c.go||0);c.shine.style.transform=`translateX(${f2(130+g)}%) rotate(18deg)`;c.rim.style.transform=`translateX(${f2(150-g*2.6)}%) rotate(18deg)`}
  if(this.dr.classList.contains('locked'))this.cur.style.transform=`translate(${this.mouse.x|0}px,${this.mouse.y|0}px)`}}
const withPad=s=>{try{G.input?.rumble?.(.7,.12,100,s)}catch{}};
const dealOf=s=>{let d=deals.get(s);if(!d)deals.set(s,d=new Deal(s));return d};
/** Who made this event: the cursor ring says it (e.seat), a finger means the view below it, the mouse and the keys belong to the person at the desk. */
function whose(e){if(e.seat)return deals.get(e.seat);if(many()&&e.type.startsWith('key')&&!e.isTrusted&&!fake)return null;const touch=e.pointerType==='touch';
 for(const d of deals.values())if(d.open&&(touch&&many()?e.clientX>=d.ox&&e.clientX<d.ox+d.W&&e.clientY>=d.oy&&e.clientY<d.oy+d.H:desk(d.seat)))return d;return null}
export async function init(r){root=r;if(neu&&typeof Image==='function')rays();const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 [stats,match]=await Promise.all([import('../game/stats.js').catch(()=>null),import('../game/match.js').catch(()=>null)]);for(const c of stats?.CARDS||[])if(c.icon)setIcon(c.id,c.icon);
 const all=f=>()=>{for(const d of deals.values())f(d)},off=all(d=>d.hide()),lay=all(d=>{if(d.open)d.layout();if(d.held)d.hold(true)});
 bus.on('draft',e=>{const s=seatOf(e.a)||(e.a===G.me&&seats[0]);if(s)dealOf(s).show(e.hand,e.time,{title:e.title})});
 bus.on('drafted',e=>{for(const d of deals.values()){if(!d.open||d.picked||(e.a&&e.a!==(d.seat.actor||G.me)))continue;const c=d.cards.find(c=>c.id===e.id);c?d.take(c,true):d.hide()}});
 bus.on('ko',e=>{const s=e.v&&seatOf(e.v);if(!s)return;const w=e.def?.id;const by=e.a||(e.self?e.v:null);dealOf(s).by=by?{self:by===e.v,name:by.name,team:by.team,gun:WEAPONS[w]&&!e.fall&&(!e.melee||e.def.cls==='melee')?w:null}:null});
 bus.on('spawn',e=>{const d=deals.get(seatOf(e.a));if(!d)return;d.by=null;if(d.open&&!d.picked)d.hide()});for(const n of['menu','matchend','finalko','play'])bus.on(n,off);bus.on('leave',e=>deals.get(e.seat)?.hide());bus.on('seats',lay);
 const on=(n,f)=>addEventListener(n,f,{capture:true});let tapAt=-1e9;const hand=e=>e.pointerType==='touch'&&!e.seat;   // after a tap the browser plays a mouse as well: that one does not count
 on('mousemove',e=>{if(performance.now()-tapAt>900)whose(e)?.move(e)});on('pointermove',e=>{if(e.seat)deals.get(e.seat)?.move(e);else if(hand(e))for(const d of deals.values())d.finger(e)});
 on('pointerdown',e=>{if(hand(e)){tapAt=performance.now();whose(e)?.finger(e)}else whose(e)?.down(e)});for(const n of['pointerup','pointercancel'])on(n,e=>{if(hand(e)){tapAt=performance.now();for(const d of deals.values())d.finger(e)}});
 on('keydown',e=>whose(e)?.key(e));on('resize',lay);on('orientationchange',()=>setTimeout(lay,350));   // iPhones tell the new notch side a little later
 Promise.all(["20px 'Lilita One'",'600 20px Fredoka','700 20px Fredoka'].map(f=>document.fonts.load(f))).then(()=>{wide.clear();lay()}).catch(()=>{});   // words are measured: the letters must be there first
 Promise.race([self.__calm||Promise.resolve(),new Promise(r=>bus.on('play',()=>setTimeout(r,1500)))]).then(()=>{if(!old){for(const g of[0,1])for(const r of[0,1])light(g,r);dusk()}warmPictures((stats?.CARDS||[]).map(c=>c.id))}).catch(()=>{})}      // the card pictures (1.6 MB) wait until the menu stands: nobody sees them before
/** Deal a hand to one person (seat 0 if none is given): card ids or card objects. o = {title, color: the words on top · pick(id): who gets the choice instead of the match · left(): seconds left on your own clock}. Returns the dealer: .hide(), .take(card,true) = chosen elsewhere. */
export function show(hand,time=12,seat=seats[0],o={}){const d=dealOf(seat);d.show(hand,time,o);return d}
export function update(dt){if(G.paused&&!fake)return;dt=Math.min(dt,.05);for(const d of deals.values())if(d.cards.length)d.update(dt)}
/** Viewer only: state = "id,id,id" or empty; "n:id,id" deals to n people in split screen. '!' in front: do not run by itself (self.__draft.step). */
export async function preview(state){fake=true;const still=state[0]==='!';if(still)state=state.slice(1);const m=/^(\d):?(.*)/.exec(state),n=m?+m[1]:1;if(m)state=m[2];
 const box=document.createElement('div');box.id='seats';box.style.cssText='position:absolute;inset:0';root.prepend(box);for(let i=1;i<n;i++)join({kind:'pad',pad:-1});layViews(box);seats.forEach((s,i)=>s.actor={isMe:true,alive:false,team:s.team,name:'P'+(i+1),cards:['Vampire','Vampire']});G.me=seats[0].actor;
 const all=(stats?.CARDS||[]).map(c=>c.id),ids=state?state.split(','):n>1?null:['FastFeet','Vampire','Jetpack','PewPistol'];await new Promise(r=>setTimeout(r,2500));seats.forEach((s,i)=>show(ids||[0,1,2].map(k=>all[(i*7+k*11)%all.length]),12,s));
 let t=performance.now();const D=i=>dealOf(seats[i||0]);self.__draft={D,seats,choose:(i,p)=>D(p).choose(i),take:(i,p)=>D(p).take(D(p).cards[i]),show,cardEl,tell,spread,CARD,stats,WEAPONS,bus,G,step:s=>{for(let i=0;i<s*60;i++)update(1/60)},mouse:(x,y)=>{const d=D();Object.assign(d.mouse,{x,y,on:true});d.choose(d.at(x,y))}};
 if(still)return;const loop=n=>{requestAnimationFrame(loop);const d=(n-t)/1000;t=n;update(Math.max(.001,d))};requestAnimationFrame(loop)}
