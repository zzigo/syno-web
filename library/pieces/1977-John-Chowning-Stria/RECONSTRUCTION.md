# Stria — reconstruction report

Status: first native reconstruction. 383 instrumental elements, 949 s of written
time, compiled and tested in this repository on 2026-12-01. This report separates
what is **verified**, what is **our interpretation**, and what is still **missing**.

The musical work is John Chowning's *Stria* (1977). The event-level data came from
Kevin Dahan's public Csound reconstruction (revisions 2007 / 11-2009 / 08-2010);
the historical documents themselves were not recovered. See
[PROVENANCE.md](PROVENANCE.md) for sources and rights.

---

## 1. Contents

| Path | Meaning |
| --- | --- |
| `Stria-CCRMA.syn` | Complete arrangement, 383 elements, absolute seconds, four raw outputs |
| `sections/T0.syn … END.syn` | The six computational sections, each self-contained from its own origin |
| `examples/01…10` | Ten short studies: language features and historical fragments |
| `data/` | Numeric extraction of the Csound reference (GEN tables, statistics, T466 fixture), the brief-reported INHARM tables, the spectrum check |
| `sources/` | Source inventory and links (no article or Csound file is stored here) |
| `tools/` | `import-csound.mjs`, `parse-score.mjs`, `verify-reconstruction.mjs`, `verify-spectrum.mjs` |

The generated scores are native syNo. They do not play a recording, embed Csound,
or depend on any runtime other than the syNo engine.

## 2. Language work required by the piece

These are general additions to syNo, not a `Stria` instrument.

### 2.1 Parallel FM

```
s1000:[s1618i2 s2618i1]'12
```

A bracket group after the colon connects several modulators to the **same**
instantaneous carrier frequency. Their deviations are summed; this is one
oscillator graph, not two modulated carriers mixed afterwards. Inside an operator,
`:` keeps cascade semantics, and groups nest:

| Score | Oscillators |
| --- | --- |
| `s1000:[s1618i2 s2618i1]` | 3 |
| `s1000:[s1618i2:s618i3 s2618i1]` | 4 (1618 ← 618) |
| `s1000:[s1618i2 s2618:[s618i1 s382i2]i1]` | 5 (2618 ← {618, 382}) |

Each operator has its own atom (`s t a q`), frequency, index `i` and GEN function.
The graph nests at most three modulator levels and holds at most 16 oscillators;
both limits are validated with precise messages. A sampled or lyric carrier
rejects the group. The existing `s440:s100i6:s50i3` cascade is unchanged, and
scores that do not use the group compile to exactly the same events as before.

Implementation: `FmOperator` in `src/core/types.ts`, `fmGroup`/`fmOperator` in
`src/core/parser.ts`, recursive graph construction in `src/audio/engine.ts`.
The engine builds one oscillator and one depth gain per operator, connecting each
depth to the previous oscillator's frequency (phase-continuous frequency
modulation by construction). Deviation = index × modulator Hz, so an index of 2 at
1618 Hz means ±3236 Hz.

### 2.2 GEN time warping

A named GEN table keeps its shape; the time spent reading it becomes independent:

```
env=[0:0 .25:.33 .5:1 .75:.33 1:0]
s220v3[env;2.435,5.17]'12.319      # four-region LINEN pointer (Dahan)
pointer=[0:0 .2:.75 .55:.25 1:1]
s220v3[env;pointer]'12.319         # any y = GEN(pointer(t))
```

`[name;attack,decay]` uses the pointer found in the Csound reconstruction:
`0→.25→.5→.75→1` with segment times `attack`, `middle/2`, `middle/2`, `decay`,
where `middle = gate − attack − decay`. `[name;pointer]` supplies arbitrary
breakpoints; the pointer's times are normalized to the gate and its values are the
read position 0…1. The composition `GEN(W(t))` is computed exactly as a
piecewise-linear composition, not by sampling.

