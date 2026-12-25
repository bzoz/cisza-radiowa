// Ile razy skrypt grajacy jak czlowiek wygrywa z komputerem: node tools/strategie.js STRATEGIA poziom ile [ilu wrogow]
// ZM='{"patrol":0}' podmienia ustawienia tego poziomu, OBR=25 szanse wyrzutni antyrakietowej na trafienie rakiety [%].
const S = require('../sym.js'); S.ladujMape(require('../mapa.js'));
const [, , nz, poz, ile, wr = '1'] = process.argv; Object.assign(S.POZIOMY[poz], JSON.parse(process.env.ZM || '{}')); if (process.env.OBR) S.SZANSA.abm.rakieta = +process.env.OBR;
const P = { // bom: atom = glowice na miasta, patA = patrol nad wykryte instalacje, 0 = nic; op: okrety podwodne strzelaja; sil: silosy strzelaja
  miasta: { sil: 1, bom: 'atom', op: 1 }, patrol: { sil: 1, bom: 'patA', op: 1 }, bezbom: { sil: 1, bom: 0, op: 1 }, bezop: { sil: 1, bom: 'atom', op: 0 }, tylkosil: { sil: 1, bom: 0, op: 0 }, nic: { sil: 0, bom: 0, op: 0 },
}[nz];
const g = 3, sum = { n: 0, wyg: 0, w: 0, r: 0, s: 0, z: 0, T: 0, src: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], wr: [0, 0], al: 0 }, start = Date.now();
for (let i = 0; i < +ile && Date.now() - start < 90000; i++) {
  const inne = [1, 2, 4, 5, 6], reg = [g]; for (let k = 0; k < +wr; k++) reg.push(inne[(i + k) % 5]); reg.sort();
  S.nowa({ gracz: g, regiony: reg, statki: .2, seed: 91000 + i * 17, poziom: poz }); S.rozstawReszte(g);
  const lec = new Map(), W = S.W, wag = m => m.pop * Math.pow(.6, lec.get(m.i) || 0); let zw = 0;
  const naj = (u, z) => { let b = null; for (const m of W.m) if (m.d !== g && W.dr[m.d] && m.pop > .3 && S.ang(u.p, m.p) < z && (!b || wag(m) > wag(b))) b = m; if (b) lec.set(b.i, (lec.get(b.i) || 0) + 1); return b; };
  while (!W.stop) {
    S.krok(); S.zdarzenia(); if (W.t % 5) continue; const m = W.u.filter(u => u.d === g), lot = m.filter(u => u.mys !== undefined);
    if (P.op && W.t === 245) for (const f of W.f) if (f.d === g && f.typ === 'podwodne') { const c = W.m.filter(c => c.d !== g && W.dr[c.d]).sort((a, b) => S.ang(f.p, a.p) - S.ang(f.p, b.p))[2]; let b = null, bd = 1e9; for (let k = 0; k < 60; k++) { const p = S.offset(f.p, k * .23, k); if (S.naMorzu(p) && S.ang(p, c.p) < bd) { bd = S.ang(p, c.p); b = p; } } if (b) S.plyn(f, b); }
    if (W.t === 560 || W.t === 900 || W.t === 1200) for (const u of lot) { const c = W.m.filter(c => c.d !== g && W.dr[c.d]).sort((a, b) => S.ang(u.p, a.p) - S.ang(u.p, b.p))[(W.t / 20 | 0) % 8], z = S.zasiegLotu('mys') - .2, d = S.ang(u.p, c.p); S.startRozkaz(u, 'mys', { p: d < z ? c.p : S.slerp(u.p, c.p, z / d), misja: 'zwiad' }); }
    if (P.sil && W.alarm <= 2) for (const u of m) if (u.k === 'silo' && u.cd < 30 && !u.q.length && u.rak) { const c = naj(u, 181); if (c) S.rakietaRozkaz(u, { p: c.p }); }
    if (P.op && W.t >= 1900) for (const u of m) if (u.k === 'op' && u.rak && !u.q.length) { const c = naj(u, 40); if (c) S.rakietaRozkaz(u, { p: c.p }); }
    if (P.bom && W.t >= 1505) for (const u of lot) if (!u.q.length && u.bom && u.glow) {
      if (P.bom === 'atom') { const c = naj(u, S.zasiegLotu('lad')); if (c) S.startRozkaz(u, 'bom', { p: c.p, atom: 1, misja: 'atom' }); } else {
        const c = W.u.filter(x => x.d !== g && S.T[x.k].naziemny && x.znany[g]), z = S.zasiegLotu('punkt') - .2; if (!c.length) continue;
        const x = c[(zw++) % c.length].p, d = S.ang(u.p, x); S.startRozkaz(u, 'bom', { p: d < z ? x : S.slerp(u.p, x, z / d), atom: 1, misja: 'patA' });
      }
    }
  }
  const w = reg.map(d => [d, S.wynik(d)]).sort((a, b) => b[1] - a[1]), x = W.dr[g], t = W.tasma; sum.n++; if (w[0][0] === g) sum.wyg++; sum.w += S.wynik(g); sum.r += S.wynik(g) - w.find(z => z[0] !== g)[1]; sum.s += x.straty; sum.z += x.zabici; sum.T += W.t / 60;
  for (let j = 0; j < t.r.length; j += 8) { const moja = t.r[j + 1] === g, st = t.r[j + 7] < 0; if (moja) { const q = sum.src[t.r[j + 2]]; q[0]++; if (st) q[1]++; } else { sum.wr[0]++; if (st) sum.wr[1]++; } }
}
const n = sum.n, pr = q => `${(q[0] / n).toFixed(0)} odp ${(100 * q[1] / (q[0] || 1)).toFixed(0)}% strac`;
console.log(`${nz.padEnd(9)} ${poz} ${wr}wr wygrane ${sum.wyg}/${n} przewaga ${(sum.r / n).toFixed(0)} straty ${(sum.s / n).toFixed(0)} zabici ${(sum.z / n).toFixed(0)} min ${(sum.T / n).toFixed(0)} | silos ${pr(sum.src[0])}, op ${pr(sum.src[1])}, bom ${pr(sum.src[2])} | wrog ${pr(sum.wr)}`);
