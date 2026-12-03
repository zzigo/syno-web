"""
kunstfigur01 — conjectural SYNO avatar after the Bauhaus stage (Schlemmer, Schmidt).
glTF 2.0 binary. 1 unit = 1 m, +Y up, figure faces +Z, character's left = +X.

Structure
  - one skinned triangle mesh "body" (rigid weights: every vertex bound to one joint)
  - per-joint LINES meshes "wire.<joint>" parented to the joints (wireframe aesthetic,
    animates in viewers that do not skin line primitives)
  - joint nodes carry extras.syno: law (Schlemmer), source channel, target, mapping, real-world parallel
  - seven animation clips: atem, marsch (STEP), kreisel, geste, kopf (2 s head loop),
    sprechen and wenden (shared with every figure through figur.standard_clips)
"""
import json, struct, math
import numpy as np

# ---------------------------------------------------------------- skeleton
J = [  # name, parent, bind position (global)
    ("root",       None,        (0.00, 0.00, 0.00)),
    ("hips",       "root",      (0.00, 0.95, 0.00)),
    ("skirt",      "hips",      (0.00, 0.90, 0.00)),
    ("spine",      "hips",      (0.00, 1.10, 0.00)),
    ("chest",      "spine",     (0.00, 1.32, 0.00)),
    ("neck",       "chest",     (0.00, 1.56, 0.00)),
    ("head",       "neck",      (0.00, 1.68, 0.00)),
    ("shoulder_L", "chest",     (0.24, 1.50, 0.00)),
    ("elbow_L",    "shoulder_L",(0.26, 1.20, 0.00)),
    ("wrist_L",    "elbow_L",   (0.27, 0.93, 0.00)),
    ("shoulder_R", "chest",     (-0.24, 1.50, 0.00)),
    ("elbow_R",    "shoulder_R",(-0.26, 1.20, 0.00)),
    ("wrist_R",    "elbow_R",   (-0.27, 0.93, 0.00)),
    ("thigh_L",    "hips",      (0.11, 0.92, 0.00)),
    ("knee_L",     "thigh_L",   (0.11, 0.50, 0.00)),
    ("ankle_L",    "knee_L",    (0.11, 0.08, 0.00)),
    ("thigh_R",    "hips",      (-0.11, 0.92, 0.00)),
    ("knee_R",     "thigh_R",   (-0.11, 0.50, 0.00)),
    ("ankle_R",    "knee_R",    (-0.11, 0.08, 0.00)),
]
JN = [j[0] for j in J]
JI = {n: i for i, n in enumerate(JN)}
GP = {n: np.array(p, float) for n, _, p in J}
PARENT = {n: p for n, p, _ in J}

# siren discs: holes per disc -> partial ratio 5:6:7
SIREN = [(0.84, 0.30, 25), (0.77, 0.36, 30), (0.70, 0.42, 35)]  # y, radius, holes

# ---------------------------------------------------------------- primitives
def _basis(axis):
    a = axis / np.linalg.norm(axis)
    t = np.array([1.0, 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 0, 1.0])
    u = np.cross(a, t); u /= np.linalg.norm(u)
    v = np.cross(a, u)
    return a, u, v

class Part:
    def __init__(self):
        self.tris = []   # list of (3,3) arrays
        self.edges = []  # list of (2,3)
    def quad(self, a, b, c, d, edges=True):
        self.tris += [np.array([a, b, c]), np.array([a, c, d])]
        if edges:
            self.edges += [np.array([a, b]), np.array([b, c]), np.array([c, d]), np.array([d, a])]

def frustum(P, p0, p1, r0, r1, n=10, caps=True, rings_only=False):
    p0, p1 = np.array(p0, float), np.array(p1, float)
    a, u, v = _basis(p1 - p0)
    ring = lambda c, r: [c + r * (math.cos(2*math.pi*k/n)*u + math.sin(2*math.pi*k/n)*v) for k in range(n)]
    A, B = ring(p0, r0), ring(p1, r1)
    for k in range(n):
        k2 = (k + 1) % n
        P.tris += [np.array([A[k], A[k2], B[k2]]), np.array([A[k], B[k2], B[k]])]
        P.edges += [np.array([A[k], A[k2]]), np.array([B[k], B[k2]])]
        if not rings_only:
            P.edges.append(np.array([A[k], B[k]]))
    if caps:
        for k in range(n):
            k2 = (k + 1) % n
            if r0 > 1e-6: P.tris.append(np.array([p0, A[k2], A[k]]))
            if r1 > 1e-6: P.tris.append(np.array([p1, B[k], B[k2]]))
    return A, B

