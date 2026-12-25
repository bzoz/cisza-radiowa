// Pilnuje bledow znalezionych w drugiej ocenie: dwukliki, salwa, cofanie, klawisze, szczypanie, koniec wojny. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y,o={})=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':o.b||'left',clickCount:o.n||1,modifiers:o.shift?8:0});
 const kl=async(x,y,o={})=>{await m('mouseMoved',x,y);for(let n=1;n<=(o.ile||1);n++){await m('mousePressed',x,y,{...o,n});await m('mouseReleased',x,y,{...o,n});await sl(o.ile?110:150)}};
 const srodek=s=>js(`{const e=document.querySelector(${JSON.stringify(s)}),q=e&&e.getBoundingClientRect();q&&[q.x+q.width/2,q.y+q.height/2]}`);
 const na=async(s,o)=>{const r=await srodek(s);if(!r)return console.log('BRAK',s);await kl(r[0],r[1],o)};
 const kd=(key,code,vk,o={})=>c('Input.dispatchKeyEvent',{type:o.up?'keyUp':'keyDown',key,code,windowsVirtualKeyCode:vk,modifiers:o.ctrl?2:o.shift?8:0,autoRepeat:!!o.rep,text:o.up||o.ctrl?undefined:key});
 const z=async()=>{await kd('z','KeyZ',90,{ctrl:1});await kd('z','KeyZ',90,{up:1});await sl(100)};
 const moje=()=>js(`Sym.W.u.filter(u=>u.d===3).length`),cele=k=>js(`Sym.W.u.filter(u=>u.d===3&&u.k==='${k}').reduce((s,u)=>s+u.q.length,0)`),panel=()=>js(`document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`);
 await js('localStorage.clear()');await js(`{let s=11;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);
 await na('#ilu button:nth-child(5)');await na('#graj',{ile:2});wynik(await moje()===0,'dwuklik na Zacznij niczego nie stawia');
 await sl(500);await na('[data-a=auto]');const n=await moje();await z();wynik(n>0&&await moje()===0,'L: cale rozstawienie cofa sie naraz',[n,await moje()]);
 await na('[data-a=auto]');await na('[data-a=zegar]');await js(`{while(Sym.W.t<200)Sym.krok()}`);
 await na('#przerwa');await na('#wyjdz');await sl(300);await js(`sessionStorage.setItem('kopia',localStorage.getItem(Gra.klucz))`);await na('#graj',{ile:2});wynik(await js(`!document.querySelector('#menu').hidden&&!!localStorage.getItem(Gra.klucz)&&/przepadnie/.test(document.querySelector('#graj').textContent)`),'C: dwuklik na Zacznij nie kasuje zapisu');
 for(let i=0;i<2;i++){await c('Page.reload');await sl(1800);await js(`localStorage.setItem(Gra.klucz,sessionStorage.getItem('kopia'))`)}   // dalej z zapisu, nawet gdyby dwuklik go skasowal

 await js(`{let s=11;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);await na('#wznow');await sl(300);await na('#tempo [data-v="0"]');await js(`{while(Sym.W.alarm>3)Sym.krok();for(let i=0;i<10;i++)Sym.krok()}`);await sl(300);let p=await panel();wynik(!/wroga: \d+ z/.test(p),'F: panel nie zdradza liczby ukrytych silosow');
 await js(`{while(Sym.W.t<1510)Sym.krok()};Gra.lecDo(Sym.vec(15,50))`);await sl(1100);
 const r=await srodek('[data-a="zad:podzial"]');
 // przyciski panelu wedruja, wiec klikamy dwa razy w kilku miejscach zadania
 let zle=0;if(!r)console.log('BRAK zadania podzial');else{const q=await js(`{const q=document.querySelector('[data-a="zad:podzial"]').getBoundingClientRect();[q.x,q.width]}`);for(const u of [.1,.35,.6,.9]){await js(`document.activeElement.blur()`);await kl(q[0]+q[1]*u,r[1],{ile:2});if(await js(`Sym.W.u.some(u=>u.d===3&&u.k==='silo'&&u.tryb!=='obrona')`)){zle++;await js(`for(const u of Sym.W.u)if(u.d===3&&u.k==='silo')u.tryb='obrona'`)}await kd('Escape','Escape',27);await kd('Escape','Escape',27,{up:1});await sl(500)}}
 wynik(r&&!zle,'D: dwuklik na zadaniu nie przelacza silosow',zle);
 await js(`for(const u of Sym.W.u)if(u.d===3&&u.k==='silo')u.tryb='atak'`);await kd('a','KeyA',65);await kd('a','KeyA',65,{up:1});await sl(600);
 const pus=await js(`{let w=null;for(let x=200;x<1240&&!w;x+=20)for(let y=170;y<600&&!w;y+=20){const p=Gra.naWode&&[x,y];if(document.elementFromPoint(x,y).id!=='nakladka')continue;const blisko=[...Sym.W.m,...Sym.W.u].some(o=>{const q=Gra.rzut(o.p);return q&&Math.hypot(q[0]-x,q[1]-y)<60});if(!blisko&&Math.hypot(x-720,y-430)<300)w=p}w}`);
 await kl(...pus,{ile:2});await sl(200);const po2=await cele('silo');await sl(450);await kl(...pus);wynik(po2===0&&await cele('silo')===1,'E: dwuklik w puste pole nie strzela, spokojne potwierdzenie tak',[po2,await cele('silo')]);await z();
 const mia=await js(`Gra.rzut(Sym.W.m.find(m=>m.n==='Moskwa').p)`);await kl(...mia,{shift:1});const s1=await cele('silo');await z();wynik(s1>1&&await cele('silo')===0,'L: cala salwa cofa sie naraz',[s1,await cele('silo')]);
 await kl(...mia,{b:'middle'});wynik(await cele('silo')===0,'J: srodkowy przycisk nie wydaje rozkazow');
 if(await js(`Sym.W.u.some(u=>u.d===3&&u.k==='op')`)){await na('[data-a=salwa]');
 // flota podwodna podplywa pod najblizsze wrogie miasto
 await js(`{const f=Sym.W.u.find(u=>u.d===3&&u.k==='op'),g=Sym.W.u.filter(u=>u.fid===f.fid),m=Sym.W.m.find(m=>m.n==='Moskwa');window.F=f.fid;g.forEach((u,i)=>{u.p=Sym.offset(m.p,7+i*.4,4.4)});const fl=Sym.byId(f.fid);fl.p=g[0].p;fl.droga=[];Gra.lecDo(m.p)}`);await sl(1100);
 const o=await js(`{const u=Sym.W.u.find(u=>u.d===3&&u.fid===F);Gra.rzut(Gra.naMapie(u))}`);await kl(...o);await na('[data-a="tryb:salwa"]');const m2=await js(`Gra.rzut(Sym.W.m.find(m=>m.n==='Moskwa').p)`);await sl(500);await kl(...m2);wynik(await cele('op')===1,'B: salwa silosow nie przechodzi na okrety',[await cele('op'),(await panel()).slice(0,90)]);}else console.log('BRAK okretow podwodnych, punkt B pominiety');
 await sl(300);await kd('+','Equal',187,{shift:1});await sl(120);await kd('=','Equal',187,{up:1});await sl(700);const z1=await js('Gra.kam.cd');await sl(400);const z2=await js('Gra.kam.cd');wynik(Math.abs(z1-z2)<.001,'H: przyblizanie konczy sie z puszczeniem klawisza',[z1,z2]);
 const tempo=()=>js(`document.querySelector('#tempo [aria-pressed=true]').dataset.v`);await na('#tempo [data-v="0"]');await kd(' ','Space',32);for(let i=0;i<5;i++)await kd(' ','Space',32,{rep:1});await kd(' ','Space',32,{up:1});await sl(100);const t1=await tempo();wynik(t1!=='0','I: przytrzymana spacja przelacza pauze raz',t1);await na('#tempo [data-v="0"]');
 await js('Gra.lecDo(Sym.vec(20,40))');await sl(1100);const tk=(type,...l)=>c('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y,id])=>({x,y,id}))});
 await tk('touchStart',[500,400,0]);await tk('touchStart',[500,400,0],[900,400,1]);for(let i=1;i<6;i++)await tk('touchMove',[500-i*10,400,0],[900+i*10,400,1]);await sl(100);const k1=await js('Gra.kam.cl');await tk('touchEnd',[450,400,0]);await tk('touchMove',[954,400,1]);await sl(80);const k2=await js('Gra.kam.cl');await tk('touchMove',[1010,400,1]);await sl(80);const k3=await js('Gra.kam.cl');await tk('touchEnd');wynik(Math.abs(k2-k1)<4&&Math.abs(k3-k2)>1,'G: po puszczeniu jednego palca globus nie skacze, a drugi dalej go obraca',[k1,k2,k3]);
 const od=await js(`{const t=performance.now(),k=Sym.W.koniec;while(!Sym.W.stop&&Sym.W.koniec===k&&performance.now()-t<20000)Sym.krok();Sym.W.koniec!==k}`);if(!od)console.log('BRAK odliczania do konca');await sl(400);
 wynik(!/Koniec za/.test(await js(`{const b=document.querySelector('#log .nagl');if(b)b.click();document.querySelector('#log').innerText}`)),'M: dziennik nie podaje nieaktualnego odliczania');
 await js(`{const t=performance.now();while(!Sym.W.stop&&performance.now()-t<20000)Sym.krok()}`);await sl(1500);
 wynik(await js(`!document.querySelector('#koniec').hidden`),'wojna skonczona');await js(`{const b=[...document.querySelectorAll('#koniec .rzad button')].pop();window.NAC=0;b.addEventListener('click',()=>NAC++);b.focus()}`);await kd(' ','Space',32);await kd(' ','Space',32,{up:1});await sl(300);wynik(await js('NAC')===1,'M: spacja naciska wybrany przycisk ekranu koncowego');
 const wl=await js(`{document.querySelector('#koniec').hidden=true;for(const u of Sym.W.u)if(u.d===3&&u.fid)u.d=9;let u=Sym.W.u.find(u=>u.d===3&&u.k==='silo');if(!u){u=Sym.W.u.find(u=>u.k==='silo');if(u)u.d=3}u&&Gra.lecDo(u.p);u&&1}`);if(!wl)console.log('BRAK silosu do punktu K');await sl(1100);await kd('a','KeyA',65);await kd('a','KeyA',65,{up:1});for(const [x,y] of [[720,430],[724,434]])await kl(x,y);await sl(300);wynik(!/Obrona|Atak|Wszystkie/.test(await panel()),'K: po wojnie nie da sie otworzyc rozkazow',(await panel()).slice(0,60));
};
