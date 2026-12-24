"""
Baut `src/leapcity/koepfe-daten.ts` (Kopf mit Reglern) aus den MakeHuman-Daten.
  python3 bauen.py <ara3d-data/package/assets> <makehuman-1.3.2-py3-none-any.whl>
Quellen: npm-Paket `ara3d-data`, PyPI-Paket `makehuman`. Alles aus MakeHuman, freigegeben unter CC0 (Data Collection AB, Joel Palmius,
Jonas Hauquier). Verwendet werden nur Kopf, Hals und Zähne.
"""
import base64, collections, json, os, struct, sys
sys.dont_write_bytecode = True
import numpy as np
from mh import MH

m = MH(sys.argv[1], sys.argv[2])
AUS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/leapcity/')
# --- Maße: gleiche Augen wie in `anatomie.ts` ---
AUGE = np.array([0.30778, 7.28407, 1.262]); ZIEL = np.array([0.0315, 1.688, 0.0775]); K = ZIEL[0] / AUGE[0]
def ort(p): return (p - AUGE * [0, 1, 1]) * K + ZIEL * [0, 1, 1]

# --- Welche Flächen gehören zum Kopf ---
P = m.P; F = m.F; Q = P[F]
# Der Schulteransatz bleibt weg, der Hals endet unter dem Kragen.
ok = (F.max(1) < 13380) & (Q[:, :, 1].min(1) > 5.1) & ((np.abs(Q[:, :, 0]).max(1) < 0.7) | (Q[:, :, 1].min(1) > 6.15))
wahl = np.where(ok)[0]
# nur das zusammenhängende Stück mit der Nasenspitze
eltern = np.arange(len(P))
def find(a):
    while eltern[a] != a: eltern[a] = eltern[eltern[a]]; a = eltern[a]
    return a
for f in F[wahl]:
    for a in f[1:]: eltern[find(a)] = find(f[0])
nase = int(np.argmax(np.where(np.arange(len(P)) < 13380, P[:, 2] - 9 * (P[:, 1] < 6.5), -99)))
wahl = np.array([i for i in wahl if find(F[i][0]) == find(nase)])

# --- Zeichnung: beide Gesichtshälften teilen sich ein Bild ---
mitte = lambda q: np.round(np.array([abs(q[0]), q[1], q[2]]) * 500).astype(int)
gegen = {}
for i in wahl:
    c = P[F[i]].mean(0)
    if c[0] > 0: gegen[tuple(np.round(c * 300).astype(int))] = i
def uvvon(i):
    q = P[F[i]]; c = q.mean(0); j = i
    if c[0] < 0:
        best = None
        t = np.round(c * [-1, 1, 1] * 300).astype(int)
        for d in np.ndindex(3, 3, 3):
            g = gegen.get(tuple(t + np.array(d) - 1))
            if g is not None: best = g; break
        if best is None: raise SystemExit(f'keine Gegenseite {i} {c}')
        j = best
    qj = P[F[j]]; u = m.UV[m.FU[j]]
    if j != i:
        s = q * [-1, 1, 1]; u = np.array([u[np.argmin(((qj - v) ** 2).sum(1))] for v in s])
    return u
halb = [uvvon(i) for i in wahl]
NEUTRAL, MUND = np.array([0.012, 0.012]), np.array([0.012, 0.03])   # zwei Flecken in der Bildecke: glatte Haut und Mundraum
def kachel(h, c):
    if (h[:, 0] > 0.63).all() and (h[:, 1] > 0.15).all(): return np.clip((h - UVA) / (UVB - UVA), 0, 1)
    return np.tile(NEUTRAL if (h[:, 1] > 0.6).all() and (h[:, 0] > 0.2).all() else MUND, (4, 1))
UVA, UVB = np.array([0.6385, 0.47]), np.array([0.9965, 0.8205])
fuv = [kachel(h, i) for h, i in zip(halb, wahl)]

# --- Zähne: nur die Vorderseite, die man im Lachen sieht ---
z = m.anbau('proxies/teeth_teeth_base.pack')
zf = []
for f in z['flaechen']:
    q = z['ort'][f]; n = np.cross(q[2] - q[0], q[3 % len(q)] - q[1]); n /= np.linalg.norm(n) + 1e-12; c = q.mean(0)
    if c[2] > 1.05 and n[2] + abs(n[0]) * 0.7 > -0.1 and 6.42 < c[1] < 6.8: zf.append(f)

