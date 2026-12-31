// The words on your knockout stamp and on 'who got you': what you did to them, how you did it, and how it stands between the two of you. No screen in here, so Node can count how often a line comes back (tools/tests/words.mjs).
// Rules for new ones: dry, short, at most 24 letters (a phone shows them), about the deed and never about how somebody looks. rude('…') stays away when Settings, Rude jokes is off.
// The name follows on its own line: 'You ironed' + 'Kenneth'. On a phone a trick takes the place of the verb: 'Without landing,' + 'Kenneth'.
const RUDE=new Set,rude=t=>(RUDE.add(t),t);
/** What did it -> what you did. A key without a list counts as 'any'. */
export const VERB={
 any:['You flattened','You wrecked','You folded','You binned','You ironed','You evicted','You postponed','You cancelled','You tidied up','You unsubscribed','You put to bed','You switched off','You gave notice to','You sent home','You clapped',rude('You spanked'),rude('You pantsed'),rude('You kicked the arse of')],
 head:['Right in the face,','Between the ears,','You dented','You unscrewed','You rang the bell of','You changed the mind of','You popped the lid off','You gave a headache to'],
 explode:['You blew up','You redecorated with','You launched','You rearranged','You scattered','You distributed','You sent into orbit','You gave wings to','You aired out',rude('You blew the pants off')],
 melee:['You whacked','You slapped','You buttered','You poked','You swatted','You tickled','You trimmed','You hugged too hard',rude('You shanked')],
 burn:['You roasted','You toasted','You grilled','You warmed up','You served well done'],
 ice:['You shattered','You put on ice','You chilled','You defrosted','You crushed for drinks'],
 stomp:['You sat on','You squashed','You parked on','You landed on'],
 fall:['You yeeted','You dropped','You let go of','You showed the exit to'],
 poison:['You sickened','You disagreed with','You spoiled'],
 chain:['You fried','You plugged in','You recharged','You shocked'],
 thorns:['You were too spiky for','You stung'],
 drone:['Your drone got','Your drone met','Your drone tidied up'],
 back:['Returned to sender:','You sent it back to','You refunded','No thanks,'],                      // a shot you sent back: into the one who fired it (e.ret 2) ...
 pass:['You passed it on to','You forwarded it to','Wrong address,']};                              // ... or into somebody else (1)
/** How you did it. {n} is the number. `rest` = so many other stamps before this kind comes again, or 'without landing' would stand under every third one. First in the list = rarest, it wins. */
const TRICK={
 own:{rest:0,say:['with their own shot']},lent:{rest:0,say:['with a borrowed shot']},
 pair:{rest:0,say:['{n} with one shot','one shot, {n} toys']},
 ghost:{rest:0,say:['from beyond the grave','after closing time','posthumously']},
 banks:{rest:0,say:['off {n} walls']},bank:{rest:0,say:['off the wall','off the wall, as planned','around the corner']},
 hurt:{rest:1,say:['with {n} health left']},
 pad:{rest:1,say:['straight off a jump pad','fresh from the jump pad','bounced off a jump pad']},
 far:{rest:1,say:['from {n} m away']},
 last:{rest:2,say:['with the last bullet','and now it is empty']},
 wall:{rest:2,say:['off a wall run','sideways','from the wallpaper']},
 slide:{rest:2,say:['on your bottom','sliding past','without getting up']},
 dash:{rest:3,say:['in passing','at full tilt','on your way past']},
 above:{rest:4,say:['from the top shelf','from the cheap seats','looking down on them']},
 pigeon:{rest:4,say:['before they landed','like a clay pigeon','in mid-air']},
 air:{rest:5,say:['without landing','feet off the floor','mid-hop']}};
