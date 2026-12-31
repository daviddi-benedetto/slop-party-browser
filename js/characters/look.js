// What a toy can look like: a race (human or one of eight animals), every slot and choice for it, ready-made toys, random ones, and a cleaner for saved looks. No three.js here.
// The normal face is calm: big clear eyes, a small smile, soft brows. Loud faces are there to be chosen: the dice never gives them to people.
// Never change or drop an id: saved looks hold them. OPTIONS = the slots of a human (race first); for any look ask slotsFor(look): it knows which slots and items this race has.
import {rng} from '../util.js';
const o=(id,name)=>({id,name}),c=(id,name,hex)=>({id,name,hex});
/** Who somebody is when nothing happens (look.temper): how the face rests, blinks and looks around (SOUL in toy/face.js), how they stand, walk, win and fall (game/puppet.js), and how they take new clothes (ui/customize.js). joke = one line for the menu. No temper in an old look = sunny. */
export const TEMPERS={sunny:{name:'Sunny side up',joke:'Waves at ducks. The ducks wave back.'},grumpy:{name:'Before coffee',joke:'It is always before coffee.'},shy:{name:'Behind the curtain',joke:'Says sorry to doors.'},
 cocky:{name:'Told you so',joke:'Signs autographs nobody asked for.'},sleepy:{name:'Five more minutes',joke:'Has been getting up since Tuesday.'},posh:{name:'Pinky up',joke:'Irons socks. Other people\'s socks.'}};
/** These four do not hop when they get something new (js/ui/stage.js TAKES). */
export const STILLISH=new Set(['grumpy','shy','sleepy','posh']);
/** Slots in the order a menu should show them. kind 'pick' = shapes, 'color' = swatches (id is stored, hex is the paint). `for` = the slot a colour belongs to,
 `group` = tab, `none` = ids that mean "nothing". The top (and the hat's band) is always dyed in the team colour, so there is no colour for it. */
