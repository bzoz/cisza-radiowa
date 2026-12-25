// Probne zasady w interfejsie. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',clickCount:1});
 const kl=async(x,y)=>{await m('mouseMoved',x,y);await sl(200);await m('mousePressed',x,y);await m('mouseReleased',x,y);await sl(200)};
 const na=async s=>{const r=await js(`{const e=document.querySelector(${JSON.stringify(s)});e&&e.scrollIntoView({block:'nearest'});const q=e&&e.getBoundingClientRect();q&&q.width?[q.x+q.width/2,q.y+q.height/2]:null}`);if(!r)return console.log('BRAK',s);await kl(...r)};
 const panel=()=>js(`document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`),dymek=()=>js(`document.querySelector('#dymek').innerText.replace(/\\n+/g,' | ')`),tempo=()=>js(`document.querySelector('#tempo [aria-pressed=true]').dataset.v`);
 const miasto=n=>js(`Gra.rzut(Sym.W.m.find(m=>m.n==='${n}').p)`),esc=async()=>{await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await sl(150)};
 await js('localStorage.clear()');await js(`{let s=11;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);await zdj('zasady-menu');
 await na('#ilu button:nth-child(5)');await na('#graj');await sl(400);await na('[data-a=auto]');await na('[data-a=zegar]');await na('#tempo [data-v="0"]');
 await js(`{while(Sym.W.t<1030)Sym.krok()};Gra.lecDo(Sym.vec(22,50))`);await sl(1100);
 await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA'}));dispatchEvent(new KeyboardEvent('keyup',{key:'a',code:'KeyA'}))`);await na('[data-a="silo:atak"]');await kl(...await miasto('Moskwa'));
 const a=await js(`[Sym.W.alarm,Sym.W.u.filter(u=>u.d===3&&u.k==='silo').reduce((s,u)=>s+u.q.length,0)]`);wynik(a[0]===2&&a[1]===1,'2: cel dla silosu przy alarmie 2',[a,(await panel()).slice(0,110)]);await zdj('zasady-alarm2');
 const b=await js(`{while(Sym.W.t<1499)Sym.krok();const p=Sym.W.r.length;while(Sym.W.t<1503)Sym.krok();[p,Sym.W.r.filter(r=>r.d===3).length]}`);wynik(b[0]===0&&b[1]===1,'2: rakieta rusza sama przy alarmie 1',b);await esc();
 const u=await js(`{const u=Sym.W.u.find(u=>u.d===3&&u.k==='baza'&&u.bom>=5);window.B=u.id;Gra.lecDo(u.p)}`);await sl(1100);await kl(...await js('Gra.rzut(Sym.byId(B).p)'));await na('[data-a="baza:atom"]');const p1=await panel();
 await js(`Gra.lecDo(Sym.W.m.find(m=>m.n==='Moskwa').p)`);await sl(1100);await kl(...await miasto('Moskwa'));const g=await js(`[Sym.byId(B).glow,Sym.byId(B).q.length]`);const p2=await panel();wynik(/głowice 5/.test(p1)&&/głowice 4/.test(p2)&&g[1]===1,'1: panel liczy glowice',[p1,p2]);await zdj('zasady-glowice');
 const st=await js(`{while(Sym.byId(B).q.length)Sym.krok();[Sym.byId(B).glow,Sym.W.u.filter(u=>u.d===3&&u.k==='bom'&&u.bomba).length]}`);wynik(st[0]===4&&st[1]===1,'1: start zuzywa glowice',st);
 await js(`Sym.byId(B).glow=0`);await sl(300);await kl(...await miasto('Moskwa'));wynik(/Nie ma już/.test(await dymek())&&/Nie ma już/.test(await panel())&&await js('Sym.byId(B).q.length')===0,'1: bez glowic nie ma lotu na miasto',await dymek());await esc();
 // 5: przy 20x pierwsza rakieta na gracza zwalnia gre, ale tylko raz
 await js(`{const g=()=>Sym.W.r.some(r=>r.d!==3&&Sym.widzi(3,r)&&Sym.W.m.some(m=>m.d===3&&m.pop>.1&&Sym.ang(m.p,r.b)<2.1));Sym.W.zwolnione=0;for(const d in Sym.W.dr)if(Sym.W.dr[d].ai)Sym.W.dr[d].plan.cel=3;Gra.ustawTempo(20);while(!g()&&!Sym.W.stop)Sym.krok()}`);await sl(500);const t1=await tempo(),tt=await js(`document.querySelector('#tost').innerText`);await zdj('zasady-zwolnienie');await na('#tempo [data-v="20"]');await sl(700);wynik(t1==='5'&&await tempo()==='20','5: zwalnia do 5x tylko raz',[t1,await tempo(),tt]);
 // zapis glownej wersji
 const glowny=process.env.ZAPIS&&require('fs').readFileSync(process.env.ZAPIS,'utf8');
 if(glowny){await na('#przerwa');await na('#wyjdz');await js(`localStorage.clear();localStorage.setItem('cisza-radiowa-1',${JSON.stringify(glowny)})`);await c('Page.reload');await sl(2000);const n=await js(`document.querySelector('#wznow').innerText`);await na('#wznow');await sl(300);const w=await js(`[Sym.W.t,Sym.W.u.filter(u=>u.bom!==undefined).every(u=>u.glow===u.bom)]`);
  await js(`{while(Sym.W.t<${JSON.parse(glowny).t+100})Sym.krok()}`);await na('#przerwa');await na('#wyjdz');const oba=await js(`Object.keys(localStorage).sort()`);await na('#wznow');await js(`{const t=performance.now();while(!Sym.W.stop&&performance.now()-t<25000)Sym.krok()}`);await sl(700);
  wynik(/głównej/.test(n)&&w[1]&&await js(`!document.querySelector('#koniec').hidden&&!localStorage.getItem(Gra.klucz)`)&&await js(`localStorage.getItem('cisza-radiowa-1')`)===glowny,'zapis z main wczytuje sie, dochodzi do konca i zostaje nietkniety',[n,w,oba]);}
};
