module.exports=async({js,zdj,mysz,sl,ekran})=>{
 await js(`document.querySelectorAll('#ilu button')[4].click();document.querySelector('#graj').click()`);await sl(900);
 await js(`document.querySelector('[data-a="auto"]').click();0`);
 await js(`{const t=performance.now();while(Sym.W.t<1600&&performance.now()-t<20000)Sym.krok()}`);
 await js(`document.querySelector('[data-v="10"]').click()`);await sl(1000);
 // zaznacz silos kliknieciem, przelacz na atak
 const q=await js(`{const u=Sym.W.u.find(u=>u.d===Gra.gracz&&u.k==='silo');window.__u=u.id;Gra.lecDo(u.p)}`);await sl(900);
 const p=await js(`Gra.rzut(Sym.byId(__u).p)`);await mysz(p[0],p[1]);await sl(500);
 console.log('panel:',await js(`document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`));
 await js(`document.querySelector('[data-a="wsio"]').click()`);await js(`document.querySelector('[data-a="silo:atak"]').click()`);await sl(300);
 await js(`{const m=Sym.W.m.filter(m=>m.d===4);const w=Sym.W.u.filter(u=>u.d===Gra.gracz&&u.k==='silo');w.forEach((u,i)=>{for(let k=0;k<6;k++)Sym.rakietaRozkaz(u,m[(i*3+k)%m.length])})}`);await sl(400);await zdj('4-cele');
 await js(`{const t=performance.now();while(Sym.W.t<2350&&performance.now()-t<15000)Sym.krok()}`);await sl(1500);await zdj('5-wojna');
 await js(`Gra.kam.cd=3.2;Gra.kam.cb=72;Gra.kam.cl=60`);await sl(1500);await zdj('6-biegun');
 console.log('klatki/s',await js(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>2000?r((n/2).toFixed(0)):requestAnimationFrame(f)})()})`),'rakiet',await js(`Sym.W.r.length`));
 await ekran(390,844,true);await sl(1200);await zdj('7-telefon');await ekran(1440,860);
 await js(`{const t=performance.now();while(!Sym.W.stop&&performance.now()-t<15000)Sym.krok()}`);await sl(900);await zdj('8-koniec');
};