export const OPTIONS=[
 {slot:'race',name:'Species',group:'Body',kind:'pick',items:[o('human','Human'),o('bear','Bear'),o('cat','Cat'),o('bunny','Bunny'),o('fox','Fox'),o('panda','Panda'),o('frog','Frog'),o('duck','Duck'),o('croc','Crocodile'),o('dog','Dog')]},
 {slot:'build',name:'Body',group:'Body',kind:'pick',items:[o('slim','Slim'),o('regular','Regular'),o('round','Round'),o('chunky','Chunky'),o('pear','Pear'),o('buff','Buff'),o('tiny','Tiny')]},
 {slot:'skin',name:'Skin',group:'Body',kind:'color',items:[c('porcelain','Porcelain',0xffd8c2),c('rose','Rose',0xf9c2a2),c('peach','Peach',0xefae82),c('sand','Sand',0xe3a673),c('honey','Honey',0xcf8d57),c('almond','Almond',0xb97642),c('chestnut','Chestnut',0xa66740),c('cocoa','Cocoa',0x935838),c('umber','Umber',0x7a4a31),c('ebony','Ebony',0x633c29)]},
 {slot:'temper',name:'Character',group:'Face',kind:'pick',items:Object.keys(TEMPERS).map(k=>o(k,TEMPERS[k].name))},
 {slot:'head',name:'Head',group:'Face',kind:'pick',items:[o('round','Round'),o('egg','Egg'),o('square','Square'),o('wide','Wide'),o('long','Long'),o('pear','Jowly')]},
 {slot:'face',name:'Mood',group:'Face',kind:'pick',items:[o('smile','Natural'),o('grin','Big grin'),o('smirk','Smirk'),o('tongue','Tongue out'),o('gap','Gap tooth'),o('grumpy','Grumpy'),o('shocked','Shocked'),o('kissy','Kissy'),o('gritted','Gritted'),o('bored','Not impressed'),o('goofy','Goofy'),o('buck','Buck teeth')]},
 {slot:'eyes',name:'Eyes',group:'Face',kind:'pick',items:[o('big','Big'),o('dot','Dots'),o('sleepy','Sleepy'),o('wide','Wide awake'),o('sharp','Sharp'),o('lashes','Lashes'),o('crossed','Crossed')]},
 {slot:'eyeColor',name:'Eye colour',group:'Face',kind:'color',for:'eyes',items:[c('brown','Brown',0x7a4a24),c('dark','Dark',0x2a1a12),c('hazel','Hazel',0x9a7a34),c('green','Green',0x3f9a56),c('blue','Blue',0x3f8fe0),c('grey','Grey',0x8a9aa8),c('violet','Violet',0x8a62d8),c('amber','Amber',0xd98a1c)]},
 {slot:'brows',name:'Brows',group:'Face',kind:'pick',none:['none'],items:[o('soft','Soft'),o('thick','Thick'),o('thin','Thin'),o('angry','Angry'),o('worried','Worried'),o('raised','One up'),o('mono','Just one'),o('none','None')]},
 {slot:'nose',name:'Nose',group:'Face',kind:'pick',items:[o('button','Button'),o('potato','Potato'),o('long','Long'),o('wide','Wide'),o('pointy','Pointy')]},
 {slot:'cheeks',name:'Cheeks',group:'Face',kind:'pick',none:['none'],items:[o('none','None'),o('blush','Blush'),o('freckles','Freckles'),o('plaster','Plaster'),o('mole','Beauty spot')]},
 {slot:'beard',name:'Facial hair',group:'Face',kind:'pick',none:['none'],items:[o('none','None'),o('stache','Moustache'),o('handlebar','Handlebar'),o('walrus','Walrus'),o('goatee','Goatee'),o('short','Short beard'),o('full','Full beard'),o('wizard','Wizard'),o('chops','Mutton chops'),o('soul','Chin tuft')]},
 {slot:'hair',name:'Hair',group:'Hair',kind:'pick',none:['bald'],items:[o('bald','Bald'),o('buzz','Buzz cut'),o('crop','Short crop'),o('quiff','Quiff'),o('side','Side part'),o('curls','Curls'),o('afro','Afro'),o('puffs','Afro puffs'),o('spikes','Spikes'),o('mohawk','Mohawk'),o('bob','Bob'),o('long','Long'),o('ponytail','Ponytail'),o('pigtails','Pigtails'),o('braids','Braids'),o('bun','Top knot'),o('spacebuns','Space buns'),o('locs','Locs'),o('mullet','Mullet'),o('comb','Comb-over')]},
 {slot:'hairColor',name:'Hair colour',group:'Hair',kind:'color',for:'hair',items:[c('black','Black',0x1f1a1c),c('espresso','Espresso',0x3b2318),c('brown','Brown',0x6b3f22),c('chestnut','Chestnut',0x8f4a22),c('ginger','Ginger',0xd8692a),c('honey','Honey',0xc98f3c),c('blonde','Blonde',0xf0c766),c('silver','Silver',0xb9bfc8),c('white','White',0xf6f0e6),c('cherry','Cherry',0xc8283c),c('bubblegum','Bubblegum',0xff86b8),c('lilac','Lilac',0xa983e8),c('ocean','Ocean',0x2f7fd0),c('mint','Mint',0x4fc9a2),c('slime','Slime',0x92cc36)]},
 {slot:'hat',name:'Hat',group:'Wear',kind:'pick',none:['none'],items:[o('none','None'),o('cap','Cap'),o('capback','Backwards cap'),o('beanie','Bobble hat'),o('bucket','Bucket hat'),o('cowboy','Cowboy'),o('tophat','Top hat'),o('crown','Crown'),o('chef','Chef'),o('viking','Viking'),o('pirate','Pirate'),o('wizard','Wizard'),o('hardhat','Hard hat'),o('party','Party hat'),o('propeller','Propeller'),o('halo','Halo'),o('horns','Little horns'),o('headphones','Headphones'),o('flower','Flower'),o('duck','Bath duck')]},
 {slot:'hatColor',name:'Hat colour',group:'Wear',kind:'color',for:'hat',items:dyes()},
 {slot:'glasses',name:'Glasses',group:'Wear',kind:'pick',none:['none'],items:[o('none','None'),o('round','Round'),o('square','Square'),o('shades','Shades'),o('aviator','Aviators'),o('star','Stars'),o('heart','Hearts'),o('goggles','Goggles'),o('monocle','Monocle'),o('patch','Eye patch'),o('threed','3D')]},
 {slot:'top',name:'Top',group:'Wear',kind:'pick',items:[o('tee','T-shirt'),o('stripes','Striped tee'),o('hoodie','Hoodie'),o('jumper','Knit jumper'),o('suit','Suit'),o('puffer','Puffer jacket'),o('overalls','Dungarees'),o('vest','Tank top'),o('hawaii','Holiday shirt'),o('varsity','Varsity jacket'),o('robe','Bath robe'),o('armor','Toy armour'),o('polo','Polo')]},
 {slot:'bottom',name:'Bottoms',group:'Wear',kind:'pick',items:[o('jeans','Jeans'),o('shorts','Shorts'),o('joggers','Joggers'),o('cargo','Cargo'),o('skirt','Skirt'),o('kilt','Kilt'),o('pants','Just pants'),o('tutu','Tutu'),o('smart','Smart')]},
 {slot:'bottomColor',name:'Bottoms colour',group:'Wear',kind:'color',for:'bottom',items:dyes()},
 {slot:'shoes',name:'Shoes',group:'Wear',kind:'pick',none:['none'],items:[o('sneakers','Sneakers'),o('hightops','High tops'),o('boots','Boots'),o('wellies','Wellies'),o('slippers','Bunny slippers'),o('sandals','Socks and sandals'),o('smart','Smart shoes'),o('none','Barefoot')]},
 {slot:'shoeColor',name:'Shoe colour',group:'Wear',kind:'color',for:'shoes',items:dyes()},
 {slot:'extra',name:'Extra',group:'Wear',kind:'pick',none:['none'],items:[o('none','None'),o('earrings','Hoops'),o('tie','Tie'),o('bowtie','Bow tie'),o('scarf','Scarf'),o('chain','Gold chain'),o('medal','Medal'),o('backpack','Backpack'),o('cape','Cape'),o('whistle','Whistle')]},
];
function dyes(){return[c('cream','Cream',0xfff1d6),c('white','White',0xf6f6f4),c('charcoal','Charcoal',0x3a4050),c('denim','Denim',0x3d6496),c('navy','Navy',0x24407a),c('sky','Sky',0x5fb8f2),c('teal','Teal',0x1fa596),c('forest','Forest',0x2f7a4c),c('lime','Lime',0x98cf3e),c('mustard','Mustard',0xe8ab2c),c('orange','Orange',0xf5852c),c('red','Red',0xdc4438),c('wine','Wine',0x8a2d3e),c('pink','Pink',0xf98bb8),c('violet','Violet',0x7f5bd6),c('tan','Tan',0xc79a64),c('brown','Brown',0x7a4a2c)]}
// ---- animals ---------------------------------------------------------------------------------------------------------
/** Every fur (or skin) there is: [name, paint]. Each race lists its natural ones first, then come the toy colours, the same for all. */
const FUR={brown:['Honey brown',0xa8683a],cocoa:['Cocoa',0x85512f],cinnamon:['Cinnamon',0xc0692f],honey:['Honey',0xe8c08a],polar:['Polar',0xf3ebdc],coal:['Charcoal',0x545a6a],grey:['Grey',0x8f929c],smoke:['Smoke',0x6a728a],silver:['Silver',0xbcc2cc],snow:['Snow',0xfbf8f2],cream:['Cream',0xfff0cf],sand:['Sand',0xdcb27e],ginger:['Ginger',0xf0862c],rust:['Rust',0xd95f22],tabby:['Tabby',0x9a7452],fawn:['Fawn',0xcfa277],dusk:['Dusty pink',0xe2a79c],
 leaf:['Leaf',0x86c440],pond:['Pond',0x4f9a4a],moss:['Moss',0x6f8a3c],toad:['Toad',0x9a7e4c],lime:['Lime',0xb4dc4a],butter:['Butter',0xffe9a8],sun:['Bath yellow',0xffcf3a],mallard:['Mallard',0x2f7d60],chocolate:['Chocolate',0x6a4430],swamp:['Swamp',0x55a045],olive:['Olive',0x7d8440],orange:['Orange',0xff8a2b],
 coral:['Coral',0xff7f6a],bubblegum:['Bubblegum',0xff9cc4],lilac:['Lilac',0xb79af0],sky:['Sky',0x7cc4f5],ocean:['Ocean',0x2f7fd0],mint:['Mint',0x8fdcc0],lemon:['Lemon',0xffe26a]},TOY='coral,bubblegum,lilac,sky,ocean,mint,lemon',furs=l=>[...new Set((l+','+TOY).split(','))].map(id=>c(id,...FUR[id])),list=t=>t.split(',').map(p=>o(...p.split(':')));
