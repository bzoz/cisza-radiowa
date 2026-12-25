module.exports=async({c,js,zdj,mysz,sl,ekran})=>{
 await ekran(390,844,true);await sl(600);await zdj('9-telefon-menu');
 await js(`document.querySelector('#graj').click()`);await sl(900);
 const q=await js(`Gra.rzut(Sym.vec(20,52))`);
 await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:q[0],y:q[1]}]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(300);
 console.log('dotyk: silosy',await js(`Sym.W.u.filter(u=>u.d===Gra.gracz&&u.k==='silo').length`));
 await zdj('10-telefon-gra');await ekran(1440,860);
 await js(`document.querySelector('[data-a="auto"]').click()`);await js(`{while(Sym.W.t<700)Sym.krok()}`);
 const przed=await js(`document.querySelector('#wyjdz').click();[Sym.W.t,Sym.W.u.length,Sym.W.f.length]`);
 await c('Page.reload');await sl(3000);console.log('widac Wznow',await js(`!document.querySelector('#wznow').hidden`));
 await js(`document.querySelector('#wznow').click()`);await sl(700);
 console.log('zapis',przed,await js(`[Sym.W.t,Sym.W.u.length,Sym.W.f.length]`));
 // klikniecie floty i rozkaz ruchu prawdziwa mysza
 await js(`{const f=Sym.W.f.find(f=>f.d===Gra.gracz&&f.typ==='lotniskowce');f.droga=[];window.__f=f.id;Gra.lecDo(f.p)}`);await sl(900);
 const s=await js(`Gra.rzut(Sym.W.u.find(u=>u.fid===__f).p)`);await mysz(s[0],s[1]);await sl(300);
 const m=await js(`{const f=Sym.byId(__f);let r;for(let a=0;a<6.2&&!r;a+=.3){const p=Sym.offset(f.p,6,a);if(Sym.naMorzu(p)&&Sym.trasa(f.p,p).length===1)r=Gra.rzut(p)}r}`);await mysz(m[0],m[1]);await sl(300);
 console.log('panel:',await js(`document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`));
 const a=await js(`Sym.byId(__f).p.slice()`);await js(`document.querySelector('[data-v="20"]').click()`);await sl(3000);
 console.log('stopni w 3 s przy 20x',await js(`Sym.ang(Sym.byId(__f).p,${JSON.stringify(a)}).toFixed(3)`));await zdj('11-flota');
};
