// Cisza radiowa: symulacja. Bez grafiki i bez DOM, dziala tez w Node (tools/test.js).
// Czas w sekundach gry, odleglosci w stopniach kola wielkiego, polozenia to wektory jednostkowe.
// Caly stan swiata (W) to zwykly JSON: obiekty wskazuja na siebie przez id.
(function (root) {
'use strict';
const D = Math.PI / 180, DT = 0.25;

// ---------- Geometria ----------
const vec = (lon, lat) => [Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D)];
const lonlat = p => [Math.atan2(-p[2], p[0]) / D, Math.asin(Math.max(-1, Math.min(1, p[1]))) / D];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / D;
const norm = a => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function slerp(a, b, t) {
  const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (w < 1e-6) return b.slice();
  const s = Math.sin(w) || 1e-6, x = Math.sin((1 - t) * w) / s, y = Math.sin(t * w) / s;
  return norm([a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]);
}
// Kierunek (styczna) z p do q
const tangent = (p, q) => { const d = dot(p, q); return norm([q[0] - p[0] * d, q[1] - p[1] * d, q[2] - p[2] * d]); };
// Punkt odlegly od p o r stopni w kierunku az (radiany)
function offset(p, r, az) {
  const e = Math.abs(p[1]) > 0.999 ? [1, 0, 0] : norm(cross([0, 1, 0], p)), n = cross(p, e);
  const s = Math.sin(r * D), c = Math.cos(r * D), x = Math.cos(az) * s, y = Math.sin(az) * s;
  return norm([p[0] * c + e[0] * x + n[0] * y, p[1] * c + e[1] * x + n[1] * y, p[2] * c + e[2] * x + n[2] * y]);
}

// ---------- Zasady ----------
const REGIONY = ['', 'Ameryka Północna', 'Ameryka Południowa', 'Europa', 'Eurazja', 'Azja', 'Afryka i Bliski Wschód'];
// Dobrane rachunkiem: kazda para rozna takze przy zaburzeniach widzenia barw, zadna nie udaje morza ani czerwieni ostrzezen
const KOLORY = ['', '#6fb7e9', '#f2c14e', '#7fd6a4', '#b76f8f', '#9961fc', '#478b16'];

// radar: zasieg wykrywania; bron: zasieg ognia; prz: czas przeladowania; v: stopnie na sekunde
const T = {
  silo:  { n: 'Silos', hp: 3, radar: 14, bron: 24, prz: 17, naziemny: 1, rakiety: 8 },
  radar: { n: 'Radar', hp: 1, radar: 28, naziemny: 1 },
  baza:  { n: 'Baza lotnicza', hp: 2, radar: 16, naziemny: 1, mys: 5, bom: 5, glow: 5 },
  lot:   { n: 'Lotniskowiec', hp: 3, radar: 13, bron: 5, prz: 40, mys: 3, bom: 2, glow: 2 },
  kr:    { n: 'Krążownik', hp: 2, radar: 9, bron: 8, prz: 20 },
  op:    { n: 'Okręt podwodny', hp: 1, radar: 3, bron: 4, prz: 40, rakiety: 4, zasiegRakiet: 40 },
  mys:   { n: 'Myśliwiec', hp: 1, radar: 6, bron: 5, prz: 20, v: 0.10, paliwo: 45, lata: 1 },
  bom:   { n: 'Bombowiec', hp: 1, radar: 5, bron: 14, prz: 30, v: 0.055, paliwo: 130, lata: 1, zasiegRakiet: 20 },
};
// Szansa trafienia [%]: strzelajacy -> cel
const SZANSA = {
  silo: { rakieta: 34, mys: 10, bom: 14 },
  lot: { op: 30 },
  kr: { mys: 30, bom: 22, kr: 10, lot: 20, op: 25 },
  op: { kr: 20, lot: 20, op: 10 },
  mys: { mys: 10, bom: 30, op: 3 },
  bom: { kr: 25, lot: 25, op: 20 },
};
const FLOTY = {
  lotniskowce: { n: 'Grupa lotniskowcowa', s: ['lot', 'kr', 'lot', 'kr'], v: 0.030, ile: 3 },
  krazowniki: { n: 'Zespół krążowników', s: ['kr', 'kr', 'kr', 'kr'], v: 0.030, ile: 2 },
  podwodne: { n: 'Wataha podwodna', s: ['op', 'op', 'op'], v: 0.020, ile: 3 },
};
const ZESTAW = { silo: 6, radar: 5, baza: 3, lotniskowce: 3, krazowniki: 2, podwodne: 3 };
// Poczatek kolejnych stopni alarmu [s]: 5, 4, 3, 2, 1
const ALARM = { 5: 0, 4: 240, 3: 540, 2: 1020, 1: 1500 };
const KONIEC_PO = 3600;           // najdluzej tyle po alarmie 1
const KONIEC_RESZTKI = 600;       // a tyle, gdy zostanie mniej niz 20% glowic
const PULAP = 0.13;               // wyzej (w promieniach Ziemi) rakiety sa poza obrona
const V_RAKIETY = 0.16, SILOS_PRZELACZ = 240, SILOS_ODPAL = 90;
const czasLotu = d => Math.max(70, d / V_RAKIETY);   // rakieta, d w stopniach

// ---------- Mapa ----------
let siatka = null, nav = null, miastaMapy = [];
function ladujMape(M) {
  siatka = new Uint8Array(720 * 360);
  for (let i = 0, k = 0; i < M.grid.length; i += 2) { siatka.fill(M.grid[i], k, k + M.grid[i + 1]); k += M.grid[i + 1]; }
  nav = new Uint8Array(360 * 180);
  for (let r = 0; r < 180; r++) for (let c = 0; c < 360; c++) {
    let n = 0;
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) if (siatka[(r * 2 + a) * 720 + c * 2 + b] === 0) n++;
    nav[r * 360 + c] = n >= 2 ? 1 : 0;
  }
  miastaMapy = M.miasta;
}
function teren(p) {
  const [lo, la] = lonlat(p);
  return siatka[Math.min(359, Math.floor((90 - la) * 2)) * 720 + (Math.floor((lo + 180) * 2) + 720) % 720];
}
const komorka = p => { const [lo, la] = lonlat(p); return Math.max(0, Math.min(179, Math.floor(90 - la))) * 360 + (Math.floor(lo + 180) + 360) % 360; };
const srodek = i => vec(i % 360 - 179.5, 89.5 - Math.floor(i / 360));

