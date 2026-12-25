"""
Baut `src/leapcity/aufnahmen.ts` aus echten Bewegungsaufnahmen.
  python3 bauen.py <Ordner 100STYLE-BVH> <cmu_2020.h5> <humanoid_CMU_V2020.xml> [Ordner mit h5py und mujoco]
Quellen: 100STYLE (Mason u. a., CC BY 4.0, doi 10.5281/zenodo.8127870) und CMU Graphics Lab Motion Capture Database.
"""
import base64, csv, os, sys
if len(sys.argv) > 4: sys.path.insert(0, sys.argv[4])
import numpy as np
import bvh, cmu
from umrechnen import *

NB = dict(huefte='Hips', brust='Chest4', kopf='Head', oL='LeftShoulder', uL='LeftElbow', oR='RightShoulder', uR='RightElbow', bL='LeftHip', kL='LeftKnee', fL='LeftAnkle', bR='RightHip', kR='RightKnee', fR='RightAnkle')
NC = dict(huefte='root', brust='thorax', kopf='head', oL='lhumerus', uL='lradius', oR='rhumerus', uR='rradius', bL='lfemur', kL='ltibia', fL='lfoot', bR='rfemur', kR='rtibia', fR='rfoot')
AB = {k: np.array(v, float) for k, v in dict(oL=[1, 0, 0], uL=[1, 0, 0], oR=[-1, 0, 0], uR=[-1, 0, 0], bL=[0, -1, 0], kL=[0, -1, 0], bR=[0, -1, 0], kR=[0, -1, 0]).items()}
BEIN = 0.845
ordner, h5p, xml = sys.argv[1:4]
import h5py
h5 = h5py.File(h5p)
schnitt = {r['STYLE_NAME']: r for r in csv.DictReader(open(os.path.join(ordner, 'Frame_Cuts.csv')))}

def holen(name):
    if name.startswith('CMU'):
        W, P, A, dt = cmu.welt(h5, name, xml); o = fuerUns(W, P, A, NC); ort = P['root']; bein = np.linalg.norm(A['bL']) + np.linalg.norm(A['kL'])
        return o, ort * (BEIN / bein), dt
    W, P, dt = bvh.welt(os.path.join(ordner, name + '.bvh'))
    st, a = name.split('_'); s = slice(int(schnitt[st][a + '_START']), int(schnitt[st][a + '_STOP']), 2)
    W = {k: v[s] for k, v in W.items()}; P = {k: v[s] for k, v in P.items()}
    return fuerUns(W, P, AB, NB), P['Hips'] * (BEIN / 0.87), dt * 2

def glatt(x, n):
    if n < 2: return x
    k = np.hanning(n + 2)[1:-1]; k /= k.sum(); p = n // 2
    return np.stack([np.convolve(np.pad(x[:, i], (p, n - 1 - p), 'edge'), k, 'valid') for i in range(x.shape[1])], 1)

def richtung(ort, dt, fenster):
    v = np.gradient(ort[:, [0, 2]], axis=0) / dt; v = glatt(v, max(1, int(fenster / dt)))
    return np.unwrap(np.arctan2(v[:, 0], v[:, 1])), np.hypot(v[:, 0], v[:, 1])

def abtasten(x, a, b, n):
    """n Bilder von a bis ausschließlich b, dazu der Wert bei b."""
    t = a + (b - a) * np.arange(n + 1) / n; i = np.minimum(t.astype(int), len(x) - 2); f = (t - i)[:, None]
    return x[i] * (1 - f) + x[i + 1] * f

def schleife(y):
    """Verteilt den Rest zwischen Ende und Anfang über den ganzen Umlauf."""
    n = len(y) - 1; return y[:-1] + (y[0] - y[-1]) * ((np.arange(n) / n) - 0.5)[:, None]

def blick(o, name):
    """Im Studio schauen viele vor ihre Füße. Im Mittel soll der Blick geradeaus gehen, außer am Telefon."""
    if 'Phone' in name: return o
    v = o['kopf'] @ np.array([0, 0, 1.0]); p = np.arctan2(-v[:, 1].mean(), np.hypot(v[:, 0], v[:, 2]).mean())
    return {**o, 'kopf': rx(np.array([0.03 - p])) @ o['kopf']}

