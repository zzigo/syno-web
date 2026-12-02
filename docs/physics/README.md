# Physical models

Status 2026-12-02: catalogue opened, two executable studies, no engine change.
`library/physics/` — Library → **Physical models**.

## What this family is

Studies that synthesise an *object that vibrates* instead of an oscillator that
holds a pitch: a bronze key, a shaken ring of keys. The sound is built from the
object's mode set (inharmonic partials, each with its own damping), so the
materials are physical rather than timbral.

## Why the seed example cannot ship as a script

The starting point was a self-contained DataviewJS snippet that drew a random
spectrum and played it. It cannot become a syNo library asset as written:

- **Determinism.** `Math.random()` picks the partial ratios. Since 2026-11-22
  there is one seeded PRNG and no `Math.random` in the compiler or generators;
  the same score and seed must give the same event stream on every backend. A
  physical model must be *written* (or seeded through `?`), not rolled.
- **One engine.** A private `AudioContext` voice cannot enter a `{}` bus, an
  effect chain, spatial `p`, capture, WAV render or the FOLD mapping. Those are
  properties of the compiled event stream, not of a sound in isolation.
- **Scores are data, not code.** Every value has to be validated by the
  compiler before it sounds; embedded JavaScript is exactly what the notation
  exists to avoid.

So "a physics asset" is either **notation** (now) or an **engine voice with a
parameter grammar** (later). Never a script inside a score.

## What today's notation already expresses

| physical fact | syNo |
| --- | --- |
| mode set | one `s` per mode, literal Hz (a bus keeps them simultaneous) |
| per-mode damping | each voice's own gate — higher modes, shorter gates |
| decay *shape* | one GEN table `decay=[0:1 25:.37 …]`, applied as `v3[decay]`; the table is normalised and stretches to each gate |
| strike position | per-mode amplitude weight — a mode with a node where you strike is silent |
| impacts | groups with onset offsets; the rattle is a stream of strikes, not a waveform |

`01-Bronze-key.syn` demonstrates all five (the same key struck near one end and
in the middle: the centre strike kills modes 2 and 4). `02-Key-rattle.syn` is
four keys of different length shaken with written impact times.

## Parameters: the seed's two, and the ones physics adds

| seed parameter | physical reality | in the studies |
| --- | --- | --- |
| `partials` | number of modes of the bar | 5 per key |
| `fundamental` | f0 = mode 1 | 466–740 Hz (key length) |
| — | inharmonicity: free–free bar ratios 1 : 2.756 : 5.404 : 8.933 : 13.34 | fixed literals |
| — | material: ratio set and Q (bronze / steel / glass) | not yet differentiated |
| — | per-mode damping (higher modes die faster) | per-mode gates |
| — | strike position (node kills a mode) | amplitude weights |
| — | key count, rattle density, impact timing | 4 keys, 10 impacts per shake |
| — | strike velocity | fixed; a candidate for `v` scaling |

That is six or seven real parameters, not two — the intuition that the physics
will supply more knobs is correct, and several are not "knobs" but structural.

## Two layers of "PS assets"

1. **Catalogue (this folder, now).** The instrument is a definition block inside
   each score (`keyEdge=(…)`, `keyA=(…)`). syNo has no import between scores, so
   reuse means copying the block — the same way the drumset and chord
   definitions travel in `library/chords/` and the pieces. Cost: zero; risk: zero.
2. **Engine voice (later).** A first-class primitive with a parameter grammar,
   so a score *calls* it (`name(...)` or a compact digit form) instead of
   restating it. This is what "PS assets callable as instruments" means in syNo
   terms, and it is a product change: parser, types, engine, Help, tests.

**Recommendation: stay in layer 1 until one instrument earns layer 2.** It earns
it when (a) the notation explodes — a dense rattle multiplied by per-key
definitions, (b) we need key-to-key coupling or a real attack transient, or
(c) we need damping decoupled from the gate.

## Known limits

- **No exponential amplitude ramp.** `v` accepts `>` and `<` but not `^`; only
  sweeps on other parameters take the exponential direction. The GEN decay table
  is a five-segment linear approximation — convincing for a short ring, visibly
  segmented on very long decays. Adding `^` to `intensity()` is the smallest
  language change that would fix it.
- **No coupling.** Impacts are independent; keys do not share energy.
- **No attack transient.** The sound starts at full amplitude; there is no
  strike noise or contact time.
- **Ideal, not measured.** The ratios are the uniform free–free beam, not a
  particular key. A measured set would be better data, and belongs in a table
  with a provenance note.

## Next steps, in order

1. Damping/density series: the same key at three `decay` tables (bronze, steel,
   aluminium foil).
2. Rattle density as a seeded `?` impact count instead of a hand-written shake.
3. Exponential `v` (`^`), then revisit the decay tables.
4. Modal engine voice: generalise the existing `n[c …]` resonator bank
   (noise → narrow bandpasses) into an arbitrary inharmonic Hz list with
   per-mode Q and an excitation burst — that is modal synthesis proper, and the
   likely first honest "PS asset".
