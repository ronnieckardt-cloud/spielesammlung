"""
Baut `src/leapcity/gesichter.jpg`: je Kachel eine Kopfhälfte (die andere ist gespiegelt), drei Kanäle statt einer Farbe:
  rot = Helligkeit gegen den Hautton (0,5 = genau der Ton), grün = Durchblutung (Lippen, Wangen, Ohren), blau = Brauen.
So passt eine Zeichnung zu jedem Hautton und jeder Haarfarbe. Aufruf wie `bauen.py`.
"""
import os, sys
sys.dont_write_bytecode = True
import numpy as np
from PIL import Image, ImageFilter
from mh import MH
m = MH(sys.argv[1], sys.argv[2]); T = sys.argv[1].rstrip('/') + '/textures/'
UVA, UVB = np.array([0.6385, 0.47]), np.array([0.9965, 0.8205]); G = 680
# Ort auf dem Kopf je Bildpunkt
ort = np.full((G, G, 3), np.nan)
for f, u in zip(m.F, m.FU):
    if f.max() >= 13380: continue
    a = (m.UV[u] - UVA) / (UVB - UVA) * G
    if m.UV[u][:, 0].min() < 0.63 or m.UV[u][:, 1].min() < 0.44 or m.UV[u][:, 1].max() > 0.83: continue
    for t in [(0, 1, 2), (0, 2, 3)]:
        p, q = a[list(t)], m.P[f[list(t)]]; lo = np.maximum(np.floor(p.min(0) - 1).astype(int), 0); hi = np.minimum(np.ceil(p.max(0) + 1).astype(int), G - 1)
        if (hi < lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5)
        d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-9: continue
        w0 = ((p[1, 1] - p[2, 1]) * (X - p[2, 0]) + (p[2, 0] - p[1, 0]) * (Y - p[2, 1])) / d; w1 = ((p[2, 1] - p[0, 1]) * (X - p[2, 0]) + (p[0, 0] - p[2, 0]) * (Y - p[2, 1])) / d; w2 = 1 - w0 - w1
        k = (w0 > -0.02) & (w1 > -0.02) & (w2 > -0.02); ort[Y[k].astype(int), X[k].astype(int)] = w0[k][:, None] * q[0] + w1[k][:, None] * q[1] + w2[k][:, None] * q[2]
da = ~np.isnan(ort[:, :, 0]); print('belegt', da.mean())
w = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
x, y, z = np.abs(np.nan_to_num(ort[:, :, 0])), np.nan_to_num(ort[:, :, 1], nan=6.0), np.nan_to_num(ort[:, :, 2], nan=1.0)

def braue(name):
    e = m.anbau(f'proxies/eyebrows_{name}.pack'); b = np.array(Image.open(T + f'eyebrows_{name}.png').convert('RGBA')).astype(float)[:, :, 3] / 255; aus = np.zeros((G, G))
    for f, u in zip(e['flaechen'], e['fuv']):
        P, V = e['ort'][f], e['uv'][u]
        if P[:, 0].mean() < 0: continue
        for t in [(0, 1, 2), (0, 2, 3)] if len(f) == 4 else [(0, 1, 2)]:
            p, v = P[list(t)][:, :2], V[list(t)]; d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
            if abs(d) < 1e-9: continue
            w0 = ((p[1, 1] - p[2, 1]) * (x - p[2, 0]) + (p[2, 0] - p[1, 0]) * (y - p[2, 1])) / d; w1 = ((p[2, 1] - p[0, 1]) * (x - p[2, 0]) + (p[0, 0] - p[2, 0]) * (y - p[2, 1])) / d; w2 = 1 - w0 - w1
            k = da & (w0 >= -0.001) & (w1 >= -0.001) & (w2 >= -0.001) & (z > 0.6)
            q = w0[k][:, None] * v[0] + w1[k][:, None] * v[1] + w2[k][:, None] * v[2]
            aus[k] = np.maximum(aus[k], b[np.clip(((1 - q[:, 1]) * b.shape[0]).astype(int), 0, b.shape[0] - 1), np.clip((q[:, 0] * b.shape[1]).astype(int), 0, b.shape[1] - 1)])
    d = Image.fromarray((aus * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2)); return np.clip(np.maximum(aus, np.array(d) / 255 * 0.85), 0, 1)

def kachel(haut, brauenname):
    b = Image.open(T + f'skin_{haut}.jpg').convert('RGB'); n = b.width
    v0, v1 = 1 - UVB[1], 1 - UVA[1]
    t = np.array(b.crop((int(UVA[0] * n), int(v0 * n), int(UVB[0] * n), int(v1 * n))).resize((G, G), Image.LANCZOS)).astype(float)[::-1] / 255
    lin = t ** 2.2; hell = lin @ [0.3, 0.55, 0.15]; rot = np.log((lin[:, :, 0] + 0.01) / (lin[:, :, 1] + 0.01))
    # Vergleichswert: glatte Wange und Stirn
    ref = da & (z > 0.95) & (y > 6.75) & (y < 7.75) & (x > 0.25) & (x < 0.75)
    h0, r0 = np.median(hell[ref]), np.median(rot[ref])
    L = (hell / h0) ** (1 / 2.2); Ro = np.clip((rot - r0) / 0.9, 0, 1)
    # Kopfhaar, Schläfen und Nacken: Hier liegt später eigenes Haar, die Zeichnung läuft in glatte Haut aus.
    weg = np.maximum(w(7.85, 8.05, y), np.maximum(w(0.55, 0.2, z) * w(6.95, 7.15, y), w(0.1, -0.15, z)))
    ohr = w(0.72, 0.8, x) * w(7.6, 7.45, y) * w(-0.5, -0.3, z); weg = weg * (1 - ohr)
    weg = np.maximum(np.maximum(weg, w(6.05, 5.85, y)), 1 - da)
    fein = L; L = fein * (1 - weg) + weg; Ro = Ro * (1 - weg)
    B = braue(brauenname) if isinstance(brauenname, str) else np.zeros((G, G))
    aus = np.stack([np.clip(L * 0.5, 0, 1), np.clip(Ro, 0, 1), np.clip(B, 0, 1)], 2)
    aus[:22, :12] = [0.5, 0, 0]; aus[14:32, :14] = [0.32, 0.95, 0]
    return Image.fromarray((aus[::-1] * 255).astype('uint8'))
W = [('young_caucasian_male', 'eyebrow010'), ('young_caucasian_female', 'eyebrow001'), ('young_caucasian_male2', 'eyebrow001'), ('middleage_caucasian_female', 'eyebrow004'), ('old_caucasian_male', 'eyebrow012'), ('old_caucasian_female', 'eyebrow008')]
B = Image.new('RGB', (3 * G, 2 * G))
for i, q in enumerate(W): B.paste(kachel(*q), ((i % 3) * G, (i // 3) * G))
aus = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/leapcity/gesichter.jpg'); B.save(aus, quality=86, subsampling=0); print(B.size, os.path.getsize(aus))
