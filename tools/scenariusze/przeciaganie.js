// Misje samolotow i przeciaganie rozkazow prawdziwymi zdarzeniami. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl,ekran})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y,b=0)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!b?'none':'left',buttons:b,clickCount:1});
 const kl=async(x,y)=>{await m('mouseMoved',x,y);await sl(120);await m('mousePressed',x,y,1);await m('mouseReleased',x,y);await sl(150)};
 const ciagnij=async(a,b,pusc=true)=>{await m('mouseMoved',...a);await m('mousePressed',...a,1);for(let i=1;i<=8;i++){await m('mouseMoved',a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8,1);await sl(20)}await sl(400);if(pusc){await m('mouseReleased',...b);await sl(200)}};
 const srodek=s=>js(`{const q=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();[q.x+q.width/2,q.y+q.height/2]}`),na=async s=>kl(...await srodek(s));
 const rz=(lo,la)=>js(`Gra.rzut(Sym.vec(${lo},${la}))`),miasto=n=>js(`Gra.rzut(Sym.W.m.find(m=>m.n==='${n}').p)`),dymek=()=>js(`document.querySelector('#dymek').innerText.replace(/\\n+/g,' | ')`);
 const esc=async()=>{for(const type of['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await sl(150)};
 await js('localStorage.clear()');await js(`{let s=11;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);
 await js(`document.querySelectorAll('#ilu button')[4].click();document.querySelector('#graj').click();Gra.lecDo(Sym.vec(15,46))`);await sl(1500);
 const il=`Sym.W.u.filter(u=>u.d===3&&u.k==='silo').map(u=>Sym.lonlat(u.p).map(Math.round))`;
 await ciagnij(await srodek('[data-a="staw:silo"]'),await rz(20,52),false);await zdj('ciag-stawianie');await m('mouseReleased',...await rz(20,52));await sl(200);
 wynik(JSON.stringify(await js(il))==='[[20,52]]','silos przeciagniety z panelu na mape',await js(il));
 await esc();await ciagnij(await rz(20,52),await rz(10,50));wynik(JSON.stringify(await js(il))==='[[10,50]]','postawiony silos przeciagniety gdzie indziej',await js(il));
 await ciagnij(await rz(10,50),await rz(-20,42));wynik(JSON.stringify(await js(il))==='[[10,50]]','upuszczony na morzu wraca na miejsce',await js(il));
 await ciagnij(await rz(10,50),await rz(20,52),false);await esc();await m('mouseReleased',...await rz(20,52));wynik(JSON.stringify(await js(il))==='[[10,50]]','Esc w trakcie przeciagania wraca na miejsce',await js(il));
 const k0=await js(`Gra.kam.cl`);await ciagnij(await rz(-20,42),await rz(-10,42));wynik(Math.abs(await js(`Gra.kam.cl`)-k0)>3&&await js(`Sym.W.u.length&&${il}.length`)===1,'przeciaganie pustej mapy dalej obraca globus');
 await js(`document.querySelector('[data-a="auto"]').click()`);await js(`{while(Sym.W.t<250)Sym.krok()}`);await sl(300);
 // flota
 await js(`{const f=Sym.W.f.find(f=>f.d===3&&f.typ==='lotniskowce');window.F=f.id;Gra.lecDo(f.p)}`);await sl(1500);
 const f=await js(`{const e=Gra.ekran.find(e=>e.u&&e.u.fid===F);[e.x,e.y]}`),cel=await js(`{const f=Sym.byId(F);let q=null;for(let r=9;r>4&&!q;r--)for(let i=0;i<24&&!q;i++){const p=Sym.offset(f.p,r,i/24*6.283),s=Gra.rzut(p);if(Sym.naMorzu(p)&&s&&s[1]>150&&s[1]<650&&s[0]>350&&s[0]<1100)q=s}q}`);
 await ciagnij(f,cel,false);await sl(500);await zdj('ciag-flota');const df=await dymek();await m('mouseReleased',...cel);await sl(300);wynik(await js(`Sym.byId(F).droga.length`)>0,'flota wyslana przeciagnieciem',df);
 // samoloty
 await js(`{while(Sym.W.t<1510)Sym.krok();for(const d in Sym.W.dr)Sym.W.dr[d].ai=0;Gra.kam.cd=2.3;const u=Sym.W.u.find(u=>u.d===3&&u.k==='baza'&&u.bom>=5);window.B=u.id;Gra.lecDo(u.p)}`);await sl(1500);
 const b=await js(`Gra.rzut(Sym.byId(B).p)`);await kl(...b);const pan=await js(`document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`);wynik(['Atak nuklearny','Patrol nuklearny','Patrol konwencjonalny','Patrol myśliwców','Zwiad'].every(n=>pan.includes(n)),'panel bazy ma piec misji',pan);
 await na('[data-a="baza:patA"]');const c1=[b[0]+(b[0]<720?260:-260),b[1]-40];await ciagnij(b,c1,false);await zdj('ciag-patrol');const d1=await dymek();await m('mouseReleased',...c1);await sl(200);
 const q=()=>js(`Sym.byId(B).q.map(o=>[o.k,o.misja,o.atom])`);wynik(JSON.stringify(await q())==='[["bom","patA",1]]','patrol nuklearny przeciagniety z bazy',[await q(),d1]);
 await js(`Sym.byId(B).start=1e6;Sym.byId(B).q=[]`);await sl(400);await na('[data-a="baza:zwiad"]');await kl(...c1);wynik(JSON.stringify(await q())==='[["mys","zwiad",0]]','zwiad zwyklym kliknieciem',await q());
 await js(`Sym.byId(B).q=[]`);await sl(400);await na('[data-a="baza:atom"]');await kl(...c1);const po1=(await q()).length;await sl(600);await kl(...c1);wynik(po1===0&&(await q()).length===1,'atak w puste miejsce dopiero po drugim kliknieciu',[po1,await q()]);
 await js(`Sym.byId(B).q=[]`);
 // samolot w powietrzu
 await js(`{Sym.W.u=Sym.W.u.filter(u=>u.d===3||!['silo','kr','mys'].includes(u.k));const b=Sym.byId(B);b.start=0;b.q=[];Sym.startRozkaz(b,'bom',{p:Sym.offset(b.p,60,3.14),atom:1,misja:'atom'});for(let i=0;i<200;i++)Sym.krok();const u=Sym.W.u.find(u=>u.dom===B&&u.k==='bom');window.L=u.id;Gra.lecDo(u.p)}`);await sl(1500);await esc();
 const l=await js(`Gra.rzut(Sym.byId(L).p,.012)`);await kl(...l);await na('[data-a="baza:patK"]');await ciagnij(await js(`Gra.rzut(Sym.byId(L).p,.012)`),[l[0]-130,l[1]+90]);const u=await js(`{const u=Sym.byId(L);[u.misja,u.atom,u.bomba]}`);wynik(u[0]==='patK'&&!u[1]&&u[2]===1,'bombowiec w locie zmienia misje',u);await esc();
 // przesuniecie wskazanego celu
 await js(`{const s=Sym.W.u.filter(u=>u.d===3&&u.k==='silo')[0];window.Z=s.id;Sym.trybSilosu(s,'atak');Sym.rakietaRozkaz(s,{p:Sym.W.m.find(m=>m.n==='Moskwa').p});Gra.lecDo(s.p)}`);await sl(1300);await kl(...await js(`Gra.rzut(Sym.byId(Z).p)`));await js(`Gra.lecDo(Sym.W.m.find(m=>m.n==='Moskwa').p)`);await sl(1400);
 await ciagnij(await miasto('Moskwa'),await miasto('Petersburg'));const bl=await js(`{const s=Sym.byId(Z),p=Sym.W.m.find(m=>m.n==='Petersburg').p;[s.q.length,s.q[0]&&Sym.ang(s.q[0].p,p)]}`);wynik(bl[0]===1&&bl[1]<.01,'wskazany cel przeciagniety z Moskwy na Petersburg',bl);
 await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true}))`);wynik(await js(`Sym.ang(Sym.byId(Z).q[0].p,Sym.W.m.find(m=>m.n==='Moskwa').p)`)<.01,'i cofniety');await esc();
 // telefon
 await ekran(390,844,true);await c('Emulation.setTouchEmulationEnabled',{enabled:true});await js(`Sym.byId(B).q=[];Sym.byId(B).start=1e6;Gra.kam.cd=2.6;Gra.lecDo(Sym.byId(B).p)`);await sl(1500);
 const t=(type,p)=>c('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]}),bt=await js(`Gra.rzut(Sym.byId(B).p)`);await t('touchStart',bt);await t('touchEnd');await sl(400);await js(`document.querySelector('[data-a="baza:patK"]').click()`);await sl(200);
 const ct=[bt[0]+(bt[0]<195?80:-80),bt[1]-70];await t('touchStart',bt);for(let i=1;i<=6;i++){await t('touchMove',[bt[0]+(ct[0]-bt[0])*i/6,bt[1]+(ct[1]-bt[1])*i/6]);await sl(30)}await sl(400);await zdj('ciag-telefon');await t('touchEnd');await sl(300);wynik(JSON.stringify(await q())==='[["bom","patK",0]]','przeciaganie palcem',await q());
};
