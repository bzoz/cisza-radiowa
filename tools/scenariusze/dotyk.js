// Telefon: gesty palcem i uklad. Kazdy wiersz ma sie zaczynac od "dobrze".
module.exports=async x=>{
 const {js,zdj,sl,tel,t,tap,drag,pinch,gdzie,pa,panel,tost,nowa,do:doT}=require('../dotyk.js')(x),wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d));
 await tel(390,844);await nowa(5);await js(`document.querySelector('[data-a=auto]').click();Gra.ustawTempo(0)`);await doT(1030);
 await js(`Object.defineProperty(window,'Z',{get:()=>Sym.W.u.filter(u=>u.d===3&&u.k==='silo')});Z.forEach(u=>Sym.trybSilosu(u,'atak'));window.M=Sym.W.m.find(m=>m.n==='Moskwa').p`);await doT(1290);await js(`window.odz=()=>document.querySelector('[data-a=odznacz]')?.click();odz();Gra.lecDo(Sym.vec(29,52));Gra.kam.cd=2.2`);await sl(1500);
 const rz=p=>js(`Gra.rzut(${p})`),kol=()=>js(`Z.map(u=>u.q.length).join()`),zaz=()=>js(`document.querySelector('#panel h2')?.innerText||''`),gora=()=>js(`Math.round(document.querySelector('#panel').getBoundingClientRect().top)`);
 const s=await rz('Z.find(u=>{const q=Gra.rzut(u.p);return q&&q[0]>60&&q[0]<330&&q[1]>230&&q[1]<620}).p');
 // podwojne stukniecie z przesunieciem 15 px
 await t('touchStart',s);await sl(30);await t('touchEnd');await sl(60);await t('touchStart',[s[0]+11,s[1]+10]);await sl(30);await t('touchEnd');await sl(300);const z=await zaz();wynik(/Silosy: [2-6]/.test(z),'dwa stukniecia o 15 px obok zaznaczaja wszystkie',z);
 if(await gdzie('#panel [data-a=wsio]'))await pa('wsio');await zdj('silosy');
 // strzal, wysokosc panelu, przytrzymanie
 const g0=await gora();await sl(500);await tap(await rz('M'));const k1=await kol(),g1=await gora();wynik(k1.split(',').reduce((a,b)=>a+ +b,0)===1,'stukniecie: jedna rakieta',k1);wynik(g0===g1,'panel nie rosnie po strzale',[g0,g1]);
 await sl(500);await tap(await rz('M'),800);const k2=await kol();wynik(!/[1-9]/.test(k2),'przytrzymanie celu zdejmuje jedna rakiete',[k2,await tost()]);
 await sl(500);await tap(await rz('M'),800);wynik(!/[1-9]/.test(await kol()),'przytrzymanie miasta nie strzela',await kol());
 // salwa przeciaganiem
 await pa('salwa');await sl(500);const mm=await rz('M');console.log('dobrze start',s,await js(`JSON.stringify([Gra.ekran.filter(e=>Math.hypot(e.x-${s[0]},e.y-${s[1]})<40).map(e=>[e.u?e.u.k+e.u.d:e.m?e.m.n:'rak',e.x|0,e.y|0]),document.elementFromPoint(${s[0]},${s[1]}).id,document.querySelector('[data-a=kilka]')?.getAttribute('aria-pressed')])`));await drag(s,mm,10,false);console.log('dobrze podglad',mm,await js(`document.querySelector('#dymek').innerText+JSON.stringify(Gra.rzut(M))`));await t('touchEnd');await sl(300);const k3=await kol();wynik(k3.split(',').every(n=>n==='1'),'przeciagnieta salwa: po rakiecie z kazdego silosu',[k3,await tost(),await panel()]);await zdj('salwa');
 await pa('wstecz');wynik(!/[1-9]/.test(await kol()),'Cofnij zdejmuje salwe',await kol());
 // dymek na ekranie i nie pod palcem
 let zle=[];await t('touchStart',s);await sl(40);for(let i=0;i<24;i++){const q=[20+(i%6)*70,230+(i/6|0)*110];await t('touchMove',q);await sl(170);const r=await js(`{const d=document.querySelector('#dymek'),r=d.getBoundingClientRect();d.hidden?null:[r.left,r.top,r.right,r.bottom].map(Math.round)}`);if(r&&(r[0]<0||r[1]<0||r[2]>390||r[3]>844||(q[0]>r[0]&&q[0]<r[2]&&q[1]>r[1]&&q[1]<r[3])))zle.push([q,r])}
 await zdj('dymek');await t('touchCancel');await sl(300);wynik(!zle.length,'dymek zawsze na ekranie i nie pod palcem',zle);
 // odznaczanie
 await pa('odznacz');wynik(!/Silos/.test(await zaz()),'Odznacz odznacza',await zaz());
 // szczypanie na panelu
 const gp=await js(`{const r=document.querySelector('#panel').getBoundingClientRect();[r.x+r.width/2,r.y+r.height/2]}`);await pinch(gp,30,150);wynik(await js('visualViewport.scale')===1,'szczypanie na panelu nie powieksza strony',await js('visualViewport.scale'));
 // przewijanie nie marnuje rakiet
 await js(`for(const u of Sym.W.u)if(u.d!==3){u.rak&&(u.rak=0);u.q&&(u.q=[]);u.bom&&(u.bom=0);u.bomba=0}`);await doT(1700);await js(`Gra.panel()`);await sl(500);
 const rob=async()=>{const q=await gdzie('#panel [data-a="zad:przewin"]');if(!q)return console.log('brak guzika',await panel());await sl(500);await tap(q)};
 await rob();for(let i=0;i<30&&!(await tost()).includes('Ostatnia');i++)await sl(300);const st=await js(`[Sym.W.t|0,Sym.W.stop,Z.reduce((n,u)=>n+u.rak,0)]`);wynik(!st[1]&&st[2]>0&&st[0]>3000,'przewijanie staje, zanim przepadna rakiety',[st,await tost()]);await sl(300);const pt=await panel();wynik(/Przewiń mimo to/.test(pt),'dalej tylko z ostrzezeniem',pt);await zdj('ostatnia');
 // poziomo: nic na siebie nie wchodzi
 for(const [w,h] of [[640,360],[667,375],[844,390]]){await tel(w,h);await js(`odz();Gra.lecDo(Z[0].p)`);await sl(1300);await js(`dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA'}))`);await sl(300);
  const n=await js(`{const r=s=>document.querySelector(s).getBoundingClientRect(),a=[['tempo',r('#tempo')],['ranking',r('#ranking')],['menu',r('#przerwa')],['h2',r('#panel h2')],['boki',r('#panel .boki')],['p',r('#panel p')]],o=[];for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){const[x,p]=a[i],[y,q]=a[j];if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)o.push(x+'/'+y)}for(const[x,p]of a)if(p.right>innerWidth+1||p.bottom>innerHeight+1)o.push(x+' poza');o}`);
  wynik(!n.length,'uklad '+w+'x'+h,n);await zdj('poziom'+w)}
};
