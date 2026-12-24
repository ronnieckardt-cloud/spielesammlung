"""Weltdrehungen auf das Skelett von LEAP CITY: Ruhelage Arme und Beine hängen gerade herab, Blick nach +z, links ist +x."""
import numpy as np
from bvh import quat, dreh

def kippe(a, b):
    """Kleinste Drehung, die Richtung a nach b bringt."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a.dot(b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)
RUNTER = np.array([0, -1.0, 0])
T = lambda R: np.swapaxes(R, -1, -2)
def rx(w):
    c, s, n, e = np.cos(w), np.sin(w), np.zeros_like(w), np.ones_like(w)
    return np.moveaxis(np.array([[e, n, n], [n, c, -s], [n, s, c]]), -1, 0)
def ry(w): return dreh('y', np.degrees(w))
def weich(a, b, v): q = np.clip((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)

def scharnier(O, U, beugt):
    """Ellbogen und Knie biegen sich nur um eine Achse: Der obere Knochen dreht sich so, dass die Beugung stimmt."""
    a, b = O @ RUNTER, U @ RUNTER
    beugung = np.arccos(np.clip((a * b).sum(1), -1, 1))
    achse = np.cross(a, b) * beugt
    lokal = np.einsum('nij,ni->nj', O, achse)            # in den Achsen des oberen Knochens
    dreh0 = np.arctan2(-lokal[:, 2], lokal[:, 0])
    g = weich(np.radians(14), np.radians(40), beugung)
    # Bei gestrecktem Gelenk ist die Achse nur Rauschen: dort gilt der Mittelwert der sicheren Bilder, notfalls die Lage der Aufnahme.
    fest = np.arctan2((np.sin(dreh0) * g).sum(), (np.cos(dreh0) * g).sum() + 0.03 * len(g))
    ab = np.arctan2(np.sin(dreh0 - fest), np.cos(dreh0 - fest))
    w = fest + np.clip(ab, -1, 1) * g
    return O @ ry(w), beugt * beugung

def fuerUns(W, P, A, namen):
    """`namen` übersetzt unsere Gelenke in die der Aufnahme. Ergebnis: Weltdrehungen der oberen Knochen und Beugewinkel."""
    r = {k: W[namen[k]] @ (kippe(RUNTER, A[k]) if k in A else np.eye(3)) for k in ['huefte', 'brust', 'kopf', 'oL', 'uL', 'oR', 'uR', 'bL', 'kL', 'fL', 'bR', 'kR', 'fR']}
    o = {'huefte': r['huefte'], 'brust': r['brust'], 'kopf': r['kopf'], 'fL': r['fL'], 'fR': r['fR']}
    for s in 'LR':
        o['o' + s], o['e' + s] = scharnier(r['o' + s], r['u' + s], -1)
        o['b' + s], o['k' + s] = scharnier(r['b' + s], r['k' + s], 1)
    return o

def geradeaus(o, ort, w):
    """Nimmt die Laufrichtung heraus (w je Bild, um die Hochachse)."""
    M = ry(-w)
    return {k: (M @ v if v.ndim == 3 else v) for k, v in o.items()}

def drehvektor(R):
    q = quat(R); q = q * np.where(q[:, 3:] < 0, -1, 1)
    s = np.linalg.norm(q[:, :3], axis=1); w = 2 * np.arctan2(s, q[:, 3])
    return q[:, :3] * (w / np.maximum(s, 1e-9))[:, None]

def lokal(o):
    """Drehungen gegen das Elterngelenk, als Drehvektoren; dazu vier Beugewinkel."""
    H, Br = o['huefte'], o['brust']
    f = {s: o['b' + s] @ rx(o['k' + s]) for s in 'LR'}
    v = [H, T(H) @ Br, T(Br) @ o['kopf'], T(Br) @ o['oL'], T(Br) @ o['oR'], T(H) @ o['bL'], T(H) @ o['bR'], T(f['L']) @ o['fL'], T(f['R']) @ o['fR']]
    return np.concatenate([drehvektor(q) for q in v] + [o[k][:, None] for k in ['eL', 'eR', 'kL', 'kR']], axis=1)
