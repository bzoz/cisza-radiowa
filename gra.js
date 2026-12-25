// Cisza radiowa: widok i sterowanie. Wylacznie grafika wektorowa: wielokaty, linie, sciezki.
{
'use strict';
if (!window.THREE || !document.createElement('canvas').getContext('webgl')) {
  document.getElementById('menu').innerHTML = '<h1>Cisza radiowa</h1><p class="wstep">' + (window.THREE ? 'Ta przeglądarka nie ma włączonego WebGL, a bez niego globus się nie narysuje.' : 'Nie udało się pobrać biblioteki Three.js. Sprawdź połączenie z siecią i odśwież stronę.') + '</p>';
  throw new Error('Brak Three.js albo WebGL');
}
const S = Sym, { REGIONY, KOLORY, T, FLOTY } = S, $ = i => document.getElementById(i);
S.ladujMape(MAPA);
const cichy = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mln = x => x.toFixed(1).replace('.', ',');
const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ---------- Stan interfejsu ----------
let gra = false, gracz = 3, tempo = 0, stawiam = '', zazn = [], floZ = 0, info = null, acc = 0, kropki = [];
const ust = { ilu: 1, statki: 0.2, punkty: 'zwykle', poziom: 'normalny' };
const kam = { lon: 15, lat: 38, d: 3.1, cl: 15, cb: 38, cd: 3.1 };

// ---------- Scena ----------
const rend = new THREE.WebGLRenderer({ canvas: $('scena'), antialias: true });
rend.setClearColor(0x081113);
const scena = new THREE.Scene(), oko = new THREE.PerspectiveCamera(36, 1, 0.05, 40);
const uni = { rad: { value: Array.from({ length: 64 }, () => new THREE.Vector4(0, 0, 0, 2)) }, ile: { value: 0 }, krad: { value: new THREE.Color('#fff') } };

// Wspolny cien dla oceanu i ladow: plaski kolor, pole radarow i jego ostra krawedz
const FS = `precision highp float;varying vec3 vP;varying vec3 vK;uniform vec4 rad[64];uniform int ile;uniform vec3 krad;
void main(){vec3 n=normalize(vP);float m=-1.;for(int i=0;i<64;i++){if(i>=ile)break;m=max(m,(dot(n,rad[i].xyz)-rad[i].w)/sqrt(max(1e-4,1.-rad[i].w*rad[i].w)));}
float w=fwidth(m)*1.2;float w1=smoothstep(-w,w,m);float kr=1.-smoothstep(w*.4,w*1.4,abs(m));
vec3 k=vK*(ile>0?mix(.74,1.22,w1):1.);k=mix(k,krad,kr*.28*float(ile>0));
gl_FragColor=vec4(k,1.);}`;
const mat = new THREE.ShaderMaterial({ uniforms: uni, extensions: { derivatives: true }, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vP;varying vec3 vK;void main(){vP=position;vK=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FS });
const kolor = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mieszaj = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const MORZE = kolor('#0d2a31'), LAD = kolor('#1b3f45');
{
  const g = new THREE.SphereGeometry(1, 160, 80), n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(MORZE, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); scena.add(new THREE.Mesh(g, mat));
}
function rozwin(e) { const o = []; let x = 0, y = 0; for (let i = 0; i < e.length; i += 2) { x += e[i]; y += e[i + 1]; o.push(new THREE.Vector2(x / 20, y / 20)); } return o; }
let ladKolory, ladRegion;
{
  // Lady: triangulacja w ukladzie dlugosc/szerokosc, potem dzielenie najdluzszej krawedzi,
  // az trojkaty dobrze przylegaja do kuli. Wspolne krawedzie dziela sie tak samo, wiec nie ma szpar.
  const poz = [], reg = [], MAX = 3;
  const dl = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const w = p => { const v = S.vec(p.x, p.y); poz.push(v[0] * 1.0012, v[1] * 1.0012, v[2] * 1.0012); };
  const dziel = (a, b, c, r) => {
    const x = dl(a, b), y = dl(b, c), z = dl(c, a), m = Math.max(x, y, z);
    if (m <= MAX * MAX) { w(a); w(b); w(c); reg.push(r, r, r); return; }
    const s = (p, q) => new THREE.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2);
    if (m === x) { const h = s(a, b); dziel(a, h, c, r); dziel(h, b, c, r); }
    else if (m === y) { const h = s(b, c); dziel(b, h, a, r); dziel(h, c, a, r); }
    else { const h = s(c, a); dziel(c, h, b, r); dziel(h, a, b, r); }
  };
  for (const [r, pier] of MAPA.kraje) {
    const k = pier.map(rozwin).map(a => { if (a.length > 1 && a[0].equals(a[a.length - 1])) a.pop(); return a; }).filter(a => a.length > 2);
    if (!k.length) continue;
    const v = k.flat();
    for (const t of THREE.ShapeUtils.triangulateShape(k[0], k.slice(1))) dziel(v[t[0]], v[t[1]], v[t[2]], r);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  ladKolory = new THREE.Float32BufferAttribute(new Float32Array(poz.length), 3); ladRegion = reg; g.setAttribute('color', ladKolory);
  scena.add(new THREE.Mesh(g, mat));
}
const TON = [0, .37, .31, .44, .36, .43, .39];   // ile barwy strony na jej ladzie, tak zeby lady tez sie roznily
function malujLady(biora) {
  const k = KOLORY.map((h, r) => r && biora.includes(r) ? mieszaj(LAD, kolor(h), TON[r]) : mieszaj(LAD, MORZE, 0.35));
  k[7] = mieszaj(LAD, MORZE, 0.35);
  ladRegion.forEach((r, i) => ladKolory.array.set(k[r], i * 3)); ladKolory.needsUpdate = true;
}
// W grze lady sa domyslnie jednakowe i ciemne, zeby bylo widac jednostki; kolory stron wlacza gracz
const CIEMNY = kolor('#0a171b'), KLUCZ_LAD = 'cisza-radiowa-kolory-ladow'; let kolLad = false;
try { kolLad = localStorage.getItem(KLUCZ_LAD) === '1'; } catch (e) { /* zablokowane */ }
function ladyGry() {
  if (kolLad) malujLady(Object.keys(S.W.dr).map(Number)); else { ladRegion.forEach((r, i) => ladKolory.array.set(CIEMNY, i * 3)); ladKolory.needsUpdate = true; }
  $('kolLad').setAttribute('aria-pressed', kolLad);
}
function przelaczLady() { kolLad = !kolLad; try { localStorage.setItem(KLUCZ_LAD, kolLad ? '1' : '0'); } catch (e) { /* zablokowane */ } ladyGry(); }
function linie(pierscienie, r, h, a) {
  const poz = [];
  for (const e of pierscienie) for (let i = 1; i < e.length; i++) {
    const p = e[i - 1], q = e[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) / 3));
    if (Math.abs(p.x) === 180 && p.x === q.x) continue;       // szew na 180 poludniku
    if (p.y < -89 || q.y < -89) continue;
    for (let j = 0; j < n; j++) for (const t of [j / n, (j + 1) / n]) { const v = S.vec(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t); poz.push(v[0] * r, v[1] * r, v[2] * r); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  scena.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: h, transparent: true, opacity: a, depthWrite: false })));
}
{
  const s = [], P = (x, y) => new THREE.Vector2(x, y);
  for (let x = -180; x < 180; x += 15) s.push([P(x + 1e-4, -75), P(x + 1e-4, 75)]);
  for (let y = -75; y <= 75; y += 15) s.push([P(-180, y), P(0, y), P(180, y)]);
  linie(s, 1.0004, '#5b8b92', 0.1);
  linie(MAPA.kraje.flatMap(k => k[1].map(rozwin)), 1.0016, '#0a1c20', 0.75);
  linie(MAPA.brzeg.map(rozwin), 1.002, '#bfe0d6', 0.85);
  const g = [], n = 700; for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, f = i * 2.39996 + Math.sin(i * 91.7) * 2, q = Math.sqrt(1 - z * z); g.push(q * Math.cos(f) * 20, z * 20, q * Math.sin(f) * 20); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g, 3));
  scena.add(new THREE.Points(b, new THREE.PointsMaterial({ color: '#6f8f92', size: 1.6, sizeAttenuation: false })));
}

// Luki na kuli (tory rakiet, trasy, pociski smugowe): wstegi o stalej szerokosci w pikselach
const MAXL = 1600, SEG = 44, luki = {};
{
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = [];
  for (let i = 0; i <= SEG; i++) { v.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  for (const [n, k] of [['iA', 3], ['iB', 3], ['iPar', 4], ['iKol', 4], ['iSt', 2]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXL * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); luki[n] = a; }
  luki.g = g; luki.n = 0; luki.ekran = { value: new THREE.Vector2(1, 1) };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ekran: luki.ekran },
    vertexShader: `attribute vec3 iA,iB;attribute vec4 iPar,iKol;attribute vec2 iSt;uniform vec2 ekran;varying vec4 vC;varying float vS;varying float vD;
vec3 pkt(float x){float w=acos(clamp(dot(iA,iB),-1.,1.));vec3 p=w<1e-4?iA:(iA*sin((1.-x)*w)+iB*sin(x*w))/sin(w);return normalize(p)*(1.004+iPar.x*sin(3.14159*x));}
void main(){float s=position.x;float x=mix(iPar.y,iPar.z,s);float e=max(1e-3,(iPar.z-iPar.y)*.02);
vec4 a=projectionMatrix*viewMatrix*vec4(pkt(x-e),1.);vec4 b=projectionMatrix*viewMatrix*vec4(pkt(x+e),1.);vec4 c=projectionMatrix*viewMatrix*vec4(pkt(x),1.);
vec2 k=(b.xy/b.w-a.xy/a.w)*ekran;k=length(k)<1e-6?vec2(1.,0.):normalize(k);c.xy+=vec2(-k.y,k.x)*position.y*iPar.w/ekran*c.w;gl_Position=c;vC=iKol;vS=mix(1.,s,iSt.x);vD=x*iSt.y;}`,
    fragmentShader: 'precision highp float;varying vec4 vC;varying float vS;varying float vD;void main(){if(fract(vD)>.55)discard;gl_FragColor=vec4(vC.rgb,vC.a*vS);}' }));
  m.frustumCulled = false; scena.add(m);
}
const KOL3 = KOLORY.map(h => h ? kolor(h) : [1, 1, 1]), BIEL = kolor('#fff6de'), CZERW = kolor('#ff6a55');
const NAZNAKU = KOLORY.map((h, i) => h ? '#' + new THREE.Color(h).lerp(new THREE.Color('#ffffff'), [0, .08, 0, .08, .15, .2, .25][i]).getHexString() : '');   // znaki sa jasniejsze niz lad tej samej strony
const JASNY = KOLORY.map(h => h ? '#' + new THREE.Color(h).lerp(new THREE.Color('#fffdf4'), .45).getHexString() : '');   // wlasne jednostki odcinaja sie od wlasnego ladu
function luk(a, b, h, od, do_, szer, k, alfa, zanik, kresek) {
  const i = luki.n; if (i >= MAXL) return; luki.n++;
  luki.iA.array.set(a, i * 3); luki.iB.array.set(b, i * 3); luki.iPar.array.set([h, od, do_, szer], i * 4);
  luki.iKol.array.set([k[0], k[1], k[2], alfa], i * 4); luki.iSt.array.set([zanik || 0, kresek || 0], i * 2);
}

// Starty i trafienia: plaskie kregi styczne do powierzchni, jeden czworokat na efekt.
// iE: wiek w sekundach rzeczywistych, promien, rodzaj (1 start, 2 trafienie, 3 zestrzelona rakieta), wysokosc
const MAXW = 400, wyb = {};
{
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [n, k] of [['iP', 3], ['iE', 4], ['iB', 3]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXW * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); wyb[n] = a; }
  wyb.g = g; g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: `attribute vec3 iP;attribute vec4 iE;attribute vec3 iB;varying vec2 u;varying vec4 e;varying vec3 b;void main(){vec3 s=normalize(cross(vec3(.01,1.,.02),iP)),n=cross(iP,s);u=position.xy;e=iE;b=iB;gl_Position=projectionMatrix*viewMatrix*vec4(iP*(1.006+iE.w)+(s*u.x+n*u.y)*iE.y,1.);}`,
    fragmentShader: `precision highp float;varying vec2 u;varying vec4 e;varying vec3 b;
float f;vec4 c;
float kr(float d,float r,float g){return 1.-smoothstep(g,g+f*1.5,abs(d-r));}
float ko(float d,float r){return 1.-smoothstep(r-f,r+f*.5,d);}
void na(vec3 k,float x){x=clamp(x,0.,1.);float o=x+c.a*(1.-x);c=vec4(o<.001?k:(k*x+c.rgb*c.a*(1.-x))/o,o);}
float szybko(float x){x=1.-clamp(x,0.,1.);return 1.-x*x*x;}
void main(){float d=length(u),t=e.x;f=fwidth(d);c=vec4(0.);
if(e.z<1.5){
 float x=t/1.5;na(b,kr(d,.95*szybko(x),f*.1)*.7*(1.-smoothstep(.3,.9,x)));
 na(mix(b,vec3(1.,.96,.84),.75),ko(d,.3*szybko(t/.12))*(1.-smoothstep(.2,1.,t)));
}else if(e.z<2.5){
 float x=t/.9;float a=atan(u.y,u.x);float r=.34+.2*abs(sin(a*4.));
 na(vec3(1.,.55,.25),kr(d,.92*szybko(x),f*1.1)*(1.-smoothstep(.3,1.,x)));na(mix(vec3(1.,.97,.86),vec3(1.,.5,.2),smoothstep(.1,.6,t)),ko(d,r*szybko(t/.1))*(1.-smoothstep(.25,.8,t)));
}else{
 float x=t/.8;na(vec3(1.,.96,.84),kr(d,.9*szybko(x),f)*(1.-smoothstep(.3,1.,x)));na(vec3(1.,.96,.84),ko(d,.3)*(1.-smoothstep(0.,.3,t)));
}
if(c.a<.01)discard;gl_FragColor=c;}` }));
  m.frustumCulled = false; scena.add(m);
}
// Wybuch jadrowy: biala kula wbita w globus. Jej promien to promien razenia z sym.js, wiec co zakryje, to trafila.
const MAXK = 300, KULA_TRWA = 5.5, KULA_R = 2 * Math.sin(S.WYBUCH * S.D / 2), kule = {}; let widacKule = [];   // widoczne kule, zeby podpisy je omijaly
{
  const k = new THREE.SphereGeometry(1, 40, 28), g = new THREE.InstancedBufferGeometry(); g.setIndex(k.index); g.setAttribute('position', k.attributes.position);
  for (const [n, w] of [['iP', 3], ['iE', 2]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXK * w), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); kule[n] = a; }
  kule.g = g; g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,   // bez glebi, zeby globus nie scinal kuli; za horyzontem znika
    vertexShader: 'attribute vec3 iP;attribute vec2 iE;varying float a;void main(){a=iE.y*smoothstep(-.03,.05,dot(iP,cameraPosition)-1.);gl_Position=projectionMatrix*viewMatrix*vec4(iP+position*iE.x,1.);}',
    fragmentShader: 'precision highp float;varying float a;void main(){gl_FragColor=vec4(1.,1.,1.,a);}' }));
  m.frustumCulled = false; m.renderOrder = 1; scena.add(m);
}
function rysujKule(p, wiek) {   // wiek w sekundach rzeczywistych: rosnie, stoi, blednie
  const i = kule.n; if (wiek < 0 || wiek >= KULA_TRWA || i >= MAXK) return; kule.n++;
  const x = 1 - Math.min(1, wiek / .6), z = Math.max(0, (wiek - 2) / (KULA_TRWA - 2));
  if (z < .7) widacKule.push(p);
  kule.iP.array.set(p, i * 3); kule.iE.array.set([KULA_R * (cichy ? 1 : 1 - x * x * x), (1 - z) * (cichy ? Math.min(1, wiek / .8) : 1)], i * 2);
}
const TRWA = [0, 1.6, 1, .9], POMARANCZ = [1, .6, .3]; let efekty = [], poczatek = new WeakMap();
function efekt(rodz, p, R, k, h) { efekty.push({ rodz, p, R, k: k || POMARANCZ, h: h || 0, t: performance.now() }); if (efekty.length > 250) efekty.shift(); }
function rysujWybuchy(teraz) {
  let i = 0; kule.n = 0; widacKule = []; const daj = (p, wiek, R, rodz, h, k) => { if (i >= MAXW) return; wyb.iP.array.set(p, i * 3); wyb.iE.array.set([wiek, R, rodz, h], i * 4); wyb.iB.array.set(k, i * 3); i++; };
  if (film) wybuchyFilmu(daj); else for (const w of S.W.w) {
    let t0 = poczatek.get(w); if (t0 === undefined) poczatek.set(w, t0 = S.W.t - w.t < 8 ? teraz : -1e9);
    rysujKule(w.p, (teraz - t0) / 1000);
  }
  efekty = efekty.filter(e => teraz - e.t < TRWA[e.rodz] * 1000);
  for (const e of efekty) daj(e.p, (teraz - e.t) / 1000, e.R, e.rodz, e.h, e.k);
  kule.g.instanceCount = kule.n; kule.iP.needsUpdate = kule.iE.needsUpdate = true;
  wyb.g.instanceCount = i; wyb.iP.needsUpdate = wyb.iE.needsUpdate = wyb.iB.needsUpdate = true;
}

// ---------- Nakladka: ikony, miasta, napisy ----------
const nak = $('nakladka'), c2 = nak.getContext('2d');
let SW = 1, SH = 1, PX = 1; const VP = new THREE.Matrix4();
function rozmiar() {
  SW = innerWidth; SH = innerHeight; PX = Math.min(2, devicePixelRatio || 1);
  rend.setPixelRatio(PX); rend.setSize(SW, SH, false); nak.width = SW * PX; nak.height = SH * PX;
  luki.ekran.value.set(SW / 2, SH / 2); oko.aspect = SW / SH;
  if (!gra && SW > 900) oko.setViewOffset(SW, SH, -230, 0, SW, SH); else oko.clearViewOffset();
  oko.updateProjectionMatrix();
  const p = SW < SH; if (pion !== null && p !== pion) kam.cd = Math.max(1.28, Math.min(5.2, 1 + (kam.cd - 1) * (gra ? p ? 2.6 / 1.5 : 1.5 / 2.6 : p ? 3.4 / 2.1 : 2.1 / 3.4))); pion = p;   // ta sama okolica po obrocie telefonu
}
let pion = null; addEventListener('resize', rozmiar);
const C = [0, 0, 3];
// Rzut punktu p na wysokosci alt; null gdy zaslania go Ziemia
function rzut(p, alt) {
  const r = 1.004 + (alt || 0), x = p[0] * r, y = p[1] * r, z = p[2] * r;
  if (p[0] * C[0] + p[1] * C[1] + p[2] * C[2] < 1) {
    if (!alt) return null;
    const dx = x - C[0], dy = y - C[1], dz = z - C[2], t = -(C[0] * dx + C[1] * dy + C[2] * dz) / (dx * dx + dy * dy + dz * dz);
    if (t < 1 && Math.hypot(C[0] + dx * t, C[1] + dy * t, C[2] + dz * t) < 1) return null;
  }
  const e = VP.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15];
  return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) * SW / 2, (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * SH / 2];
}
const naEkranie = (q, m) => q && q[0] > -m && q[1] > -m && q[0] < SW + m && q[1] < SH + m;
// Znaki: te same sciezki na mapie i w przyciskach
const SC = {
  obrona: 'M-1 .8H1M-.75 .8A.75 .75 0 0 1 .75 .8M0 -.95V0M-.35 -.55L0 -.95L.35 -.55',
  atak: 'M-1 .9H1M-.38 .9V-.35L0 -1L.38 -.35V.9M-.38 .45L-.75 .9M.38 .45L.75 .9',
  radar: 'M-.6 .95H.6M0 .95V.3M-.85 -.55A.95 .95 0 0 0 .55 .55ZM-.15 -.02L.6 -.8',
  baza: 'M-.95 .55L.55 -.95L.95 -.55L-.55 .95ZM-.35 .35L.35 -.35',
  lot: 'M0 -1L.42 -.55V.95H-.42V-.55ZM.42 -.15H.7V.4H.42', kr: 'M0 -1C.5 -.4 .45 .4 .3 .95H-.3C-.45 .4 -.5 -.4 0 -1ZM0 -.3V.35',
  op: 'M0 -1C.35 -.75 .35 .6 .12 .95H-.12C-.35 .6 -.35 -.75 0 -1ZM-.45 .7H.45', mys: 'M0 -1L.2 -.1L.85 .6L.2 .4L0 .8L-.2 .4L-.85 .6L-.2 -.1Z',
  bom: 'M0 -.8L1 .45L.35 .25L0 .55L-.35 .25L-1 .45Z', rakieta: 'M0 -1L.5 .8L0 .4L-.5 .8Z',
};
const IK = {}; for (const k in SC) IK[k] = new Path2D(SC[k]);
// Szczegoly rysowane ciemna kreska na pelnych, czyli wlasnych znakach
const DET = {}; for (const [k, d] of Object.entries({ kr: 'M0 -.3V.35', op: 'M-.12 .45H.12M0 -.45V.05', baza: 'M-.35 .35L.35 -.35', lot: 'M0 -.45V.55', mys: 'M0 -.2V.2' })) DET[k] = new Path2D(d);
const ZNAK = { silo: 'obrona', radar: 'radar', baza: 'baza', lotniskowce: 'lot', krazowniki: 'kr', podwodne: 'op' };
const svg = n => `<svg class="znak" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><path d="${SC[n]}"></path></svg>`;
function ikona(n, x, y, r, kat, k, pelna, alfa) {
  c2.save(); c2.globalAlpha = alfa === undefined ? 1 : alfa; c2.translate(x, y); if (kat) c2.rotate(kat); c2.scale(r, r);
  c2.lineJoin = c2.lineCap = 'round'; c2.lineWidth = 5.6 / r; c2.strokeStyle = '#081113'; c2.stroke(IK[n]);
  c2.fillStyle = pelna ? k : '#0d2226'; c2.fill(IK[n]); c2.lineWidth = 1.7 / r; c2.strokeStyle = k; c2.stroke(IK[n]);
  if (pelna && DET[n]) { c2.lineWidth = 1.4 / r; c2.strokeStyle = '#081113'; c2.stroke(DET[n]); } c2.restore();
}
const mieszajHex = h => '#' + new THREE.Color(h).lerp(new THREE.Color('#5c7274'), .3).getHexString();
function okrag(p, r, k, kreski, alfa) {
  c2.beginPath(); let byl = false;
  for (let i = 0; i <= 90; i++) { const q = rzut(S.offset(p, r, i / 90 * 6.2832)); if (q) { byl ? c2.lineTo(q[0], q[1]) : c2.moveTo(q[0], q[1]); byl = true; } else byl = false; }
  c2.globalAlpha = alfa || 1; c2.strokeStyle = k; c2.lineWidth = 1.4; c2.setLineDash(kreski || []); c2.stroke(); c2.setLineDash([]); c2.globalAlpha = 1;
}
function kolko(x, y, r, k, gr) { c2.beginPath(); c2.arc(x, y, r, 0, 7); c2.strokeStyle = k; c2.lineWidth = gr || 2; c2.stroke(); }
function luczek(q, r, ile, k, gr, tlo) { if (tlo) kolko(q[0], q[1], r, tlo, gr + 1.5); c2.beginPath(); c2.arc(q[0], q[1], r, -1.571, -1.571 + 6.283 * ile); c2.strokeStyle = k; c2.lineWidth = gr; c2.stroke(); }
// Cztery narozniki: znak celu
function rogi(x, y, r, k, gr) {
  c2.beginPath(); const d = r * .45;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c2.moveTo(x + a * r, y + b * (r - d)); c2.lineTo(x + a * r, y + b * r); c2.lineTo(x + a * (r - d), y + b * r); }
  c2.lineCap = 'butt'; c2.lineJoin = 'miter'; c2.strokeStyle = '#081113'; c2.lineWidth = gr + 3; c2.stroke(); c2.strokeStyle = k; c2.lineWidth = gr; c2.stroke();
}
function napis(t, x, y, k, px, wag) {
  c2.font = `${wag || 600} ${px || 15}px "Barlow Condensed",sans-serif`; c2.lineWidth = 4; c2.lineJoin = 'round'; c2.strokeStyle = 'rgba(8,17,19,.85)'; c2.strokeText(t, x, y); c2.fillStyle = k; c2.fillText(t, x, y);
}
let kuleE = [], promienKuli = 0, podpisy = [];   // prostokaty kul i podpisow na ekranie; podpisy czyta test
let wiazka = 1, ekran = [], dymki = [], zakryte = [], zajete = [], strzalki = [];
const koliduje = (b, lista) => lista.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
// Podpis na okregu zasiegu: pierwsze wolne miejsce, szukane od strony st (radiany, 1.57 to polnoc)
function podpisOkregu(p, r, t, k, st) {
  c2.font = '600 15px "Barlow Condensed",sans-serif'; const s = c2.measureText(t).width / 2 + 3;
  for (const d of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1]) {
    const q = rzut(S.offset(p, r, st + d)); if (!q) continue; const b = [q[0] - s, q[1] - 10, q[0] + s, q[1] + 8];
    if (b[0] < 4 || b[1] < 4 || b[2] > SW - 4 || b[3] > SH - 4 || koliduje(b, zajete)) continue;
    c2.textAlign = 'center'; napis(t, q[0], q[1] + 5, k, 15); c2.textAlign = 'left'; zajete.push(b); return;
  }
}
// W waskich wodach znak okretu przesuwa sie na wode. Dotyczy tylko rysunku, pozycja w grze zostaje.
const woda = p => S.teren(p) !== 0 ? 0 : [0, 1, 2, 3].some(i => S.teren(S.offset(p, .3, i * 1.571)) !== 0) ? 1 : 2, szyki = new WeakMap(), pokazane = new WeakMap(), brzegi = new Map();
function naWode(p) {
  if (S.teren(p) === 0) return p; const kl = p.map(v => v.toFixed(3)) + ''; if (brzegi.has(kl)) return brzegi.get(kl); if (brzegi.size > 500) brzegi.clear();
  let n = p; szukaj: for (let r = .25; r < 3; r += .25) for (let i = 0; i < 16; i++) { const q = S.offset(p, r, i / 16 * 6.2832); if (S.teren(q) === 0) { n = q; break szukaj; } }
  brzegi.set(kl, n); return n;
}
function naMapie(u) {
  const f = S.byId(u.fid); if (!f) return u.p; let z = szyki.get(f); const kl = f.p.map(v => v.toFixed(3)) + '|' + f.kurs.map(v => v.toFixed(1));
  if (!z || z.kl !== kl) {
    z = { kl, m: new Map() }; szyki.set(f, z); const st = S.statkiFloty(f), ile = FLOTY[f.typ].s.length, baza = Math.atan2(f.kurs[1], f.kurs[0]), wziete = [];
    for (const o of st) if (woda(o.p) === 2) wziete.push(o.p);
    for (const o of st) if (woda(o.p) < 2) {
      let naj = null, bw = 0; for (const r of [.9, .65, .4, 0]) for (const d of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14]) { const p = S.offset(f.p, r, baza + o.nr / ile * 6.283 + d), w = woda(p); if (!w) continue; const od = wziete.reduce((m, q) => Math.min(m, S.ang(p, q)), 1), oc = w + (od > .35 ? 2 : od * 3) - Math.abs(d) * .05; if (oc > bw) { bw = oc; naj = p; } }
      naj = naj || naWode(f.p); wziete.push(naj); z.m.set(o.id, naj);
    }
  }
  const cel = z.m.get(u.id) || u.p, b = pokazane.get(u), n = b && S.ang(b, cel) < 2.5 && (z.m.has(u.id) || S.ang(b, cel) > .02) ? S.slerp(b, cel, .12) : cel; pokazane.set(u, n); return n;
}
function katNaEkranie(p, kurs, q, alt) { if (!kurs) return 0; const z = rzut(S.norm([p[0] + kurs[0] * .01, p[1] + kurs[1] * .01, p[2] + kurs[2] * .01]), alt); return z ? Math.atan2(z[0] - q[0], q[1] - z[1]) : 0; }