function najblizszeMorze(p) {
  const i = komorka(p);
  if (nav[i]) return i;
  const r0 = Math.floor(i / 360), c0 = i % 360;
  let best = -1, bd = 1e9;
  for (let k = 1; k < 25 && best < 0; k++) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== k) continue;
    const r = r0 + a; if (r < 0 || r > 179) continue;
    const j = r * 360 + (c0 + b + 360) % 360;
    if (nav[j]) { const d = ang(p, srodek(j)); if (d < bd) { bd = d; best = j; } }
  }
  return best;
}
function wolnaDroga(a, b) {
  const d = ang(a, b), n = Math.ceil(d / 0.4);
  for (let i = 1; i < n; i++) if (!nav[komorka(slerp(a, b, i / n))]) return false;
  return true;
}
// A* po siatce 1 stopnia, potem prostowanie trasy
function trasa(p, q) {
  const s = najblizszeMorze(p), g = najblizszeMorze(q);
  if (s < 0 || g < 0) return null;
  const cel = nav[komorka(q)] ? q : srodek(g);
  if (wolnaDroga(p, cel)) return [cel];
  const G = new Float32Array(64800).fill(1e9), z = new Int32Array(64800).fill(-1), gp = srodek(g);
  const hk = [], hv = [];
  const push = (v, k) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const j = (i - 1) >> 1; if (hk[j] <= k) break; hk[i] = hk[j]; hv[i] = hv[j]; i = j; } hk[i] = k; hv[i] = v; };
  const pop = () => { const v = hv[0], k = hk.pop(), w = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= n) break; if (j + 1 < n && hk[j + 1] < hk[j]) j++; if (hk[j] >= k) break; hk[i] = hk[j]; hv[i] = hv[j]; i = j; } hk[i] = k; hv[i] = w; } return v; };
  G[s] = 0; push(s, 0);
  const done = new Uint8Array(64800);
  while (hk.length) {
    const i = pop(); if (i === g) break; if (done[i]) continue; done[i] = 1;
    const r = Math.floor(i / 360), c = i % 360, pi = srodek(i);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const rr = r + a; if (rr < 0 || rr > 179) continue;
      const j = rr * 360 + (c + b + 360) % 360; if (!nav[j] || done[j]) continue;
      const pj = srodek(j), n = G[i] + ang(pi, pj);
      if (n < G[j]) { G[j] = n; z[j] = i; push(j, n + ang(pj, gp)); }
    }
  }
  if (z[g] < 0) return null;
  const pts = [cel]; for (let i = z[g]; i >= 0 && i !== s; i = z[i]) pts.push(srodek(i));
  pts.reverse();
  const out = []; let cur = p, i = 0;
  while (i < pts.length) {
    let j = Math.min(pts.length - 1, i + 40);
    while (j > i && !wolnaDroga(cur, pts[j])) j--;
    out.push(pts[j]); cur = pts[j]; i = j + 1;
  }
  return out;
}