// the same four words everywhere, so a head builder can count on the ids
const MARK={none:'Plain',belly:'Muzzle and belly',socks:'Socks',mask:'Mask',stripes:'Stripes',spots:'Spots',patch:'One eye'};
/** What each race adds or changes. char = its old file name; look = what it wears and how it looks by default (on top of WILD); drop = slots it does not have. ids of ears, muzzle and tail are what people/animals/<race>.js must build. */
export const RACES={human:{name:'Human',char:'Person'},
 bear:{name:'Bear',char:'Bear',coats:furs('brown,cocoa,cinnamon,honey,polar,coal,grey'),coats2:furs('honey,cream,polar,cocoa,coal,snow'),ears:list('round:Round,small:Small,floppy:Floppy'),muzzle:list('big:Big,short:Short,long:Long'),tails:list('none:None,stub:Stub,puff:Big puff'),look:{temper:'sunny',name:'Kenneth',coat:'brown',coat2:'honey',marks:'belly',ears:'round',muzzle:'big',tail:'stub',build:'round',brows:'soft',hair:'tuft',top:'jumper',bottom:'jeans',bottomColor:'denim',shoes:'none',extra:'scarf'}},
 cat:{name:'Cat',char:'Cat',coats:furs('ginger,cream,tabby,smoke,coal,snow,silver'),coats2:furs('cream,snow,ginger,rust,coal,cocoa'),ears:list('pointy:Pointy,round:Folded,tufted:Tufted'),muzzle:list('small:Small,puffy:Puffy cheeks,flat:Flat'),tails:list('none:None,hook:Question mark,long:Long,fluffy:Fluffy'),look:{temper:'cocky',name:'Linda',coat:'ginger',coat2:'cream',marks:'stripes',ears:'pointy',muzzle:'small',tail:'hook',build:'regular',top:'hoodie',bottom:'joggers',bottomColor:'charcoal',shoes:'none',eyeColor:'green',extra:'backpack'}},
 bunny:{name:'Bunny',char:'Bunny',coats:furs('snow,fawn,grey,cocoa,coal,cream,dusk'),coats2:furs('snow,cream,dusk,fawn,cocoa'),ears:list('up:Straight up,lop:Lop ears,bent:One bent'),muzzle:list('small:Small,buck:Buck teeth,puffy:Puffy cheeks'),tails:list('none:None,puff:Cotton ball,long:Small and long'),look:{temper:'shy',name:'Trevor',hat:'flower',hatColor:'mustard',cheeks:'blush',coat:'snow',coat2:'dusk',marks:'none',ears:'up',muzzle:'buck',tail:'puff',build:'slim',top:'overalls',bottom:'jeans',bottomColor:'denim',shoes:'none',eyeColor:'brown'}},
 fox:{name:'Fox',char:'Fox',coats:furs('rust,ginger,silver,coal,snow,fawn'),coats2:furs('cream,snow,coal,cocoa'),ears:list('pointy:Pointy,big:Desert ears,small:Small'),muzzle:list('long:Long,short:Short,sly:Turned up'),tails:list('none:None,bushy:Bushy,curl:Curled'),look:{temper:'posh',name:'Denise',coat:'rust',coat2:'cream',marks:'belly',ears:'pointy',muzzle:'long',tail:'bushy',build:'slim',top:'varsity',bottom:'skirt',bottomColor:'navy',shoes:'hightops',shoeColor:'cream',eyeColor:'amber'}},
 panda:{name:'Panda',char:'Panda',coats:furs('snow,cream,cinnamon,silver'),coats2:furs('coal,cocoa,smoke,rust').map(i=>i.id==='coal'?{...i,hex:0x35313a}:i)/* black eye patches on light fur: that is what a panda is */,ears:list('round:Round,small:Small,big:Big'),muzzle:list('short:Short,big:Big,flat:Flat'),tails:list('none:None,stub:Stub,ringed:Ringed'),look:{temper:'sleepy',name:'Howard',hair:'tuft',cheeks:'blush',eyeColor:'brown',coat:'snow',coat2:'coal',marks:'mask',ears:'round',muzzle:'short',tail:'stub',build:'chunky',top:'robe',bottom:'joggers',bottomColor:'charcoal',shoes:'slippers',shoeColor:'mustard'}},
 frog:{name:'Frog',char:'Frog',skin:true,drop:['nose'],coats:furs('leaf,pond,moss,toad,lime'),coats2:furs('butter,cream,lime,orange'),ears:list('eyes:Eyes on top,high:Eyes up high,low:Eyes low down'),muzzle:list('wide:Wide,round:Round,pout:Pout'),tails:list('none:None,tadpole:Tadpole'),look:{temper:'grumpy',name:'Barbara',hat:'flower',hatColor:'pink',shoeColor:'pink',cheeks:'blush',coat:'leaf',coat2:'butter',marks:'belly',ears:'eyes',muzzle:'wide',tail:'none',build:'tiny',top:'puffer',bottom:'shorts',bottomColor:'cream',shoes:'wellies',eyeColor:'amber'}},
 duck:{name:'Duck',char:'Duck',drop:['nose','beard'],coats:furs('sun,snow,mallard,butter,sand'),coats2:furs('orange,sun,honey')/* a duck is smooth all over: a dark one with a pale bill looked like a person with painted lips. So no dark brown, no black, and bills are orange or yellow */,ears:list('tuft:Tuft,curl:Curl,crest:Crest'),muzzle:list('flat:Flat bill,round:Round bill,long:Long bill'),tails:list('none:None,up:Turned up,fan:Fan'),look:{temper:'sunny',name:'Soggy Doug',glasses:'goggles',cheeks:'blush',coat:'sun',coat2:'orange',marks:'none',ears:'tuft',muzzle:'flat',tail:'up',build:'pear',top:'stripes',bottom:'shorts',bottomColor:'white',shoes:'none'}},
 croc:{name:'Crocodile',char:'Croc',skin:true,drop:['nose','beard'],coats:furs('swamp,pond,olive,toad,smoke'),coats2:furs('butter,cream,lime,olive'),ears:list('bumps:Bumps,crest:Crest,spikes:Soft spikes'),muzzle:list('long:Long,short:Short,wide:Wide'),tails:list('none:None,thick:Thick,short:Short'),look:{temper:'shy',name:'Keith',coat:'swamp',coat2:'butter',marks:'belly',ears:'crest',muzzle:'long',tail:'thick',build:'buff',top:'vest',bottom:'tutu',bottomColor:'pink',shoes:'none',eyeColor:'amber'}},
 dog:{name:'Dog',char:'Dog',coats:furs('sand,brown,snow,cocoa,coal,grey,fawn,rust'),coats2:furs('snow,cream,cocoa,coal,rust,honey'),ears:list('floppy:Floppy,pointy:Pointy,button:Folded over'),muzzle:list('long:Long,short:Short,jowls:Droopy'),tails:list('none:None,wag:Up and wagging,curl:Curled,stub:Stub'),look:{temper:'sunny',name:'Geoff',coat:'sand',coat2:'snow',marks:'belly',ears:'floppy',muzzle:'long',tail:'wag',build:'regular',face:'tongue',top:'polo',bottom:'shorts',bottomColor:'navy',shoes:'none',eyeColor:'brown',extra:'medal'}}};
