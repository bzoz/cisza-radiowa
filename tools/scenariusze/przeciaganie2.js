// Przeciaganie nie moze po cichu psuc ustawienia. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async({c,js,zdj,sl,ekran})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 const m=(type,x,y,b=0)=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!b?'none':'left',buttons:b,clickCount:1});
 const ciagnij=async(a,b,pusc=true)=>{await m('mouseMoved',...a);await m('mousePressed',...a,1);for(let i=1;i<=8;i++){await m('mouseMoved',a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8,1);await sl(15)}await sl(200);if(pusc){await m('mouseReleased',...b);await sl(200)}};
 const rz=(lo,la)=>js(`Gra.rzut(Sym.vec(${lo},${la}))`),z=()=>js(`dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true}))`),tost=()=>js(`document.querySelector('#tost').innerText`);
 const s=()=>js(`{const u=Sym.byId(Z);u?[...Sym.lonlat(u.p).map(Math.round),u.tryb,Math.round(u.cd)]:null}`);
 await js('localStorage.clear()');await js(`document.querySelectorAll('#ilu button')[4].click();document.querySelector('#graj').click();Gra.lecDo(Sym.vec(15,48));Sym.postaw(3,'silo',Sym.vec(20,52));window.Z=Sym.W.u.find(u=>u.d===3).id;while(Sym.W.t<250)Sym.krok()`);await sl(1500);
 await js(`Sym.trybSilosu(Sym.byId(Z),'atak');for(let i=0;i<400;i++)Sym.krok()`);const p0=await s();
 await ciagnij(await rz(20,52),await rz(10,50));const p1=await s();wynik(p1&&p1[0]===10&&p1[2]==='atak'&&p1[3]===p0[3],'przestawiony silos zachowuje tryb i odliczanie',[p0,p1]);
 await z();await sl(100);const p2=await s();wynik(p2&&p2[0]===20&&p2[2]==='atak','Ctrl+Z przywraca stare miejsce',p2);
 await ciagnij(await rz(20,52),await rz(10,50),false);await js(`while(Sym.W.t<545)Sym.krok()`);await m('mouseReleased',...await rz(10,50));await sl(200);const p3=await s();wynik(p3&&p3[0]===20&&await js(`Sym.W.dr[3].zapas.silo`)===0,'alarm 3 w trakcie: silos zostaje tam, gdzie stal',[p3,await tost()]);
 // glowice w puste miejsce
 await js(`document.querySelector('#tempo [data-v="0"]').click();while(Sym.W.t<1030)Sym.krok();{const k=Sym.W.m.find(m=>m.n==='Kair');window.K=k.p;const u=Sym.byId(Z);u.q=[];Sym.rakietaRozkaz(u,{p:k.p});Sym.rakietaRozkaz(u,{p:k.p})}`);await sl(300);
 const wk=()=>js(`Sym.byId(Z).q.filter(o=>Sym.ang(o.p,K)<.1).length+'/'+Sym.byId(Z).q.length`);
 const q=await rz(20,52);await m('mouseMoved',...q);await sl(150);await m('mousePressed',...q,1);await m('mouseReleased',...q);await sl(200);const k=await js(`Gra.rzut(K)`);
 await ciagnij(k,[k[0]-110,k[1]-10]);wynik(await wk()==='2/2','cel upuszczony w pustke zostaje na miescie',[await wk(),await tost()]);
 const pu=[k[0]-110,k[1]-10];await ciagnij(q,pu);const a=await wk();wynik(a==='2/2'&&/jeszcze|Kliknij/.test(await tost()),'strzal przeciagniety w pustke czeka na potwierdzenie',[a,await tost()]);
 await sl(500);await m('mousePressed',...pu,1);await m('mouseReleased',...pu);await sl(200);wynik(await wk()==='2/3','a klikniecie go potwierdza',await wk());
 // palec
 await js(`document.querySelector('#przerwa').click();document.querySelector('#wyjdz').click();localStorage.clear();document.querySelector('#graj').click()`);await sl(500);if(await js(`!document.querySelector('#menu').hidden`))await js(`document.querySelector('#graj').click()`);await sl(300);
 await ekran(390,844,true);await c('Emulation.setTouchEmulationEnabled',{enabled:true});await js(`document.querySelector('[data-a=auto]').click();while(Sym.W.t<250)Sym.krok()`);
 const t=(type,p)=>c('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]}),stan=()=>js(`JSON.stringify(Sym.W.u.filter(u=>u.d===3&&Sym.T[u.k].naziemny).map(u=>u.p))`);
 const przed=await stan();let ruch=0,prob=0;for(let i=0;i<10;i++){await js(`{const l=Sym.W.u.filter(u=>u.d===3&&Sym.T[u.k].naziemny);Gra.lecDo(l[${i}%l.length].p);window.I=l[${i}%l.length].id}`);await sl(900);const p=await js(`Gra.rzut(Sym.byId(I).p)`),l0=await js('Gra.kam.cl+Gra.kam.cb');await t('touchStart',[p[0]+8,p[1]+8]);for(let j=1;j<=5;j++)await t('touchMove',[p[0]+8+j*14,p[1]+8-j*9]);await t('touchEnd');await sl(80);prob++;if(await js('Gra.kam.cl+Gra.kam.cb')!==l0)ruch++}
 wynik(await stan()===przed&&ruch===prob,'przesuwanie mapy palcem nie rusza jednostek',[ruch,prob]);
};