A written endpoint range also scales a GEN application, so an index curve with an
offset is expressible: `i.256>1.023[ia]` is `.256 + .767·ia(t)`. This is how the
Csound `indxa1 + F3·(indxa2−indxa1)` formula is recovered without a special
operator. Attack/decay arguments may themselves be `*` parameters, which is what
makes a reusable 17-argument `vlna` definition possible.

Works for amplitude, FM index, filter, modulation frequency, skew, delay and
reverb (every GEN-compatible parameter). Zero-length regions are legal; a sum
larger than the gate, a bad pointer, or a pointer value outside 0…1 is rejected.

### 2.3 Graph frequency skew

```
skewf=[0:-1 .2:.08 .4:.16 .6:.02 1:0]
s1000:[s2618i2 s1618i1]%.016[skewf]'12
```

`%amount[function]` multiplies **every** nominal frequency of the graph by
`1 + amount·function(t)`, so relative FM ratios stay fixed while the whole
spectrum moves. It is not a carrier vibrato. The amount is −1…1 (plain value,
sweep or GEN function fitted to the gate); the factor is clamped above 0.01.
`%` also works on the legacy cascade `s1000:s1618i2%.01[skewf]`; the parser
converts that form into the same graph. Noise and live input reject skew.

In the engine, one shared `ConstantSourceNode` carries `factor−1` and drives a
gain per oscillator (`nominal × (1 + skew)`), so carrier and modulators move
together. With no skew, the old direct frequency path is used unchanged.

### 2.4 Golden tunings

`uGOL9` and `uGOL18` divide the golden pseudo-octave
(`period = 1200·log2(φ) = 833.090296…` cents) into nine or eighteen equal steps.
With `o1000`, positions give `1000·φ^(k/9)`. Explicit Hz are not requantized; the
historical rounded ratio is still expressible as `u[…]:1.618/1`.

### 2.5 Quadraphonic routing

No new operator was needed: the existing `!spk` layout plus raw
`p[o gain …]` (0–9, `9 = unity`) already gives one independent gain per output.
The historical gains `.980 / .200 / 0 / 0` are written `8.82 / 1.8 / 0 / 0`.
The full score uses `!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]`
(FL, FR, RR, RL, matching Csound `p22…p25`).

### 2.6 Deliberately not implemented

- **Historical Schroeder reverb.** The reference uses three serial all-pass
  stages, four parallel comb filters, four modulated `vdelay` output lines and a
  per-section reverb call. syNo's reverb is a shared convolution send. This
  report does not claim the topology; `examples/09-Historical-Reverb.syn`
  reproduces the send structure and the section-dependent decay only.
- **Global amplitude shaping and output filter chain.** `instr 999` applies a
  `kpointer` envelope (up to ×19 through `f2`) and four 11.5 kHz lowpasses to the
  sum. The reconstruction is unnormalised and unfiltered; per-element relative
  dynamics are preserved, the macro envelope is not applied.
- **EVENT2 / INHARM recovery.** The SAIL procedure is not recovered. The two
  permutation tables reported from the p. 54 facsimile (`ftabA`, `ftabB`) are
  recorded in `data/inharm-tables.json` as brief-reported, second-hand data —
  they are generator *inputs*, not the sequence. The documented relationships
  (inherited onset, contracted duration, one golden pseudo-octave, recursion
  limits 0/1) are demonstrated as an original L-system study in
  `examples/08-Recursive-Event.syn`, explicitly not as the original algorithm.
- **Deeper recursion** and END-as-late-EVENT2 processing: not attempted without
  the recovered sources.

## 3. Reference data and verification

### 3.1 Reference file

- URL: `https://raw.githubusercontent.com/TheSoundofAIOSR/csound-web/main/stria.csd`
- Repository `TheSoundofAIOSR/csound-web`, default branch `main`; the file has a
  single commit touching it (`4163bfd`, 2021-03-14) and **no licence**.
