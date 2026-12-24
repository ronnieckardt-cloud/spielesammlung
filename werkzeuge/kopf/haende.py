"""Baut `src/leapcity/haende-daten.ts`: eine echte linke Hand in drei Feinheiten, locker gekrümmt. Aufruf wie `bauen.py`."""
import base64, heapq, os, struct, sys
import numpy as np
from mh import MH
m = MH(*sys.argv[1:3]); g = m.gelenk
P = m.P + m.ziel('macrodetails/universal-male-young-averagemuscle-averageweight') + m.ziel('macrodetails/caucasian-male-young')
J = lambda n: P[g[n]].mean(0)
FI = [[J(f'finger{i}-{k}.L____head') for k in (1, 2, 3)] + [J(f'finger{i}-3.L____tail')] for i in range(1, 6)]
hg = J('wrist.L____head'); mitte = FI[2][0]
u = mitte - hg; u /= np.linalg.norm(u)
z = FI[1][0] - FI[4][0]; z -= u * (z @ u); z /= np.linalg.norm(z); innen = np.cross(u, z)
def rahmen(p): return np.stack([(p - hg) @ u, (p - hg) @ innen, (p - hg) @ z], 1)
F = m.F[(m.F < 13380).all(1)]; Q = rahmen(P); nah = np.linalg.norm(P - hg, axis=1) < 2.6
F = F[(nah[F] & (Q[F][:, :, 0] > -0.3)).all(1)]
wahl = np.unique(F); neu = -np.ones(len(P), int); neu[wahl] = np.arange(len(wahl)); V = Q[wahl]; F = neu[F]
FI = [rahmen(np.array(f)) for f in FI]
MASS = 0.178 / V[:, 0].max()
# --- Finger locker krümmen, von der Spitze zur Wurzel ---
def abstand(p, a, b): t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1)
D = np.stack([np.min([abstand(V, f[k], f[k + 1]) for k in range(3)], 0) for f in FI], 1); wer = D.argmin(1)
WINKEL = [(4, 8, 14), (16, 24, 14), (20, 28, 16), (24, 30, 18), (28, 30, 18)]
def dreh(p, o, a, w): c, s = np.cos(w)[:, None], np.sin(w)[:, None]; q = p - o; return o + q * c + np.cross(a, q) * s + a * (q @ a)[:, None] * (1 - c)
for i, f in enumerate(FI):
    achse = np.array([0, 0, 1.0]) if i else np.cross(f[1] - f[0], [0, 1.0, 0]); achse /= np.linalg.norm(achse)
    lang = [np.linalg.norm(f[k + 1] - f[k]) for k in range(3)]
    for k in (2, 1, 0):
        r = (f[k + 1] - f[k]) / lang[k]; w = np.clip(((V - f[k]) @ r) / 0.16 + 0.5, 0, 1); w = w * w * (3 - 2 * w); w[wer != i] = 0
        if k == 0: w *= np.clip(1.6 - D[:, i] / 0.13, 0, 1)
        V = dreh(V, f[k], achse, w * np.radians(WINKEL[i][k]))
