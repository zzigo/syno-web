# CSOUND-FIELDS.md — Dahan's Csound reconstruction of Chowning, *Stria* (1977)

Field/semantics reference for the data extracted in this folder. Everything below was
read from the reference file, then cross-checked empirically where possible.

**Source.** `stria.csd`, Kevin Dahan's Csound reconstruction of John Chowning's *Stria*,
fetched from
<https://raw.githubusercontent.com/TheSoundofAIOSR/csound-web/main/stria.csd>
and stored at `/tmp/stria/stria-reference.csd`.

- sha256 `d11c41cf9333ca336e479af26a8e5291e448e3674fefdad151d37859c4f36be8`
- 704 lines, 127 645 bytes; retrieved 2026-12-01
- orchestra lines 5–246 (`instr 1`, `instr 99`, `instr 999`); score lines 247–700
- `<CsOptions>` = `-d`; header declares `ksmps = 10`, `nchnls = 2`, no `sr`
  (Csound default 44 100 Hz — inferred, not written in the file)

Provenance note: only aggregate statistics, the nine GEN tables, the reverb/global
parameters and a handful of individual reference events are reproduced in this
repository. The complete score is not copied.

---

## 1. Header

```csound
  ksmps  = 10
  nchnls = 2
  gaudio init 0     ; reverb send bus
  ga1    init 0     ; four output accumulators
  ga2    init 0
  ga3    init 0
  ga4    init 0
```

`instr 1` runs first in each k-pass, `instr 99` (higher number) consumes/zeroes
`gaudio`, `instr 999` (highest) filters and shapes the four accumulators before `outs`.
`i999 0 958` runs for the whole piece; the six `i99` calls overlap/abut so the reverb is
active from 0 s to 951.5 s without a gap.

## 2. `instr 1` — one FM voice (three oscillators)

Score line = `i1 p2 … p31` (31 whitespace tokens = the instrument token `i1` plus
30 p-fields). Field map:

| field | meaning (from the orchestra comments and code) |
|---|---|
| p2 | onset time, s |
| p3 | duration, s |
| p4 | `iamp` — amplitude |
| p5 | `ifc` — carrier frequency, Hz |
| p6 | `ifma` — modulator-A frequency, Hz |
| p7 | `indxa1` — index-A lower value (fraction of `ifma`) |
| p8 | `indxa2` — index-A upper value (fraction of `ifma`) |
| p9 | `ifmb` — modulator-B frequency, Hz |
| p10 | `indxb1` — index-B lower value |
| p11 | `indxb2` — index-B upper value |
| p12 | attack time, s |
| p13 | decay time, s |
| p14 | `isk` — %skew **multiplier** (not a percentage) |
| p15 | `idis` — distance gain (linear) |
| p16 | reverb send (linear, added to `gaudio`) |
| p17…p21 | always `0` (verified for all 383 events) |
| p22…p25 | channel gains FL, FR, RR, RL |
| p26, p27 | always `0` (verified for all 383 events) |
| p28 | amplitude-envelope GEN table id |
| p29 | skew-envelope GEN table id |
| p30 | index-A-envelope GEN table id |
| p31 | index-B-envelope GEN table id |

### 2.1 Envelope pointer and GEN lookups

```csound
ifactor = (p3-(p12+p13))/2          ; always > 0 in this score (min 0.02059...)
kndx    linseg 0, p12, 0.25, ifactor, 0.5, ifactor, 0.75, p13, 1
ifn1 = p28                          ; ifn2 = p29, ifn3 = p30, ifn4 = p31
ixmode = 1                          ; normalised pointer 0..1
ktable  table kndx, ifn1, ixmode    ; kenv  = ktable*iamp
ktable2 table kndx, ifn2, ixmode    ; ksk   = ktable2*isk
ktable3 table kndx, ifn3, ixmode    ; kfda  = ktable3*(ifma*idifa*imag)
ktable4 table kndx, ifn4, ixmode    ; kfdb  = ktable4*(ifmb*idifb*imag)
```

`kndx` is 0 at the onset, 0.25 at the end of the attack, 0.5 at the middle of the
"body" (`ifactor` = half the time between attack and decay), 0.75 at the start of the
decay and 1 at the end of the note. Its four segment times sum exactly to `p3`:
`p12 + 2·ifactor + p13 = p3`.

