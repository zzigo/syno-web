"""Waveset prototype for the proposed syNo operator W.

Offline reference implementation (numpy only). It is not part of the browser
engine: it fixes the meaning of each W operation so that a future AudioWorklet
implementation can be tested against it. Definitions follow de Campo,
"Microsound", in Wilson, Cottle & Collins (eds.), The SuperCollider Book
(MIT Press, 2011), pp. 491-503, and Wishart's transforms (ibid., table 16.1).

A waveset is the segment between two successive ascending zero crossings
(from one zero crossing to the third, counting both directions).
"""
import json, struct, subprocess
import numpy as np

SR = 48000

# ---------------------------------------------------------------- input/output
def load(path, sr=SR):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def save(path, y, sr=SR, peak=0.89):
    y = np.asarray(y, dtype=np.float64)
    m = np.max(np.abs(y)) if len(y) else 0
    if m > 0:
        y = y / m * peak
    data = y.astype('<f4').tobytes()
    header = (b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVE' + b'fmt ' +
              struct.pack('<IHHIIHH', 16, 3, 1, sr, sr * 4, 4, 32) + b'data' + struct.pack('<I', len(data)))
    with open(path, 'wb') as f:
        f.write(header + data)
    return len(y) / sr

# ---------------------------------------------------------------- analysis
def analyse(x):
    """Split x into wavesets. Concatenating the result restores x exactly."""
    zc = np.where((x[:-1] < 0) & (x[1:] >= 0))[0] + 1
    cuts = np.concatenate([[0], zc, [len(x)]]).astype(int)
    return [x[a:b].copy() for a, b in zip(cuts[:-1], cuts[1:]) if b > a]

def concat(ws):
    return np.concatenate(ws) if ws else np.zeros(0)

def genes(ws, D):
    return [ws[i:i + D] for i in range(0, len(ws), D)]

def flat(gs):
    return [w for g in gs for w in g]

def resample(w, n):
    n = max(1, int(round(n)))
    if len(w) < 2:
        return np.zeros(n)
    return np.interp(np.linspace(0, len(w) - 1, n), np.arange(len(w)), w)

def peak(w):
    return float(np.max(np.abs(w))) if len(w) else 0.0

# ---------------------------------------------------------------- mutations
# Every operation takes and returns a list of wavesets. D = wavesets per gene.
def stretch(ws, n, D=1):            # W(...)n      tandem duplication
    return flat([g * n for g in genes(ws, D)])

def omit(ws, p, D=1, rng=None):     # W(...)~?k    deletion (silence, time kept)
    rng = rng or np.random.default_rng(0)
    return flat([[np.zeros(len(w)) for w in g] if rng.random() < p else g for g in genes(ws, D)])

def reverse(ws, D=1):               # W<(...)      inversion of each gene in time
    out = []
    for g in genes(ws, D):
        out.append(concat(g)[::-1].copy())
    return out

def inside_out(ws):                 # W-(...)      each half-cycle turned inside out
    out = []
    for w in ws:
        y = w.copy()
        neg = np.where(np.diff(np.signbit(y).astype(int)) != 0)[0] + 1
        for a, b in zip(np.concatenate([[0], neg]), np.concatenate([neg, [len(y)]])):
            h = y[a:b]
            A = np.max(np.abs(h)) if len(h) else 0
            y[a:b] = np.sign(h) * (A - np.abs(h))
        out.append(y)
    return out

def shuffle(ws, D=1, rng=None, span=2):  # W?(...)  translocation of neighbouring genes
    rng = rng or np.random.default_rng(0)
    gs = genes(ws, D)
    for i in range(0, len(gs) - span + 1, span):
        part = gs[i:i + span]
        rng.shuffle(part)
        gs[i:i + span] = part
    return flat(gs)

SHAPES = {
    's': lambda n: np.sin(2 * np.pi * np.arange(n) / n),
    't': lambda n: 1 - 4 * np.abs(((np.arange(n) / n) + 0.25) % 1 - 0.5),
    'a': lambda n: 2 * (np.arange(n) / n) - 1,
    'q': lambda n: np.where(np.arange(n) < n / 2, 1.0, -1.0),
}

def substitute(ws, shape='s'):      # W(...):s     point mutation: form replaced, timing kept
    return [SHAPES[shape](len(w)) * peak(w) for w in ws]

def transfer(ws, other):            # W(a):W(b)    chimera: timing of a, forms of b
    return [resample(other[i % len(other)], len(w)) * (peak(w) / (peak(other[i % len(other)]) or 1))
            for i, w in enumerate(ws)]

