"""
Two more figures for SYNO WORLD, siblings of kunstfigur01 (same joints, same clip set).

spiralfigur01   after Schlemmer's spiral figure (Triadisches Ballett, 1922): tall, conical,
                a spiral skirt. Sound law: the spiral as a Shepard–Risset glissando.
scheibenfigur01 after the disc dancer (Scheibentänzer, Triadisches Ballett): short and wide,
                a body of discs. Sound law: discs as struck gongs (k modal bodies).

python3 build_figuren.py  (writes <id>.glb and <id>.mapping.json here)
"""
import numpy as np
from figur import (JOINTS, Part, frustum, sphere, box, disc, torus, helix, standard_clips, build)

def skeleton(sy=1.0, sx=1.0, hip=0.95):
    base = {"root": (0, 0, 0), "hips": (0, hip, 0), "skirt": (0, hip - 0.05, 0), "spine": (0, hip + 0.15, 0),
            "chest": (0, hip + 0.37, 0), "neck": (0, hip + 0.61, 0), "head": (0, hip + 0.73, 0),
            "shoulder_L": (0.24, hip + 0.55, 0), "elbow_L": (0.26, hip + 0.25, 0), "wrist_L": (0.27, hip - 0.02, 0),
            "thigh_L": (0.11, hip - 0.03, 0), "knee_L": (0.11, hip * 0.53, 0), "ankle_L": (0.11, 0.08, 0)}
    for s in ("shoulder", "elbow", "wrist", "thigh", "knee", "ankle"):
        x, y, z = base[f"{s}_L"]; base[f"{s}_R"] = (-x, y, z)
    return {n: np.array([p[0]*sx, p[1]*sy if n not in ("root",) else 0, p[2]], float) for n, p in base.items()}

def mapping(law_overrides):
    syn = {n: {"law": "gliederpuppe", "source": "rotation", "target": "none"} for n in JOINTS}
    syn["root"] = {"law": "wandelnde_architektur", "source": "translation.xz", "target": "world.position", "map": "identity",
                   "note": "locomotion is delegated to path[] in x[]"}
    syn["head"] = {"law": "entmaterialisierung", "source": "rotation.quaternion", "target": "listener.orientation", "map": "identity"}
    syn["ankle_L"] = {"law": "technischer_organismus", "source": "contact", "threshold_y": 0.09, "target": "trigger", "event": "step_L"}
    syn["ankle_R"] = {"law": "technischer_organismus", "source": "contact", "threshold_y": 0.09, "target": "trigger", "event": "step_R"}
    syn["elbow_L"] = {"law": "gliederpuppe", "source": "flexion", "range": [0, 2.2], "target": "fm.index", "map": "linear", "out": [0, 8]}
    syn["hips"] = {"law": "gliederpuppe", "source": "translation.y", "range": [-0.25, 0], "target": "voice.transpose", "map": "linear", "out": [-12, 0], "unit": "st"}
    syn.update(law_overrides); return syn