def gang(name, bilder, tempo=None):
    o, ort, dt = holen(name)
    w, v = richtung(ort, dt, 1.0 if len(ort) * dt > 4 else 9)
    if len(ort) * dt <= 4: d = ort[-1] - ort[0]; w = np.full(len(ort), np.arctan2(d[0], d[2]))
    o = blick(geradeaus(o, ort, w), name); x = lokal(o)
    vor = np.arctan2((o['bL'] @ RUNTER)[:, 2], -(o['bL'] @ RUNTER)[:, 1])
    sp = [i for i in range(1, len(vor) - 1) if vor[i] >= vor[i - 1] and vor[i] > vor[i + 1] and vor[i] > 0.2]
    gut = []
    for i in sp:
        if not gut or (i - gut[-1]) * dt > 0.42: gut.append(i)
        elif vor[i] > vor[gut[-1]]: gut[-1] = i
    def genau(i): a, b, c = vor[i - 1], vor[i], vor[i + 1]; return i + 0.5 * (a - c) / (a - 2 * b + c)
    best = None
    for a, b in zip(gut, gut[1:]):
        d = (b - a) * dt
        if d > 1.9: continue
        a, b = genau(a), genau(b); y = abtasten(x, a, b, bilder)
        z = abtasten(ort, a, b, bilder); weg = np.hypot(*(z[-1] - z[0])[[0, 2]]); vm = weg / ((b - a) * dt)
        dreh_ = abs(w[int(b)] - w[int(a)])
        note = np.abs(y[0] - y[-1]).mean() * 6 + dreh_ * 2 + (abs(vm - tempo) * 0.7 if tempo else 0)
        if best is None or note < best[0]: best = (note, a, b, y, z, weg, vm)
    if best is None:  # Kurze Aufnahme ohne zwei Gipfel: der Umlauf, nach dem die Haltung am besten wiederkehrt.
        for a in range(0, len(x)):
            for p in np.arange(0.4, 0.75, 0.01) / dt:
                if a + p > len(x) - 1.01: continue
                y = abtasten(x, a, a + p, bilder); n = np.abs(y[0] - y[-1]).mean()
                if best is None or n < best[0]: z = abtasten(ort, a, a + p, bilder); weg = np.hypot(*(z[-1] - z[0])[[0, 2]]); best = (n, a, a + p, y, z, weg, weg / (p * dt))
    note, a, b, y, z, weg, vm = best
    wm = np.arctan2(*(z[-1] - z[0])[[0, 2]]); M = ry(np.array([-wm]))[0]
    q = (z - z[0]) @ M.T; t = np.arange(bilder + 1)[:, None] / bilder
    q = q - t * (q[-1] - q[0]); q[:, [0, 2]] -= q[:-1, [0, 2]].mean(0); q[:, 1] += z[0, 1]
    print(f'{name:20s} Umlauf {(b-a)*dt:.2f} s  Weg {weg:.2f} m  {vm:.2f} m/s  Naht {np.degrees(np.abs(y[0]-y[-1]).max()):.0f} Grad')
    e = np.concatenate([q[:-1], schleife(y)], 1)
    # Bild 0 ist überall der Augenblick, in dem das linke Bein am weitesten vorn ist: Nur so lassen sich die Gangarten mischen.
    return np.roll(e, -int(np.argmin(e[:, 18])), 0), (b - a) * dt, weg

def stand(name, sekunden, takt):
    o, ort, dt = holen(name)
    b = o['huefte'] @ np.array([0, 0, 1.0]); w = np.full(len(ort), np.arctan2(b[:, 0].mean(), b[:, 2].mean()))
    x = np.concatenate([(ort - ort.mean(0) * [1, 0, 1]) @ ry(-w[:1])[0].T, lokal(blick(geradeaus(o, ort, w), name))], 1)
    x = glatt(x, 5); L = int(sekunden / dt); best = None
    for a in range(0, len(x) - L - 1, 3):
        n = np.abs(x[a, 3:] - x[a + L, 3:]).mean() + 0.05 * np.abs((x[a + 1] - x[a]) - (x[a + L] - x[a + L - 1])).mean() / dt
        if best is None or n < best[0]: best = (n, a)
    n, a = best; k = int(sekunden * takt); y = abtasten(x, a, a + L, k)
    print(f'{name:20s} {sekunden} s  Naht {np.degrees(np.abs(y[0,3:]-y[-1,3:]).max()):.0f} Grad')
    return schleife(y), sekunden, 0.0

def stueck(name, von, bis, bilder):
    """Ein Ausschnitt, der nicht umläuft: Sprung, Rolle. Die Hüfte darf sich dabei ganz überschlagen."""
    o, ort, dt = holen(name); a, b = von / dt, min(bis / dt, len(ort) - 1.01)
    d = ort[int(b)] - ort[int(a)]; w = np.full(len(ort), np.arctan2(d[0], d[2])); o = geradeaus(o, ort, w); x = lokal(o)
    # Ein Drehvektor springt bei 180 Grad auf die andere Seite: Weiterdrehen statt zurückspringen.
    for s in range(0, 27, 3):
        for i in range(int(a) + 1, len(x)):
            v = x[i, s:s + 3]; l = np.linalg.norm(v)
            if l > 1e-6: x[i, s:s + 3] = min((v * (1 + 2 * np.pi * k / l) for k in (-1, 0, 1)), key=lambda q: np.linalg.norm(q - x[i - 1, s:s + 3]))
    y = abtasten(np.concatenate([ort @ ry(-w[:1])[0].T, x], 1), a, b, bilder - 1); t = np.arange(bilder)[:, None] / (bilder - 1)
    weg = np.hypot(*(y[-1] - y[0])[[0, 2]]); y[:, [0, 2]] -= y[0, [0, 2]] + t * (y[-1] - y[0])[[0, 2]]
    print(f'{name:20s} {bis-von:.2f} s  Weg {weg:.2f} m  Hüfte {y[:,1].min():.2f} bis {y[:,1].max():.2f}  größter Wert {np.abs(y).max():.2f}')
    return y, bis - von, weg

