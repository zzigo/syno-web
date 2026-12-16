# Growth in three stages: pitch, timbre, perception

7 Dec 2026 · after *The SuperCollider Book → syNo: catálogo, carencias y mutaciones*
(6 Dec 2026). This document answers three questions in one pass: what growth
reaches today, whether YAMNet is worth using, and which new growth types and
`@` axis operators should exist. Everything said to be implemented here was
measured on the code today with `compile()` in Node; everything else is marked
as a proposal.

## 0. Decisions

1. **Three foci, not three modules.** `growth-pitch`, `growth-timbre` and
   `growth-perceptual` are three *delegations* that can coexist in one score.
   The interesting writing is the transition between them, and that transition
   can be notation.
2. **YAMNet: no** for the instrument (§4). Its ontology, time resolution,
   determinism and licence all fail the same test the event stream must pass.
   It survives only as an optional external check.
3. **The perceptual matrix must be written, not fitted.** syNo's advantage over
   a quality-diversity engine is that the map is visible in the score. A learned
   space would replace the hand of Arezzo with a hand drawn by AudioSet.
4. **First work, in this order:** axis letters `m w j t` and map modulation
   (**done, 7 Dec 2026**, §5); the node's morphology inside cloud and waveset
   bodies and the genealogy sources `$gen $born $energy $kin`
   (**done, 7 Dec 2026**, §6.1–6.2); heredity (`^`, **done 7 Dec 2026**, §6.3);
   then a measured descriptor space (§8). The turn is written as a fraction of
   the birth span, not a switch: `@pov>mfj,0.4,0.1`.

## 1. What growth reaches today

### 1.1 The map

`@` plus three letters routes the node's X, Y and Z to three parameters. The
alphabet is exactly `p o f v r h d i g _` (validated by
`/^[pofvrhdig_]{3}$/` in `src/core/parser.ts`); `_` ignores an axis and any
other letter is a compile error. The default is `@pov`.

| Letter | Target | Value from coordinate `c ∈ [−1,1]`, `u = (c+1)/2` | Clouds `M` | Wavesets `W` | Samples |
| --- | --- | --- | --- | --- | --- |
| `p` | pan | `c` | yes (output stage) | yes | yes |
| `o` | pitch | `f × 2^(c+1)` = ×1 … ×4, i.e. up to two octaves **up only** | **inert**: the grain body owns frequency | **inert** | inert unless an explicit frequency was written |
| `v` | intensity | `v × u` | yes | yes | yes |
| `f` | filter | `9u` | yes | yes | yes |
| `r` | reverb | `9u` | yes | yes | yes |
| `h` | chopper | `9u` | yes | yes | yes |
| `d` | delay | `0.001 × 8000^u` (1 ms … 8 s) | yes | yes | yes |
| `i` | FM index | `20u` | **inert** (the grain body owns its modulator) | **inert** | **inert** (a sampled carrier takes the vocoder, not FM) |
| `g` | generator family | `9u` | **inert** (tonal atoms only) | **inert** | inert |

The split matters for what follows: `p v f r h d` are **output** parameters and
work on any source; `o i g` are **body** parameters and only reach an
oscillator. Today the only body parameter a growth can route is the pitch of a
tonal atom.

### 1.2 The formula route already exists

A growth node also supplies `$x $y $z` to `[= … ]` controls, so any parameter
that accepts a setting can read the node's position one at a time:

```syno
G234@___ (M[=clip(100+100*$y,1,300)](s110)'2)
```

Measured: density runs 10.4, 20.8, 18.7, 29.2 … 45.8 across eight nodes. `@___`
is what keeps the map from also touching pan, pitch and volume.

So the `@` map is not the only route to timbre; it is the **bulk** route and,
more importantly, the **legible** one: it is what the cube axes display and
what a reader can infer from `@mfj` without evaluating formulas. That is the
criterion for adding letters (and for refusing some).

### 1.3 What a node carries, and what it does not

Every growth event carries `node: {id, parent, born, kind, x, y, z}` plus, for
apomixis, `capsule {lineage, generation, scale, stress}`, and, for boids,
`trajectory`. Children point to their parent's node id, so the genealogy is
already in the compiled score.

What is missing:

- No `generation` field for G/A/S/H/R/K (the L-system has one). Generation is
  recoverable from the parent chain, but no control can read it.
