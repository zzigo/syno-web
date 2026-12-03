"""
figur — shared builder for SYNO WORLD avatars (kunstfigur family).
Every figure shares the 19-joint skeleton names, the rigid-skin structure (body + wire.<joint>),
the extras.syno schema (syno.rig/0) and the standard clip set, so a scene or an agent can swap
one figure for another: atem, marsch, kreisel, geste, kopf, sprechen, wenden.
Units: metre, +Y up, front +Z, character's left = +X. Only numpy.
"""
import json, struct, math
import numpy as np

JOINTS = ["root", "hips", "skirt", "spine", "chest", "neck", "head",
          "shoulder_L", "elbow_L", "wrist_L", "shoulder_R", "elbow_R", "wrist_R",
          "thigh_L", "knee_L", "ankle_L", "thigh_R", "knee_R", "ankle_R"]
PARENTS = {"root": None, "hips": "root", "skirt": "hips", "spine": "hips", "chest": "spine", "neck": "chest",
           "head": "neck", "shoulder_L": "chest", "elbow_L": "shoulder_L", "wrist_L": "elbow_L",
           "shoulder_R": "chest", "elbow_R": "shoulder_R", "wrist_R": "elbow_R", "thigh_L": "hips",
           "knee_L": "thigh_L", "ankle_L": "knee_L", "thigh_R": "hips", "knee_R": "thigh_R", "ankle_R": "knee_R"}
STANDARD_CLIPS = ["atem", "marsch", "kreisel", "geste", "kopf", "sprechen", "wenden"]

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

def helix(P, c, axis, r0, r1, h, turns, n=96, tube=0.0):
    """Spiral line (and optional flat ribbon) around axis from c, radius r0 -> r1 over height h."""
    c = np.array(c, float)
    a, u, v = _basis(np.array(axis, float))
    pts = []
    for k in range(n + 1):
        s = k / n; ang = 2*math.pi*turns*s; r = r0 + (r1 - r0)*s
        pts.append(c + a*h*s + r*(math.cos(ang)*u + math.sin(ang)*v))
    for k in range(n):
        P.edges.append(np.array([pts[k], pts[k+1]]))
        if tube > 0:
            d0, d1 = a*tube, a*tube
            P.quad(pts[k], pts[k+1], pts[k+1] + d1, pts[k] + d0, edges=False)
            P.quad(pts[k], pts[k] + d0, pts[k+1] + d1, pts[k+1], edges=False)

# ---------------------------------------------------------------- rotations
def qaxis(ax, ang):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax)
    s = math.sin(ang/2)
    return np.array([ax[0]*s, ax[1]*s, ax[2]*s, math.cos(ang/2)])
def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2,
                     w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2])
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
TAU = 2 * math.pi

def accents(t, period, seed):
    """Deterministic speech-like accent curve in [0, 1]: a few decaying bumps per period."""
    rng = np.random.default_rng(seed)
    onsets = np.sort(rng.uniform(0, period, 5)); peaks = rng.uniform(0.4, 1.0, 5)
    tt = t % period; y = 0.0
    for o, p in zip(onsets, peaks):
        d = tt - o
        if d >= 0: y = max(y, p*math.exp(-d/0.12)*(1 - math.exp(-d/0.02)))
    return y