def interleave(ws, other, D=1):     # W(a b)       sexual recombination
    ga, gb = genes(ws, D), genes(other, D)
    out = []
    for i in range(max(len(ga), len(gb))):
        if i < len(ga): out += ga[i]
        if i < len(gb): out += gb[i]
    return out

def harmonic(ws, rates=(1, 2, 3)):  # W(...)[1 2 3]  polyploidy
    out = []
    for w in ws:
        y = np.zeros(len(w))
        for k in rates:
            seg = resample(w, len(w) / k)
            y += np.resize(np.tile(seg, int(np.ceil(k)) + 1), len(w)) / k
        out.append(y)
    return out

def shrink(ws, n, D=1):             # W(...)/n     selection, keep one gene in n
    return flat(genes(ws, D)[::n])

def envelope(ws, D=1):              # W(...)e      expression: a window per gene
    out = []
    for g in genes(ws, D):
        y = concat(g)
        out.append(y * np.hanning(len(y)) if len(y) > 2 else y)
    return out

def interp_stretch(ws, n):          # W(...)n>     gradual mutation between neighbours
    out = []
    for a, b in zip(ws[:-1], ws[1:]):
        for j in range(n):
            u = j / n
            L = len(a) + (len(b) - len(a)) * u
            out.append((1 - u) * resample(a, L) + u * resample(b, L))
    return out + ws[-1:]

def distort(ws, p):                 # W(...)k      environmental pressure (power law)
    return [np.sign(w) * (np.abs(w) / (peak(w) or 1)) ** p * peak(w) for w in ws]

def average(ws, pct, D=4):          # W(...)%pct   regression to the gene mean
    u = pct / 100.0
    out = []
    for g in genes(ws, D):
        L = np.mean([len(w) for w in g])
        mean = np.mean([resample(w, L) for w in g], axis=0)
        for w in g:
            shape = (1 - u) * resample(w, L) + u * mean
            out.append(resample(shape, len(w) + (L - len(w)) * u))
    return out

def transpose(ws, ratio):           # playback-rate change per waveset (pitch and time)
    return [resample(w, len(w) / ratio) for w in ws]

def scale_hz(cents, root=110.0, period=1200.0, lo=20.0, hi=20000.0):
    steps = [c for c in cents if c < period]
    out, k = [], -8
    while True:
        base = root * 2 ** (k * period / 1200)
        if base > hi: break
        out += [base * 2 ** (c / 1200) for c in steps]
        k += 1
    return np.array(sorted(f for f in out if lo <= f <= hi))

TUNINGS = {  # copied from src/core/tuning.ts presets
    'PEL': [0, 120, 270, 540, 670, 785, 950],
    'SLD': [0, 240, 480, 720, 960],
    'DOR': [0, 200, 300, 500, 700, 900, 1000],
}

def tune(ws, name='PEL', root=110.0):  # W(...)uPEL  each period snapped to the tuning
    grid = scale_hz(TUNINGS[name], root)
    out = []
    for w in ws:
        f = SR / max(1, len(w))
        g = grid[np.argmin(np.abs(np.log(grid / f)))]
        out.append(resample(w, SR / g))
    return out

# ---------------------------------------------------------------- evolution
POOL = ['stretch', 'omit', 'reverse', 'inside_out', 'substitute', 'distort', 'average']

def mutate_gene(g, op, rng):
    if op == 'stretch':    return g * 2
    if op == 'omit':       return [np.zeros(len(w)) for w in g]
    if op == 'reverse':    return [concat(g)[::-1].copy()]
    if op == 'inside_out': return inside_out(g)
    if op == 'substitute': return substitute(g, rng.choice(list(SHAPES)))
    if op == 'distort':    return distort(g, rng.uniform(0.3, 3.0))
    if op == 'average':    return average(g, 100, D=len(g))
    return g

def evolve(genome, N=8, U=0.2, D=4, written=None, seed=3181, max_seconds=12.0):
    """W N U D: written operations always apply; each gene mutates with probability U.
    The output of each generation is re-analysed and becomes the next genome."""
    rng = np.random.default_rng(seed)
    ws, lineage = genome, []
    for gen in range(N):
        if written:
            ws = written(ws, rng)
        gs = genes(ws, D)
        gs = [mutate_gene(g, rng.choice(POOL), rng) if rng.random() < U else g for g in gs]
        y = concat(flat(gs))[: int(max_seconds * SR)]
        lineage.append(y)
        ws = analyse(y)
    return lineage

def describe(ws):
    lens = np.array([len(w) for w in ws])
    return {'wavesets': int(len(ws)), 'seconds': round(float(lens.sum() / SR), 4),
            'mean_waveset_ms': round(float(lens.mean() / SR * 1000), 4) if len(ws) else 0}