def strecken(x, ort, k):
    """Drehvektoren ohne Sprung bei 180 Grad, Bild für Bild."""
    for s in range(0, 27, 3):
        for i in range(1, len(x)):
            v = x[i, s:s + 3]; l = np.linalg.norm(v)
            if l > 1e-6: x[i, s:s + 3] = min((v * (1 + 2 * np.pi * q / l) for q in (-1, 0, 1)), key=lambda q: np.linalg.norm(q - x[i - 1, s:s + 3]))
    return x

def hieb(name, von, spitze, bis, hand, bilder):
    """Schlag, Tritt oder Wurf: Vorn ist, wohin Faust oder Fuß im Augenblick des Treffers zeigt. `trifft` ist dieser Augenblick, 0 bis 1."""
    o, ort, dt = holen(name); a, b, s = int(von / dt), int(bis / dt) + 1, int(round(spitze / dt))
    W, P, A, _ = cmu.welt(h5, name, xml); d = P[hand][s] - P['root'][s]
    w = np.full(len(ort), np.arctan2(d[0], d[2])); o = {k: v[a:b] for k, v in geradeaus(o, ort, w).items()}
    x = strecken(lokal(o), ort, 0); y0 = (ort[a:b] @ ry(-w[:1])[0].T); y0[:, [0, 2]] -= y0[s - a, [0, 2]]
    y = abtasten(np.concatenate([y0, x], 1), 0, len(x) - 1.01, bilder - 1); t = (s - a) / (b - a - 1)
    # Schritte im Raum macht das Spiel: Die Hüfte wandert nur noch wenig.
    y[:, [0, 2]] = np.clip(y[:, [0, 2]] * 0.35, -0.12, 0.12)
    print(f'{name:20s} {bis-von:.2f} s  trifft bei {t:.2f}  größter Wert {np.abs(y).max():.2f}')
    return y, bis - von, 0.0, t

def sturz(name, liegt, steht, bilder, kopf):
    """Aufstehen, rückwärts gelesen: ein Sturz. Gleiche Bewegung je Bild, damit die Pausen verschwinden. Der Kopf liegt am Ende hinten (-1) oder vorn (1)."""
    o, ort, dt = holen(name); a, b = int(liegt / dt), int(steht / dt)
    W, P, A, _ = cmu.welt(h5, name, xml); d = (P['head'][a] - P['root'][a]) * kopf
    w = np.full(len(ort), np.arctan2(d[0], d[2])); o = {k: v[a:b][::-1] for k, v in geradeaus(o, ort, w).items()}
    x = strecken(lokal(o), ort, 0); y = np.concatenate([(ort[a:b][::-1] @ ry(-w[:1])[0].T), x], 1); y[:, [0, 2]] -= y[-1, [0, 2]]
    y = glatt(y, 5); l = np.r_[0, np.cumsum(np.abs(np.diff(y, axis=0)).sum(1))]; l /= l[-1]
    # Erst langsam, dann immer schneller, bis zum Aufprall.
    soll = (np.arange(bilder) / (bilder - 1)) ** 1.45; i = np.interp(soll, l, np.arange(len(y)))
    y = np.stack([np.interp(i, np.arange(len(y)), y[:, k]) for k in range(y.shape[1])], 1)
    print(f'{name:20s} Sturz  Hüfte {y[0,1]:.2f} bis {y[-1,1]:.2f}  größter Wert {np.abs(y).max():.2f}')
    return y, 1.0, 0.0

def deckung(name, von, bis, bilder):
    """Boxer auf der Stelle, Fäuste oben. Läuft um."""
    o, ort, dt = holen(name); a, b = int(von / dt), int(bis / dt); f = o['brust'] @ np.array([0, 0, 1.0]); w = np.full(len(ort), np.arctan2(f[a:b, 0].mean(), f[a:b, 2].mean()))
    x = np.concatenate([ort @ ry(-w[:1])[0].T, lokal(geradeaus(o, ort, w))], 1)[a:b]; x[:, [0, 2]] = 0; x = glatt(x, 3); best = None
    for i in range(0, len(x) - 24):
        for j in range(i + 24, len(x)):
            n = np.abs(x[i] - x[j]).mean()
            if best is None or n < best[0]: best = (n, i, j)
    n, i, j = best; print(f'{name:20s} Deckung {(j-i)*dt:.2f} s ab {von+i*dt:.2f}  Naht {n:.3f}')
    return schleife(abtasten(x, i, j, bilder)), (j - i) * dt, 0.0