# Der Daumen steht im Vorbild weit ab: um die Achse durch den Handrücken näher heran
f = FI[0]; r = (f[1] - f[0]) / np.linalg.norm(f[1] - f[0]); w = np.clip(((V - f[0]) @ r) / 0.35 + 0.4, 0, 1) * np.clip(1.8 - D[:, 0] / 0.13, 0, 1) * (wer == 0)
V = dreh(V, f[0], np.array([0, 1.0, 0]), w * np.radians(16))
tri = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); tri = np.array([t for t in tri if len(set(t)) == 3])
V *= MASS; h = (V[:, 0] > 0.045) & (V[:, 0] < 0.08) & (wer != 0); print('Handteller', V[h][:, 2].min(), V[h][:, 2].max())
print('Punkte', len(V), 'Dreiecke', len(tri), 'Breite', V[V[:, 0] > 0.02][:, 2].min(), V[:, 2].max(), 'Dicke', V[:, 1].min(), V[:, 1].max())
# Bei u, innen, z ist das Achsenkreuz gespiegelt: Umlaufsinn erst beim Aufstellen richten.
def grob(n):
    """Fasst Kanten zusammen, die am wenigsten an der Form ändern (Garland und Heckbert)."""
    X = V.copy(); T = [list(t) for t in tri]; lebt = [True] * len(T); an = [set() for _ in X]; Qd = np.zeros((len(X), 4, 4)); kante = {}
    for i, t in enumerate(T):
        a, b, c = X[t]; nn = np.cross(b - a, c - a); fl = np.linalg.norm(nn); nn = nn / (fl + 1e-12); q = np.append(nn, -nn @ a); K = np.outer(q, q) * fl
        for v in t: an[v].add(i); Qd[v] += K
        for x, y in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): k = (min(x, y), max(x, y)); kante[k] = kante.get(k, 0) + 1
    rand = {v for k, c in kante.items() if c == 1 for v in k}; stand = [0] * len(X); zahl = len(X); H = []
    def rein(a, b):
        if a in rand and b not in rand: a, b = b, a
        p = X[b] if b in rand else (X[a] + X[b]) / 2; h = np.append(p, 1); heapq.heappush(H, (float(h @ (Qd[a] + Qd[b]) @ h) + 1e-9 * np.linalg.norm(X[a] - X[b]), a, b, stand[a], stand[b], tuple(p)))
    for a, b in kante: rein(a, b)
    while zahl > n and H:
        _, a, b, sa, sb, p = heapq.heappop(H)
        if sa != stand[a] or sb != stand[b] or not an[a] or (a in rand and b in rand and len(rand) < 9): continue
        gemein = an[a] & an[b]; p = np.array(p); schlecht = False
        for i in (an[a] | an[b]) - gemein:
            alt = X[T[i]]; n2 = np.array([p if v in (a, b) else X[v] for v in T[i]]); n0, n1 = np.cross(alt[1] - alt[0], alt[2] - alt[0]), np.cross(n2[1] - n2[0], n2[2] - n2[0])
            if n0 @ n1 < 0.2 * np.linalg.norm(n0) * np.linalg.norm(n1): schlecht = True; break
        if schlecht: continue
        X[b] = p; Qd[b] += Qd[a]; stand[a] += 1; stand[b] += 1; zahl -= 1
        if a in rand: rand.discard(a)
        for i in gemein:
            for v in T[i]: an[v].discard(i)
            lebt[i] = False
        for i in an[a]: T[i] = [b if v == a else v for v in T[i]]; an[b].add(i)
        an[a] = set()
        for v in {v for i in an[b] for v in T[i]} - {b}: rein(v, b)
    t = np.array([T[i] for i in range(len(T)) if lebt[i]]); w = np.unique(t); neu = np.zeros(len(X), int); neu[w] = np.arange(len(w)); return X[w], neu[t]
stuecke = []
for n in (520, 130, 34):
    X, t = grob(n); print('Stufe', len(X), len(t)); stuecke.append(struct.pack('<HH', len(X), len(t) * 3) + np.round(X * 2e5).clip(-32768, 32767).astype('<i2').tobytes() + t.astype('<u2').tobytes())
AUS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/leapcity/haende-daten.ts')
open(AUS, 'w').write("""/**
 * Eine linke Hand, locker gekrümmt, in drei Feinheiten (längs, nach innen, nach vorn). Erzeugt von `werkzeuge/kopf/haende.py`, nicht von Hand ändern.
 * Quelle: MakeHuman (makehumancommunity.org), freigegeben unter CC0.
 */
export const HAENDE = [""" + ', '.join("'" + base64.b64encode(s).decode() + "'" for s in stuecke) + '] as const;\n'); print(os.path.getsize(AUS))
