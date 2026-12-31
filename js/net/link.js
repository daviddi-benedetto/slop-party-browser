// One direct line between two browsers (WebRTC): a sure channel for things that must arrive (shots, knockouts, cards) and a quick one for positions, where a lost packet is simply overtaken by the next.
// The guest calls, the host picks up; both write their letters through wires.js until the line stands.
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
/** ?nostun=1: only this computer and this house (tests). ?ice=relay… is not needed: there is no relay. */
const config=()=>new URLSearchParams(location.search).has('nostun')?{iceServers:[]}:ICE;
/** Not in the Windows app: desktop/app/main.js shuts the whole internet out. */
export const canLink=()=>!globalThis.desktop&&typeof RTCPeerConnection==='function'&&!!globalThis.crypto?.subtle;
const PIECE=15000;   // a data channel carries 16 KB for certain; longer messages go in pieces
export class Link{
 constructor(post){this.post=post;this.pc=new RTCPeerConnection(config());this.sure=this.pc.createDataChannel('sure',{negotiated:true,id:0});this.quick=this.pc.createDataChannel('quick',{negotiated:true,id:1,ordered:false,maxRetransmits:0});this.quick.binaryType='arraybuffer';
  this.early=[];this.part='';this.open=false;this.dead=false;this.heard=performance.now();
  this.sure.onopen=()=>{if(this.dead)return;this.open=true;this.heard=performance.now();this.onopen?.()};
  this.sure.onmessage=e=>{this.heard=performance.now();const s=e.data;if(typeof s!=='string')return;const last=s[0]!=='+';this.part+=s.slice(1);if(this.part.length>4e5)return this.end('too much');if(!last)return;const t=this.part;this.part='';let m;try{m=JSON.parse(t)}catch{return}this.onword?.(m)};
  this.quick.onmessage=e=>{this.heard=performance.now();if(e.data instanceof ArrayBuffer)this.onsnap?.(e.data)};
  this.sure.onclose=()=>this.end('closed');
  this.pc.onicecandidate=e=>{if(e.candidate&&this.told)this.post({t:'ice',c:e.candidate.toJSON()})};   // a late address travels in a letter of its own
  this.pc.onconnectionstatechange=()=>{const s=this.pc.connectionState;if(s==='failed')this.end('failed');else if(s==='closed')this.end('closed')}}
 /** All addresses this browser finds in a moment, so that one letter is enough. */
 gathered(ms){const pc=this.pc;return new Promise(r=>{if(pc.iceGatheringState==='complete')return r();let t=setTimeout(r,ms);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}});
  pc.addEventListener('icecandidate',e=>{if(e.candidate&&/ typ srflx /.test(e.candidate.candidate)){clearTimeout(t);t=setTimeout(r,250)}})})}
 async call(){await this.pc.setLocalDescription(await this.pc.createOffer());await this.gathered(1800);this.told=true;return this.pc.localDescription.sdp}
 async pickUp(sdp){await this.pc.setRemoteDescription({type:'offer',sdp});this.flushIce();await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gathered(1800);this.told=true;return this.pc.localDescription.sdp}
 async answered(sdp){if(this.pc.signalingState!=='have-local-offer')return;await this.pc.setRemoteDescription({type:'answer',sdp});this.flushIce()}
 ice(c){if(!c||typeof c.candidate!=='string')return;if(this.pc.remoteDescription)this.pc.addIceCandidate(c).catch(()=>{});else if(this.early.length<40)this.early.push(c)}
 flushIce(){for(const c of this.early.splice(0))this.pc.addIceCandidate(c).catch(()=>{})}
 /** Sure and in order. */
 word(m){if(!this.open||this.sure.readyState!=='open')return;const s=JSON.stringify(m);try{for(let i=0;i<s.length;i+=PIECE)this.sure.send((i+PIECE<s.length?'+':'.')+s.slice(i,i+PIECE))}catch(e){console.warn('link',e.message)}}
 /** Quick: dropped when the line is busy, a newer one is on its way anyway. */
 snap(b){if(this.quick.readyState==='open'&&this.quick.bufferedAmount<24000)try{this.quick.send(b)}catch{}}
 /** Whose machine and which way: 'host' = same house, 'srflx' = over the internet. For the notes. */
 async way(){try{const s=await this.pc.getStats();let p,out;s.forEach(x=>{if(x.type==='candidate-pair'&&x.nominated&&x.state==='succeeded')p=x});if(p)s.forEach(x=>{if(x.id===p.localCandidateId)out=x.candidateType});return out||'?'}catch{return'?'}}
 end(why){if(this.dead)return;this.dead=true;const was=this.open;this.open=false;try{this.sure.close();this.quick.close()}catch{}setTimeout(()=>{try{this.pc.close()}catch{}},50);this.onend?.(why,was)}}
