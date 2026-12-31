// Rude jokes and doubtful tips for every loading picture. `JOKES` is the list, `pick()` deals them like a shuffled deck: all of them once before one comes back.
// Rules for new ones: our own lines, rude about you, the toys and the guns, never about who somebody is; no brands; 125 characters at most. `fill()` writes one so big that it fills its box.
// rude('…') = dirty or with a swear word: Settings, Game, Rude jokes switches those off.
import {load} from '../util.js';
/** The lines that stay away when somebody has switched rude jokes off, and whether somebody has. */
export const RUDE=new Set,polite=()=>load('settings',{})?.rude===false;const rude=t=>(RUDE.add(t),t);
export const JOKES=[
 // you
 'Your aim is a weather forecast: thirty percent chance of hitting something.',
 'You reload like you text back: late, and right when it stopped mattering.',
 rude('Your battle plan is a shart. Brave, sudden, and everybody knows.'),
 'You have the reflexes of a sofa. A nice sofa, but still.',
 'If confidence were bullets, you would still miss.',
 'You peek corners the way a cow peeks through a fence.',
 'Tonight you are the main character. In the blooper reel.',
 'You are not lost. You are flanking. Keep telling yourself that.',
 'Somewhere a wall is still full of the bullets you meant for people.',
 'That was not a tactical retreat. We all heard the squeal.',
 'Your thumbs called. They want a transfer to a better player.',
 'You play like somebody else is holding the controller. Give it back to them.',
 'You bring a lot to the team. Mostly ammo for the enemy.',
 'A stopped clock is right twice a day. That puts it two ahead of your aim.',
 'You are one good round away from being unbearable all evening.',
 'Your last words will be "watch this". They were last time, too.',
 'Bold of you to sit down in the good chair with those stats.',
 'Practice makes perfect. You will need to live to about three hundred.',
 'The good news: you can only get better. The bad news: so far you have not.',
 // toys and bots
 'Nobody asked the toys if they wanted this. They are full of fluff and rage.',
 'The bear is not fat. He is loaded. There is a difference, and it goes off.',
 'Inside every plush toy is a smaller, angrier plush toy. We checked. Sorry, Gary.',
 rude('The duck has seen some shit. Most of it was his.'),
 'The bunny has forty kids and no patience. Do not test the bunny.',
 'The cat knocked your health bar off the table. On purpose. Looking at you.',
 rude('The frog has a tongue like that and still talks less crap than you.'),
 'The croc is all teeth and no plan. You two should get coffee.',
 'The panda does nothing all day and is adored for it. Learn from the panda.',
 'The fox is not clever. He just shuts up at the right moment. Try it.',
 'The bots were told to go easy on you. They laughed for an hour.',
 'A bot missed you on purpose just now. It was pity. It felt weird for everyone.',
 'The bots have a group chat. You are the group picture.',
 rude('Bots do not get tired, thirsty or horny. That is their whole edge.'),
 'One bot is programmed to respect you. We are still looking for the bug.',
 'Stuffing comes out in the wash. Shame does not.',
 'Machine washable at 40 degrees. The toy, not you. You need 90.',
 'All toys are filled by hand. Do not ask where. Do not ask whose.',
 'Squeeze a toy and it squeaks. Squeeze it with a hammer and it is a hobby.',
 // guns
 'The Pew Pistol is for people who bring a kazoo to a knife fight.',
 'The Banana Blaster is good for you. Not for whoever is in front of you.',
 'Peel it, point it, pull it. We are still talking about the banana.',
 rude('The Popcorn SMG goes off early and gets everywhere. It is not alone in that.'),
 'The Gumball Cannon: big round balls, terrible manners.',
 'Never look into the Vortex. Never lend it money either.',
 'The Flamethrower has two settings: off, and "oh god, the curtains".',
 'The Nosy Neighbour is for people who like their arguments from another postcode.',
 'The Boom Cannon drops three fat balls, then needs a lie-down. Relatable.',
 'Hold the Minigun with both hands. That is what they are both for.',
 'The Court Order has no safety. It has no danger either. It is a hammer. Swing it.',
 'The Smoothie counts as one of your five a day. Getting hit by it does not.',
 'Flying Saucers: somewhere a grandmother is very, very disappointed.',
 'Static Cling tickles. Then it does not. Then you are a smell.',
 'Throwing Knives: for when you want to lose your weapon and the fight.',
 'Shawty the shotgun solves arguments at exactly the distance where you should be hugging.',
 'Rockets go where you point them. This has been a problem for you before.',
 'Shoot the rocket at your feet. You will fly. You will also regret it. Worth it.',
 'Staffs are guns for people who own a cape. We can tell. We can always tell.',
 'Sticky bombs are like your ex. Attached, ticking, and about to ruin a room.',
 'If the gun is too big for the screen, it is almost big enough.',
 'Guns do not have feelings. The Magnum has one, and it is contempt.',
 // cards
 'Take Teacup Cannon. What is the worst that could happen? Yes. That. In four seconds.',
 'You get a card for losing. At this rate you will need a bigger table.',
 'Vampire: it sucks, you live. Finally a skill that suits you.',
 rude('Jetpack: strap a fire to your arse and call it mobility.'),
 'Triple Jump: for when you were wrong twice.',
 'Bouncy: your bullets come back. So did last night\'s kebab. Similar mess.',
 'Tiny: harder to hit, easier to step on, funnier to watch.',
 'Giant: more of you to love. More of you to shoot, mostly.',
 'Buddy Drone: a friend who follows you around. You paid for it with your life.',
 'Snooze Button is a card. Death rang. You turned over.',
 'Thorns: hurts whoever touches you. Like your personality, but useful.',
 'Regeneration: sit in a corner until you feel better. Also works on Sundays.',
 'Read the cards. We wrote words on them. It took a whole afternoon.',
 'Stack five of the same card. Balance is for bicycles.',
 // arenas and modes
 'Castle: thick walls, narrow stairs, one toilet. Defend the toilet.',
 rude('Winter Wonderland: nipples are a legal weapon here.'),
 'Suburb: mow the lawn, wave at the neighbour, put a rocket through his kitchen.',
 rude('Neon Yard: if the floor is sticky, keep your shoes on and ask nothing.'),
 'Toybox Stadium: the crowd is on your side. The crowd is stuffed.',
 'Playground: no score, no death, no excuses. You will still find one.',
 'Chaos: lose, take a card, lose with style.',
 'Zombies only want you for your brain. Enjoy it. Nobody else has offered.',
 'Zombies are slow, smelly and keep coming back. So, a normal family dinner.',
 'Zombie rule one: you do not have to be fast. You have to be faster than Dave.',
 // the sofa
 'Look left. Look right. If nobody looks worried, it is because of you.',
 'Elbows are not in the controls. We cannot stop you, though.',
 'The person who picks the map has to live with the consequences. And the noise.',
 'Winner gets glory. Loser gets up and fetches the crisps.',
 'Six players, one screen, zero dignity. Shuffle up.',
 'Low battery on your pad? Sure. That is what we will call it.',
 rude('Never sleep with somebody who picks the same colour as you. Trust us.'),
 'If your sofa squeaks more than the toys, check the sofa. Or the guests.',
 'Friends help you up. Good friends laugh first. Best friends shot you.',
 'Whoever says "one more round" is lying, and it is always you.',
 'No screen peeking. That sentence has never worked on anybody.',
 rude('Somebody farted during the loading screen. The loading screen saw who.'),
 // advice
 'Tip: slide down stairs. Your knees are stuffing. Live a little.',
 'Tip: walls are floors for people with commitment. Run on them.',
 'Tip: the number next to your face is your health. Zero is not a high score.',
 'Tip: jump, dash, shoot, swear. The order matters less than you think.',
 rude('Tip: your shield throws bullets back. Return to sender, dickhead.'),
 'Tip: aim for the head. It is the big soft thing with nothing in it.',
 'Tip: the knife is always loaded.',
 'Tip: standing in the open is a lifestyle, but not a long one.',
 'Tip: glowing circle, free gun. Everybody else knows it too. Bring elbows.',
 'Tip: go to the toilet now. The toys will wait. Your bladder will not.',
 'Tip: if it is stupid and it works, put it on video.',
 'Tip: breathe out before you shoot. Then keep breathing. That part is on you.',
 'Tip: reload before the fight, not as a surprise during it.',
 // the loading screen
 'Loading. Pretend to talk to each other for a second.',
 'This bar is honest. It is the only thing in this game that is.',
 'We could load faster, but the bear is on the toilet and he brought a book.',
 'If you can read this, your graphics card is still putting its trousers on.',
 'Good things come to those who wait. You get this instead.',
 'The dog ate the loading screen. He is very sorry. Look at that face.',
 'Counting the bullets. Lost count. Counting the bullets.',
 'Warming up the swear words.',
 rude('Please hold. Your arse-kicking is important to us.')];