# ---------------------------------------------------------------- spiralfigur01
def spiral():
    g = skeleton(sy=1.08, sx=0.85, hip=0.95); P = {n: Part() for n in JOINTS}
    hy = g["hips"][1]
    sphere(P["hips"], g["hips"], 0.07, nlat=4, nlon=8)
    helix(P["skirt"], (0, 0.18, 0), (0, 1, 0), 0.46, 0.10, hy - 0.25, turns=7, n=168, tube=0.018)   # spiral skirt, wide at the floor
    frustum(P["skirt"], (0, hy - 0.06, 0), (0, 0.20, 0), 0.02, 0.02, n=6)                             # axis
    frustum(P["spine"], g["spine"], g["chest"], 0.05, 0.07, n=8)
    frustum(P["chest"], g["chest"] + np.array([0, -0.08, 0]), g["neck"] + np.array([0, -0.02, 0]), 0.07, 0.21, n=12)  # inverted cone
    helix(P["chest"], g["chest"] + np.array([0, -0.06, 0]), (0, 1, 0), 0.09, 0.23, 0.30, turns=3, n=72)
    frustum(P["neck"], g["neck"], g["head"], 0.03, 0.03, n=6)
    hc = g["head"] + np.array([0, 0.10, 0])
    sphere(P["head"], hc, 0.09, nlat=6, nlon=10)
    frustum(P["head"], hc + np.array([0, 0.06, 0]), hc + np.array([0, 0.42, 0]), 0.07, 0.0, n=10)    # spire
    frustum(P["head"], hc + np.array([0, 0, 0.08]), hc + np.array([0, 0, 0.20]), 0.035, 0.0, n=6)  # listening vector
    for s, sgn in (("L", 1), ("R", -1)):
        sh, el, wr = g[f"shoulder_{s}"], g[f"elbow_{s}"], g[f"wrist_{s}"]
        sphere(P[f"shoulder_{s}"], sh, 0.05, nlat=4, nlon=8)
        frustum(P[f"shoulder_{s}"], sh, el, 0.05, 0.03, n=8)
        frustum(P[f"elbow_{s}"], el, wr, 0.03, 0.012, n=8)
        helix(P[f"wrist_{s}"], wr + np.array([0, -0.06, 0]), (sgn, 0, 0), 0.0, 0.09, 0.02, turns=4, n=64)  # hand spiral
        th, kn, an = g[f"thigh_{s}"], g[f"knee_{s}"], g[f"ankle_{s}"]
        frustum(P[f"thigh_{s}"], th, kn, 0.035, 0.03, n=6)
        frustum(P[f"knee_{s}"], kn, an, 0.03, 0.015, n=6)
        frustum(P[f"ankle_{s}"], an, (an[0], 0.0, 0.10), 0.03, 0.0, n=6)
    syn = mapping({
        "skirt": {"law": "technischer_organismus", "source": "rotation.y.velocity", "range": [0, 37.7], "unit_in": "rad/s",
                  "target": "shepard.rate", "map": "linear", "out": [0, 1.5], "unit": "oct/s",
                  "note": "seven turns of the spiral are seven octaves of a Shepard–Risset glissando: spinning faster climbs without arriving"},
        "chest": {"law": "wandelnde_architektur", "source": "rotation.x", "range": [-0.4, 0.4], "target": "room.reverb", "map": "linear", "out": [0.1, 0.9]},
        "wrist_L": {"law": "entmaterialisierung", "source": "world.distance(wrist_L,wrist_R)", "range": [0.2, 1.8], "target": "interval", "map": "linear", "out": [0, 24], "unit": "st"},
        "wrist_R": {"law": "entmaterialisierung", "source": "world.position.y", "range": [0.6, 2.5], "target": "emitter_R.cutoff", "map": "exp", "out": [200, 8000], "unit": "Hz"},
    })
    real = {"skirt": "wire or acrylic helix on a bearing; IMU gyro on the axis", "head": "conical helmet, binaural mics at ears"}
    clips = standard_clips({"step": 0.25, "knee": 0.4, "bob": 0.01, "marsch_interp": "LINEAR", "spin_rev": 6.0, "dip": 0.05, "rise": 2.8, "turn": 1.6, "seed": 11})
    return build("spiralfigur01", g, P, syn, real, clips, "spiralfigur01",
                 "after Schlemmer, Triadisches Ballett (1922), spiral figure", ([0.05, 0.06, 0.10, 1], [0.95, 0.82, 0.52, 1]))