- `$depth` is unavailable inside a growth: compiled probe
  `G234(s110v[=.5+.5*$depth]'0.2)` fails with *“Control source $depth is
  unavailable in this context.”*
- The growth's time is its generation: `t = base + offset + born × max(0.06,
  gate × 0.8)`. Apart from apomixis capsule scaling and boids trajectories,
  nothing else about the node reaches the sound.

### 1.4 Two real walls

**Closed grammars.** Some parameters are not settings and cannot hold a
formula: resonator modes (`j[220 607]` takes numbers or `?`; a formula is a
precise error), waveset operations (`W(…)3` takes `*` arguments only), scrub
steps, ADSR digit strings, window letters (`eG eH eX eR`). A growth cannot
reach any of them, by formula or by map.

**Body compiles.** A cloud body and a waveset source are compiled separately
(`resolveCloud`, `resolveWaveset`). They do not see the node:

```syno
G234@___ (M40(s110'[=clip(.02+.02*$y,.005,.04)])'2)   # Control source $y is unavailable in this context.
```

The wall is one function argument, not an architecture: `resolveCloud` is
already called once per event, so binding the node's morph into the inner
compile is a small change (§6.1).

## 2. The SuperCollider catalogue, updated

The catalogue of 6 December counts 56 technique families: 9 present, 20 partial,
27 absent. Since then the signal layer, clouds, resonators, wavesets and
distortion landed, so the count is stale. Status today, with evidence:

| # | Carencia | Status | Evidence | What still remains |
| --- | --- | --- | --- | --- |
| 1 | Continuous control signals | **done (first slice)** | `src/core/control-functions.ts`, `docs/33-control-functions.md`; `$t/$c/$n`, 100 Hz ramps, GEN tables | No shared *processed* control bus: state is per reader |
| 2 | Parameters that depend on others | **partial** | `'o20` (periods), `:name,depth`, `f:roll`, `v:i1`, arithmetic in formulas | No event-rate parameter reading another parameter |
| 3 | Listening to the input | **partial** | `$i1…$i8` in audio formulas; `follow edge since interval hold decay` | No pitch/timbre descriptors; triggers shape parameters but schedule no notes |
| 4 | Microsound | **done (first slice)** | `src/audio/cloud.ts`, `M` density ramp, `async`, windows `eG eH eX eR`, `rangePaths`, `'o` | No per-grain effect chain; no named grain recipe; body cannot read the node |
| 5 | Resonators as an instrument | **done** | `src/audio/resonator.ts`; `j[…]`, `jc[…]`, per-mode amp/ring, `?` random modes, bus and group resonators | Modes and Q are fixed per instance |
| 6 | Buffers as matter / wavesets | **partial** | `src/core/wavesets.ts`, `W(…)`, 14 Wishart ops, `N U D`, `%` | No live-input genome (`W(i1'4)` is an explicit “next step”); ops are not dynamic |
| 7 | Random with memory | **partial** | Audio-rate `hold`, `since`, `interval`, `decay`, `edge` | Event-rate walk, step limit, `Pstutter` |
| 8 | Parameter layers and phrase arithmetic | **absent** | No `\|` layer operator | Field applied to already-written phrases; phrase addition |
| 9 | Space with time | **absent** | DBAP only, no propagation delay or Doppler | Distance delay, Doppler, spectral decorrelation |
| 10 | Nonlinearity outside feedback | **partial** | `x` distortion on a voice (curve, tone, tight, bias, mix) | `{…}x` on a plain bus is rejected; no UGen-level nonlinearity |
| 11 | Sub-event grammars | **partial** | Sample-rate `edge` → `decay` → shared resonator (`docs/32-audio-signal-functions.md`) | Triggers do not schedule notes or grains; L is still event-capped |
| 12 | User-defined DSP operators | **absent** | — | A validated operator registry |

**From 7 on, the pattern is the same.** The audio-rate layer now has memory
(7), but the *event-rate* layer does not: `?[110:880]` is an independent draw
per event, not a walk. The layer operator (8) is the one absence that is purely
notational: no DSP is missing, only a way to apply a field to phrases that are
already written. Space-time (9) is a physical question, not a grammatical one.
Distortion (10) exists where a voice is, not where a bus is. Sub-event
grammars (11) exist as signal triggers, not as score generators. Operator
extension (12) is the only one that changes what the compiler can validate.

Cheapest next step in this block: give the random bracket a **maximum step**,
`?[110:880]/12`, and make the walk survive loops by sampling one linear index
(`k = cycle × N + n`) with seeded increments — `Pbrown` at event rate, in the
parser, with no engine change. Value repetition (`Pstutter`) is a separate,
simpler addition on the same footing.

## 3. Three delegations

| | 1 · growth-pitch | 2 · growth-timbre | 3 · growth-perceptual |
| --- | --- | --- | --- |
| Unit delegated | pitch class, interval, row | behaviour: density, grain, mode, mutation | perceptual category, cell |
| Operation | transposition, inversion, retrograde | scheduling, excitation, resonance | selection, retention, transition |
| Produces | a field of transpositions | a field of behaviours | a field of categories and lineages |
| syNo today | `u`, `o`, rows P/I/R/RI, `u12` in study 08 | `M W j`, modulation, 9 map targets, formulas | nothing |
| Failure mode | the field is a grid, not an organism | the behaviour is technical, not heard | the space is borrowed |
| Anchor in the notation | pitch letters, `u`, `o` | `@` map letters | a selection cell |

**The hand.** The Guidonian hand worked because it was a small, finite set of
places with named transitions between them; *mutatio* was the move from one
hexachord to another through a shared pitch. syNo's `@` map is already a hand:
three fingers, nine joints (`p o f v r h d i g`), and a written route that a
reader can name (`@drf` means X→delay, Y→reverb, Z→filter). Stage 1 plays that
hand on pitch. Stage 2 wants fingers that land on timbre. Stage 3 wants
something different in kind: not more fingers but **places** — cells in a
perceptual space — and a *mutatio* that crosses between them.

Two consequences follow, and they organise the rest of this document:

- Adding a letter is cheap but not free: every letter must name something a
  composer can *hear* as a joint, otherwise the hand becomes a code (§5).
- Selection cannot be delegated to a learned space without importing a
  taxonomy someone else drew. If the space must be fitted, syNo loses the one
  thing it has that a QD engine does not (§4).

## 4. YAMNet: operative or not

### 4.1 What it is, measured

| Fact | Value |
| --- | --- |
| Model | YAMNet, MobileNetV1, AudioSet |
| Size | 4.1 MB int8 tflite (MediaPipe build); 16 MB fp32 ONNX elsewhere |
| Input | mono 16 kHz, 15 600 samples = 0.975 s |
| Hop | 0.48 s |
| Output | 521 class scores + a 1024-d embedding |
| Weights licence | Apache-2.0 |
| Labels / ontology | AudioSet labels CC BY 4.0; Google's ontology page states CC BY-SA 4.0 |
| Runtime | MediaPipe tasks-audio or tfjs; must be self-hosted because the app's `connect-src` allows no CDN |

The app already accepts heavy lazy assets (18 MB espeak, 21 MB ONNX runtime
for speech), so size alone does not decide this. The CSP already permits
`wasm-unsafe-eval`.

### 4.2 Five tests

1. **Ontology fit.** AudioSet's 521 classes are events from YouTube audio:
   speech, animals, vehicles, alarms, instruments, music. There is no class for
   granularity, grain size, inharmonicity, roughness, or “cloud”. The material
   syNo grows — clouds, wavesets, modal bodies, feedback — lands in *Music*,
   *Synthesizer*, *Electronic music*. A space that cannot separate the things
   the instrument varies cannot be its fitness function.
2. **Time resolution.** 0.975 s window, 0.48 s hop. The growth generation
   interval is `max(0.06 s, gate × 0.8)`: a lineage of 24 nodes at a 0.2 s gate
   lasts 4 s, i.e. eight YAMNet frames. Adjacent nodes are not separable.
3. **Determinism.** The event stream must be reproducible from score + seed on
   every backend. A selection step that depends on float inference (and on the
   tfjs backend: WebGL, WASM, GPU) makes the chosen nodes backend-dependent.
   Even if inference is stable today, it is not a property the project controls.
4. **Cost and offline.** A quality-diversity loop needs hundreds of renders.
   YAMNet at ~2 inferences/s per stream, in a browser worker, on a phone,
   competes with the audio thread for the same budget. The first-load budget is
   already spent on speech.
5. **Governance.** The labels are CC BY 4.0 and the ontology CC BY-SA 4.0. syNo
   is 0BSD. Using the names is attribution; *adapting* the ontology (pruning,
   renaming, translating to Spanish) triggers share-alike on the adapted list.
   And the deeper issue: whoever defines the 521 classes defines the hearing.

### 4.3 Verdict

**Discard YAMNet from the instrument.** It is not a perceptual hand; it is a
catalogue of everyday sounds. Its one honest use is an **external** check: run
it over a corpus of renders to see whether two studies that should sound
different are labelled differently. That belongs in a research script, outside
the app, with the model never shipped and nothing in the score path.

**Falsification criteria** (what would reopen the decision): if the in-house
descriptor space (§4.4) cannot separate studies that listeners agree are
different, and a learned embedding can, then a learned space is justified — but
as a *tool that proposes axes*, not as the selection function inside the score.

### 4.4 The alternative: a descriptor bank we own

Five measures, computed from the same mono buffer the offline render already
produces (`src/audio/render-file.ts`), with a small deterministic FFT:

| Measure | Definition | Axis |
| --- | --- | --- |
| `bright` | log2 spectral centroid, normalised over 50 Hz – 12 kHz | brightness |
| `noisy` | spectral flatness (geometric / arithmetic mean of the magnitude spectrum) | noisiness |
| `rough` | spectral flux at 100 Hz frames, or a Plomp-Levelt curve for two partials | roughness |
| `attack` | time from 10 % to 90 % of the peak envelope | articulation |
| `pitch` | autocorrelation peak (periodicity), 0 when absent | pitchedness |

Two axes make a **hand** of nine or sixteen cells: `[bright noisy]` by default,
`[attack pitch]` for struck bodies, `[rough bright]` for noise. The composer
names the axes in the score, so the grid is written, inspectable and editable —
the opposite of a learned space.

Three levels, in increasing cost:

1. **Predicted (compile time, deterministic).** Read the *parameters* — density,
   grain length, FM index, filter, mode ratios — and estimate brightness and
   noisiness. Cheap, no audio, honest only as a proxy. It can rank nodes but
   must be labelled “predicted”.
2. **Measured (authoring tool).** Render once offline, analyse per node window,
   keep the best per cell, write the mask back as `~?` gates or as a reduced
   growth. Deterministic, no engine change. This is the first real
   growth-perceptual object.
3. **Live (engine).** Selection during playback, like `W`'s deferred render.
   Only if level 2 proves the space is stable; it doubles the growth logic.

## 5. New `@` axis operators

### 5.1 Principles

- **A letter is a joint, not a parameter.** Six letters already cover the
  output stage and three reach the oscillator's body. New letters should extend
  the *body* — the part of the sound that stage 2 is about — and each one must be
  audible on its own.
- **Body or output, never ambiguous.** The map should annotate inert routes the
  way it already says `noise/input` and `no FM`.
- **Closed grammars take a letter, not a formula.** `j`, `W` ops, scrub and ADSR
  cannot hold a setting; a letter that post-processes the resolved value is the
  cheap route.
- **No letter without a label.** If a route cannot apply, the cube must say why
  (`no body`, `not a cloud`, `window envelope`), not fall silent.

### 5.2 Phase 1 — implemented 7 Dec 2026

| Letter | Target | Mapping | Applies to | Inert label |
| --- | --- | --- | --- | --- |
| `m` | cloud density | `400^u` (1 … 400 grains/s) | clouds | `no cloud` |
| `w` | grain size | `0.002 × 500^u` (2 ms … 1 s) | clouds whose grain has no `'o` and no moving duration | `periods` |
| `j` | resonator stretch | mode frequencies × `2^c` (÷2 … ×2), ratios preserved | `j[…]` and `jc[…]` | `no body` |
| `t` | transposition | × `2^(2c)` (±2 octaves), continuous; a declared `u` snaps it like any growth pitch; chord tones and bass shift by `round(24c)` | tonal atoms, chords, samples with an explicit frequency | `noise/input` |

`t` is not a duplicate of `o`. `o` is a continuous ratio that only ascends
(×1 … ×4); `t` is symmetric and can descend. With a declared tuning its steps
come from that tuning rather than from twelve-tone equal temperament: in `u12`
it lands on semitones, in a just tuning on the tuning's own degrees, because the
existing quantiser runs after the route. Without a declared tuning it stays
continuous, like `o`. Study 08 can keep `u12` and replace its Y→`o` route with
Y→`t` to gain the descent.

Three collisions to keep in mind: `m` is the cloud letter it modulates, `w`
inside a sound is the vocoder blend, and `t` is both a tonal atom and time in
formulas. Inside `@` the namespace is the map's, and the cube label
disambiguates (`Z · t TRANSPOSE`).

Two inert cases are new knowledge, not restrictions: `o` is now labelled
`grain body` on a cloud and `genome` on a waveset, because the source owns its
own frequency; and `w` is labelled `periods` when the grain was written in
periods, because there is no absolute length to set.

Executable examples:

```syno
G234@mfj (M40(s110)'2)      # X thickens the cloud, Y filters, Z stretches the body
G234@wm_ (M40(s110)'2)      # density and grain size from X and Y
G234@tpf (s220'0.4)         # transposition from X, pan, filter
```

### 5.3 Phase 2 — the outer ring

| Letter | Target | Mapping | Why later |
| --- | --- | --- | --- |
| `x` | distortion | `9u` | `x` on buses is still rejected; voices only |
| `u` | waveset mutation | `u` | W only, and W ops need dynamic resolution |
| `s` | scrub position | `u` | only meaningful for a one-step scrub |
| `e` | attack | ADSR digit `0…9` | envelopes are strings; windows have no attack |

### 5.4 Map modulation: the hand turns — implemented

The most valuable addition is not a letter but a **modulation of the map**: the
organism changes which parameters it grows into as it grows. Stage 1 for the
trunk, stage 2 for the branches, written as one gesture.

```
@pov>mfj            # turn across the middle half (centre 0.5, half-width 0.25)
@pov>mfj,0.4        # the turn is centred at 40% of the birth span
@pov>mfj,0.4,0.1    # centre and half-width, both written
```

The weight is a smoothstep over the node's own birth span, so `N` needs no extra
number and the same score scales. Early nodes use the first route, late nodes the
second, and the middle **crossfades**: both routes are applied, the second
refining what the first left, so pan glides back to the centre while density
fades in. Nothing switches abruptly. The cube shows both halves:
`X · p PAN → m DENSITY`.

`|` for per-generation alternation remains a proposal, not implemented; it
collides with phrase alternatives and has to be confirmed before it exists.

Today the same form without a second map needs two parallel growths, which is a
dialogue between two organisms rather than a development of one.

### 5.5 What changed

| Change | File | Test |
| --- | --- | --- |
| axis alphabet, `@a>b` parse, fraction and width, weighted routing, inert labels | `src/core/parser.ts` | `tests/growth-map.test.ts` |
| route names and the turning label | `src/visuals/axis-labels.ts` | `tests/growth-map.test.ts`, `tests/axis-routing.test.ts` |
| growth prefix and agent-prefix regexes accept the second map | `src/core/parser.ts` | `tests/mutation.test.ts` |
| new metadata stripped from backend comparisons | `eventData` | `tests/axis-routing.test.ts` |
| README, in-app Help, two studies | `README.md`, `src/core/help-content.ts`, `library/growth/11`, `library/growth/12` | full suite |

One regression found and fixed while building this: the default route (no `@`)
already transposed pitch from Y, so routing `o` a second time doubled the
interval. The default route now leaves the written ratio alone, and only an
explicit map applies `o` itself.

## 6. New growth types

### 6.1 Let the node into the body — implemented 7 Dec 2026

The node's morphology now reaches the body compiles. `compile()` accepts an
initial morph context, `makeControl` merges the node's genealogy when one
exists, and `resolveCloud` and `resolveWaveset` pass the node's morph into the
inner compile. A cloud grain and a waveset source can read `$x $y $z` and the
sources of §6.2:

```syno
G234@___ (M[=clip(20+40*$y,1,200)](s?[300:3000]v[=clip(.2+.5*$z,0,1)]'[=clip(.01+.03*$x,.005,.05)]eG)'2)
G234@___ (W(s[=180+400*(($y+1)/2)]'0.6)2)
```

Effect: each node's cloud gets its own grain pitch, level and length, not only
its density; each node's waveset renders its own genome. This turns studies
01, 02 and 10 from “a cloud per node” into “a field of clouds” and makes a W
lineage per node possible.

Implementation notes that matter later:

- The cloud body was already compiled once per event, so the binding cost
  nothing structural.
- A waveset body is *recompiled at play time* by the engine, so the spec now
  carries `morph` and the genome cache key includes it; otherwise every node
  would share the first node's genome.
- Growth events are pre-resolved once with neutral genealogy (`gen 0, born 0,
  energy 1, kin 0`) so a formula in the event does not fail before a node
  exists; `add()` recomputes it per node. That pre-resolve must never be treated
  as the sounding value.
- The grain window is still a written letter (`eG eH eX eR`), not a per-node
  parameter; choosing a window per node needs a dynamic window slot, not a
  formula.

### 6.2 Genealogy sources — implemented 7 Dec 2026

Any growth now supplies four normalized sources, alongside `$x $y $z`:

| Source | Value | Use |
| --- | --- | --- |
| `$gen` | depth in the parent chain ÷ the growth's deepest chain, 0–1 | `s[=110*2^(2*$gen)]`: a lineage that climbs |
| `$born` | birth step over the growth's own span, 0–1 | time-dependent timbre or gate |
| `$energy` | the generator's node energy, 0–1 (1 where it does not set one) | tropism and colonisation accents |
| `$kin` | lineage sector ÷ the widest sector, 0–1 | two colonies in one organism |

`$parent` and `$kind` stay out: an id is not a musical quantity, and a kind is a
name, not a number. Outside a growth the four sources stay unavailable, and the
diagnostic says so rather than inventing a value.

Tests: `tests/growth-genealogy.test.ts`. Studies 13, 14 and 15 use the new
sources: a field of clouds, a climbing genealogy, and one genome per node.

### 6.3 Heredity (`^`) — implemented 7 Dec 2026

The missing biology. Before this, a clone was a fresh draw placed at a new
position: nothing was inherited, so there was no phylogeny and `U` only
perturbed geometry. Now a growth can carry a lineage:

```syno
G234^0.5 (s110f[=1+6*$born]r[=1+4*$gen]'0.4)
G(12,0.12,1)^ (s110f4r2'0.5)      # default weight: a balance
A584^0.6 (W254(s220'1)'1.2)        # clones inherit a waveset genome
```

The caret follows the growth digits, the controls (`G(…)`) or the map
(`@fdr^0.5`), with an optional weight 0–1. The law is the composer's balance:

$$child = parent + k\,(own - parent) + \mathcal N(0, U \cdot range/4)$$

`own` is the sound this node would have had without heredity (the written body
plus its formulas); `parent` is the mother's resolved event; `k` defaults to
0.5. At `k = 0` the lineage is a pure clone plus mutation, at `k = 1` it forgets
its mother. Roots keep the written body. The mutation is seeded by the score
seed and the event id, so the lineage is reproducible.

**What is inherited.** Filter, reverb, chopper, delay, FM index, distortion,
cloud density and grain length/level, resonator frequency/level/ring, and the
waveset operation numbers (mutation, average, omission) plus the discrete
operations the child does not write. **A routed axis belongs to the map**: if
`@` targets a parameter, heredity leaves it alone, so the cube still means what
it says. To let a parameter drift down the lineage, leave it off the map.

**Mutation perturbs what exists; it does not invent an effect.** A dry sound
stays dry, a sound with no filter stays unfiltered. A plain `s110` therefore
has little to inherit — write `f`, `r`, `d`, `j`, `M` or `W` if the lineage
should be audible. (The generator family `g` is currently reachable only
through the map, so it is routed and excluded; a written `g` would inherit.)

**Slots: define and leave undefined — implemented 7 Dec 2026.** A list after the
caret chooses what the child inherits; every other slot stays as the child
writes it:

```syno
G234^[f r] (s110f[=1+5*$born]r[=1+3*$born]d0.12'0.6)
```

| Slot | Genome field |
| --- | --- |
| `f` | filter (type, Q and vowels stay with the child) |
| `r` | reverb |
| `h` | chopper |
| `d` | delay |
| `i` | FM index |
| `x` | distortion |
| `g` | generator family |
| `m` | cloud density |
| `w` | grain length and level |
| `j` | resonator modes |
| `W` | waveset operations |

Without a list the whole body is inherited. A slot the map routes is still
owned by the map. This is the first Form step: the child no longer receives a
blended copy of everything, it receives exactly the slots it did not define —
the rest of its body remains its own writing.

Tests: `tests/growth-heredity.test.ts` (blend law, weights, determinism,
routed-axis exclusion, cloud and waveset inheritance, slots). Studies 16 and 17
demonstrate a filter/reverb lineage and a clonal waveset lineage; study 19 is
the slot study.

**Named Forms — implemented 7 Dec 2026.** The same idea outside a growth: a
definition may inherit a base and override slots.

```syno
base=s110f2r3d0.12'1e1354
bright=base[f7]        # f7, with base's reverb, delay, envelope and gate
sweep=base[f2>8]       # a ramp override; the rest is inherited
alias=base[]           # a plain alias
```

The child emits the base's events and applies only the written slots, so an
unlisted slot is inherited and a listed one is defined. A form also transposes
the whole phrase with `t`: `fifth=base[t7]`, `low=base[t-5]`, `micro=base[t0.5]`;
the carrier and its FM modulators move together. This is the first
definition-level Form: base and child are still separate names, and the base
must be defined first. Parameters pass through the form: `base=s*'*f2r3`,
`bright=base[f7]`, then `bright220,0.5` is the bright identity at 220 Hz for half
a second; defaults on the base are inherited, and `t` composes with the call.
Tests: `tests/forms.test.ts`; studies: Advanced processing → `13-Forms`
(simple), `14-Form-family` (a five-form canon and a lineage) and
`15-Form-instrument` (a parameterized form played as an instrument).

### 6.4 Perceptual selection

Only after 6.1–6.3. The mechanism is clear; the sign is not: `?` already means
randomness, `/` is the map's traversal, `^` would be heredity, `%` is waveset
average, `&` is agentic. The archive needs its own sign, and inventing it here
would repeat the mistake this document warns about.

```
# notation pending, proposal:
#   growth, then a cell grid, then a keep rule
#   G234 [bright noisy] (M40(s110)'2)      keep the best node per cell
```

- **Authoring (recommended first).** A tool renders the growth, measures the
  descriptor bank per node, keeps the best node per cell, and writes the result
  back as a reduced score plus a mask. No engine change, fully deterministic,
  and the composer sees which cells were kept.
- **Live (later).** The engine renders candidates before scheduling, like `W`
  resolves its genome at play time. Expensive; only if the authoring pass shows
  a stable space.

The archive itself is a *hand*: rows and columns named by the composer, cells
holding the surviving nodes. `mutatio` is a move between two cells that share a
descriptor value — a precise model for “the same sound heard two ways”.

### 6.5 New generators

| Generator | Mechanism | Invariant | Cost | Rank |
| --- | --- | --- | --- | --- |
| Stigmergy (`P`, Physarum) | agents deposit and follow a trail in the cube | trails are paths in parameter space, i.e. growth-timbre by construction | low | 1 |
| Run-and-tumble (`E`, *E. coli*) | straight runs with seeded tumbles | punctuated rhythm, not a smooth curve | very low | 2 |
| Grafting / chimera (`X`) | two organisms exchange a branch; a node has two parents | needs heredity (§6.3) to mean anything | medium | 3 |
| Reaction–diffusion (Turing) | 32³ grid, 10–30 steps, threshold to nodes | spots, stripes, labyrinths in the cube | high | 4 |
| Abscission | death becomes a release, not a silence | the organism's end is audible | low | 5 |

Stigmergy is the strongest addition because it is a *behaviour* whose traces are
already parameter-space paths: the generator would answer the stage-2 question
(the unit becomes a behaviour) without new DSP.

## 7. Risks

1. **Letter inflation.** Each new letter is cheap; ten more make the map
   unreadable and the cube illegible. The four phase-1 letters are the ones
   that can be heard as separate joints.
2. **Heredity breaks the map.** If children ignore the coordinates, the cube
   stops explaining the sound. Re-applying the map (step 3) is not optional.
3. **Selection becomes optimisation.** A fitness function turns composition
   into search. The archive must be a hand the composer reads, not a gradient.
4. **Proxy mistaken for perception.** “Predicted” descriptors are parameter
   arithmetic; labelling them as measured would be the same error as claiming a
   learned space is neutral.
5. **Determinism of measurement.** Own FFT, no GPU, no `Math.random`; the
   descriptor of a render must be identical in two runs and two browsers.

## 8. Sequence

| Step | Work | Size | Unlocks |
| --- | --- | --- | --- |
| 1 | `m w j t` + inert labels + `@a>b,at,width` — **done 7 Dec 2026** | parser, labels, tests | growth-timbre becomes visible in the cube |
| 2 | morph into cloud/W bodies + genealogy sources — **done 7 Dec 2026** | parser, engine cache | studies 01/02/10 become fields; `$gen` lineages |
| 3 | heredity `^` — **done 7 Dec 2026** | parser post-pass | phylogeny; `U` audible; real clones |
| 4 | descriptor bank + authoring selection | new module + tool | growth-perceptual, level 1–2 |
| 5 | stigmergy `P` | generator | behaviour as the unit |
| 6 | live selection | engine | only if 4 holds |

Steps 1–3 are parser-only and testable without audio. Step 4 is the first that
needs renders; step 6 is the only one that risks the scheduler.

Of the ten Growth → Advanced studies, 01, 02 and 10 change most under §6.1 (a
cloud per node becomes a field of clouds); 03 and 04 gain real inheritance under
§6.3 (clones that are clones); 07 and 08 are the ones phase 1 already reaches by
formula, and step 1 makes them legible on the cube.

## 9. Open questions

1. ~~Does the turn switch at the median generation or at a written fraction?~~
   **Resolved:** a written fraction over the birth span, crossfaded, with an
   optional half-width (`@pov>mfj,0.4,0.1`).
2. Is `|` the right sign for per-generation alternation, or does it collide
   with phrase alternatives in a reader's mind? Not implemented.
3. Should heredity inherit the *whole* body, or only a declared genome
   (`G234^[v f j] …`)? The first is biological, the second is compositional.
4. Is `t` (tuning-aware transposition) a map letter or a pitch operator
   (`o` with a scale flag)? Two mechanisms for one idea is the risk.
5. For the descriptor hand: which two axes does Luciano actually hear as
   independent in these materials — brightness/noisiness, or
   attack/roughness?
6. Does the perceptual archive belong in the score (a written mask) or in the
   tool (a chosen file)? The score keeps it reproducible; the tool keeps it
   playable.
7. Which free sign carries selection? `?` is randomness, `/` traversal, `%`
   waveset average, `&` agents. The sign table still lists `$ % | B C E F I J M
   O P Q T V W X Y Z` as free, but none of them reads as “keep”. The heredity
   marker `^` is provisional in the same way.

## References

YAMNet and AudioSet, checked 7 Dec 2026:

- [MediaPipe YAMNet model card](https://huggingface.co/litert-community/MediaPipe-AudioClassifier-YAMNet) — 4.1 MB int8, 521 classes, MediaPipe Audio Classifier.
- [TensorFlow Lite audio classification overview](https://chromium.googlesource.com/external/github.com/tensorflow/tensorflow/+/116568122c9cdceb539936fa43229c41c3bdc251/tensorflow/lite/g3doc/examples/audio_classification/overview.md) — 15 600-sample input.
- [YAMNet ONNX card](https://github.com/sessionloops/pitchnet/blob/7fe05a4f7e39d9a45956b0358c4bf87f3c6e9567/Resources/tools/README.md) — 0.96 s patch, 0.48 s hop, 521 scores + 1024-d embedding.
- [AudioSet download page](https://research.google.com/audioset/download.html) — labels CC BY 4.0, ontology CC BY-SA 4.0.
- [MediaPipe web setup](https://developers.google.com/edge/mediapipe/solutions/setup_flutter) — runtimes must be self-hosted under a strict CSP.

Project references: `docs/The SuperCollider Book → syNo catálogo, carencias y mutaciones.md`,
`docs/33-control-functions.md`, `docs/32-audio-signal-functions.md`,
`docs/46-procedural-synthesis-capabilities.md`, `docs/growth/A-apomixis.md`.