export const RACE_IDS=Object.keys(RACES);
/** Items that only animals have, in front of the human ones. */
const WILD_ITEMS={eyes:[o('plush','Glossy')],hair:[o('bald','None'),o('tuft','Tuft'),o('fluff','Fluffy fringe'),o('flick','Cowlick')],hairColor:[c('coat','Like the fur',0xa8683a),c('coat2','Second colour',0xe8c08a)],nose:[o('button','Button'),o('potato','Big'),o('wide','Wide'),o('pointy','Small'),o('long','Heart')]},WILD_NAMES={hair:'Tuft',hairColor:'Tuft colour',beard:'Fluff',eyes:'Eyes',nose:'Nose',skin:'Skin'};
const animalSlots=new Map();
/** The slots of a race. Skin gives way to coat, coat2 and marks; ears, muzzle and tail come in; the rest is the human wardrobe. */
function slotsOf(race){let L=animalSlots.get(race);if(L)return L;const R=RACES[race];if(!R?.coats){animalSlots.set(race,OPTIONS);return OPTIONS}const hide=R.skin?'Skin':'Fur',feet=race==='duck'||race==='frog'?'Webbed feet':'Paws';
 L=[];for(const s of OPTIONS){if(s.slot==='skin'){L.push({slot:'coat',name:hide,group:'Body',kind:'color',items:R.coats},{slot:'coat2',name:'Second colour',group:'Body',kind:'color',items:R.coats2},{slot:'marks',name:'Markings',group:'Body',kind:'pick',none:['none'],items:Object.entries(MARK).map(m=>o(...m))},{slot:'tail',name:'Tail',group:'Body',kind:'pick',none:['none'],items:R.tails});continue}
  if(s.slot==='head'){L.push({slot:'ears',name:race==='frog'?'Eye place':race==='duck'?'Crest':race==='croc'?'Brow ridge':'Ears',group:'Face',kind:'pick',items:R.ears},{slot:'muzzle',name:race==='duck'?'Bill':'Muzzle',group:'Face',kind:'pick',items:R.muzzle});continue}
  if(R.drop?.includes(s.slot))continue;let items=s.items;const W=WILD_ITEMS[s.slot];if(W)items=s.slot==='nose'?W:[...W,...items.filter(i=>!W.some(w=>w.id===i.id))];if(s.slot==='shoes')items=[o('none',feet),...items.filter(i=>i.id!=='none')];L.push({...s,name:WILD_NAMES[s.slot]||s.name,items})}
 animalSlots.set(race,L);return L}
const raceOf=l=>RACE_IDS.includes(l?.race)?l.race:'human';
/** The slots and items that make sense for this look, in menu order, same shape as OPTIONS. */
export const slotsFor=look=>slotsOf(raceOf(look));
/** Which entry of G.chars builds this look: 'Person', 'Bear', … (Person builds every race as well). */
export const charOf=look=>RACES[raceOf(look)].char;
/** Every slot of every race by name (animal ones with the items of all races): for names and colours. */
export const SLOT=Object.fromEntries(OPTIONS.map(s=>[s.slot,s]));for(const r of RACE_IDS)for(const s of slotsOf(r))if(!SLOT[s.slot])SLOT[s.slot]={...s,items:[...s.items]};else if(['coat','coat2','ears','muzzle','tail'].includes(s.slot))for(const i of s.items)if(!SLOT[s.slot].items.some(x=>x.id===i.id))SLOT[s.slot].items.push(i);
/** The paint of a colour slot in a look: hexOf(look,'skin') -> 0xRRGGBB. An animal's 'skin' is its coat; hair can be 'coat' or 'coat2'.
 *  RULE, for every animal, however it was made (dice, rivals, menu, somebody online): nothing may look like a dark face with a pale mouth. Dark fur gets a second colour of its own family that is only a little lighter.
 *  Only grey cats and dogs with socks may be pale on dark: their white runs from the muzzle over the brow to the crown, the ears and the paws, so it is a coat and not a mouth (heads_a.js, blaze). A mallard keeps his orange or yellow bill. node js/characters/toy/try/coats.mjs counts it. */
export function hexOf(look,slot){const race=raceOf(look),wild=race!=='human';if(wild&&slot==='skin')slot='coat';if(wild&&slot==='hairColor'&&(look.hairColor==='coat'||look.hairColor==='coat2'))slot=look.hairColor;const paint=s=>{const L=(slotsOf(race).find(q=>q.slot===s)||SLOT[s]).items;return(L.find(i=>i.id===look?.[s])||SLOT[s].items.find(i=>i.id===look?.[s])||L[0]).hex},h=paint(slot);
 if(!wild||slot!=='coat2')return h;const a=paint('coat');return look.marks==='socks'&&(race==='cat'||race==='dog')&&(a&255)>=a>>16?h:muted(a,h,race)}
