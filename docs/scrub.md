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
| `~`     | a silent slot                             | `~`                |

A negative speed plays that slice in reverse (`.6:-.3` reads backward from 0.6); the engine plays a cached reversed copy of the file.

A stretch step `p~f` preserves pitch: the source window is `d / f` seconds
from `p`, stretched to the step's output duration `d`. Without a hold, `d` is
the automatic scrub slice. `p:s` and `p~f` are mutually exclusive.

```sy
!stretch=wsola       # default: WSOLA, moderate factors
!stretch=paul        # extreme, spectral phase randomization
s[repo sample:0[0.2~8'2 0.6~32'6]]'10
```

The algorithm is score-global; each scrub step chooses its own factor. Stretched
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
