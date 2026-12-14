# visual temporal functions

Open **Library → Image → Dome → 10 · Breathing symmetry**. Lessons 10–15 extend the earlier perceptual procedures with temporal functions. They are also in Help → guide → perception; searching commands in the Visual context finds their operators and math functions.

```syno
breath=[=.5+.5*sin(tau*.1*$t)]
v[
 R0>360(S6(p.025x.3>.7>.3v[=2+5*breath]'20))
]
```

The named function changes intensity; ordinary `>` paths still control radius and angle. There is no new operator letter. Inline `[=expression]` and bracketed `[name]` references reuse the existing control expression evaluator. Definitions must precede their use.

## clocks

| source | meaning |
| --- | --- |
| `$t` | Written score time, in seconds, including earlier sections and onsets |
| `$e` | Elapsed seconds inside the owning visual event or process |
| `$u` | Normalized owner time, from 0 to 1 |

Field and mark controls use their event clock. Geometry and composition controls use their complete process clock, including delayed children and local semicolons. A receiver suffix owns the accumulated body duration; later suffixes do not stretch earlier controls. Selected-section audition retains the originally resolved curves rather than recomputing them from zero.

For example, `R[=60*$t](...)` has a globally determined angle at each section, while `R[=60*$e](...)` starts at zero when that process begins. Global here means written time within a score execution; it is not wall-clock time or an external live controller.

## destinations

Functions work on field frequency, carrier/modulator phase, PM depth, intensity, mark size and x/y position, R/M angles, S/M folding strength, and K/D/O/W composition amounts. Existing units and bounds apply: phase is radians, R/M angles are degrees, mark coordinates use the unit-radius master disc, intensity is 0–9, opacity is 0–1 and displacement is -1–1.

```syno
v[R[=360*$u](p.025x[=.5+.1*sin($e)]v4'8)]
v[s12p[=tau*.15*$e]:s3i[=2+sin($e)]v4'8]
v[(s12v9'8)O[=.5+.5*sin($e)]]
```

Use a numeric path or one function for each control; do not append `>` endpoints to a bracketed expression. Onsets, durations and cyclic-symmetry order `S` keep their existing numeric syntax. S remains one integer from 1 to 32.

## expressions and limits

The supported math is the existing `+ - * / ^`, parentheses, implicit multiplication, `sin`, `cos`, `abs`, `min`, `max` and `clip`. Named controls, numeric constants and GEN readers are available. A bare GEN table in a visual control follows owner-normalized time. A function reader such as `shape($u)` uses the existing GEN/control-reader semantics.

Use `clip(value,min,max)` to keep a function within the destination's range. The compiler rejects invalid evaluated values rather than silently changing their scale. Independent visual controls reject growth variables. Linked templates inside growth can read their excitation’s node values; see [Growth visuals](growth-visuals.md). Random draws, live audio/MIDI/voice sources and stateful audio processors such as `follow` or `lag` remain unavailable. Seeded spatial noise remains the `n` field. `$e` is a visual clock; it does not become a new general audio-control source.

These functions compile into the existing piecewise-linear control curves: nominally 100 samples per second, at most 8193 points per curve and 262144 control points per compilation. Longer curves therefore have coarser spacing. Validation checks the emitted points, and preview/export interpolate those same curves. This is bounded control-rate automation, not an analytic shader program or an audio-rate formula evaluator; avoid using it to synthesize unresolved temporal flicker.

## image and sound

Lesson 14 feeds one named global `$t` function to independent image and audio generators, with explicit scales. Sharing the function does not make the points generate audio.

Lesson 15 uses `s!`: the actual field generator sends audio at its written frequencies. Its phase, frequency, index and intensity use the same resolved curves as the image. The audio oscillator evaluates the field at sample rate while its AudioParams follow those control curves. Geometry, masks and image compositing remain visual transformations.

Inline visual-only control edits preserve musical identity when written timing is unchanged. Unused control/scalar declarations do not contribute to audible identity. A named function used by audio or a marked field remains part of that identity; editing it affects its audible consumers.

## progression

| lesson | comparison |
| --- | --- |
| 10 | Named breathing function together with numeric `>` trajectories |
| 11 | Carrier, modulator and opposing phase functions |
| 12 | Global, elapsed and normalized clocks |
| 13 | Fixed-reference contrast with periodic opacity |
| 14 | Shared global function, independent generators |
| 15 | Actual marked-field audio send with resolved function curves |

These are rendered stimulus procedures. A varying contrast function does not estimate a perceptual threshold or guarantee an observer response.
