"""Liest BVH-Aufnahmen (100STYLE) und rechnet sie auf die Gelenke von LEAP CITY um."""
import math, re
import numpy as np

GELENKE = ['huefte', 'brust', 'kopf', 'oL', 'uL', 'hL', 'oR', 'uR', 'hR', 'bL', 'kL', 'fL', 'bR', 'kR', 'fR']

def lesen(pfad):
    t = open(pfad).read().split('MOTION')
    namen, eltern, versatz, stapel = [], [], [], []
    ende = False
    for z in t[0].splitlines():
        w = z.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): namen.append(w[1]); eltern.append(stapel[-1] if stapel else -1); versatz.append(None); jetzt = len(namen) - 1
        elif w[0] == 'End': ende = True
        elif w[0] == '{': stapel.append(-9 if ende else jetzt)
        elif w[0] == '}':
            if stapel.pop() == -9: ende = False
        elif w[0] == 'OFFSET' and not ende: versatz[jetzt] = [float(q) for q in w[1:4]]
    zeilen = t[1].strip().splitlines()
    takt = float(zeilen[1].split()[-1])
    d = np.array([[float(q) for q in z.split()] for z in zeilen[2:]])
    return namen, eltern, np.array(versatz), d, takt

def dreh(achse, grad):
    a = np.radians(grad); c, s = np.cos(a), np.sin(a); n = np.zeros_like(a); e = np.ones_like(a)
    m = {'x': [[e, n, n], [n, c, -s], [n, s, c]], 'y': [[c, n, s], [n, e, n], [-s, n, c]], 'z': [[c, -s, n], [s, c, n], [n, n, e]]}[achse]
    return np.moveaxis(np.array(m), -1, 0)

def welt(pfad):
    """Drehung jedes Gelenks in der Welt, Ort der Hüfte in Metern."""
    namen, eltern, vers, d, takt = lesen(pfad)
    W, P = {}, {}
    for i, n in enumerate(namen):
        k = d[:, 3 + i * 3:6 + i * 3]
        R = dreh('y', k[:, 0]) @ dreh('x', k[:, 1]) @ dreh('z', k[:, 2])
        if eltern[i] < 0: W[n], P[n] = R, d[:, :3].copy()
        else:
            v = namen[eltern[i]]
            W[n] = W[v] @ R
            P[n] = P[v] + W[v] @ vers[i]
    return W, {k: v * 0.01 for k, v in P.items()}, takt

def quat(R):
    """Drehmatrizen zu Quaternionen (x, y, z, w), ohne Sprünge im Vorzeichen."""
    q = np.zeros((len(R), 4))
    for i, m in enumerate(R):
        s = np.trace(m)
        if s > 0: r = math.sqrt(s + 1) * 2; q[i] = [(m[2, 1] - m[1, 2]) / r, (m[0, 2] - m[2, 0]) / r, (m[1, 0] - m[0, 1]) / r, r / 4]
        else:
            a = int(np.argmax(np.diag(m))); b, c = (a + 1) % 3, (a + 2) % 3
            r = math.sqrt(max(1e-12, 1 + m[a, a] - m[b, b] - m[c, c])) * 2
            q[i, a] = r / 4; q[i, b] = (m[b, a] + m[a, b]) / r; q[i, c] = (m[c, a] + m[a, c]) / r; q[i, 3] = (m[c, b] - m[b, c]) / r
        if i and np.dot(q[i], q[i - 1]) < 0: q[i] = -q[i]
    return q