def sphere(P, c, r, nlat=6, nlon=10):
    c = np.array(c, float)
    pt = lambda i, j: c + r * np.array([math.sin(math.pi*i/nlat)*math.cos(2*math.pi*j/nlon),
                                         math.cos(math.pi*i/nlat),
                                         math.sin(math.pi*i/nlat)*math.sin(2*math.pi*j/nlon)])
    for i in range(nlat):
        for j in range(nlon):
            a, b, cc, d = pt(i, j), pt(i+1, j), pt(i+1, j+1), pt(i, j+1)
            if i == 0:
                P.tris.append(np.array([a, b, cc]))
            elif i == nlat - 1:
                P.tris.append(np.array([a, b, d]))
            else:
                P.tris += [np.array([a, b, cc]), np.array([a, cc, d])]
            P.edges.append(np.array([a, b]))
            if 0 < i: P.edges.append(np.array([a, d]))

def box(P, c, s):
    c, h = np.array(c, float), np.array(s, float) / 2
    V = [c + h * np.array([x, y, z]) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    for f in F:
        P.quad(*[V[i] for i in f])

def disc(P, c, normal, r, n=24, thick=0.012, holes=0, spokes=0):
    c = np.array(c, float)
    a, u, v = _basis(np.array(normal, float))
    frustum(P, c - a*thick/2, c + a*thick/2, r, r, n=n, caps=True, rings_only=True)
    for k in range(holes):          # siren holes: short radial ticks on the top face
        ang = 2*math.pi*k/holes
        d = math.cos(ang)*u + math.sin(ang)*v
        top = c + a*thick/2
        P.edges.append(np.array([top + d*r*0.80, top + d*r*0.92]))
    for k in range(spokes):
        ang = 2*math.pi*k/spokes
        d = math.cos(ang)*u + math.sin(ang)*v
        P.edges.append(np.array([c + a*thick/2, c + a*thick/2 + d*r]))

def torus(P, c, axis, R, r, n=24, m=6):
    c = np.array(c, float)
    a, u, v = _basis(np.array(axis, float))
    def pt(i, j):
        t, s = 2*math.pi*i/n, 2*math.pi*j/m
        radial = math.cos(t)*u + math.sin(t)*v
        return c + (R + r*math.cos(s))*radial + r*math.sin(s)*a
    for i in range(n):
        for j in range(m):
            q = [pt(i, j), pt(i+1, j), pt(i+1, j+1), pt(i, j+1)]
            P.tris += [np.array([q[0], q[1], q[2]]), np.array([q[0], q[2], q[3]])]
            if j % 2 == 0: P.edges.append(np.array([q[0], q[1]]))

# ---------------------------------------------------------------- body (bind pose, global coords)
parts = {n: Part() for n in JN}
g = GP
sphere(parts["hips"], g["hips"], 0.10)
for y, r, h in SIREN:
    disc(parts["skirt"], (0, y, 0), (0, 1, 0), r, n=28, holes=h)
frustum(parts["skirt"], (0, 0.86, 0), (0, 0.68, 0), 0.03, 0.03, n=6)          # axle
frustum(parts["spine"], g["spine"], g["chest"], 0.06, 0.06, n=8)
box(parts["chest"], (0, 1.42, 0), (0.40, 0.30, 0.22))                         # wandelnde Architektur
frustum(parts["neck"], g["neck"], g["head"], 0.04, 0.04, n=8)
sphere(parts["head"], (0, 1.82, 0), 0.14, nlat=8, nlon=12)
frustum(parts["head"], (0, 1.82, 0.12), (0, 1.82, 0.26), 0.05, 0.0, n=8)      # listening vector (+Z)
torus(parts["head"], (0, 1.82, 0), (0, 1, 0), 0.23, 0.008, n=28)               # orbit ring
for s in ("L", "R"):
    sh, el, wr = g[f"shoulder_{s}"], g[f"elbow_{s}"], g[f"wrist_{s}"]
    sphere(parts[f"shoulder_{s}"], sh, 0.065)
    frustum(parts[f"shoulder_{s}"], sh, el, 0.045, 0.045, n=8)
    sphere(parts[f"elbow_{s}"], el, 0.042, nlat=4, nlon=8)
    frustum(parts[f"elbow_{s}"], el, wr, 0.045, 0.022, n=8)
    sgn = 1 if s == "L" else -1
    disc(parts[f"wrist_{s}"], wr + np.array([0, -0.10, 0]), (sgn, 0, 0), 0.10, n=20, spokes=12)
    th, kn, an = g[f"thigh_{s}"], g[f"knee_{s}"], g[f"ankle_{s}"]
    frustum(parts[f"thigh_{s}"], th, kn, 0.075, 0.06, n=10)
    sphere(parts[f"knee_{s}"], kn, 0.055, nlat=4, nlon=8)
    frustum(parts[f"knee_{s}"], kn, an, 0.06, 0.035, n=10)
    box(parts[f"ankle_{s}"], (an[0], 0.04, 0.06), (0.10, 0.08, 0.26))

# ---------------------------------------------------------------- buffers
blob = bytearray()
views, accessors = [], []

def add(arr, comp, typ, target=None, minmax=False):
    arr = np.ascontiguousarray(arr)
    while len(blob) % 4: blob.append(0)
    off = len(blob); data = arr.tobytes(); blob.extend(data)
    v = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
    if target: v["target"] = target
    views.append(v)
    acc = {"bufferView": len(views)-1, "componentType": comp,
           "count": int(arr.shape[0]), "type": typ}
    if minmax:
        a2 = arr.reshape(arr.shape[0], -1)
        acc["min"] = [float(x) for x in a2.min(0)]
        acc["max"] = [float(x) for x in a2.max(0)]
    accessors.append(acc)
    return len(accessors) - 1

F32, U16, U8, U32 = 5126, 5123, 5121, 5125

# skinned body: flat-shaded, rigid weights
pos, nrm, jnt, wgt = [], [], [], []
for n in JN:
    for t in parts[n].tris:
        nv = np.cross(t[1]-t[0], t[2]-t[0]); L = np.linalg.norm(nv)
        if L < 1e-12: continue
        nv /= L
        for p in t:
            pos.append(p); nrm.append(nv); jnt.append([JI[n], 0, 0, 0]); wgt.append([1, 0, 0, 0])
pos = np.array(pos, np.float32); nrm = np.array(nrm, np.float32)
jnt = np.array(jnt, np.uint8); wgt = np.array(wgt, np.float32)
body_prim = {"attributes": {
    "POSITION": add(pos, F32, "VEC3", 34962, True),
    "NORMAL": add(nrm, F32, "VEC3", 34962),
    "JOINTS_0": add(jnt, U8, "VEC4", 34962),
    "WEIGHTS_0": add(wgt, F32, "VEC4", 34962)}, "material": 0, "mode": 4}

ibm = np.zeros((len(JN), 16), np.float32)
for i, n in enumerate(JN):
    M = np.eye(4); M[:3, 3] = -GP[n]
    ibm[i] = M.T.reshape(-1)            # column-major
ibm_acc = add(ibm, F32, "MAT4")

# per-joint wire meshes (joint-local coords)
meshes = [{"name": "body", "primitives": [body_prim]}]
wire_mesh = {}
for n in JN:
    E = parts[n].edges
    if not E: continue
    P = (np.array(E).reshape(-1, 3) - GP[n]).astype(np.float32)
    acc = add(P, F32, "VEC3", 34962, True)
    meshes.append({"name": f"wire.{n}", "primitives": [{"attributes": {"POSITION": acc}, "material": 1, "mode": 1}]})
    wire_mesh[n] = len(meshes) - 1

# ---------------------------------------------------------------- SYNO mapping (extras)
SYN = {
 "root":   dict(law="wandelnde_architektur", source="translation.xz", target="world.position",
                map="identity", note="locomotion is delegated to walk[] in x[]; the rig stays in place"),
 "hips":   dict(law="gliederpuppe", source="translation.y", range=[-0.25, 0.0], target="voice.transpose",
                map="linear", out=[-12, 0], unit="st", note="crouching lowers register"),
 "skirt":  dict(law="technischer_organismus", source="rotation.y.velocity", range=[0, 25.13], unit_in="rad/s",
                target="siren.partials", map="siren", holes=[s[2] for s in SIREN],
                formula="f_k = n_k * omega / (2*pi)", note="three discs, 25/30/35 holes: partials 5:6:7"),
 "spine":  dict(law="wandelnde_architektur", source="rotation.y", range=[-0.6, 0.6], target="spatial.width",
                map="abs_linear", out=[0, 1]),
 "chest":  dict(law="wandelnde_architektur", source="rotation.x", range=[-0.4, 0.4], target="room.reverb",
                map="linear", out=[0.1, 0.9], note="the torso box as a resonating room"),
 "neck":   dict(law="gliederpuppe", source="rotation.z", range=[-0.5, 0.5], target="voice.detune", map="linear", out=[-30, 30], unit="cent"),
 "head":   dict(law="entmaterialisierung", source="rotation.quaternion", target="listener.orientation",
                map="identity", note="the head is the ear: binaural listener; +Z cone = listening vector"),
 "shoulder_L": dict(law="gliederpuppe", source="rotation.z", range=[0, 2.6], target="hand_L.gain", map="linear", out=[0, 1]),
 "shoulder_R": dict(law="gliederpuppe", source="rotation.z", range=[-2.6, 0], target="hand_R.gain", map="linear", out=[1, 0]),
 "elbow_L": dict(law="gliederpuppe", source="flexion", range=[0, 2.2], target="fm.index", map="linear", out=[0, 8]),
 "elbow_R": dict(law="gliederpuppe", source="flexion", range=[0, 2.2], target="fm.ratio", map="quantize", out=[0.5, 1, 1.5, 2, 3, 3.5]),
 "wrist_L": dict(law="entmaterialisierung", source="world.distance(wrist_L,wrist_R)", range=[0.2, 1.8],
                 target="interval", map="linear", out=[0, 24], unit="st", note="theremin-like interval between the two disc-hands"),
 "wrist_R": dict(law="entmaterialisierung", source="world.position.y", range=[0.6, 2.3], target="emitter_R.cutoff",
                 map="exp", out=[200, 8000], unit="Hz"),
 "thigh_L": dict(law="technischer_organismus", source="rotation.x", target="step.phase", map="identity"),
 "thigh_R": dict(law="technischer_organismus", source="rotation.x", target="step.phase", map="identity"),
 "knee_L":  dict(law="gliederpuppe", source="flexion", range=[0, 1.4], target="envelope.decay", map="exp", out=[0.03, 1.2], unit="s"),
 "knee_R":  dict(law="gliederpuppe", source="flexion", range=[0, 1.4], target="envelope.attack", map="exp", out=[0.002, 0.4], unit="s"),
 "ankle_L": dict(law="technischer_organismus", source="contact", threshold_y=0.09, target="trigger", event="step_L",
                 note="contact event feeds walk[walksoundA]"),
 "ankle_R": dict(law="technischer_organismus", source="contact", threshold_y=0.09, target="trigger", event="step_R"),
}
REAL = {
 "skirt":  "plywood or acrylic discs on a bearing; hole-siren (Seebeck) driven by air jet; IMU gyro on axle",
 "chest":  "box frame (foam/cardboard), contact mic inside as resonator",
 "head":   "helmet sphere, binaural mics at ears, IMU for orientation",
 "wrist_L": "hand-held disc with UWB/ultrasonic distance sensor",
 "wrist_R": "hand-held disc with small speaker (emitter)",
 "ankle_L": "shoe-mounted FSR/piezo contact", "ankle_R": "shoe-mounted FSR/piezo contact",
}
for k in ("shoulder_L", "shoulder_R", "elbow_L", "elbow_R", "knee_L", "knee_R", "spine", "neck", "hips"):
    REAL[k] = "IMU node (e.g. 9-DoF) on segment; same id as glTF joint"

# ---------------------------------------------------------------- nodes
nodes = []
node_of = {}
for n in JN:
    t = GP[n] - (GP[PARENT[n]] if PARENT[n] else 0)
    node = {"name": n, "translation": [float(x) for x in t]}
    ex = {"syno": SYN[n]}
    if n in REAL: ex["syno"]["real"] = REAL[n]
    node["extras"] = ex
    nodes.append(node); node_of[n] = len(nodes) - 1
for n in JN:  # wire children
    if n in wire_mesh:
        nodes.append({"name": f"wire.{n}", "mesh": wire_mesh[n]})
        nodes[node_of[n]].setdefault("children", []).append(len(nodes) - 1)
for n in JN:
    if PARENT[n]:
        nodes[node_of[PARENT[n]]].setdefault("children", []).insert(0, node_of[n])
nodes.append({"name": "body", "mesh": 0, "skin": 0})
body_node = len(nodes) - 1

skin = {"name": "kunstfigur01.rig", "joints": [node_of[n] for n in JN],
        "inverseBindMatrices": ibm_acc, "skeleton": node_of["root"]}

# ---------------------------------------------------------------- animation
def qaxis(ax, ang):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax)
    s = math.sin(ang/2)
    return np.array([ax[0]*s, ax[1]*s, ax[2]*s, math.cos(ang/2)])