// Nazwy miast omijaja jednostki, panele i siebie nawzajem; miasto trzyma raz wybrana strone
const strona = {}, szer = {};
function etykiety(lista, zajete) {
  const wolne = b => !zajete.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
  lista.sort((a, b) => b.w - a.w); c2.font = '600 15px "Barlow Condensed",sans-serif';
  for (const e of lista) {
    const s = szer[e.n] || (document.fonts && document.fonts.status !== 'loaded' ? c2.measureText(e.n).width : (szer[e.n] = c2.measureText(e.n).width + (e.k ? 3 : 0))), [x, y] = e.q, r = e.r + 4;
    const miejsca = [[x + r, y + 5], [x - r - s, y + 5], [x - s / 2, y - r - 1], [x - s / 2, y + r + 12]], bylo = strona[e.n] || 0;
    let m = -1; for (const i of [bylo, 0, 1, 2, 3]) { const [a, b] = miejsca[i]; if (wolne([a - 1, b - 12, a + s + 1, b + 3])) { m = i; break; } }
    if (m < 0) { if (e.w < 1000) continue; m = 0; }
    strona[e.n] = m; const [a, b] = miejsca[m]; zajete.push([a - 2, b - 13, a + s + 2, b + 4]); napis(e.n, a, b, e.k || '#f0ead8', 15, e.k ? 700 : 600);
  }
}

