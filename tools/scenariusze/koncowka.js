// Koncowka wojny: spoznione strzaly, cele poza zasiegiem okretow, malo glowic, odswiezenie wyniku, okno Menu, komunikat na telefonie.
// Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl,ekran})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',clickCount:1});
 const kl=async(x,y)=>{await m('mouseMoved',x,y);await sl(300);await m('mousePressed',x,y);await m('mouseReleased',x,y);await sl(250)};
 const na=async s=>{const r=await js(`{const e=document.querySelector(${JSON.stringify(s)});e&&e.scrollIntoView({block:'nearest'});const q=e&&e.getBoundingClientRect();q&&q.width?[q.x+q.width/2,q.y+q.height/2]:null}`);if(!r)return console.log('BRAK',s);await kl(...r)};
 const txt=s=>js(`document.querySelector('${s}').innerText.replace(/\\n+/g,' | ')`),nowa=async()=>{await na('#graj');await sl(300);await na('[data-a=auto]');await na('[data-a=zegar]');await na('#tempo [data-v="0"]')};
 const doT=w=>js(`{const t=performance.now();while(!Sym.W.stop&&!(${w})&&performance.now()-t<25000)Sym.krok();Sym.W.t}`);
 const tost=()=>js(`(e=>e.classList.contains('jest')?e.innerText:'')(document.querySelector('#tost'))`);
 await js('localStorage.clear();sessionStorage.clear()');await js(`{let s=5;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);
 // Okrety: cele, potem rejs poza zasieg
 await na('#statki button:nth-child(1)');await nowa();await doT('Sym.W.t>=1030');
 const f=await js(`{const W=Sym.W,a=W.f.filter(f=>f.d===3&&f.typ==='podwodne').map(f=>{const w=W.m.filter(m=>m.d!==3&&W.dr[m.d]&&Sym.ang(m.p,f.p)<39).sort((a,b)=>Sym.ang(b.p,f.p)-Sym.ang(a.p,f.p))[0];let q=null,naj=0;if(w)for(let k=0;k<6.2;k+=.3){const p=Sym.offset(f.p,9,k),d=Sym.ang(p,w.p);if(d>naj&&Sym.naMorzu(p)&&Sym.trasa(f.p,p)){naj=d;q=p}}return{id:f.id,w,q,naj}}).filter(x=>x.q&&x.naj>42)[0];window.F=a;for(const u of Sym.statkiFloty(Sym.byId(a.id)))for(let i=0;i<4;i++)Sym.rakietaRozkaz(u,{p:a.w.p});Gra.lecDo(Sym.byId(a.id).p);a.w.n}`);await sl(1200);
 await kl(...await js(`Gra.rzut(Gra.naMapie(Sym.statkiFloty(Sym.byId(F.id))[0]))`));await na('[data-a="tryb:ruch"]');const pc=await js('Gra.rzut(F.q)');await m('mouseMoved',...pc);await sl(700);const d1=await txt('#dymek');await zdj('koncowka-rejs');await kl(...pc);const p1=await txt('#panel');
 wynik(/przepad/.test(d1)&&/przepad/.test(p1),'rejs ostrzega, ile celow przepadnie',[f,d1,p1.slice(0,160)]);
 await doT('Sym.W.t>=1501');await js(`{const s=()=>Sym.statkiFloty(Sym.byId(F.id)).reduce((s,u)=>s+u.q.length,0);window.Q=s();const t=Sym.W.t;while(s()&&Sym.W.t<t+400)Sym.krok()}`);let t2='';for(let i=0;i<20&&!/zasięgu/.test(t2);i++){await sl(300);t2=await tost()}
 wynik(/zasięgu/.test(t2)&&await js(`Sym.W.t<1950`),'komunikat o celach poza zasiegiem',t2);await na('#log [data-a=d]');wynik(/Okręty podwodne, .*zasięgu/.test(await txt('#log')),'i wpis w dzienniku');await na('#log [data-a=d]');
 // Spoznione strzaly i zadania
 await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);await js(`{const W=Sym.W;W.koniec=W.t+600;for(const u of W.u)if(u.d===3)u.q=[]}`);await sl(500);
 const z1=await txt('#czas');wynik(/mało głowic.*koniec za 9:5|mało głowic.*koniec za 10:00/.test(z1),'stały znak przy zegarze',z1);
 await js(`{const w=Sym.W.t+290;while(Sym.W.t<w)Sym.krok()}`);await sl(15000);const z2=await js(`document.querySelector('#panel').innerText`);
 await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));dispatchEvent(new KeyboardEvent('keyup',{key:'a'}))`);await sl(300);await na('[data-a="silo:atak"]');const p2=await txt('#panel');
 const daleko=await js(`{const W=Sym.W,a=W.u.find(u=>u.d===3&&u.tryb==='atak'),x=W.m.filter(m=>m.d!==3&&W.dr[m.d]).sort((p,q)=>Sym.ang(q.p,a.p)-Sym.ang(p.p,a.p))[0];Gra.lecDo(x.p);x.i}`);await sl(1200);await kl(...await js(`Gra.rzut(Sym.W.m[${daleko}].p)`));await sl(300);const d2=await txt('#dymek'),p3=await txt('#panel');await zdj('koncowka-pozno');
 wynik(!/Silosy|Wybierz silosy|Cele/.test(z2),'zadanie z silosami zniknelo',z2);wynik(/Za późno: nowe/.test(p2)&&/nie broni/.test(p2),'panel silosow ostrzega',p2.slice(0,220));wynik(/Nie zdąży/.test(d2)&&/Za późno: wycelowane/.test(p3)&&await js(`Sym.W.u.some(u=>u.d===3&&u.k==='silo'&&u.q.length===1)`),'podpowiedz ostrzega, a strzal jest przyjety',[d2,p3.slice(0,260)]);
 // Wynik po odswiezeniu, powtorka, okno Menu
 await doT('0');await sl(700);const w1=await txt('#koniec');await c('Page.reload');await sl(2500);const w2=await js(`document.querySelector('#koniec').hidden?'':document.querySelector('#koniec').innerText.replace(/\\n+/g,' | ')`);wynik(w1===w2&&w1.length>200,'wynik zostaje po odswiezeniu',w2.slice(0,200));
 await na('#powtorka');await sl(1500);wynik(await js('!!Gra.film&&Gra.film.s>.5'),'powtorka dziala po odswiezeniu');await na('#przerwa');const o1=await txt('#wroc');await na('#wroc');await na('#filmWynik');await na('#obejrzyj');await na('#przerwa');const o2=await txt('#wroc');wynik(o1==='Wróć do powtórki'&&o2==='Wróć na mapę','napis na przycisku okna Menu',[o1,o2]);
 await na('#wyjdz');await c('Page.reload');await sl(2000);wynik(await js(`!document.querySelector('#menu').hidden&&document.querySelector('#koniec').hidden`),'po wyjsciu do menu wynik nie wraca');
 // Telefon: panel rosnie pod wiszacym komunikatem
 await ekran(390,844,true);await sl(500);await nowa();await doT('Sym.W.t>=1021');await sl(400);const zas=async()=>js(`(a=>(b=>a.bottom<=b.top)(document.querySelector('#panel').getBoundingClientRect()))(document.querySelector('#tost').getBoundingClientRect())`);
 const n1=[!!await tost(),await zas()];await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));dispatchEvent(new KeyboardEvent('keyup',{key:'a'}))`);await sl(300);n1.push(!!await tost(),await zas());await zdj('koncowka-telefon');wynik(n1.every(Boolean),'komunikat nie zaslania panelu na telefonie',n1);
 await js(`Sym.W.t=2000;Sym.krok();Sym.W.koniec=Sym.W.t+580`);await sl(3200);await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);await sl(400);for(const szer of [390,360]){await ekran(szer,844,true);await sl(500);const cz=await js(`{const a=document.querySelector('#malo').getBoundingClientRect(),b=document.querySelector('#przerwa').getBoundingClientRect();[document.querySelector('#czas').innerText,Math.round(a.right),Math.round(b.left),document.querySelector('#czas').offsetHeight]}`);if(szer===390)await zdj('koncowka-telefon-zegar');wynik(cz[1]<cz[2]&&cz[3]<50,'znak przy zegarze miesci sie na telefonie '+szer,cz)}
};
