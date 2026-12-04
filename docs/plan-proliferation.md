# Proliferation · `P` · plan (not implemented)

A written translation of the HYLON **IMPRO** pod (`apps/hylon/src/impro-pod.js`
plus `packages/hylon-impro/model.js`): there the composer improvised on the
organ and the MIDI out was re-sent to other manuals as **echoes after delays,
transposed, with tails**. In syNo the stream is written instead of played, but
the idea survives: **every note is a seed; based on that note, derived notes
happen**. Working name: proliferation (one cell becomes many), after the unused
biological operator *polyembryony*. The seed stays audible: the note is
"rescued" and the derived notes orbit it.

## The IMPRO vocabulary, as found in the source

Patch line: `impro src I tap II 7 500 tap III 12 1000 rep 2 every 1500
stretch 1.25 tail 3`.

| clause | meaning |
|---|---|
| `tap DIV SEMITONES DELAY` | one echo: transposed, after a delay |
| `tapA COUNT DIVS SEMITONE DELAY` | arithmetic: the same leap and gap every step |
| `tapL COUNT DIVS SEMITONE DELAY [RATIO]` | geometric: leap and gap × ratio each step |
| `tapR COUNT [MAXINTERVAL] [MAXDELAY]` | random division, ±interval, ≤delay, redrawn for every key |
| `arpU / arpD / arpB COUNT DIVS STEP DELAY` | ladder from the note: up, down, up-and-back; `L` geometric, `R` random |
| `holdU / holdD / holdB / holdR DIVS MS [OCT]` | arpeggiate the keys held on the source, every MS, over OCT octaves |
| `rep N`, `every MS`, `stretch F`, `decay P`, `tail F`, `min MS`, `max MS`, `vel F` | globals: passes, pass spacing, time scaling, thinning, echo length, clamps |
| `src X` | source manual per group; a line may hold one group per manual |
| divisions `I II III IV P` | destination manuals (own timbre/register); `*` = every other manual |
| `fold` | echoes are folded into each division's range (P 24–55, manuals 36–96) |
| random | FNV draw seeded by (key serial, salt, clause kind): new for every played key |

Per note: each tap becomes `{division, midi=note+interval, delay}`, passes repeat
the chain at `(delay + pass·every)·stretch^pass`, `decay^pass` thins later
passes, and the echo gate is the held time × `tail`, clamped `min..max`.

## Translation to syNo: `P`

Uppercase `P` at the start of a scope owns the remainder, like the growth
letters. The seed is each written note (or each cell of a sequence); derived
notes are ordinary events, so the engine and every effect work unchanged.
Seconds replace milliseconds (syNo time is seconds); the seed note always plays
(default `keep1`); `division` destinations become **buses** (another timbre) or
a pitch register.

```
P s220'1                         # defaults: one echo +7 st after .2 s, seed kept
P4 s220'1                        # four constant echoes (+7 st each, .2 s apart)
P4L1.5 s220'1                    # geometric: leap and gap ×1.5 each step
P4? s220'1                       # random: seeded interval and delay per seed
P4d< s220'1                      # descending ladder from the note (arpD-like)
P4b s220'1                       # up-and-back ladder (arpB-like)
P4rep3every1.5stretch1.25 s220'1  # passes: (delay + pass·every)·stretch^pass
P4decay.8 s220'1                 # thin later passes
P4tail3 s220'1                   # echo gate = seed gate × 3, clamped .05–32 s
P4bus[choir] s220'1              # route the echoes to another bus (a "division")
P4oct2 s220'1                    # ladder spans two octaves
P4hold s220'1                    # arpeggiate simultaneous notes (holdU-like)
```

Compact law: `P<count>` sets the count; a single letter after the count picks
the family — `L` geometric, `R`/`?` random, `b` up-and-back, `d` down; tags
refine everything (`rep`, `every`, `stretch`, `decay`, `tail`, `bus[...]`,
`oct`, `keep0`). Long form (boids precedent) for dense cases:

```
P(4, i7, at.2, rep2, every1.5, stretch1.25, decay.8, tail3, keep1, bus[choir])
```

Defaults, hidden, from IMPRO: interval +7 st, delay .2 s, tail 1.5, rep 1,
decay 1, keep 1, count 3 (IMPRO pad count 5; syNo proposes 3 for written music).

## Decisions still open

1. Name: `P` (proliferation/polyembryony) or another letter?
2. Count default 3 or 5? Interval default +7 or scale degrees of the active `u`?
3. Timing default: echoes **after** the seed (IMPRO) or inside its gate?
4. `bus[...]` destinations: needed now (echoes to another timbre) or later?
5. `hold`: arpeggiate simultaneous notes (chords) — include in the first phase?
6. Random: redraw per seed (written, deterministic per event) — confirmed?
7. Live MIDI: syNo has no MIDI-in today. The written operator is phase 1; a
   Web MIDI input that feeds the same evaluator (the real impro pod) is phase 3,
   separate and larger. Do you want that path planned too?

## Phases

1. **Spike** in `experiments/`: pure `proliferate(note, spec, draw)` with the
   IMPRO maths (taps/families/passes/fold), event counts and determinism checks,
   and a rendered WAV of a written solo.
2. **Grammar**: `P` compact and long forms, validation and precise errors; tests
   for families, passes, randomness, clamps. No engine change.
3. **Library + docs + Help**: one study that "rescues" a written melody with
   proliferation; one with buses; one with holds.
4. **Live MIDI** (separate): Web MIDI in → note seeds → same evaluator, with the
   IMPRO pod options as a preset; the performance path of the organ piece.