- SHA-256 `d11c41cf9333ca336e479af26a8e5291e448e3674fefdad151d37859c4f36be8`,
  704 lines, 127 645 bytes, retrieved 2026-12-01.
- The complete Csound file is **not** stored in this repository; only aggregate
  data, the nine GEN tables and a handful of reference elements were extracted.

### 3.2 Counts and extents (measured, not assumed)

| Section | Elements | First onset | Latest end | Reverb call |
| --- | --- | --- | --- | --- |
| T0 | 44 | 0 | 165 | `i99 0 166.5 …` |
| T286 | 98 | 165 | 421 | `i99 165 272.5 …` |
| T466 | 91 | 417 | 561 | `i99 417 143 …` |
| T610 | 76 | 560 | 704 | `i99 560 145.5 …` |
| T754G | 47 | 703 | 813 | `i99 703 112.5 …` |
| END | 27 | 805 | 949 | `i99 805 146.5 …` |
| **total** | **383** | 0 | **949** | last tail 951.5 |

Maximum simultaneous voices **26** (first at t = 546.420689655172), hence **78**
synthesis oscillators (3 per voice). Sections overlap: +4 s (T286→T466),
+1 s (T466→T610), +1 s (T610→T754G), +8 s (T754G→END). Every number matches the
project brief except the recording duration (below).

### 3.3 The T466-1 published fixture

Baudouin's Table 3 element is reproduced by the **first T466 event of the
reference score** (line 435), not by the similar-looking T0 elements:

| Field | Published | Reference | Note |
| --- | --- | --- | --- |
| duration | 12.319 | 12.318894847309 | |
| amp | 309.224 | 309.224472101786 | |
| Fc / FmA / FmB | 1000 / 2618 / 1618 | same | |
| ia1 → ia2 | .256 → 1.023 | .255765295063616 → 1.02306118025447 | printed GEN f3 |
| ib1 → ib2 | 0 → 3.023 | same | |
| attack / decay | 2.435 / 5.170 | 2.43460324325138 / 5.16967395133329 | |
| skew | .016 | .015691835407634 | |
| distance | .250 | .25 | |
| reverb | .050 | .05 | |
| channels | .980, .200, 0, 0 | .979862881115132, .19967156585942, 0, 0 | |
| functions | F2 F6 F3 F4 | `2 6 3 4` | |

20/20 fields agree within the published rounding. The fixture is therefore a
valid unit test (see `tests/stria-reconstruction.test.ts`) and is also available
as a standalone score, `examples/06-T466-Reference.syn`.

### 3.4 GEN 7 is post-normalised: F6 starts at −1, not −0.5

The score argument is `f6 … 7 -0.5 3276 0.04 …`. Because the GEN number is
positive, Csound normalises the generated table to `max|v| = 1`, so the effective
table is **2×** the arguments and starts at −1. Verified with the locally
installed Csound 6.18:

```
f6[0] = -1.000000   f6[3276] = 0.080000   f6[6552] = 0.160000
f6[9828] = 0.020000 f6[16379] = 0.059994  f6[16380] = 0.000000
```

The generator also **zero-fills** when the GEN 7 durations stop short of the
usable table length (here 16380 < 16384). Consequences: `kskew = 1 + p14·F6`
dips to `1 − p14` at note onset (p14 ranges 0.00603…0.04369 in this score), and
returns to 1 at the very end of the gate — a detune/beating device, not a pitch
bend. The reconstruction uses the effective table; the brief's “−0.5” is the
score argument. This is the one place where a literal reading of the printed
score would have been wrong by a factor of two.

### 3.5 The `amodb` asymmetry is numerically inert here

In `instr 1`, `amoda` uses `ifma` for both the constant index term and the GEN
term, while `amodb` uses `ifma·indxb1` for the constant term but
`ifmb·(indxb2−indxb1)` for the GEN term. The reference score has **`ib1 = 0` in
all 383 events**, so the asymmetry has no audible effect in this revision. It is
recorded as a lead for the missing MUSIC 10 source, not “fixed”.

