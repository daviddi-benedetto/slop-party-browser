// The modes you can pick in the menu. A mode with a `file` runs its own rules: match.js seats the people, then hands over to that module
// (export start(o,ctx), step(dt), ko(e), clear(), and optionally over(), table(); what ctx can do is written above contextOf in match.js).
//   night: the map is built under the night sky (zombies/night.js), always fresh · maps: maps that only this mode offers · mapDefault: picked when you choose the mode
//   target: kills to win, 0 = endless, null = this mode has no such thing · follow: until a person picks a number, the target follows the number of rivals (targetFor) · bots: [fewest for one person, most] · countdown:false = no 3-2-1, you are simply there
//   race: a mode with its own file that is still everybody for themselves to a goal: match.js brings the news, the returning rivals and the ending of Chaos · words: other words for a number of `target` · goal: what stands beside that number in the menu · net: can be played online (js/net/room.js)
//   opening: everybody takes one card before 3-2-1 (match.js, choosing; not online yet). Written and measured, switched off: the owner decides, because it changes the rhythm of every match
export const MODES=[
 {id:'practice',name:'Playground',icon:'target',line:'Every weapon, every card. Nobody gets hurt.',target:[0,5,10,15,20,30,50],targetDefault:0,bots:[0,7],botsDefault:5,countdown:false},
 {id:'rounds',name:'Chaos',icon:'crown',line:'Get knocked out, pick a card, come back worse.',target:[0,5,10,15,20,30,50],targetDefault:20,follow:true,bots:[1,7],botsDefault:5,opening:false,net:true},
 {id:'gungame',name:'Gun Game',icon:'target',line:'Every knockout hands you the next gun. Last one wins.',target:[10,15,20,99],words:{99:'All'},goal:'Guns',targetDefault:99,bots:[1,7],botsDefault:5,file:'./gungame.js',race:true,net:true},
 {id:'zombies',name:'Zombies',icon:'skull',line:'They keep coming. Hold out together.',target:null,targetDefault:0,bots:[0,3],botsDefault:2,file:'./zombies/index.js',night:true,maps:['SlopPalace'],mapDefault:'SlopPalace',cards:true}];
export const modeOf=id=>MODES.find(m=>m.id===id)||MODES[1];
/** A race between toys: the strip on top, leaders, last points. */
export const isRace=id=>id==='rounds'||!!modeOf(id).race;
/** The words for a kills-to-win number: 0 is endless. m = the mode, some have words of their own. */
export const targetWord=(n,m)=>m?.words?.[n]||(n>0?String(n):'∞');
/** Kills to win that make a match of three to five minutes (three rivals to 10 were over in 1:55). n = how many rivals each toy has (everybody but one). */
export const targetFor=n=>n<3?10:n<6?20:30;
