// The post office of an online room. Two browsers cannot find each other by themselves, so before they talk directly they swap a few small letters over free public
// message services: several at once, because any of them may be asleep. The room code is the key: the services see random addresses and scrambled text, nothing else.
// Five letters are few enough that somebody patient could try them all, so the link carries ten more that nobody has to type. Every room has two doors, one per code; letters that came through the link's door can only be read with all fifteen.
// After that nothing of the game passes through here (link.js).
/** Letters nobody mixes up when a friend reads them out: no I, L, O, 0 and 1. */
export const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LONG=5,LINK=LONG+10;
/** Fifteen letters: the whole of it goes into the link, the first five are the code that people read to each other. */
export const newCode=()=>{const r=crypto.getRandomValues(new Uint32Array(LINK));return[...r].map(n=>LETTERS[n%LETTERS.length]).join('')};
/** The part of a code that is shown and typed. */
export const spoken=c=>c.slice(0,LONG);
/** What somebody typed (five letters) or pasted (also a whole link, fifteen) as a code, or '' while it is not one yet. */
export const readCode=s=>{s=String(s||'');const m=/[?&#]room=([A-Za-z0-9]+)/.exec(s);s=(m?m[1]:s).toUpperCase().replace(/[^A-Z0-9]/g,'');return(s.length===LONG||s.length===LINK)&&[...s].every(c=>LETTERS.includes(c))?s:''};
const POST=['mqtt+wss://broker.hivemq.com:8884/mqtt','mqtt+wss://broker.emqx.io:8084/mqtt','mqtt+wss://test.mosquitto.org:8081/mqtt',
 'nostr+wss://nos.lol','nostr+wss://relay.primal.net','nostr+wss://relay.snort.social','nostr+wss://nostr.bitcoiner.social','nostr+wss://relay.damus.io'];
/** ?wires=mqtt+ws://127.0.0.1:9001,nostr+ws://… : our own post office, for tests on this computer only. */
const offices=()=>{const q=new URLSearchParams(location.search).get('wires');return q&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?q.split(','):POST};
const enc=new TextEncoder,dec=new TextDecoder,hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''),sha=t=>crypto.subtle.digest('SHA-256',enc.encode(t));
const b64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

// ---------------------------------------------------------------- two kinds of post office
/** MQTT 3.1.1, the few words of it we need: hello, listen to one topic, send, still there. */
class Mqtt{
 constructor(url,topics,got){this.topics=topics;this.got=got;this.buf=new Uint8Array(0);const w=this.w=new WebSocket(url,'mqtt');w.binaryType='arraybuffer';
  w.onopen=()=>{const id=this.str('sp'+hex(crypto.getRandomValues(new Uint8Array(8))));this.put(0x10,[...this.str('MQTT'),4,2,0,60,...id])};w.onmessage=e=>this.eat(new Uint8Array(e.data));w.onclose=w.onerror=()=>this.end()}
 str(s){const b=enc.encode(s);return[b.length>>8,b.length&255,...b]}
 put(head,body){if(this.w.readyState!==1)return false;let n=body.length;const len=[];do{let b=n%128;n=n/128|0;if(n)b|=128;len.push(b)}while(n);const p=new Uint8Array(1+len.length+body.length);p[0]=head;p.set(len,1);p.set(body,1+len.length);this.w.send(p);return true}
 eat(d){let b=new Uint8Array(this.buf.length+d.length);b.set(this.buf);b.set(d,this.buf.length);
  for(;;){if(b.length<2)break;let n=0,i=1,m=1,x;do{if(i>=b.length||i>4){this.buf=b;return}x=b[i++];n+=(x&127)*m;m*=128}while(x&128);if(n>2e5){this.w.close();return}if(b.length<i+n)break;this.packet(b[0]>>4,b.subarray(i,i+n),b[0]&6);b=b.slice(i+n)}this.buf=b}
 packet(k,p,qos){if(k===2){if(p[1]!==0)return this.w.close();this.put(0x82,[0,1,...this.topics.flatMap(t=>[...this.str(t),0])]);this.ping=setInterval(()=>this.put(0xc0,[]),25000)}
  else if(k===9){this.ready=true;this.onready?.()}
  else if(k===3){const n=p[0]<<8|p[1],t=dec.decode(p.subarray(2,2+n));this.got(t,dec.decode(p.subarray(2+n+(qos?2:0))))}}
 send(topic,text){return this.ready&&this.put(0x30,[...this.str(topic),...enc.encode(text)])}
 end(){clearInterval(this.ping);if(this.dead)return;this.dead=true;this.ready=false;this.ongone?.()}
 close(){this.ongone=null;try{this.put(0xe0,[]);this.w.close()}catch{}this.end()}}
/** Nostr relays: every letter is a signed note of a kind that relays pass on but never keep. The signature is a new throw-away one per visit. */
const KIND=24817;let noble,pair;
class Nostr{
 constructor(url,topics,got){this.got=got;this.early=[];const w=this.w=new WebSocket(url);w.onopen=async()=>{try{noble||=await import('../../vendor/noble-secp256k1.js');pair||=noble.schnorr.keygen()}catch(e){return w.close()}
   if(w.readyState!==1)return;w.send(JSON.stringify(['REQ','r',{kinds:[KIND],'#x':topics,since:(Date.now()/1000|0)-60}]));this.ready=true;this.onready?.()};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m[0]==='EVENT'&&m[2]?.kind===KIND){const t=m[2].tags?.find(t=>t[0]==='x')?.[1];if(t&&typeof m[2].content==='string')this.got(t,m[2].content)}};w.onclose=w.onerror=()=>this.end()}
 send(topic,text){if(!this.ready)return false;(async()=>{const pub=hex(pair.publicKey),at=Date.now()/1000|0,tags=[['x',topic]],id=await sha(JSON.stringify([0,pub,at,KIND,tags,text])),sig=await noble.schnorr.signAsync(new Uint8Array(id),pair.secretKey);if(this.w.readyState===1)this.w.send(JSON.stringify(['EVENT',{id:hex(id),pubkey:pub,created_at:at,kind:KIND,tags,content:text,sig:hex(sig)}]))})().catch(()=>{});return true}
 end(){if(this.dead)return;this.dead=true;this.ready=false;this.ongone?.()}
 close(){this.ongone=null;try{this.w.close()}catch{}this.end()}}