# ---------------------------------------------------------------- standard clips
def standard_clips(style=None):
    """Seven clips shared by every figure. style scales amplitudes: step, sway, spin, rise, lift."""
    st = {"step": 0.45, "knee": 0.9, "sway": 0.0, "bob": 0.03, "spin_rev": 4.0, "dip": 0.12,
          "rise": 2.5, "turn": 1.4, "marsch_interp": "STEP", "seed": 7}
    st.update(style or {})

    def atem(t):
        ph = TAU * t / 4
        return {("chest", "r"): qaxis(X, 0.05*math.sin(ph)), ("head", "r"): qaxis(X, -0.04*math.sin(ph + 0.6)),
                ("hips", "t"): np.array([0, 0.012*math.sin(ph), 0]), ("skirt", "r"): qaxis(Y, TAU*t/4),
                ("shoulder_L", "r"): qaxis(Z, 0.08 + 0.03*math.sin(ph)), ("shoulder_R", "r"): qaxis(Z, -0.08 - 0.03*math.sin(ph))}

    def marsch(t):
        ph = TAU * t; sw = st["step"]*math.sin(ph)
        kL = st["knee"]*max(0.0, math.sin(ph + 1.5*math.pi)); kR = st["knee"]*max(0.0, math.sin(ph + math.pi/2))
        return {("thigh_L", "r"): qaxis(X, -sw), ("thigh_R", "r"): qaxis(X, sw),
                ("knee_L", "r"): qaxis(X, kL), ("knee_R", "r"): qaxis(X, kR),
                ("shoulder_L", "r"): qaxis(X, 0.5*sw), ("shoulder_R", "r"): qaxis(X, -0.5*sw),
                ("elbow_L", "r"): qaxis(X, -0.5), ("elbow_R", "r"): qaxis(X, -0.5),
                ("hips", "t"): np.array([0, -st["bob"]*abs(math.cos(ph)), 0]),
                ("spine", "r"): qaxis(Z, st["sway"]*math.sin(ph)),
                ("skirt", "r"): qaxis(Y, 0.25*math.sin(ph)), ("head", "r"): qaxis(Z, -0.5*st["sway"]*math.sin(ph))}

    KR = 8.0
    def kreisel(t):
        rev = st["spin_rev"]/(2*KR) * t * t; u = min(1.0, t/KR); abd = 1.35*math.sin(math.pi/2*u)
        return {("skirt", "r"): qaxis(Y, TAU*rev), ("root", "r"): qaxis(Y, TAU*u*u),
                ("shoulder_L", "r"): qaxis(Z, abd), ("shoulder_R", "r"): qaxis(Z, -abd),
                ("elbow_L", "r"): qaxis(Z, 0.2*u), ("elbow_R", "r"): qaxis(Z, -0.2*u),
                ("hips", "t"): np.array([0, -st["dip"]*math.sin(math.pi*u), 0]),
                ("knee_L", "r"): qaxis(X, 0.35*math.sin(math.pi*u)), ("knee_R", "r"): qaxis(X, 0.35*math.sin(math.pi*u)),
                ("thigh_L", "r"): qaxis(X, -0.25*math.sin(math.pi*u)), ("thigh_R", "r"): qaxis(X, -0.25*math.sin(math.pi*u))}

    def geste(t):
        u = 0.5 - 0.5*math.cos(TAU*t/6)
        return {("shoulder_L", "r"): qaxis(Z, st["rise"]*u), ("shoulder_R", "r"): qaxis(Z, -st["rise"]*u),
                ("elbow_L", "r"): qaxis(X, -1.6*math.sin(math.pi*u)), ("elbow_R", "r"): qaxis(X, -0.8*u),
                ("head", "r"): qaxis(X, -0.45*u), ("chest", "r"): qaxis(X, -0.15*u),
                ("spine", "r"): qaxis(Y, 0.4*math.sin(TAU*t/6)), ("neck", "r"): qaxis(Z, 0.2*math.sin(TAU*t/3))}

    def kopf(t):
        ph = TAU * t / 2
        return {("head", "r"): qmul(qaxis(Y, 0.42*math.sin(ph)), qaxis(X, 0.22*math.sin(2*ph))),
                ("neck", "r"): qaxis(Z, 0.08*math.sin(ph)), ("chest", "r"): qaxis(Y, -0.06*math.sin(ph)),
                ("shoulder_L", "r"): qaxis(Z, 0.12 + 0.05*math.sin(2*ph)),
                ("shoulder_R", "r"): qaxis(Z, -0.12 - 0.05*math.sin(2*ph)), ("skirt", "r"): qaxis(Y, 0.3*math.sin(ph))}

    def sprechen(t):  # 4 s loop: syllabic head accents, one hand marks the stresses
        a = accents(t, 4.0, st["seed"]); b = accents(t + 0.05, 4.0, st["seed"] + 1)
        return {("head", "r"): qmul(qaxis(X, 0.12*a - 0.03), qaxis(Y, 0.10*math.sin(TAU*t/4))),
                ("neck", "r"): qaxis(X, 0.05*a), ("chest", "r"): qaxis(X, -0.03*b),
                ("shoulder_R", "r"): qaxis(X, -0.35 - 0.25*b), ("elbow_R", "r"): qaxis(X, -1.1 - 0.3*a),
                ("wrist_R", "r"): qaxis(Z, 0.4*b), ("shoulder_L", "r"): qaxis(Z, 0.1)}

    def wenden(t):  # 4 s: turn a quarter-plus to the left, hold, return
        u = 0.5 - 0.5*math.cos(TAU*t/4)
        return {("root", "r"): qaxis(Y, st["turn"]*u), ("head", "r"): qaxis(Y, 0.3*u),
                ("chest", "r"): qaxis(Y, 0.1*math.sin(TAU*t/4)),
                ("thigh_L", "r"): qaxis(X, -0.2*math.sin(TAU*t/2)), ("thigh_R", "r"): qaxis(X, 0.2*math.sin(TAU*t/2))}

    return [("atem", 4.0, 30, atem, "LINEAR"), ("marsch", 1.0, 8 if st["marsch_interp"] == "STEP" else 30, marsch, st["marsch_interp"]),
            ("kreisel", KR, 60, kreisel, "LINEAR"), ("geste", 6.0, 30, geste, "LINEAR"),
            ("kopf", 2.0, 30, kopf, "LINEAR"), ("sprechen", 4.0, 30, sprechen, "LINEAR"), ("wenden", 4.0, 30, wenden, "LINEAR")]