const luma=h=>((h>>16)*.3+(h>>8&255)*.59+(h&255)*.11)/255,blend=(a,b,t)=>{let r=0;for(const s of[16,8,0]){const x=a>>s&255,y=b>>s&255;r|=Math.round(x+(y-x)*t)<<s}return r};
/** The second colour b on the fur a: free on light fur, on dark fur at most a little lighter and of the same family. */
function muted(a,b,race){const A=luma(a),B=luma(b),cool=(a&255)>=a>>16;if(A>=(cool?.5:.46)||race==='duck'&&(b===FUR.orange[1]||b===FUR.sun[1]))return b;const room=cool?A<.4?.10:.16:.10+.3*Math.max(0,(A-.38)/.08);if(B<=A+room)return b;const up=(a>>16)>(a&255)+24?0xe8b888:0xdfe4ee;return blend(a,up,Math.min(1,room/(luma(up)-A)))}
export const DEFAULT_LOOK=Object.freeze({race:'human',name:'Sunny',temper:'sunny',build:'slim',skin:'honey',head:'round',face:'smile',eyes:'big',eyeColor:'brown',brows:'soft',nose:'button',cheeks:'none',beard:'none',hair:'quiff',hairColor:'espresso',hat:'none',hatColor:'mustard',glasses:'none',top:'tee',bottom:'cargo',bottomColor:'charcoal',shoes:'sneakers',shoeColor:'red',extra:'none'});
/** What every animal starts from. */
const WILD={eyes:'plush',eyeColor:'dark',brows:'none',nose:'button',cheeks:'none',beard:'none',hair:'bald',hairColor:'coat',face:'smile'},bases={};
/** The complete default look of a race. */
export const defaultOf=race=>bases[race]||=Object.freeze(race==='human'||!RACES[race]?DEFAULT_LOOK:{...DEFAULT_LOOK,...WILD,...RACES[race].look,race});
/** Any saved, old or broken object in, a complete valid look out (always a new object). No race = human. */
export function sanitize(l){const r={...defaultOf(raceOf(l))};if(!l||typeof l!=='object')return r;for(const s of slotsOf(r.race))if(s.items.some(i=>i.id===l[s.slot]))r[s.slot]=l[s.slot];if(SLOT.skin.items.some(i=>i.id===l.skin))r.skin=l.skin;if(SLOT.head.items.some(i=>i.id===l.head))r.head=l.head;if(!TEMPERS[l.temper])r.temper='sunny';if(typeof l.name==='string'&&l.name.trim())r.name=l.name.trim().slice(0,16);return r}
/** The same person as another race: clothes, hat, glasses, build, name, and a mood or character you chose stay, body and features become that race's own (its colours, its cheeks, its character). Use this when somebody picks a race. */
export function asRace(look,race){const l=sanitize(look);if(!RACE_IDS.includes(race)||l.race===race)return l;const d=defaultOf(race),r={...d,name:l.name};for(const k of['build','hat','hatColor','glasses','top','bottom','bottomColor','shoeColor','extra'])r[k]=l[k];r.shoes=race==='human'&&l.shoes==='none'?'sneakers':l.shoes;for(const k of['face','temper'])if(l[k]!==defaultOf(l.race)[k])r[k]=l[k];return sanitize(r)}
/** Short text that is the same for the same look: use it as a cache key. */
export const lookKey=l=>{l=sanitize(l);return RACE_IDS.indexOf(l.race)+slotsOf(l.race).map(s=>s.items.findIndex(i=>i.id===l[s.slot]).toString(36)).join('')};
const P=(name,l)=>Object.freeze(sanitize({...l,name}));
/* How an outfit is made here, ready-made or by dice. The team paints the top, so everything else has to go with eight colours: the bottoms are quiet (blue, dark, brown or cream), one more colour may
   sing and then hat and shoes share it, and there is ONE funny thing. Nobody wears the same as somebody else, and you know everybody by the outline alone. Every human has a face of their own too: head, eyes, nose and resting mouth differ, so take a look at all twelve in a row before you change one. Nobody has the temper of the one before or after. Faces are friendly and features gentle,
   in every skin: no loud mouth, no big nose, nothing that makes fun of how real people look. */
