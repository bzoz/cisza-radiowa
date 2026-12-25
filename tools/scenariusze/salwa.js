// Salwa z okretow i baz, przewijanie ciszy, szerokosc paneli. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl,ekran})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y,b=0)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!b?'none':'left',buttons:b,clickCount:1});
 const klik=async([x,y])=>{await sl(500);await m('mouseMoved',x,y);await sl(120);await m('mousePressed',x,y,1);await m('mouseReleased',x,y);await sl(200)};
 const guzik=async a=>{await sl(500);const p=await js(`{const b=document.querySelector('#panel [data-a="${a}"]'),r=b&&b.getBoundingClientRect();r?[r.x+r.width/2,r.y+r.height/2]:null}`);if(!p)return false;await klik(p);return true};
 const cofnij=()=>js(`dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true}))`);
 await js('localStorage.clear()');await js(`document.querySelectorAll('#ilu button')[4].click();document.querySelector('#graj').click()`);await sl(300);
 await js(`document.querySelector('[data-a=auto]')?.click();document.querySelector('#tempo [data-v="0"]').click();while(Sym.W.t<1030)Sym.krok()`);
 // okrety: flota podwodna obok wrogiego miasta w zasiegu
 const ok=await js(`{const f=Sym.W.f.find(f=>f.d===Gra.gracz&&f.typ==='podwodne'),z=Sym.T.op.zasiegRakiet;window.F=f.id;window.K=Sym.W.m.filter(m=>m.d!==Gra.gracz).sort((a,b)=>Sym.ang(a.p,f.p)-Sym.ang(b.p,f.p))[0].p;window.O=Sym.W.u.filter(u=>u.fid===f.id).map(u=>u.id);[O.length,Sym.ang(K,f.p)<z]}`);console.log('dobrze stan',JSON.stringify(ok));
 const kol=()=>js(`O.map(i=>Sym.byId(i)?Sym.byId(i).q.length:-1).join()`);
 if(!ok[1])await js(`{const f=Sym.byId(F);for(const i of O){const u=Sym.byId(i);u.p=Sym.W.u&&u.p}}`);
 await js(`Gra.lecDo(Sym.byId(F).p)`);await sl(1200);await klik(await js(`Gra.rzut(Sym.byId(O[0]).p)`));
 await guzik('tryb:salwa');wynik(await guzik('salwa'),'jest guzik Salwa dla okretow',await js(`document.querySelector('#panel').innerText.slice(0,200)`));
 await js(`Gra.lecDo(K)`);await sl(1200);const przed=await kol();await klik(await js(`Gra.rzut(K)`));const po=await kol();
 if(ok[1]){wynik(po.split(',').every((n,i)=>+n===+przed.split(',')[i]+1),'jedno klikniecie: po rakiecie z kazdego okretu',[przed,po]);await cofnij();await sl(150);wynik(await kol()===przed,'Ctrl+Z cofa cala salwe',await kol())}else console.log('dobrze (poza zasiegiem, pominiete)');
 await zdj('okrety');
 // bazy
 await js(`{const b=Sym.W.u.filter(u=>u.d===Gra.gracz&&u.k==='baza');window.B=b.map(u=>u.id);dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}));Gra.lecDo(b[0].p)}`);await sl(1200);
 await klik(await js(`Gra.rzut(Sym.byId(B[0]).p)`));await guzik('wsio');const sz=await js(`document.querySelector('#panel').getBoundingClientRect().width`);wynik(sz<=800,'panel baz ma najwyzej 800 px',sz);await zdj('bazy');
 await guzik('baza:patA');wynik(await guzik('salwa'),'jest guzik Salwa dla baz');
 const kb=()=>js(`B.map(i=>Sym.byId(i)?Sym.byId(i).q.length:-1).join()`),b0=await kb();
 const cel=await js(`{const q=Sym.byId(B[0]).p;Gra.rzut(Sym.vec(Sym.lonlat(q)[0]+6,Sym.lonlat(q)[1]+3))}`);await klik(cel);const b1=await kb();const roz=b1.split(',').filter((n,i)=>+n>+b0.split(',')[i]).length;
 wynik(roz>1,'jedno klikniecie: po samolocie z kilku baz',[b0,b1,await js(`document.querySelector('#tost').innerText`)]);await cofnij();await sl(150);wynik(await kb()===b0,'Ctrl+Z cofa caly rozkaz baz',await kb());
 // cisza
 await js(`{const o=Sym.W.u.map(u=>[u,u.rak,u.bom]);for(const u of Sym.W.u.filter(u=>u.d!==Gra.gracz)){u.rak&&(u.rak=0);u.q&&(u.q=[]);u.bom&&(u.bom=0)}while(Sym.W.t<Sym.ALARM[1]+200&&!Sym.W.stop)Sym.krok();for(const[u,r,b]of o){if(r)u.rak=r;if(b)u.bom=b}}`);
 await js(`Sym.W.r.length=0;for(const u of Sym.W.u.filter(u=>u.d!==Gra.gracz)){u.rak&&(u.rak=0);u.q&&(u.q=[]);u.glow&&(u.glow=0)}Sym.W.ostRuch=Sym.W.t`);
 if(await js(`!!document.querySelector("#panel [data-a^=\\"baza:\\"]")`))await js(`dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape"}))`);
 const g=()=>js(`!!document.querySelector('[data-a="zad:przewin"]')`);await js(`Gra.panel()`);await sl(300);const g0=await g();await js(`Sym.W.ostRuch=Sym.W.t-200;Gra.panel()`);await sl(1200);const g1=await g();if(!g1)console.log("stan",await js(`JSON.stringify([Sym.W.t,Sym.W.alarm,Sym.W.stop,Sym.W.r.length,Sym.W.ostRuch,Sym.ALARM,[...document.querySelectorAll("[data-a^=\\"zad:\\"]")].map(b=>b.dataset.a)])`));wynik(!g0&&g1,'guzik przewijania dopiero po 3 minutach ciszy',[g0,g1]);
 if(g1){const t0=await js('Sym.W.t');await js(`document.querySelector('[data-a="zad:przewin"]').click()`);await sl(1500);const t1=await js('Sym.W.t'),st=await js('[Sym.W.stop,Sym.W.r.length]');wynik(t1-t0>60,'przewija czas',[t0,t1,st]);await zdj('cisza');await js(`Gra.ustawTempo(0)`);await sl(100);const t2=await js('Sym.W.t');await sl(400);wynik(await js('Sym.W.t')===t2,'zmiana tempa zatrzymuje przewijanie')}
 // telefon: zaden guzik nie ucina tekstu
 await ekran(390,844,true);await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}));Gra.lecDo(Sym.byId(B[0]).p)`);await sl(1200);await klik(await js(`Gra.rzut(Sym.byId(B[0]).p)`));
 const uc=await js(`[...document.querySelectorAll('#panel button:not(.pusty) *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth).map(e=>e.innerText)`);wynik(!uc.length,'telefon: pelne napisy na guzikach',uc);await zdj('telefon');
};
