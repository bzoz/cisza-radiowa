"""Buduje mapa.js z danych Natural Earth (domena publiczna, naturalearthdata.com).

Uzycie: python mapa.py KATALOG_Z_GEOJSON ../mapa.js
Potrzebne: ne_50m_admin_0_countries, ne_50m_land, ne_50m_populated_places
"""
import json, math, sys
from collections import deque
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 720, 360          # siatka 0,5 stopnia
load = lambda n: json.load(open(f"{SRC}/{n}.geojson", encoding="utf-8"))["features"]

# 1 Ameryka Pn., 2 Ameryka Pd., 3 Europa, 4 Eurazja, 5 Azja, 6 Afryka i Bliski Wschod, 7 neutralne
EURAZJA = {"RUS", "BLR", "KAZ", "UZB", "TKM", "KGZ", "TJK", "MNG"}
def region(p, lon):
    a, c, s = p["ADM0_A3"], p["CONTINENT"], p["SUBREGION"]
    if a in EURAZJA: return 4
    if a in ("GRL", "ATA") or c in ("Antarctica", "Oceania", "Seven seas (open ocean)"): return 7
    if a == "FRA" and lon < -30: return 2
    if c == "North America": return 1
    if c == "South America": return 2
    if c == "Europe": return 3
    if c == "Africa" or s == "Western Asia" or a == "IRN": return 6
    return 5

def polys(g):
    return [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]

