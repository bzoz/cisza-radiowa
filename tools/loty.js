// Misje samolotow bez grafiki: node tools/loty.js. Kazdy wiersz ma sie zaczynac od "dobrze".
const S = require('../sym.js'); S.ladujMape(require('../mapa.js'));
const wynik = (ok, n, d = '') => { console.log(ok ? 'dobrze' : 'ZLE   ', n, d === '' ? '' : JSON.stringify(d)); if (!ok) process.exitCode = 1; };
const gra = (seed, t) => { S.nowa({ gracz: 3, regiony: [3, 4], statki: .2, seed }); S.rozstawReszte(3); while (S.W.t < t) S.krok(); S.zdarzenia(); };
// Naloty na silosy wroga: ile glowic w ogole poleci, zaleznie od alarmu przy starcie
for (const A of [3, 2, 1]) {
  let wys = 0, odp = 0; for (let s = 0; s < 8; s++) {
    gra(500 + s, S.ALARM[A] + 5); const cele = S.W.u.filter(u => u.d === 4 && u.k === 'silo'); let n = 0;
    for (const u of S.W.u.filter(u => u.d === 3 && u.k === 'baza')) for (let i = 0; i < 5; i++) { const c = cele[n++ % cele.length]; c.znany[3] = [S.W.t, c.p]; if (!S.startRozkaz(u, 'bom', { p: c.p, uid: c.id, atom: 1, misja: 'atom' })) wys++; }
    const kon = S.W.t + 3000; const leca = () => S.W.u.some(u => u.d === 3 && (u.k === 'bom' && u.bomba || u.k === 'baza' && u.q.length));
    while (S.W.t < kon && !S.W.stop && (S.W.t % 20 || leca())) { S.krok(); for (const e of S.zdarzenia()) if (e.typ === 'start' && e.d === 3 && e.zr === 'bom') odp++; }
  }
  wynik(odp > wys * .2, `atak nuklearny, start przy alarmie ${A}: odpalone z wyslanych`, [odp, wys]);
}
// Pusta scena: jeden samolot, jeden cel, bez obrony i komputera
const scena = (t, k) => { gra(7, t); const b = S.W.u.find(u => u.d === 3 && u.k === 'baza'); S.W.dr[4].ai = 0; S.W.dr[3].ai = 0; S.W.start0 = 1; S.W.koniec = 1e6; S.W.u = S.W.u.filter(u => u === b); S.W.f = []; b.p = S.vec(20, 50); const s = []; for (const [typ, lo] of k) { const u = JSON.parse(JSON.stringify(b)); Object.assign(u, { id: S.W.nid++, k: typ, d: 4, hp: S.T[typ].hp, p: S.vec(lo, 50), tryb: '', rak: 0, mys: undefined, bom: undefined, q: [], znany: { 3: [S.W.t, S.vec(lo, 50)] } }); if (typ === 'silo' || S.SZANSA[typ]) u.cd = 1e9; S.W.u.push(u); s.push(u); } S.wczytaj(S.W); return [b, ...s]; };
const lec = (n, fn) => { const ev = [], k = S.W.t + n; while (S.W.t < k && !S.W.stop && !(fn && fn())) { S.krok(); ev.push(...S.zdarzenia()); } return ev; }, starty = ev => ev.filter(e => e.typ === 'start' && e.d === 3).length, bom = () => S.W.u.find(u => u.d === 3 && u.lot !== 0 && S.T[u.k].lata);
{ const [b, r] = scena(1510, [['radar', 75]]); wynik(!S.startRozkaz(b, 'bom', { p: S.vec(62, 50), atom: 1, misja: 'patA' }), 'patrol nuklearny przyjety'); const ev = lec(1500); wynik(starty(ev) === 1 && r.hp <= 0, 'patrol nuklearny niszczy znany radar w kole', [starty(ev), r.hp]); wynik(b.bom === 5 && b.glow === 9, 'bombowiec wraca po nowa glowice', [b.bom, b.glow]); }
{ const [b, r] = scena(1510, [['radar', 125]]); S.startRozkaz(b, 'bom', { p: S.vec(62, 50), atom: 1, misja: 'patA' }); const ev = lec(2600); wynik(!starty(ev) && b.glow === 10 && b.bom === 5, 'nic w kole: nie strzela i oddaje glowice', [starty(ev), b.glow, b.bom]); }
{ const [b, r] = scena(1510, [['radar', 75]]); S.startRozkaz(b, 'bom', { p: r.p, misja: 'patK' }); const ev = lec(2900); wynik(!starty(ev) && b.glow === 10 && r.hp === 1, 'patrol konwencjonalny nie uzywa glowicy', [starty(ev), b.glow]); }
// Okrety: konwencjonalnie zwykla bronia, nuklearnie glowica; zmiana rozkazu w locie; najpierw okret, potem instalacja
{ const [b, o] = scena(1510, [['kr', 45]]); o.hp = 1e6; S.startRozkaz(b, 'bom', { p: o.p, misja: 'patK' }); lec(20); const x = bom(); wynik(x.bomba === 1 && b.glow === 9, 'patrol konwencjonalny zabiera glowice', [x.bomba, b.glow]); const ev = lec(900); wynik(!starty(ev) && o.hp < 1e6 && x.bomba === 1, 'i atakuje okret zwykla bronia', [starty(ev), 1e6 - o.hp]);
  S.lotRozkaz(x, { p: S.vec(60, 50), atom: 1, misja: 'atom' }); wynik(starty(lec(600)) === 1, 'a po zmianie rozkazu w locie odpala glowice'); }
{ const [b, o, r] = scena(1510, [['kr', 45], ['radar', 40]]); S.startRozkaz(b, 'bom', { p: S.vec(42, 50), atom: 1, misja: 'patA' }); let cel = null; lec(900, () => { if (S.W.r[0] && !cel) cel = S.W.r[0].b; return cel; }); wynik(cel && S.ang(cel, o.p) < .1, 'patrol nuklearny odpala najpierw do okretu', cel && S.lonlat(cel)); }
// Wyrzutnie: SAM nie rusza rakiet, silos nie strzela do niczego
for (const [k, ma] of [['abm', 1], ['sam', 0], ['silo', 0]]) { const [b, w] = scena(1510, [[k, 60]]); w.cd = 0; w.hp = 1e6; const sil = Object.assign(JSON.parse(JSON.stringify(w)), { id: S.W.nid++, k: 'silo', d: 3, p: S.vec(20, 48), cd: 0, rak: 8, q: Array.from({ length: 8 }, () => ({ p: S.vec(60, 50) })), hp: 3 }); S.W.u.push(sil); S.wczytaj(S.W); let st = 0; lec(1100, () => { st += S.W.s.some(x => x.d === 4) ? 1 : 0; }); wynik(!!st === !!ma, `${k}: ${ma ? 'strzela' : 'nie strzela'} do rakiet`, st); }
// Zapis sprzed podzialu: brakujace wyrzutnie dochodza same
{ gra(7, 1600); for (const d of [3, 4]) { delete S.W.dr[d].zapas.abm; delete S.W.dr[d].zapas.sam; } S.W.u = S.W.u.filter(u => u.k !== 'abm' && u.k !== 'sam'); S.wczytaj(JSON.stringify(S.W)); const n = d => S.W.u.filter(u => u.d === d && (u.k === 'abm' || u.k === 'sam')).length; wynik(n(3) === 6 && n(4) === 6 && S.W.alarm === 1, 'stary zapis dostaje wyrzutnie', [n(3), n(4)]); }
{ const [b, r] = scena(1510, [['radar', 75]]); S.startRozkaz(b, 'bom', { p: r.p, uid: r.id, atom: 1, misja: 'atom' }); lec(60); r.hp = 0; const ev = lec(2300); wynik(!starty(ev) && b.glow === 10, 'cel zniszczony po drodze: glowica wraca', [starty(ev), b.glow]); }
{ const [b, r] = scena(560, [['silo', 75]]); S.startRozkaz(b, 'bom', { p: r.p, uid: r.id, atom: 1, misja: 'atom' }); let naj = 180; const ev = lec(930, () => { const u = bom(); if (u) naj = Math.min(naj, S.ang(u.p, r.p)); }); wynik(naj > 19, 'przed alarmem 1 nie krazy nad silosem', naj.toFixed(1)); const e2 = lec(900); wynik(starty(e2) + starty(ev) === 1, 'a przy alarmie 1 odpala', starty(e2)); }
{ const [b] = scena(1510, []); const c = S.vec(45, 50); S.startRozkaz(b, 'mys', { p: c, misja: 'zwiad' }); let naj = 180; const t = S.W.t; lec(900, () => { const u = bom(); if (u) naj = Math.min(naj, S.ang(u.p, c)); return S.W.t > t + 60 && !bom(); }); wynik(naj < 1.5 && b.mys === 5 && S.W.t - t < 600, 'zwiad dolatuje i od razu wraca', [naj.toFixed(1), b.mys, S.W.t - t]); }
{ const [b, l] = scena(1510, [['radar', 60]]); const c = S.vec(35, 50); S.startRozkaz(b, 'mys', { p: c, misja: 'mys' }); lec(100); const m = bom(); Object.assign(l, { k: 'bom', p: S.offset(c, 7, 1), cel: S.offset(c, 60, 1), kurs: null, uid: 0, atom: 0, misja: 'patK', powrot: 0, paliwo: 200, hp: 50 }); let gonil = 0, maks = 0; lec(400, () => { if (m.uid) gonil = 1; maks = Math.max(maks, S.ang(m.p, c)); return m.powrot; }); wynik(gonil && S.ang(m.cel, c) < .01 && maks < 13, 'mysliwiec po poscigu wraca na punkt patrolu', [gonil, S.ang(m.cel, c).toFixed(1), maks.toFixed(1)]); }
// Rakiety i samoloty trzymaja sie kola wielkiego: punkt toru lezy w plaszczyznie start-cel-srodek Ziemi
{ const [b, r] = scena(1510, [['radar', 150]]); const s = Object.assign(b, {}); S.W.u[0].rak = 1; const sil = S.W.u.find(u => u.d === 4); sil.k = 'silo'; sil.cd = 0; sil.rak = 1; sil.q = [{ p: S.vec(-100, 40) }]; let od = 0, n = 0, naj = -90; lec(900, () => { const x = S.W.r[0]; if (x) { const pl = S.norm(S.cross(x.a, x.b)); od = Math.max(od, Math.abs(S.dot(pl, x.p))); naj = Math.max(naj, S.lonlat(x.p)[1]); n++; } return n && !S.W.r.length; }); wynik(n > 50 && od < 1e-9 && naj > 58, 'rakieta leci po kole wielkim (z 50N 150E na 40N 100W wygina sie na 61N)', [n, od, naj.toFixed(0)]); }
// Plynaca flota przy najszybszych okretach: glowica ma leciec tam, gdzie okret bedzie, a nie gdzie jest
for (const misja of ['patA', 'atom']) {
  let zat = 0, ile = 0; for (let i = 0; i < 4; i++) {
    S.nowa({ gracz: 3, regiony: [3, 4], statki: 1, seed: 20 + i }); S.rozstawReszte(3); while (S.W.t < 1510) S.krok(); for (const d in S.W.dr) S.W.dr[d].ai = 0;
    const b0 = S.W.u.find(u => u.d === 3 && u.k === 'baza'), f0 = S.W.f.find(f => f.d === 4 && f.typ === 'krazowniki'); S.W.u = S.W.u.filter(u => u === b0 || u.fid === f0.id); S.W.f = [f0]; S.wczytaj(S.W); S.W.koniec = 1e9;
    const f = S.byId(f0.id), b = S.byId(b0.id), okr = () => S.W.u.filter(u => u.fid === f.id), widac = () => { for (const u of okr()) { u.cd = 1e9; u.jawny = 1e9; } };
    f.p = S.vec(-40, 30 + i * 5); f.droga = [S.vec(-10, 30 + i * 5), S.vec(-40, 30 + i * 5)]; b.p = S.vec(-45, 48); widac(); S.krok(); const n = okr().length, c = okr()[0]; ile += n;
    for (let j = 0; j < 2; j++) S.startRozkaz(b, 'bom', { p: c.p, uid: misja === 'atom' ? c.id : 0, atom: 1, misja });
    for (const k = S.W.t + 1500; S.W.t < k && !S.W.stop;) { S.krok(); widac(); } zat += n - okr().length;
  }
  wynik(zat === ile, `plynaca flota, ${misja}: zatopione okrety`, [zat, ile]);
}
