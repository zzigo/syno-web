# Physical models

Status 2026-12-02: modal voice `k` in the compiler and engine, exponential `^`
intensity ramps, five Library studies under Library → **Physical models**.
`library/physics/` · tests `tests/modal.test.ts`, `tests/exponential-intensity.test.ts`,
`tests/physics.test.ts`.

## The idea

A struck body is not a tone. Its spectrum is set by geometry (inharmonic modes)
and its envelope by material (damping). `k` makes that object writable:

```
k588                        a bronze key at 588 Hz, six modes, struck at 22%
k588,4                      four modes
k588,4,0.5                  struck at the centre — the even modes have a node there
k588,4,0.3,w                wood
k588'3.2v3                  ring 3.2 s, hit with velocity 3
```

Grammar: `k<f0>[,<modes>][,<strike>][,<material>]` then the ordinary suffix
chain (`'` gate, `v` velocity, `p`, `r`, `f`, `d` …). Numbers fill modes then
strike; a letter picks the material (`b` bronze, `s` steel, `g` glass, `w` wood).

## The seven parameters

| # | parameter | written | what it does |
| --- | --- | --- | --- |
| 1 | f0 | `k466` | key length / pitch; the mode ratios hang from it |
| 2 | modes | `k466,5` | how many modes ring (1–16) |
| 3 | material | `k466,5,0.22,b` | damping law and natural mode count |
| 4 | strike | `k466,5,0.22` | where the body is hit, 0–1; a node silences a mode |
| 5 | ring | `'0.9` | T60 of the fundamental; every higher mode is shorter |
| 6 | velocity | `v2.4` | how hard the strike is |
| 7 | density | the written pattern | impacts per second; a rattle is many `k` events |

Parameter 7 is not a knob on the voice: **the rattle is an impact stream**, so
density belongs to the pattern (`(shake)4`, `0.045keyB`, …). Making it a voice
parameter would put timing inside the engine, where the event stream (and the
portable render) could not see it.

## Materials

| letter | material | loss exponent | natural modes | character |
| --- | --- | --- | --- | --- |
| `b` | bronze | 0.42 | 6 | bright clang, modes die progressively |
| `s` | steel | 0.22 | 6 | high modes ring almost as long as the fundamental |
| `g` | glass | 0.12 | 5 | nearly free modes, longest shimmer |
| `w` | wood | 1.10 | 3 | thud: only the first modes survive |

The ratios are the same for every material — `(β_n/β_1)²` for a uniform
free–free beam, β·L = 4.730, 7.853, 10.996, 14.137, 17.279, 20.420 … That is
why a key is inharmonic: 1 : 2.7565 : 5.4039 : 8.9330 : 13.3443 : 18.6379.
No octave, no fifth.

Mode amplitudes are `|sin(n·π·x)| / sqrt(n)`, normalised: a strike at `x`
cannot excite a mode with a node there, and radiation falls gently with mode
number. Strike `0.5` therefore removes modes 2, 4, 6 — audible as a hollow
bell instead of a clang.

## Exponential `^`

`v` gains the exponential direction that frequency and filter sweeps already
had:

```
s588v0.76^0.001'3.2e0     amplitude -60 dB over 3.2 s, straight line in dB
s588v0.001^0.76'3.2e0     the same ramp reversed (a swell)
```

`^` is for a **two-value** intensity ramp; multipoint contours keep `>` / `<`
and stay linear. Endpoints must be positive (an exponential ramp cannot reach
zero). With `e0` the envelope is bypassed and `v` alone shapes the sound.

This is the discrete path: every modal example in the Library carries its
oscillator equivalent in its comments, so no study depends on `k` existing.

```
# one key, six modes, no modal voice:
{s588v0.76^0.001'3.2e0
 s1621v0.83^0.001'2.09e0
 s3177v0.61^0.001'1.57e0
 s5253v0.22^0.001'1.28e0
 s7846v0.17^0.001'1.08e0
 s10959v0.41^0.001'0.94e0}
```

## The five studies

1. `01-Bronze-key.syn` — the anatomy; edge strike versus centre strike.
2. `02-Key-rattle.syn` — the sonaja; all seven parameters used and labelled.
3. `03-Materials.syn` — one geometry, four dampings, three strike positions.
4. `04-Key-chorale.syn` — a piece: keys, rattle, pad, bass, just intonation,
   four sections (intro / verse / chorus / coda), Loop off.
5. `05-Sonaja-study.syn` — a piece: the key rack as a drum kit (wood drums,
   bronze bells, glass shimmer), sub bass, FM pad, five sections.

## How the two layers relate

The **catalogue** (this folder) is notation: definitions travel by copying,
because syNo has no import between scores. The **voice** (`k`) is the engine
layer that makes dense writing practical: a shake of eight impacts × five modes
is forty oscillators, and the notation version would be forty lines per shake.
Both are kept, and each study shows both.

## What the voice does not do (yet)

- **No coupling.** Impacts are independent; keys do not pass energy to each other.
- **One body per event.** A rattle is many events; there is no per-voice tremor.
- **Fixed geometry.** A material changes damping, not the bar's ratios; there is
  no user-defined mode table yet.
- **No pitch sweep or random pitch** on `k` (a struck body keeps its pitch), and
  tuning scales do not quantise `k`: write Hz, or `k[n …]` degrees.
- **Contact transient is fixed.** 3 ms of seeded noise, high-passed at 2·f0;
  hardness is not yet a parameter.
- **No Help entry.** The in-app Help still documents `s t a q n i`; `k` lives in
  the Library entries and in this note.

## Next, in order

1. Hardness/mallet: excitation length and spectrum as a parameter.
2. A user-written mode table (`k588[ratios]`) so materials stop being a fixed list.
3. Coupling between keys, then the rattle as one body with a tremor.
4. Help chapter for `k` and `^`, and a chord-list reading (`k[c …]`).