def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2,
                     w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2])
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)

def clip(name, dur, fps, pose_fn, interp="LINEAR"):
    """pose_fn(t) -> dict joint -> ('r', quat) or ('t', vec) entries (lists)."""
    T = np.arange(0, dur + 1e-9, 1.0 / fps).astype(np.float32)
    samples = [pose_fn(float(t)) for t in T]
    keys = sorted({(j, kind) for s in samples for (j, kind) in s.keys()})
    tacc = add(T, F32, "SCALAR", minmax=True)
    samplers, channels = [], []
    for j, kind in keys:
        if kind == "r":
            vals = [samples[i].get((j, "r"), np.array([0, 0, 0, 1.0])) for i in range(len(T))]
            # keep hemisphere continuity
            for i in range(1, len(vals)):
                if np.dot(vals[i], vals[i-1]) < 0: vals[i] = -vals[i]
            out = add(np.array(vals, np.float32), F32, "VEC4"); path = "rotation"
        else:
            base = GP[j] - (GP[PARENT[j]] if PARENT[j] else 0)
            vals = [base + samples[i].get((j, "t"), np.zeros(3)) for i in range(len(T))]
            out = add(np.array(vals, np.float32), F32, "VEC3"); path = "translation"
        samplers.append({"input": tacc, "output": out, "interpolation": interp})
        channels.append({"sampler": len(samplers)-1, "target": {"node": node_of[j], "path": path}})
    return {"name": name, "samplers": samplers, "channels": channels}