const promienMiasta = (m, skala) => (1.6 + Math.sqrt(m.pop0) * 1.25) * Math.sqrt(skala);
function rysujMiasto(m, q, r, pop) {
  c2.beginPath(); c2.arc(q[0], q[1], r, 0, 7); c2.fillStyle = 'rgba(8,17,19,.55)'; c2.fill(); c2.strokeStyle = KOLORY[m.d]; c2.lineWidth = 1; c2.stroke();
  c2.beginPath(); c2.arc(q[0], q[1], r * Math.sqrt(pop / m.pop0), 0, 7); c2.fillStyle = kolLad ? '#f0ead8' : NAZNAKU[m.d]; c2.fill();   // bez kolorow ladu to miasto mowi, czyj to teren
}
// Kierunek znaku rakiety na ekranie: s to przebyta czesc toru, q miejsce na ekranie
function kursRakiety(r, s, q) { const x = Math.min(1, s + .01), z = rzut(S.slerp(r.a, r.b, x), r.h * Math.sin(Math.PI * x)); return z ? Math.atan2(z[0] - q[0], q[1] - z[1]) : 0; }
function rysujWrak(x, q, r, a) {
  ikona(x.k === 'silo' ? 'obrona' : x.k, q[0], q[1], r, T[x.k].naziemny ? 0 : .7, mieszajHex(NAZNAKU[x.d]), false, a); c2.globalAlpha = a; c2.beginPath(); c2.moveTo(q[0] + r * 1.15, q[1] - r * 1.15); c2.lineTo(q[0] - r * 1.15, q[1] + r * 1.15); c2.lineCap = 'round'; c2.strokeStyle = '#081113'; c2.lineWidth = 4; c2.stroke(); c2.strokeStyle = '#ff8a5c'; c2.lineWidth = 1.7; c2.stroke(); c2.globalAlpha = 1;
}
function rysuj() {
  const W = S.W; c2.setTransform(PX, 0, 0, PX, 0, 0); c2.clearRect(0, 0, SW, SH); luki.n = 0; ekran = [];
  const blisko = 1 / (kam.d - 1), skala = Math.max(.75, Math.min(1.9, .55 + blisko * .75));
  if (!gra) { rysujMenu(skala); return; }
  const koniec = !!W.stop, moj = KOLORY[gracz], ja = u => u.d === gracz, w = wybrane(), pod = hov && hov.e, teraz = performance.now();
  zajete = zakryte.slice(); if (film) { rysujFilm(skala, blisko, teraz); return; }

  if (stawiam) { c2.fillStyle = moj; c2.globalAlpha = .75; for (const p of kropki) { const q = rzut(p); if (q) { c2.beginPath(); c2.arc(q[0], q[1], 1.7, 0, 7); c2.fill(); } } c2.globalAlpha = 1; }

  // Miasta: kontur to ludnosc przed wojna, wypelnienie to zywi
  c2.textAlign = 'left'; const napisy = [];
  for (const m of W.m) {
    if (!W.dr[m.d]) continue; const q = rzut(m.p); if (!naEkranie(q, 20)) continue;
    const r = promienMiasta(m, skala), wazne = (pod && pod.m === m) || (info && info.m === m);
    rysujMiasto(m, q, r, m.pop);
    ekran.push({ x: q[0], y: q[1], m, w: 4, r }); zajete.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
    if (blisko > 1.15 || wazne || (blisko > .55 && m.pop0 > 7)) napisy.push({ n: m.n, q, r, w: m.pop0 + (wazne ? 1000 : 0) });
    if (info && info.m === m) kolko(q[0], q[1], r + 5, '#fff6de');
  }
  // Floty: trasy
  for (const f of W.f) if (f.d === gracz && f.droga.length) { let a = f.p; for (const b of f.droga) { luk(a, b, 0, 0, 1, floZ === f.id ? 1.3 : .8, KOL3[gracz], floZ === f.id ? .9 : .45, 0, Math.max(2, S.ang(a, b) / 1.2)); a = b; } }
  // Kolejki rozkazow zaznaczonych jednostek
  // Przy silosach i okretach podwodnych tylko tor na cel pod kursorem i najblizszy start, reszte mowia ramki celow
  const tor = (u, o, k, x) => luk(u.p, o.p, o.k ? .02 : .03 + .28 * S.ang(u.p, o.p) / 180, 0, 1, x, k, o.k ? .5 : .75, 0, Math.max(3, S.ang(u.p, o.p) / 1.5));
  const naCelu = p => hov && hov.p && S.ang(p, hov.p) < .5; let nast = null;
  for (const u of w) {
    for (const o of u.q) if (o.k || naCelu(o.p)) tor(u, o, BIEL, .9);
    if (u.q.length && !u.q[0].k && u.rak > 0 && (!nast || u.cd < nast.cd)) nast = u;
    if (u.cel && ja(u)) luk(u.p, u.powrot ? u.p : u.cel, .01, 0, 1, .9, BIEL, .5, 0, Math.max(3, S.ang(u.p, u.cel) / 1.2));
  }
  if (nast && !naCelu(nast.q[0].p)) tor(nast, nast.q[0], BIEL, 1.1);
  // Wiazka radaru: jeden obrot na 7 sekund, tylko gdy zegar idzie
  wiazka += ((W.r.some(r => r.d === gracz || S.widzi(gracz, r)) ? 0 : 1) - wiazka) * .05;
  if (!cichy && tempo && !koniec && W.alarm < 5 && wiazka > .03) for (const u of W.u) if (u.k === 'radar' && ja(u)) { const kat = teraz / 7000 * 6.2832 + u.id; for (let i = 0; i < 9; i++) luk(S.offset(u.p, T.radar.radar, kat - i * .018), u.p, 0, 0, .97, i ? 1.4 : 1, KOL3[gracz], (i ? .2 - i * .021 : .5) * wiazka, 1); }
  // Podglad rozkazu pod kursorem
  if (hov && hov.z && !hov.z.blad) {
    const k = hov.z.rakieta ? kolor('#ff8a76') : BIEL;
    if (hov.trasa) { let a = S.byId(floZ) ? S.byId(floZ).p : hov.trasa[0]; for (const b of hov.trasa) { luk(a, b, 0, 0, 1, 1.2, BIEL, .8, 0, Math.max(2, S.ang(a, b) / 1.2)); a = b; } }
    else for (const u of hov.z.od || []) luk(u.p, hov.p, hov.z.rakieta ? .03 + .28 * S.ang(u.p, hov.p) / 180 : .015, 0, 1, 1.2, k, .85, 0, Math.max(3, S.ang(u.p, hov.p) / 1.5));
  }
  if (hov && hov.p && hov.z && hov.z.pole) hov.z.pole.forEach(([n, r], i) => { const k = hov.z.blad ? '#ff4a36' : '#fff6de'; okrag(hov.p, r, k, i ? [2, 5] : [6, 4], i ? .7 : 1); podpisOkregu(hov.p, r, `${n} ${km(r)}`, hov.z.blad ? '#ffb0a3' : '#fff6de', i ? 0 : 1.57); });   // zasiegi po doleceniu
  if (hov && hov.p && hov.z && !hov.z.blad && hov.z.rakieta) okrag(hov.p, S.WYBUCH, '#fff6de', null, .9);   // co zniszczy ten strzal
  // Rakiety
  for (const r of W.r) {
    const m = r.d === gracz; if (!m && !koniec && !S.widzi(gracz, r)) continue;
    const zle = grozneId.has(r.id);
    luk(r.a, r.b, r.h, Math.max(0, r.s - (m ? .5 : zle ? .3 : .22)), r.s, zle ? 2.4 : 1.6, KOL3[r.d], .95, 1);
    if (m && (naCelu(r.b) || r.id === pierwsza)) luk(r.a, r.b, r.h, r.s, 1, .8, KOL3[r.d], .5, 0, 30); else if (zle && toryZle.has(r.id)) luk(r.a, r.b, r.h, r.s, 1, .9, CZERW, .5, 0, 40);
    const q = rzut(r.p, r.alt); if (!naEkranie(q, 20)) continue;
    ikona('rakieta', q[0], q[1], (zle ? 7 : 5.4) * skala, kursRakiety(r, r.s, q), m ? '#fff6de' : KOLORY[r.d], true);
    ekran.push({ x: q[0], y: q[1], rak: r, w: 5, r: 7 * skala });
  }
  if (!koniec) for (const s of W.s) { const c = S.byId(s.uid), x = Math.min(1, (W.t - s.t0) / s.dur); if (s.d === gracz || koniec || (c && S.widzi(gracz, c) && c.d === gracz)) luk(s.a, c && c.p ? c.p : s.b, .015, Math.max(0, x - .4), x, 1.7, mieszaj(KOL3[s.d], BIEL, .5), 1, 1); }
  rysujWybuchy(teraz);
  promienKuli = S.WYBUCH * S.D * SH / 2 / Math.tan(18 * S.D) * blisko; kuleE = [];
  for (const p of widacKule) { const q = rzut(p), r = promienKuli * .9; if (naEkranie(q, 60)) { const b = [q[0] - r, q[1] - r, q[0] + r, q[1] + r]; kuleE.push(b); zajete.push(b); } }

  // Wraki: puste, przekreslone, bledna przez dwie minuty gry
  if (W.wraki) for (const x of W.wraki) {
    const wiek = (W.t - x.t) / 120, q = wiek < 1 && rzut(T[x.k].naziemny || T[x.k].lata ? x.p : naWode(x.p)); if (!naEkranie(q, 20)) continue; const r = (T[x.k].naziemny ? 8 : 6) * skala, a = .85 * (1 - wiek * wiek);
    rysujWrak(x, q, r, a);
  }
  // Jednostki. Gdy okrety floty zlewaja sie w plame, rysujemy jeden znak z liczba.
  const naSt = SH / 2 / Math.tan(18 * S.D) * blisko * S.D, zlej = naSt * .9 < 7 * skala * 1.35, grupy = new Map();
  if (zlej) for (const u of W.u) if (u.fid && (ja(u) || koniec || S.widzi(gracz, u))) { const g = grupy.get(u.fid); g ? g.push(u) : grupy.set(u.fid, [u]); }
  const znaki = [];
  for (const u of W.u) {
    const m = ja(u), wid = m || koniec || S.widzi(gracz, u), t = T[u.k], g = wid && u.fid ? grupy.get(u.fid) : null; let p = u.p, alfa = 1;
    if (g && g.length > 1) { if (g[0] !== u) continue; p = S.norm(g.reduce((s, x) => [s[0] + x.p[0], s[1] + x.p[1], s[2] + x.p[2]], [0, 0, 0])); }
    if (!wid) { const z = u.znany[gracz]; if (!z) continue; const c = W.t - z[0]; if (!t.naziemny) { if (t.lata || c > 240) continue; alfa = .65 * (1 - c / 240); } else alfa = .7; p = z[1]; }
    const q = rzut(!u.fid ? p : wid && !(g && g.length > 1) ? naMapie(u) : naWode(p), t.lata ? .012 : 0); if (!naEkranie(q, 30)) continue;
    znaki.push([u, p, q, g ? g.length : 1, alfa, wid, m, t]);
  }
  for (const [u, p, q, ile, alfa, wid, m, t] of znaki) {
    const zz = m && (zazn.includes(u.id) || (u.fid && u.fid === floZ)), n = u.k === 'silo' ? (m || koniec ? u.tryb : 'obrona') : u.k, r = (t.naziemny ? 9 : t.lata ? 6.5 : ile > 1 ? 8.5 : 7) * skala;
    if (zz) kolko(q[0], q[1], r * 1.55, '#fff6de'); else if (info && info.u === u.id) kolko(q[0], q[1], r * 1.55, KOLORY[u.d]);
    ikona(n, q[0], q[1], r, t.naziemny ? 0 : katNaEkranie(p, u.kurs, q, t.lata ? .012 : 0), zz ? '#fff6de' : m ? JASNY[u.d] : NAZNAKU[u.d], m, alfa);
    if (m && u.bomba) { c2.beginPath(); c2.arc(q[0], q[1], r * .2 + .6, 0, 7); c2.fillStyle = '#081113'; c2.fill(); }   // bombowiec z glowica
    c2.textAlign = 'left';
    if (ile > 1) napis(String(ile), q[0] + r * (zz ? 1.5 : .85) + 1, q[1] + r + 3, zz ? '#fff6de' : m ? JASNY[u.d] : NAZNAKU[u.d], 14, 700);
    if (m && u.k === 'silo') {
      const prz = S.przelaczanie(u), lad = !prz && u.tryb === 'atak' && u.cd > 0 && u.rak > 0;
      if (prz) luczek(q, r * (zz ? 1.95 : 1.4), 1 - prz / S.SILOS_PRZELACZ, moj, 3, 'rgba(8,17,19,.7)'); else if (lad && zz) luczek(q, r * 1.4, 1 - u.cd / S.SILOS_ODPAL, '#fff6de', 1.5);
      if ((u.tryb === 'atak' || zz) && !koniec) napis(u.q.length && u.q.length === u.rak ? '→' + u.rak : String(u.rak - u.q.length), q[0] + r * (zz ? 1.5 : 1.2) + 1, q[1] + r + 4, '#fff6de', 14, 700);
    }
    if ((m || wid) && t.hp > 1 && u.hp < t.hp) for (let i = 0; i < t.hp; i++) { c2.fillStyle = i < u.hp ? '#fff6de' : '#ff4a36'; c2.fillRect(q[0] - t.hp * 3 + i * 6, q[1] + r + 4, 5, 3); }
    ekran.push({ x: q[0], y: q[1], u, p, w: m ? 0 : 1, wid, ile, r });
    if (!t.lata) zajete.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
  }
  // Wskazane cele: ile naszych glowic juz tam idzie
  if (w.length && w[0].k !== 'radar') for (const c of cele) {
    const q = rzut(c.p); if (!naEkranie(q, 20)) continue; const r = 11 * Math.sqrt(skala), t = c.nazwa + '  ' + c.n; rogi(q[0], q[1], r, '#fff6de', 1.6); zajete.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
    napisy.push({ n: t, q, r: r + 1, w: 2000 + c.n, k: '#fff6de' }); const i = napisy.findIndex(z => z.n === c.nazwa); if (i >= 0) napisy.splice(i, 1);
  }
  // Nadlatujace rakiety: gdzie i za ile
  const puls = cichy ? 0 : Math.sin(teraz / 160) * 1.5;
  const odl = [], rg = 15 * Math.sqrt(skala);
  for (const g of grozne) {   // od najblizszej
    const q = rzut(g.p); if (!naEkranie(q, -8)) continue; rogi(q[0], q[1], rg + puls, '#ff6a55', 2.2); odl.push({ q, n: g.n, ile: g.ile, t: g.t });
  }
  const napisane = [], pilne = []; c2.textAlign = 'center';
  odl.sort((a, b) => a.t - b.t); odl.length = Math.min(odl.length, waski() ? 3 : 6);   // reszta ma same ramki, komplet jest na pasku zagrozenia
  for (const o of odl) {
    const t = `${o.n} ${mmss(o.t - W.t)}${o.ile > 1 ? ` (${o.ile}×)` : ''}`; c2.font = '700 15px "Barlow Condensed",sans-serif'; const s = c2.measureText(t).width / 2 + 3, [x, y] = o.q;
    for (const [a, b] of [[x, y + rg + 15], [x, y - rg - 6], [x + rg + s + 3, y + 5], [x - rg - s - 3, y + 5], [x, y + rg + 33], [x, y - rg - 24], [x + s, y + rg + 15], [x - s, y + rg + 15], [x + s, y - rg - 6], [x - s, y - rg - 6], [x, y + promienKuli + 17], [x, y - promienKuli - 6], [x + promienKuli + s + 4, y + 5], [x - promienKuli - s - 4, y + 5]]) { const k = [a - s, b - 13, a + s, b + 4]; if (koliduje(k, napisane) || koliduje(k, zakryte) || koliduje(k, kuleE)) continue; if (a - s < 2 || a + s > SW - 2) continue; pilne.push([t, a, b]); napisane.push(k); zajete.push(k); const i = napisy.findIndex(z => z.n === o.n); if (i >= 0) napisy.splice(i, 1); break; }
  }
  rysujStrzalki(teraz);

  { const f = S.byId(floZ), r = hov && hov.z && hov.z.ruch; if (r && hov.trasa) znacznikAlarmu(r, hov.trasa); else if (f && f.droga.length) znacznikAlarmu(f, f.droga); }
  // Zasiegi zaznaczonych
  if (w.length) {
    const u = w[0], f = S.byId(floZ);
    if (u.k === 'silo' && u.tryb === 'obrona') { w.forEach(x => okrag(x.p, T.silo.bron, moj, [5, 5])); podpisOkregu(u.p, T.silo.bron, 'Obrona ' + km(T.silo.bron), JASNY[gracz], 1.57); }
    if (f && f.tryb === 'salwa') { okrag(f.p, T.op.zasiegRakiet, '#fff6de', [5, 5]); podpisOkregu(f.p, T.op.zasiegRakiet, 'Rakiety ' + km(T.op.zasiegRakiet), '#fff6de', 1.57); }
    if (u.mys !== undefined) { const tr = f ? f.tryb : u.tryb; if (MISJE[tr]) { const ro = MISJE[tr].k === 'mys' ? 'mys' : tr === 'atom' ? 'lad' : tr === 'patK' && pod && pod.u && !T[pod.u.k].naziemny && pod.u.d !== gracz ? 'okret' : 'punkt', r = S.zasiegLotu(ro); okrag(u.p, r, '#fff6de', [5, 5]); podpisOkregu(u.p, r, { mys: 'Myśliwce ', lad: 'Atak ', okret: 'Na okręty ', punkt: 'Bombowce ' }[ro] + km(r), '#fff6de', 1.57); } }
    if (u.paliwo && !u.powrot) { okrag(u.p, S.zasiegLotu(u.k === 'mys' ? 'mys' : misjaU(u) === 'atom' ? 'lad' : 'punkt', u), '#fff6de', [2, 6]); if (MISJE[u.misja] && MISJE[u.misja].pole[0] && !(hov && hov.z)) okrag(u.cel, MISJE[u.misja].pole[0][1], moj, [6, 4], .8); }
  }
  const wz = stawiam && wzor();
  if (wz) {
    { const q = rzut(wz.p); if (q) zajete.push([q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14]); }
    const z = ZASIEGI[stawiam], k = wz.blad ? '#ff4a36' : '#fff6de';
    if (T[stawiam]) for (const u of W.u) if (u.d === gracz && u.k === stawiam) okrag(u.p, z[0][1], moj, [2, 5], .55);
    z.forEach(([n, r], i) => { okrag(wz.p, r, k, i ? [2, 5] : [6, 4], i ? .8 : 1); podpisOkregu(wz.p, r, `${n} ${km(r)}`, wz.blad ? '#ffb0a3' : '#fff6de', 1.57); });
    if (stawiam === 'podwodne' && !wz.blad) for (const m of wZasiegu(wz.p)) { const q = rzut(m.p); if (naEkranie(q, 0)) kolko(q[0], q[1], (1.6 + Math.sqrt(m.pop0) * 1.25) * Math.sqrt(skala) + 3.5, '#fff6de', 1.6); }
    const q = rzut(wz.p); if (q) ikona(ZNAK[stawiam], q[0], q[1], 9 * skala, 0, k, true, .8);
  } else if (pod) kolko(pod.x, pod.y, Math.max(9, (pod.r || 8) * 1.3), hov.z && hov.z.blad ? '#ff4a36' : '#fff6de', 1.4);

  rysujDymki(teraz, skala, napisy, napisane);
  c2.textAlign = 'center'; for (const [t, x, y] of pilne) napis(t, x, y, '#ffb0a3', 15, 700);   // na wierzchu, wazniejsze od innych podpisow
  if (ramka) { const [a, b, x, y] = ramka; c2.fillStyle = 'rgba(255,246,222,.08)'; c2.fillRect(a, b, x - a, y - b); c2.strokeStyle = '#fff6de'; c2.lineWidth = 1.2; c2.strokeRect(a, b, x - a, y - b); }
}
// Podpisy trafien i nazwy miast, bez nachodzenia na siebie
function rysujDymki(teraz, skala, napisy, napisane) {
  dymki = dymki.filter(d => teraz - d.t < 4200);
  const dz = []; const doNapisu = []; podpisy = napisane.slice(); let ofiar = 0;
  for (const d of dymki.slice().sort((a, b) => (b.w || 0) - (a.w || 0))) {
    const q = rzut(d.p); if (!naEkranie(q, 0)) continue; c2.font = '700 18px "Barlow Condensed",sans-serif'; const pw = c2.measureText(d.n).width / 2 + 8;
    const a = (teraz - d.t) / 4200, x = Math.max(pw, Math.min(SW - pw, q[0])); const od = d.w ? Math.max(24 * Math.sqrt(skala), S.WYBUCH * S.D * SH / 2 / Math.tan(18 * S.D) / (kam.d - 1) + 8) : 24 * Math.sqrt(skala); let y = q[1] - od - (cichy || !d.w ? 0 : a * 16);
    if (d.w && ofiar >= (waski() ? 2 : 3)) continue;
    if (d.w) {   // nad wybuchem, a gdy tam jest panel: pod wybuchem albo tuz pod gornym paskiem
      const pasek = zakryte.filter(z => z[1] < SH / 3 && x + pw > z[0] && x - pw < z[2] && q[1] < z[3] + 50).map(z => z[3]), y1 = [y, q[1] + od + 14, pasek.length ? Math.max(...pasek) + 24 : y].find(y => y > 24 && !koliduje([x - pw, y - 17, x + pw, y + 6], zakryte) && !koliduje([x - pw, y - 17, x + pw, y + 6], dz) && !koliduje([x - pw, y - 17, x + pw, y + 6], napisane) && !koliduje([x - pw, y - 17, x + pw, y + 6], kuleE));
      if (y1 === undefined) continue; y = y1; ofiar++; podpisy.push([x - pw + 1, y - 17, x + pw - 1, y + 6]); dz.push([x - pw, y - 18, x + pw, y + 7]); zajete.push([x - pw, y - 16, x + pw, y + 4]); }
    doNapisu.push([d.n, x, y, 1 - a * a * a, d.w]);
  }
  c2.textAlign = 'left'; etykiety(napisy, zajete); c2.textAlign = 'center';
  for (const [n, x, y, a, plyta] of doNapisu) { c2.globalAlpha = a; if (plyta) { c2.font = '700 18px "Barlow Condensed",sans-serif'; const s = c2.measureText(n).width / 2 + 7; c2.fillStyle = 'rgba(8,17,19,.86)'; c2.fillRect(x - s, y - 17, s * 2, 23); } napis(n, x, y, '#fff6de', 18, 700); c2.globalAlpha = 1; }
}
// Romb na trasie: tu flota bedzie, gdy zacznie sie alarm 1
function znacznikAlarmu(f, droga) {
  const W = S.W; if (W.alarm === 1 || W.stop) return; let d = (S.ALARM[1] - Math.max(W.t, S.ALARM[4])) * FLOTY[f.typ].v * W.statki, a = f.p;
  for (const b of droga) {
    const x = S.ang(a, b); if (x < d) { d -= x; a = b; continue; }
    const q = rzut(S.slerp(a, b, d / x)); if (!naEkranie(q, 0)) return;
    c2.beginPath(); c2.moveTo(q[0], q[1] - 6); c2.lineTo(q[0] + 6, q[1]); c2.lineTo(q[0], q[1] + 6); c2.lineTo(q[0] - 6, q[1]); c2.closePath(); c2.fillStyle = '#fff6de'; c2.strokeStyle = '#081113'; c2.lineWidth = 3; c2.stroke(); c2.fill();
    c2.textAlign = 'left'; napis('alarm 1', q[0] + 10, q[1] + 5, '#fff6de', 15); zajete.push([q[0] - 7, q[1] - 9, q[0] + 58, q[1] + 9]); return;
  }
}
// Strzalki przy krawedzi globusa: rakiety i trafienia, ktorych stad nie widac. Bliskie sobie kierunki lacza sie w jedna.
let ciosyU = [];
function rysujStrzalki(teraz) {
  strzalki = []; if (S.W.stop) return; ciosyU = ciosyU.filter(c => teraz - c.t < 10000);
  const e = oko.matrixWorld.elements, gr = [], prog = SW > 820 ? .6 : .85, R = Math.tan(Math.asin(1 / kam.d)) * SH / 2 / Math.tan(18 * S.D);
  const daj = (p, x) => {
    const q = rzut(p); if (naEkranie(q, -8)) return;
    const kat = q ? Math.atan2(q[1] - SH / 2, q[0] - SW / 2) : Math.atan2(-(p[0] * e[4] + p[1] * e[5] + p[2] * e[6]), p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
    let g = gr.find(g => Math.abs(Math.atan2(Math.sin(kat - g.kat), Math.cos(kat - g.kat))) < prog);
    if (!g) gr.push(g = { kat, p, za: !q, ile: 0, t: 0, mln: 0, co: [], ciosy: [] });
    if (x.t) { g.ile += x.ile; if (!g.t) g.t = x.t; g.co.push(`${x.n}: ${x.ile > 1 ? rakiet(x.ile) + ', pierwsza' : 'rakieta'} za ${mmss(x.t - S.W.t)}`); } else { g.mln += x.mln; g.ciosy.push(x); }
  };
  for (const g of grozne) daj(g.p, g); for (const c of ciosyU) daj(c.p, { mln: c.mln, n: c.n });
  for (const g of gr) {
    const l = []; if (g.ile) l.push((g.ile > 1 ? g.ile + '× ' : '') + mmss(g.t - S.W.t));
    if (g.ciosy.length) { const n = g.ciosy[0].n + (g.ciosy.length > 1 ? ` +${g.ciosy.length - 1}` : ''); l.push(g.mln ? `${n}: ${mln(g.mln)} mln` : n); }
    c2.font = '700 15px "Barlow Condensed",sans-serif'; const s = Math.max(...l.map(t => c2.measureText(t).width)) / 2 + 5, v = l.length * 17, dx = Math.cos(g.kat), dy = Math.sin(g.kat);
    let x, y, lx, ly, b; for (let r = Math.min(g.za ? R + 16 : 1e9, Math.hypot(SW, SH) / 2); r > 40; r -= 6) {
      x = SW / 2 + dx * r; y = SH / 2 + dy * r; const od = 15 + Math.abs(dx) * s + Math.abs(dy) * v / 2; lx = x - dx * od; ly = y - dy * od;
      b = [Math.min(x - 13, lx - s), Math.min(y - 13, ly - v / 2 - 2), Math.max(x + 13, lx + s), Math.max(y + 13, ly + v / 2 + 2)];
      if (b[0] > 4 && b[1] > 4 && b[2] < SW - 4 && b[3] < SH - 4 && !koliduje(b, zakryte) && !strzalki.some(z => koliduje(b, [z.b]))) break;
    }
    const k = g.ile ? '#ff6a55' : '#ffa066'; c2.save(); c2.translate(x, y); c2.rotate(g.kat); c2.beginPath(); c2.moveTo(12, 0); c2.lineTo(-7, -10); c2.lineTo(-3, 0); c2.lineTo(-7, 10); c2.closePath();
    c2.lineJoin = 'round'; c2.strokeStyle = '#081113'; c2.lineWidth = 5; c2.stroke(); c2.fillStyle = k; c2.fill(); c2.restore();
    c2.fillStyle = 'rgba(8,17,19,.8)'; c2.fillRect(lx - s, ly - v / 2 - 1, s * 2, v + 2); c2.textAlign = 'center'; l.forEach((t, i) => napis(t, lx, ly - v / 2 + 13 + i * 17, g.ile && !i ? '#ffb0a3' : '#ffc79f', 15, 700)); c2.textAlign = 'left';
    zajete.push(b); strzalki.push({ x, y, b, p: g.p, h: `<b>${g.ile ? odm(g.ile, 'Nadlatuje ', 'Nadlatują ', 'Nadlatuje ') + rakiet(g.ile) : 'Trafienie'}</b>${g.co.slice(0, 4).concat(g.ciosy.slice(0, 3).map(c => c.mln ? `${c.n}: ${mln(c.mln)} mln ofiar` : 'Zniszczone: ' + c.n)).join('<br>')}<div>Kliknij, żeby obrócić globus</div>` });
  }
}
const strzalkaW = (x, y) => strzalki.find(s => x > s.b[0] - 4 && x < s.b[2] + 4 && y > s.b[1] - 4 && y < s.b[3] + 4);
function rysujMenu() {
  wyb.g.instanceCount = 0;
  for (const m of MAPA.miasta) { const q = rzut(S.vec(m[1], m[2])); if (!q) continue; c2.beginPath(); c2.arc(q[0], q[1], 1.3 + Math.sqrt(m[3]) * .8, 0, 7); c2.fillStyle = m[4] === gracz ? KOLORY[gracz] : 'rgba(240,234,216,.7)'; c2.fill(); }
  // Pokazowe tory z wybranego mocarstwa, ta sama geometria co w grze
  const swoje = MAPA.miasta.filter(m => m[4] === gracz), obce = MAPA.miasta.filter(m => m[4] !== gracz), t = performance.now() / 9000;
  for (let i = 0; i < 9; i++) { const a = swoje[i * 2], b = obce[(i * 17 + Math.floor(t + i / 9) * 7) % obce.length], p = S.vec(a[1], a[2]), q = S.vec(b[1], b[2]), x = cichy ? .8 : (t + i / 9) % 1; luk(p, q, .03 + .28 * S.ang(p, q) / 180, Math.max(0, x * 1.3 - .5), Math.min(1, x * 1.3), 1.5, KOL3[gracz], .9 * Math.min(1, (1 - x) * 6), 1); }
}

// ---------- Petla ----------
let ost = 0, uiT = 0, zapT = 0;
function klatka(t) {
  requestAnimationFrame(klatka);
  const dt = Math.min(.1, (t - ost) / 1000); ost = t;
  if (gra && !S.W.stop && przewija) {   // az ktos strzeli albo skonczy sie wojna
    const k0 = performance.now(); while (przewija && performance.now() - k0 < 24) { S.krok(); if (S.W.r.length || S.W.stop) stopPrzew(); }
    if (przewija === 1 && przepadnaZaraz()) { stopPrzew(); tost('Ostatnia chwila na twoje rakiety: później nie dolecą przed końcem wojny', null, 6000); }
  } else if (gra && !S.W.stop && tempo) {
    acc = Math.min(acc + dt * tempo, 4); const k0 = performance.now();
    while (acc >= S.DT) { S.krok(); acc -= S.DT; if (performance.now() - k0 > 22) { acc = 0; break; } }
  }
  if (gra) { zdarzenia(); if (!S.W.stop) trafienia(); }
  if (!gra && !cichy && !ciag) kam.cl += dt * 1.5; if (film) klatkaFilmu(dt);
  const k = {}; for (const c in klaw) k[klaw[c]] = 1; const v = 60 * dt * (kam.d - 1) / 1.5;
  if (celuje && mysz) { const [x, y] = mysz, b = 36; kam.cl += ((x > SW - b) - (x < b)) * v / Math.max(.25, Math.cos(kam.cb * S.D)); kam.cb += ((y < b) - (y > SH - b)) * v; }   // przy krawedzi ekranu globus sam sie obraca
  if (k.ArrowLeft) kam.cl -= v; if (k.ArrowRight) kam.cl += v; if (k.ArrowUp) kam.cb += v; if (k.ArrowDown) kam.cb -= v;
  if (k['+']) zoom(1 - dt * 1.6); if (k['-']) zoom(1 + dt * 1.6);
  kam.cb = Math.max(-85, Math.min(85, kam.cb));
  const w = 1 - Math.exp(-dt * 14); kam.lon += (kam.cl - kam.lon) * w; kam.lat += (kam.cb - kam.lat) * w; kam.d += (kam.cd - kam.d) * w;
  const p = S.vec(kam.lon, kam.lat); C[0] = p[0] * kam.d; C[1] = p[1] * kam.d; C[2] = p[2] * kam.d;
  oko.position.set(C[0], C[1], C[2]); oko.lookAt(0, 0, 0); oko.updateMatrixWorld(); VP.multiplyMatrices(oko.projectionMatrix, oko.matrixWorldInverse);
  if (gra && t - uiT > 200) { uiT = t; pasek(); panel(); }
  radary(); najedz(t); rysuj();
  luki.g.instanceCount = luki.n; for (const n of ['iA', 'iB', 'iPar', 'iKol', 'iSt']) luki[n].needsUpdate = true;
  rend.render(scena, oko);
  if (gra && t - zapT > 15000) { zapT = t; zapisz(); }
}
function radary() {
  let n = 0;
  if (gra && !S.W.stop) for (const u of S.W.u) if (u.d === gracz && n < 64 && (S.W.alarm < 5 || T[u.k].naziemny)) { if (u.fid && u.nr) continue; uni.rad.value[n++].set(u.p[0], u.p[1], u.p[2], Math.cos(T[u.k].radar * S.D)); }
  uni.ile.value = n;
}

// ---------- Zdarzenia z symulacji ----------
// Wpisy o tym samym (klucz) z ostatnich 5 minut gry lacza sie w jeden
let log = [], dzOtw = false;
function wpis(kl, d, p, x) {
  let e = log.find(e => e.kl === kl && S.W.t - e.t < 300);
  if (e) { log.splice(log.indexOf(e), 1); e.n++; e.mln += x.mln || 0; } else e = Object.assign({ kl, n: 1, mln: 0 }, x);
  e.d = d; e.p = p; e.t = S.W.t; e.real = performance.now(); log.unshift(e); log.length = Math.min(log.length, 40); return e;
}
function rysujLog() {
  const teraz = performance.now();
  // Na mapie tylko najwazniejsze i swieze (waz), reszta po otwarciu dziennika
  const l = log.map((e, i) => [e, i]).filter(([e]) => dzOtw || (e.waz && teraz - e.real < 21000)).slice(0, dzOtw ? 40 : 4); $('log').classList.toggle('pelny', dzOtw);
  wstaw($('log'), (log.length ? `<button data-a="d" class="nagl" aria-expanded="${dzOtw}">${dzOtw ? 'Zamknij dziennik' : 'Dziennik'}</button>` : '') + l.map(([e, i]) => `<button data-a="${i}" class="${!dzOtw && teraz - e.real > 19500 ? 'stary ' : ''}${e.nasz ? 'nasz' : ''}" style="--k:${KOLORY[e.d] || '#f0ead8'}"><em>${mmss(e.t)}</em>${e.co}${e.mln ? `: ${mln(e.mln)} mln ofiar` : ''}${e.n > 1 ? ` (${e.n}×)` : ''}</button>`).join(''));
}
$('log').onclick = e => { const b = e.target.closest('button'), x = b && log[+b.dataset.a]; if (b && b.dataset.a === 'd') { dzOtw = !dzOtw; rysujLog(); } else if (x && x.p) lecDo(x.p); };
function lecDo(p) { const [lo, la] = S.lonlat(p); kam.cl = lo + 360 * Math.round((kam.lon - lo) / 360); kam.cb = la; }
const stat = d => { const s = S.W.stat || (S.W.stat = {}); return s[d] || (s[d] = { st: 0, zb: 0 }); };
let ostStart = {}, wypadly = { n: 0, t: 0 };   // cele, ktore wypadly z zasiegu okretow w ostatnich sekundach
// Nazwa miejsca do wpisow: na morzu akwen, na ladzie najblizsze miasto
const AKWENY = 'Płn. Atlantyk:-40,45,-30,30,-55,35,-25,54,-14,38,-18,22,-14,49,-70,38,-65,28,-50,17,-27,10,-40,56;Płd. Atlantyk:-15,-20,-25,-40,0,-35,-28,-8,5,-15,-38,-30,-50,-42,-10,-5;Morze Karaibskie:-75,15,-83,17;Zatoka Meksykańska:-90,25;Morze Śródziemne:4,39,18,35,30,34,-2,36;Morze Czarne:34,43;Bałtyk:19,57,20,62;Morze Północne:3,56;Morze Norweskie:3,67;Morze Barentsa:40,73;Ocean Arktyczny:0,83,90,80,180,78,-130,75;Zatoka Hudsona:-85,60;Morze Labradorskie:-54,58;Zatoka Gwinejska:3,2;Morze Czerwone:38,20;Morze Arabskie:63,15;Zatoka Perska:51,27;Zatoka Bengalska:88,14;Ocean Indyjski:75,-15,90,-30,55,-32,62,-5,52,2,105,-18,80,0,110,-35;Morze Południowochińskie:114,13;Morze Wschodniochińskie:125,29;Morze Żółte:123,36;Morze Japońskie:135,40;Morze Ochockie:149,54;Morze Beringa:-178,58;Zatoka Alaska:-145,56;Płn. Pacyfik:170,35,-160,35,-140,40,150,30,-130,30,-128,45,155,42,145,20,-150,20,-115,20,175,48;Płd. Pacyfik:-150,-25,-110,-25,-90,-30,175,-28,-130,-10,-84,-12,-80,-45,-170,-45;Pacyfik:-170,5,-120,8,160,5,-95,5;Morze Filipińskie:132,17;Morze Koralowe:155,-17;Morze Tasmana:160,-38;Ocean Południowy:0,-62,90,-62,180,-65,-90,-62;Zatoka Biskajska:-5,46;Morze Grenlandzkie:-8,76;Kanał Mozambicki:41,-18'.split(';').flatMap(a => { const [n, x] = a.split(':'), l = x.split(',').map(Number), w = []; for (let i = 0; i < l.length; i += 2) w.push([n, S.vec(l[i], l[i + 1])]); return w; });
const najblizej = (p, a) => a.reduce((b, x) => { const d = S.dot(p, x[1]); return d > b[0] ? [d, x[0]] : b; }, [-2, ''])[1];
const gdzie = (p, k) => T[k].naziemny || (T[k].lata && S.teren(p) !== 0) ? najblizej(p, S.W.m.map(m => [m.n, m.p])) : najblizej(p, AKWENY);
function zdarzenia() {
  for (const e of S.zdarzenia()) {
    if (e.typ === 'alarm') { if (e.a === 1) zadOd = performance.now(); const br = Object.entries(e.reszta || {}).filter(z => z[1] > 0).map(([k, n]) => `${(KROTKIE[k] || T[k].n).toLowerCase()} (${n})`).join(', '); if (br) wpis('reszta', gracz, null, { co: 'Komputer dostawił za ciebie: ' + br }); tost(['', 'Alarm 1. Broń jądrowa odblokowana', 'Alarm 2. Możesz wskazywać cele silosom i okrętom podwodnym', 'Alarm 3. Okręty i samoloty mogą strzelać.' + (br ? ' Komputer dostawił za ciebie: ' + br : ''), 'Alarm 4. Radary działają, floty mogą ruszyć'][e.a], null, br ? 6500 : 0); if (e.a <= 3 && stawiam) stawiam = ''; dzw('alarm'); }
    else if (e.typ === 'wybuch') {
      S.W.ostRuch = S.W.t;
      const nasze = e.d === gracz || e.dm === gracz, n = e.tekst.split(':')[0], teraz = performance.now();
      if (nasze && e.tekst && e.ofiary > .3) { const d = dymki.find(d => d.co === n && teraz - d.t < 2500); if (d) { d.mln += e.ofiary; d.n = `${n}: ${mln(d.mln)} mln ofiar`; d.t = teraz; } else dymki.push({ p: e.p, n: e.tekst, co: n, mln: e.ofiary, t: teraz, w: e.ofiary }); wpis('w' + n + e.d, e.d, e.p, { co: n, mln: e.ofiary, nasz: e.dm === gracz, waz: e.dm === gracz }); }
      if (e.dm === gracz && e.ofiary > .1) { const c = ciosyU.find(c => c.n === n && teraz - c.t < 3000); if (c) { c.mln += e.ofiary; c.t = teraz; } else ciosyU.unshift({ p: e.p, n, mln: e.ofiary, t: teraz }); }
      dzw('wybuch');
    }
    else if (e.typ === 'start') { S.W.ostRuch = S.W.t; stat(e.d).st++; efekt(1, e.p, e.zr === 'silo' ? .05 : .034, mieszaj(KOL3[e.d], BIEL, .25)); if (e.d !== gracz) { if (!(S.W.t - ostStart[e.d] < 120)) wpis('s' + e.d, e.d, e.p, { co: 'Start rakiet: ' + REGIONY[e.d] }).waz = stat(e.d).st === 1; ostStart[e.d] = S.W.t; } dzw(e.d === gracz ? 'start' : 'obcy'); }
    else if (e.typ === 'strata') {
      const paliwo = e.tekst !== T[e.k].n, ja = e.d === gracz; if (!ja && !((e.wid >> gracz) & 1)) continue;      // wroga strate widac tylko w zasiegu radaru
      if (!T[e.k].lata) (S.W.wraki || (S.W.wraki = [])).push({ p: e.p, d: e.d, k: e.k, t: S.W.t });   /* wraki samolotow zasypywaly mape */ if (!paliwo) efekt(2, e.p, T[e.k].naziemny ? .02 : .03, null, T[e.k].lata ? .012 : 0);
      if (ja) { const g = gdzie(e.p, e.k); wpis('t' + e.tekst + g, gracz, e.p, { co: `Strata: ${e.tekst}, ${g}`, nasz: 1, waz: 1 }); if (T[e.k].naziemny) ciosyU.push({ p: e.p, n: e.tekst, mln: 0, t: performance.now() }); }
      else if (!paliwo) T[e.k].lata ? wpis('zl', e.d, e.p, { co: 'Strącony samolot wroga' }) : wpis('z' + e.d + e.k + (e.kto === gracz) + gdzie(e.p, e.k), e.d, e.p, { co: `${T[e.k].naziemny ? e.k === 'baza' ? 'Zniszczona' : 'Zniszczony' : 'Zatopiony'}: ${T[e.k].n}, ${gdzie(e.p, e.k)}`, waz: e.kto === gracz && !T[e.k].naziemny });
    }
    else if (e.typ === 'zbita') { stat(e.d).zb++; if (e.dc !== gracz && !((e.wid >> gracz) & 1)) continue; efekt(3, e.p, .02, null, e.alt); dymki.push({ p: e.p, n: '×', t: performance.now() - 2500 }); }
    else if (e.typ === 'odliczanie') { tost(e.tekst, null, 5000); wpis('resztki', 0, null, { co: `Mało głowic, koniec wojny o ${mmss(S.W.koniec)}`, waz: 1 }); }   // w dzienniku godzina, bo odliczanie zaraz przestaloby sie zgadzac
    else if (e.typ === 'wypadly') {
      const g = gdzie(e.p, 'op'), w = wpis('wy' + g, gracz, e.p, { co: '', nasz: 1, waz: 1, ile: 0 }), teraz = performance.now(); w.n = 1; w.ile += e.ile;
      w.co = `Okręty podwodne, ${g}: ${w.ile} ${odm(w.ile, 'cel wypadł', 'cele wypadły', 'celów wypadło')} z zasięgu`;
      // Alarm 1 zglasza sie w tej samej chwili, wiec czekamy, az jego komunikat zniknie; kilka zgloszen naraz to jeden komunikat
      if (!wypadly.czeka) { if (teraz - wypadly.t > 5000) wypadly.n = 0; wypadly.czeka = 1; setTimeout(() => { wypadly.czeka = 0; wypadly.t = performance.now(); if (gra && !S.W.stop) tost(`${wypadly.n} ${odm(wypadly.n, 'cel okrętów podwodnych wypadł', 'cele okrętów podwodnych wypadły', 'celów okrętów podwodnych wypadło')} z zasięgu`, null, 5000); }, Math.max(50, ttDo - teraz)); }
      wypadly.n += e.ile;
    }
    else if (e.typ === 'koniec') pokazKoniec();
  }
}
// Trafienie, ktore nie zniszczylo jednostki, poznajemy po ubytku wytrzymalosci
let hpByl = new Map();
function trafienia() {
  const n = new Map(); for (const u of S.W.u) { if (T[u.k].hp < 2) continue; n.set(u.id, u.hp); if (u.hp > 0 && hpByl.get(u.id) > u.hp && (u.d === gracz || S.widzi(gracz, u))) efekt(2, u.p, .02); } hpByl = n;
  if (S.W.wraki && S.W.wraki.length && S.W.t - S.W.wraki[0].t > 120) S.W.wraki = S.W.wraki.filter(x => S.W.t - x.t < 120);
}
// Rakiety, ktore widzimy i ktore spadna na nasze miasto albo jednostke; do tego wlasne wskazane cele
let grozne = [], grozneId = new Set(), toryZle = new Set(), cele = [], pierwsza = 0;
function licz() {
  const W = S.W, g = new Map(); grozneId = new Set(); cele = []; pierwsza = 0; let naj = 1e9;
  if (!W.stop) for (const r of W.r) {
    if (r.d === gracz) { const t = r.t0 + r.dur; doCeli(r.b, t); if (t < naj) { naj = t; pierwsza = r.id; } continue; }
    if (!S.widzi(gracz, r)) continue; let n = '', b = S.WYBUCH, p = r.b;
    for (const m of W.m) if (m.d === gracz && m.pop > .1) { const d = S.ang(m.p, r.b); if (d < b) { b = d; n = m.n; p = m.p; } }
    if (!n) for (const u of W.u) if (u.d === gracz && !T[u.k].lata && S.ang(u.p, r.b) < S.WYBUCH) { n = T[u.k].n; p = u.p; break; }
    if (!n) continue; grozneId.add(r.id); const t = r.t0 + r.dur, kl = n + (n === '' ? '' : Math.round(p[0] * 50) + ',' + Math.round(p[2] * 50)), x = g.get(kl);
    if (x) { x.ile++; x.t = Math.min(x.t, t); } else g.set(kl, { n, p, t, ile: 1 });
  }
  if (!W.stop) for (const u of W.u) if (u.d === gracz) for (const o of u.q) if (!o.k) doCeli(o.p);
  toryZle = new Set(W.r.filter(r => grozneId.has(r.id)).sort((a, b) => a.t0 + a.dur - b.t0 - b.dur).slice(0, 8).map(r => r.id));   // dalszy tor tylko dla najblizszych uderzen
  grozne = [...g.values()].sort((a, b) => a.t - b.t); zwolnij();
}
// Raz na partie: pierwsza widoczna rakieta lecaca na gracza spowalnia gre do 5x
const KLUCZ_ZW = 'cisza-radiowa-zwalnianie'; let zwalnia = true;
try { zwalnia = localStorage.getItem(KLUCZ_ZW) !== '0'; } catch (e) { /* zablokowane */ }
function zwolnij() {
  if (!grozne.length || S.W.stop || S.W.zwolnione) return; S.W.zwolnione = 1;
  if (zwalnia && tempo > 5) { ustawTempo(5); const n = grozne[0].n; setTimeout(() => tost(`Rakieta leci na ciebie: ${n}. Zwolniono do 5×`, null, 5000)); }   // po odswiezeniu paska zagrozenia, zeby go nie zaslonic
}
function doCeli(p, t) {
  let c = cele.find(c => S.ang(c.p, p) < .4); if (!c) cele.push(c = { p, n: 0, lot: 0, t: 0, nazwa: nazwaMiejsca(p) });
  c.n++; if (t) { c.lot++; c.t = c.t ? Math.min(c.t, t) : t; }
}
function nazwaMiejsca(p) { const W = S.W, m = W.m.find(m => W.dr[m.d] && S.ang(m.p, p) < .3); if (m) return m.n; const u = W.u.find(u => u.d !== gracz && T[u.k].naziemny && u.znany[gracz] && S.ang(u.p, p) < .4); return u ? T[u.k].n : 'Punkt'; }
const wCelu = (p, r) => { const a = cele.filter(c => S.ang(c.p, p) < r), n = a.reduce((s, c) => s + c.n, 0), l = a.reduce((s, c) => s + c.lot, 0), t = Math.min(...a.filter(c => c.t).map(c => c.t)); return n ? [`Twoje rakiety: ${[n - l && n - l + ' w kolejce', l && l + ' w locie'].filter(Boolean).join(', ')}` + (l ? `, pierwsza za ${mmss(t - S.W.t)}` : '')] : []; };

// ---------- Dzwiek: prosta synteza ----------
let au = null, gl = null, ostDzw = {};
function dzw(n) {
  if (!au || au.state !== 'running') return; const t = au.currentTime; if (t - (ostDzw[n] || -9) < .12) return; ostDzw[n] = t;
  const g = au.createGain(); g.connect(gl); const ton = (f, f2, dl, gl0, typ) => { const o = au.createOscillator(); o.type = typ || 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dl); g.gain.setValueAtTime(gl0, t); g.gain.exponentialRampToValueAtTime(.001, t + dl); o.connect(g); o.start(t); o.stop(t + dl); };
  if (n === 'wybuch') ton(70, 24, 2.6, .55); else if (n === 'start') ton(140, 420, 1.1, .10, 'triangle'); else if (n === 'obcy') ton(620, 600, .35, .06); else if (n === 'alarm') ton(330, 326, 1.8, .16, 'triangle'); else ton(900, 880, .05, .04);
}
const KLUCZ_DZW = 'cisza-radiowa-dzwiek'; let chceDzwiek = false;
try { chceDzwiek = localStorage.getItem(KLUCZ_DZW) === '1'; } catch (e) { /* zablokowane */ }
function wlaczDzwiek() {
  if (au) return au.resume();
  au = new (window.AudioContext || window.webkitAudioContext)(); gl = au.createGain(); gl.gain.value = .7; gl.connect(au.destination);
  for (const f of [41, 61.7, 82.9]) { const o = au.createOscillator(), g = au.createGain(), l = au.createOscillator(), lg = au.createGain(); o.frequency.value = f; g.gain.value = .035; l.frequency.value = .03 + f / 2000; lg.gain.value = .025; l.connect(lg).connect(g.gain); o.connect(g).connect(gl); o.start(); l.start(); }
}
function pokazDzwiek() { for (const x of document.querySelectorAll('.dzwiek')) x.setAttribute('aria-pressed', chceDzwiek); }
for (const b of document.querySelectorAll('.dzwiek')) b.onclick = () => { chceDzwiek = !chceDzwiek; if (chceDzwiek) wlaczDzwiek(); else if (au) au.suspend(); pokazDzwiek(); try { localStorage.setItem(KLUCZ_DZW, chceDzwiek ? '1' : '0'); } catch (e) { /* zablokowane */ } };
// Zapamietany dzwiek rusza dopiero po pierwszym kliknieciu lub klawiszu, wczesniej przegladarka go blokuje
for (const n of ['pointerup', 'keydown']) addEventListener(n, e => { if (chceDzwiek && (!au || au.state === 'suspended') && !(e.target.closest && e.target.closest('.dzwiek'))) wlaczDzwiek(); }, true);
pokazDzwiek();