# --- Punkte: (Quelle, uv) ---
punkte = {}; liste = []; tri = []
def punkt(art, i, uv):
    k = (art, int(i), int(round(uv[0] * 4096)), int(round(uv[1] * 4096)))
    if k not in punkte: punkte[k] = len(liste); liste.append(k)
    return punkte[k]
for i, u in zip(wahl, fuv):
    a, b, c, d = [punkt('k', v, w) for v, w in zip(F[i], u)]
    tri += [(a, b, c), (a, c, d)] if c != d else [(a, b, c)]
nHaut = len(tri)
# Zähne ausdünnen: Raster aus Zellen, je Zelle ein Vertreter
zelle = lambda p: tuple(np.round(p / [0.02, 0.028, 0.04]).astype(int))
vertr = {}
for f in zf:
    for v in f:
        k = zelle(z['ort'][v]); d = ((z['ort'][v] / [0.02, 0.028, 0.04] - np.array(k)) ** 2).sum()
        if k not in vertr or d < vertr[k][0]: vertr[k] = (d, v)
ztri = set()
for f in zf:
    e = [vertr[zelle(z['ort'][v])][1] for v in f]
    for t in [(e[0], e[1], e[2]), (e[0], e[2], e[3 % len(e)])]:
        if len(set(t)) == 3 and tuple(sorted(t)) not in ztri: ztri.add(tuple(sorted(t))); tri.append(tuple(punkt('z', v, MUND) for v in t))
print('Punkte', len(liste), 'Dreiecke Haut', nHaut, 'Zähne', len(tri) - nHaut)
tri = np.array(tri); N = len(liste)
art = np.array([k[0] == 'z' for k in liste]); quelle = np.array([k[1] for k in liste])
def holen(feld):
    """Wert eines Feldes über dem Grundkörper an unseren Punkten; Zähne mitteln ihre drei Halter."""
    e = np.zeros((N, feld.shape[1])); e[~art] = feld[quelle[~art]]
    r, w = z['refs'][quelle[art]], z['w'][quelle[art]]; e[art] = (feld[r] * w[:, :, None]).sum(1); return e
grund = holen(P); grund[art] = z['ort'][quelle[art]]
G = ort(grund)
uv = np.array([[k[2], k[3]] for k in liste]) / 4096

# --- Regler ---
R = {}
E = lambda r, g, a: m.ziel(f'macrodetails/{r}-{g}-{a}')
U = lambda g, a, w='averageweight', s='averagemuscle': m.ziel(f'macrodetails/universal-{g}-{a}-{s}-{w}')
for r, rk in [('caucasian', 'e'), ('african', 'a'), ('asian', 'o')]:
    for g, gk in [('male', 'm'), ('female', 'f')]:
        for a, ak in [('child', 'kind'), ('young', 'jung'), ('old', 'alt')]: R[f'{rk}_{gk}_{ak}'] = E(r, g, a) + U(g, a)
for g, gk in [('male', 'm'), ('female', 'f')]:
    R[gk + '_dick'] = U(g, 'young', 'maxweight') - U(g, 'young'); R[gk + '_duenn'] = U(g, 'young', 'minweight') - U(g, 'young')
beide = lambda n: m.ziel(n.replace('#', 'l')) + m.ziel(n.replace('#', 'r'))
EINZELN = dict(rund='head/head-round', oval='head/head-oval', eckig='head/head-rectangular', dreieck='head/head-invertedtriangular', birne='head/head-triangular', fett='head/head-fat-incr',
    naseLang='nose/nose-scale-vert-incr', naseKurz='nose/nose-scale-vert-decr', naseBreit='nose/nose-scale-horiz-incr', naseSchmal='nose/nose-scale-horiz-decr', naseVor='nose/nose-scale-depth-incr', naseFlach='nose/nose-scale-depth-decr', hoecker='nose/nose-hump-incr', stups='nose/nose-point-up', naseRund='nose/nose-volume-incr', naseFluegel='nose/nose-flaring-incr', spitzeBreit='nose/nose-point-width-incr', naseHohl='nose/nose-curve-concave',
    mundBreit='mouth/mouth-scale-horiz-incr', mundSchmal='mouth/mouth-scale-horiz-decr', lippenVoll='mouth/mouth-scale-vert-incr', lippenDuenn='mouth/mouth-scale-vert-decr', oberlippe='mouth/mouth-upperlip-volume-incr', unterlippe='mouth/mouth-lowerlip-volume-incr', winkelHoch='mouth/mouth-angles-up', lachfalte='mouth/mouth-laugh-lines-in', gruebchen='mouth/mouth-dimples-in',
    kinnVor='chin/chin-prominent-incr', kinnWeg='chin/chin-prominent-decr', kinnBreit='chin/chin-width-incr', kinnSchmal='chin/chin-width-decr', kinnLang='chin/chin-height-incr', kinnKurz='chin/chin-height-decr', kiefer='chin/chin-bones-incr', doppelkinn='neck/neck-double-incr',
    brauenHoch='eyebrows/eyebrows-trans-up', brauenTief='eyebrows/eyebrows-trans-down', brauenVor='eyebrows/eyebrows-trans-forward', brauenSchraeg='eyebrows/eyebrows-angle-up', stirnHoch='forehead/forehead-scale-vert-incr')
