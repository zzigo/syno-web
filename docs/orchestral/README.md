# Instruments

Status 2026-12-14: **18-gt** (classical guitar), **19-vl** (violin) and the
folder-backed sample instruments **piano**, **choir** and **bandoneon** are registered.
Library → **Instruments → 04 keyboard / 05 free reeds / 06 plunged / 10 vocal / 20 string**.

## Naming

The core language stays one character per operation. A *modeled instrument* is a
named sound function of two or three letters (`gt`), so the library can keep the
composer's own catalogue without touching the grammar. A *sample instrument* is
a generator head backed by a folder `instrument.json`; the model/sample choice is
metadata, not a separate category:

```
gt=k*(82.41),12,*(0.2),n     # f0, then pluck position; defaults in parentheses
gt82.41,0.08'3v4r6           # low E, near the bridge
gt110,0.3'2v4                # A, near the soundhole
```

Definitions are copied between scores (there is no import); each Library entry
carries its own definition and may be dragged into a file.

Folders mirror the instrument catalogue and keep their numbers: `04-keyboard`,
`05-free-reeds`, `06-plunged`, `10-vocal`, `20-string` (plus the reserved orchestral folders).
In the Library each becomes a subfolder of **Instruments**. The fixed numbers 04,
05 and 10 identify the piano, bandoneon and choir folders and their catalogue
positions; do not renumber them.

## Sample instruments · 04 keyboard, 05 free reeds and 10 vocal

`library/orchestral/04-keyboard/piano/instrument.json` and
`library/orchestral/10-vocal/choir/instrument.json` are the source of truth for
the piano and choir sample banks, aliases, defaults, vowel/voice facets and
dynamic layers; `library/orchestral/05-free-reeds/bandoneon/instrument.json` is
the source of truth for its modes, dynamic layers, sample roots and individual
timecodes. The runtime registry is generated from those files and the same JSON
files are served from the Library as the manifests the browser fetches. The audio
remains on the same-origin sample service at `/samples/lib/piano/`,
`/samples/lib/choir/` and `/samples/lib/bandoneon/`.

```syno
piano                       # bare generator head
pno[c c c7+ f g7]           # chord list, pad by default
choir                       # default male ah forte
cho.oh [n c a f]            # head vowel, inherited by the phrase
choir[n4 c.ah d.oh f g a.ah] # stateful vowel articulations
cho[n c e g]v4              # v (volume) is dynamics; d stays delay
ban[n4 c4 a4 f4]            # bandoneon, SUSTAIN/MF default
ban.oct[n4 c3 a3]           # OCTAVE (short takes)
ban.tro[n4 c4 a4]           # TREM OCT
ban.stacc[n4 c4 a4]         # STACC; MF falls back to F
ban.breath                   # unpitched unique sound
```

Full bank names are also heads (`choir_m_eh_p`, `choir_f_ah`, …). Dot vowels
select the choir articulation; chord alterations such as `a.#9.oh` and local
`.d.2` delay keep their own dispatch. `v` chooses the closest available recorded
layer and always supplies gain; piano has no dynamic layers. Wildcards `.?` and
`v?` vary vowels and volume. The bandoneon adds stateful mode selectors
(`.oct`, `.oct.l`, `.tro`, `.trw`, `.trh`, `.jmp`, `.rep`, `.stacc`, `.sus`) and
unpitched mechanical one-shots (`.breath`, `.btn.l`, `.btn.r`, `.blow`, `.lija`,
`.tacon`, `.vomito`). Its `v` 0–9 uses P/MF/F recorded layers anchored at 3/5/6;
STACC has P/F and maps MF to F. Each event is taken from its timecoded sprite
slice, choosing the nearest recorded root. FX variants are chosen deterministically
from the seed, event id and cycle. The precise schema, limits and proof are in
[`docs/30-internal-samples.md`](../internal-samples.md).

## Timecoded sprites

The bandoneon audio is a set of sprites, not one file per note. The source data
in `bandoneon/instrument.json` lists the start/duration of each individual sound
under its mode/layer bank; the top-level maps still expose the original sprite
files. At playback the event selects its nearest recorded root and the engine
starts the buffer at that root's timecode for at most the recorded duration.
The written syNo gate still cuts the voice, and the ordinary nearest-root/
`playbackRate` transposition applies. The `.oct` mode uses the source's short
octave takes; `.oct.l` exposes the recorded long takes.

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