### 3.6 Duration discrepancy

The brief cites a 946 s CCRMA recording. No score element produces 946 s: the
last voice ends at **949**, the last reverb call at **951.5**, and the global
`i999` runs to **958**. The 946 s figure is an external/recording claim; it is
not normalised or truncated here. A future comparison must use the recording,
not the score horizon.

## 4. Csound → syNo mapping

| Csound | syNo | Calibration / note |
| --- | --- | --- |
| `p2` onset, `p3` duration | onset prefix, `'` gate | seconds; display-rounded (see §Display precision) |
| `p4` amp × `p15` distance | GEN amplitude magnitude `v*[…]` | calibrated `v = amp·distance/100`; a constant system gain, not a measured level |
| `p5` Fc | carrier frequency | exact |
| `p6` FmA, `p9` FmB | parallel operator frequencies | exact |
| `p7` ia1, `p8` ia2, `p30` GEN | `i*>*[iaFn;attack,decay]` | affine map `ia1 + (ia2−ia1)·F(t)` |
| `p10` ib1, `p11` ib2, `p31` GEN | `i*>*[ibFn;attack,decay]` | `ib1 = 0` throughout; see §3.5 |
| `p12` attack, `p13` decay | `[function;attack,decay]` | same four-region pointer as `kndx` |
| `p14` skew, `p29` GEN | `%*[skewFn;attack,decay]` | factor `1 + p14·F6(t)`; effective F6 |
| `p16` reverb send | `r = 9·p16` | approximate; syNo reverb is a shared convolution send |
| `p22…p25` channel gains | `p[o g1 g2 g3 g4]`, `g = 9·p` | display-rounded; 9 = unity |
| `p28` amp GEN, `p30` ia GEN | five `vlna` variants | combos: (F2,F3) 284, (F2,F2) 30, (F7,F3) 37, (F7,F2) 5, (F2,F5) 27 |

The importer emits one 17-argument definition per variant and one call per
element, e.g. at the default display precision:

```
vlaa=s*:[s*i*>*[genb;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[gena;*5,*6]p[o* * * *]'*r*
0vlaa2618,4235.924,0.056,0.223,1.385,2.306,4235.924,0,1.023,0.006,0.505,0.742,8.969,0,0,6.924,1.35
```

### Display precision

The readable scores are rounded to **3 decimals** for legibility — at most
0.0005 absolute in Hz, seconds, index or gain per emitted number. The exact
extraction is not rounded: it stays in `data/` (`t466-reference.json`,
`section-timing.json`, the GEN tables) and remains the authority for every
number in this report. Regenerate full precision at any time with
`--precision 12` (or `--exact`), which reproduces the original unrounded output
byte-for-byte.

`Stria-CCRMA.syn` is registered in the Library (category **Pieces**, Loop OFF)
so the complete reconstruction can be opened from the browser; the six section
scores are deliberately not registered. The rounded complete score is 42 193
characters (the unrounded one was 98 704); the parser's score-size guard remains
262 144 characters.

## 5. Regenerating

```sh
# fetch once (not stored in the repo)
curl -L https://raw.githubusercontent.com/TheSoundofAIOSR/csound-web/main/stria.csd -o /tmp/stria/stria-reference.csd

node tools/import-csound.mjs /tmp/stria/stria-reference.csd --verify
node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write   # readable scores, default precision 3
node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write --precision 6   # finer display
node tools/import-csound.mjs /tmp/stria/stria-reference.csd --write --exact         # unrounded
node tools/verify-reconstruction.mjs /tmp/stria/stria-reference.csd   # byte-identical (same precision) + counts
node tools/verify-spectrum.mjs                                         # FM spectrum mathematics
npm test                                                              # includes tests/stria-reconstruction.test.ts
```

## 6. Validation performed