for k, n in EINZELN.items(): R[k] = m.ziel(n)
PAAR = dict(wangeVoll='cheek/#-cheek-volume-incr', wangeHohl='cheek/#-cheek-volume-decr', jochbein='cheek/#-cheek-bones-incr', augenGross='eyes/#-eye-scale-incr', augenSchmal='eyes/#-eye-height2-decr', traene='eyes/#-eye-bag-incr', schlupf='eyes/#-eye-eyefold-down', augenHoch='eyes/#-eye-corner2-up', ohrGross='ears/#-ear-scale-incr', ohrAb='ears/#-ear-wing-incr')
for k, n in PAAR.items(): R[k] = beide(n)
X = lambda n: m.ziel('expression/units/caucasian/' + n)
XP = lambda n: X(n.replace('#', 'left')) + X(n.replace('#', 'right'))
MIMIK = dict(zu=XP('eye-#-closure'), weit=XP('eye-#-opened-up'), kneifen=XP('eye-#-slit'), brauen=XP('eyebrows-#-up'), brauenInnen=XP('eyebrows-#-inner-up'), brauenZorn=XP('eyebrows-#-down'),
    offen=X('mouth-open'), zieht=X('mouth-corner-puller'), breit=X('mouth-retraction'), teilt=X('mouth-parling'), hebt=X('mouth-upward-retraction'), spitz=X('mouth-pursing'), nasenfluegel=XP('nose-#-elevation'))
for k, v in MIMIK.items(): R['x_' + k] = v
# Das Auge selbst bleibt überall gleich groß und an derselben Stelle: Was die Regler im Mittel am Augapfel schieben, kommt weg.
lid = np.where((np.linalg.norm(P - AUGE, axis=1) < 0.2) & (np.arange(len(P)) < 13380))[0]
felder = {k: holen(v) * K for k, v in R.items()}
auge = {k: v[m.gelenk['eye.L____head']].mean(0) * K for k, v in R.items()}
# Augapfel: Halbmesser aus den freien Augen, dazu wie die Regler ihn ändern
ey = m.anbau('proxies/eyes_high-poly.pack'); li = ey['ort'][:, 0] > 0
def augbreite(feld): x = (feld[ey['refs'][li]] * ey['w'][li][:, :, None]).sum(1)[:, 0]; o = ey['ort'][li][:, 0]; return (x[o.argmax()] - x[o.argmin()]) / 2
ar0 = (ey['ort'][li][:, 0].max() - ey['ort'][li][:, 0].min()) / 2 * K
aR = {k: augbreite(v) * K for k, v in R.items()}

# --- Masken: wo sich der Kopf an die Form darunter (Mützen, Frisuren, Kragen) anlegt ---
w = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
x, y, zz = np.abs(G[:, 0]), G[:, 1], G[:, 2]
ohr = w(0.056, 0.07, x) * w(1.722, 1.703, y) * w(-0.034, -0.01, zz) * w(1.61, 1.64, y)
schaedel = np.maximum(w(1.735, 1.765, y), np.maximum(w(0.015, -0.03, zz), w(1.695, 1.716, y) * w(0.045, 0.062, x) * w(0.05, 0.02, zz))) * (1 - ohr)
hals = w(1.605, 1.57, y) * w(0.075, 0.045, zz)
maske = np.clip(np.maximum(schaedel, hals), 0, 1); maske[art] = 0