// ---------- Mysz, dotyk, klawisze ----------
let mysz = null, ciag = null, ramka = null; const klaw = {}, palce = new Map(); let szczypta = 0;
const promien = new THREE.Raycaster(), kula = new THREE.Sphere(new THREE.Vector3(), 1.002);
function trafienie(x, y) { promien.setFromCamera(new THREE.Vector2(x / SW * 2 - 1, 1 - y / SH * 2), oko); const v = promien.ray.intersectSphere(kula, new THREE.Vector3()); return v ? S.norm([v.x, v.y, v.z]) : null; }
addEventListener('pointerdown', e => { dotyk = e.pointerType !== 'mouse'; }, true);
// Przeciaganie rozkazu: od jednostki do celu, wskazanego juz celu, konca trasy floty albo jednostki, ktora mozna przestawic.
// celuje: { co, u, cele, tryb, p0 }. Podglad liczy najedz(), tak samo jak przy najechaniu myszka.
let celuje = null;
function chwyt(x, y, r, palec) {
  const W = S.W; if (!gra || film || W.stop) return null; const w = wybrane(), rc = palec ? 14 : r, blisko = p => { const q = p && rzut(p); return q && Math.hypot(q[0] - x, q[1] - y) < rc; };
  if (!stawiam && w.length) {
    const wsk = w.flatMap(u => u.q.filter(o => blisko(o.p)).map(o => [u, o])); if (wsk.length) return { cele: wsk.filter(([, o]) => S.ang(o.p, wsk[0][1].p) < .4) };
    const f = S.byId(floZ); if (f && f.droga.length && blisko(f.droga[f.droga.length - 1])) return { tryb: 'ruch' };
    if (!f && T[w[0].k].lata && !w[0].powrot && blisko(w[0].cel)) return {};
  }
  const moje = kandydaci(x, y, r, w).filter(e => e.u && e.u.d === gracz), zaz = u => zazn.includes(u.id) || (floZ && u.fid === floZ), e = (palec && moje.find(e => zaz(e.u))) || moje[0]; if (!e) return null; const u = e.u, f = S.flota(u), wyb = zaz(u);
  if (palec && !wyb) return null;   // palcem tylko zaznaczona, bo inaczej przesuwanie mapy ruszaloby jednostki
  if (W.alarm >= 4 && !T[u.k].lata && !plynela(f) && (!f || W.alarm > 4)) return { przestaw: u };
  if (stawiam) return null;
  return f || u.mys !== undefined || T[u.k].lata || (u.k === 'silo' && u.tryb === 'atak') ? { u, wyb } : null;
}
function zacznijCelowac(c) {
  if (c.przestaw) { const u = c.przestaw, f = S.flota(u); c.p0 = (f || u).p.slice(); c.byl = stawiam; c.typ = f ? f.typ : u.k; stawiam = c.typ; info = null; celuje = c; liczKropki(); }
  else if (c.u && !c.wyb) zaznacz(c.u);
  celuje = c; panel();
}
function skonczCelowac(zrob, x, y) {
  const c = celuje; if (!c) return; let blad = '';
  if (zrob && document.elementFromPoint(x, y) !== nak) zrob = false;
  if (zrob) { mysz = [x, y]; najedz(performance.now(), true); }
  const h = hov; celuje = null;
  if (c.typ) {
    const u = c.przestaw, f = u && S.flota(u); if (zrob) blad = !h || !h.p ? 'Poza globusem' : u ? S.przenies(u, h.p) : S.postaw(gracz, c.typ, h.p);
    if (u) {
      stawiam = S.W.alarm < 4 ? '' : c.byl; const n = stawiane.length;
      if (zrob && !blad) { zapamietaj('przestawienie', () => S.W.alarm >= 4 && S.byId(u.id) === u && !plynela(f) && stawiane.length === n, () => { const b = S.przenies(u, c.p0); if (b) tost(b); }); historia[historia.length - 1].przen = 1; }
    } else if (zrob && !blad && !S.W.dr[gracz].zapas[c.typ]) stawiam = '';
    if (!c.p0 && zrob && !blad) stawiane.push([S.W.u[S.W.u.length - 1].id]);
    liczKropki(); if (zrob && !blad) ruszona = false;
  } else if (zrob && h && h.z && h.p && h.z.pusty && !h.z.blad) {   // glowica w puste miejsce: jak przy klikaniu, trzeba potwierdzic
    if (c.cele) tost('Tu nic nie ma, cel zostaje na miejscu', [x, y]); else { pusty = { x, y, t: performance.now() }; tost('Tu nic nie ma. Kliknij to miejsce, żeby mimo to strzelić', [x, y]); zrob = false; }
  } else if (zrob && h && h.z && h.p) {
    blad = h.z.blad || h.z.rob(); const uw = !blad && (h.z.uwaga || (h.z.ruch && strataCelow(h.z.ruch, h.z.ruch.droga))); if (uw) tost(uw, [x, y]); else if (!blad && c.cele) tost('Cel przeniesiony: ' + (nazwaE(h.e) || 'punkt na mapie'), [x, y]); licz();
  }
  if (blad) tost(blad, [x, y]); else if (zrob) dzw('klik');
  hov = null; if (dotyk) mysz = null; $('dymek').hidden = true; panel();
}
// Jednostke mozna tez wyciagnac na mape prosto z przycisku
let zPanelu = null;
$('panel').addEventListener('pointerdown', e => { const b = e.target.closest('[data-a^="staw:"]'); zPanelu = b && e.button === 0 ? { k: b.dataset.a.slice(5), id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
addEventListener('pointermove', e => {
  const z = zPanelu; if (!z || e.pointerId !== z.id || Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return; zPanelu = null;
  nak.setPointerCapture(e.pointerId); palce.clear(); palce.set(e.pointerId, [e.clientX, e.clientY]); ciag = { x: e.clientX, y: e.clientY, x0: z.x, y0: z.y, daleko: 1, ramka: 0 };
  stawiam = z.k; info = null; zazn = []; floZ = 0; liczKropki(); zacznijCelowac({ typ: z.k }); mysz = [e.clientX, e.clientY];
}, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => zPanelu = null, true);
nak.addEventListener('pointerdown', e => {
  nak.setPointerCapture(e.pointerId); palce.set(e.pointerId, [e.clientX, e.clientY]);
  if (palce.size === 2) { const [a, b] = [...palce.values()]; szczypta = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ciag) { ciag.daleko = 1; ciag.chwyt = null; } skonczCelowac(false); }
  clearTimeout(trzyma); if (palce.size === 1 && e.pointerType !== 'mouse') trzyma = setTimeout(przytrzymanie, 480, e.pointerId);
  if (palce.size !== 2) ciag = { chwyt: e.button === 0 && !e.shiftKey && !dodawaj ? chwyt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 12 : 22, e.pointerType !== 'mouse') : null, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, daleko: 0, ramka: gra && !stawiam && !S.W.stop && e.shiftKey && e.pointerType === 'mouse' && e.button === 0 };
});
nak.addEventListener('pointermove', e => {
  mysz = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : ciag && ciag.dlugo && !ciag.daleko ? mysz : null; if (!palce.has(e.pointerId)) return; palce.set(e.pointerId, [e.clientX, e.clientY]);
  if (palce.size === 2) { const [a, b] = [...palce.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(szczypta / s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); szczypta = s; return; }
  if (!ciag) return; if (Math.hypot(e.clientX - ciag.x0, e.clientY - ciag.y0) > (e.pointerType === 'mouse' ? 6 : 10)) { if (!ciag.daleko && ciag.chwyt) zacznijCelowac(ciag.chwyt); ciag.daleko = 1; if (!ciag.ramka && !celuje) nak.classList.add('ciagnie'); }
  if (celuje) { mysz = [e.clientX, e.clientY]; return; }
  if (ciag.daleko && ciag.ramka) { ramka = [ciag.x0, ciag.y0, e.clientX, e.clientY]; return; }
  if (ciag.daleko) { ruszona = true; przejmijKamere(); const k = (kam.d - 1) * 2 * Math.tan(18 * S.D) / SH / S.D; kam.cl -= (e.clientX - ciag.x) * k / Math.max(.25, Math.cos(kam.cb * S.D)); kam.cb += (e.clientY - ciag.y) * k; ciag.x = e.clientX; ciag.y = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) nak.addEventListener(n, e => {
  palce.delete(e.pointerId); nak.classList.remove('ciagnie'); clearTimeout(trzyma); const dlugo = ciag && ciag.dlugo && !ciag.daleko; if (dlugo) mysz = null;
  if (celuje) skonczCelowac(n === 'pointerup' && Math.hypot(e.clientX - ciag.x0, e.clientY - ciag.y0) > 14, e.clientX, e.clientY);
  else if (ramka) { if (n === 'pointerup') zaznaczRamka(ramka); ramka = null; }
  else if (n === 'pointerup' && ciag && !ciag.daleko && !dlugo && gra && !palce.size && e.button !== 1 && e.button < 3) e.button === 2 ? prawy(e.clientX, e.clientY) : klik(e.clientX, e.clientY, e.shiftKey, e.pointerType === 'mouse' ? 15 : 24);
  if (!palce.size) ciag = null; else { const [x, y] = [...palce.values()][0]; ciag = { x, y, x0: x, y0: y, daleko: 1, ramka: 0 }; }   // zostal jeden palec: ciagniemy dalej od niego
});
nak.addEventListener('pointerleave', () => mysz = null);
nak.addEventListener('contextmenu', e => e.preventDefault());
// Zblizanie trzyma pod kursorem to samo miejsce globusa
let kotwica = null;
function zoom(k, x, y) {
  const n = Math.max(1.28, Math.min(5.2, 1 + (kam.cd - 1) * k)), s = (n - 1) / (kam.cd - 1), teraz = performance.now();
  if (x !== undefined) {
    przejmijKamere(); if (!kotwica || teraz - kotwica.t > 300 || Math.hypot(kotwica.x - x, kotwica.y - y) > 12) { const p = trafienie(x, y); kotwica = { x, y, g: p && S.lonlat(p) }; }
    kotwica.t = teraz;
    if (kotwica.g) { const dl = ((kotwica.g[0] - kam.cl) % 360 + 540) % 360 - 180; if (Math.abs(dl) < 60) { kam.cl += dl * (1 - s); kam.cb += (kotwica.g[1] - kam.cb) * (1 - s); } }
  }
  kam.cd = n;
}
nak.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-1, Math.min(1, e.deltaY / 200)) * .45), e.clientX, e.clientY); }, { passive: false });
addEventListener('keydown', e => {
  if (!$('okno').hidden) { if (e.key === 'Escape') okno(false); return; }
  if (!gra || !$('koniec').hidden) return; const z = e.key.toLowerCase();   // na ekranie koncowym klawisze naleza do przyciskow
  if (e.ctrlKey || e.metaKey || e.altKey) { if (z === 'z') { e.preventDefault(); cofnij(); } return; }
  if (film) {
    if (e.key === 'Escape') return zamknijFilm(); if (e.key === ' ') { e.preventDefault(); if (!e.repeat) pauzaFilmu(); return; }
    if (e.target === $('filmCzas')) { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); przewin(film.s + k); } return; }
    if (z === 'h' || e.key.startsWith('Arrow')) przejmijKamere();
  }
  klaw[e.code] = e.key === '=' ? '+' : e.key;   // klucz to klawisz, nie znak: Shift puszczony wczesniej zmienia znak
  if (e.key === ' ') e.preventDefault(); if (e.repeat) return;
  if (S.W.stop) { if (e.key === 'Escape') info ? odznacz() : okno(true); else if (z === 'h') patrzNa(gracz); return; }
  if (e.key === ' ') { e.preventDefault(); ustawTempo(tempo ? 0 : ostTempo); } else if ('1234'.includes(e.key)) ustawTempo([1, 5, 10, 20][e.key - 1]);
  else if (e.key === 'Escape') { if (celuje) { skonczCelowac(false); ciag = null; } else if (dzOtw) { dzOtw = false; rysujLog(); } else if (stawiam || zazn.length || floZ || info) odznacz(); else if ($('koniec').hidden) okno(true); }
  else if (e.key === 'Backspace') cofnij(); else if (z === 'a') wszystkie(); else if (z === 'h') patrzNa(gracz); else if (z === 'k') przelaczLady();
});
// Spacja puszczona na przycisku nie ma go klikac, bo juz zrobila pauze
addEventListener('keyup', e => { delete klaw[e.code]; if (gra && e.key === ' ' && $('okno').hidden && $('koniec').hidden) e.preventDefault(); }); addEventListener('blur', () => { for (const k in klaw) delete klaw[k]; });

// ---------- Zaznaczanie ----------
const mojeK = k => S.W.u.filter(u => u.d === gracz && u.k === k);
function wybrane() { if (!gra || S.W.stop) return []; if (floZ) { const f = S.byId(floZ); if (f) return S.statkiFloty(f); floZ = 0; } zazn = zazn.filter(i => S.byId(i)); return zazn.map(S.byId); }
function odznacz() { zazn = []; salwa = false; dodawaj = false; floZ = 0; stawiam = ''; info = null; panel(); }
function zaznacz(u, dodaj) {
  const z = wybrane()[0]; info = null; stawiam = ''; salwa = false; if (!dodaj) dodawaj = false;
  if (u.fid) { floZ = u.fid; zazn = []; }
  else { zazn = dodaj && z && z.k === u.k && !floZ ? (zazn.includes(u.id) ? zazn.filter(i => i !== u.id) : zazn.concat(u.id)) : [u.id]; floZ = 0; }
}
function wszystkie() { if (S.W.stop) return; const w = wybrane(), k = w.length && !floZ && w[0].k !== 'radar' ? w[0].k : 'silo'; stawiam = ''; salwa = false; info = null; floZ = 0; zazn = mojeK(k).map(u => u.id); panel(); }
function zaznaczRamka([a, b, x, y]) {
  const w = ekran.filter(e => e.u && e.u.d === gracz && e.x > Math.min(a, x) && e.x < Math.max(a, x) && e.y > Math.min(b, y) && e.y < Math.max(b, y)).map(e => e.u), z = wybrane()[0];
  const k = [z && !floZ && z.k, 'silo', 'baza', 'bom', 'mys'].find(k => k && w.some(u => u.k === k && !u.fid));
  if (k) { info = null; salwa = false; floZ = 0; zazn = w.filter(u => u.k === k).map(u => u.id); } else if (w.some(u => u.fid)) zaznacz(w.find(u => u.fid)); else tost('W ramce nie ma twoich silosów, baz ani samolotów', [x, y]);
  dzw('klik'); panel();
}
// Czy nastepne klikniecie to strzal lub start, a nie wybor jednostki
const atakuje = w => { const f = S.byId(floZ); return !!w.length && (f ? f.tryb !== 'ruch' : w[0].k !== 'radar'); };
function kandydaci(x, y, r, w, rakiety) {
  const at = atakuje(w), a = [];
  for (const e of ekran) {
    if (e.rak && !rakiety) continue; let d = Math.hypot(e.x - x, e.y - y); if (d >= r) continue;
    d += e.w; if (at && e.u && e.u.d === gracz && !(e.u.k === w[0].k && !e.u.fid)) d += 8; if (d < r) a.push([d, e]);
  }
  return a.sort((p, q) => p[0] - q[0]).map(z => z[1]);
}