export const PRESETS=[
 // on holiday since 1998, socks in sandals
 P('Big Dave',{temper:'sleepy',build:'round',skin:'rose',head:'pear',eyes:'big',eyeColor:'blue',brows:'thick',nose:'wide',cheeks:'blush',beard:'walrus',hair:'comb',hairColor:'ginger',top:'hawaii',bottom:'shorts',bottomColor:'tan',shoes:'sandals',shoeColor:'brown'}),
 // the biggest hair in town and dungarees that have seen work
 P('Mama Jo',{temper:'sunny',build:'pear',skin:'cocoa',head:'pear',eyes:'lashes',eyeColor:'brown',brows:'soft',cheeks:'mole',hair:'afro',hairColor:'espresso',top:'hawaii',bottom:'jeans',bottomColor:'denim',shoes:'hightops',shoeColor:'cream',extra:'earrings'}),
 // a cloud of hair with a professor under it
 P('Professor Pip',{temper:'shy',build:'slim',skin:'porcelain',head:'long',eyes:'dot',eyeColor:'grey',brows:'raised',nose:'pointy',hair:'curls',hairColor:'white',glasses:'round',top:'suit',bottom:'smart',bottomColor:'brown',shoes:'smart',shoeColor:'brown',extra:'bowtie'}),
 // the coach; the plaster is from a paper cut
 P('Rocco',{temper:'grumpy',build:'buff',skin:'almond',head:'square',eyes:'big',eyeColor:'dark',brows:'thick',cheeks:'plaster',beard:'short',hair:'buzz',hairColor:'black',top:'vest',bottom:'joggers',bottomColor:'charcoal',shoes:'sneakers',shoeColor:'white',extra:'whistle'}),
 // heart glasses, basketball boots
 P('Granny Fizz',{temper:'cocky',build:'tiny',skin:'peach',head:'round',face:'tongue',eyes:'big',eyeColor:'blue',brows:'thin',cheeks:'blush',hair:'bun',hairColor:'lilac',glasses:'heart',top:'jumper',bottom:'skirt',bottomColor:'charcoal',shoes:'hightops',shoeColor:'pink'}),
 // the ship leaks, the captain smiles
 P('Captain Leaky',{temper:'sunny',build:'chunky',skin:'sand',head:'wide',eyes:'sharp',eyeColor:'green',brows:'thick',nose:'wide',beard:'full',hair:'long',hairColor:'brown',hat:'pirate',hatColor:'charcoal',glasses:'patch',top:'stripes',bottom:'cargo',bottomColor:'cream',shoes:'boots',shoeColor:'brown'}),
 // pink buns, pink boots, a coat like a cloud
 P('Zuri',{temper:'cocky',build:'slim',skin:'ebony',head:'egg',eyes:'lashes',eyeColor:'brown',brows:'raised',hair:'spacebuns',hairColor:'bubblegum',top:'puffer',bottom:'joggers',bottomColor:'charcoal',shoes:'hightops',shoeColor:'pink'}),
 // a gentleman down to the ankles, bunny slippers below
 P('Sir Nigel',{temper:'posh',build:'pear',skin:'rose',head:'long',eyes:'sleepy',eyeColor:'grey',brows:'soft',nose:'long',beard:'handlebar',hair:'side',hairColor:'silver',hat:'tophat',hatColor:'charcoal',top:'suit',bottom:'smart',bottomColor:'charcoal',shoes:'slippers',shoeColor:'pink'}),
 // came straight from the cinema
 P('Kenji',{temper:'sleepy',build:'regular',skin:'peach',head:'round',eyes:'big',eyeColor:'dark',brows:'soft',hair:'spikes',hairColor:'ocean',glasses:'threed',top:'varsity',bottom:'jeans',bottomColor:'navy',shoes:'hightops',shoeColor:'white'}),
 // the aunt who brings the kite
 P('Auntie Bo',{temper:'sunny',build:'round',skin:'umber',head:'round',eyes:'dot',eyeColor:'brown',brows:'soft',cheeks:'none',hair:'locs',hairColor:'black',hat:'propeller',hatColor:'mustard',top:'stripes',bottom:'skirt',bottomColor:'denim',shoes:'sneakers',shoeColor:'mustard'}),
 // a viking who knocks first, in cardboard
 P('Gunnar the Sorry',{temper:'shy',build:'buff',skin:'porcelain',head:'square',eyes:'wide',eyeColor:'blue',brows:'worried',cheeks:'freckles',beard:'wizard',hair:'braids',hairColor:'blonde',hat:'viking',hatColor:'mustard',top:'armor',bottom:'kilt',bottomColor:'brown',shoes:'boots',shoeColor:'tan'}),
 // the bath is over, the duck stays
 P('Bathtub Benny',{temper:'grumpy',build:'tiny',skin:'chestnut',head:'egg',eyes:'big',eyeColor:'brown',brows:'soft',cheeks:'none',hair:'crop',hairColor:'black',hat:'duck',hatColor:'mustard',top:'robe',bottom:'shorts',bottomColor:'white',shoes:'none'}),
 // two of every race: the classic one and a surprise
 P('Kenneth',{temper:'sunny',race:'bear'}),
 // dressed for a video call: all right down to the belly button
 P('Professor Paws',{temper:'posh',race:'bear',coat:'polar',coat2:'cream',ears:'small',muzzle:'short',build:'tiny',hair:'bald',brows:'soft',glasses:'round',top:'suit',bottom:'pants',bottomColor:'white',shoes:'none',extra:'bowtie'}),
 P('Linda',{temper:'cocky',race:'cat'}),
 // out in the rain for fish
 P('Skipper Doris',{temper:'grumpy',race:'cat',coat:'smoke',coat2:'snow',marks:'socks',ears:'tufted',tail:'fluffy',eyeColor:'amber',hat:'bucket',hatColor:'mustard',top:'stripes',bottom:'cargo',bottomColor:'navy',shoes:'wellies',shoeColor:'mustard',extra:'none'}),
 P('Trevor',{temper:'shy',race:'bunny'}),
 P('DJ Lop',{temper:'cocky',race:'bunny',coat:'fawn',coat2:'cream',marks:'belly',ears:'lop',muzzle:'puffy',build:'regular',cheeks:'none',hat:'headphones',hatColor:'white',glasses:'shades',top:'tee',bottom:'joggers',bottomColor:'charcoal',shoes:'hightops',shoeColor:'white',extra:'chain'}),
 P('Denise',{temper:'posh',race:'fox'}),
 // the law on its day off
 P('Sheriff Rust',{temper:'grumpy',race:'fox',coat:'silver',coat2:'snow',marks:'socks',ears:'big',tail:'curl',build:'regular',hat:'cowboy',hatColor:'brown',top:'hawaii',bottom:'jeans',bottomColor:'denim',shoes:'boots',shoeColor:'brown',extra:'medal'}),
 P('Howard',{temper:'sleepy',race:'panda'}),
 P('Chef Dumpling',{temper:'sunny',face:'grin',race:'panda',coat:'cream',coat2:'cocoa',ears:'small',muzzle:'big',build:'round',hair:'bald',hat:'chef',hatColor:'white',top:'overalls',bottom:'jeans',bottomColor:'cream',shoes:'none'}),
 P('Barbara',{temper:'grumpy',race:'frog'}),
 // king of the pond: a crown, a cape and a cardboard box
 P('Sir Ribbit',{temper:'posh',race:'frog',coat:'pond',coat2:'lime',marks:'spots',build:'pear',cheeks:'none',hat:'crown',hatColor:'mustard',top:'armor',bottom:'joggers',bottomColor:'cream',shoes:'boots',shoeColor:'brown',extra:'cape'}),
 P('Soggy Doug',{temper:'sunny',race:'duck'}),
 // the hat came with the ship
 P('Admiral Bill',{temper:'cocky',race:'duck',coat:'mallard',coat2:'orange',muzzle:'round',tail:'fan',build:'round',cheeks:'none',hat:'pirate',hatColor:'navy',glasses:'none',top:'suit',bottom:'smart',bottomColor:'cream',shoes:'none',extra:'medal'}),
 P('Keith',{temper:'shy',race:'croc'}),
 // a crocodile with a hairdo
 P('Granny Chomp',{temper:'grumpy',race:'croc',coat:'toad',coat2:'butter',marks:'spots',build:'tiny',tail:'short',cheeks:'blush',hair:'bun',hairColor:'silver',glasses:'round',top:'jumper',bottom:'skirt',bottomColor:'wine',shoes:'slippers',shoeColor:'pink'}),
 P('Geoff',{temper:'sunny',race:'dog'}),
 // has never found anything but the biscuits
 P('Detective Gravy',{temper:'sleepy',race:'dog',coat:'cocoa',coat2:'honey',marks:'socks',muzzle:'jowls',tail:'stub',build:'round',brows:'worried',hat:'bucket',hatColor:'brown',glasses:'monocle',top:'suit',bottom:'smart',bottomColor:'brown',shoes:'smart',shoeColor:'brown',extra:'tie'}),
];
/** One line about each of them, for a menu that wants to say something: STORY[name]. */
export const STORY={'Big Dave':'On holiday since 1998.',
 'Mama Jo':'Fixes everything. Sometimes twice.',
 'Professor Pip':'There is a pencil in that hair. And a sandwich.',
 'Rocco':'Hurt himself on a birthday card.',
 'Granny Fizz':'Too fast for the bus.',
 'Captain Leaky':'The ship leaks. The captain smiles.',
 'Zuri':'Never cold, never late, never sorry.',
 'Sir Nigel':'A gentleman down to the ankles.',
 'Kenji':'Came straight from the cinema.',
 'Auntie Bo':'Brings snacks for both teams.',
 'Gunnar the Sorry':'The only viking who knocks first.',
 'Bathtub Benny':'The bath is over. The duck stays.',
 'Kenneth':'Mended four times. Good as new.',
 'Professor Paws':'Dressed for a video call.',
 'Linda':'Has your lunch in her backpack.',
 'Skipper Doris':'Goes out in any rain, for fish.',
 'Trevor':'Planted the flower himself.',
 'DJ Lop':'Only knows one song. Plays it loud.',
 'Denise':'Top of the class in stealing.',
 'Sheriff Rust':'The law, on its day off.',
 'Howard':'Got up five minutes ago.',
 'Chef Dumpling':'Tastes everything. There is nothing left.',
 'Barbara':'Ready for rain since March.',
 'Sir Ribbit':'King of the pond. The box is real armour.',
 'Soggy Doug':'Lifeguard. Cannot swim.',
 'Admiral Bill':'The hat came with the ship.',
 'Keith':'Dances on Tuesdays. Do not ask.',
 'Granny Chomp':'Knits. Bites. Mostly knits.',
 'Geoff':'Won a medal for sitting.',
 'Detective Gravy':'Has never found anything but biscuits.'};