TAU = 2 * math.pi

def atem(t):  # 4 s breath, skirt drifts one turn
    ph = TAU * t / 4
    return {("chest", "r"): qaxis(X, 0.05*math.sin(ph)),
            ("head", "r"): qaxis(X, -0.04*math.sin(ph + 0.6)),
            ("hips", "t"): np.array([0, 0.012*math.sin(ph), 0]),
            ("skirt", "r"): qaxis(Y, TAU * t / 4),
            ("shoulder_L", "r"): qaxis(Z, 0.08 + 0.03*math.sin(ph)),
            ("shoulder_R", "r"): qaxis(Z, -0.08 - 0.03*math.sin(ph))}

def marsch(t):  # 1 s cycle = 2 steps = 120 steps/min ; sampled at 8 poses/s, STEP
    ph = TAU * t
    sw = 0.45 * math.sin(ph)
    kL = 0.9 * max(0.0, math.sin(ph + math.pi/2 + math.pi))     # flex when leg swings forward
    kR = 0.9 * max(0.0, math.sin(ph + math.pi/2))
    return {("thigh_L", "r"): qaxis(X, -sw), ("thigh_R", "r"): qaxis(X, sw),
            ("knee_L", "r"): qaxis(X, kL), ("knee_R", "r"): qaxis(X, kR),
            ("shoulder_L", "r"): qaxis(X, 0.5*sw), ("shoulder_R", "r"): qaxis(X, -0.5*sw),
            ("elbow_L", "r"): qaxis(X, -0.5), ("elbow_R", "r"): qaxis(X, -0.5),
            ("hips", "t"): np.array([0, -0.03*abs(math.cos(ph)), 0]),
            ("skirt", "r"): qaxis(Y, 0.25*math.sin(ph)),
            ("head", "r"): qaxis(Y, 0.0)}