# ---------------------------------------------------------------- assembly
def build(fid, positions, parts, syn, real, clips, title, lineage, colors, out_dir="."):
    """positions: joint -> global bind position. parts: joint -> Part. Returns glb bytes length."""
    GP = {n: np.array(positions[n], float) for n in JOINTS}
    JI = {n: i for i, n in enumerate(JOINTS)}
    blob = bytearray(); views, accessors = [], []
    def add(arr, comp, typ, target=None, minmax=False):
        arr = np.ascontiguousarray(arr)
        while len(blob) % 4: blob.append(0)
        off = len(blob); data = arr.tobytes(); blob.extend(data)
        v = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target: v["target"] = target
        views.append(v)
        acc = {"bufferView": len(views)-1, "componentType": comp, "count": int(arr.shape[0]), "type": typ}
        if minmax:
            a2 = arr.reshape(arr.shape[0], -1)
            acc["min"] = [float(x) for x in a2.min(0)]; acc["max"] = [float(x) for x in a2.max(0)]
        accessors.append(acc); return len(accessors) - 1
    F32, U8 = 5126, 5121
    pos, nrm, jnt, wgt = [], [], [], []
    for n in JOINTS:
        for t in parts[n].tris:
            nv = np.cross(t[1]-t[0], t[2]-t[0]); L = np.linalg.norm(nv)
            if L < 1e-12: continue
            nv /= L
            for p in t: pos.append(p); nrm.append(nv); jnt.append([JI[n], 0, 0, 0]); wgt.append([1, 0, 0, 0])
    pos = np.array(pos, np.float32)
    body_prim = {"attributes": {"POSITION": add(pos, F32, "VEC3", 34962, True), "NORMAL": add(np.array(nrm, np.float32), F32, "VEC3", 34962),
                                "JOINTS_0": add(np.array(jnt, np.uint8), U8, "VEC4", 34962), "WEIGHTS_0": add(np.array(wgt, np.float32), F32, "VEC4", 34962)},
                 "material": 0, "mode": 4}
    ibm = np.zeros((len(JOINTS), 16), np.float32)
    for i, n in enumerate(JOINTS):
        M = np.eye(4); M[:3, 3] = -GP[n]; ibm[i] = M.T.reshape(-1)
    ibm_acc = add(ibm, F32, "MAT4")
    meshes = [{"name": "body", "primitives": [body_prim]}]; wire_mesh = {}
    for n in JOINTS:
        E = parts[n].edges
        if not E: continue
        P = (np.array(E).reshape(-1, 3) - GP[n]).astype(np.float32)
        meshes.append({"name": f"wire.{n}", "primitives": [{"attributes": {"POSITION": add(P, F32, "VEC3", 34962, True)}, "material": 1, "mode": 1}]})
        wire_mesh[n] = len(meshes) - 1
    nodes, node_of = [], {}
    for n in JOINTS:
        t = GP[n] - (GP[PARENTS[n]] if PARENTS[n] else 0)
        ex = dict(syn[n]); 
        if n in real: ex["real"] = real[n]
        nodes.append({"name": n, "translation": [float(x) for x in t], "extras": {"syno": ex}}); node_of[n] = len(nodes) - 1
    for n in JOINTS:
        if n in wire_mesh:
            nodes.append({"name": f"wire.{n}", "mesh": wire_mesh[n]}); nodes[node_of[n]].setdefault("children", []).append(len(nodes) - 1)
    for n in JOINTS:
        if PARENTS[n]: nodes[node_of[PARENTS[n]]].setdefault("children", []).insert(0, node_of[n])
    nodes.append({"name": "body", "mesh": 0, "skin": 0}); body_node = len(nodes) - 1
    skin = {"name": f"{fid}.rig", "joints": [node_of[n] for n in JOINTS], "inverseBindMatrices": ibm_acc, "skeleton": node_of["root"]}
    animations = []
    for name, dur, fps, fn, interp in clips:
        T = np.arange(0, dur + 1e-9, 1.0/fps).astype(np.float32)
        samples = [fn(float(t)) for t in T]
        keys = sorted({k for s in samples for k in s.keys()})
        tacc = add(T, F32, "SCALAR", minmax=True); samplers, channels = [], []
        for j, kind in keys:
            if kind == "r":
                vals = [samples[i].get((j, "r"), np.array([0, 0, 0, 1.0])) for i in range(len(T))]
                for i in range(1, len(vals)):
                    if np.dot(vals[i], vals[i-1]) < 0: vals[i] = -vals[i]
                out = add(np.array(vals, np.float32), F32, "VEC4"); path = "rotation"
            else:
                base = GP[j] - (GP[PARENTS[j]] if PARENTS[j] else 0)
                out = add(np.array([base + samples[i].get((j, "t"), np.zeros(3)) for i in range(len(T))], np.float32), F32, "VEC3"); path = "translation"
            samplers.append({"input": tacc, "output": out, "interpolation": interp})
            channels.append({"sampler": len(samplers)-1, "target": {"node": node_of[j], "path": path}})
        animations.append({"name": name, "samplers": samplers, "channels": channels})
    for a in animations:
        if a["name"] == "marsch":
            a["extras"] = {"syno": {"events": [{"t": 0.0, "event": "step_L"}, {"t": 0.5, "event": "step_R"}], "tempo": 120}}
    body_c, wire_c = colors
    gltf = {"asset": {"version": "2.0", "generator": "syno/figur builder 0.2",
                      "extras": {"title": title, "units": "metre", "up": "+Y", "front": "+Z", "lineage": lineage}},
            "scene": 0, "scenes": [{"name": fid, "nodes": [node_of["root"], body_node], "extras": {"syno": {"id": fid, "schema": "syno.rig/0", "clips": [a["name"] for a in animations]}}}],
            "nodes": nodes, "meshes": meshes, "skins": [skin], "animations": animations,
            "materials": [{"name": "body", "pbrMetallicRoughness": {"baseColorFactor": body_c, "metallicFactor": 0, "roughnessFactor": 0.9}},
                          {"name": "wire", "pbrMetallicRoughness": {"baseColorFactor": wire_c, "metallicFactor": 0, "roughnessFactor": 1},
                           "extensions": {"KHR_materials_unlit": {}}}],
            "extensionsUsed": ["KHR_materials_unlit"], "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": 0}]}
    while len(blob) % 4: blob.append(0)
    gltf["buffers"][0]["byteLength"] = len(blob)
    js = json.dumps(gltf, separators=(",", ":")).encode()
    while len(js) % 4: js += b" "
    glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
    glb += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
    open(f"{out_dir}/{fid}.glb", "wb").write(glb)
    json.dump({"id": fid, "joints": {n: syn[n] | ({"real": real[n]} if n in real else {}) for n in JOINTS},
               "clips": [a["name"] for a in animations]}, open(f"{out_dir}/{fid}.mapping.json", "w"), indent=1)
    return len(glb), len(pos)
