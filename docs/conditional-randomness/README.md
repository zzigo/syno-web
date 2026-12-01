# Conditional Randomness — `?[…]` & `?N[…]`

Conditional randomness applies a syNo transformation block probabilistically — per event on sounds/sequences (like Strudel's `sometimes` and `sometimesBy`) or once per execution on groups, buses, and calls (like `someCyclesBy`) — while remaining 100% deterministic from the score seed and refreshing cleanly on every loop cycle.

---

## 1. Probability Headers

| Notation | Probability | Strudel equivalent | Scope |
|----------|-------------|--------------------|-------|
| `?[…]` | **50%** (`0.5`) | `.sometimes(fn)` | Per step / chord on sounds; per execution on `(…)` |
| `?1[…]` … `?9[…]` | **10% … 90%** (`0.1 … 0.9`) | `.sometimesBy(.4, fn)` | Single-character syNo shorthand (`?4[…]` = 40%) |
| `?0.25[…]` / `?.25[…]` | **Exact `0..1`** | `.sometimesBy(.25, fn)` | Arbitrary decimal probability |
| `?0[…]` / `?1.0[…]` | **0% / 100%** | `.never` / `.always` | Live-coding mute/bypass of a transformation |

> **Why `?4[…]` instead of `'?4`?**
> In syNo, `'?` is reserved for random duration (`s220'?`), and `~?4` is probabilistic silence. Postfix `?4[…]` generalizes `~?4` to arbitrary parameter, timbral, pitch, spatial, and structural transformations without syntactic ambiguity, and chains naturally (`?4[o-1]?2[d.25p-0.8]`).

---

## 2. Transformations Inside `[…]`

Spaces or commas inside `[…]` are optional (`?4[o-1d.25p-0.8]` = `?4[o-1 d.25 p-0.8]`):

| Token | Effect when triggered |
|-------|-----------------------|
| `o-1`, `o+1`, `o-2`, `o+0.5` | Relative octave / sample playback-rate shift (`2 ** N`; `o-1` = `0.5×` speed / −1 octave; preserves FM carrier:modulator ratios) |
| `o*0.5`, `o*1.5`, `o/2` | Multiplicative frequency / playback-rate ratio (`o*1.5` = perfect fifth up) |
| `o220`, `oC3` | Override target pitch in Hz or scientific note name |
| `~` | Silence / drop the step or group while keeping loop duration intact |
| `.` | Staccato articulation (shortens gate to 30% of the step slot) |
| `'*0.5`, `'/2`, `'0.15`, `'n16` | Scale (`'*`, `'/`) or override (`'time`) note gate |
| `X` | Dynamic accent (`1.7×` intensity, ~+4.6 dB) |
| `v6`, `v*1.5`, `v+2`, `v-1.5` | Override, scale, or offset intensity (`0..9`) |
| `s`, `t`, `a`, `q` | Swap oscillator waveform on that step (e.g. sine → sawtooth) |
| `:s110`, `:a220`, `:q192.5` | Inject or replace FM modulator — or vocode a drum/sample hit on the fly! |
| `i8`, `i+4`, `i*2`, `w6` | Override, add, or scale FM index (`0..20`); set vocoder wet/dry (`0..9`) |
| `p-0.8`, `p-1>1` | Stereo pan position or gate-locked pan sweep (`-1..1`) |
| `f3`, `f1200`, `fh1800`, `fb1400,10`, `f[a o u]` | Low-pass, high-pass, resonant band-pass (`Hz,Q`), or vowel formant filter |
| `d.25`, `d0.014` | Echo delay or metallic Karplus comb delay (`0.001..9` s) |
| `r6`, `r7,10`, `r[6,10]` | Reverb wet level (`0..9`) and optional room decay (`0.05..60` s) |
| `h6`, `h2>8` | Chopper / tremolo rate (`0..9`) |
| `e0021`, `e0` | Override ADSR envelope or bypass (`e0`) |

---

## 3. Evaluation Granularity & Live Highlighting

1. **Per-step on sequences (`s[(hh)8]'n8?4[o-1]`)**: each step rolls independently. Even in default `!sc` mode, attaching `?N[…]` articulates per-step evaluation automatically.
2. **Intact chords (`s[c/d f g]'[x x x]?4[o+1r6]`)**: simultaneous voices sharing an onset roll **once together**, so chords transpose or filter as a unified block rather than splitting apart.
3. **Per-cycle / group scope (`(…)?4[f800r6]`, `{…}?3[o-1]`, `call?4[…]`)**: all events (and any `{…}g…` feedback waveguide delays!) inside the group share **one roll per execution**, matching Strudel's `someCyclesBy`.
4. **Live `.syno-sounding` trace**: in the editor, `?4[…]` lights up **only** on the exact steps or cycles where the condition fires.

---

## 4. Musical Studies (`library/conditional-randomness/`)

### 4.1 With Talea & Drumset (`01-Talea-and-drums.syn`)
```syno
!b124 !sa
# Half-speed hi-hats 50% of the time (Strudel: s("hh*8").sometimes(x => x.speed(0.5)))
s[(hh)8]'n8?[o-1]v1.8p0.25
# Cyclic 4-color x Talea kit with 40% dub throw and 20% fifth-up splash
s[bd sn.d.2 hh cb]'[(x [x. ?])2]?4[d.25p-0.75]?2[o*1.5r5]v3.2
```

### 4.2 With Discrete Notes (`02-Discrete-notes.syn`)
```syno
!b116 !sa
# LilyPond clef [n4 ...] with 30% octave sawtooth bloom and 20% staccato
s[n4 c d f g a c5]'n8?3[o+1a f1800r4]?2[.]v1.6p-0.2
# MIDI triplet counter-line with 40% sub-octave dotted echo
t[m 60 62 65 67 69]'n3?4[o-1d.34p0.65]v1.3r3
```

### 4.3 With Chords (`03-Harmonic-chords.syn`)
```syno
!b96
# Intact 'pad chords over Talea: 40% upper-octave cathedral bloom, 30% vowel formants
s[c/d fm7 bb7+ eb6]'[x . X _]?4[o+1r6,9]?3[f[a o u]]v1.1
# Cycle-level group conditional (someCyclesBy): 40% of cycles drop an octave into highpass chop
(t[cm9 ab7+ fm9 g7+9]'pad'2v0.85r4)?4[o-1fh380h4]
```

### 4.4 Experimental Electronics (`04-Experimental-electronics.syn`)
```syno
!b132 !sa
# Sub-FM pulse fracturing 40% into high-index square cross-mod + 14ms comb, 30% Q14 bandpass chop
a[55 82.5 110 146.8]'[(x [x. ?])2]:s27.5i2?4[:q192.5i12d0.014p-0.8]?3[fb1500,14h8]v1.5
# Micro-percussion cross-vocoded 30% of the time onto a sawtooth carrier
s[bd sn cb hh]'n16?3[:a110w8r5]?4[o*0.5d0.022p0.7]v2.4
# Nonlinear waveguide feedback transposing its physical delay line +1 octave on 50% of cycles
({n1v0.03'0.02e0}d0.013g0.95f6x0.4v1.1'1.8)?[o+1]
```