The GEN tables are 16 385 points (16 384 samples + 1 guard point), read with
`ixmode = 1`, i.e. the pointer 0..1 is scaled by the table size. `imag = 1` everywhere,
`idifa = p8-p7`, `idifb = p11-p10`; in this score `p8 ≥ p7`, `p11 > p10`, and
**p10 (`indxb1`) is 0 for all 383 events**.

### 2.2 Exact oscillator formulas

```csound
amoda oscil (ifma*indxa1*imag)+kfda, (ifma*imag)*kskew, 1
amodb oscil (ifma*indxb1*imag)+kfdb, (ifmb*imag)*kskew, 1
asig  oscil kenv, ((ifc*imag)*kskew)+amoda+amodb, 1
```

Written out (with `imag = 1`):

```
amoda = oscil( ifma·indxa1 + F30(kndx)·ifma·(indxa2−indxa1),  ifma·kskew,  1 )
amodb = oscil( ifma·indxb1 + F31(kndx)·ifmb·(indxb2−indxb1),   ifmb·kskew,  1 )
asig  = oscil( kenv, ifc·kskew + amoda + amodb,                1 )
```

**The A/B asymmetry (important; do not "fix" it).** `kfda` scales its delta by
`ifma`, but `kfdb` scales its delta by `ifmb` (source line 85). At the same time the
constant term of `amodb` uses `ifma`, not `ifmb` (source line 89). So:

- A: base `ifma·indxa1`, delta `ifma·(indxa2−indxa1)`, carrier of the modulator
  `ifma·kskew` — everything uses FmA.
- B: base `ifma·indxb1` ← **FmA**, delta `ifmb·(indxb2−indxb1)` ← **FmB**,
  carrier `ifmb·kskew` ← **FmB**.

**`ib1 == 0` in this revision.** `p10 = indxb1 = 0` for all 383 i1 events (checked
exhaustively). Therefore the odd `ifma·indxb1` base term of `amodb` evaluates to 0 and
the asymmetry has **no numerical effect on this score** — only the `ifmb`-scaled delta
is audible. It would matter if `indxb1 ≠ 0`: the base term would then be scaled by
FmA instead of FmB. The brief's transcription gives
`F4(kndx)·ifma·(indxb2−indxb1)`; the source says `ifmb`, a difference of a factor
`ifma/ifmb` (1.62 in the fixture event, up to ~6.9 elsewhere) for the audible delta.
See §8.

### 2.3 `kskew` — sign and scale

```csound
isk   = p14
ksk   = F29(kndx)*isk
kskew = 1+ksk
```

`p14` is a multiplier (0.00603…0.04369 in this score), not a percentage. `kskew`
multiplies all three oscillator frequencies, so it is a slight pitch/detune envelope:
`kskew = 1 + p14·F6(kndx)`.

`F6` starts negative, so `kskew` dips below 1 at the onset. The raw GEN 7 arguments
are `-0.5 3276 0.04 3276 0.08 3276 0.01 6552 0.03`, but because the f-statement GEN
number is positive Csound **post-normalises** the generated table to `max|v| = 1`;
the raw maximum absolute value is 0.5, so the table used at run time is **2×** the
raw values: it starts at −1, peaks at 0.16 and ends at 0.06 (verified by generating
the table with the installed Csound 6.18: `f6[0] = −1.000000`,
`f6[3276] = 0.080000`, `f6[16380] = 0.000000`). The brief's "F6 starts at −0.5" is
the score argument, not the effective table.

Consequences: over this score `kskew` ranges from `1 − 0.04369 = 0.95631` (at note
onset) to `1 + 0.16·0.04369 = 1.00699`. With the un-normalised reading it would only
reach 0.9782…1.0035. Both are far below a semitone; the skew is a slow
detune/beating device, not a pitch bend.

### 2.4 Output scaling

```csound
gaudio = gaudio + asig*p16      ; reverb send
asig   = asig*idis              ; distance gain (p15)
aout1  = asig*p22 ; FL
aout2  = asig*p23 ; FR
aout3  = asig*p24 ; RR
aout4  = asig*p25 ; RL
ga1 = ga1+aout1
ga2 = ga2+aout2
ga3 = ga3+aout3
ga4 = ga4+aout4
```

Channel sum `p22+p23+p24+p25` ranges 0.0664…1.4142 (√2) in this score; it is **not**
normalised to 1.

## 3. `instr 99` — reverb