# ---------------------------------------------------------------- scheibenfigur01
def scheibe():
    g = skeleton(sy=0.86, sx=1.35, hip=0.95); P = {n: Part() for n in JOINTS}
    hy = g["hips"][1]
    disc(P["hips"], g["hips"], (0, 1, 0), 0.26, n=28, thick=0.03, spokes=8)
    disc(P["skirt"], (0, hy - 0.08, 0), (0, 1, 0), 0.40, n=32, thick=0.02, holes=19)
    disc(P["skirt"], (0, hy - 0.16, 0), (0, 1, 0), 0.31, n=28, thick=0.02, holes=13)
    frustum(P["spine"], g["spine"], g["chest"], 0.06, 0.06, n=8)
    disc(P["chest"], g["chest"] + np.array([0, 0.02, 0]), (0, 0, 1), 0.28, n=36, thick=0.04, spokes=16)  # the big gong
    torus(P["chest"], g["chest"] + np.array([0, 0.02, 0]), (0, 0, 1), 0.28, 0.012, n=36)
    frustum(P["neck"], g["neck"], g["head"], 0.035, 0.035, n=6)
    hc = g["head"] + np.array([0, 0.22, 0])
    frustum(P["head"], g["head"], hc - np.array([0, 0.17, 0]), 0.035, 0.035, n=6)
    disc(P["head"], hc, (0, 0, 1), 0.17, n=28, thick=0.03, spokes=6)                                   # face disc
    sphere(P["head"], hc + np.array([0, 0, 0.03]), 0.05, nlat=4, nlon=8)
    for s, sgn in (("L", 1), ("R", -1)):
        sh, el, wr = g[f"shoulder_{s}"], g[f"elbow_{s}"], g[f"wrist_{s}"]
        disc(P[f"shoulder_{s}"], sh, (sgn, 0, 0), 0.08, n=16, thick=0.03)
        frustum(P[f"shoulder_{s}"], sh, el, 0.04, 0.04, n=8)
        frustum(P[f"elbow_{s}"], el, wr, 0.04, 0.03, n=8)
        disc(P[f"wrist_{s}"], wr + np.array([0, -0.08, 0]), (sgn, 0, 0), 0.15, n=24, thick=0.015, spokes=8)  # cymbal hands
        th, kn, an = g[f"thigh_{s}"], g[f"knee_{s}"], g[f"ankle_{s}"]
        frustum(P[f"thigh_{s}"], th, kn, 0.08, 0.07, n=10)
        disc(P[f"knee_{s}"], kn, (sgn, 0, 0), 0.07, n=16, thick=0.03)
        frustum(P[f"knee_{s}"], kn, an, 0.07, 0.05, n=10)
        disc(P[f"ankle_{s}"], (an[0], 0.02, 0.03), (0, 1, 0), 0.12, n=20, thick=0.03)
    syn = mapping({
        "chest": {"law": "wandelnde_architektur", "source": "rotation.y", "range": [-1.6, 1.6], "target": "gong.strike", "map": "abs_trigger",
                  "note": "the chest disc is a struck body: a turn past ±0.8 rad strikes k<f0>,<modes>; facing the listener opens the brightness"},
        "skirt": {"law": "technischer_organismus", "source": "rotation.y.velocity", "range": [0, 15.7], "unit_in": "rad/s",
                  "target": "siren.partials", "map": "siren", "holes": [19, 13], "formula": "f_k = n_k * omega / (2*pi)",
                  "note": "two discs, 19/13 holes: an inharmonic pair, the disc dancer's own interval"},
        "wrist_L": {"law": "entmaterialisierung", "source": "world.distance(wrist_L,wrist_R)", "range": [0.1, 1.6], "target": "cymbal.choke", "map": "linear", "out": [1, 0],
                    "note": "the two cymbal hands closing damp the ring"},
        "wrist_R": {"law": "entmaterialisierung", "source": "world.position.y", "range": [0.5, 2.0], "target": "emitter_R.cutoff", "map": "exp", "out": [200, 8000], "unit": "Hz"},
    })
    real = {"chest": "suspended steel or brass disc, contact mic; IMU on the harness", "wrist_L": "hand cymbal with FSR grip", "wrist_R": "hand cymbal with FSR grip",
            "skirt": "two perforated discs on a bearing (Seebeck siren)"}
    clips = standard_clips({"step": 0.25, "knee": 0.5, "sway": 0.12, "bob": 0.05, "spin_rev": 2.5, "dip": 0.06, "rise": 2.0, "turn": 1.2, "seed": 23})
    return build("scheibenfigur01", g, P, syn, real, clips, "scheibenfigur01",
                 "after Schlemmer, Triadisches Ballett (1922), disc dancer", ([0.12, 0.05, 0.05, 1], [0.86, 0.92, 0.95, 1]))

if __name__ == "__main__":
    for fn in (spiral, scheibe):
        size, verts = fn(); print(fn.__name__, "glb bytes", size, "verts", verts)