- All six sections and the complete arrangement compile with no diagnostics:
  44 / 98 / 91 / 76 / 47 / 27 = **383** elements, total written duration **949 s**.
- Maximum polyphony recomputed from the compiled events: **26 voices / 78
  oscillators**, matching the extraction.
- Every element has exactly two parallel modulators, a graph skew, four raw
  output gains and a reverb send.
- T466-1 fields (frequency, both modulator frequencies, both GEN indices at t=0,
  skew delta, channel gains, reverb, duration) are asserted against the reference.
- The generated files are byte-identical to a fresh import from the pinned
  reference at the same display precision (checked by
  `tools/verify-reconstruction.mjs`); every reported value is asserted from the
  rounded display form with a ≤0.001 s tolerance, while the data JSON keeps the
  unrounded extraction.
- FM spectrum (`tools/verify-spectrum.mjs`, `data/spectrum-check.json`): the
  stationary parallel-FM spectrum is compared against `Jn(I1)·Jm(I2)` products
  with complex summation of coincident partials, using an independent
  phase-continuous renderer and a Hann-windowed direct correlation at each exact
  partial frequency. Results: golden-550 (`s550:[s889.919i1 s1439.919i0.6]`)
  104 theoretical partials, 68 above the 1e-6 amplitude floor, maximum relative
  error **1.62e-4**; exact-coincidence control (`s1000:[s2000i1 s3000i1]`, 23
  multi-term groups) **3.65e-9**; cascade reduction
  (`s1000:s1618i2` vs `s1000:[s1618i2 s2618i0]`) **zero** sample and spectral
  difference. The coincidence control also demonstrates why magnitudes must not
  be summed: at 2000 Hz the signed sum is 0.10155258 while the magnitude sum is
  0.58997890. This validates the graph semantics and the mathematics, not
  bit-identical Web Audio output (the engine schedules oscillators and sums the
  same deviations). The check also found that the brief's quoted
  `J2(0.6) ≈ 0.0440666975` is wrong; the correct value is
  `0.04366509671584169` (the test asserts the correct one).

## 7. Honest limitations

- The amplitude calibration and the reverb mapping are choices, not measurements.
  Relative dynamics and times are preserved; absolute level, wet balance and
  timbre of the hall are approximate.
- The global macro-envelope (`instr 999`) and its 11.5 kHz filter chain are not
  applied. The piece therefore lacks the original's long-term loudness arc.
- The historical Schroeder reverb is not reproduced; a convolution send stands in
  for it. Section-dependent decay times are represented as room sizes.
- The Csound reference is a reconstruction, not the 1977 `.SCR`; `T0.SCR`,
  `COMP.SAI`, the `.MEM` files and `CPC4.INS` remain missing. Every statement here
  is relative to Dahan's revision, not to the original tape or score.
- The 946 s recording duration does not match the 949/951.5/958 s score horizons;
  no comparison with audio has been made in this repository.
- The spectrum check is a mathematical reference renderer, not a measurement of
  the browser's Web Audio output; no rendered audio file was produced here.
- Table positions are normalised by the usable table length (`size − 1`, the
  actual `ixmode=1` pointer mapping) in the importer. `data/gen-tables.json`
  reports breakpoints over the declared size instead; the difference is about
  0.006% of a table and changes nothing audible.
- The reconstruction is legally a research score after Dahan's published
  reconstruction; see PROVENANCE.md. It is not claimed to be authorised or to be
  the original composition data.

## 8. Phase status

| Phase | Status |
| --- | --- |
| A · parallel FM, oscillator graph, regression tests | done |
| B · GEN time warping and graph skew | done |
| C · historical vlna and T466 reference element | done (17-argument variant + fixture test) |
| D · import Dahan's expanded score, reconstruct T0 | done for all six sections |
| E · spatialisation, reverberation and remaining sections | quad routing done; historical reverb topology **not** done |
| F · recover the original SAIL generator and MEM files | **not possible** with the available sources; public SAILDART holds no Stria artefacts |
