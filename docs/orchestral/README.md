# Orchestral instruments

Status 2026-12-02: **18-gt** (classical guitar) and **19-vl** (violin) are
registered. Library → **Orchestral instruments → 06 plunged / 20 string**.

## Naming

The core language stays one character per operation. An *instrument* is a
named sound function of two or three letters (`gt`), so the orchestral library
can keep the composer's own catalogue without touching the grammar:

```
gt=k*(82.41),12,*(0.2),n     # f0, then pluck position; defaults in parentheses
gt82.41,0.08'3v4r6           # low E, near the bridge
gt110,0.3'2v4                # A, near the soundhole
```

Definitions are copied between scores (there is no import); each Library entry
carries its own definition and may be dragged into a file.

Folders mirror the orchestral catalogue: `01-wooden`, `02-brass`, `03-perc`,
`04-keyboard`, `05-free reeds`, `06-plunged`, `07-electro`, `10-vocal`,
`20-string`, `30-historic`. In the Library each becomes a subfolder of
**Orchestral instruments**; the first one is `06 plunged`.

## 18-gt · classical guitar

A plucked string is a modal body (`k`) with a **string family** instead of a
bar material:

| webTar (the source hero) | syNo |
| --- | --- |
| mode n at n·f0 | harmonic ratios 1, 2, 3 … |
| pluck amplitude `2h·sin(nπx)/(n²π²x(1−x))` | `abs(sin(nπx))/n²`, normalised |
| damping `0.18·n^1.35` | mode T60 = gate · n^−1.35 (nylon) |
| pluck position x (0 bridge … 1 nut) | third modal parameter, `k…,12,0.08,n` |
| pickup at 0.2, body low-pass, bass shelf | not modelled; the Filter `f` and reverb `r` cover it |
| touch harmonics, whammy, multiphonics | not modelled |

Materials: `n` nylon (12 natural modes), `t` steel (16). The written gate is
the fundamental's T60; every partial decays at `n^−1.35` of it.

Timbre is the pluck position: near the bridge the low partials weaken and the
attack is bright; `0.5` puts a node on every even mode; `0.2` (one fifth of
the string) nulls mode 5. Same law as the hero, same missing-partial behaviour.

The study shows, in order: three pluck positions on the low E, the six open
strings, a strummed four-chord progression (`k[c am7 dm7 g7 c]…'strum.03`), a
short melody, and the same chord sul ponticello versus near the soundhole.
Lines whose atom carries `_` (`k_`, `gt_`, `vn_`) are the ones the Score pod
notates; everything else stays in the event stream.

## Discrete equivalent

Every instrument keeps its oscillator version in the file's comments, so a
study never depends on the modal body existing:

```
{s82.41v0.42^0.001'3e0 s164.8v0.17^0.001'1.17e0 s247.2v0.08^0.001'0.69e0 …}
```

## 19-vl · violin

One body, two excitations, one contact point:

- `vn` — **arco**: one oscillator carries the bow-contact harmonic law
  `|sin(n·π·β)| / n` (β = where the bow touches, 0 bridge … 1 fingerboard),
  through a small body-resonance bank (≈280 / 460 / 2800 Hz). The gate holds it;
  there is no per-mode decay. The written spectrum is a PeriodicWave, so it is
  one oscillator per note, not sixteen.
- `vnp` — **pizz**: the modal plucked string from 18-gt (nylon family).

```
vn196,0.06'2.4v4     sul ponticello (bright)
vn196,0.20'2.4v4     ordinario
vn196,0.42'2.4v4     sul tasto (dark; 0.5 nulls the even harmonics)
vnp196,0.20'1.2v4    pizzicato
```

The technique vocabulary is only β plus the family: `sul tasto` and `sul
ponticello` are the two ends of the same continuous number, which is exactly how
the physics behaves. Measured offline, brightness (first-difference RMS) is
0.138 at β = 0.06, 0.076 at 0.2 and 0.065 at 0.42, and the arco voice holds its
level while the pizz decays.

Not yet: vibrato/bow pressure as parameters, col legno, harmonics touch points,
and printed technique glyphs in the score pod.

## Next

`19-vl` (violin) needs bowing — a sustained excitation — rather than a pluck,
so it is a different family (continuous energy injection), not another pluck
position. The folder structure and the naming convention are ready for it.
