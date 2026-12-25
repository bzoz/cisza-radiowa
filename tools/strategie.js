// Ile razy skrypt grajacy jak czlowiek wygrywa z komputerem: node tools/strategie.js STRATEGIA poziom ile [ilu wrogow]
// Np. atak6patA (wszystkie silosy w ataku i patrol nuklearny) albo atak3 (3 na 3). ZM='{"obrona":3}' podmienia ustawienia poziomu trudnego.
const R=__dirname+'/../';
const S=require(R+'sym.js');S.ladujMape(require(R+'mapa.js'));;Object.assign(S.POZIOMY.trudny,JSON.parse(process.env.ZM||'{}'));
const [,,nz,poz,ile,wr='1']=process.argv;
const P={ // silosy: ile atakuje od poczatku; pozno: czas przelaczenia reszty; bom: 0/miasta/instalacje/patA; op
 ai:{ai:1}, atak6:{at:6,bom:'atom',op:1}, atak4:{at:4,pozno:2100,bom:'atom',op:1}, atak3:{at:3,pozno:2100,bom:'atom',op:1}, czekaj:{at:0,pozno:2100,bom:'atom',op:1}, czekajDlugo:{at:0,pozno:2700,bom:'atom',op:1},
 cz3000:{at:0,pozno:3000,bom:'atom',op:1}, cz3300:{at:0,pozno:3300,bom:'atom',op:1},
 polowa:{at:3,bom:'atom',op:1}, polowaPozno:{at:3,pozno:2700,bom:'atom',op:1}, atak5:{at:5,bom:'atom',op:1}, atak6patA:{at:6,bom:'patA',op:1},
 bezbom:{at:3,pozno:2100,bom:0,op:1}, patA:{at:3,pozno:2100,bom:'patA',op:1}, bezop:{at:3,pozno:2100,bom:'atom',op:0}, tylkoobrona:{at:0,bom:0,op:0},tylkobom:{at:0,bom:'atom',op:0},tylkoop:{at:0,bom:0,op:1},tylkopat:{at:0,bom:'patA',op:0},tylkosil:{at:6,bom:0,op:0},instal:{at:3,pozno:2100,bom:'inst',op:1},tylkoinst:{at:0,bom:'inst',op:0}, nic:{at:0,bom:0,op:0}
}[nz];
const g=3,sum={n:0,wyg:0,w:0,s:0,z:0,T:0,r:0,src:[[0,0,0,0],[0,0,0,0],[0,0,0,0]],inst:0};
for(let i=0;i<+ile;i++){
 const inne=[1,2,4,5,6],reg=[g];for(let k=0;k<+wr;k++)reg.push(inne[(i+k)%5]);reg.sort();
 S.nowa({gracz:P.ai?0:g,regiony:reg,statki:.2,seed:91000+i*17,poziom:poz});if(!P.ai)S.rozstawReszte(g);
 const lec=new Map(),W=S.W;const wag=(m)=>m.pop*Math.pow(.6,lec.get(m.i)||0);const naj=(u,z)=>{let b=null;for(const m of W.m)if(m.d!==g&&W.dr[m.d]&&m.pop>.3&&S.ang(u.p,m.p)<z&&(!b||wag(m)>wag(b)))b=m;if(b)lec.set(b.i,(lec.get(b.i)||0)+1);return b};
 let zw=0;
 while(!W.stop&&W.t<9000){S.krok();S.zdarzenia();if(P.ai||W.t%5)continue;
  const m=W.u.filter(u=>u.d===g),sil=m.filter(u=>u.k==='silo'),lot=m.filter(u=>u.mys!==undefined);
  if(W.t===560||W.t===900||W.t===1200)for(const u of lot){const c=W.m.filter(c=>c.d!==g&&W.dr[c.d]).sort((a,b)=>S.ang(u.p,a.p)-S.ang(u.p,b.p))[(W.t/20|0)%8];const z=S.zasiegLotu('mys')-.2,d=S.ang(u.p,c.p);S.startRozkaz(u,'mys',{p:d<z?c.p:S.slerp(u.p,c.p,z/d),misja:'zwiad'})}
  if(W.t===1260)sil.slice(0,P.at).forEach(u=>S.trybSilosu(u,'atak'));
  if(P.pozno&&W.t===P.pozno)sil.forEach(u=>u.rak&&S.trybSilosu(u,'atak'));
  if(W.alarm<=2)for(const u of sil)if(u.tryb==='atak'&&u.cd<30&&u.q.length<1&&u.rak){const c=naj(u,181);if(c)S.rakietaRozkaz(u,{p:c.p})}
  if(P.op){if(W.t===245)for(const f of W.f)if(f.d===g&&f.typ==='podwodne'){const c=W.m.filter(c=>c.d!==g&&W.dr[c.d]).sort((a,b)=>S.ang(f.p,a.p)-S.ang(f.p,b.p))[2];let b=null,bd=1e9;for(let k=0;k<60;k++){const p=S.offset(f.p,Math.random()*14,k);if(S.naMorzu(p)&&S.ang(p,c.p)<bd){bd=S.ang(p,c.p);b=p}}if(b)S.plyn(f,b)}
   if(W.t>=1900)for(const u of m)if(u.k==='op'&&u.rak&&!u.q.length){const c=naj(u,40);if(c)S.rakietaRozkaz(u,{p:c.p})}}
  if(P.bom&&W.t>=1505)for(const u of lot)if(!u.q.length&&u.bom&&u.glow){
   if(P.bom==='atom'){const c=naj(u,S.zasiegLotu('lad'));if(c)S.startRozkaz(u,'bom',{p:c.p,atom:1,misja:'atom'})}
   else if(P.bom==='inst'){const c=W.u.filter(x=>x.d!==g&&x.k==='silo'&&x.znany[g]&&S.ang(u.p,x.p)<S.zasiegLotu('lad'));if(c.length){const x=c[(zw++)%c.length];S.startRozkaz(u,'bom',{p:x.p,uid:x.id,atom:1,misja:'atom'})}}
   else{const c=W.u.filter(x=>x.d!==g&&['silo','baza','radar'].includes(x.k)&&x.znany[g]),z=S.zasiegLotu('punkt')-.2;const x=c.length?c[(zw++)%c.length].p:W.m.filter(c=>c.d!==g&&W.dr[c.d])[0].p,d=S.ang(u.p,x);S.startRozkaz(u,'bom',{p:d<z?x:S.slerp(u.p,x,z/d),atom:1,misja:'patA'})}}
 }
 const w=reg.map(d=>[d,S.wynik(d)]).sort((a,b)=>b[1]-a[1]),x=W.dr[g];sum.n++;if(w[0][0]===g)sum.wyg++;sum.w+=S.wynik(g);sum.r+=S.wynik(g)-w.find(z=>z[0]!==g)[1];sum.s+=x.straty;sum.z+=x.zabici;sum.T+=W.t/60;
 const t=W.tasma;for(let j=0;j<t.r.length;j+=8)if(t.r[j+1]===g){const q=sum.src[t.r[j+2]];q[0]++;if(t.r[j+7]<0)q[1]++}for(let j=0;j<t.o.length;j+=3)if(t.r[t.o[j]*8+1]===g&&W.m[t.o[j+1]].d!==g)sum.src[t.r[t.o[j]*8+2]][2]+=t.o[j+2]/1000;
 for(let j=0;j<t.u.length;j+=5)if(t.u[j+2]!==g)sum.inst++;
}
const n=sum.n;console.log(nz.padEnd(12),poz,`${wr}wr`,`wygrane ${sum.wyg}/${n} wynik ${(sum.w/n).toFixed(0)} przewaga ${(sum.r/n).toFixed(0)} straty ${(sum.s/n).toFixed(0)} zabici ${(sum.z/n).toFixed(0)} min ${(sum.T/n).toFixed(0)} znisz.inst ${(sum.inst/n).toFixed(1)}`,['silos','op','bom'].map((k,i)=>`${k}: ${(sum.src[i][0]/n).toFixed(0)} odp, ${(100*sum.src[i][1]/(sum.src[i][0]||1)).toFixed(0)}% strac, ${(sum.src[i][2]/(sum.src[i][0]||1)).toFixed(2)} mln/rak`).join('; '));