Called as `i99 p2 p3 p4 p5 p6 p7` (six calls; p8 is absent and unread). Semantics:
p2 start, p3 duration, p4/p5 start/end of the `arevsc` control ramp, p6 sign/scale of
the vdelay-LFO amplitude (`1000·p6`, always −1 here), p7 assigned to `idummy` and
never used.

`ifactor = 2` ("factor to compensate changing rate (1 to disable)"). Topology:

1. **Three allpasses in series** (`alpass(input, xrvt, ilpt)`, reverb time then loop
   time, both seconds):

   | stage | xrvt (s) | ilpt (s) |
   |---|---|---|
   | a1 = alpass(gaudio, 20·(647/25600)·2, (647/25600)·2) | 1.0109375 | 0.050546875 |
   | a2 = alpass(a1, 20·(213/25600)·2, (213/25600)·2) | 0.3328125 | 0.016640625 |
   | a3 = alpass(a2, 20·(67/25600)·2, (67/25600)·2) | 0.1046875 | 0.005234375 |

2. **Four combs in parallel** from `a3` (`comb(input, krvt, ilpt)`):

   | stage | krvt (s) | ilpt (s) |
   |---|---|---|
   | a4 = comb(a3, 32·(3201/25600)·2, (3201/25600)·2) | 8.0025 | 0.250078125 |
   | a5 = comb(a3, 27·(3667/25600)·2, (3667/25600)·2) | 7.735078125 | 0.286484375 |
   | a6 = comb(a3, 25·(4053/25600)·2, (4053/25600)·2) | 7.916015625 | 0.316640625 |
   | a7 = comb(a3, 25·(4451/25600)·2, (4451/25600)·2) | 8.693359375 | 0.347734375 |

3. **Matrix** (the four vdelay inputs):

   ```
   firstline  = a4 - a5 + a6 - a7
   secondline = a4 + a5 + a6 + a7
   thirdline  = a4 - a5 - a6 - a7
   fourthline = a4 + a5 - a6 - a7
   ```

4. **Four modulated vdelay lines.** `arevsc = line(p4, p3, p5)` (linear ramp over the
   call). Each line is driven by an `oscili` LFO of amplitude `1000·p6 = −1000`,
   frequency `f_i·arevsc` with `f_i = 0.0089, 0.0083, 0.0097, 0.0101` Hz; the first
   two have initial phase 0.75, the last two default phase 0. Then

   ```
   amod_i   = 1000 + aos_i            ; ∈ [0, 2000]
   delay_i  = (amod_i/25.600)·2       ; = amod_i/12.8
   az_i     = vdelay(line_i, delay_i, 10000)
   az_i    *= kenv,  kenv = linseg(1, p3-2, 1, 2, 0)   ; fade over the last 2 s
   ga_i    += az_i
   ```

   With Csound 6 semantics (`vdelay` delay in milliseconds) the delay is
   `0…156.25 ms`, centred at 78.125 ms, modulated at ~0.009–0.022 Hz. The `/25.600`
   is a legacy samples→ms conversion from the 25.6 kHz MUS10 era and `ifactor = 2`
   compensates the rate change, which is why the numbers are "in ms of a 25.6 kHz
   original". This unit question does not affect any score statistic; it is flagged as
   inferred in §9.

5. `gaudio = 0` resets the send bus every k-pass.

Note: `arev1 poscil p5-p4, imag/p3, 9` is computed but **never used** (dead code);
that is the only reference to GEN table f9.

## 4. `instr 999` — global shaping

`i999 0 958`.

```csound
;; filter bank: four cascaded 2-pole butterlp per channel at 11500 Hz (8th order)
  alpa1   butterlp ga1, 11500
  alpa2   butterlp alpa1, 11500
  alpa3   butterlp alpa2, 11500
  aout1   butterlp alpa3, 11500          ; identical chains for ga2, ga3, ga4 |
  ga1 = aout1                             ; (ga2, ga3, ga4)                   |
;; global shaping pointer and amplitude envelope
  kpointer linseg 0, 427, 0.1, 77, 0.35, 1, 0.45, 33, 0.45, 1, 0.35, 4, 0.45, \
                9, 0.5, 15, 0.5, 26, 0.8, 43, 0.8, 27, 0.9, 1, 0.8, 294, 0.95
  kv       tablei kpointer, 2, 1          ; f2, normalised + interpolated
  kenv     = 1+(kv*18)                    ; in [1, 19]  (about +25.6 dB max)
  ga1      = ga1*kenv                     ; ga2, ga3, ga4 likewise
  outs ga2+ga3, ga1+ga4                   ; L = FR+RR, R = FL+RL
  ga1 = 0                                 ; ga2 = ga3 = ga4 = 0
```