// ---------- Rozkazy ----------
const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const rakiet = n => n + ' ' + odm(n, 'rakieta', 'rakiety', 'rakiet');
const km = st => (Math.round(st * 11.1) * 10).toLocaleString('pl-PL') + ' km';
const wolny = (a, fn) => a.slice().sort((x, y) => fn(y) - fn(x))[0];
const nazwaU = u => u.fid && S.byId(u.fid) ? FLOTY[S.byId(u.fid).typ].n : T[u.k].n;
const nazwaE = e => e ? e.m ? e.m.n : nazwaU(e.u) : '';
let salwa = false, dodawaj = false, dotyk = matchMedia('(hover:none)').matches, pusty = null, historia = [];
// Historia do cofania: da() mowi, czy jeszcze jest co cofnac, wroc() cofa
const zapamietaj = (n, da, wroc) => { historia.push({ n, da, wroc }); if (historia.length > 60) historia.shift(); };
function ostatni() { while (historia.length && !historia[historia.length - 1].da()) historia.pop(); return historia[historia.length - 1]; }
// Flota, ktora juz plynela, zostaje na mapie. Starsze zapisy nie maja pola ruszyla, ale rejs zmienia kurs z polnocnego.
const plynela = f => !!f && !!(f.ruszyla || S.dot(f.kurs, S.tangent(f.p, [0, 1, 0])) < .9999);
const doZdjecia = () => S.W.alarm < 4 ? null : S.W.u.slice().reverse().find(u => u.d === gracz && !T[u.k].lata && !plynela(S.flota(u))) || null;
// S.cofnij zdejmuje ostatnia jednostke z listy, wiec wybrana przesuwamy na koniec
// Kazde klikniecie stawiajace jednostki to jedna grupa, takze cale "Rozstaw za mnie"
let stawiane = []; const postawione = fn => { const n = S.W.nid, w = fn(); const a = S.W.u.filter(u => u.d === gracz && u.id >= n).map(u => u.id); if (a.length) stawiane.push(a); return w; };
function zdejmijGrupe() {
  while (stawiane.length) { const a = stawiane.pop(); let ile = 0; for (const i of a) { const u = S.byId(i); if (u && S.W.u.includes(u) && !plynela(S.flota(u))) { zdejmij(u); ile++; } } if (ile) return true; }
  const u = doZdjecia(); if (u) zdejmij(u); return !!u;
}
// Kilka rozkazow z jednego klikniecia cofa sie razem
function razem(n, fn) { const stare = historia; historia = []; const w = fn(), g = historia; historia = stare; if (g.length === 1) historia.push(g[0]); else if (g.length) zapamietaj(n, () => g.some(h => h.da()), () => g.slice().reverse().forEach(h => { if (h.da()) h.wroc(); })); return w; }
function zdejmij(u) { const i = S.W.u.indexOf(u); S.W.u.push(S.W.u.splice(i, 1)[0]); S.cofnij(gracz); zazn = []; floZ = 0; liczKropki(); }
// Skrot klawiszowy zdejmuje jednostki tylko przed uruchomieniem zegara, potem cofa wylacznie rozkazy
function cofnij() {
  if (S.W.stop) return; const h = ostatni(), u = S.W.t === 0 && ((stawiam && !(h && h.przen)) || !h) && doZdjecia();
  if (u) zdejmijGrupe(); else if (h) { historia.pop(); h.wroc(); } else return tost('Nie ma czego cofnąć');
  dzw('klik'); panel();
}
// Dopisuje rozkaz do kolejki jednostki i zapamietuje go. Samolot, ktory zdazyl wystartowac, przy cofaniu zawraca.
function dodaj(u, fn, n) {
  const b = fn(u); if (b) return b; const o = u.q[u.q.length - 1], t = S.W.t, lot = () => S.W.u.find(x => x.dom === u.id && (x.cel === o.p || (o.uid && x.uid === o.uid)) && !x.powrot);
  zapamietaj(n, () => S.byId(u.id) === u && (u.q.includes(o) || (!!o.k && S.W.t - t < 120 && !!lot())), () => { if (u.q.includes(o)) u.q = u.q.filter(x => x !== o); else lot().powrot = 1; }); return '';
}
// Ta sama kontrola co przy rozkazie, ale bez sladu w kolejce
function proba(u, fn) { const n = u.q.length, b = fn(u); u.q.length = n; return b; }
const wolneGlow = u => (u.glow || 0) - u.q.filter(o => o.k === 'bom' && o.atom).length;   // glowice bez przydzialu
function zmienTryb(w, v) {
  const a = w.filter(u => u.tryb !== v && (v !== 'atak' || u.rak)); if (!a.length) return;
  const t = S.W.t, byly = a.map(u => [u, u.tryb, u.cd, u.q, u.rak, u.prze]); a.forEach(u => S.trybSilosu(u, v));
  zapamietaj(v === 'atak' ? 'silosy na atak' : 'silosy do obrony', () => S.W.t - t < 30 && byly.every(([u, , , , r]) => S.byId(u.id) === u && u.tryb === v && u.rak === r), () => byly.forEach(([u, tr, cd, q, , prze]) => { u.tryb = tr; u.cd = cd; u.q = q; if (prze === undefined) delete u.prze; else u.prze = prze; }));
}
// Czy strzal zdazy przed koncem wojny. Strzelac wolno zawsze, interfejs tylko ostrzega.
const konWojny = () => S.W.koniec || S.ALARM[1] + S.KONIEC_PO, naCzas = (u, p, nr) => S.dolot(u, p, nr) <= konWojny();
const mozeTrafic = (u, zas, cele) => cele.some(p => S.ang(u.p, p) <= zas && naCzas(u, p));
function uwagaCzas(od, p) {
  const nie = od.filter(u => !naCzas(u, p)).length; if (!nie) return ''; if (nie < od.length) return `Przed końcem wojny zdąży ${od.length - nie} z ${od.length}`;
  return `Nie zdąży: uderzy za ${mmss(Math.min(...od.map(u => S.dolot(u, p))) - S.W.t)}, wojna skończy się za ${mmss(konWojny() - S.W.t)}`;
}
// To samo dla panelu: czy cokolwiek jeszcze zdazy i ile wskazanych celow jest juz za pozno. zas: zasieg w stopniach; wolne: jednostki, ktore maja czym strzelic
function panelCzas(w, zas, wolne) {
  const W = S.W; if (W.alarm > 1) return ''; const kon = konWojny();
  const cele = W.m.filter(m => m.d !== gracz && W.dr[m.d] && m.pop > .1).map(m => m.p).concat(W.u.filter(u => u.d !== gracz && T[u.k].naziemny && u.znany[gracz]).map(u => u.p));
  const poz = w.reduce((s, u) => s + u.q.filter((o, i) => (!o.k || (o.atom && o.misja !== 'patA')) && !naCzas(u, o.p, i)).length, 0), wsk = w.reduce((s, u) => s + u.q.filter(o => !o.k || (o.atom && o.misja !== 'patA')).length, 0);
  let t = poz && poz < wsk ? ` Przed końcem wojny zdąży ${wsk - poz} z ${wsk} wycelowanych.` : '';
  if ((poz && poz === wsk) || (wolne.length && !poz && !wolne.some(u => mozeTrafic(u, zas, cele)))) t = ` Za późno: ${w[0].k === 'silo' ? poz ? 'wycelowane rakiety nie dolecą' : 'nowe rakiety nie dolecą' : 'głowice nie spadną'} przed końcem wojny.`;
  else if (wolne.length && wolne[0].k === 'silo' && wolne[0].tryb === 'atak') { const r = Math.max(...wolne.map(u => (kon - S.dolot(u, u.p) + 70) * S.V_RAKIETY)); if (cele.some(p => wolne.every(u => S.ang(u.p, p) > r))) t += ` Zdążysz trafić cele do ${km(r)}.`; }
  return t;
}
// Co zrobi klikniecie w p. {blad} albo {n: opis, od: kto, rob: wykonaj}. Uzywa tego i podpowiedz, i klikniecie. uwaga: ostrzezenie, ktore nie zabrania.
const { MISJE } = S;
// Misja, ktora dostanie nastepny rozkaz. Samolot w powietrzu bez glowicy moze juz tylko patrolowac.
function misjaU(u) {
  const f = S.flota(u), t = f ? f.tryb : u.tryb || u.misja || (u.k === 'bom' ? u.bomba ? 'atom' : 'patK' : 'mys');
  return u.k === 'bom' && !u.bomba ? 'patK' : t;
}
// Cel dla misji: kogo gonic i czy z glowica
function celMisji(mi, p, e) {
  const x = e && e.u && e.u.d !== gracz ? e.u : null, naz = x && T[x.k].naziemny, k = MISJE[mi].k;
  return { p, misja: mi, atom: MISJE[mi].atom ? 1 : 0, uid: x && (mi === 'atom' ? naz || e.wid : (mi === 'patK' || mi === 'mys') && e.wid && !naz && S.SZANSA[k][x.k]) ? x.id : 0 };
}
// Slowa do podpowiedzi. od: jednostki, ktore poleca
function opisMisji(mi, cel, e, od) {
  const u = od[0], naziem = e && ((e.m && e.m.d !== gracz) || (e.u && e.u.d !== gracz && T[e.u.k].naziemny)), cz = u.mys !== undefined ? S.doStartu(u, { k: 'bom', p: cel.p, atom: cel.atom, misja: mi }) : 0;
  const n = mi === 'atom' ? 'Atak nuklearny' : mi === 'patA' ? `Patrol nuklearny, odpali do instalacji i okrętów w promieniu ${km(T.bom.zasiegRakiet)}` : mi === 'patK' ? cel.uid ? 'Zaatakuj ten okręt bez głowicy' : 'Patrol konwencjonalny, atakuje okręty' : mi === 'zwiad' ? 'Zwiad: dolot i powrót' : cel.uid ? 'Przechwyć ten cel' : 'Patrol myśliwców';
  const kr = mi === 'atom' || mi === 'zwiad' || cel.uid || u.mys === undefined ? 0 : S.czasPatrolu(MISJE[mi].k, S.ang(u.p, cel.p));
  return { n: n + (kr ? `. Pokrąży ${kr < 60 ? 'krócej niż minutę' : Math.round(kr / 60) + ' min'}` : '') + (cz > 1 ? `. Start za ${mmss(cz)}, żeby dolecieć na alarm 1` : ''), uwaga: mi === 'patK' && naziem ? 'Bez głowicy nie uszkodzi miasta ani instalacji' : mi === 'atom' && S.W.alarm === 1 ? uwagaCzas(od, cel.p) : '' };
}
// Przeciagniecie wskazanego juz celu: l to pary [jednostka, rozkaz z kolejki]
// Rakieta leci w punkt, a okret plynie dalej
function uwagaOkret(u, x, p) { return x && x.fid && (S.dolot(u, p) - S.W.t) * FLOTY[S.byId(x.fid).typ].v * S.W.statki > S.WYBUCH ? 'Okręt może do tego czasu odpłynąć' : ''; }
function zamiarCelu(l, p, e) {
  if (e && e.m && e.m.d === gracz && l.some(([, o]) => !o.k || o.misja === 'atom')) return { blad: 'To twoje miasto' };
  const nowe = []; let blad = '';
  for (const [u, o] of l) {
    if (!u.q.includes(o)) continue; const q = u.q, i = q.indexOf(o); u.q = q.filter(x => x !== o);
    const b = o.k ? S.startRozkaz(u, o.k, celMisji(o.misja || (o.k === 'mys' ? 'mys' : o.atom ? 'atom' : 'patK'), p, e)) : S.rakietaRozkaz(u, { p });
    if (b) blad = b; else { const n = u.q.pop(); u.q.splice(i, 0, n); nowe.push([u, q, u.q]); } u.q = q;
  }
  if (!nowe.length) return { blad: blad || 'Ten rozkaz już ruszył' };
  const o = l[0][1], mi = o.k && (o.misja || 'mys');
  return { n: 'Przesuń cel tutaj', od: nowe.map(x => x[0]), rakieta: !o.k || mi === 'atom', pusty: !e && (!o.k || mi === 'atom'), pole: mi ? MISJE[mi].pole : [], rob: () => { nowe.forEach(([u, , n]) => u.q = n); zapamietaj('przesunięty cel', () => nowe.every(([u, , n]) => S.byId(u.id) === u && u.q === n && n.length === nowe.find(x => x[0] === u)[1].length), () => nowe.forEach(([u, s]) => u.q = s)); return ''; } };
}
function zamiar(w, p, e, kazdy, tr) {
  const wrogi = e && e.u && e.wid && e.u.d !== gracz ? e.u : null, ladowy = (e && e.m && e.m.d !== gracz) || (e && e.u && T[e.u.k].naziemny), u = w[0], f = S.byId(floZ);
  const cel = { p, uid: wrogi ? wrogi.id : 0, atom: ladowy ? 1 : 0 }, kto = nazwaE(e) || 'punkt na mapie'; tr = tr || (f && f.tryb);
  if (f && tr === 'ruch') return S.W.alarm > 4 ? { blad: 'Floty ruszą od alarmu 4' } : { n: 'Płyń tutaj', ruch: f, pole: ZASIEGI[f.typ], rob: () => { const st = f.droga, b = S.plyn(f, p), no = f.droga, t = S.W.t; if (!b) zapamietaj('kurs floty', () => S.byId(f.id) === f && f.droga === no && S.W.t - t < 120, () => { f.droga = st; }); return b; } };
  const mi = u.k === 'silo' || tr === 'salwa' ? '' : misjaU(u);
  if (e && e.m && e.m.d === gracz && (!mi || mi === 'atom')) return { blad: 'To twoje miasto' };
  if (u.k === 'silo' || (f && tr === 'salwa')) {
    let a = w; const strzal = x => S.rakietaRozkaz(x, cel); 
    if (u.k === 'silo') { a = w.filter(x => x.tryb === 'atak'); if (!a.length) return { blad: 'Silos jest w trybie obrony. Najpierw przełącz go na atak' }; } else { const z = a.filter(x => S.ang(x.p, p) <= T.op.zasiegRakiet); if (!z.length) return { blad: `Cel poza zasięgiem ${km(T.op.zasiegRakiet)}` }; a = z; }
    const wol = a.filter(x => x.rak > x.q.length), zd = wol.filter(x => naCzas(x, p)), od = kazdy ? wol : [wolny(zd.length ? zd : a, x => x.rak - x.q.length - x.cd / 1000)], b = proba(od[0] || a[0], strzal); if (b) return { blad: b };
    return { n: (od.length > 1 ? `Wyceluj ${rakiet(od.length)}` : 'Wyceluj rakietę') + `, lot ${mmss(S.czasLotu(S.ang(od[0].p, p)))}`, od, rakieta: 1, pusty: !e, uwaga: uwagaCzas(od, p) || uwagaOkret(od[0], wrogi, p), rob: () => razem(rakiet(od.length) + ', ' + kto, () => { let b = ''; for (const x of od) b = dodaj(x, strzal, kto) || b; return b; }) };
  }
  if (u.mys !== undefined) {
    const k = MISJE[mi].k, cel = celMisji(mi, p, e), start = x => S.startRozkaz(x, k, cel); let a = f ? w.filter(x => x.k === 'lot') : w; if (!a.length) return { blad: 'Nie ma już lotniskowca' };
    const z = a.filter(x => S.ang(x.p, p) <= S.zasiegLotu(S.rodzajLotu(k, cel))); if (z.length) a = z;
    if (cel.atom) { const g = a.filter(x => wolneGlow(x) > 0); if (g.length) a = g; }
    const o = wolny(a, x => x[k] - x.q.filter(y => y.k === k).length), b = proba(o, start); if (b) return { blad: b };
    const od = kazdy ? a.filter(x => !proba(x, start)) : [o];   // salwa: po jednym samolocie z kazdego lotniska
    const op = opisMisji(mi, cel, e, od); if (od.length > 1) op.n = od.length + '× ' + op.n;
    return Object.assign(op, { od, rakieta: mi === 'atom', pusty: mi === 'atom' && !e, pole: MISJE[mi].pole, rob: () => razem(od.length + '× ' + MISJE[mi].n + ', ' + kto, () => { let b = ''; for (const x of od) b = dodaj(x, start, MISJE[mi].n + ', ' + kto) || b; return b; }) });
  }
  const c = x => celMisji(misjaU(x), p, e), doleca = w.filter(x => S.ang(x.p, p) <= S.zasiegLotu(S.rodzajLotu(x.k, c(x)), x)); if (!doleca.length) return { blad: 'Za daleko, zabraknie paliwa na powrót' };
  return Object.assign(opisMisji(mi, c(u), e, doleca), { od: doleca, rakieta: mi === 'atom', pusty: mi === 'atom' && !e, pole: MISJE[mi].pole, rob: () => { const w = doleca, byly = w.map(x => [x, x.cel, x.uid, x.atom, x.powrot, x.misja]); w.forEach(x => S.lotRozkaz(x, c(x))); const t = S.W.t; zapamietaj('kurs samolotu', () => S.W.t - t < 120 && byly.every(([x]) => S.byId(x.id) === x), () => byly.forEach(([x, c, i, a, pw, m]) => { x.cel = c; x.uid = i; x.atom = a; x.powrot = pw; x.misja = m; })); return ''; } });
}
let ostKlik = null;
// Drugie klikniecie dwukliku nie moze trafic w cos, co dopiero pojawilo sie pod kursorem. a: nacisniety przycisk.
let ostP = { t: -1e9 };
const zmiana = (e, a) => { ostP = { t: performance.now(), x: e.clientX, y: e.clientY, a }; };
const dwuklik = (x, y, a) => performance.now() - ostP.t < 450 && ostP.a !== a && Math.hypot(ostP.x - x, ostP.y - y) < 16;
function klik(x, y, shift, r) {
  if (film) return;
  const p = trafienie(x, y), w = wybrane(), a = kandydaci(x, y, r, w), teraz = performance.now(), tu = ostKlik && Math.hypot(ostKlik.x - x, ostKlik.y - y) < (dotyk ? 22 : 8) ? teraz - ostKlik.t : 1e9; let e = a[0];
  { const s = strzalkaW(x, y); if (s) { lecDo(s.p); $('dymek').hidden = true; return; } }
  if (dwuklik(x, y, 'mapa')) return;
  ostKlik = { x, y, t: teraz };
  if (S.W.stop) { info = opisz(e); return panel(); }
  if (stawiam) {
    if (!p) return; const b = postawione(() => S.postaw(gracz, stawiam, p)), s = b && a.find(e => e.u && e.u.d === gracz);
    if (s) { zaznacz(s.u); dzw('klik'); } else if (b) tost(b, [x, y]); else { dzw('klik'); if (!S.W.dr[gracz].zapas[stawiam]) stawiam = Object.keys(S.ZESTAW).find(k => S.W.dr[gracz].zapas[k] > 0) || ''; liczKropki(); ruszona = false; }
    return panel();
  }
  if (e && e.u && e.u.d === gracz) {
    const moje = a.filter(e => e.u && e.u.d === gracz), i = moje.findIndex(e => zazn.includes(e.u.id) || (e.u.fid && e.u.fid === floZ)); dzw('klik');
    if (tu < 350 && !e.u.fid && e.u.k !== 'radar' && !shift) { info = null; salwa = false; floZ = 0; const k = zazn.length === 1 && S.byId(zazn[0]) ? S.byId(zazn[0]).k : e.u.k; zazn = ekran.filter(e => e.u && e.u.d === gracz && e.u.k === k).map(e => e.u.id); }
    else if (tu < 4000 && moje.length > 1 && !shift && !dodawaj && i >= 0) zaznacz(moje[(i + 1) % moje.length].u); else zaznacz(e.u, shift || dodawaj);
    return panel();
  }
  if (w.length && w[0].k !== 'radar') {
    const q = e ? (e.m ? e.m.p : e.p) : p; if (!q) return;
    const z = zamiar(w, q, e, shift || salwa);
    if (z.blad) tost(z.blad, [x, y]);
    else if (z.pusty && pusty && teraz - pusty.t < 500) return;
    else if (z.pusty && !(pusty && teraz - pusty.t < 4000 && Math.hypot(pusty.x - x, pusty.y - y) < (dotyk ? 24 : 14))) { pusty = { x, y, t: teraz }; tost('Tu nic nie ma. Kliknij jeszcze raz, żeby mimo to strzelić', [x, y]); }
    else { pusty = null; const b = z.rob(); b ? tost(b, [x, y]) : dzw('klik'); const u = !b && (z.uwaga || (z.ruch && strataCelow(z.ruch, z.ruch.droga))); if (u) tost(u, [x, y]); licz(); }
    return panel();
  }
  zazn = []; info = opisz(e); panel();
}
const opisz = e => !e ? null : e.m ? { m: e.m } : { u: e.u.id };
function prawy(x, y) { if (!film && !zdejmijCel(x, y, 15)) odznacz(); }
function zdejmijCel(x, y, r) {   // zdejmuje jedna rakiete albo lot z celu pod kursorem
  const w = wybrane(), e = kandydaci(x, y, r, w)[0], p = e ? (e.m ? e.m.p : e.p) : trafienie(x, y);
  if (p && w.length) for (const u of w.slice().reverse()) { const i = u.q.map(o => S.ang(o.p, p) < .8).lastIndexOf(true); if (i >= 0) { u.q.splice(i, 1); licz(); dzw('klik'); panel(); return true; } }
  return false;
}
// Palec przytrzymany w miejscu nigdy nie strzela: zdejmuje jeden strzal z celu, a gdzie indziej pokazuje opis
let trzyma = 0;
function przytrzymanie(id) {
  const c = ciag; if (!c || c.daleko || celuje || palce.size !== 1 || !palce.has(id) || !gra || film) return; c.dlugo = 1; const { x0: x, y0: y } = c;
  if (!S.W.stop && !stawiam && zdejmijCel(x, y, 24)) { c.chwyt = null; if (navigator.vibrate) navigator.vibrate(20); tost('Zdjęty jeden rozkaz z tego celu', [x, y]); } else mysz = [x, y];
}
function przestaw(u) {   // zdejmuje jednostke z mapy i od razu pozwala postawic ja gdzie indziej
  const typ = u.fid ? S.byId(u.fid).typ : u.k; if (plynela(S.flota(u))) return; historia = []; stawiam = typ; zdejmij(u);
}
const wolnoTu = p => celuje && celuje.przestaw ? S.przenies(celuje.przestaw, p, true) : S.mozna(gracz, stawiam, p);
function liczKropki() {
  kropki = []; if (!stawiam) return; const k = T[stawiam] ? 1.6 : 2.6;
  for (let la = -78; la <= 80; la += k) for (let lo = -180; lo < 180; lo += k / Math.cos(la * S.D)) { const p = S.vec(lo, la); if ((T[stawiam] ? S.teren(p) === gracz : S.naMorzu(p)) && !wolnoTu(p)) kropki.push(p); }
}

// ---------- Podpowiedz pod kursorem ----------
function stan(u, ile) {
  const f = u.fid ? S.byId(u.fid) : null, a = [];
  if (u.k === 'silo') a.push(S.przelaczanie(u) ? `Przełącza się na ${u.tryb === 'atak' ? 'atak' : 'obronę'}, jeszcze ${mmss(u.cd)}. Do tego czasu bezbronny` : u.tryb === 'atak' ? (u.cd > 0 && u.rak ? `Przeładowuje, następna rakieta za ${mmss(u.cd)}` : 'Gotowy do ataku') : 'Broni nieba', rakiet(u.rak) + (u.q.length ? `, wycelowane: ${u.q.length}` : ''));
  else if (f) { const o = S.statkiFloty(f), s = k => o.reduce((n, x) => n + (x[k] || 0), 0); a.push(`Okręty: ${o.length} z ${FLOTY[f.typ].s.length}` + (f.droga.length ? ', płynie' : ', stoi')); if (f.typ === 'podwodne') a.push(rakiet(s('rak'))); if (f.typ === 'lotniskowce') a.push(`Myśliwce ${s('mys')}, bombowce ${s('bom')}, głowice ${s('glow')}`); }
  else if (u.k === 'baza') a.push(`Myśliwce ${u.mys}, bombowce ${u.bom}, głowice ${u.glow}`); else if (T[u.k].lata) a.push(u.powrot ? 'Wraca zatankować' : `Paliwa na ${km(u.paliwo)}`); else if (u.k === 'radar') a.push(`Widzi na ${km(T.radar.radar)}`);
  if (T[u.k].bomba || (u.k === 'bom' && u.bomba)) a.push('Ma głowicę');
  if (u.hp < T[u.k].hp && !(ile > 1)) a.push(`Uszkodzony, wytrzyma jeszcze ${u.hp} ${odm(u.hp, 'trafienie', 'trafienia', 'trafień')}`);
  return a;
}
function opis(e) {
  const W = S.W;
  if (e.rak) { const r = e.rak, za = mmss(r.t0 + r.dur - W.t), g = r.d === gracz ? cele : grozne, c = g.find(c => S.ang(c.p, r.b) < S.WYBUCH); let m = c && c.n; if (r.d === gracz) { const x = W.m.reduce((b, m) => { const d = S.ang(m.p, r.b); return d < b[0] ? [d, m.n] : b; }, [1.5, '']); m = x[1]; } return [(r.d === gracz ? 'Twoja rakieta' : 'Rakieta'), [REGIONY[r.d], (m && (r.d === gracz || grozneId.has(r.id)) ? m + ' za ' : 'Uderzy za ') + za, r.alt > S.PULAP ? 'Za wysoko dla obrony' : 'W zasięgu obrony'].concat(r.t0 + r.dur > konWojny() ? 'Nie zdąży przed końcem wojny' : [])]; }
  if (e.m) { const m = e.m; return [m.n, [REGIONY[m.d], `Żyje ${mln(m.pop)} z ${mln(m.pop0)} mln`].concat(wCelu(m.p, .4))]; }
  const u = e.u, moja = u.d === gracz; if (moja || W.stop) return [nazwaU(u), (moja ? [] : [REGIONY[u.d]]).concat(moja ? stan(u, e.ile) : [])];
  const z = u.znany[gracz];
  return [e.ile > 1 ? nazwaU(u) : T[u.k].n, [REGIONY[u.d], e.wid ? 'Widzisz go teraz' : z ? `Widziany ${mmss(W.t - z[0])} temu` : ''].concat(e.wid && u.hp < T[u.k].hp ? [`Uszkodzony: ${u.hp} z ${T[u.k].hp}`] : [], T[u.k].naziemny ? wCelu(u.p, 1.2) : []).filter(Boolean)];
}
let hov = null, hovT = 0, hovXY = '', stoi = 0, trasaKl = '', trasaH = null, trasaU = '';
function najedz(t, juz) {
  const klasy = nak.classList, wyl = !mysz || !gra || film || (ciag && ciag.daleko && !celuje) || !$('okno').hidden;
  if (wyl) { if (hov) { hov = null; $('dymek').hidden = true; klasy.remove('wez', 'nie'); } return; }
  const xy = mysz + '', ruszyl = xy !== hovXY; if (ruszyl) stoi = t; if (hov && !ruszyl && t - hovT < 130 && !juz) return; hovXY = xy; hovT = t;
  const [x, y] = mysz, p = trafienie(x, y), w = wybrane(), W = S.W; let e = null, h = '', blad = ''; hov = { x, y, p }; const st = !celuje && strzalkaW(x, y);
  if (st) { h = st.h; hov.p = null; }
  else if (stawiam && !W.stop) {
    if (p) { blad = wolnoTu(p); const s = blad && !celuje && kandydaci(x, y, 15, [])[0]; if (s && s.u && s.u.d === gracz) { e = s; hov.p = null; h = `<b>${nazwaU(s.u)}</b><div>Kliknij, żeby zaznaczyć, albo przeciągnij</div>`; } else h = `<b>${(T[stawiam] || FLOTY[stawiam]).n}</b>${blad ? `<div class="zle">${blad}</div>` : zasiegStad(p)}`; }
  } else {
    e = kandydaci(x, y, dotyk ? 24 : 15, w, !celuje).find(e => !celuje || e.m || e.u.d !== gracz) || null; const cel = e && e.rak ? null : e;
    if (e) { const [n, l] = opis(e); h = `<b>${n}</b>${l.map(z => z + '<br>').join('')}`; }
    if (!W.stop && w.length && w[0].k !== 'radar' && !(cel && cel.u && cel.u.d === gracz) && !(e && e.rak) && p) {
      const q = cel ? (cel.m ? cel.m.p : cel.p) : p, z = celuje && celuje.cele ? zamiarCelu(celuje.cele, q, cel) : zamiar(w, q, cel, salwa, celuje && celuje.tryb); hov.p = q; hov.z = z; blad = z.blad; let n = z.n || '';
      if (z.ruch && !blad) {   // trase liczymy dopiero, gdy kursor stanie, bo A* bywa drogie
        const kl = z.ruch.id + ':' + q.map(v => v.toFixed(3)); if (kl !== trasaKl && t - stoi > 140) { trasaKl = kl; trasaH = S.trasa(z.ruch.p, q); trasaU = strataCelow(z.ruch, trasaH); if (!trasaH) blad = 'Nie ma tam drogi wodnej'; }
        if (kl === trasaKl) { hov.trasa = trasaH; if (trasaH) { const d = dlugosc(z.ruch.p, trasaH); n = `${km(d)}. ${dotrze(z.ruch, d)}`; z.uwaga = trasaU; } else blad = 'Nie ma tam drogi wodnej'; } else hov.trasa = [];
      }
      if (cel || blad || z.ruch || !z.pusty) h += `<div${blad ? ' class="zle"' : ''}>${blad || n}</div>`; if (!cel && z.pusty) h += celuje ? '<div>Puste miejsce</div>' : '<div>Puste miejsce. Strzał wymaga dwóch kliknięć</div>'; if (z.uwaga && !blad) h += `<div class="zle">${z.uwaga}</div>`;
    }
  }
  hov.e = e; hov.blad = blad; klasy.toggle('wez', !!st || !!(e && e.u && e.u.d === gracz)); klasy.toggle('nie', !!blad && !e);
  const d = $('dymek'); if (h) wstaw(d, h); d.hidden = !h;
  if (h) { const s = d.offsetWidth, v = d.offsetHeight; const wx = dotyk ? x - s / 2 : x + 18 + s > SW - 8 ? x - s - 14 : x + 18, wy = dotyk ? (y - v - 40 < 8 ? y + 44 : y - v - 40) : y + 18 + v > SH - 8 ? y - v - 12 : y + 18;   // palec zaslania to, co pod nim
    d.style.transform = `translate(${Math.round(Math.max(8, Math.min(SW - s - 8, wx)))}px,${Math.round(Math.max(8, wy))}px)`; }
}
// Wskazane cele watahy, ktore przepadna, jesli poplynie ta droga
function strataCelow(f, droga) {
  if (!f || f.typ !== 'podwodne' || !droga || !droga.length) return ''; const m = S.statkiFloty(f).reduce((s, u) => s + u.q.length, 0), n = m && S.przepadna(f, droga);
  return n ? `Po drodze ${odm(n, 'przepadnie', 'przepadną', 'przepadnie')} ${n} z ${m} wskazanych celów` : '';
}
// Kiedy flota dotrze, liczone od alarmu 1, bo wtedy zaczyna sie wojna jadrowa
function dotrze(f, d) {
  const W = S.W, t = Math.max(W.t, S.ALARM[4]) + d / FLOTY[f.typ].v / W.statki, m = (t - S.ALARM[1]) / 60, kon = W.koniec || S.ALARM[1] + 3600;
  if (t > kon) return 'Nie dotrze przed końcem wojny'; if (W.alarm === 1) return `Dotrze za ${Math.ceil((t - W.t) / 60)} min`;
  return Math.abs(m) < 1 ? 'Dotrze równo z alarmem 1' : m < 0 ? `Dotrze ${Math.floor(-m)} min przed alarmem 1` : `Dotrze ${Math.ceil(m)} min po alarmie 1`;
}
// Rozstawianie: rola jednostki i jej prawdziwe zasiegi w stopniach, pierwszy jest najwazniejszy
const ZASIEGI = { silo: [['Obrona', T.silo.bron], ['Radar', T.silo.radar]], radar: [['Radar', T.radar.radar]], baza: [['Myśliwce', S.zasiegLotu('mys')], ['Radar', T.baza.radar]], lotniskowce: [['Myśliwce', S.zasiegLotu('mys')], ['Radar', T.lot.radar]], krazowniki: [['Ogień', T.kr.bron], ['Radar', T.kr.radar]], podwodne: [['Rakiety', T.op.zasiegRakiet], ['Torpedy', T.op.bron]] };
const ROLE = { silo: `Strąca rakiety i samoloty albo wystrzeliwuje ${T.silo.rakiety} własnych rakiet, nigdy naraz.`, radar: 'Wykrywa samoloty, okręty i rakiety, bo do niewidocznych celów nikt nie strzela.', baza: `Ma ${T.baza.mys} myśliwców do zwiadu i ${T.baza.bom} bombowców z ${T.baza.glow} głowicami, te sięgają ${km(S.zasiegLotu('lad'))}.`, lotniskowce: 'Pływające lotniska: wożą myśliwce i bombowce bliżej wroga i tropią okręty podwodne.', krazowniki: 'Strącają samoloty i osłaniają inne floty przed okrętami.', podwodne: `Ukryte aż do strzału, ${rakiet(FLOTY.podwodne.s.length * T.op.rakiety)} na cele w pobliżu.` };
const wZasiegu = p => S.W.m.filter(m => m.d !== gracz && S.W.dr[m.d] && m.pop > .1 && S.ang(m.p, p) <= T.op.zasiegRakiet);
function zasiegStad(p) {
  if (stawiam !== 'podwodne') return ZASIEGI[stawiam].map(([n, r], i) => `${i ? n.toLowerCase() : n} ${km(r)}`).join(', ');
  const m = wZasiegu(p); return m.length ? `Rakiety sięgną stąd ${m.length} ${m.length === 1 ? 'wrogiego miasta' : 'wrogich miast'}, ${Math.round(m.reduce((s, m) => s + m.pop, 0))} mln ludzi` : 'Rakiety nie sięgną stąd żadnego wrogiego miasta';
}
// Miejsce, dla ktorego pokazujemy zasiegi: kursor, a na ekranie dotykowym srodek wolnej mapy
function wzor() {
  if (!dotyk || celuje) return hov && hov.p ? { p: hov.p, blad: hov.blad } : null;
  const p = trafienie(SW / 2, srodekY()), blad = p && S.mozna(gracz, stawiam, p); return p && (ruszona || !blad) ? { p, blad } : null;   // zakaz dopiero, gdy gracz sam przesunal mape
}
const waski = () => SW <= 820 || SH < 500, srodekY = () => waski() ? ($('ranking').getBoundingClientRect().bottom + $('panel').getBoundingClientRect().top) / 2 : SH / 2;
// Na dotyku ustawia srodek wolnej mapy nad najblizszym dozwolonym miejscem
function nadPole() {
  ruszona = false; if (!dotyk || !stawiam || !kropki.length) return; panel();
  const c = S.vec(kam.cl, kam.cb), k = kropki.slice().sort((a, b) => S.dot(b, c) - S.dot(a, c)), p = k.slice(0, 60).find(p => [0, 1, 2, 3].every(i => !S.mozna(gracz, stawiam, S.offset(p, 1.2, i * 1.571)))) || k[0];
  lecDo(p); kam.cb -= (SH / 2 - srodekY()) * (kam.cd - 1) * 2 * Math.tan(18 * S.D) / SH / S.D;
}
const dlugosc = (p, tr) => tr.reduce((s, q, i) => s + S.ang(i ? tr[i - 1] : p, q), 0);