/** Names the dice gives. */
export const NAMES='Biscuit,Marge,Tito,Noodle,Priya,Gus,Wanda,Pickle,Otis,Dot,Bram,Mei,Waffle,Rufus,Tilly,Kofi,Peaches,Stan,Lupe,Moss,Greta,Bo,Hank,Yuki,Olive,Desmond,Fern,Paco,Nadia,Crumpet,Leroy,Beans,Ingrid,Sol,Mabel,Zeb,Amara,Chip,Dolores,Finn'.split(',');
/** Every name the game made up itself. A name that is not in here was typed by a person: keep it. */
export const DEALT=new Set([...NAMES,DEFAULT_LOOK.name,...PRESETS.map(p=>p.name),...RACE_IDS.map(r=>defaultOf(r).name)]);
// ---- the dice ----------------------------------------------------------------------------------------------------------
/** Outfits: top, bottoms, their colours, shoes, and the one funny (or fine) thing that may come with it. Every item of the wardrobe is in here somewhere. */
const FITS=[
 ['tee','jeans,shorts,cargo','denim,charcoal,navy,tan','sneakers,hightops','hat:cap,hat:capback,hat:headphones,glasses:shades,glasses:threed,extra:backpack,extra:chain'],
 ['tee','joggers,shorts','charcoal,navy,cream','sneakers','hat:propeller,hat:party,hat:horns,glasses:star,extra:cape'],
 ['stripes','cargo,shorts','cream,navy,charcoal','boots,sneakers','hat:pirate,hat:bucket,glasses:patch,extra:whistle'],
 ['stripes','skirt,shorts','denim,navy,charcoal','sneakers,sandals','hat:flower,glasses:heart,extra:backpack'],
 ['hoodie','joggers,jeans','charcoal,navy,denim','hightops,sneakers','hat:headphones,hat:horns,glasses:shades,glasses:square,extra:backpack,extra:chain'],
 ['jumper','jeans,skirt,shorts','denim,brown,charcoal,tan','boots,slippers,hightops','hat:beanie,glasses:round,glasses:square,extra:scarf'],
 ['suit','smart','charcoal,navy,brown,cream','smart','hat:tophat,glasses:monocle,extra:tie,extra:bowtie,extra:medal'],
 ['suit','pants,shorts','white,charcoal','slippers,smart','extra:tie,extra:bowtie,hat:halo'],
 ['puffer','joggers,jeans,shorts','charcoal,navy,denim,cream','boots,wellies,hightops','hat:beanie,hat:duck,glasses:goggles,extra:scarf'],
 ['overalls','jeans','denim,navy,brown,cream','boots,wellies,sneakers','hat:hardhat,hat:chef,hat:flower,hat:bucket,extra:earrings'],
 ['vest','shorts,joggers','charcoal,navy,white','sneakers,hightops','hat:capback,extra:whistle,extra:medal,glasses:goggles,extra:chain'],
 ['vest','tutu','pink,cream,lime','hightops,sneakers','hat:crown,hat:party,glasses:star'],
 ['hawaii','shorts,jeans','tan,cream,denim,white','sandals,sneakers','hat:bucket,hat:cowboy,hat:flower,glasses:aviator,glasses:shades'],
 ['varsity','jeans,skirt,joggers','navy,denim,charcoal','hightops,sneakers','hat:cap,hat:headphones,glasses:threed,glasses:square,extra:earrings'],
 ['robe','shorts,joggers,pants','white,cream,charcoal','slippers,sandals','hat:duck,hat:wizard,hat:crown,glasses:star'],
 ['armor','kilt,joggers,cargo','brown,charcoal,cream','boots','hat:viking,hat:crown,extra:cape'],
 ['polo','shorts,smart,cargo','navy,tan,cream,charcoal','sneakers,smart','hat:cap,glasses:aviator,glasses:round,extra:bowtie,extra:whistle,extra:medal']],
QUIET='white,cream,charcoal,brown'.split(','),LOUD='mustard,pink,teal,sky,red,lime,violet,orange'.split(',');
/** One outfit into a look: quiet bottoms, one colour for hat and shoes, at most one funny thing. of = the dice. */
function dress(l,R,of){const[top,bottom,dye,shoes,fun]=of(...FITS).map((t,i)=>i?t.split(','):t),c=R()<.5?of(...LOUD):of(...QUIET),smart=/smart|sandals/;Object.assign(l,{top,bottom:of(...bottom),bottomColor:of(...dye),shoes:of(...shoes),hat:'none',glasses:'none',extra:'none',hatColor:c,shoeColor:c});
 if(smart.test(l.shoes))l.shoeColor=l.bottomColor==='brown'||l.bottomColor==='tan'?'brown':'charcoal';if(R()<.78){const[slot,id]=of(...fun).split(':');l[slot]=id;if(slot==='hat'){if(/chef/.test(id))l.hatColor='white';if(/tophat|pirate|cowboy/.test(id))l.hatColor=l.shoeColor=of('charcoal','brown','navy');if(/crown|halo|duck|viking/.test(id))l.hatColor='mustard'}}return l}