let deck=[],last=-1;
/** The next joke of the deck. A rude one is put aside while they are switched off. */
export function pick(){const no=polite();for(;;){if(!deck.length){deck=JOKES.map((_,i)=>i);for(let i=deck.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[deck[i],deck[k]]=[deck[k],deck[i]]}if(deck.at(-1)===last)deck.reverse()}const t=JOKES[last=deck.pop()];if(!no||!RUDE.has(t))return t}}
/** These were already on screen (the boot screen's first ten): deal them last. */
export function seen(list){pick();deck.push(last);const s=new Set(list);deck.sort((a,b)=>s.has(JOKES[b])-s.has(JOKES[a]))}

/** Write a joke into its box (the parent of p, any size) so that it fills it: the lines come out even, a sentence that ends likes to end its line, and the letters are the biggest that fit. The size p has in the style sheet is the smallest it ever gets.
 *  Letters are measured once per joke, on a canvas; nothing is measured per picture. tools/boot/build.mjs copies this very function into the page, so it uses nothing from outside. */
export function fill(p,text){
 text=p._joke=text||p._joke||p.textContent;p.style.fontSize=p.style.lineHeight='';const s=getComputedStyle(p),W=p.parentNode.clientWidth,H=p.parentNode.clientHeight,min=parseFloat(s.fontSize);if(!W||!H)return;
 const g=(self.__pen||=document.createElement('canvas').getContext('2d'));g.font=s.fontWeight+' 100px '+s.fontFamily;const w=text.split(' '),n=w.length,at=[0];for(let i=0;i<n;i++)at.push(at[i]+g.measureText(w[i]+' ').width);
 const sp=g.measureText(' ').width,len=(a,b)=>at[b]-at[a]-sp;let best=null;
 for(let k=1;k<=Math.min(n,8);k++){
  // the narrowest these words get on k lines
  let m=at.map((_,i)=>i?len(0,i):0);for(let l=2;l<=k;l++)m=m.map((_,i)=>{let v=1e9;for(let j=l-1;j<i;j++)v=Math.min(v,Math.max(m[j],len(j,i)));return v});
  const size=x=>Math.min(W/x,H/k/1.06*.01),f=size(m[n]);
  // of all ways that stay about as narrow, the most even one; ends of sentences and commas are good places to breathe
  const wide=Math.max(m[n]*1.03,Math.min(W/f,m[n]*1.12));let c=at.map((_,i)=>i?1e9:0);const from=[];
  for(let l=1;l<=k;l++){const was=c,b=from[l]=[];c=at.map((_,i)=>{let v=1e9;for(let j=l-1;j<i;j++){const x=len(j,i);if(x>wide||was[j]>1e8)continue;const e=w[i-1],q=was[j]+(1-x/wide)**2-(i<n?/[.?!:]$/.test(e)?.1:/,$/.test(e)?.04:0:0);if(q<v){v=q;b[i]=j}}return v})}
  if(c[n]>1e8)continue;const L=[];for(let l=k,i=n;l>0;l--){const j=from[l][i];L.unshift([j,i]);i=j}
  const x=Math.max(...L.map(([a,b])=>len(a,b))),real=size(x),bare=Math.max(W-x*real,H-Math.min(1.24*real*100*k,H)),good=real*(1-.6*bare/W);if(!best||good>best.good)best={f:real,k,L,good}}   // big letters, but not at the price of an empty strip beside them
 const px=Math.max(min,best.f*100*.985);p.textContent=best.L.map(([a,b])=>w.slice(a,b).join(' ')).join('\n');p.style.fontSize=px.toFixed(1)+'px';p.style.lineHeight=Math.min(1.24,H/best.k/px).toFixed(3)}