def simplify(pts, tol):
    """Douglas-Peucker, iteracyjnie."""
    a = np.array(pts, float)[:, :2]
    if len(a) < 5: return a
    keep = np.zeros(len(a), bool); keep[[0, len(a) // 2, -1]] = True
    st = [(0, len(a) // 2), (len(a) // 2, len(a) - 1)]
    while st:
        i, j = st.pop()
        if j - i < 2: continue
        d, q = a[j] - a[i], a[i + 1:j] - a[i]
        n = math.hypot(*d)
        dist = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n else np.hypot(q[:, 0], q[:, 1])
        k = int(dist.argmax())
        if dist[k] > tol:
            k += i + 1; keep[k] = True; st += [(i, k), (k, j)]
    return a[keep]

def enc(a):
    """Roznice wspolrzednych w 1/20 stopnia."""
    q = np.round(a * 20).astype(int)
    out, px, py = [], 0, 0
    for x, y in q:
        if out and x == px and y == py: continue
        out += [int(x) - px, int(y) - py]; px, py = int(x), int(y)
    return out

def raster(rings, grid, val):
    """Wypelnianie parzysto-nieparzyste po srodkach komorek."""
    ys = [y for r in rings for _, y in r]
    r0, r1 = max(0, int((90 - max(ys)) * 2) - 1), min(H - 1, int((90 - min(ys)) * 2) + 1)
    for r in range(r0, r1 + 1):
        lat, xs = 90 - (r + .5) / 2, []
        for ring in rings:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                if (y1 > lat) != (y2 > lat): xs.append(x1 + (lat - y1) * (x2 - x1) / (y2 - y1))
        xs.sort()
        for a, b in zip(xs[::2], xs[1::2]):
            c0, c1 = math.ceil((a + 180) * 2 - .5), math.floor((b + 180) * 2 - .5)
            if c1 >= c0: grid[r, max(0, c0):min(W, c1 + 1)] = val

grid = np.zeros((H, W), np.uint8)
kraje = []
for f in load("ne_50m_admin_0_countries"):
    for poly in polys(f["geometry"]):
        rings = [[(p[0], p[1]) for p in r] for r in poly]
        reg = region(f["properties"], rings[0][0][0])
        raster(rings, grid, reg)
        e = [enc(simplify(r, .06)) for r in rings]
        e = [r for r in e if len(r) >= 8]
        if e: kraje.append([reg, e])

brzeg = []
for f in load("ne_50m_land"):
    for poly in polys(f["geometry"]):
        for r in poly:
            e = enc(simplify(r, .05))
            if len(e) >= 10: brzeg.append(e)

# Ciesniny i kanaly, ktorych siatka 0,5 stopnia nie widzi
CIESNINY = [[(-7, 35.9), (-4, 36)], [(9.5, 58), (11.2, 57), (11, 55.8), (11, 54.6), (13.5, 54.9)],
    [(25, 39.5), (27, 40.4), (28.7, 40.8), (29.2, 41.4)], [(32.4, 31.6), (32.5, 30), (33.2, 28.6), (34.5, 27)],
    [(42.6, 13.8), (43.3, 12.6), (44.5, 12)], [(55, 26.2), (56.4, 26.5), (57.2, 25.4)],
    [(98, 5.8), (100.3, 3.2), (102, 1.9), (103.6, 1.1), (105, 1.8)], [(-80, 9.8), (-79.6, 8.6)],
    [(-1, 50), (1.3, 50.9), (2.5, 52)], [(105, -6.2), (106, -5.6)], [(129, 34.3), (130.5, 35.5)]]
for line in CIESNINY:
    for (x1, y1), (x2, y2) in zip(line, line[1:]):
        for t in np.linspace(0, 1, 40):
            c, r = (x1 + (x2 - x1) * t + 180) * 2, (90 - y1 - (y2 - y1) * t) * 2
            for dr in (-.5, .5):
                for dc in (-.5, .5): grid[int(r + dr), int(c + dc) % W] = 0

# Zegluga tylko po jednym polaczonym oceanie; reszta wody (Kaspijskie, jeziora) = 8
sea = np.zeros((H, W), bool); q = deque([(180, 300)]); sea[180, 300] = True
assert grid[180, 300] == 0
while q:
    r, c = q.popleft()
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        rr, cc = r + dr, (c + dc) % W
        if 0 <= rr < H and not sea[rr, cc] and grid[rr, cc] == 0: sea[rr, cc] = True; q.append((rr, cc))
grid[(grid == 0) & ~sea] = 8

flat, rle, i = grid.ravel(), [], 0
while i < len(flat):
    j = i
    while j < len(flat) and flat[j] == flat[i]: j += 1
    rle += [int(flat[i]), j - i]; i = j

# Miasta: po 18 na region, rozsuniete, razem 100 mln w kazdym regionie
def dist(a, b):
    la, lb = math.radians(a[2]), math.radians(b[2])
    return math.degrees(math.acos(max(-1, min(1, math.sin(la) * math.sin(lb) + math.cos(la) * math.cos(lb) * math.cos(math.radians(a[1] - b[1]))))))
kand = []
for f in load("ne_50m_populated_places"):
    p = {k.lower(): v for k, v in f["properties"].items()}
    lon, lat = f["geometry"]["coordinates"][:2]
    r, c = int((90 - lat) * 2), int((lon + 180) * 2) % W
    if r >= H: continue
    okno = [int(grid[a, b % W]) for a in range(max(0, r - 1), min(H, r + 2)) for b in range(c - 1, c + 2)]
    if r >= H: continue
    reg = int(grid[r, c]) if 1 <= grid[r, c] <= 7 else max((v for v in okno if 1 <= v <= 7), key=okno.count, default=0)
    kand.append([p.get("name_pl") or p["name"], round(lon, 2), round(lat, 2), p["pop_max"], reg])
kand.sort(key=lambda m: -m[3])
miasta = []
for reg in range(1, 7):
    w = []
    for m in kand:
        if m[4] == reg and all(dist(m, x) > 2.6 for x in w): w.append(m)
        if len(w) == 18: break
    s = sum(m[3] ** .8 for m in w)
    miasta += [[m[0], m[1], m[2], round(100 * m[3] ** .8 / s, 2), reg] for m in w]
    print(reg, int((grid == reg).sum()), ", ".join(m[0] for m in w))

js = json.dumps({"grid": rle, "kraje": kraje, "brzeg": brzeg, "miasta": miasta}, ensure_ascii=False, separators=(",", ":"))
open(OUT, "w", encoding="utf-8").write("// Wygenerowane przez tools/mapa.py z danych Natural Earth (domena publiczna).\nvar MAPA=" + js + ";\nif(typeof module!=='undefined')module.exports=MAPA;\n")
print("rozmiar", len(js), "kraje", len(kraje), "brzeg", len(brzeg))
