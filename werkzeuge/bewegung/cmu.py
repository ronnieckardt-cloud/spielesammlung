"""Liest die CMU-Aufnahmen aus der Datei von dm_control: Drehung jedes Knochens gegen die Ruhehaltung, y nach oben, Blick nach +z."""
import numpy as np

def ausQuat(q):
    w, x, y, z = q / np.linalg.norm(q, axis=0)
    return np.moveaxis(np.array([[1-2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y)], [2*(x*y+w*z), 1-2*(x*x+z*z), 2*(y*z-w*x)], [2*(x*z-w*y), 2*(y*z+w*x), 1-2*(x*x+y*y)]]), -1, 0)

_ruhe = None
def ruhe(xml):
    global _ruhe
    if _ruhe is None:
        import mujoco
        m = mujoco.MjModel.from_xml_path(xml); d = mujoco.MjData(m)
        d.qpos[:] = 0; mujoco.mj_forward(m, d)
        n = [mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_BODY, i) for i in range(m.nbody)]
        i0 = 1
        _ruhe = (n[i0:], d.xmat[i0:].reshape(-1, 3, 3).copy(), d.xpos[i0:].copy())
    return _ruhe

def welt(h5, name, xml):
    n, R0, P0 = ruhe(xml)
    o = {k: i for i, k in enumerate(n)}
    g = h5[name]['walkers/walker_0']
    q = g['body_quaternions'][()]; p = g['body_positions'][()]
    q = q.reshape(-1, 4, q.shape[-1]); p = p.reshape(-1, 3, p.shape[-1])
    links = P0[o['lfemur']] - P0[o['rfemur']]; links /= np.linalg.norm(links)
    hoch = P0[o['head']] - P0[o['root']]; hoch -= links * hoch.dot(links); hoch /= np.linalg.norm(hoch)
    B = np.array([links, hoch, np.cross(links, hoch)])
    # In der Aufnahme zeigt z nach oben, in der Ruhehaltung y.
    C = np.array([[1.0, 0, 0], [0, 0, 1], [0, -1, 0]])
    # Die Datei führt die Hüfte getrennt und hat hinter dem Kopf einen Zusatzpunkt.
    platz = {k: i for i, k in enumerate(n[1:17] + ['zusatz'] + n[17:]) if k != 'zusatz'}
    W = {k: C @ ausQuat(q[i]) @ R0[o[k]].T @ B.T for k, i in platz.items()}
    P = {k: (C @ p[i]).T for k, i in platz.items()}
    W['root'] = C @ ausQuat(g['quaternion'][()]) @ R0[o['root']].T @ B.T
    P['root'] = (C @ g['position'][()]).T
    A = {k: B @ (P0[o[b]] - P0[o[a]]) for k, a, b in [('oL', 'lhumerus', 'lradius'), ('uL', 'lradius', 'lwrist'), ('oR', 'rhumerus', 'rradius'), ('uR', 'rradius', 'rwrist'), ('bL', 'lfemur', 'ltibia'), ('kL', 'ltibia', 'lfoot'), ('bR', 'rfemur', 'rtibia'), ('kR', 'rtibia', 'rfoot')]}
    return W, P, A, float(h5[name].attrs['dt'])
