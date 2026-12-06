# Scrub — reading a sample like a tape loop

A sampled sound can be scrubbed: instead of playing the file once from the
start, it plays from a list of positions, each a fraction `0..1` of the file,
like dragging a tape head. The scrub list is written in square brackets
**immediately after** a sample token and reuses syNo's sequence grammar.

```
s[switchangel/pad swpad:0[(0.1)2 .25'3 (0.7)2 0.8:1.5]]'8
```

Scrub steps:

| form    | meaning                                   | Strudel equivalent |
|---------|-------------------------------------------|--------------------|
| `p`     | play from position p (0..1)               | `p`                |
| `(p)N`  | repeat position p, N times                | `p!N`              |
| `p'd`   | hold position p for d seconds (`'n4`/`'b1` musical) | `p@d`     |
| `p:s`   | play from p at speed s (-16..16)          | `<p:s>`            |
| `p~f`   | stretch a grain from p by factor f        | —                  |
| `p~pf` / `p~wf` | same, with Paulstretch / WSOLA for this step only | — |
| `p~pF.wN.rN.sN.f` | Paulstretch window / phase randomization / stereo spread / freeze | — |
| `p~f:s` | stretch, then transpose by speed s (pitch × s) | — |
| `p:s>e` / `p:s^e` | speed glides from s to e across the step (linear / exponential) | — |
| `?[a:b]` / `?[a b c]` | any part of a step drawn per event and loop | — |
| `~`     | a silent slot                             | `~`                |

A negative speed plays that slice in reverse (`.6:-.3` reads backward from 0.6); the engine plays a cached reversed copy of the file.

A stretch step `p~f` preserves pitch: the source window is `d / f` seconds
from `p`, stretched to the step's output duration `d`. Without a hold, `d` is
the automatic scrub slice. `p~f:s` combines both: the stretched grain is read at
speed s, so `0~p140:2'6` is a freeze an octave up that still lasts 6 s.

A glide `p:s>e` (linear) or `p:s^e` (exponential, even in pitch) moves the
playback speed from s to e during the step: `0.4:1^2'0.3` is a tail that slides
an octave up. Both speeds keep one direction. Glides also apply to transposed
stretches: `0~p60:1^2'4`.

```sy
!stretch=wsola       # default: WSOLA, moderate factors
!stretch=paul        # extreme, spectral phase randomization
s[repo sample:0[0.2~8'2 0.6~32'6]]'10
```

The algorithm is score-global by default; each scrub step chooses its own factor,
and `p~pf` / `p~wf` choose the algorithm for that step alone, overriding
`!stretch`:

```sy
s[repo sample:0[0.2~p24.w4096.r9.s5'6\
                0.6~w4'2]]'9
```

For Paulstretch, `.w` selects the FFT window (256–8192 samples), `.r` the phase
randomization (0 = original phase, 9 = fully random), `.s` the stereo phase
spread (0 = shared, 9 = independent) and `.f` freezes the source frame while the
phases continue to move. Their values may be `?[...]` brackets like the other
scrub parts, so the texture changes per event and loop: `[0.2~p24'6 0.5~w2'2]` freezes one grain and moderately stretches
the next in the same voice. Stretched
windows are cached per file, algorithm, position, factor and output duration.
Paulstretch uses seeded phases, so the same seed produces the same buffer. Groups accumulate every attribute: `(0.8'3:1.5)2` is "from 0.8, hold 3 s,
speed 1.5, twice". A position may be a variable: `@p` with `@p = 0.33`.

## Timing

The scrub list divides the sound's gate (`'8` above = 8 seconds). Steps
without an explicit hold share the remaining gate equally; a `p'd` step takes
exactly d seconds. Each step starts a buffer sub-source at `position × file
duration` and plays its slice at the step's speed. There is one sub-source per
non-rest step.

## github: shorthand

A repo may be written Strudel-style as `github:owner/repo`, or bare as
`owner/repo`. Both resolve to `raw.githubusercontent.com/owner/repo/main/
strudel.json` (with a `master` fallback). The manifest's bank names are
arbitrary — `switchangel/pad` exposes the bank `swpad`, addressed `swpad:0`,
`swpad:1`, … Samples stream on first play.

See library/advanced/04-Scrub-tape.syn.

## Random parts of a step

Position, hold, stretch factor, speed and glide end each accept a seeded random
bracket: `?[a:b]` draws inside the interval, `?[a b c]` chooses one value.
Positions and holds are uniform; stretch factors and speeds are log-uniform, so a
range is even in ratio (in pitch). Draws depend on the score seed, the event and
the loop, so repetitions of a group differ and every loop renews them:

```sy
(s[repo bird:0[?[0.3:0.45]:?[0.9:1.12]^?[1.6:2.1]'?[0.15:0.35]]]'0.6p?)12
s[repo pad:0[0.5~p?[60 140]:?[0.5 1 2]'4]]'4
```

A random speed keeps one direction and excludes 0 (`?[0.8:1.5]` or `?[-2:-0.5]`).
