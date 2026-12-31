// ?boot=hold: only the picture, for looking at it. ?boot=ask: the picture with 'Press to start'. ?boot=fail: the unhappy one. ?boot=show: the whole way into the menu, also in the test browser (which normally skips it), without waiting for a press. ?boot=press: the same, and it waits for the press.
const q=new URLSearchParams(location.search).get('boot'),boot=self.__boot,look=()=>import('./js/ui/boot.js').then(m=>(m.jokes(),m)).catch(e=>(console.error('boot.js',e.message),null));
if(q==='hold'||q==='fail'||q==='ask'){const m=look();if(q==='ask')m.then(m=>m?.ask());if(q==='fail')boot.fail(Error('testing the bad news'));else boot(.4,'Waking the bear');self.__ready=1}
else{let melt;boot.files().then(()=>{melt=look();return import('./js/main.js')}).then(()=>{const t=setInterval(async()=>{if(!self.__ready)return;clearInterval(t);
 if(self.G?.phase==='menu'&&!document.querySelector('.mn-play')){boot.fail(Error('the menu did not load'));return}   // a game without its menu is no game
 if(!self.__info){boot.fail(self.__why||'the start stopped half way');return}   // main.js sets __info only when everything stands
 boot.well();const late=boot.gone();if(late.length)console.warn('missing: '+late.join(', '));   // one hat or one splash less: the party goes on
 melt.then(m=>{if(m)m.leave(navigator.webdriver&&q!=='show'&&q!=='press');else{document.getElementById('boot').remove();delete document.documentElement.dataset.boot}setTimeout(boot.calm,1500);setTimeout(()=>m?.startPicture(),5000)
  if(late.length)setTimeout(()=>import('./js/ui/kit.js').then(k=>k.toast?.({text:'One box is still in the post',sub:late.slice(0,2).join(', ')+'. The game runs without it.',icon:'restart',time:8})).catch(()=>{}),2500)})},30)}).catch(e=>{console.error('start',e.stack||e);boot.fail(e)})}