KR_DUR = 8.0
def kreisel(t):  # skirt accelerates 0 -> 4 rev/s ; arms open ; body turns once
    rev = 0.25 * t * t                              # alpha = 0.5 rev/s^2
    u = min(1.0, t / KR_DUR)
    abd = 1.35 * math.sin(math.pi/2 * u)
    return {("skirt", "r"): qaxis(Y, TAU * rev),
            ("root", "r"): qaxis(Y, TAU * u * u),
            ("shoulder_L", "r"): qaxis(Z, abd), ("shoulder_R", "r"): qaxis(Z, -abd),
            ("elbow_L", "r"): qaxis(Z, 0.2*u), ("elbow_R", "r"): qaxis(Z, -0.2*u),
            ("hips", "t"): np.array([0, -0.12*math.sin(math.pi*u), 0]),
            ("knee_L", "r"): qaxis(X, 0.35*math.sin(math.pi*u)), ("knee_R", "r"): qaxis(X, 0.35*math.sin(math.pi*u)),
            ("thigh_L", "r"): qaxis(X, -0.25*math.sin(math.pi*u)), ("thigh_R", "r"): qaxis(X, -0.25*math.sin(math.pi*u))}

def geste(t):  # 6 s: hands part, rise above head, head looks up; elbow sweeps FM index
    u = 0.5 - 0.5 * math.cos(TAU * t / 6)          # 0 -> 1 -> 0
    return {("shoulder_L", "r"): qaxis(Z, 2.5*u), ("shoulder_R", "r"): qaxis(Z, -2.5*u),
            ("elbow_L", "r"): qaxis(X, -1.6*math.sin(math.pi*u)),
            ("elbow_R", "r"): qaxis(X, -0.8*u),
            ("head", "r"): qaxis(X, -0.45*u),
            ("chest", "r"): qaxis(X, -0.15*u),
            ("spine", "r"): qaxis(Y, 0.4*math.sin(TAU*t/6)),
            ("neck", "r"): qaxis(Z, 0.2*math.sin(TAU*t/3))}