STUECKE = {
    'rolle': lambda: stueck('CMU_128_11', 0.24, 1.70, 40), 'sprung': lambda: stueck('CMU_127_25', 0.44, 1.05, 20), 'hoch': lambda: stueck('CMU_016_03', 1.32, 2.06, 20),
    'linke': lambda: hieb('CMU_017_10', 13.20, 13.44, 13.68, 'lhand', 18), 'rechte': lambda: hieb('CMU_017_10', 13.56, 13.83, 14.07, 'rhand', 18), 'haken': lambda: hieb('CMU_017_10', 17.64, 17.98, 18.36, 'rhand', 22), 'tritt': lambda: hieb('CMU_086_01', 27.42, 27.84, 28.38, 'rfoot', 26),
    'hiebA': lambda: hieb('CMU_017_10', 5.90, 6.54, 6.93, 'rhand', 30), 'hiebB': lambda: hieb('CMU_017_10', 17.40, 17.98, 18.45, 'rhand', 30), 'wurf': lambda: hieb('CMU_015_12', 26.70, 27.42, 27.90, 'rhand', 30),
    'stuerztRueck': lambda: sturz('CMU_140_08', 0.9, 5.1, 34, -1), 'stuerztVor': lambda: sturz('CMU_139_16', 1.2, 3.75, 32, 1),
}
WAHL = {
    'geht': lambda: gang('Neutral_FW', 28), 'gehtFlott': lambda: gang('CMU_007_12', 28), 'gehtLocker': lambda: gang('CMU_008_09', 28), 'gehtWeit': lambda: gang('CMU_008_01', 28), 'gehtTaschen': lambda: gang('HandsInPockets_FW', 28), 'gehtHandy': lambda: gang('OnPhoneRight_FW', 28), 'gehtStolz': lambda: gang('Proud_FW', 28),
    'trabt': lambda: gang('CMU_108_04', 28), 'rennt': lambda: gang('CMU_016_46', 28), 'sprintet': lambda: gang('CMU_143_01', 28),
    'steht': lambda: stand('Neutral_ID', 9, 8), 'stehtTaschen': lambda: stand('HandsInPockets_ID', 9, 6), 'stehtHandy': lambda: stand('OnPhoneRight_ID', 9, 6), 'stehtArme': lambda: stand('ArmsFolded_ID', 9, 6), 'deckung': lambda: deckung('CMU_017_10', 2.4, 5.0, 36),
}
zeilen = []; gesamt = 0
for k, f in WAHL.items():
    y, dauer, weg = f()
    assert y.shape[1] == 34 and np.abs(y).max() < 3.27, (k, y.shape, np.abs(y).max())
    s = base64.b64encode(np.round(y * 10000).astype('<i2').tobytes()).decode(); gesamt += len(s)
    zeilen.append(f"  {k}: {{ bilder: {len(y)}, dauer: {dauer:.3f}, weg: {weg:.3f}, d: '{s}' }},")
for k, f in STUECKE.items():
    y, dauer, weg, *trifft = f(); assert y.shape[1] == 34 and np.abs(y).max() < 6.5
    s = base64.b64encode(np.round(y * 5000).astype('<i2').tobytes()).decode(); gesamt += len(s)
    zeilen.append(f"  {k}: {{ bilder: {len(y)}, dauer: {dauer:.3f}, weg: {weg:.3f}, einmal: true, {f'trifft: {trifft[0]:.3f}, ' if trifft else ''}d: '{s}' }},")
ziel = os.path.join(os.path.dirname(__file__), '../../src/leapcity/aufnahmen.ts')
open(ziel, 'w').write("""/**
 * Bewegungen echter Menschen, auf unser Skelett umgerechnet. Erzeugt von `werkzeuge/bewegung/bauen.py`, nicht von Hand ändern.
 * Quellen: 100STYLE (Ian Mason, Sebastian Starke, Taku Komura; CC BY 4.0, doi 10.5281/zenodo.8127870, bearbeitet) und
 * CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), aufbereitet von dm_control.
 * Je Bild 34 Zahlen mal 10000 (bei `einmal`, also Sprung und Rolle, mal 5000): Hüfte x, y, z; neun Drehvektoren (Hüfte, Brust, Kopf, Arme, Beine, Füße); vier Beugewinkel.
 */
export const AUFNAHMEN = {
""" + '\n'.join(zeilen) + "\n} as const;\n")
print('Zeichen', gesamt)
