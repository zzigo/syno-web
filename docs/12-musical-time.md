# Musical time: figure shifts and silent gaps

Onsets used to be seconds only. Written figures now work as time too.

```
s100
n4s100        # a quarter note later: 1 s at 60 BPM, .625 s at 96 BPM
n8s100        # an eighth later
n4(s100)2     # shift a whole group
n1)10~        # a silent gap of ten whole notes (n1 = whole note); ~ closes it
n4)2          # a silent gap of two quarters
```

Rules:

- `n` is a note figure (n1 whole, n2 half, n4 quarter, n8 eighth…), `b` is
  a beat figure; both resolve with the written tempo `!b`.
- A figure immediately followed by an action (`n4s100`) is a **shift**.
- A figure followed by `)N` is a **gap**: N copies of that figure of silence,
  an optional trailing `~` is accepted.
- A noise atom alone (`n1'0.2`) is still a noise atom: the figure rule only
  applies when a sound follows the figure directly.

Deterministic, like every written time. No new operator: this is the existing
temporal header with figures instead of seconds.

In a sample-instrument group with a base unit, a written note figure replaces
only that cell. Unmarked siblings return to the base, and nested brackets
subdivide their slot:

```syno
ban[pc [0 2'n4 4 5'n2 7 [9 11]]:n8]
```

Here `2` lasts n4 and `5` lasts n2; `0`, `4` and `7` last n8, and `9`/`11`
last n16. Dotted figures such as `'n4.` also work. In a flat instrument list
without the grouped base unit, per-note durations still persist until renewed.

Only inside a `pc` list (including its nested groups), runs, rests and brackets
may touch: `ban[pc[0~~[te][ee]34.stacc]:n8]`. Each `~` still consumes a slot,
and `[te][ee]` is two consecutive subdivided slots. `te` and `ee` are pitch
runs, not row names. A suffix on a run applies to its last note: `34.stacc`
is `3 4.stacc`. Other list types keep their existing separators and meanings.


Delay time accepts the same figures as note gates: `dn1`, `dn8`, `dn3`,
`db2`, `dn8.`, `dn8*3+3+2`. Numeric `d3` remains three seconds. The figure
resolves at the written `!b` when compiled; the existing 0.001–9 second delay
bounds still apply. At 120 BPM, `dn1` is 2 seconds, `dn8` is .25 seconds,
and `dn3` is 1/6 second (one third of a beat, following syNo's tuplet rule).
The same parser serves voice/call suffixes, grouped output, local note
modifiers, timed combs and feedback returns. Paths may mix figures and
seconds: `dn8>n4`, `dn8>.4`; paired feedback times use `dn8,n4`.

Future proposal, not implemented: a delay talea `d[. . . x . . . x]` could
select echo taps on a musical grid. This is a rhythmic multi-tap delay, rather
than changing one delay time at successive source events. Products such as
[AudioThing Things – Taps](https://www.audiothing.net/effects/things-taps/)
already expose editable, tempo-synced tap patterns. Still to decide for syNo:
which mark supplies the grid or total, whether the first cell is zero-time or
one unit later, per-tap gain/pan, and whether feedback repeats the whole pattern
or individual taps. The current bracket reader accepts some `d[...]` forms, but that does not
create a tap pattern: delay sequences are not among the emitted parameter
sequences. A dedicated representation and DSP are still pending. No talea
syntax or DSP was added in this change.