// ---------------------------------------------------------------- one post box over all of them
/** new Wires(codes,box,got): opens the box called `box` behind the door of every code. got(letter,door) for every letter once. send(box,letter,door): to somebody else's box behind the same door (door = place in `codes`). */
export class Wires{
 constructor(codes,box,got){this.codes=codes;this.doors=[];this.box=box;this.gotIt=got;this.seen=new Set;this.out=[];this.lines=[];this.closed=false;this.start()}
 /** One door: the key its letters are scrambled with, and where they are left. */
 async door(code){const base=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('slop party room 1'),iterations:150000},base,512));
  const root=hex(bits.slice(32));return{key:await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),root,mine:await this.topic(root,this.box)}}
 async start(){try{this.doors=await Promise.all(this.codes.map(c=>this.door(c)));if(!this.closed)offices().forEach((u,i)=>this.line(u,i))}
  catch(e){this.broken=e;console.warn('wires',e.message)}}
 async topic(root,box){return'sp'+hex(await sha(root+box)).slice(0,38)}
 line(url,i,wait=1500){if(this.closed)return;const k=url.startsWith('nostr+'),at=performance.now();let L;try{L=new(k?Nostr:Mqtt)(url.replace(/^(nostr|mqtt)\+/,''),this.doors.map(d=>d.mine),(t,x)=>{const n=this.doors.findIndex(d=>d.mine===t);if(n>=0)this.read(x,n)})}catch(e){return}
  this.lines[i]=L;L.url=url;L.onready=()=>{for(const o of this.out)if(performance.now()-o.at<12000)L.send(o.topic,o.text)};
  L.ongone=()=>{if(performance.now()-at>60000)wait=1500;if(!this.closed)this.again=setTimeout(()=>this.line(url,i,Math.min(wait*2,60000)),wait*(.8+Math.random()*.4))}}   // a line that drops is dialled again, slower every time
 async read(x,n){if(x.length>60000)return;try{const b=un64(x),t=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},this.doors[n].key,b.slice(12))));if(this.closed||!t?.n||this.seen.has(t.n))return;this.seen.add(t.n);if(this.seen.size>800)this.seen=new Set([...this.seen].slice(-300));this.gotIt(t,n)}catch{}}
 async send(box,letter,n=0){while(!this.doors.length&&!this.closed&&!this.broken)await new Promise(r=>setTimeout(r,40));if(this.closed||this.broken)return;const iv=crypto.getRandomValues(new Uint8Array(12)),body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.doors[n].key,enc.encode(JSON.stringify({...letter,n:hex(crypto.getRandomValues(new Uint8Array(6)))})))),all=new Uint8Array(12+body.length);all.set(iv);all.set(body,12);
  const topic=await this.topic(this.doors[n].root,box),text=b64(all);this.out.push({topic,text,at:performance.now()});if(this.out.length>12)this.out.shift();for(const L of this.lines)L?.send(topic,text)}
 /** How many of the services answer right now. */
 get up(){return this.lines.filter(l=>l?.ready).length}
 close(){this.closed=true;clearTimeout(this.again);for(const l of this.lines)l?.close()}}