// ---------- Panele ----------
// Podmienia tresc bez wymiany wezlow. Wymiana przycisku miedzy wcisnieciem a puszczeniem myszy gubi klikniecie.
function wstaw(el, html) {
  if (el._html === html) return; el._html = html; const t = document.createElement('template'); t.innerHTML = html; uzgodnij(el, t.content);
}
function uzgodnij(a, b) {
  const stare = [...a.childNodes], nowe = [...b.childNodes];
  nowe.forEach((n, i) => {
    const s = stare[i]; if (!s) return a.append(n);
    if (s.nodeName !== n.nodeName || (n.dataset && s.dataset.a !== n.dataset.a)) return s.replaceWith(n);
    if (n.nodeType === 3) { if (s.data !== n.data) s.data = n.data; return; }
    for (const x of [...s.attributes]) if (!n.hasAttribute(x.name)) s.removeAttribute(x.name);
    for (const x of n.attributes) if (s.getAttribute(x.name) !== x.value) s.setAttribute(x.name, x.value);
    uzgodnij(s, n);
  });
  stare.slice(nowe.length).forEach(n => n.remove());
}
let zadOd = -1e9, ruszona = false;   // kiedy zaczal sie alarm 1 (czas rzeczywisty); czy gracz ruszyl mapa od wyboru jednostki
const guzik = (a, t, m, wci, wyl, kl) => `<button data-a="${a}"${kl ? ` class="${kl}"` : ''}${wci === undefined ? '' : ` aria-pressed="${!!wci}"`}${wyl ? ' disabled' : ''}>${t}${m ? `<span>${m}</span>` : ''}</button>`;
// Co robi kazda misja, jednym zdaniem nad guzikami
const OPISM = {
  atom: 'Wskaż miasto, instalację albo okręt. Bombowiec odpali głowicę i wróci.',
  patA: `Wskaż miejsce patrolu. Bombowiec odpali głowicę do wykrytej instalacji lub okrętu w promieniu ${km(T.bom.zasiegRakiet)}, miast nie rusza.`,
  patK: 'Wskaż miejsce patrolu albo okręt. Bombowiec atakuje okręty bez głowicy.',
  mys: 'Wskaż miejsce patrolu albo wrogi samolot. Myśliwiec goni samoloty w pobliżu.',
  zwiad: 'Wskaż miejsce do sprawdzenia. Myśliwiec doleci i od razu wróci, niczego nie goni.',
};
const guzikiMisji = (a, mys, bom, glow, akt) => Object.entries(MISJE).map(([m, x]) => guzik(a + ':' + m, waski() ? x.n.replace('konwencjo', 'konwen\u00adcjo') : x.n, x.atom ? 'głowice ' + Math.min(glow, bom) : x.k === 'bom' ? 'bombowce ' + bom : 'myśliwce ' + mys, akt(m), false, 'misja')).join('');
const KROTKIE = { lotniskowce: 'Lotniskowce', krazowniki: 'Krążowniki', podwodne: 'Okręty podwodne' };
function panel() {
  if (film) { $('panel').hidden = true; return; }
  if (!gra) return;
  const W = S.W, w = wybrane(), x = W.dr[gracz]; let h = '', niski = false;
  nak.classList.toggle('cel', !W.stop && !!(stawiam || (w.length && w[0].k !== 'radar')));
  const zap = Object.keys(S.ZESTAW).filter(k => x.zapas[k] > 0), stawiac = W.alarm >= 4 && (zap.length || W.t === 0), wst = ostatni();
  const kilka = () => dotyk ? guzik('kilka', 'Kilka', 'dodawaj', dodawaj) : '';   // zamiast klawisza Shift
  const boki = x => { const n = zadania().length; return `<div class="boki">${x}${guzik('odznacz', 'Odznacz', n ? 'zadania: ' + n : '')}</div>`; };
  const chowany = (a, t, m, jest) => guzik(a, t, m, undefined, !jest, jest ? '' : 'pusty'), cofka = () => chowany('wstecz', 'Cofnij', wst ? wst.n : '', wst), przest = W.alarm >= 4 && w.length && !plynela(S.flota(w[0])) ? guzik('przestaw', 'Przestaw', 'w inne miejsce') : '';
  if (W.stop && !info) h = '';
  else if (w.length) {
    const u = w[0], f = S.byId(floZ), ile = w.length > 1 && !f;
    if (f) {
      const dr = dlugosc(f.p, f.droga), sum = k => w.reduce((s, o) => s + (o[k] || 0) - (k === 'rak' ? o.q.length : o.q.filter(q => q.k === k).length), 0);
      let o = { ruch: dr ? `Płynie, zostało ${km(dr)}. ${dotrze(f, dr)}.` : W.alarm > 4 ? 'Floty ruszą od alarmu 4.' : 'Kliknij morze, żeby wysłać tam flotę.', salwa: W.alarm > 2 ? 'Cele wskażesz od alarmu 2, rakiety ruszą przy alarmie 1.' : `Kliknij cel w promieniu ${km(T.op.zasiegRakiet)}. Każde kliknięcie to jedna rakieta. ${W.alarm > 1 ? 'Ruszą przy alarmie 1.' : 'Strzał zdradza pozycję.'}` }[f.tryb] || (W.alarm > 3 ? 'Samoloty startują od alarmu 3.' : OPISM[f.tryb]);
      const st = strataCelow(f, f.droga); if (st) o += ` ${st}.`;
      if (f.tryb === 'salwa') o += panelCzas(w, T.op.zasiegRakiet, w.filter(x => x.rak > x.q.length)); else if (f.tryb === 'atom') o += panelCzas(w, S.zasiegLotu('lad'), w.filter(x => wolneGlow(x) > 0 && x.bom));
      h = `<h2>${FLOTY[f.typ].n}</h2><p>${o}</p><div class="wybor">` + guzik('tryb:ruch', 'Płyń', '', f.tryb === 'ruch');
      if (f.typ === 'podwodne') h += guzik('tryb:salwa', 'Rakiety', 'wolne: ' + sum('rak'), f.tryb === 'salwa') + (f.tryb === 'salwa' && w.length > 1 ? guzik('salwa', 'Salwa', 'po jednej z okrętu', salwa) : '') + guzik('cisza', 'Cisza radiowa', f.cisza ? 'nie strzela torpedami' : 'strzela, gdy może', f.cisza);
      if (f.typ === 'lotniskowce') h += guzikiMisji('tryb', sum('mys'), sum('bom'), w.reduce((n, o) => n + wolneGlow(o), 0), m => f.tryb === m) + (MISJE[f.tryb] && w.filter(o => o.k === 'lot').length > 1 ? guzik('salwa', 'Salwa', 'po jednym', salwa) : '');
      h += przest + chowany('stop', 'Stój', '', f.droga.length) + '</div>' + boki((f.typ !== 'krazowniki' ? chowany('czysc', 'Anuluj cele', '', w.some(o => o.q.length)) : '') + cofka());
    } else if (u.k === 'silo') {
      const wol = w.reduce((s, o) => s + o.rak - o.q.length, 0), kol = w.reduce((s, o) => s + o.q.length, 0), prz = w.map(S.przelaczanie).filter(Boolean), lad = w.filter(o => o.tryb === 'atak' && o.q.length && !S.przelaczanie(o)).map(o => o.cd), at = w.filter(o => o.tryb === 'atak').length, calosc = mojeK('silo').length;
      const o = prz.length ? `${prz.length > 1 ? 'Przełączają' : 'Przełącza'} się, jeszcze ${mmss(Math.max(...prz))}.` + (at && W.alarm === 2 && wol ? ' Cele możesz wskazać już teraz.' : at ? '' : ' Do tego czasu nieba nic nie broni.') : !at ? 'Obrona sama strzela do rakiet i samolotów w zasięgu.' : W.alarm > 2 ? 'Gotowe. Cele wskażesz od alarmu 2.' : W.alarm > 1 && wol ? `Kliknij cel, rakiety ruszą przy alarmie 1.${kol ? ` Wycelowane: ${kol}.` : ''}` : W.alarm > 1 ? 'Wszystkie rakiety mają już cele. Ruszą przy alarmie 1.' : at < w.length ? `Do ataku: ${at}, w obronie: ${w.length - at}. Kliknij cel, strzeli silos z największym zapasem.` : !wol ? kol ? 'Wszystkie rakiety mają już cele.' + (lad.length ? ` Następny start za ${mmss(Math.min(...lad))}.` : '') : 'Nie ma już rakiet. Silos zaraz wróci do obrony.' : ile ? 'Kliknij cel. Strzeli silos z największym zapasem rakiet.' : 'Kliknij cel. Każde kliknięcie to jedna rakieta.', broni = !at || (at < w.length && !prz.length) ? '' : mojeK('silo').some(o => o.tryb === 'obrona') ? ` W ataku nie ${at > 1 ? 'bronią' : 'broni'} nieba.` : ' Żaden twój silos nie broni teraz nieba.', poz = panelCzas(w, 180, at ? w.filter(o => o.tryb === 'atak' && o.rak > o.q.length) : w);
      h = `<h2>${ile ? 'Silosy: ' + w.length : 'Silos'}</h2><p>${o}${broni}${poz}</p><div class="wybor">` +
        guzik('silo:obrona', 'Obrona', '', !at) + guzik('silo:atak', 'Atak', !wol && kol ? 'mają cele' : rakiet(wol), at === w.length, !w.some(o => o.rak)) +
        (ile && at > 1 ? guzik('salwa', 'Salwa', 'po jednej', salwa) : '') + kilka() + (w.length < calosc ? guzik('wsio', 'Wszystkie', calosc + ' ' + odm(calosc, 'silos', 'silosy', 'silosów')) : '') + przest + '</div>' + boki(chowany('czysc', 'Anuluj cele', kol ? 'w kolejce ' + kol : '', kol) + cofka());
    } else if (u.k === 'baza') {
      const sum = k => w.reduce((n, o) => n + o[k] - o.q.filter(q => q.k === k).length, 0), calosc = mojeK('baza').length, glow = w.reduce((n, o) => n + wolneGlow(o), 0), jeden = k => w.every(o => o.tryb === k);
      h = `<h2>${ile ? 'Bazy lotnicze: ' + w.length : 'Baza lotnicza'}</h2><p>${W.alarm > 3 ? 'Samoloty startują od alarmu 3.' : MISJE[u.tryb].atom && !glow ? 'Nie ma już wolnych głowic. Zostaje patrol konwencjonalny.' : OPISM[u.tryb] + (MISJE[u.tryb].atom && W.alarm > 1 ? ' Wystartuje tak, żeby dolecieć na alarm 1.' : '')}${u.tryb === 'atom' ? panelCzas(w, S.zasiegLotu('lad'), w.filter(x => wolneGlow(x) > 0 && x.bom)) : ''}</p><div class="wybor">` +
        guzikiMisji('baza', sum('mys'), sum('bom'), glow, jeden) + (ile ? guzik('salwa', 'Salwa', 'po jednym', salwa) : '') + kilka() + (w.length < calosc ? guzik('wsio', 'Wszystkie', calosc + ' ' + odm(calosc, 'baza', 'bazy', 'baz')) : '') + przest + '</div>' + boki(chowany('czysc', 'Anuluj starty', '', w.some(o => o.q.length)) + cofka());
    } else if (u.k === 'radar') h = `<h2>Radar</h2><p>Widzi w promieniu ${km(T.radar.radar)}. Jedno trafienie go niszczy.</p>` + (przest ? `<div class="wybor">${przest}</div>` : '') + boki(cofka());
    else h = `<h2>${T[u.k].n}${ile ? ': ' + w.length : ''}</h2><p>${u.powrot ? 'Wraca, żeby zatankować.' : MISJE[u.misja] ? MISJE[u.misja].n + '. Kliknij albo przeciągnij, żeby zmienić cel.' : 'Kliknij nowy cel.'} Paliwa na ${km(Math.min(...w.map(o => o.paliwo)))}.${u.bomba ? ' Ma głowicę.' : ''}</p><div class="wybor">${Object.keys(MISJE).filter(m => MISJE[m].k === u.k && (!MISJE[m].atom || w.some(o => o.bomba))).map(m => guzik('baza:' + m, MISJE[m].n, '', misjaU(u) === m)).join('')}${guzik('powrot', 'Wracaj', 'do najbliższej bazy', undefined, w.every(o => o.powrot))}</div>${boki(cofka())}`;
  } else if (stawiac) {
    const wz = stawiam && dotyk && wzor(), male = t => t[0].toLowerCase() + t.slice(1);
    const zegar = tempo ? `Do alarmu 3 zostało ${mmss(S.ALARM[3] - W.t)}, resztę rozstawi komputer.` : '';
    h = `<div class="glowka"><div><h2>${zap.length ? 'Rozstaw siły' : 'Wszystko na miejscu'}</h2><p>${stawiam ? ROLE[stawiam] + (dotyk ? '' : ' Kliknij w polu kropek albo przeciągnij tam przycisk.') : zap.length ? 'Wybierz, co chcesz postawić.' : tempo ? 'Alarm 4 uruchomi radary i silniki okrętów.' : 'Kliknij jednostkę, jeśli chcesz ją przestawić, albo uruchom zegar.'} ${zap.length ? zegar : ''}</p>${stawiam && dotyk ? `<p class="stad">${wz ? `Na środku ekranu: ${male(wz.blad || zasiegStad(wz.p))}.` : 'Dotknij pola kropek albo przesuń mapę.'}</p>` : ''}</div><div class="wybor">` + (zap.length ? guzik('auto', 'Rozstaw za mnie') : '') + chowany('cofnij', W.t ? 'Zdejmij ostatnią' : 'Cofnij', '', doZdjecia()) + (tempo ? '' : guzik('zegar', 'Uruchom zegar', '', undefined, false, 'glowny')) + '</div></div>' + (zap.length ? '<div class="wybor stawianie">' : '') +
      zap.map(k => guzik('staw:' + k, svg(ZNAK[k]) + `<strong>${KROTKIE[k] || T[k].n}</strong>`, 'zostało ' + x.zapas[k], stawiam === k, false, 'typ')).join('') + (zap.length ? '</div>' : '');
  } else if (info && (info.m || S.byId(info.u))) {
    const u = info.u && S.byId(info.u), [n, l] = opis(info.m ? info : { u, wid: S.widzi(gracz, u) || W.stop, ile: 1 }); h = `<h2>${n}</h2><p>${l.join('. ')}.</p>`;
  } else if (!W.stop) {
    const z = zadania(); niski = W.alarm === 1 && performance.now() - zadOd > 14000;
    if (niski) h = z.length ? '<div class="wybor zadania">' + z.map(x => guzik('zad:' + x.id, SW > 760 ? x.n : x.kr, '', undefined, false, 'zad')).join('') + '</div>' : ''; else h = `<h2>${['', 'Broń jądrowa odblokowana', 'Ostatnie przygotowania', 'Okręty i samoloty mogą strzelać', 'Floty mogą płynąć', 'Siły na miejscu'][W.alarm]}</h2>` +
      (z.length ? '<div class="wybor zadania">' + z.map(x => guzik('zad:' + x.id, x.n, x.m, undefined, false, 'zad')).join('') + '</div>' : `<p>${W.alarm === 5 ? tempo ? 'Alarm 4 uruchomi radary i silniki okrętów.' : 'Gra stoi na pauzie.' : 'Wszystko w toku. Kliknij jednostkę, żeby zmienić jej rozkazy.'}</p>`);
  }
  $('panel').classList.toggle('niski', niski); wstaw($('panel'), h); $('panel').hidden = !h; const n = $('panel').querySelectorAll('.wybor button').length; $('panel').style.setProperty('--n', n < 6 ? Math.max(n, 3) : Math.ceil(n / 2));   // kolumny na telefonie
  ustawTost();
}
// Najwyzej cztery rzeczy, ktore warto teraz zrobic. Klikniecie zaznacza wlasciwa jednostke; zrobione znikaja same.
const kolej = {}; const nastepnyZ = (id, a) => a[(kolej[id] = (kolej[id] === undefined ? 0 : kolej[id] + 1)) % a.length];
function zadania() {
  const W = S.W, z = [], moje = W.u.filter(u => u.d === gracz), miasta = W.m.filter(m => m.d !== gracz && W.dr[m.d] && m.pop > .4), odMiast = p => miasta.reduce((b, m) => Math.min(b, S.ang(m.p, p)), 180);
  const floty = W.f.filter(f => f.d === gracz), silosy = moje.filter(u => u.k === 'silo' && u.rak > 0), at = silosy.filter(u => u.tryb === 'atak'), lotniska = moje.filter(u => u.k === 'baza' || u.k === 'lot'), rak = W.r.some(r => r.d === gracz);
  const flota = (f, tryb) => { zaznacz(S.statkiFloty(f)[0]); f.tryb = tryb; lecDo(f.p); }, wrogie = W.u.filter(u => u.d !== gracz && u.k === 'silo' && u.znany[gracz]);
  // Zadanie, ktore nie zdazy przyniesc skutku przed koncem wojny, nie ma sensu
  const miastaP = miasta.map(m => m.p), sens = (u, zas) => W.alarm > 1 || mozeTrafic(u, zas, miastaP);
  if (W.alarm === 4) {
    const stoja = floty.filter(f => !f.droga.length && !plynela(f)).sort((a, b) => odMiast(b.p) - odMiast(a.p));
    for (const [typ, n] of [['podwodne', 'Wyślij okręty podwodne'], ['lotniskowce', 'Wyślij lotniskowce'], ['krazowniki', 'Wyślij krążowniki']]) { const a = stoja.filter(f => f.typ === typ); if (a.length) z.push({ id: typ, n, m: `stoją: ${a.length} ${odm(a.length, 'flota', 'floty', 'flot')}`, rob: () => flota(nastepnyZ(typ, a), 'ruch') }); }
  }
  if (W.alarm <= 2) {
    const wolne = at.reduce((s, u) => s + u.rak - u.q.length, 0), nietkniete = miasta.filter(m => !cele.some(c => S.ang(c.p, m.p) < .5)).sort((a, b) => b.pop - a.pop);
    if (wolne && at.some(u => u.rak > u.q.length && sens(u, 180))) z.push({ id: 'cele', n: 'Wskaż cele silosom', kr: 'Cele', m: 'wolne rakiety: ' + wolne, rob: () => { zaznacz(at[0]); zazn = at.map(u => u.id); if (nietkniete[0]) lecDo(nietkniete[0].p); } });
    const op = floty.filter(f => f.typ === 'podwodne' && S.statkiFloty(f).some(u => u.rak > u.q.length && sens(u, T.op.zasiegRakiet)) && odMiast(f.p) < T.op.zasiegRakiet);
    if (op.length) z.push({ id: 'salwa', n: W.alarm > 1 ? 'Wskaż cele okrętom podwodnym' : 'Strzelaj z okrętów podwodnych', kr: 'Okręty', m: `w zasięgu miast: ${op.length} ${odm(op.length, 'flota', 'floty', 'flot')}`, rob: () => flota(nastepnyZ('salwa', op), 'salwa') });
  }
  if (W.alarm <= 2 && silosy.some(u => sens(u, 180)) && !at.length && !rak) z.push({ id: 'podzial', n: 'Wybierz silosy do ataku', kr: 'Silosy', m: grozneId.size ? 'uwaga, nadlatują rakiety: 4 min bez obrony' : 'przez 4 min przełączania nie bronią', rob: () => { const a = silosy.slice().sort((a, b) => odMiast(b.p) - odMiast(a.p)).slice(0, Math.ceil(silosy.length / 2)); zaznacz(a[0]); zazn = a.map(u => u.id); lecDo(a[0].p); } });
  if (W.alarm <= 3) {
    const daleko = floty.filter(f => f.typ === 'podwodne' && S.statkiFloty(f).some(u => u.rak) && odMiast(f.droga.length ? f.droga[f.droga.length - 1] : f.p) > T.op.zasiegRakiet - 2
      && Math.max(W.t, S.ALARM[1]) + (odMiast(f.p) - T.op.zasiegRakiet) / FLOTY.podwodne.v / W.statki + T.op.zasiegRakiet / S.V_RAKIETY < konWojny());
    if (daleko.length) z.push({ id: 'podplyn', n: 'Podpłyń okrętami podwodnymi', kr: 'Podpłyń', m: `poza zasięgiem miast: ${daleko.length} ${odm(daleko.length, 'flota', 'floty', 'flot')}`, rob: () => flota(nastepnyZ('podplyn', daleko), 'ruch') });
    const mys = lotniska.filter(u => u.mys > 0).sort((a, b) => odMiast(a.p) - odMiast(b.p));
    if (mys.length && !moje.some(u => u.k === 'mys') && !lotniska.some(u => u.q.some(o => o.k === 'mys')) && wrogie.length < 3 && (silosy.some(u => sens(u, 180)) || lotniska.some(u => u.bom && u.glow && sens(u, S.zasiegLotu('lad'))))) z.push({ id: 'zwiad', n: 'Wyślij myśliwiec na zwiad', kr: 'Zwiad', m: 'znane silosy wroga: ' + wrogie.length, rob: () => { const u = mys[0]; zaznacz(u); if (u.fid) S.byId(u.fid).tryb = 'zwiad'; else u.tryb = 'zwiad'; lecDo(u.p); } });
  }
  if (cisza() || przewija) { const strata = !przewija && przepadnaZaraz() ? zdazy(0) : 0; z[strata ? 'push' : 'unshift']({ id: 'przewin', n: przewija ? 'Zatrzymaj przewijanie' : strata ? 'Przewiń mimo to' : 'Przewiń do następnego strzału', kr: przewija ? 'Stop' : 'Przewiń', m: strata ? `${odm(strata, 'przepadnie', 'przepadną', 'przepadnie')} ${rakiet(strata)}` : 'nikt teraz nie strzela', rob: () => { if (przewija) stopPrzew(); else { przewPo = tempo; przewija = strata ? 2 : 1; } } }); }
  if (W.alarm === 1) {
    const got = u => Math.min(u.bom - u.q.filter(o => o.k === 'bom').length, wolneGlow(u)), bom = lotniska.filter(u => got(u) > 0 && odMiast(u.p) < S.zasiegLotu('lad') && sens(u, S.zasiegLotu('lad'))), n = bom.reduce((s, u) => s + got(u), 0);
    if (n && !moje.some(u => u.k === 'bom' && u.bomba)) z.push({ id: 'bom', n: 'Wyślij bombowce z głowicami', kr: 'Bombowce', m: 'gotowe: ' + n, rob: () => { const u = bom.find(u => u.k === 'baza') || bom[0]; zaznacz(u); if (u.fid) S.byId(u.fid).tryb = 'atom'; else { zazn = bom.filter(x => x.k === 'baza').map(x => x.id); bom.forEach(x => { if (x.k === 'baza') x.tryb = 'atom'; }); } lecDo(u.p); } });
  }
  const mimo = z.findIndex(x => x.n === 'Przewiń mimo to'); return mimo > 3 ? [...z.slice(0, 3), z[mimo]] : z.slice(0, 4);
}
$('panel').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || (e.detail && dwuklik(e.clientX, e.clientY, b.dataset.a))) return; zmiana(e, b.dataset.a); const [a, v] = b.dataset.a.split(':'), w = wybrane(), f = S.byId(floZ); dzw('klik');
  if (a === 'staw') { stawiam = stawiam === v ? '' : v; liczKropki(); if (dotyk && stawiam && (p => !p || S.mozna(gracz, stawiam, p))(trafienie(SW / 2, srodekY()))) nadPole(); }
  else if (a === 'auto') { postawione(() => S.rozstawReszte(gracz)); stawiam = ''; } else if (a === 'cofnij') { if (S.W.t === 0) zdejmijGrupe(); else { const u = doZdjecia(); if (u) zdejmij(u); } } else if (a === 'zegar') ustawTempo(5);
  else if (a === 'tryb') f.tryb = v; else if (a === 'cisza') f.cisza = f.cisza ? 0 : 1; else if (a === 'stop') { const st = f.droga; f.droga = []; const no = f.droga; zapamietaj('kurs floty', () => S.byId(f.id) === f && f.droga === no, () => { f.droga = st; }); }
  else if (a === 'silo') zmienTryb(w, v); else if (a === 'baza') w.forEach(u => u.tryb = v);
  else if (a === 'czysc') { const byly = w.map(u => [u, u.q, u.tryb]).filter(z => z[1].length); byly.forEach(([u]) => u.q = []); zapamietaj('anulowane cele', () => byly.every(([u, , t]) => S.byId(u.id) === u && !u.q.length && u.tryb === t), () => byly.forEach(([u, q]) => { u.q = q.slice(0, u.k === 'baza' || u.k === 'lot' ? 9 : u.rak); })); licz(); }
  else if (a === 'zad') { const z = zadania().find(z => z.id === v); if (z) z.rob(); } else if (a === 'odznacz') odznacz(); else if (a === 'wsio') wszystkie(); else if (a === 'salwa') salwa = !salwa; else if (a === 'kilka') dodawaj = !dodawaj; else if (a === 'wstecz') { cofnij(); licz(); } else if (a === 'przestaw') przestaw(w[0]); else if (a === 'powrot') w.forEach(u => u.powrot = 1);
  panel();
});
$('alarm').innerHTML = [5, 4, 3, 2, 1].map(n => `<li title="${['', 'Alarm 1: broń jądrowa', 'Alarm 2: można wskazywać cele rakietom', 'Alarm 3: strzelają okręty i samoloty', 'Alarm 4: działają radary, floty mogą płynąć', 'Alarm 5: rozstawianie sił'][n]}">${n}</li>`).join('');
let ostTempo = 5;
$('tempo').innerHTML = [[0, 'Pauza', 'spacja'], [1, '1×', '1'], [5, '5×', '2'], [10, '10×', '3'], [20, '20×', '4']].map(([v, n, k]) => `<button data-v="${v}" title="Klawisz: ${k}">${n}</button>`).join('');
$('tempo').onclick = e => { const b = e.target.closest('button'); if (b) ustawTempo(+b.dataset.v); };
// Cisza: od 3 minut nikt nie strzela. Starty widac kazdemu, wiec guzik nie zdradza niczego o zapasach wroga.
let przewija = 0; const cisza = () => S.W.alarm === 1 && !S.W.stop && !S.W.r.length && S.W.t - Math.max(S.W.ostRuch || 0, S.ALARM[1]) > 180;
let przewPo = 0; function stopPrzew() { if (S.W.stop) przewija = 0; else ustawTempo(przewPo); }
// Ile glowic gracza zdazy jeszcze spasc na jakies miasto, gdyby strzelal od tej chwili z zapasem m sekund
function zdazy(m) {
  const kon = konWojny() - m, miasta = S.W.m.filter(c => c.d !== gracz && S.W.dr[c.d] && c.pop > .4); let n = 0;
  for (const u of S.W.u) if (u.d === gracz && (u.rak || (u.bom && u.glow))) {
    const zas = u.k === 'silo' ? 181 : u.k === 'op' ? T.op.zasiegRakiet : S.zasiegLotu('lad'); let p = null, d = zas; for (const c of miasta) { const a = S.ang(u.p, c.p); if (a < d) { d = a; p = c.p; } }
    if (p) { const ile = u.rak || Math.min(u.bom, u.glow); for (let i = 0; i < ile && S.dolot(u, p, u.rak ? i : undefined) <= kon; i++) n++; }
  }
  return n;
}
const przepadnaZaraz = () => zdazy(180) < zdazy(0);
function ustawTempo(v) { przewija = 0; tempo = v; if (v) ostTempo = v; for (const b of $('tempo').children) b.setAttribute('aria-pressed', +b.dataset.v === v); panel(); }
// Regula 20% glowic skrocila wojne. Czytamy to z konca wojny, wiec dziala tez po wczytaniu zapisu.
const maloGlowic = () => !S.W.stop && S.W.alarm === 1 && S.W.koniec < S.ALARM[1] + S.KONIEC_PO - 1;
function pasek() {
  $('malo').hidden = !maloGlowic();
  const W = S.W; licz(); [...$('alarm').children].forEach((l, i) => l.className = 5 - i === W.alarm ? 'jest a' + W.alarm : '');
  $('zegar').textContent = mmss(film ? film.t + S.ALARM[1] : W.t); $('nastepny').textContent = film ? 'powtórka' : W.stop ? 'koniec wojny' : W.alarm > 1 ? `alarm ${W.alarm - 1} za ${mmss(S.ALARM[W.alarm - 1] - W.t)}` : `koniec za ${mmss(W.koniec - W.t)}`;
  wstaw($('ranking'), Object.values(film ? film.dr : W.dr).sort((a, b) => S.wynik(b.d, b) - S.wynik(a.d, a) || a.d - b.d).map(x => `<div class="w ${x.d === gracz ? 'ja' : ''}" style="--k:${KOLORY[x.d]}"><i></i><span>${REGIONY[x.d]}</span><b>${liczba(S.wynik(x.d, x))}</b><u><s style="width:${Math.max(0, 100 - x.straty).toFixed(0)}%"></s></u><small>zabici ${mln(x.zabici)}, straty ${mln(x.straty)} mln</small></div>`).join(''));
  const ile = grozne.reduce((s, g) => s + g.ile, 0), z = $('zagrozenie'); z.hidden = !ile; $('hud').classList.toggle('grozi', !!ile); $('hud').classList.toggle('stop', !!W.stop); $('wynikB').hidden = !(W.stop && !film && $('koniec').hidden);
  if (ile) wstaw(z, `${ile === 1 ? 'Nadlatuje rakieta' : odm(ile, '', 'Nadlatują ', 'Nadlatuje ') + rakiet(ile)}<span>${grozne[0].n} za ${mmss(grozne[0].t - W.t)}${grozne[1] && SW > 820 ? `, ${grozne[1].n} za ${mmss(grozne[1].t - W.t)}` : ''}</span>`);
  rysujLog();
  zakryte = ['gora', 'ranking', 'panel', 'zagrozenie', 'rog', 'log', 'film'].map(i => $(i)).filter(e => !e.hidden).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => [r.left, r.top, r.right, r.bottom]);
}
const liczba = x => String(Math.round(x)).replace('-', '−');
$('zagrozenie').onclick = () => { if (grozne[0]) lecDo(grozne[0].p); };
const rozwinRanking = () => $('ranking').setAttribute('aria-expanded', $('ranking').classList.toggle('pelny'));
$('ranking').onclick = rozwinRanking; $('ranking').onkeydown = e => { if (e.key === 'Enter') rozwinRanking(); };
// Bez miejsca: na gorze ekranu. Z miejscem [x, y]: tuz przy kliknieciu, ktore sie nie udalo.
let tt = 0, ttDo = 0; function tost(t, xy, ms) {
  // Podpowiedz juz to mowi: wystarczy, ze mignie
  if (xy && !$('dymek').hidden && $('dymek').textContent.includes(t)) { const d = $('dymek'); d.classList.remove('mig'); void d.offsetWidth; d.classList.add('mig'); $('tost').classList.remove('jest'); return; }
  const e = $('tost'); e.textContent = t; e.classList.add('jest'); e.classList.toggle('blisko', !!xy); e.style.left = e.style.top = ''; if (!xy && waski() && gra) panel();
  if (xy) { e.style.left = Math.max(8, Math.min(SW - e.offsetWidth - 8, xy[0] - e.offsetWidth / 2)) + 'px'; e.style.top = Math.max(8, xy[1] - e.offsetHeight - 22) + 'px'; }
  else ustawTost();
  ttDo = performance.now() + (ms || 2600); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('jest'), ms || 2600);
}
// Panel rosnie i maleje, gdy komunikat jeszcze wisi, wiec panel() wola to za kazdym razem
function ustawTost() {
  const e = $('tost'); if (!e.classList.contains('jest') || e.classList.contains('blisko')) return;
  e.style.top = waski() && gra && !$('panel').hidden ? $('panel').getBoundingClientRect().top - e.offsetHeight - 10 + 'px' : SW > 820 && !$('zagrozenie').hidden ? '132px' : '';   // na telefonie u gory jest dziennik
}
// ---------- Ekran koncowy ----------
const KROTKO = ['', 'Am. Płn.', 'Am. Płd.', 'Europa', 'Eurazja', 'Azja', 'Afryka'], DOP = ['', 'Ameryki Północnej', 'Ameryki Południowej', 'Europy', 'Eurazji', 'Azji', 'Afryki i Bliskiego Wschodu'];
const pkt = d => Math.round(S.wynik(d));
const ciosy = () => Object.entries(S.W.ciosy).map(([k, [o, ile, t]]) => { const [d, i] = k.split(':').map(Number); return { d, m: S.W.m[i], o, ile, t }; }).sort((a, b) => b.o - a.o);
// Dlaczego taki wynik: jedno zdanie o punktach, jedno o rakietach. Kazda liczba pochodzi z tej partii.
function przyczyna(r) {
  const W = S.W, ja = W.dr[gracz], [odp, zbil, padly, silosy, spadlo, bez] = W.licz[gracz], pelna = W.hist.pelna, x = r.find(x => x.d !== gracz), roz = pkt(gracz) - pkt(x.d), a = [];
  if (pelna && !Object.values(W.licz).some(l => l[0])) return 'Nie wystartowała ani jedna rakieta i nikt nie zginął.';
  const zab = ja.zabici - x.zabici, str = x.straty - ja.straty, zn = roz > 0 ? 1 : -1, wz = { zwykle: [2, 1], ocalali: [0, 1], zaglada: [1, 0] }[W.punkty], atak = roz === 0 || zab * wz[0] * zn >= str * wz[1] * zn;
  if (!roz) a.push(`Tyle samo punktów: ty i ${r.filter(y => y.d !== gracz && pkt(y.d) === pkt(gracz)).map(y => REGIONY[y.d]).join(', ')}.`);
  else {
    const n = Math.abs(roz); a.push(roz > 0 ? `Przewaga nad drugim miejscem: ${n} ${odm(n, 'punkt', 'punkty', 'punktów')}.` : `Do pierwszego miejsca zabrakło ${n} ${n === 1 ? 'punktu' : 'punktów'}.`);
    if (Math.abs(atak ? zab : str) >= .1) a[0] += ` Najbardziej zaważyły ${atak ? 'ofiary zadane wrogom' : 'własne straty'}: ty ${mln(atak ? ja.zabici : ja.straty)} mln, ${REGIONY[x.d]} ${mln(atak ? x.zabici : x.straty)} mln.`;
  }
  if (!pelna) return a[0];
  const wLocie = W.r.filter(q => q.d === gracz).length, doszlo = Math.max(0, odp - padly - wLocie), gl = S.glowice(gracz), bylo = silosy + mojeK('silo').length, zlap = wLocie ? `, ${wLocie} nie ${odm(wLocie, 'zdążyła', 'zdążyły', 'zdążyło')} przed końcem wojny` : '';
  // bez: wybuchy u gracza tam, gdzie zaden silos nie byl w obronie. Zapisy z polowy wojny sprzed tego licznika go nie maja.
  const goly = bez >= 5 && bez >= spadlo * .5 ? (bez === spadlo ? `Wszystkie rakiety, które do ciebie doleciały (${spadlo}), spadły` : `${bez} z ${spadlo} rakiet, które do ciebie doleciały, ${odm(bez, '', 'spadły', 'spadło')}`) + ' tam, gdzie nie bronił żaden silos.' : '';
  if (atak) {
    if (!odp) a.push(`Nie wystartowała żadna twoja rakieta${gl ? `, niewystrzelone głowice: ${gl}` : ''}${silosy ? `, stracone silosy: ${silosy} z ${bylo}` : ''}.`);
    else if (roz < 0 && gl >= 5 && gl >= odp * .5) a.push(`Wystrzelone głowice: ${odp}${wLocie ? ` (${wLocie} nie ${odm(wLocie, 'zdążyła', 'zdążyły', 'zdążyło')} dolecieć przed końcem wojny)` : ''}, niewystrzelone: ${gl}${silosy ? `, stracone silosy: ${silosy} z ${bylo}` : ''}.` + (odp >= 5 && padly >= odp * .4 ? ` Z wystrzelonych wróg strącił ${padly}.` : ''));
    else if (roz < 0 && odp >= 5 && padly >= odp * .4) a.push(`Z ${odp} twoich rakiet wróg strącił ${padly}.`);
    else if (roz < 0 && silosy >= 3) a.push(`Stracone silosy: ${silosy} z ${bylo}.` + (odp > 1 ? ` Do celu doleciało ${doszlo} z ${odp} rakiet${zlap}.` : ''));
    else a.push(odp > 1 ? `Do celu doleciało ${doszlo} z ${odp} twoich rakiet${zlap}.` : `Twoja jedyna rakieta ${doszlo ? 'doleciała do celu' : padly ? 'została strącona' : 'nie zdążyła dolecieć'}.`);
    if (roz < 0 && goly && str * wz[1] <= roz * .3) a.push(goly);   // wlasne straty to co najmniej trzecia czesc roznicy
  } else {
    const kto = {}; for (const c of ciosy()) if (c.m.d === gracz) kto[c.d] = (kto[c.d] || 0) + c.o;
    const k = Object.entries(kto).sort((p, q) => q[1] - p[1]), obrona = `Twoja obrona strąciła ${rakiet(zbil)}, u ciebie ${odm(spadlo, 'wybuchła', 'wybuchły', 'wybuchło')} ${spadlo}.`.replace('strąciła 1 rakieta', 'strąciła 1 rakietę');
    if (roz < 0 && goly) a.push(goly + (zbil ? ` Twoja obrona strąciła ${rakiet(zbil)}.`.replace('1 rakieta', '1 rakietę') : ' Twoja obrona nie strąciła żadnej rakiety.'));
    else if (roz < 0 && k.length > 1 && +k[0][0] !== gracz && k[0][1] >= k[1][1] + .1) a.push(`Najwięcej twoich ludzi, ${mln(k[0][1])} z ${mln(ja.straty)} mln, zginęło od rakiet ${DOP[k[0][0]]}.` + (zbil ? '' : ' Twoja obrona nie strąciła żadnej.'));
    else a.push(!zbil && !spadlo ? ja.straty < .05 ? 'Na twój ląd nie spadła żadna rakieta.' : 'Twoja obrona nie strąciła żadnej rakiety.' : zbil ? obrona : `U ciebie ${odm(spadlo, 'wybuchła', 'wybuchły', 'wybuchło')} ${rakiet(spadlo)}, obrona nie strąciła żadnej.`);
  }
  return a.join(' ');
}
// Wynik wszystkich stron od alarmu 1. Linie podpisane na koncach, dokladne liczby pod kursorem i w tabeli.
function wykres() {
  const el = $('wykres'); if (!el) return; const W = S.W, h = W.hist, ds = Object.keys(W.dr).map(Number), T0 = h.w.map((w, i) => [h.od + i * 30, w]).filter(z => z[0] < W.t).concat([[W.t, ds.map(pkt)]]);
  if (T0.length < 3) { el.hidden = true; return; }
  const s = el.clientWidth, v = SW > 820 ? 200 : 180, L = 38, P = 74, G = 10, D = 22, x0 = T0[0][0], x1 = W.t, w = T0.flatMap(z => z[1]); let a = Math.min(0, ...w), b = Math.max(10, ...w);
  const kr = [10, 20, 25, 50, 100, 200].find(k => (b - a) / k <= 5) || 500; a = Math.floor(a / kr) * kr; b = Math.ceil(b / kr) * kr;
  const X = t => L + (t - x0) / (x1 - x0) * (s - L - P), Y = q => G + (b - q) / (b - a) * (v - G - D); let g = '';
  for (let q = a; q <= b; q += kr) g += `<path class="${q ? 'siat' : 'zero'}" d="M${L} ${Y(q).toFixed(1)}H${s - P}"/><text x="${L - 7}" y="${(Y(q) + 4).toFixed(1)}" text-anchor="end">${liczba(q)}</text>`;
  const kt = [300, 600, 900, 1200].find(k => (x1 - x0) / k <= (SW > 820 ? 6 : 3)) || 1800; for (let t = Math.ceil(x0 / kt) * kt; t <= x1; t += kt) if (X(t) < s - P - 8) g += `<text x="${X(t).toFixed(1)}" y="${v - 4}" text-anchor="middle">${mmss(t)}</text>`;
  const kol = ds.map((d, i) => ({ d, i, y: Y(pkt(d)) })).sort((p, q) => p.y - q.y), ys = kol.map(k => k.y);
  for (let n = 0; n < 40; n++) for (let i = 1; i < ys.length; i++) { const br = 15 - (ys[i] - ys[i - 1]); if (br > 0) { ys[i] += br / 2; ys[i - 1] -= br / 2; } if (ys[0] < 10) ys[0] = 10; if (ys[ys.length - 1] > v - 8) ys[ys.length - 1] = v - 8; }
  for (const k of kol.slice().sort((p, q) => (p.d === gracz) - (q.d === gracz))) { const e = T0.map(([t, q]) => X(t).toFixed(1) + ' ' + Y(q[k.i]).toFixed(1)).join('L'), j = kol.indexOf(k); if (k.d === gracz) g += `<path class="tlo" d="M${e}"/>`; g += `<path class="linia${k.d === gracz ? ' ja' : ''}" style="stroke:${KOLORY[k.d]}" d="M${e}"/><path class="lacz" style="stroke:${KOLORY[k.d]}" d="M${s - P} ${k.y.toFixed(1)}L${s - P + 8} ${ys[j].toFixed(1)}h6"/><text class="${k.d === gracz ? 'ja' : ''}" x="${s - P + 18}" y="${(ys[j] + 5).toFixed(1)}">${KROTKO[k.d]}</text>`; }
  el.innerHTML = `<svg width="${s}" height="${v}" role="img" aria-label="Wykres wyniku wszystkich stron w czasie, końcowe liczby są w tabeli">${g}<path class="kur" d="" /></svg><div class="odczyt" hidden></div>`;
  const od = el.querySelector('.odczyt'), kur = el.querySelector('.kur'), chowaj = () => { od.hidden = true; kur.setAttribute('d', ''); };
  el.onpointermove = el.onpointerdown = e => {
    const x = e.clientX - el.getBoundingClientRect().left; if (x < L - 6 || x > s - P + 6) return chowaj(); const t = x0 + (x - L) / (s - L - P) * (x1 - x0), z = T0.reduce((p, q) => Math.abs(q[0] - t) < Math.abs(p[0] - t) ? q : p), px = X(z[0]);
    kur.setAttribute('d', `M${px.toFixed(1)} ${G}V${v - D}`); od.hidden = false; od.innerHTML = `<b>${mmss(z[0])}</b>` + ds.map((d, i) => [d, z[1][i]]).sort((p, q) => q[1] - p[1]).map(([d, q]) => `<div style="--k:${KOLORY[d]}"><i></i>${KROTKO[d]}<em>${liczba(q)}</em></div>`).join('');
    od.style.left = (px + 12 + od.offsetWidth > s ? px - 12 - od.offsetWidth : px + 12) + 'px';
  }; el.onpointerleave = chowaj;
}
addEventListener('resize', () => { if (!$('koniec').hidden) wykres(); });
function pokazKoniec() {
  usunZapis(); odznacz(); log = log.filter(e => e.kl !== 'o'); zapiszWynik(); $('tost').classList.remove('jest'); dymki = []; if (document.activeElement) document.activeElement.blur();   // spacja wcisnieta dla pauzy nie ma niczego wybrac
  const W = S.W, r = Object.values(W.dr).sort((a, b) => S.wynik(b.d) - S.wynik(a.d)), m = 1 + r.filter(x => pkt(x.d) > pkt(gracz)).length, remis = r.filter(x => pkt(x.d) === pkt(gracz)).length > 1, suma = r.reduce((s, x) => s + x.straty, 0), c = ciosy();
  const lista = (n, a, kto) => `<h2>${n}</h2>` + (a.length ? a.slice(0, 3).map(x => `<button data-m="${x.m.i}" title="Pokaż na mapie" style="--k:${KOLORY[kto(x)]}"><b>${x.m.n}${x.ile > 1 ? ` (${x.ile}×)` : ''}</b><span>${mln(x.o)} mln${r.length > 2 ? ', ' + KROTKO[kto(x)] : ''}</span></button>`).join('') : '<p class="maly">Brak.</p>');
  $('koniec').innerHTML = `<div class="przewijane"><h1>${suma < .05 ? 'Nikt nie zginął' : m > 1 ? `${m}. miejsce z ${r.length}` : remis ? 'Remis na pierwszym miejscu' : 'Wygrana, cokolwiek to znaczy'}</h1><p class="czemu">${przyczyna(r)}</p>
<div class="dwie"><div><h2>Wynik w czasie</h2><div id="wykres"></div></div><div id="ciosy">${lista('Najcięższe uderzenia zadane', c.filter(x => x.d === gracz && x.m.d !== gracz), x => x.m.d)}${lista('Najcięższe uderzenia przyjęte', c.filter(x => x.m.d === gracz), x => x.d)}</div></div>${W.hist.pelna ? '' : `<p class="maly">Zapis pochodzi z wcześniejszej wersji gry, więc wykres i uderzenia zaczynają się od ${mmss(W.hist.od)}.</p>`}
<table><thead><tr><th>Mocarstwo</th><th class="szer">Rakiety wystrzelone</th><th class="szer">Rakiety strącone</th><th>Zabici wrogowie, mln</th><th>Własne straty, mln</th><th>Wynik</th></tr></thead><tbody>${r.map(x => { const l = W.hist.pelna ? W.licz[x.d] : [stat(x.d).st, stat(x.d).zb]; return `<tr class="${x.d === gracz ? 'ja' : ''}" style="--k:${KOLORY[x.d]}"><td><i></i>${REGIONY[x.d]}</td><td class="szer">${l[0]}</td><td class="szer">${l[1]}</td><td>${mln(x.zabici)}</td><td>${mln(x.straty)}</td><td>${liczba(S.wynik(x.d))}</td></tr>`; }).join('')}</tbody></table>
<p class="maly">Zginęło ${Math.round(suma)} mln ludzi z ${r.length * 100} mln. ${OPISY[W.punkty]}</p></div><div class="rzad"><button class="glowny" id="odnowa">Nowa gra</button>${W.tasma && W.tasma.r.length ? '<button id="powtorka">Powtórka</button>' : ''}<button id="obejrzyj">Obejrzyj mapę</button></div>`;
  $('koniec').hidden = false; wykres(); $('odnowa').onclick = doMenu; if ($('powtorka')) $('powtorka').onclick = pokazFilm; $('obejrzyj').onclick = () => { $('koniec').hidden = true; pasek(); };
  $('ciosy').onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = W.m[+b.dataset.m]; $('koniec').hidden = true; info = { m }; kam.cd = Math.min(kam.cd, SW < SH ? 2.8 : 2.1); lecDo(m.p); panel(); pasek(); };
}
$('wynikB').onclick = () => { $('koniec').hidden = false; info = null; panel(); pasek(); };