// ---------- Swiat ----------
let W = null, ev = [];
const R = () => { W.seed = (W.seed + 0x6D2B79F5) | 0; let t = Math.imul(W.seed ^ (W.seed >>> 15), 1 | W.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const los = a => a[Math.floor(R() * a.length)];
let idx = new Map(), pola = {};
const byId = id => idx.get(id);
const zglos = (typ, p, tekst, x) => ev.push(Object.assign({ typ, p, tekst }, x));

function nowa(o) {
  // o: {gracz, regiony:[...], statki: mnoznik predkosci, punkty, seed}
  W = {
    wersja: 1, t: 0, seed: o.seed || (Math.random() * 1e9) | 0, nid: 1, gracz: o.gracz, statki: o.statki || 0.2, punkty: o.punkty || 'zwykle', poziom: POZIOMY[o.poziom] ? o.poziom : 'normalny',
    alarm: 5, koniec: 0, stop: 0, dr: {}, u: [], f: [], r: [], s: [], w: [],
    m: miastaMapy.map((m, i) => ({ i, n: m[0], p: vec(m[1], m[2]), pop: m[3], pop0: m[3], d: m[4] })),
  };
  for (const d of o.regiony) W.dr[d] = { d, zabici: 0, straty: 0, zapas: Object.assign({}, ZESTAW), ai: d !== o.gracz, plan: { cel: 0, kiedy: 0, faza: 0, nast: 0 } };
  kronika(); tasma(); idx = new Map(); pola = {}; ev = [];
  for (const d in W.dr) if (W.dr[d].ai) rozstawReszte(+d);
  return W;
}
function wczytaj(json) {
  W = typeof json === 'string' ? JSON.parse(json) : json;
  if (!POZIOMY[W.poziom]) W.poziom = 'normalny';   // zapis sprzed poziomow trudnosci
  if (!W.hist) kronika(); if (!W.tasma && W.t <= ALARM[1]) tasma(); idx = new Map(); pola = {}; ev = [];
  for (const a of [W.u, W.f, W.r]) for (const x of a) idx.set(x.id, x);
  for (const u of W.u) if (u.bom !== undefined && u.glow === undefined) u.glow = u.bom;   // zapis sprzed ograniczenia glowic
  for (const x of [...W.u, ...W.f]) if (x.tryb === 'bom') x.tryb = 'atom';   // zapis sprzed misji
  return W;
}

// Kronika tylko dla ekranu koncowego, na przebieg gry nie wplywa. Od alarmu 1:
// hist.w: co 30 s wynik kazdej strony (kolejnosc jak w W.dr), ciosy['kto:miasto'] = [ofiary w mln, wybuchy, czas ostatniego],
// licz[strona] = [odpalone rakiety, stracone cudze, stracone jej wlasne, stracone silosy, wybuchy u niej (na jej ziemi albo w jej miescie na brzegu), z tego tam, gdzie nie bronil zaden silos].
// pelna = 0 w zapisie z wczesniejszej wersji, wczytanym juz w trakcie wojny jadrowej: poczatku nie znamy.
function kronika() {
  W.hist = { od: Math.max(ALARM[1], W.t), w: [], pelna: W.t <= ALARM[1] ? 1 : 0 }; W.ciosy = {}; W.licz = {};
  for (const d in W.dr) W.licz[d] = [0, 0, 0, 0, 0, 0];
}
// Tasma wojny jadrowej dla powtorki, tez bez wplywu na gre. Same liczby calkowite: czas w sekundach od alarmu 1, miejsca w 0,1 stopnia.
// r: po 8 na rakiete [start, strona, skad (0 silos, 1 okret, 2 bombowiec), dlugosc i szerokosc startu, dlugosc i szerokosc celu, koniec],
//    koniec to czas lotu do wybuchu, ujemny do stracenia, 0 gdy rakieta jeszcze leci.
// o: po 3 na zabitych [numer rakiety, miasto, tysiace ludzi]. u: po 5 na zniszczona instalacje [czas, rodzaj, strona, dlugosc, szerokosc].
// W zapisie z wczesniejszej wersji, wczytanym juz po alarmie 1, tasmy nie ma.
const POLE_R = 8, SKAD = ['silo', 'op', 'bom'], INSTALACJE = ['silo', 'radar', 'baza'];
function tasma() { W.tasma = { r: [], o: [], u: [] }; }
const naTasme = p => lonlat(p).map(v => Math.round(v * 10)), odAlarmu = () => Math.round(W.t - ALARM[1]);
function koniecRakiety(r, zbita) { if (W.tasma && r.nr !== undefined) W.tasma.r[r.nr * POLE_R + 7] = Math.max(1, Math.round(W.t - r.t0)) * (zbita ? -1 : 1); }
const zlicz = (d, i) => { if (W.licz[d] && W.licz[d][i] >= 0) W.licz[d][i]++; };

// Strefy rozstawiania: odleglosc od wlasnego i cudzego wybrzeza
function polaDruzyny(d) {
  if (pola[d]) return pola[d];
  const swoje = [], obce = [];
  for (let r = 0; r < 360; r += 3) for (let c = 0; c < 720; c += 3) {
    const g = siatka[r * 720 + c];
    if (g === d) swoje.push(vec(c / 2 - 179.75, 89.75 - r / 2)); else if (W.dr[g]) obce.push(vec(c / 2 - 179.75, 89.75 - r / 2));
  }
  return pola[d] = { swoje, obce, pam: new Map() };
}
function odleglosci(d, p) {
  const f = polaDruzyny(d), k = komorka(p);
  let v = f.pam.get(k); if (v) return v;
  const c = srodek(k); let a = -1, b = -1;
  for (const q of f.swoje) { const x = dot(c, q); if (x > a) a = x; }
  for (const q of f.obce) { const x = dot(c, q); if (x > b) b = x; }
  v = [Math.acos(Math.min(1, a)) / D, Math.acos(Math.max(-1, Math.min(1, b))) / D];
  f.pam.set(k, v); return v;
}
// Zwraca '' albo powod odmowy
function mozna(d, typ, p) {
  if (!(W.dr[d].zapas[typ] > 0)) return 'Nie masz już tych jednostek';
  if (W.alarm < 4) return 'Rozstawianie skończyło się na alarmie 4';
  if (T[typ]) {
    if (teren(p) !== d) return 'To nie jest twoje terytorium';
    for (const u of W.u) if (T[u.k].naziemny && u.d === d && ang(u.p, p) < 1.8) return 'Za blisko innej instalacji';
    return '';
  }
  if (!nav[komorka(p)]) return 'Flota musi stać na morzu';
  const [a, b] = odleglosci(d, p), pod = typ === 'podwodne';
  if (a > (pod ? 70 : 35)) return 'Za daleko od twoich wybrzeży';
  if (b < (pod ? 12 : 9)) return 'Za blisko cudzych wybrzeży';
  for (const f of W.f) if (f.d === d && ang(f.p, p) < 2.5) return 'Za blisko innej floty';
  return '';
}
function jednostka(k, d, p, x) {
  const t = T[k], u = Object.assign({ id: W.nid++, k, d, p, hp: t.hp, cd: R() * 10, wid: 0, znany: {}, q: [] }, x);
  if (t.rakiety) u.rak = t.rakiety;
  if (t.mys) { u.mys = t.mys; u.bom = t.bom; u.glow = t.glow; u.tryb = 'mys'; }   // glow: glowice dla bombowcow
  if (k === 'silo') u.tryb = 'obrona';
  W.u.push(u); idx.set(u.id, u); return u;
}
function postaw(d, typ, p) {
  const e = mozna(d, typ, p); if (e) return e;
  W.dr[d].zapas[typ]--;
  if (T[typ]) { jednostka(typ, d, p); return ''; }
  const f = { id: W.nid++, typ, d, p: p.slice(), kurs: tangent(p, [0, 1, 0]), droga: [], tryb: 'ruch' };
  W.f.push(f); idx.set(f.id, f);
  FLOTY[typ].s.forEach((k, i) => jednostka(k, d, p.slice(), { fid: f.id, nr: i }));
  szyk(f); return '';
}
// Przestawia jednostke bez zdejmowania jej z mapy, wiec tryb, przelaczanie i zapas zostaja. proba: tylko sprawdz.
function przenies(u, p, proba) {
  const f = u.fid ? byId(u.fid) : null, typ = f ? f.typ : u.k, z = W.dr[u.d].zapas, wu = W.u, wf = W.f;
  if (!wu.includes(u)) return 'Tej jednostki już nie ma';
  W.u = wu.filter(x => f ? x.fid !== f.id : x !== u); W.f = wf.filter(x => x !== f); z[typ]++; const e = mozna(u.d, typ, p); W.u = wu; W.f = wf; z[typ]--;
  if (e || proba) return e;
  if (f) { f.p = p.slice(); f.kurs = tangent(p, [0, 1, 0]); szyk(f); for (const x of statkiFloty(f)) x.znany = {}; } else { u.p = p.slice(); u.znany = {}; }
  return '';
}
function cofnij(d) {
  if (W.alarm < 4) return false;
  for (let i = W.u.length - 1; i >= 0; i--) {
    const u = W.u[i]; if (u.d !== d) continue;
    if (u.fid) { const f = byId(u.fid); W.u = W.u.filter(x => x.fid !== f.id); W.f = W.f.filter(x => x !== f); W.dr[d].zapas[f.typ]++; }
    else { W.u.splice(i, 1); W.dr[d].zapas[u.k]++; }
    return true;
  }
  return false;
}
// Rozstawianie automatyczne: najlepsza z wielu losowych prob
function rozstawReszte(d) {
  const z = W.dr[d].zapas, lad = polaDruzyny(d).swoje, miasta = W.m.filter(m => m.d === d);
  const wrogie = W.m.filter(m => m.d !== d && W.dr[m.d]);
  const minOd = (p, a) => a.reduce((x, q) => Math.min(x, ang(p, q.p)), 90);
  for (const typ of ['silo', 'radar', 'baza']) while (z[typ] > 0) {
    let best = null, bw = -1e9;
    const swoi = W.u.filter(u => u.d === d), tacy = swoi.filter(u => u.k === typ);
    for (let i = 0; i < 60; i++) {
      const p = offset(los(lad), R() * 0.6, R() * 6.28); if (mozna(d, typ, p)) continue;
      const od = Math.min(20, minOd(p, tacy)), dm = minOd(p, miasta);
      const w = typ === 'radar' ? od * 1.5 - dm * 0.3 : typ === 'silo' ? Math.min(9, od) * 1.2 - dm * 1.5 : od - dm * 0.4;
      if (w + R() * 3 > bw) { bw = w; best = p; }
    }
    if (!best || postaw(d, typ, best)) z[typ] = 0;
  }
  for (const typ of ['podwodne', 'lotniskowce', 'krazowniki']) while (z[typ] > 0) {
    let best = null, bw = -1e9; const moje = W.f.filter(f => f.d === d);
    for (let i = 0; i < 160; i++) {
      const p = offset(los(lad), (typ === 'podwodne' ? 68 : 33) * Math.sqrt(R()), R() * 6.28); if (mozna(d, typ, p)) continue;
      const w = Math.min(14, minOd(p, moje)) - (typ === 'krazowniki' ? odleglosci(d, p)[0] : minOd(p, wrogie) * (typ === 'podwodne' ? 1.2 : 0.6)) + R() * 8;
      if (w > bw) { bw = w; best = p; }
    }
    if (!best || postaw(d, typ, best)) z[typ] = 0;
  }
}

// ---------- Rozkazy ----------
const flota = u => u.fid ? byId(u.fid) : null;
const statkiFloty = f => W.u.filter(u => u.fid === f.id);
function plyn(f, p) { if (W.alarm > 4) return 'Floty ruszą od alarmu 4'; const t = trasa(f.p, p); if (!t) return 'Nie ma tam drogi wodnej'; f.droga = t; return ''; }
function trybSilosu(u, tryb) { if (u.tryb === tryb) return; u.tryb = tryb; u.cd = SILOS_PRZELACZ; u.prze = W.t + SILOS_PRZELACZ; u.q = []; }
// Tylko dla interfejsu: ile sekund silos bedzie sie jeszcze przelaczal; 0, gdy gotowy albo tylko przeladowuje.
// Starsze zapisy nie maja pola prze, wtedy wnioskujemy z trybu, czasu i liczby rakiet.
function przelaczanie(u) {
  if (u.k !== 'silo' || u.cd <= 0) return 0;
  return (u.prze !== undefined ? W.t < u.prze : u.tryb === 'obrona' ? u.cd > T.silo.prz : u.cd > SILOS_ODPAL || u.rak === T.silo.rakiety) ? u.cd : 0;
}
// Tylko dla interfejsu: o ktorej uderzy w p rakieta jednostki u. nr: miejsce w kolejce, domyslnie nastepne wolne.
// Liczy przelaczanie silosu, przeladowanie, kolejke, czekanie na alarm 1, dolot bombowca i lot rakiety.
function dolot(u, p, nr) {
  const d = ang(u.p, p), n = nr === undefined ? u.q.length : nr, od = x => Math.max(W.t + x, ALARM[1]);
  if (u.k === 'silo') return od(u.tryb === 'atak' ? u.cd : SILOS_PRZELACZ) + n * SILOS_ODPAL + czasLotu(d);
  if (u.k === 'op') return od(u.cd) + n * 60 + czasLotu(d);
  return od((u.k === 'bom' ? 0 : (u.start || 0) + 45 * n) + Math.max(0, d - T.bom.zasiegRakiet) / T.bom.v) + czasLotu(Math.min(d, T.bom.zasiegRakiet));
}
// Tylko dla interfejsu: ile wskazanych celow watahy wypadnie z zasiegu przed startem, gdy poplynie ta droga. Ten sam ruch co w krok(), na kopii.
function przepadna(f, droga) {
  const g = { p: f.p, kurs: f.kurs, droga: droga.slice() }, n = FLOTY[f.typ].s.length, s = statkiFloty(f).map(u => ({ nr: u.nr, p: u.p, cd: u.cd, q: u.q.slice() })).filter(u => u.q.length), kon = W.koniec || ALARM[1] + KONIEC_PO;
  let ile = 0, plynie = 0; for (let t = W.t + DT; t < kon && s.some(u => u.q.length); t += DT) {
    if (g.droga.length) { if (idz(g, g.droga[0], FLOTY[f.typ].v * W.statki * DT)) g.droga.shift(); plynie = 1; }
    if (plynie && t >= ALARM[1]) { plynie = 0; const az = Math.atan2(g.kurs[1], g.kurs[0]); for (const u of s) u.p = offset(g.p, 0.9, az + u.nr / n * 6.283); }
    for (const u of s) {
      u.cd = Math.max(0, u.cd - DT); if (t < ALARM[1] || !u.q.length) continue;
      const q = u.q.filter(o => ang(u.p, o.p) <= T.op.zasiegRakiet); ile += u.q.length - q.length; u.q = q; if (u.cd <= 0 && q.length) { q.shift(); u.cd = 60; }
    }
  }
  return ile;
}
// Prawdziwy zasieg samolotu w stopniach: tak daleko doleci i jeszcze wroci, zgodnie z zawracaniem w krokLotu.
// rodzaj: 'mys', 'lad' (bombowiec z glowica na cel ladowy, odpala z 20 stopni), 'okret' (krazy w tej odleglosci i strzela, gdy ktos go widzi), 'punkt'.
// x: samolot juz w powietrzu; bez niego liczymy start z pelnym bakiem.
const ZAPAS = 2.5, DOSIEG = { mys: 0, lad: T.bom.zasiegRakiet, okret: T.bom.bron * 0.7, punkt: 0 };
function zasiegLotu(rodzaj, x) {
  const l = x && lotnisko(x), f = x ? x.paliwo : T[rodzaj === 'mys' ? 'mys' : 'bom'].paliwo;
  return Math.max(0, (x && !l ? f : (f - (l ? ang(l.p, x.p) : 0) - ZAPAS) / 2) - 0.15) + DOSIEG[rodzaj];
}
// Misje samolotow. k: ktory samolot, atom: leci z glowica, pole: co obejmie po doleceniu [nazwa, stopnie].
// Rozkaz bez misji (komputer, starsze zapisy) dziala jak dawniej: atom to atak, reszta to patrol.
const POSCIG = 9;   // tak daleko od punktu patrolu mysliwiec goni samoloty
const MISJE = {
  atom:  { k: 'bom', n: 'Atak nuklearny', atom: 1, pole: [] },
  patA:  { k: 'bom', n: 'Patrol nuklearny', atom: 1, pole: [['Głowica', T.bom.zasiegRakiet]] },
  patK:  { k: 'bom', n: 'Patrol konwencjonalny', pole: [['Atak na okręty', T.bom.bron]] },
  mys:   { k: 'mys', n: 'Patrol myśliwców', pole: [['Przechwytuje', POSCIG], ['Widzi', T.mys.radar]] },
  zwiad: { k: 'mys', n: 'Zwiad', pole: [['Widzi', T.mys.radar]] },
};
// Ile sekund samolot pokrazy nad punktem odleglym o d stopni od lotniska, zanim zawroci
const czasPatrolu = (k, d) => Math.max(0, (T[k].paliwo - ZAPAS - 2 * d) / T[k].v);
const rodzajLotu = (k, cel) => k === 'mys' ? 'mys' : cel.misja === 'patA' ? 'punkt' : cel.atom ? 'lad' : cel.uid ? 'okret' : 'punkt';
// cel: {p, uid?} ; dla silosow i okretow podwodnych kolejkuje rakiete
function rakietaRozkaz(u, cel) {
  if (W.alarm > 2) return 'Cele rakiet można wskazywać od alarmu 2';   // rakiety ruszaja dopiero przy alarmie 1
  if (u.q.length >= u.rak) return 'Wszystkie rakiety mają już cele';
  if (u.k === 'op' && ang(u.p, cel.p) > T.op.zasiegRakiet) return 'Cel poza zasięgiem (' + T.op.zasiegRakiet + '°)';
  u.q.push({ p: cel.p.slice() }); return '';
}
function startRozkaz(u, k, cel) {
  if (W.alarm > 3) return 'Lotnictwo startuje od alarmu 3';
  if (k === 'bom' && cel.atom && u.q.filter(x => x.k === 'bom' && x.atom).length >= u.glow) return 'Nie ma już głowic, zostaje patrol konwencjonalny';
  if (u.q.filter(x => x.k === k).length >= u[k]) return k === 'mys' ? 'Brak myśliwców' : 'Brak bombowców';
  if (ang(u.p, cel.p) > zasiegLotu(rodzajLotu(k, cel))) return 'Za daleko, zabraknie paliwa na powrót';
  u.q.push({ k, p: cel.p.slice(), uid: cel.uid || 0, atom: cel.atom ? 1 : 0, misja: cel.misja || '' }); return '';
}
// Ile sekund bombowiec z glowica poczeka jeszcze w bazie, zeby doleciec akurat na alarm 1. Wczesniej krazylby pod ogniem silosow.
function doStartu(u, o) {
  if (W.alarm === 1 || o.k !== 'bom' || !o.atom) return 0;
  return Math.max(0, ALARM[1] - W.t - Math.max(0, ang(u.p, o.p) - (o.misja === 'patA' ? 0 : T.bom.zasiegRakiet)) / T.bom.v);
}
function lotRozkaz(u, cel) { u.cel = cel.p.slice(); u.uid = cel.uid || 0; u.atom = cel.atom && u.bomba ? 1 : 0; u.misja = cel.misja || ''; u.punkt = 0; u.powrot = 0; return ''; }
// Patrol nuklearny: najcenniejszy znany cel w kole wokol punktu patrolu. Miast nie rusza, nie strzela obok swoich ani drugi raz w to samo.
const WAGA = { silo: 4, baza: 3, lot: 3, op: 2, kr: 2, radar: 1 };
function celPatrolu(u) {
  let best = null, bw = 0;
  for (const x of W.u) {
    if (x.d === u.d || x.hp <= 0 || !WAGA[x.k] || !(T[x.k].naziemny ? x.znany[u.d] : widzi(u.d, x))) continue;
    const d = ang(u.p, x.p), w = WAGA[x.k] - d / 100; if (w <= bw || d >= T.bom.zasiegRakiet || ang(u.cel, x.p) >= T.bom.zasiegRakiet) continue;
    if (W.r.filter(r => r.d === u.d && ang(r.b, x.p) < 1.5).length >= (T[x.k].naziemny ? x.hp : 1)) continue;
    if (W.m.some(m => m.d === u.d && m.pop > 0.1 && ang(m.p, x.p) < WYBUCH) || W.u.some(y => y.d === u.d && ang(y.p, x.p) < WYBUCH)) continue;
    bw = w; best = x;
  }
  return best;
}
// Przed alarmem 1 bombowiec z glowica czeka poza ogniem: z dala od celu i od znanych silosow
const czeka = (u, d) => W.alarm > 1 && (d < T.silo.bron + 3 || W.u.some(x => x.k === 'silo' && x.d !== u.d && x.znany[u.d] && ang(x.p, u.p) < T.silo.bron + 3));

// ---------- Krok ----------
function szyk(f) {
  const s = statkiFloty(f), az = Math.atan2(f.kurs[1], f.kurs[0]);
  s.forEach(u => { const n = FLOTY[f.typ].s.length; u.p = offset(f.p, 0.9, az + u.nr / n * 6.283); u.kurs = f.kurs; });
}
function idz(o, q, st) {   // przesuwa o.p ku q; true gdy dotarl
  const d = ang(o.p, q); if (d <= st) { o.p = q.slice(); return true; }
  o.kurs = tangent(o.p, q);
  o.p = slerp(o.p, q, st / d); return false;
}
function odpal(u, cel, k) {
  const d = ang(u.p, cel), r = { id: W.nid++, k: 'rakieta', d: u.d, a: u.p.slice(), b: cel.slice(), p: u.p.slice(), t0: W.t, dur: czasLotu(d), h: 0.03 + 0.28 * d / 180, alt: 0, s: 0, wid: 0, zr: k };
  W.r.push(r); idx.set(r.id, r);
  if (W.tasma) { r.nr = W.tasma.r.length / POLE_R; W.tasma.r.push(odAlarmu(), u.d, SKAD.indexOf(k), ...naTasme(r.a), ...naTasme(r.b), 0); }
  zlicz(u.d, 0); zglos('start', r.a, '', { d: u.d, zr: k });
}
// Jeden promien razenia dla wszystkiego [st.]; na mapie wybuch jest biala kula dokladnie tej wielkosci.
const WYBUCH = 2.5;
function wybuch(p, d, nr) {
  const slad = { p: p.slice(), t: W.t, o: 0 }; W.w.push(slad);   // o: ofiary w mln, dla wielkosci wybuchu na mapie
  if (W.w.length > 700) W.w.shift();
  let ofiary = 0, naj = null, ile = 0;
  for (const m of W.m) {
    const x = ang(p, m.p); if (x > WYBUCH) continue;
    const n = m.pop * 0.42 * (1 - x / WYBUCH); m.pop -= n;
    if (W.dr[m.d]) W.dr[m.d].straty += n;
    if (m.d !== d && W.dr[m.d]) W.dr[d].zabici += n;
    if (W.dr[m.d] && n >= 0.05) { const c = W.ciosy[d + ':' + m.i] || (W.ciosy[d + ':' + m.i] = [0, 0, 0]); c[0] = Math.round((c[0] + n) * 100) / 100; c[1]++; c[2] = Math.round(W.t); }
    if (W.tasma && W.dr[m.d] && n >= 0.0005) W.tasma.o.push(nr, m.i, Math.round(n * 1000));
    ofiary += n; if (n > ile) { ile = n; naj = m; }
  }
  const u0 = teren(p) || (ile >= 0.05 ? naj.d : 0); zlicz(u0, 4); if (!W.u.some(u => u.k === 'silo' && u.d === u0 && u.tryb === 'obrona' && !przelaczanie(u) && ang(p, u.p) < T.silo.bron)) zlicz(u0, 5);
  for (const u of W.u) if (u.hp > 0 && ang(p, u.p) < WYBUCH) { u.hp -= T[u.k].naziemny ? 1 : 9; if (u.hp <= 0) stracony(u, d); }
  slad.o = Math.round(ofiary * 100) / 100;
  zglos('wybuch', p.slice(), naj && ofiary >= 0.1 ? `${naj.n}: ${ofiary.toFixed(1).replace('.', ',')} mln ofiar` : '', { d, ofiary, dm: naj ? naj.d : 0 });
}
function stracony(u, kto) {
  if (W.tasma && W.alarm === 1 && T[u.k].naziemny) W.tasma.u.push(odAlarmu(), INSTALACJE.indexOf(u.k), u.d, ...naTasme(u.p));
  if (u.k === 'silo') zlicz(u.d, 3); zglos('strata', u.p.slice(), T[u.k].n, { d: u.d, k: u.k, wid: u.wid, kto }); }
function strzel(u, cel) {
  const sz = (SZANSA[u.k] || {})[cel.k] || 0;
  u.cd = T[u.k].prz;
  if (u.k === 'op' || u.k === 'bom' || u.k === 'kr') u.jawny = W.t + 60;
  W.s.push({ a: u.p.slice(), h0: T[u.k].lata ? 0.02 : 0, uid: cel.id, b: cel.p.slice(), h1: cel.alt || (T[cel.k] && T[cel.k].lata ? 0.02 : 0), t0: W.t, dur: 3 + ang(u.p, cel.p) * 0.5, tr: R() * 100 < sz ? 1 : 0, d: u.d });
}
const widzi = (d, x) => (x.wid >> d) & 1;

// Kto kogo widzi. Najgoretsza petla symulacji, stad plaskie tablice: x, y, z, cos zasiegu.
const ZR = Array.from({ length: 7 }, () => ({ rad: new Float64Array(4096), nr: 0, son: new Float64Array(1024), ns: 0 }));
function dopisz(buf, n, p, st) { if (n * 4 + 4 > buf.length) return n; buf[n * 4] = p[0]; buf[n * 4 + 1] = p[1]; buf[n * 4 + 2] = p[2]; buf[n * 4 + 3] = Math.cos(st * D); return n + 1; }
function wZasiegu(buf, n, p) {
  const x = p[0], y = p[1], z = p[2];
  for (let i = 0, k = n * 4; i < k; i += 4) if (buf[i] * x + buf[i + 1] * y + buf[i + 2] * z > buf[i + 3]) return true;
  return false;
}
function wzrok() {
  const ds = Object.keys(W.dr).map(Number); let wszyscy = 0;
  for (const d of ds) { ZR[d].nr = ZR[d].ns = 0; wszyscy |= 1 << d; }
  if (W.alarm <= 4) for (const u of W.u) {
    const z = ZR[u.d]; z.nr = dopisz(z.rad, z.nr, u.p, T[u.k].radar);
    if (u.k === 'lot' || u.k === 'op') z.ns = dopisz(z.son, z.ns, u.p, u.k === 'lot' ? 5 : 3);
  }
  const licz = x => {
    if (x.jawny > W.t) return x.wid = wszyscy;
    let w = 1 << x.d; const op = x.k === 'op';
    if (W.alarm <= 4) for (const d of ds) if (d !== x.d) { const z = ZR[d]; if (op ? wZasiegu(z.son, z.ns, x.p) : wZasiegu(z.rad, z.nr, x.p)) w |= 1 << d; }
    return x.wid = w;
  };
  for (const u of W.u) { const w = licz(u); if (w !== 1 << u.d) for (const d of ds) if (d !== u.d && (w >> d) & 1) u.znany[d] = [W.t, u.p]; }
  for (const r of W.r) licz(r);
}

function najblizszyWrog(u, zasieg, filtr) {
  const sz = SZANSA[u.k]; let best = null, bd = zasieg;
  for (const x of W.u) if (x.d !== u.d && x.hp > 0 && sz[x.k] && widzi(u.d, x) && (!filtr || filtr(x))) { const d = ang(u.p, x.p); if (d < bd) { bd = d; best = x; } }
  return best;
}
function krokJednostki(u) {
  const t = T[u.k]; u.cd = Math.max(0, u.cd - DT);
  const f = flota(u);
  if (u.k === 'silo') {
    if (u.tryb === 'obrona') { if (u.cd <= 0) {
      const cele = W.r.filter(r => r.d !== u.d && r.alt < PULAP && widzi(u.d, r) && ang(u.p, r.p) < t.bron);
      const c = cele.length ? los(cele) : W.alarm <= 3 ? najblizszyWrog(u, t.bron) : null;
      if (c) strzel(u, c); else u.cd = 1;
    } } else if (u.cd <= 0) {
      if (W.alarm === 1 && u.q.length && u.rak > 0) { odpal(u, u.q.shift().p, 'silo'); u.rak--; u.cd = SILOS_ODPAL; u.jawny = W.t + 1e6; }
      if (u.rak <= 0) trybSilosu(u, 'obrona');
    }
    return;
  }
  if (u.k === 'baza' || u.k === 'lot') {
    u.start = Math.max(0, (u.start || 0) - DT);
    const nr = u.start <= 0 ? u.q.findIndex(o => !doStartu(u, o)) : -1;   // czekajace z glowica nie blokuja reszty
    if (nr >= 0) {
      const o = u.q.splice(nr, 1)[0];
      if (u[o.k] > 0) {
        u[o.k]--; u.start = 45;
        const n = jednostka(o.k, u.d, u.p.slice(), { cel: o.p, uid: o.uid, paliwo: T[o.k].paliwo, dom: u.id, atom: o.atom, misja: o.misja || '', kurs: tangent(u.p, o.p) });
        if (o.atom && o.k === 'bom') { n.bomba = 1; u.glow--; }   // na okrety bombowiec leci bez glowicy
      }
    }
    if (u.k === 'baza' && u.mys < T.baza.mys) { u.odn = (u.odn || 0) + DT; if (u.odn > 600) { u.odn = 0; u.mys++; } }
  }
  // Flota mogla odplynac po wskazaniu celu: cele poza zasiegiem wypadaja z kolejki
  if (u.k === 'op' && W.alarm === 1 && u.q.length) {
    const n = u.q.length; u.q = u.q.filter(o => ang(u.p, o.p) <= T.op.zasiegRakiet);
    if (u.q.length < n && u.d === W.gracz) zglos('wypadly', u.p.slice(), '', { ile: n - u.q.length });
  }
  if (u.k === 'op' && W.alarm === 1 && u.cd <= 0 && u.q.length && u.rak > 0) {
    odpal(u, u.q.shift().p, 'op'); u.rak--; u.cd = 60; u.jawny = W.t + 150; return;
  }
  if (t.lata) return krokLotu(u, t);
  if (u.cd <= 0 && t.bron && W.alarm <= 3) {
    if (u.k === 'op' && f && f.cisza) return;
    const c = najblizszyWrog(u, t.bron); if (c) strzel(u, c); else u.cd = 1 + R();
  }
}
function lotnisko(u) {
  let best = null, bd = 1e9;
  for (const x of W.u) if (x.d === u.d && x.hp > 0 && (x.k === 'baza' || x.k === 'lot')) { const d = ang(x.p, u.p); if (d < bd) { bd = d; best = x; } }
  return best;
}
function krokLotu(u, t) {
  u.paliwo -= t.v * DT;
  if (u.paliwo <= 0) { u.hp = 0; zglos('strata', u.p.slice(), T[u.k].n + ': brak paliwa', { d: u.d, k: u.k }); return; }
  const cel = u.uid ? byId(u.uid) : null;
  if (u.uid && (!cel || cel.hp <= 0)) { u.uid = 0; if (u.k === 'bom' && (u.misja === 'atom' || (!u.atom && !u.misja))) u.powrot = 1; }   // celu juz nie ma: glowica wraca do bazy
  if (u.punkt && (!u.uid || !cel || !widzi(u.d, cel) || ang(cel.p, u.punkt) > POSCIG + 3)) { u.uid = 0; u.cel = u.punkt; u.punkt = 0; }   // koniec poscigu: z powrotem na punkt patrolu
  else if (cel && widzi(u.d, cel)) u.cel = cel.p.slice();
  // Sprawdzanie paliwa na powrot, co sekunde
  if (!u.powrot && Math.abs(W.t % 1) < DT / 2) { const l = lotnisko(u); if (l && ang(l.p, u.p) + ZAPAS > u.paliwo) u.powrot = 1; }
  if (u.powrot) {
    const l = lotnisko(u); if (!l) { u.powrot = 0; } else {
      if (idz(u, l.p, t.v * DT)) { l[u.k]++; if (u.bomba) l.glow++; u.hp = -1; }
    }
  } else {
    const d = ang(u.p, u.cel);
    if (u.k === 'bom' && u.bomba && u.misja === 'patA') {
      const c = W.alarm === 1 && Math.abs(W.t % 1) < DT / 2 ? celPatrolu(u) : null;
      if (c) { odpal(u, c.p, 'bom'); u.bomba = 0; u.atom = 0; u.powrot = 1; u.jawny = W.t + 60; }
      else if (W.alarm === 1 ? d > 1.2 : d > 1.2 && !czeka(u, 99)) idz(u, u.cel, t.v * DT); else krazenie(u, t);
    } else if (u.k === 'bom' && u.atom && u.bomba) {
      if (d < T.bom.zasiegRakiet && W.alarm === 1) { odpal(u, u.cel, 'bom'); u.bomba = 0; u.atom = 0; u.powrot = 1; u.jawny = W.t + 60; }
      else if (d > 1 && !czeka(u, d)) idz(u, u.cel, t.v * DT); else krazenie(u, t);
    } else if (cel && u.k === 'bom' && d < t.bron * 0.7) krazenie(u, t);
    else if (d > 1.2) idz(u, u.cel, t.v * DT);
    else if (u.misja === 'zwiad') u.powrot = 1; else krazenie(u, t);
  }
  if (u.cd <= 0 && W.alarm <= 3 && !(u.k === 'bom' && u.atom)) {
    const c = cel && widzi(u.d, cel) && SZANSA[u.k][cel.k] && ang(cel.p, u.p) < t.bron ? cel : najblizszyWrog(u, t.bron);
    if (c) strzel(u, c); else {
      u.cd = 1 + R();
      if (u.k === 'mys' && !u.uid && !u.powrot && u.misja !== 'zwiad') { const g = najblizszyWrog(u, POSCIG, x => T[x.k].lata && ang(x.p, u.cel) < POSCIG); if (g) { u.uid = g.id; u.punkt = u.cel; } }
    }
  }
}
function krazenie(u, t) {
  const k = u.kurs || tangent(u.p, [0, 1, 0]), b = cross(u.p, k), s = t.v * DT * D;
  const kk = norm([k[0] + b[0] * s * 40, k[1] + b[1] * s * 40, k[2] + b[2] * s * 40]);
  u.p = norm([u.p[0] + kk[0] * s, u.p[1] + kk[1] * s, u.p[2] + kk[2] * s]); u.kurs = kk;
}

function krok() {
  if (W.stop) return;
  W.t += DT;
  const a = [1, 2, 3, 4, 5].find(x => W.t >= ALARM[x]);
  if (a !== W.alarm) {
    const reszta = a === 3 && W.dr[W.gracz] ? Object.assign({}, W.dr[W.gracz].zapas) : null;
    if (a === 3) for (const d in W.dr) rozstawReszte(+d);   // przed zmiana alarmu, bo mozna() od alarmu 3 odmawia
    W.alarm = a; zglos('alarm', null, '', { a, reszta });
    if (a === 1) W.koniec = W.t + KONIEC_PO;
  }
  if (W.alarm <= 4) for (const f of W.f) if (f.droga.length) {
    f.ruszyla = 1;   // tylko dla interfejsu
    if (idz(f, f.droga[0], FLOTY[f.typ].v * W.statki * DT)) f.droga.shift();
    szyk(f);
  }
  for (const u of W.u.slice()) if (u.hp > 0) krokJednostki(u);
  for (const s of W.s) if (!s.koniec && W.t >= s.t0 + s.dur) {
    s.koniec = 1; const c = byId(s.uid);
    if (s.tr && c && c.hp !== 0) {
      if (c.k === 'rakieta') { if (!c.zbita) { zlicz(s.d, 1); zlicz(c.d, 2); koniecRakiety(c, 1); } c.zbita = 1; zglos('zbita', c.p.slice(), '', { alt: c.alt, d: s.d, wid: c.wid, dc: c.d }); }
      else { c.hp--; if (c.hp <= 0) stracony(c, s.d); }
    }
  }
  W.s = W.s.filter(s => !s.koniec);
  for (const r of W.r) {
    const x = Math.min(1, (W.t - r.t0) / r.dur); r.s = x * (0.55 + 0.45 * x); r.p = slerp(r.a, r.b, r.s); r.alt = r.h * Math.sin(Math.PI * r.s);
    if (x >= 1 && !r.zbita) { r.zbita = 1; koniecRakiety(r); wybuch(r.b, r.d, r.nr); }
  }
  if (W.r.some(r => r.zbita)) W.r = W.r.filter(r => !r.zbita || !idx.delete(r.id));
  if (W.u.some(u => u.hp <= 0)) {
    W.u = W.u.filter(u => u.hp > 0 || !idx.delete(u.id));
    W.f = W.f.filter(f => W.u.some(u => u.fid === f.id) || !idx.delete(f.id));
  }
  if (Math.abs(W.t % 1) < DT / 2) wzrok();
  for (const d in W.dr) if (W.dr[d].ai && Math.abs((W.t + 5 - d % 5) % 5) < DT / 2) mysl(+d);   // kazda strona w innej sekundzie, zeby nie zatrzymywac obrazu
  if (Math.abs(W.t % 5) < DT / 2) koniecGry();
}
// Glowice, ktore da sie jeszcze wystrzelic. Zapas na lotniskach liczy sie, dopoki strona ma choc jeden bombowiec.
function glowice(d) {
  let n = 0; for (const e in W.dr) if (!d || +e === d) {
    let zapas = 0, bom = 0; for (const u of W.u) if (u.d === +e) { n += (u.rak || 0) + (u.bomba || 0); zapas += u.glow || 0; bom += u.k === 'bom' ? 1 : u.bom || 0; }
    if (bom) n += zapas;
  }
  return n;
}
function koniecGry() {
  if (W.alarm > 1) return;
  const h = W.hist; if (W.t >= h.od + 30 * h.w.length) h.w.push(Object.keys(W.dr).map(d => Math.round(wynik(d))));
  const n = glowice(0);
  if (!W.start0) W.start0 = Math.max(1, n + W.r.length);
  if (n <= W.start0 * 0.2 && W.koniec > W.t + KONIEC_RESZTKI) { W.koniec = W.t + KONIEC_RESZTKI; zglos('odliczanie', null, 'Zostało mniej niż 20% głowic. Koniec za ' + KONIEC_RESZTKI / 60 + ' minut'); }
  if (n === 0 && !W.r.length) W.koniec = Math.min(W.koniec, W.t);
  if (W.t >= W.koniec) { W.stop = 1; zglos('koniec', null, ''); }
}
function wynik(d, x = W.dr[d]) {   // x: stan strony z innej chwili, dla powtorki
  const z = 100 - x.straty;
  return W.punkty === 'ocalali' ? z : W.punkty === 'zaglada' ? x.zabici : 2 * x.zabici - x.straty;
}

// ---------- Komputerowy przeciwnik ----------
// Gra wedlug tych samych regul co czlowiek: te same zapasy, zasiegi i czasy. O instalacjach i okretach wie tyle, ile sam wykryl (znany, widzi),
// miasta i starty rakiet widac kazdemu. Poziomy roznia sie tylko jakoscia decyzji i tempem:
// co: co ile sekund podejmuje decyzje; cios: pierwszy start w sekundach po alarmie 1 [od, do]; obrona: ile silosow trzyma w obronie;
// inst: ile milionow ofiar jest warta trafiona instalacja; zgranie: okrety i bombowce uderzaja razem z silosami; szum: 0 to najlepszy cel, 1 prawie dowolny; okrety: jak chetnie traci bombowce na okrety;
// patrol: szansa przy kazdej decyzji, ze baza wysle bombowiec z glowica na patrol nad wykryte silosy. Z 4 silosami w obronie to odpowiedz na atak wszystkimi silosami naraz.
const POZIOMY = {
  latwy:    { n: 'Łatwy',    co: 120, cios: [240, 300], obrona: 0, zgranie: 0, szum: 1,   inst: 10, okrety: 0.6 },
  normalny: { n: 'Normalny', co: 5,   cios: [60, 300],  obrona: 2, zgranie: 1, szum: 0.5, inst: 5,  okrety: 0 },
  trudny:   { n: 'Trudny',   co: 5,   cios: [60, 120],  obrona: 4, zgranie: 1, szum: 0,   inst: 1,  okrety: 0, patrol: 0.03 },
};
const FALA = 600;   // tyle sekund po pierwszym starcie rakiety z silosow, okretow i bombowcow maja spasc razem
const koniecWojny = () => W.koniec || ALARM[1] + KONIEC_PO;
// Najlepszy cel dla jednostki u: spodziewane ofiary z poprawka na rakiety, ktore juz tam leca, i na wykryte silosy obok
function wybierzCel(d, wrog, u, zasieg, P) {
  const lecace = []; for (const r of W.r) if (r.d === d) lecace.push(r.b); for (const x of W.u) if (x.d === d) for (const o of x.q) if (!o.k || o.atom) lecace.push(o.p);
  const wDrodze = (q, r = 1.5) => { let n = 0; for (const p of lecace) if (ang(p, q) < r) n++; return n; };
  const silosy = P.szum < 0.5 ? W.u.filter(x => x.d === wrog && x.k === 'silo' && x.znany[d]) : [], koniec = koniecWojny();
  let best = null, bw = 0;
  const ocen = (c, gora, licz) => { const s = 1 - P.szum * R(); if (gora * s <= bw) return; const w = licz() * s; if (w > bw && (!P.zgranie || dolot(u, c.p) <= koniec)) { bw = w; best = c; } };   // gora: najwyzej tyle moze byc wart, dokladny rachunek jest drogi
  // Bombowiec: szansa, ze doleci na odleglosc strzalu obok wykrytych silosow i niedawno widzianych krazownikow
  const obrona = P.zgranie && u.mys !== undefined ? W.u.filter(x => x.d !== d && x.znany[d] && (x.k === 'silo' || (x.k === 'kr' && W.t - x.znany[d][0] < 600))) : [];
  const doleci = q => {
    const a = ang(u.p, q), k = a - T.bom.zasiegRakiet; let sz = 1; if (obrona.length) for (let i = 1; i < k; i += 2) { const p = slerp(u.p, q, i / a); for (const x of obrona) if (ang(x.znany[d][1], p) < T[x.k].bron) sz *= x.k === 'silo' ? 0.75 : 0.65; }
    return sz;
  };
  const przejdzie = q => { let n = 0; for (const s of silosy) if (ang(s.p, q) < T.silo.bron) n++; return 1 / (1 + 0.2 * n); };
  for (const m of W.m) if (m.d === wrog && m.pop > 0.4 && ang(u.p, m.p) < zasieg) ocen(m, m.pop, () => { const p = przejdzie(m.p) * doleci(m.p); return m.pop * p * Math.pow(1 - 0.42 * p, wDrodze(m.p)); });
  for (const x of W.u) if (x.d === wrog && T[x.k].naziemny && x.znany[d] && ang(u.p, x.p) < zasieg) ocen(x, P.inst, () => doleci(x.p) * P.inst * (x.k === 'silo' ? 1 : 0.6) * (wDrodze(x.p, WYBUCH) < T[x.k].hp ? 1 : 0.1));
  return best;
}
function mysl(d) {
  const x = W.dr[d], pl = x.plan, P = POZIOMY[x.poziom || W.poziom] || POZIOMY.normalny, wrogowie = Object.keys(W.dr).map(Number).filter(e => e !== d);
  if (!wrogowie.length || W.alarm === 5 || W.t % P.co >= 5) return;
  const zostalo = e => W.m.reduce((s, m) => s + (m.d === e ? m.pop : 0), 0);
  if (!pl.cel || zostalo(pl.cel) < 25) { const z = wrogowie.filter(e => zostalo(e) >= 25); pl.cel = los(z.length ? z : wrogowie); }
  const moje = W.u.filter(u => u.d === d), bazy = moje.filter(u => u.mys !== undefined);
  // Floty: powoli na pozycje, z ktorych siegna celu
  if (!pl.floty) {
    pl.floty = 1; const m = W.m.filter(c => c.d === pl.cel);
    for (const f of W.f) if (f.d === d && f.typ !== 'krazowniki') {
      let best = null, bd = 1e9; if (P.zgranie && f.typ === 'podwodne') f.cisza = 1;   // torpedy zdradzilyby pozycje przed uderzeniem
      for (let i = 0; i < 40; i++) { const p = offset(f.p, 14 * Math.sqrt(R()), R() * 6.28); if (!nav[komorka(p)]) continue; let s = 0; for (const c of m) s += Math.max(12, ang(p, c.p)) * c.pop; if (s < bd) { bd = s; best = p; } }
      if (best) plyn(f, best);
    }
  }
  if (W.alarm <= 3 && W.t > pl.nast) {
    pl.nast = W.t + 90 + R() * 120;
    const b = bazy.filter(u => u.mys > 1);
    if (b.length) { const u = los(b), z = zasiegLotu('mys') - 0.1, m = W.m.filter(c => c.d === pl.cel && ang(c.p, u.p) < 55), c = m.length && los(m); startRozkaz(u, 'mys', { p: c ? slerp(u.p, c.p, Math.min(1, z / Math.max(1, ang(u.p, c.p)))) : offset(u.p, z * (0.5 + 0.5 * R()), R() * 6.28) }); }
    // Bombowce na zauwazone okrety: madrzejszy komputer wysyla tylko te, dla ktorych nie ma juz glowic
    const s = W.u.filter(u => u.d !== d && (u.k === 'kr' || u.k === 'lot') && widzi(d, u));
    if (s.length && R() < 0.6) { const c = los(s), u = bazy.find(v => v.bom > (R() < P.okrety ? 2 : v.glow) && ang(v.p, c.p) < 50); if (u) startRozkaz(u, 'bom', { p: c.p, uid: c.id }); }
  }
  if (W.alarm > 2) return;
  if (!pl.kiedy) pl.kiedy = ALARM[1] + P.cios[0] + R() * (P.cios[1] - P.cios[0]);
  if (W.alarm === 1 && x.straty > 6 && pl.kiedy > W.t + 120) pl.kiedy = W.t + R() * 120;       // odwet
  const silosy = moje.filter(u => u.k === 'silo'), cel = (u, zasieg, kto) => { for (const e of kto || [pl.cel, ...wrogowie]) { const c = wybierzCel(d, e, u, zasieg, P); if (c) return c; } return null; };
  if (P.zgranie) {
    // Podzial silosow: w obronie zostaja te, ktore oslaniaja najwiecej wlasnych ludzi. Przelaczanie zaczyna sie z gory, zeby zdazyc na pierwszy cios.
    const ludzie = u => W.m.reduce((s, m) => s + (m.d === d && ang(m.p, u.p) < T.silo.bron ? m.pop : 0), 0);
    if (!pl.podzial && W.t >= pl.kiedy - SILOS_PRZELACZ) { pl.podzial = 1; silosy.map(u => [ludzie(u), u]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, silosy.length - P.obrona)).forEach(a => trybSilosu(a[1], 'atak')); }
    // Nic juz nie nadlatuje: obrona przestaje byc potrzebna, reszta silosow tez strzela
    if (W.alarm === 1) {
      if (!pl.cisza || W.r.some(r => r.d !== d && widzi(d, r))) pl.cisza = W.t;
      if (W.t > pl.kiedy + FALA && (W.t - pl.cisza > 240 || W.t > koniecWojny() - 1500)) for (const u of silosy) if (u.tryb === 'obrona' && u.rak > 0) trybSilosu(u, 'atak');
    }
  } else silosy.forEach((u, i) => { if (u.tryb === 'obrona' && u.rak > 0 && W.t - pl.kiedy > (i % 2 ? 420 : 60) + i * 20) trybSilosu(u, 'atak'); });
  const fala = pl.kiedy + FALA;
  // Bombowiec leci dlugo, wiec startuje tyle wczesniej, zeby jego rakieta spadla razem z innymi
  if (P.patrol) for (const u of bazy) if (u.bom > 0 && u.glow > 0 && !u.q.length && R() < P.patrol) {   // patrol nuklearny nad wykrytymi silosami: kazda glowica uderza w co innego
    const z = zasiegLotu('punkt') - 0.2, s = W.u.filter(x => x.d !== d && x.k === 'silo' && x.znany[d] && ang(x.p, u.p) < z + T.bom.zasiegRakiet - 1), c = s.length && los(s);
    if (c) { const a = ang(u.p, c.p); startRozkaz(u, 'bom', { p: a < z ? c.p : slerp(u.p, c.p, z / a), atom: 1, misja: 'patA' }); }
  }
  for (const u of bazy) if (u.bom > 0 && u.glow > 0 && !u.q.length && (P.zgranie || (W.t > pl.kiedy && R() < 0.25))) { const c = cel(u, zasiegLotu('lad')); if (c && (!P.zgranie || dolot(u, c.p) >= fala - 60)) startRozkaz(u, 'bom', { p: c.p, atom: 1 }); }
  if (W.alarm > 1 || W.t < pl.kiedy) return;
  for (const f of W.f) if (f.d === d && f.cisza && !moje.some(u => u.fid === f.id && u.rak > 0)) f.cisza = 0;   // rakiety poszly, teraz moga polowac
  for (const u of silosy) if (u.tryb === 'atak' && u.q.length < 1 && u.rak > 0) { const c = cel(u, 181, [pl.cel]); if (c) rakietaRozkaz(u, c); }
  for (const u of moje) if (u.k === 'op' && u.rak > 0 && !u.q.length) { const c = cel(u, T.op.zasiegRakiet); if (c && (!P.zgranie || u.jawny > W.t || dolot(u, c.p) >= fala - 60)) rakietaRozkaz(u, c); }
}

const Sym = {
  D, DT, T, FLOTY, ZESTAW, ALARM, KONIEC_PO, POZIOMY, REGIONY, KOLORY, PULAP, SILOS_PRZELACZ, SILOS_ODPAL, WYBUCH, MISJE, SZANSA,
  vec, lonlat, dot, ang, norm, cross, slerp, tangent, offset,
  ladujMape, teren, odleglosci, czasLotu, naMorzu: p => !!nav[komorka(p)], trasa,
  nowa, wczytaj, krok, mozna, postaw, przenies, cofnij, rozstawReszte, plyn, trybSilosu, przelaczanie, rakietaRozkaz, startRozkaz, lotRozkaz, zasiegLotu, rodzajLotu,
  dolot, doStartu, czasPatrolu, przepadna, V_RAKIETY, POLE_R, SKAD, INSTALACJE, byId, flota, statkiFloty, widzi, wynik, glowice,
  get W() { return W; }, zdarzenia() { const e = ev; ev = []; return e; },
};
root.Sym = Sym;
if (typeof module !== 'undefined') module.exports = Sym;
})(typeof window !== 'undefined' ? window : globalThis);
