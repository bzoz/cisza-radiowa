// Losowe rozkazy gracza i wczytywanie zapisu w srodku partii: node tools/malpa.js [ziarno]
// Szuka wyjatkow, NaN, ujemnych zapasow, okretow na ladzie i roznic po wczytaniu.
const S = require('../sym.js'); S.ladujMape(require('../mapa.js'));
let z = +process.argv[2] || 1; const L = () => (z = (z * 16807) % 2147483647) / 2147483647, los = a => a[Math.floor(L() * a.length)];
const zle = {}, blad = t => { zle[t] = (zle[t] || 0) + 1; }, pkt = () => S.vec(L() * 360 - 180, Math.asin(L() * 2 - 1) / S.D);
let rozk = 0, przyjete = 0, partie = 0; const t0 = Date.now();
while (Date.now() - t0 < 40000 && partie < 12) {
  const g = 1 + partie % 6, reg = [g, 1 + g % 6].concat(partie % 3 ? [] : [1 + (g + 2) % 6]).sort(); let wcz = 0;
  S.nowa({ gracz: g, regiony: reg, statki: los([1, .35, .2, .1]), punkty: 'zwykle', seed: partie * 31 + z % 1000 });
  for (let i = 0; !S.W.stop && S.W.t < 9000; i++) {
    S.krok(); S.zdarzenia();
    if (i % 8 === 0) {
      const moje = S.W.u.filter(u => u.d === g), u = los(moje), cel = L() < .7 ? { p: los(S.W.m).p, atom: 1 } : L() < .5 && S.W.u.length ? (c => ({ p: c.p, uid: c.id }))(los(S.W.u)) : { p: pkt() }; let o = 'x';
      if (S.W.alarm >= 4 && L() < .5) o = L() < .85 ? S.postaw(g, los(Object.keys(S.ZESTAW)), pkt()) : (S.cofnij(g), '');
      else if (u) {
        if (u.fid && L() < .4) o = S.plyn(S.byId(u.fid), pkt());
        else if (u.k === 'silo') { if (L() < .1) S.trybSilosu(u, los(['atak', 'obrona'])); else if (u.tryb === 'atak') o = S.rakietaRozkaz(u, cel); }
        else if (u.k === 'op') o = S.rakietaRozkaz(u, cel); else if (u.mys !== undefined) o = S.startRozkaz(u, los(['mys', 'bom']), cel); else if (S.T[u.k].lata) o = S.lotRozkaz(u, cel);
      }
      rozk++; if (o === '') przyjete++;
    }
    if (i % 400 === 0) {
      const s = JSON.stringify(S.W); if (/null/.test(s.replace(/"(uid|cel|reszta)":null/g, ''))) blad('NaN lub null w stanie');
      for (const u of S.W.u) { if (!(Math.abs(Math.hypot(...u.p) - 1) < 1e-6)) blad('polozenie ' + u.k); for (const k of ['rak', 'mys', 'bom', 'glow']) if (u[k] < 0) blad('ujemne ' + k); if (S.T[u.k].naziemny && S.teren(u.p) !== u.d) blad('instalacja na cudzej ziemi'); }
      for (const m of S.W.m) if (!(m.pop >= 0 && m.pop <= m.pop0)) blad('ludnosc');
      for (const d in S.W.dr) { const st = S.W.m.reduce((a, m) => a + (m.d === +d ? m.pop0 - m.pop : 0), 0); if (Math.abs(st - S.W.dr[d].straty) > .001) blad('straty nie zgadzaja sie z miastami'); }
    }
    if (i % 6000 === 5999 && wcz < 2) {     // zapis i wczytanie nie moga zmienic przebiegu
      wcz++; const s = JSON.stringify(S.W), po = () => { for (let k = 0; k < 800; k++) S.krok(); return JSON.stringify(S.W); }; S.wczytaj(s); const a = po(); S.wczytaj(s); if (po() !== a) blad('wczytanie zmienia przebieg');
    }
  }
  if (!S.W.stop) blad('partia bez konca'); partie++;
}
console.log(`partii ${partie}, rozkazow ${rozk}, przyjetych ${przyjete}`, Object.keys(zle).length ? zle : 'bez bledow'); if (Object.keys(zle).length) process.exitCode = 1;
