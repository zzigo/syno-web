# Combinatorial logic · timbre and behaviour

Form and complexity are two axes; this is the third: **which synthesis and
behaviour combinations the current score can grow into next**. The engine is
data, not prose. It reads the score state, renders candidates, compiles each
one, and returns them from simplest to most complex. A model can then choose a
combination instead of inventing invalid syntax.

## Real syNo, not a generic synth

Some conventional spellings do not exist in syNo:

| idea | syNo |
| --- | --- |
| `a + s` (sum two oscillators) | a group `(a220 s330)` or a shared bus `{a220 s330}` |
| `sh` / `ah` (sample & hold of sine/saw) | `hold(signal, pulse)` in the signal layer; compact synth S&H is a held noise on a control, `f5:n1:q4i2` |
| `a:s` / `s:t` ratios | FM carrier : modulator, e.g. `a220:s330i3` (3:2) |
| `k` physical resonator | the modal body `k220,12,0.2,n` (material `n`/`t`, modes, pluck position) |
| resonator | `j[220:1 440:0.5]` after a sound or a bus |
| feedback | `{…}g…` |

## Ladder

- **L0** sources: `s`, `t`, `a`, `q`, noise, physical body.
- **L1** one relation or insert: FM pairs and ratios, filter, **eight distortion families** (`x6` soft, `x6,2` hard, `x6,3` wavefold, `x6,4` wrap, `x6,6` fuzz, `x8,7` octave), delay, reverb, chopper, pan, pan sweep, audio-rate AM, parallel group, bus.
- **L2** one mechanism: cascade, parallel FM, sample & hold, cutoff sequence, bus filter, bus filter + S&H, modal body, physical body through filter, **convolution**, **sample vocoder**, **scrub forward/reverse**, **scrub hold/speed**, **Paulstretch scrub**, two-band feedback with drive.
- **L3** one composite: FM into a body, FM + distortion, AM + fuzz, FM + convolution, convolution + distortion, scrub + distortion, vocoder into a vowel filter, feedback with internal distortion, physical body into wavefold, random pitch, talea.
- **L4** mixed techniques: FM + S&H + body + feedback, parallel FM + body + S&H, FM + convolution + distortion + S&H, scrub + convolution + feedback, vocoder + feedback + distortion.

Every entry carries `level`, `family`, `syntax`, `requires`, `used` (already in
the score) and `valid` (it compiled). Higher is not better; it is more
differentiating.

## Commands

```sh
npx tsx tools/combi/explore.ts library/autocode/10-Formal-macroform.syn --hz 220 --max 4
npx tsx tools/combi/explore.ts <file> --random 8
```

The first list is the state of the score and its possible next cells; the
random mixes are seeded, compiled, and reproducible. A host can use the same
`randomCombination(context, level, seed)` to produce complex timbres when the
model's proposal is too plain, and the model can receive the unused L2–L3
entries as an actionable menu.

## Current limits

- The catalogue is a curated ladder, not the full cross-product. Compositional
  explosion is controlled by the level budget.
- Sample vocoder, convolution and scrub entries use the score's own sample when
  present; otherwise they are marked `needs a sample` and use the canonical
  `github:yaxu/clean-breaks amen` template so the shape can be inspected and
  compiled before a repo is chosen.
- The engine validates syntax and event production, not musical quality; the
  law probe and the critic still decide.
- Integration into the development prompt is the next step; today it is a
  callable host tool and a testable core module.