// ---------- Powtorka wojny ----------
// Obraz zalezy tylko od film.s, czyli sekundy powtorki, wiec przewijanie dziala w obie strony i nic sie nie rozjezdza.
let film = null;
const FILM = { najkrocej: 12, najdluzej: 34, ogon: 3, krok: 5, widok: 5 };   // sekundy; ogon: na wygasniecie ostatnich wybuchow; krok: sekundy gry
function wczytajTasme() {
  const W = S.W, q = W.tasma, od = S.ALARM[1], K = FILM.krok, dl = W.t - od, r = [], miejsce = (a, i) => S.vec(a[i] / 10, a[i + 1] / 10);
  for (let i = 0; i < q.r.length; i += S.POLE_R) {
    const a = miejsce(q.r, i + 3), b = miejsce(q.r, i + 5), kat = S.ang(a, b), ile = q.r[i + 7];
    r.push({ t: q.r[i], d: q.r[i + 1], silos: !q.r[i + 2], a, b, h: .03 + .28 * kat / 180, dur: ile > 0 ? ile : S.czasLotu(kat), k: ile ? q.r[i] + Math.abs(ile) : 1e9, zbita: ile < 0, o: 0, naj: null, ile: 0 });
  }
  // Zegar zwalnia przed wybuchami, w ktorych gina ludzie, a przyspiesza, gdy rakiety tylko leca; pusty czas prawie znika
  const wLocie = new Array(Math.ceil(dl / K) + 1).fill(0), czas = [0]; for (const x of r) for (let i = Math.floor(x.t / K); i <= Math.min(wLocie.length - 1, x.k / K); i++) wLocie[i]++;
  const bum = wLocie.map(() => 0); for (let i = 0; i < q.o.length; i += 3) if (q.o[i + 2] > 50) { const j = Math.floor(r[q.o[i]].k / K); for (let v = Math.max(0, j - 2); v <= Math.min(bum.length - 1, j + 1); v++) bum[v]++; }
  const po = bum.reduce((m, n, i) => n ? i : m, 0); wLocie.forEach((n, i) => czas.push(czas[i] + (n && i <= po ? .08 + .12 * Math.min(1, n / 6) + .8 * Math.min(1, bum[i] / 2) : .02)));
  const suma = czas[czas.length - 1], trwa = Math.max(FILM.najkrocej, Math.min(FILM.najdluzej, suma * K / 28)); for (let i = 0; i < czas.length; i++) czas[i] *= trwa / suma;
  const naS = t => { const i = Math.max(0, Math.min(wLocie.length - 1, Math.floor(t / K))); return czas[i] + (czas[i + 1] - czas[i]) * Math.min(1, t / K - i); };
  for (const x of r) { x.s0 = naS(x.t); x.s1 = x.k < 1e9 ? naS(x.k) : 1e9; }
  const zabici = []; for (let i = 0; i < q.o.length; i += 3) { const x = r[q.o[i]], n = q.o[i + 2] / 1000, m = W.m[q.o[i + 1]]; x.o += n; if (n > x.ile) { x.ile = n; x.naj = m; } zabici.push({ t: x.k, d: x.d, m, n }); }
  const stoi = W.u.filter(u => T[u.k].naziemny).map(u => ({ k: u.k, d: u.d, p: u.p, t: 1e9 }));
  for (let i = 0; i < q.u.length; i += 5) stoi.push({ t: q.u[i], k: S.INSTALACJE[q.u[i + 1]], d: q.u[i + 2], p: miejsce(q.u, i + 3) });
  const w = r.filter(x => x.k < 1e9 && !x.zbita).sort((a, b) => a.k - b.k), prog = Math.max(.5, w.map(x => x.o).sort((a, b) => b - a)[Math.min(30, w.length - 1)] || 0);
  return { r, w, duze: w.filter(x => x.naj && x.o >= prog), zabici: zabici.sort((a, b) => a.t - b.t), stoi, czas, dl, trwa: trwa + FILM.ogon, widoki: widokiFilmu(r) };
}
// Co kilka sekund: srodek miejsca, w ktorym zaraz bedzie sie dzialo najwiecej. Ciosy zadane i przyjete przez gracza waza piec razy wiecej niz cudze. Blizsze poprzedniego maja pierwszenstwo, zeby globus nie latal tam i z powrotem, ale po dwoch widokach ustepuja innym.
function widokiFilmu(r) {
  const z = []; for (const x of r) { z.push([x.s0, x.a, .4]); if (x.s1 < 1e9) z.push([x.s1, x.b, x.zbita ? .3 : (1 + x.o) * (x.naj && (x.d === gracz || x.naj.d === gracz) ? 5 : 1)]); }
  const w = []; let byl = null, stoi = 0;
  for (let s = 0; s < FILM.najdluzej + FILM.ogon; s += FILM.widok) {
    const a = z.filter(e => e[0] >= s + .5 && e[0] < s + FILM.widok + 1), co = Math.ceil(a.length / 60); let naj = 0, n = null;
    for (let i = 0; i < a.length; i += co) {
      const c = [0, 0, 0]; let sila = 0; for (const [, p, waga] of a) { const v = waga * Math.max(0, 1 - S.ang(a[i][1], p) / 40); sila += v; for (let j = 0; j < 3; j++) c[j] += p[j] * v; }
      if (byl) { const kat = S.ang(byl, a[i][1]); sila *= kat < 30 && stoi > 1 ? .4 : 1 - .6 * kat / 180; } if (sila > naj) { naj = sila; n = S.norm(c); }
    }
    stoi = byl && n && S.ang(byl, n) > 30 ? 1 : stoi + 1; w.push(byl = n || byl);
  }
  return w.map(p => p || w.find(x => x));
}
function zegarFilmu() { const c = film.czas; let i = 0, j = c.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (c[m] <= film.s) i = m; else j = m - 1; } return Math.min(film.dl, (i + Math.min(1, (film.s - c[i]) / (c[i + 1] - c[i]))) * FILM.krok); }
function stanFilmu() {
  const W = S.W; film.t = zegarFilmu(); film.ludzie = W.m.map(m => m.pop); film.dr = W.dr; if (film.s >= film.trwa) return;
  film.dr = {}; for (const d in W.dr) film.dr[d] = { d: +d, zabici: 0, straty: 0 };
  for (const z of film.zabici) if (z.t > film.t) film.ludzie[z.m.i] += z.n; else { film.dr[z.m.d].straty += z.n; if (z.m.d !== z.d) film.dr[z.d].zabici += z.n; }
}
function pokazFilm(e) {
  film = Object.assign(wczytajTasme(), { s: 0, gra: 1, trzyma: 0, sama: !cichy, vl: 0, vb: 0 }); if (e) zmiana(e, 'powtorka');
  $('koniec').hidden = true; info = null; hov = null; $('dymek').hidden = true; if (document.activeElement) document.activeElement.blur(); kam.cd = SW < SH ? 3.6 : 2.5; if (film.sama && film.widoki[0]) { lecDo(film.widoki[0]); kam.lon = kam.cl; kam.lat = kam.cb; } stanFilmu(); panel(); pasek(); pasekFilmu();
}
function zamknijFilm(e) { if (!film) return; film = null; dymki = []; if (e) zmiana(e, 'film'); $('koniec').hidden = false; wykres(); pasekFilmu(); panel(); pasek(); }
function pauzaFilmu() { if (film.s >= film.trwa) { film.s = 0; film.gra = 1; } else film.gra = film.gra ? 0 : 1; pasekFilmu(); }
function przewin(s) { film.s = Math.max(0, Math.min(film.trwa, s)); if (film.s >= film.trwa) film.gra = 0; stanFilmu(); pasekFilmu(); }
function pasekFilmu() {
  $('film').hidden = !film; $('hud').classList.toggle('film', !!film); if (!film) return;
  const n = film.s >= film.trwa ? 'Od początku' : film.gra ? 'Pauza' : 'Odtwórz', b = $('filmGraj'); if (b.textContent !== n) b.textContent = n;
  if (!film.trzyma) $('filmCzas').value = Math.round(film.s / film.trwa * 1000); $('filmCzas').setAttribute('aria-valuetext', 'czas wojny ' + mmss(film.t + S.ALARM[1]));
  $('filmKamera').hidden = cichy; $('filmKamera').setAttribute('aria-pressed', film.sama);
}
function klatkaFilmu(dt) {
  if (!$('okno').hidden) return;
  if (film.gra && !film.trzyma) { film.s = Math.min(film.trwa, film.s + dt); if (film.s >= film.trwa) film.gra = 0; stanFilmu(); pasekFilmu(); }
  // Kamera jak na sprezynie: lagodnie rusza i lagodnie staje, najwyzej 36 stopni na sekunde
  const cel = film.sama && !ciag && film.widoki[Math.min(film.widoki.length - 1, Math.floor(film.s / FILM.widok))]; if (!cel) { film.vl = film.vb = 0; return; }
  const [lo, la] = S.lonlat(cel), dl = ((lo - kam.cl) % 360 + 540) % 360 - 180, o = 1.4, ogr = v => Math.max(-36, Math.min(36, v));
  film.vl = ogr(film.vl + (o * o * dl - 2 * o * film.vl) * dt); film.vb = ogr(film.vb + (o * o * (Math.max(-50, Math.min(50, la)) - kam.cb) - 2 * o * film.vb) * dt); kam.cl += film.vl * dt; kam.cb += film.vb * dt;
}
function przejmijKamere() { if (film && film.sama) { film.sama = false; pasekFilmu(); } }
const torFilmu = (r, t) => { const x = Math.max(0, Math.min(1, (t - r.t) / r.dur)); return x * (.55 + .45 * x); };
function rysujFilm(skala, blisko, teraz) {
  const W = S.W, t = film.t, napisy = []; c2.textAlign = 'left';
  for (const m of W.m) {
    if (!W.dr[m.d]) continue; const q = rzut(m.p); if (!naEkranie(q, 20)) continue; const r = promienMiasta(m, skala); rysujMiasto(m, q, r, film.ludzie[m.i]); zajete.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
    if (blisko > 1.15 || (blisko > .55 && m.pop0 > 7)) napisy.push({ n: m.n, q, r, w: m.pop0 });
  }
  for (const u of film.stoi) {
    const wiek = (t - u.t) / 120, q = wiek < 1 && rzut(u.p); if (!naEkranie(q, 20)) continue; if (wiek > 0) { rysujWrak(u, q, 8 * skala, .85 * (1 - wiek * wiek)); continue; }
    const r = 9 * skala, m = u.d === gracz; ikona(u.k === 'silo' ? 'obrona' : u.k, q[0], q[1], r, 0, m ? JASNY[u.d] : NAZNAKU[u.d], m); zajete.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
  }
  for (const r of film.r) if (t >= r.t && t < r.k) {
    const s = torFilmu(r, t); luk(r.a, r.b, r.h, Math.max(0, s - .5), s, 1.6, KOL3[r.d], .95, 1);
    const p = S.slerp(r.a, r.b, s), q = rzut(p, r.h * Math.sin(Math.PI * s)); if (naEkranie(q, 20)) ikona('rakieta', q[0], q[1], 5.4 * skala, kursRakiety(r, s, q), r.d === gracz ? '#fff6de' : KOLORY[r.d], true);
  }
  rysujWybuchy(teraz);
  const razemM = new Map();   // kilka trafien w to samo miasto ma jeden podpis z suma
  for (const x of film.duze) if (film.s >= x.s1 && film.s < x.s1 + 4.2) { const y = razemM.get(x.naj) || { p: x.b, o: 0 }; y.o += x.o; y.s = x.s1; razemM.set(x.naj, y); }
  dymki = [...razemM].map(([m, y]) => ({ p: y.p, n: `${m.n}: ${mln(y.o)} mln ofiar`, w: y.o, t: teraz - (film.s - y.s) * 1000 }));
  rysujDymki(teraz, skala, napisy, []);
}
function wybuchyFilmu(daj) {
  for (const x of film.w) rysujKule(x.b, film.s - x.s1);
  for (const x of film.r) {
    const a = film.s - x.s0, b = film.s - x.s1; if (a >= 0 && a < TRWA[1]) daj(x.a, a, x.silos ? .05 : .034, 1, 0, mieszaj(KOL3[x.d], BIEL, .25));
    if (x.zbita && b >= 0 && b < TRWA[3]) { const s = torFilmu(x, x.k); daj(S.slerp(x.a, x.b, s), b, .02, 3, x.h * Math.sin(Math.PI * s), POMARANCZ); }
  }
}
$('filmGraj').onclick = pauzaFilmu; $('filmWynik').onclick = zamknijFilm;
$('filmKamera').onclick = () => { film.sama = !film.sama; pasekFilmu(); };
$('filmCzas').oninput = e => { film.trzyma = 1; przewin(e.target.value / 1000 * film.trwa); };
for (const n of ['change', 'blur', 'pointerup', 'pointercancel']) $('filmCzas').addEventListener(n, () => { if (film) film.trzyma = 0; });
// Drugie klikniecie dwukliku na "Wynik" nie moze trafic w "Nowa gra"
$('koniec').addEventListener('click', e => { if (e.detail && dwuklik(e.clientX, e.clientY, 'koniec')) { e.stopPropagation(); e.preventDefault(); } }, true);

