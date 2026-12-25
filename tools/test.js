// Cale partie komputer kontra komputer, bez grafiki.
// node tools/test.js            cztery partie po kolei
// node tools/test.js 3          tylko partia nr 3 (partie mozna puszczac rownolegle)
const S = require('../sym.js'); S.ladujMape(require('../mapa.js'));
const ok = (w, t) => { if (!w) { console.error('BLAD: ' + t); process.exitCode = 1; } };
// Trasy morskie
for (const [n, a, b] of [['Gdansk-Atlantyk', [19, 55], [-20, 45]], ['Morze Czarne-M. Srodziemne', [32, 43], [18, 35]], ['Suez', [30, 33], [60, 15]], ['Panama', [-78, 12], [-85, 2]], ['Pacyfik przez 180', [170, 30], [-160, 30]]]) {
  const t = S.trasa(S.vec(...a), S.vec(...b)); ok(t, 'brak trasy ' + n); if (t) console.log(n.padEnd(28), t.length, 'odc.');
}
const NR = process.argv[2] === undefined ? [0, 1, 2, 3] : [+process.argv[2]];
for (const g of NR) {
  const reg = g % 2 ? [1, 2, 3, 4, 5, 6] : [[1, 4], [3, 4], [1, 5]][(g / 2) % 3], licz = {};
  S.nowa({ gracz: 0, regiony: reg, statki: 0.2, seed: 100 + g });
  for (const d of reg) { const f = S.W.f.filter(f => f.d === d).length, u = S.W.u.filter(u => u.d === d && S.T[u.k].naziemny).length; ok(f === 8 && u === 20, `region ${d}: flot ${f}, instalacji ${u}`); }
  const t0 = Date.now(); let maxR = 0, maxU = 0, droga = 0; const p0 = S.W.f.map(f => [f, f.p.slice()]);
  while (!S.W.stop && S.W.t < 9000) { S.krok(); maxR = Math.max(maxR, S.W.r.length); maxU = Math.max(maxU, S.W.u.length); for (const e of S.zdarzenia()) licz[e.typ] = (licz[e.typ] || 0) + 1; }
  for (const [f, p] of p0) droga = Math.max(droga, S.ang(f.p, p));
  ok(S.W.stop, 'partia sie nie skonczyla'); ok(!JSON.stringify(S.W).includes('null,null'), 'NaN w stanie');
  console.log(`\nPartia ${g}: ${(S.W.t / 60).toFixed(0)} min gry, ${Date.now() - t0} ms, max rakiet ${maxR}, jednostek ${maxU}, najdalej plynela flota ${droga.toFixed(1)} st.`, JSON.stringify(licz));
  for (const d of reg) { const x = S.W.dr[d]; console.log('  ' + S.REGIONY[d].padEnd(24), 'zabici', x.zabici.toFixed(1).padStart(6), 'straty', x.straty.toFixed(1).padStart(6), 'wynik', S.wynik(d).toFixed(0).padStart(5), 'glowic zostalo', S.glowice(d)); }
}