def kopf(t):  # 2 s loop: the head turns left-right once and nods twice; shoulders answer
    ph = TAU * t / 2
    return {("head", "r"): qmul(qaxis(Y, 0.42*math.sin(ph)), qaxis(X, 0.22*math.sin(2*ph))),
            ("neck", "r"): qaxis(Z, 0.08*math.sin(ph)),
            ("chest", "r"): qaxis(Y, -0.06*math.sin(ph)),
            ("shoulder_L", "r"): qaxis(Z, 0.12 + 0.05*math.sin(2*ph)),
            ("shoulder_R", "r"): qaxis(Z, -0.12 - 0.05*math.sin(2*ph)),
            ("skirt", "r"): qaxis(Y, 0.3*math.sin(ph))}

animations = [clip("atem", 4.0, 30, atem), clip("marsch", 1.0, 8, marsch, "STEP"),
              clip("kreisel", KR_DUR, 60, kreisel), clip("geste", 6.0, 30, geste),
              clip("kopf", 2.0, 30, kopf)]
from figur import standard_clips  # sprechen, wenden: the clips every figure shares
animations += [clip(n, d, f, fn, i) for n, d, f, fn, i in standard_clips() if n in ("sprechen", "wenden")]
animations[1]["extras"] = {"syno": {"events": [{"t": 0.0, "event": "step_L"}, {"t": 0.5, "event": "step_R"}],
                                    "tempo": 120, "note": "STEP interpolation: Gliederpuppe staccato"}}

# ---------------------------------------------------------------- assemble
gltf = {
    "asset": {"version": "2.0", "generator": "syno/kunstfigur builder 0.1",
              "extras": {"title": "kunstfigur01", "units": "metre", "up": "+Y", "front": "+Z",
                         "lineage": "after Schlemmer, Mensch und Kunstfigur (1925); Schmidt, Mechanisches Ballett (1923)"}},
    "scene": 0, "scenes": [{"name": "kunstfigur01", "nodes": [node_of["root"], body_node],
                "extras": {"syno": {"id": "kunstfigur01", "schema": "syno.rig/0"}}}],
    "nodes": nodes, "meshes": meshes, "skins": [skin], "animations": animations,
    "materials": [
        {"name": "body", "pbrMetallicRoughness": {"baseColorFactor": [0.08, 0.08, 0.09, 1], "metallicFactor": 0, "roughnessFactor": 0.9}},
        {"name": "wire", "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.92, 0.88, 1], "metallicFactor": 0, "roughnessFactor": 1},
         "extensions": {"KHR_materials_unlit": {}}}],
    "extensionsUsed": ["KHR_materials_unlit"],
    "accessors": accessors, "bufferViews": views,
    "buffers": [{"byteLength": 0}],
}
while len(blob) % 4: blob.append(0)
gltf["buffers"][0]["byteLength"] = len(blob)
js = json.dumps(gltf, separators=(",", ":")).encode()
while len(js) % 4: js += b" "
glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
glb += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
open("kunstfigur01.glb", "wb").write(glb)

# manifest for the SYNO asset library (handoff §6 shape)
json.dump({"id": "kunstfigur01", "joints": {n: SYN[n] | ({"real": REAL[n]} if n in REAL else {}) for n in JN},
           "clips": [a["name"] for a in animations]}, open("mapping.json", "w"), indent=1)
print("glb bytes", len(glb), "verts", len(pos), "joints", len(JN))