// ---------- Okno pauzy i pomocy ----------
let tempoPrzed = 0;
function okno(otw) {
  if (otw === !$('okno').hidden) return; $('okno').hidden = !otw; $('okno').classList.toggle('zMenu', !gra);
  $('oknoTytul').textContent = gra && !S.W.stop ? 'Pauza' : 'Jak grać'; $('wyjdz').textContent = gra && S.W.stop ? 'Wyjdź do menu' : 'Zapisz i wyjdź do menu'; $('wroc').textContent = film ? 'Wróć do powtórki' : gra && S.W.stop ? 'Wróć na mapę' : 'Wróć do gry';
  if (gra) { if (otw) { tempoPrzed = tempo; ustawTempo(0); } else ustawTempo(tempoPrzed); }
  if (otw) { $('okno').scrollTop = 0; (gra ? $('wroc') : $('oknoZamknij')).focus({ preventScroll: true }); }
}
$('legenda').innerHTML = [['obrona', 'Silos w obronie'], ['atak', 'Silos w ataku'], ['radar', 'Radar'], ['baza', 'Baza lotnicza'], ['lot', 'Lotniskowiec'], ['kr', 'Krążownik'], ['op', 'Okręt podwodny'], ['mys', 'Myśliwiec'], ['bom', 'Bombowiec'], ['rakieta', 'Rakieta']].map(([k, n]) => `<div><dt>${svg(k)}</dt><dd>${n}</dd></div>`).join('');
$('przerwa').onclick = $('jakGrac').onclick = () => okno(true); $('wroc').onclick = $('oknoZamknij').onclick = () => okno(false);

// ---------- Menu, zapis ----------
// Wersja probna: wlasny zapis. Zapis glownej wersji wolno tylko czytac, nigdy go nie zmieniamy ani nie kasujemy.
const KLUCZ = 'cisza-radiowa-zasady', KLUCZ_GLOWNY = 'cisza-radiowa-1';
function zapisz() { if (gra && !S.W.stop) try { S.W.dziennik = log; localStorage.setItem(KLUCZ, JSON.stringify(S.W)); } catch (e) { /* brak miejsca lub zablokowane */ } }
// Skonczona wojna zostaje do zamkniecia karty albo wyjscia do menu, zeby odswiezenie strony nie zabralo wyniku i powtorki
const KLUCZ_WYN = KLUCZ + '-wynik';
function zapiszWynik() { try { S.W.dziennik = log; sessionStorage.setItem(KLUCZ_WYN, JSON.stringify(S.W)); } catch (e) { /* brak miejsca lub zablokowane */ } }
function wezWynik() { try { const w = JSON.parse(sessionStorage.getItem(KLUCZ_WYN)); return w && w.wersja === 1 && w.stop ? w : null; } catch (e) { return null; } }
function usunWynik() { try { sessionStorage.removeItem(KLUCZ_WYN); } catch (e) { /* zablokowane */ } }
function usunZapis() { try { localStorage.removeItem(KLUCZ); } catch (e) { /* zablokowane */ } }
function zapis(k = KLUCZ) { try { const w = JSON.parse(localStorage.getItem(k)); return w && w.wersja === 1 ? w : null; } catch (e) { return null; } }
addEventListener('pagehide', zapisz);
// W tle gra i tak stoi, wiec dzwiek tez ma ucichnac. Podczas gry ekran telefonu nie gasnie sam.
let czuwa = null;
async function czuwaj() { try { if (navigator.wakeLock && dotyk && gra && !document.hidden && (!czuwa || czuwa.released)) czuwa = await navigator.wakeLock.request('screen'); } catch (e) { /* oszczedzanie baterii */ } }
addEventListener('pointerup', czuwaj);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (au) au.suspend(); zapisz(); } else { if (au && chceDzwiek) au.resume(); czuwaj(); } });
const OPISY = { zwykle: 'Dwa punkty za milion zabitych, minus jeden za milion straconych.', ocalali: 'Liczą się tylko twoi ocaleni.', zaglada: 'Liczą się tylko zabici wrogowie.' };
function wybor(id, opcje, akt, fn) { $(id).innerHTML = opcje.map(([v, n]) => `<button data-v="${v}" aria-pressed="${String(v) === String(akt)}">${n}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const x of $(id).children) x.setAttribute('aria-pressed', x === b); fn(b.dataset.v); }; }
$('mocarstwa').innerHTML = [1, 2, 3, 4, 5, 6].map(d => `<button data-v="${d}" aria-pressed="${d === gracz}" style="--k:${KOLORY[d]}"><i></i>${REGIONY[d]}</button>`).join('');
$('mocarstwa').onclick = e => { const b = e.target.closest('button'); if (!b) return; gracz = +b.dataset.v; for (const x of $('mocarstwa').children) x.setAttribute('aria-pressed', x === b); malujLady([gracz]); patrzNa(gracz); };
wybor('ilu', [1, 2, 3, 4, 5].map(n => [n, n]), ust.ilu, v => ust.ilu = +v);
wybor('poziom', Object.entries(S.POZIOMY).map(([k, p]) => [k, p.n]), ust.poziom, v => ust.poziom = v);
wybor('statki', [[1, 'Zwykła'], [.35, '3× wolniej'], [.2, '5× wolniej'], [.1, '10× wolniej']], ust.statki, v => ust.statki = +v);
wybor('punkty', [['zwykle', 'Zwykła'], ['ocalali', 'Ocaleni'], ['zaglada', 'Zagłada']], ust.punkty, v => { ust.punkty = v; $('opisPunktow').textContent = OPISY[v]; });
$('opisPunktow').textContent = OPISY.zwykle;
$('kolLad').onclick = przelaczLady;
$('zwalnia').setAttribute('aria-pressed', zwalnia);
$('zwalnia').onclick = () => { zwalnia = !zwalnia; $('zwalnia').setAttribute('aria-pressed', zwalnia); try { localStorage.setItem(KLUCZ_ZW, zwalnia ? '1' : '0'); } catch (e) { /* zablokowane */ } };
function patrzNa(d) { const s = MAPA.miasta.filter(m => m[4] === d).reduce((a, m) => { const v = S.vec(m[1], m[2]); return [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; }, [0, 0, 0]); lecDo(S.norm(s)); }
const daleko = () => SW < SH ? 4.4 : 3.1;
function wejdz() {
  film = null; pasekFilmu();
  gra = true; gracz = S.W.gracz; for (const i of ['menu', 'koniec', 'okno']) $(i).hidden = true; $('hud').hidden = false; efekty = []; ciosyU = []; hpByl = new Map(); log = (S.W.dziennik || []).map(e => Object.assign(e, { real: -1e9 })); historia = []; stawiane = []; dzOtw = false; zadOd = -1e9; ruszona = false; dymki = []; zazn = []; floZ = 0; info = null; stawiam = ''; salwa = false; ostStart = {}; acc = 0;
  ladyGry(); uni.krad.value.set(KOLORY[gracz]); rozmiar(); patrzNa(gracz); kam.cd = SW < SH ? 3.6 : 2.5; ustawTempo(0); pasek();
}
function doMenu() {
  film = null; pasekFilmu();
  zapisz(); gra = false; if (czuwa) { czuwa.release().catch(() => 0); czuwa = null; } for (const i of ['koniec', 'hud', 'okno', 'dymek']) $(i).hidden = true; $('menu').hidden = false; const wl = zapis(), z = wl || zapis(KLUCZ_GLOWNY);
  $('wznow').hidden = !z; if (z) $('wznow').innerHTML = `${wl ? 'Wznów zapisaną grę' : 'Wznów grę z głównej wersji'}<span>${REGIONY[z.gracz]}, poziom ${(S.POZIOMY[z.poziom] || S.POZIOMY.normalny).n.toLowerCase()}, ${z.stop ? 'koniec wojny' : `alarm ${z.alarm}, czas ${mmss(z.t)}`}</span>`;
  $('graj').textContent = 'Zacznij'; pewny = 0; nak.classList.remove('cel', 'wez', 'nie'); malujLady([gracz]); for (const x of $('mocarstwa').children) x.setAttribute('aria-pressed', +x.dataset.v === gracz); kam.cd = daleko(); rozmiar();
  usunWynik();
}
let pewny = 0;
$('graj').onclick = e => {
  if (performance.now() - pewny < 700) return;   // drugie klikniecie dwukliku to jeszcze nie zgoda
  if (zapis() && performance.now() - pewny > 4000) { pewny = performance.now(); $('graj').textContent = 'Zapis przepadnie. Zacząć?'; setTimeout(() => { if (performance.now() - pewny >= 3900) $('graj').textContent = 'Zacznij'; }, 4000); return; }
  const inne = [1, 2, 3, 4, 5, 6].filter(d => d !== gracz); for (let i = inne.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [inne[i], inne[j]] = [inne[j], inne[i]]; } inne.length = ust.ilu;   // kazdy z rowna szansa
  S.nowa({ gracz, regiony: [gracz, ...inne].sort(), statki: ust.statki, punkty: ust.punkty, poziom: ust.poziom }); wejdz(); zmiana(e, ''); stawiam = 'silo'; liczKropki(); nadPole(); panel();
};
$('wznow').onclick = () => { const w = zapis() || zapis(KLUCZ_GLOWNY); if (w) { S.wczytaj(w); wejdz(); tost('Wczytano. Gra stoi na pauzie'); } };
$('wyjdz').onclick = doMenu;

function start(d) { rozmiar(); kam.cd = kam.d = daleko(); malujLady([gracz]); const w = d && d.W || wezWynik(); if (w) { S.wczytaj(w); wejdz(); if (w.stop) pokazKoniec(); } else doMenu(); requestAnimationFrame(klatka); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => gra ? { W: S.W } : {});
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
window.Gra = { naMapie, naWode, get strzalki() { return strzalki; }, get ekran() { return ekran; }, get podpisy() { return podpisy; }, get kuleE() { return kuleE; }, get grozneId() { return grozneId; }, licz, kam, klik, rzut, ustawTempo, panel, lecDo, get gracz() { return gracz; }, get film() { return film; }, klucz: KLUCZ };   // do testow
}
