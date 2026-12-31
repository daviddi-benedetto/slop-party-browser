// The workshop next door: {id, look, team} in, a finished toy out (moved, not copied). The page never waits for the clay. {sheet:1} = the cloth sheet, once.
import {forge,loads,sheetData} from './forge.js';import {lost} from './cast.js';if(lost.length)throw new Error('files did not come: '+lost.join(' '));
onmessage=e=>{const{id,look,team,sheet}=e.data;try{if(sheet){const d=sheetData();postMessage({id,o:d});return}const o=forge(look,team);postMessage({id,o},loads(o))}catch(x){postMessage({id,err:String(x?.stack||x).slice(0,400)})}};
postMessage({up:1});
