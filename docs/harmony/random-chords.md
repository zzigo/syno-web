# Random Chords & Chord Unions · `?/?` · `?+?` · `+`

Implemented 2026-11-28, extending syNo's `[c ...]` chord module.

## Grammar & Syntax

Inside `s[c ...]`, chord expressions allow seeded stochastic choices and harmonic summation (polytonality / macroharmonic collections):

```syno
s[c ?/? ?+? c+g/eb warmChord+?/?]
```

### Random Root & Quality: `?`
`?` selects a random root from the 12 chromatic pitches (`c`, `c#`, `d`, `eb`, `e`, `f`, `f#`, `g`, `ab`, `a`, `bb`, `b`) and a quality from a curated vocabulary:
- Triads: major (`''`), minor (`m`), diminished (`d`), sus2 (`.2`), sus4 (`4`), add6 (`6`)
- Sevenths & Extensions: dominant 7 (`7`), major 7 (`7+`), minor 7 (`m7`), minor 11 (`m11`), major 9 (`7+9`), diminished 7 (`d7`)

### Random Bass: `/?`
- `?/?`: random chord quality and root over an independent random bass.
- `?/eb`: random chord quality and root over a fixed Eb bass.
- `c/?`: fixed C major chord over a random bass.

### Chord Unions: `+`
`+` sums between one and four chords or named collections into a single expanded collection (`collection: true`):
- `?+?`: union of two independent random chords, voiced across the two Alberti hands.
- `c+g`: polytonal union of C major and G major (C, E, G, B, D).
- `c+g/eb`: combined chord with an explicit designated lowest bass note (Eb).
- `warmChord+?/?`: combines a user-defined microtonal/modal collection (`[n 1 3 5 ...]`) with a random chord and bass.

## Determinism & Loop Lifecycle

Random selections are seeded using `seed`, note ID, and loop `cycle`.
- Recompiling with the same seed produces the exact same sequence of chords.
- In playback, each loop cycle draws a fresh, deterministic set of chords.
- When `?` or `/?` is present, `result.randomTimeSource` is marked so the runtime automatically refreshes the harmony at the next loop cycle.
