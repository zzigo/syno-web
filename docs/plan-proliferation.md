# Proliferation · `P` · plan (not implemented)

A note-derived transformation after the old HYLON impro pod: there, the organ
keyboard improvisation was transformed on MIDI out in real time — octaves,
ascending/descending/random intervals and many more options. In syNo the score
is written and deterministic, but the idea survives: **every note is a seed, and
based on that note something is derived**. Working name: *proliferation*
(one cell becomes many), close to the unused biological operator *polyembryony*.

## What it is not

`'arp` (arpeggio) already repeats a fixed set: the chord tones, in a written or
seeded order, on a sixteenth grid. It needs a chord and it reorders, it does not
derive. Proliferation instead takes **any note** (a single tone, a sequence
cell, a group, a chord tone) and grows additional notes from it using
intervals, registers, directions, timing and probability.

| | `'arp` | `P` (proposed) |
|---|---|---|
| source | chord voicing | any note, per cell |
| material | chord tones | interval set or scale steps |
| shape | order / repetition | count, direction, register spread, recursion |
| timing | fixed sixteenth grid | inside the gate, after it, or as a lead-in |
| random | seeded order (`?`) | seeded direction, interval, count, probability |
| anchor | — | the original note can stay as the anchor ("rescue the note") |

## Proposed surface (one letter exposes the defaults)

Uppercase `P` at the start of a scope owns the remainder, like the growth
letters: `P …sound/scope…`. Bare `P` uses every hidden default.

```
P s220'1                  # 3 derived notes, upward, inside the gate, original kept
P4 s220'1                 # four derived notes
P4i[2 5 7] s220'1         # interval set, semitones or scale steps
P4i[2 5 7]d< s220'1       # descending
P4i[2 5 7]d? s220'1       # seeded random direction
P4i[2 5 7]at2 s220'1      # after the seed note, not inside its gate
P4i[2 5 7]oct0>2 s220'1   # spread over two octaves while proliferating
P4?3i[2 5 7] s220'1       # each seed proliferates only 30% of the time
P4d2 s220'1               # recursive: derived notes proliferate again (depth 2)
```

Compact form (defaults law, like `G583`): `P<count><spread><direction>` — e.g.
`P432` = four notes, spread 3, direction table 2 (upward). Long form uses
two-letter tags (boids precedent) so the grammar never collides:

```
P(4, sp3, dr2, i[2 5 7], at2, vel.6, keep1)
```

Parameters to decide:

| tag | meaning | proposed default |
|---|---|---|
| count | derived notes per seed (1–64) | 3 |
| `i[…]` | interval set: semitones or degrees of the active `u` scale | scale steps |
| `dr` | direction: asc / desc / alternating / seeded random | upward |
| `at` | timing: inside the gate (subdivide), after it, before it | inside |
| `sp` | register spread / octave span | 1 |
| `vel` | velocity of derived notes (original = 1) | 0.6 |
| `keep` | keep the original note as anchor | 1 |
| `?N` | probability per seed | 1 (always) |
| depth | recursion bound | 1 (no recursion) |

## Evaluation

- Derived notes are ordinary events: the engine and every effect work unchanged;
  the evaluator builds them from the seed's pitch, onset, gate and seed stream.
- Determinism: one seeded stream per scope + cycle, the same family as `?`, `~?`
  and growth. Same score, same seed, same stream.
- Scope: per cell of a sequence (each cell is a seed) or once per group, like
  `?N[…]` granularity. A chord seed may proliferate each tone or the whole chord.
- Inside `?N[…]`: `?3[P4i[2 5 7]…]` = the proliferation itself is conditional.
- Musical input to the next phase: the "rescue the note" reading means the seed
  stays audible as the anchor and derived notes orbit it; the alternative
  "replace" mode is a flag.

## Relation to the old impro pod

The impro pod transformed MIDI **in performance**, so the source was a stream of
played notes. syNo has no MIDI input today; its live input is audio (`i`), which
does not carry note events. So the written score is the first phase; a live
MIDI-in path (and the real-time transformation of the impro pod) is a later,
separate project. The `P` operator is written so that a future live-note source
can feed the same proliferation evaluator.

## Phases (when the plan is accepted)

1. **Spike** in `experiments/`: pure `proliferate(note, spec, draw)` evaluator,
   event-count and determinism checks, a couple of WAV renders.
2. **Grammar**: compact + long form, validation and precise errors; tests for
   intervals, directions, timing, probability (no engine change).
3. **Library + docs + Help**: one study (single tone, sequence, chord, recursive).
4. **Live MIDI** (separate): an input path that produces note events, then
   route them to the same evaluator; the impro-pod options become a preset.

## Open questions for the composer

1. Name: `P` (proliferation / polyembryony) or another letter?
2. Defaults: which count, interval set (scale steps or semitones), direction?
3. Keep the seed note by default (rescue) or replace it?
4. Timing default: subdivide the gate, or play the derived notes after it?
5. Recursion: allowed with a depth, or never?
6. Per-cell or per-scope default granularity in a sequence?
7. Is the live MIDI-in path wanted now, or is the written operator enough for
   the paper/performance first?