`kpointer` segment times sum to 958 s and the pointer stops at 0.95, so f2 (peak 1.0 at
normalised position 0.5) is scanned from 0 to 0.95: the global gain rises from
`1+18·F2(0)=1` to a maximum of about 19 around pointer 0.5 (≈ 567–593 s of score time)
and ends near `1+18·F2(0.95) ≈ 2.19`. The pointer is global, not tied to sections.

## 5. GEN tables (f1…f9, lines 264–272)

All tables: `f# 0 16385 <GEN> …`, 16 385 points = 16 384 samples + 1 guard point.
Breakpoints in `gen-tables.json` use `t = table position / 16385`, as specified.
All nine f-statements use positive GEN numbers, so Csound applies post-normalisation;
it changes only **f6** (raw `max|v| = 0.5` → ×2).

| id | GEN | shape | role in the score |
|---|---|---|---|
| f1 | 10 | sine | oscillator wavetable for all three `oscil` in instr 1 and the four LFO `oscili` in instr 99 |
| f2 | 7 | 0→0.33→1→0.33→0 | amplitude envelope for 341 i1 events (p28); also index-A envelope for 35 events (p30); also the global shaping table in instr 999 |
| f3 | 7 | 1→0.543→0.367→0.2037→0.0845→0 | index-A envelope for 321 events (p30) |
| f4 | 27 | 1→0.4→0.2→0.15→0.08→0 at positions 0/1500/2500/3220/4220/5464, then 0 | index-B envelope for all 383 events (p31) |
| f5 | 7 | 0.6904→1→0.71→0.255→0.15→0 | index-A envelope for the 27 END events (p30) |
| f6 | 7 | −0.5→0.04→0.08→0.01→0.03 (×2 effective) | skew envelope for all 383 events (p29); starts negative |
| f7 | 27 | 0→0.35→0.85→1 at 0/3000/3010/3100, then decay 0.857, 0.44, 0.214, 0.107 to 0 at 16384 | amplitude envelope for 42 events (p28; 5 in T286, 37 in T466) |
| f8 | 27 | 0→0.135→0.27→0.416→0.827→0.949→0.998→1→0.916→0.7→0.365→0.234→0 | **unused** (no p28…p31 reference, not read by instr 99/999) |
| f9 | 7 | 0→1 | only in the unused `arev1` of instr 99 → no audible role |

Function ids actually selected by i1 events (counts from the parsed score):

| field | values | counts |
|---|---|---|
| p28 amp | 2, 7 | f2: 341, f7: 42 |
| p29 skew | 6 | f6: 383 (every event) |
| p30 index A | 2, 3, 5 | f2: 35, f3: 321, f5: 27 |
| p31 index B | 4 | f4: 383 (every event) |

So p28 takes only {2, 7}, but **p30 takes {2, 3, 5}** — the END section (27 events)
switches the index-A envelope to f5; it is not restricted to {2, 3}. f8 is never
selected. The `functionIds` block in `score-stats.json` carries these counts.

Notes verified empirically with Csound 6.18:

- **GEN 7** (value/duration pairs, trailing value is the final ordinate): segment
  `n` covers `n` samples and the segment target is attained at the *following*
  position. The final ordinate would therefore sit at position 16 384, which is the
  guard point; it is not actually stored, so the last stored sample is one
  interpolation step short of the final value (for f2 the last sample is
  `0.00008057`, not 0). If the durations sum to less than 16 384, Csound
  **zero-fills** the remainder instead. For f6 (sum 16 380) the table therefore
  falls to 0 after position 16 380 (`f6[16379]≈0.059994`, `f6[16380]=0`).
- **GEN 27** (absolute `x y` pairs): values are attained exactly at the given
  positions; no zero-fill after the last position because every table ends at 16 384.
- **GEN 10** one partial: pure sine with period 16 384 samples; the 16 385th table
  point is the guard copy of the first sample.

## 6. Score structure

Six sections delimited by `; HERE BEGINS <name>` comments:

| section | marker line | first i1 onset | i99 call | i99 end |
|---|---|---|---|---|
| T0 | 277 | 0 | `i99 0 166.5 1 1 -1 1` | 166.5 |
| T286 | 326 | 165 | `i99 165 272.5 1 1.5 -1 2` | 437.5 |
| T466 | 431 | 417 | `i99 417 143 1.5 2 -1 1` (`; was 145.5`) | 560 |
| T610 | 529 | 560 | `i99 560 145.5 2 2.5 -1 2` (`; added 2 seconds`) | 705.5 |
| T754G | 612 | 703 | `i99 703 112.5 2.5 1.25 -1 1` | 815.5 |
| END | 666 | 805 | `i99 805 146.5 1.25 1 -1 1` | 951.5 |

Each section's first i1 onset equals its i99 start time (verified for all six), and
the section-ending events land exactly on the boundary (165, 421, 561, 704, 813, 949;
several events per section share that end time). Section extents are not a partition:
consecutive sections overlap by up to 8 s where the previous section still sounds.

Totals: 383 i1 events; 6 i99 calls; 1 i999; last i1 end 949 s; last reverb tail
951.5 s; i999 processing end 958 s.

## 7. What is verified vs inferred

Verified directly from the source (or by exhaustive checks over all 383 events):
all formulas above, the field order, the 31-token i1 lines (30 p-fields), p10 = 0,
p17–p21 = 0, p26–p27 = 0, `idifb > 0`, the section markers/counts, the i99/i999
parameters, GEN arguments and sizes, and the function-table usage counts.

Verified empirically with the locally installed Csound 6.18: f6 post-normalisation
(×2, `f6[0] = −1`); GEN 7 zero-fill at the end of f6; GEN 27 interpolation between
breakpoints; GEN 10 period/guard behaviour.

Inferred / assumed:
- `sr = 44 100` (the file declares no sample rate; 44.1 kHz is the Csound default).
- The `vdelay` delay unit: Csound 6 documents milliseconds, so the reverb's modulated
  delays are ≈ 0–156 ms; older Csound used samples, which would make the same numbers
  ≈ 0–156 samples. This changes rendering, not the extracted score data.
- The audible intent behind the f8 table (unused) and f9 (dead code); the code shows
  no reference, the musical reason is not documented.
- The interpretation of p14 as a percentage in the field comment (`; %skew`): the
  code multiplies by `p14` directly, so it is a multiplier; the observed values
  (0.006–0.044) are consistent with a small fraction.

## 8. Reproducibility and discrepancies with the project brief

1. **T466 fixture identification (reproduced).** The published Baudouin Table 3 fixture for
   T466-1 is the first i1 event of section T466 (score line 435, local begin 0,
   duration 12.318894847309, FmB 1618, attack 2.43460324325138, decay 5.16967395133329,
   skew 0.015691835407634, distance 0.25, reverb 0.05, channels 0.979862881115132 /
   0.19967156585942). It is recorded as `csoundCorrespondence` in
   `t466-reference.json`, with a field-by-field comparison: all 18 numeric fields and
   the four function ids agree within the fixture's printed precision, so the fixture
   **is** reproducible from the 2010 revision. The T0/T286 events sharing the same
   amp/Fc are different elements and are separately labelled.
2. **`amodb` modulation depth.** The brief writes
   `amodb = oscil(ifma·indxb1 + F4·ifma·(indxb2−indxb1), ifmb·kskew)` and says
   "amodb uses ifma for the constant term and for the modulation depth". The source
   (line 85) computes `kfdb = ktable4*(ifmb*idifb*imag)`, i.e. the delta is
   **FmB**-scaled. Only the constant term `ifma·indxb1` uses FmA — and `indxb1` is
   zero in every event, so that term never contributes numerically. Any
   reimplementation should follow the source: B delta × FmB. (Do not "fix" the
   asymmetry: keep the `ifma·indxb1` base term, even though it is dead here.)
3. **`F6` start value.** The brief says `kskew = 1 + F6·isk` "can go below 1 because
   F6 starts at −0.5". `−0.5` is the GEN 7 argument; Csound's post-normalisation
   doubles it, so the effective table starts at **−1**, and `kskew` dips by up to
   `p14` (0.04369), not `p14/2`. See §2.3.
4. **Recording duration 946 s.** No element of the score yields 946 s. The
   score-derived horizons are 949 s (last i1), 951.5 s (last reverb tail) and 958 s
   (i999 processing). The 946 s figure must come from an external recording claim.

All other numbers in the brief (per-section counts 44/98/91/76/47/27 = 383, max 26
voices / 78 oscillators, the six extents and processing-until-958) reproduce exactly;
see `score-stats.json`.
