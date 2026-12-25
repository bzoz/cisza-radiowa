// Ktory poziom komputera wygrywa jeden na jednego: node tools/poziomy.js A B [ile] [zmianyA jako JSON] [ziarno]
// Kazda para mocarstw gra dwa razy, z zamienionymi poziomami. Wynik jest dla strony A.
const S = require('../sym.js'); S.ladujMape(require('../mapa.js'));
const [, , A, B, ile = 20, zm = '{}', zi = 0] = process.argv; S.POZIOMY.proba = Object.assign({}, S.POZIOMY[A], JSON.parse(zm));
let wyg = 0, n = 0, rozn = 0; const start = Date.now();
for (let i = 0; i < +ile; i++) {
  const p = i >> 1, a = 1 + p % 6, b = 1 + (a + (p / 6 | 0) % 5) % 6, [x, y] = i % 2 ? [b, a] : [a, b];
  S.nowa({ gracz: 0, regiony: [a, b].sort(), statki: .2, seed: 100 + +zi + p * 17 }); S.W.dr[x].poziom = 'proba'; S.W.dr[y].poziom = B;
  if (Date.now() - start > 75000 && !(i % 2)) break;
  while (!S.W.stop) { S.krok(); S.zdarzenia(); }
  const w = S.wynik(x) - S.wynik(y); rozn += w; if (w > 0) wyg++; else if (!w) wyg += .5; n++;
}
console.log(`${A} ${zm} z ${B}: ${wyg}/${n}, srednia roznica ${(rozn / n).toFixed(1)}, ${((Date.now() - start) / 1000).toFixed(0)} s`);