# --- Vergröberung: Kanten zusammenziehen, die Punkte bleiben eine Auswahl der feinen ---
def vergroebern(ziel_n, tri):
    import heapq
    ident = {}; gem = np.zeros(N, int)
    for i in range(N): gem[i] = ident.setdefault((art[i],) + tuple(np.round(G[i] * 2e5).astype(int)), i)
    T = [tuple(gem[list(t)]) for t in tri]; lebt = [len(set(t)) == 3 for t in T]
    ecken = collections.defaultdict(set)
    for i, t in enumerate(T):
        if lebt[i]:
            for v in t: ecken[v].add(i)
    Qd = collections.defaultdict(lambda: np.zeros((4, 4))); kz = collections.Counter()
    def ebene(t):
        a, b, c = G[list(t)]; n = np.cross(b - a, c - a); l = np.linalg.norm(n); n = n / (l + 1e-15); return np.append(n, -n.dot(a)), l
    for i, t in enumerate(T):
        if not lebt[i]: continue
        p, l = ebene(t)
        for v in t: Qd[v] += np.outer(p, p) * l
        for a, b in [(0, 1), (1, 2), (2, 0)]: kz[tuple(sorted((t[a], t[b])))] += 1
    rand = {v for k, c in kz.items() if c == 1 for v in k}
    # Der Halsrand soll rund und unten bleiben: Senkrecht auf jeder Randkante steht eine Wand, die Verschieben teuer macht.
    for i, t in enumerate(T):
        if not lebt[i]: continue
        for x, y in [(0, 1), (1, 2), (2, 0)]:
            if kz[tuple(sorted((t[x], t[y])))] != 1: continue
            r = G[t[y]] - G[t[x]]; n = np.cross(r, ebene(t)[0][:3]); l = np.linalg.norm(n)
            if l > 1e-12:
                n = n / l; q = np.append(n, -n.dot(G[t[x]])); K = np.outer(q, q) * np.linalg.norm(r) * 0.4
                for v in (t[x], t[y]): Qd[v] += K
    # Augen, Mund und Nase bleiben länger fein
    wichtig = 1 + 5 * np.exp(-(((np.abs(G[:, 0]) - 0.0315) / 0.016) ** 2 + ((G[:, 1] - 1.688) / 0.009) ** 2)) * (G[:, 2] > 0.06) + 4 * np.exp(-((G[:, 0] / 0.03) ** 2 + ((G[:, 1] - 1.622) / 0.012) ** 2)) * (G[:, 2] > 0.06) + 2 * np.exp(-((G[:, 0] / 0.015) ** 2 + ((G[:, 1] - 1.66) / 0.02) ** 2)) * (G[:, 2] > 0.08)
    innen = art | ((G[:, 2] < 0.075) & (np.abs(G[:, 0]) < 0.03) & (G[:, 1] < 1.65) & (G[:, 1] > 1.6))
    halde = []; stand = collections.Counter()
    def kosten(a, b):
        if art[a] != art[b]: return None
        if a in rand and b not in rand: return None
        q = np.append(G[b], 1); k = q @ (Qd[a] + Qd[b]) @ q
        return (k + 1e-9 * np.linalg.norm(G[a] - G[b]) ** 2) * (0.02 if innen[a] and innen[b] else max(wichtig[a], 1))
    def rein(a, b):
        k = kosten(a, b)
        if k is not None: heapq.heappush(halde, (k, a, b, stand[a], stand[b]))
    for (a, b) in kz: rein(a, b); rein(b, a)
    zahl = len(ecken)
    while zahl > ziel_n and halde:
        k, a, b, sa, sb = heapq.heappop(halde)
        if sa != stand[a] or sb != stand[b] or a not in ecken or b not in ecken: continue
        na = {v for i in ecken[a] for v in T[i]}; nb = {v for i in ecken[b] for v in T[i]}
        if len(na & nb - {a, b}) > 2: continue
        gut = True
        for i in ecken[a]:
            if b in T[i]: continue
            n0 = ebene(T[i])[0][:3]; n1, l1 = ebene(tuple(b if v == a else v for v in T[i]))
            if n0.dot(n1[:3]) < 0.25 or l1 < 1e-9: gut = False; break
        if not gut: continue
        for i in list(ecken[a]):
            alt = T[i]; T[i] = tuple(b if v == a else v for v in alt)
            if len(set(T[i])) < 3:
                lebt[i] = False
                for v in set(alt): ecken[v].discard(i)
            else: ecken[b].add(i)
        for i in range(len(T)):
            pass
            break
        ersatz[a] = b
        del ecken[a]; Qd[b] = Qd[a] + Qd[b]; stand[b] += 1; zahl -= 1
        for v in {v for i in ecken[b] for v in T[i]} - {b}: rein(b, v); rein(v, b)
    # Jede Ecke nimmt von den gleich liegenden Punkten den mit der nächsten Bildstelle.
    gleich = collections.defaultdict(list)
    for i in range(N): gleich[gem[i]].append(i)
    e = []
    for i, t in enumerate(T):
        if lebt[i]:
            u0 = uv[list(tri[i])].mean(0); e.append([min(gleich[v], key=lambda j: ((uv[j] - u0) ** 2).sum()) for v in t])
    return np.array(e), zahl
