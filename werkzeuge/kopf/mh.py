"""Liest die freien MakeHuman-Daten (CC0): Grundkörper, Regler, Zähne, Wimpern, Hautbilder. Quellen siehe `bauen.py`."""
import gzip, io, json, struct, zipfile
import numpy as np

class MH:
    def __init__(self, paket, rad):
        self.A = paket.rstrip('/') + '/'
        self.z = np.load(io.BytesIO(zipfile.ZipFile(rad).read('makehuman/data/targets.npz')))
        self.kopf, a = self.lade('base.pack')
        self.P = a['positions'].reshape(-1, 3).astype(float)
        self.F = a['faceVerts'].reshape(-1, 4); self.FU = a['faceUVs'].reshape(-1, 4); self.UV = a['uvs'].reshape(-1, 2).astype(float)
        self.gelenk = {k: v for k, v in self.kopf['joints'].items()}

    def lade(self, f):
        b = gzip.decompress(open(self.A + f, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; d = json.loads(b[8:8 + n])
        T = {'Uint32Array': '<u4', 'Uint8Array': 'u1', 'Float32Array': '<f4', 'Uint16Array': '<u2', 'Int16Array': '<i2', 'Int32Array': '<i4', 'Int8Array': 'i1'}
        o = len(b) - max(a['offset'] + a['length'] * np.dtype(T[a['type']]).itemsize for a in d['arrays'])
        return d['meta'], {a['name']: np.frombuffer(b, T[a['type']], a['length'], o + a['offset']) for a in d['arrays']}

    def ziel(self, name):
        """Verschiebung aller Punkte des Grundkörpers, in Dezimetern."""
        d = np.zeros_like(self.P); i = self.z['targets/' + name + '.index']; d[i] = self.z['targets/' + name + '.vector'] / 1000.0
        return d

    def anbau(self, f):
        """Zähne, Wimpern und Ähnliches hängen mit Gewichten an je drei Punkten des Grundkörpers."""
        m, a = self.lade(f); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3).astype(float); o = a['offsets'].reshape(-1, 3).astype(float)
        s = np.array([abs(self.P[i][k] - self.P[j][k]) / q for k, (i, j, q) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
        g, fv = a['faceSizes'], a['faceVerts']; ab = np.concatenate([[0], np.cumsum(g)]).astype(int); fu = a.get('faceUVs')
        return dict(refs=r, w=w, ort=(self.P[r] * w[:, :, None]).sum(1) + o * s, flaechen=[fv[ab[i]:ab[i + 1]] for i in range(len(g))], fuv=[fu[ab[i]:ab[i + 1]] for i in range(len(g))] if fu is not None else None, uv=a['uvs'].reshape(-1, 2) if 'uvs' in a else None, meta=m)
