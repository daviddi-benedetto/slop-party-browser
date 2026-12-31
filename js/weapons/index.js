// Every weapon, loaded once at startup. A broken or missing file only removes that weapon.
export const WEAPON_IDS=['PewPistol','BananaBlaster','PopcornSMG','StaticCling','ThrowingKnives','PlasmaRifle','GumballCannon','Flamethrower','Twins','Magnum','Tripler','PumpShotgun','SweetSlice','NosyNeighbour','Minigun','Sticky','FlyingSaucers','Spear','Cluster','AssaultRifle','PirateCannon','CourtOrder','RocketLauncher','Smoothie','FrostStaff','FlameStaff','StormStaff','Vortex'];
import {canvasTex} from '../kit.js';import {lend} from '../surfaces.js';import {PHONE} from '../util.js';
export const WEAPONS={};
/** The guns' painted pictures: 37 MB of canvases the page held although the card had them. Now main.js puts them away with the walls (surfaces.js, lend). Not on phones: they take everything off the card between matches and would paint anew each time. */
const thrifty=(w,h,draw,o)=>{const t=canvasTex(w,h,draw,o);if(w*h>=65536)lend([t],()=>[canvasTex(w,h,draw,o)],true);return t};let kit2=null;
const saving=d=>{if(PHONE||!d.build)return;const b=d.build;d.build=function(k,...a){return b.call(this,k&&(kit2||={...k,canvasTex:thrifty}),...a)}};
export async function loadWeapons(){const r=await Promise.all(WEAPON_IDS.map(id=>import(`./${id}.js`).then(m=>m.default).catch(e=>(console.warn('weapon '+id,e.message),null))));r.forEach((d,i)=>{if(d){WEAPONS[WEAPON_IDS[i]]=d;saving(d)}});return WEAPONS}
export const TIERS=[{name:'Basic',c:'#8d97a5'},{name:'Rare',c:'#3a98e8'},{name:'Epic',c:'#a85cda'},{name:'Ultimate',c:'#ff8a2b'},{name:'Magical',c:'#ff5fa8'}];