ersatz = {}
stufen = [tri] 
for n in (1150, 300, 130):
    e, zahl = vergroebern(n, tri if n > 1000 else tri[:nHaut])  # Aus der Entfernung sieht niemand Zähne
    print('Stufe', zahl, 'Punkte', len(e), 'Dreiecke'); stufen.append(e)

# --- Eigenverschattung in den Höhlen: Augenwinkel, Nasenlöcher, Mund, Ohren ---
def verschattung():
    nor = np.zeros_like(G); t = G[tri]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    ident = {}; gem = np.array([ident.setdefault(tuple(np.round(g * 2e5).astype(int)), i) for i, g in enumerate(G)])
    for j in range(3): np.add.at(nor, gem[tri[:, j]], n)
    nor = nor[gem]; nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-12
    einz = np.unique(gem); r = np.random.default_rng(3); s = r.normal(size=(40, 3)); s /= np.linalg.norm(s, axis=1, keepdims=True)
    a, e1, e2 = t[:, 0].astype('f4'), (t[:, 1] - t[:, 0]).astype('f4'), (t[:, 2] - t[:, 0]).astype('f4'); ao = np.ones(N)
    for v in einz:
        o = (G[v] + nor[v] * 0.0006).astype('f4'); nah = np.linalg.norm(a - o, axis=1) < 0.05
        A, B, C = a[nah], e1[nah], e2[nah]; d = s * np.sign(s @ nor[v])[:, None]; treffer = np.zeros(len(d))
        for k, q in enumerate(d.astype('f4')):
            h = np.cross(q, C); det = (B * h).sum(1); det = np.where(np.abs(det) < 1e-14, 1e-14, det); so = o - A; uu = (so * h).sum(1) / det; qq = np.cross(so, B); vv = (qq @ q) / det; tt = (C * qq).sum(1) / det
            g = tt[(uu >= 0) & (vv >= 0) & (uu + vv <= 1) & (tt > 0) & (tt < 0.045)]
            if len(g): treffer[k] = 1 - g.min() / 0.045
        ao[v] = 1 - (treffer * (d @ nor[v])).sum() / (d @ nor[v]).sum()
    return np.clip(ao[gem], 0, 1)
ao = verschattung(); ao[art] = 0.55 + 0.45 * ao[art]

# --- Schreiben ---
teile = []; ab = 0; kopf = dict(punkte=N, haut=int((~art).sum()), augeR=round(ar0, 5), regler={}, felder={})
def dran(name, a):
    global ab
    b = a.tobytes(); kopf['felder'][name] = [ab, len(a.reshape(-1))]; b += b'\0' * (-len(b) % 4); teile.append(b); ab += len(b)
dran('ort', np.round((G - [0, 1.688, 0]) * 2e5).astype('<i2')); dran('uv', np.round(uv * 65535).astype('<u2')); dran('ao', np.round(ao * 255).astype('u1')); dran('maske', np.round(maske * 255).astype('u1')); dran('zahn', art.astype('u1'))
for i, e in enumerate(stufen): dran(f'index{i}', e.astype('<u2'))
for k, v in felder.items():
    wo = np.where(np.abs(v).max(1) > 0.00012)[0]; g = np.abs(v).max() / 127
    kopf['regler'][k] = [ab, len(wo), float(f'{g:.4g}')] + [round(float(q), 5) for q in auge[k]] + [round(float(aR[k]), 5)]
    b = wo.astype('<u2').tobytes(); b += b'\0' * (-len(b) % 4); b += np.round(v[wo] / g).astype('i1').tobytes(); b += b'\0' * (-len(b) % 4); teile.append(b); ab += len(b)
j = json.dumps(kopf, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
roh = struct.pack('<I', len(j)) + j + b''.join(teile)
open(AUS + 'koepfe-daten.ts', 'w').write("""/**
 * Kopf mit Reglern für Alter, Gesichtszüge und Mimik, dazu drei Feinheiten. Erzeugt von `werkzeuge/kopf/bauen.py`, nicht von Hand ändern.
 * Quelle: MakeHuman (makehumancommunity.org), freigegeben unter CC0 von Data Collection AB, Joel Palmius und Jonas Hauquier.
 */
export const KOEPFE = '""" + base64.b64encode(roh).decode() + "';\n"); print('Byte', len(roh), 'Regler', len(felder))
