// Szczyt wojny z 5 przeciwnikami: czy podpisy sie mieszcza i czy kazde trafienie bylo zapowiedziane. TEL=1: telefon.
module.exports=async({js,zdj,sl,ekran})=>{
 const wynik=(ok,n,d='')=>console.log(ok?'dobrze':'ZLE   ',n,d===''?'':JSON.stringify(d)),tel=process.env.TEL;
 if(tel)await ekran(390,844,true);await js('localStorage.clear()');await js(`{let s=11;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}`);
 await js(`document.querySelectorAll('#ilu button')[4].click();document.querySelector('#graj').click()`);await sl(600);await js(`document.querySelector('[data-a=auto]').click();for(const d in Sym.W.dr)if(Sym.W.dr[d].ai)Sym.W.dr[d].plan.cel=3;while(Sym.W.t<2130)Sym.krok();Sym.W.zwolnione=1;Gra.lecDo(Sym.vec(12,46));Gra.kam.cd=${tel?3.4:2.6};document.querySelector('#tempo [data-v="5"]').click()`);await sl(1200);
 await js(`window.zle=0;window.maks=[0,0];window.pr=0;window.P=setInterval(()=>{const l=Gra.podpisy,k=Gra.kuleE,n=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];pr++;maks[0]=Math.max(maks[0],l.length);maks[1]=Math.max(maks[1],k.length);if(l.some((a,i)=>l.some((b,j)=>j>i&&n(a,b))||k.some(b=>n(a,b))))zle++},90)`);
 await sl(9000);await zdj('szczyt'+(tel?'-tel':''));await sl(9000);const [zl,mk,pr]=await js(`[zle,maks,pr]`);wynik(zl===0&&mk[0]<=(tel?5:9)&&pr>60,'podpisy nie leza na sobie ani na kulach [zle, [podpisow, kul], probek]',[zl,mk,pr]);
 await js(`clearInterval(P);document.querySelector('#tempo [data-v="0"]').click()`);
 // kazda rakieta, ktora obejmie cos naszego, byla wczesniej na liscie zagrozen
 const r=await js(`{let w=0,b=0;const sp=new Set();const t0=performance.now();while(Sym.W.t<3300&&performance.now()-t0<20000){for(let i=0;i<8;i++)Sym.krok();Gra.licz();for(const r of Sym.W.r)if(r.d!==3&&!sp.has(r.id)&&Sym.widzi(3,r)&&(Sym.W.m.some(m=>m.d===3&&m.pop>.1&&Sym.ang(m.p,r.b)<Sym.WYBUCH)||Sym.W.u.some(u=>u.d===3&&!Sym.T[u.k].lata&&Sym.ang(u.p,r.b)<Sym.WYBUCH-.1))){sp.add(r.id);w++;if(!Gra.grozneId.has(r.id))b++}}[w,b]}`);wynik(r[0]>20&&r[1]===0,'kazde trafienie zapowiedziane [rakiet, bez ostrzezenia]',r);
};