const OWN=new Set(['burn','poison','thorns','stomp','fall','chain','drone']);
/** Which list of VERB a knockout belongs to. */
export function deed(e){const k=e.kind;if(e.ret)return e.ret>1?'back':'pass';if(e.fall)return'fall';if(OWN.has(k))return k;if(e.melee)return'melee';if(e.head)return'head';return e.v?.status?.frost>.5?'ice':k==='explode'||e.def?.proj?.explode?'explode':'any'}
const SOFT=new Set(['burn','poison','thorns','drone','fall']);        // these work without your hands: how you moved has nothing to do with it
const COUNT=[,,'two','three','four','five','six'];
/** All true things about this knockout, rarest first: [[kind, number]]. Ask while the 'ko' event is young: a moment later both have moved on. */
export function feats(e){const a=e?.a,v=e?.v,L=[];if(!a||!v||a===v||!a.pos||!v.pos)return L;
 if(e.ret)L.push([e.ret>1?'own':'lent']);if(e.one>1)L.push(['pair',COUNT[e.one]||e.one]);if(!a.alive){L.push(['ghost']);return L}if(e.bank>1)L.push(['banks',e.bank]);else if(e.bank>0)L.push(['bank']);if(SOFT.has(e.kind))return L;
 const d=Math.hypot(a.pos.x-v.pos.x,a.pos.y-v.pos.y,a.pos.z-v.pos.z),cd=a.stats?.dashCd||3,up=a.pos.y-v.pos.y;
 if(a.hp>0&&a.hp<=(a.maxHp||100)*.15)L.push(['hurt',Math.ceil(a.hp)]);
 if(a.offPad&&!a.onGround&&a.airTime<2)L.push(['pad']);
 if(!e.melee&&d>=22)L.push(['far',Math.round(d)]);
 if(!e.melee&&e.def?.proj?.kind==='hitscan'&&a.weapon?.def===e.def&&a.weapon.ammo===0&&(a.stats?.mag||e.def.mag)>=5)L.push(['last']);
 if(a.wall?.on)L.push(['wall']);if(a.slide?.on)L.push(['slide']);if(a.dash&&(a.dash.t>0||a.dash.cd>cd-.45))L.push(['dash']);
 if(up>3&&d>5)L.push(['above']);if(!v.onGround&&v.airTime>.5&&!e.melee)L.push(['pigeon']);if(!a.onGround&&!a.wall?.on&&a.airTime>.5)L.push(['air']);
 return L}
// Every list is a bag: a line comes back only after all the others had their turn, also from one match to the next.
const bags=new Map();
function draw(key,list){let b=bags.get(key);if(!b?.length){const last=b?.last;b=list.slice();for(let i=b.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]]}if(b.length>1&&b.at(-1)===last)b.unshift(b.pop());bags.set(key,b)}
 const x=b.pop();b.last=x;return x}
/** What you did to them: key = what did it, clean = no rude ones. */
export function verb(key,clean){const k=VERB[key]?key:'any',L=clean?VERB[k].filter(t=>!RUDE.has(t)):VERB[k];return draw(k+(clean?'-':''),L)}
let count=0;const seen=new Map();
/** One line about how you did it, or ''. Counts the stamps, so ask once for each. */
export function trick(L){count++;for(const[k,n]of L){const T=TRICK[k];if(!T||count-(seen.get(k)??-99)<=T.rest)continue;seen.set(k,count);return draw('t'+k,T.say).replace('{n}',n)}return''}
/** Who got whom how often in this match, seen by `me`: {me, them, news: worth a line on the stamp, up: the words after I got them, down: after they got me}. The name stands right above, so it is not said again. */
export function between(me,foe){const m=foe?.fun?.by?.[me?.id]||0,t=me?.fun?.by?.[foe?.id]||0;return{me:m,them:t,news:m>2&&(t>0||m===3||m%5===0),up:m===t?`${m} : ${t}. Even`:m>t?`${m} : ${t} for you`:`${m} : ${t}. Catching up`,down:m===t?`${m} : ${t}. Even`:m>t?`Still ${m} : ${t} for you`:`That makes ${t} : ${m}`}}
/** The same line at the head of a stamp that has no room below: 'Without landing,'. */
export const lead=t=>t&&t[0].toUpperCase()+t.slice(1)+',';