/** The dice deal a character as well. Only the sunny and the cocky ones keep a mouth of their own, the others rest the way they are. */
function soul(l,of){l.temper=of('sunny','sunny','grumpy','shy','cocky','sleepy','posh');if(l.temper!=='sunny'&&l.temper!=='cocky'||l.face==='grumpy'||l.face==='bored')l.face='smile';if(l.temper==='sleepy'&&l.eyes==='sleepy')l.eyes=l.race==='human'?'big':'plush';return sanitize(l)}
/** A random toy that looks put together: an outfit, natural hair, a friendly face. Features never depend on the skin, and loud mouths, crossed eyes and the potato nose are left for you to choose. Same seed, same toy. race: an id, 'any' (dice), nothing = human. */
export function randomLook(seed=Math.random()*2**31|0,race){if(race==='any')race=RACE_IDS[rng(seed*48271+11|0)()*RACE_IDS.length|0];if(RACES[race]?.coats)return wildLook(seed,race);const R=rng(seed*2654435761|0),of=(...a)=>a[R()*a.length|0],l={race:'human'};R();
 dress(l,R,of);l.build=R()<.6?of('slim','slim','regular'):of('round','chunky','pear','buff','tiny');l.skin=of(...SLOT.skin.items).id;l.head=R()<.7?of('round','round','egg'):of('square','wide','long','pear');
 l.face=R()<.88?of('smile','smile','smile','smirk'):of('tongue','bored','grumpy');l.eyes=R()<.85?of('big','big','big','dot'):of('sleepy','lashes','wide','sharp');l.eyeColor=of('brown','brown','dark','hazel','blue','green','grey');l.brows=R()<.85?of('soft','soft','thin'):of('thick','raised','worried');
 l.nose=R()<.8?'button':of('wide','pointy','long');l.cheeks=R()<.6?'none':of('blush','blush','freckles','freckles','mole','plaster');l.beard=R()<.78?'none':of('stache','handlebar','walrus','goatee','short','short','full','chops','soul','wizard');
 const dark=hexOf(l,'skin')<0xc00000,natural=dark?['black','black','black','espresso','espresso','brown','silver']:['black','espresso','brown','brown','chestnut','ginger','honey','blonde','silver','white'];
 l.hair=l.beard!=='none'?of('buzz','crop','quiff','side','bald','comb','mohawk',dark?'locs':'long','curls'):dark?of('afro','puffs','locs','braids','curls','crop','buzz','spacebuns','bun','ponytail','quiff','bob','long'):of('quiff','side','crop','curls','spikes','bob','long','ponytail','pigtails','braids','bun','spacebuns','mullet','mohawk');
 l.hairColor=R()<.78?of(...natural):of('cherry','bubblegum','lilac','ocean','mint');if(l.beard==='wizard'){l.hairColor=of('white','silver');if(l.hat!=='none')l.hat='wizard'}if(l.beard==='full'||l.beard==='wizard'){if(l.extra!=='none'&&l.extra!=='backpack'&&l.extra!=='cape')l.extra='none'}l.name=NAMES[R()*NAMES.length|0];return soul(l,of)}
const lum=(l,s)=>{const h=hexOf(l,s);return(h>>16)*.3+(h>>8&255)*.59+(h&255)*.11};
/** A random animal: a natural coat nearly always, the markings its race is known by, bare paws mostly, and an outfit like everybody else. A toy colour goes with a pale belly. */
function wildLook(seed,race){const R=rng(seed*1597334677^race.length*7919|0),of=(...a)=>a[R()*a.length|0],L=Object.fromEntries(slotsOf(race).map(s=>[s.slot,s.items])),any=s=>L[s]?of(...L[s]).id:undefined,p=(q,a,b)=>R()<q?a():b(),l={race},own=RACES[race].look;R();const nat=s=>of(...L[s].slice(0,-7).map(i=>i.id)),toy=R()<.12;
 dress(l,R,of);if(R()<.62)l.shoes='none';l.build=p(.4,()=>own.build,()=>any('build'));for(const s of['ears','muzzle'])l[s]=any(s);l.nose=any('nose');
 l.coat=toy?of(...L.coat.slice(-7)).id:nat('coat');l.coat2=nat('coat2');const pale=L.coat2.slice(0,-7).filter(i=>lum({race,coat2:i.id},'coat2')>200);if(toy&&pale.length)l.coat2=of(...pale).id;if(hexOf(l,'coat')===hexOf(l,'coat2'))l.coat2=L.coat2.find(i=>i.hex!==hexOf(l,'coat')).id;l.marks=p(.6,()=>own.marks,()=>any('marks'));if(l.marks==='mask'&&race!=='panda'&&lum(l,'coat2')>lum(l,'coat'))l.marks=own.marks==='mask'?'none':own.marks/* a pale mask on a dark face is not a joke of ours */;
 if(race==='panda'&&R()<.92){l.marks='mask';if(l.coat==='cinnamon'||R()<.6&&!/snow|cream|silver/.test(l.coat))l.coat='snow';if(lum(l,'coat2')>lum(l,'coat')*.62)l.coat2='coal'}/* light fur, dark eyes: else it is just a bear */l.tail=p(.8,()=>own.tail,()=>of(...L.tail.filter(i=>i.id!=='none')).id);
 l.eyes=p(.9,()=>'plush',()=>of('big','dot','sleepy','wide'));l.eyeColor=p(.4,()=>'dark',()=>of('brown','hazel','green','blue','amber'));l.face=p(.85,()=>of('smile','smile','smirk','tongue'),()=>of('grin','gap','bored','grumpy','goofy'));l.brows=p(.75,()=>'none',()=>of('soft','thick','raised','worried'));l.beard=p(.95,()=>'none',()=>any('beard'));l.cheeks=p(.7,()=>'none',()=>of('blush','blush','freckles','plaster'));
 l.hair=p(.65,()=>'bald',()=>p(.85,()=>of('tuft','fluff','flick'),()=>of('mohawk','quiff','bun','curls','side')));l.hairColor=p(.75,()=>'coat',()=>any('hairColor'));l.name=NAMES[R()*NAMES.length|0];return soul(l,of)}
