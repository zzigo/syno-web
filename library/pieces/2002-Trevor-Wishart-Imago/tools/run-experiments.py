"""Render the Imago 2002 waveset experiments.

usage: python3 run-experiments.py <genome.wav> <output-dir>
Writes one WAV per experiment and manifest.json. Each entry records the
proposed syNo notation (not executable yet) and the prototype call that
realises it. Seeds are fixed, so the renders are reproducible.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import wavesets as W

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
x = W.load(src)
G = W.analyse(x)
rng = lambda s=3181: np.random.default_rng(s)
SR = W.SR

def layers(parts, offsets):
    n = max(int(o * SR) + len(p) for p, o in zip(parts, offsets))
    y = np.zeros(n)
    for p, o in zip(parts, offsets):
        a = int(o * SR); y[a:a + len(p)] += p
    return y

def resonate(y, centres, q=12.0):
    """Two-pole resonators summed; centres = list of (start_hz, end_hz)."""
    out = np.zeros_like(y)
    n = len(y)
    for f0, f1 in centres:
        f = np.geomspace(f0, f1, n)
        r = np.exp(-np.pi * f / (q * SR))
        a1 = -2 * r * np.cos(2 * np.pi * f / SR); a2 = r * r
        z1 = z2 = 0.0; o = np.zeros(n)
        for i in range(n):
            v = y[i] - a1[i] * z1 - a2[i] * z2
            o[i] = v; z2, z1 = z1, v
        out += o * (1 - r)
    return out

E = []
def exp(eid, title, notation, y, note):
    path = os.path.join(out, f'{eid}.wav')
    dur = W.save(path, y)
    E.append({'id': eid, 'title': title, 'proposed_notation': notation, 'seconds': round(dur, 3), 'note': note})

c = W.concat
exp('E01-identity', 'Genome intact', "W(glass)", c(G), 'Analysis and resynthesis are exact (identity test).')
exp('E02-tandem-x8', 'Tandem duplication', "W(glass)8", c(W.stretch(G, 8)), 'Each waveset repeated 8 times: pitch beads, 1.6 s.')
exp('E03-tandem-genes', 'Duplication of genes D=12', "W3D(glass)8", c(W.stretch(G, 8, D=12)), 'Groups of 12 wavesets repeated: grain loops instead of beads.')
exp('E04-deletion', 'Deletion 50 %', "W(glass)4~?5", c(W.omit(W.stretch(G, 4), 0.5, D=4, rng=rng())), 'Half of the genes silent, time kept.')
exp('E05-reversal', 'Reversal of genes', "W<(glass)4", c(W.stretch(W.reverse(G, D=8), 4)), 'Genes of 8 wavesets reversed, then stretched.')
exp('E06-inside-out', 'Inside-out half cycles', "W-(glass)4", c(W.stretch(W.inside_out(G), 4)), 'Interpretation of Wishart inversion: each half-cycle turned inside out.')
exp('E07-translocation', 'Shuffle of neighbouring genes', "W?(glass)4", c(W.stretch(W.shuffle(G, D=6, rng=rng(), span=4), 4)), 'Genes of 6 permuted within windows of 4.')
for shape in 'stq':
    exp(f'E08-substitute-{shape}', f'Substitution by {shape}', f"W(glass):{shape}6", c(W.stretch(W.substitute(G, shape), 6)), 'Form replaced, zero-crossing rhythm and amplitude kept (de Campo, p. 493).')
exp('E09-polyploidy', 'Harmonic distortion 1 2 3', "W(glass)[1 2 3]6", c(W.stretch(W.harmonic(G, (1, 2, 3)), 6)), 'Copies at 2x and 3x speed summed inside every waveset.')
exp('E10-selection', 'Keep one gene in three', "W(glass)/3", c(W.stretch(W.shrink(G, 3, D=4), 12)), 'Bottleneck: a third of the genome survives, stretched x12.')
for pct in (50, 100):
    exp(f'E11-average-{pct}', f'Regression to the mean {pct} %', f"W(glass)%{pct}6", c(W.stretch(W.average(G, pct, D=8), 6)), 'Lengths and shapes pulled to the gene mean (D=8).')
exp('E12-pressure', 'Power distortion', "W(glass)k3", c(W.stretch(W.distort(G, 0.3), 6)), 'Exponent 0.3: the waveform is squared off, gaining partials.')
exp('E13-gradual', 'Interpolated stretching', "W(glass)12>", c(W.interp_stretch(G, 12)), 'Twelve crossfaded steps between neighbouring wavesets.')
for t in ('PEL', 'SLD'):
    exp(f'E14-tuned-{t}', f'Periods snapped to u{t}', f"W(glass)u{t}o110 8", c(W.stretch(W.tune(G, t, 110.0), 8)), 'Each waveset resampled to the nearest degree of the syNo preset.')

# --- sketches of the four allusions (Durham / UYMP descriptions of Imago)
bird = []
for k, ratio in enumerate([1.0, 1.25, 1.5, 1.8, 1.33]):
    g = W.transpose(W.shrink(G, 2, D=3), ratio)
    g = W.tune(g, 'DOR', 220.0)
    g = W.omit(W.stretch(g, 3, D=5), 0.45, D=5, rng=rng(k))
    bird.append(c(g))
exp('E20-sketch-birds', 'Sketch: birdsong', "W234(glass)/2o1.5 3uDOR~?4", layers(bird, [0, 0.31, 0.77, 1.12, 1.6]), 'Selection, upward transposition, Dorian snapping and dense deletion: chirps.')
sea = []
for k in range(8):
    g = W.shuffle(W.stretch(G, 10, D=20), D=10, rng=rng(10 + k), span=8)
    g = W.average(W.omit(g, 0.3, D=10, rng=rng(20 + k)), 80, D=10)
    sea.append(c(W.transpose(g, 0.5 + 0.08 * k)))
exp('E21-sketch-sea', 'Sketch: sea', "W456(glass)?%80~?3", layers(sea, [0.0, 0.4, 0.9, 1.5, 2.2, 2.6, 3.3, 3.9]), 'Shuffle, averaging and deletion in eight drifting layers: noise mass.')
vox = c(W.stretch(W.substitute(W.transpose(G, 0.12), 'a'), 2))
vox = resonate(vox, [(700, 300), (1200, 2300), (2600, 3000)], q=9.0)
exp('E22-sketch-voice', 'Sketch: voice', "W(glass)o0.12:a2 f:s0.2", vox, 'Saw substitution two octaves down; three moving resonators glide /a/ to /i/.')
gam = []
for k, ratio in enumerate([0.25, 0.5, 1.0]):
    g = W.tune(W.harmonic(W.transpose(G, ratio), (1, 2, 3)), 'PEL', 110.0)
    gam.append(c(W.stretch(W.distort(g, 1.6), 10, D=4)) * (0.6 if k == 2 else 1.0))
exp('E23-sketch-gamelan', 'Sketch: gamelan', "W345(glass)[1 2 3]uPEL k2", layers(gam, [0, 0.5, 1.25]), 'Polyploidy, pelog snapping and three registers: glass as metallophone.')

# --- lineage: N generations with mutation, the genome renewed from each output
lin = W.evolve(G, N=10, U=0.25, D=6, written=lambda ws, r: W.stretch(ws, 2, D=6), seed=3181, max_seconds=8.0)
gap = np.zeros(int(0.35 * SR))
exp('E30-lineage', 'Lineage: 10 generations', "W(10,0.25,6)(glass)2", np.concatenate([np.concatenate([g, gap]) for g in lin]),
    'Each generation doubles its genes and mutates a quarter of them at random; output becomes the next genome.')

json.dump({'genome': os.path.basename(src), 'genome_stats': W.describe(G), 'seed': 3181, 'experiments': E},
          open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
print(json.dumps(W.describe(G)))
for e in E: print(e['id'], e['seconds'])
