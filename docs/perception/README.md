# perception

Open **Library → Perception** on the dev app. WORLD opens with each score; use **M** for the flat domemaster and **D** for the spectator view. Start with Loop off and the whole piece selected. Help → guide → perception contains the same editable examples; Help → commands lists their syntax as **command · explanation · type · where**, with explanations of at most fifteen words. Filter context to Visual to distinguish reused letters from audio and growth operators.

These are executable procedures built from existing native grammar, rather than new glyphs. The `.syn` files in `library/perception/` own the scores; `scripts/perception-lessons.mjs` supplies registration and teaching notes. `node scripts/sync-library.mjs` updates Library, served copies and Help together. The commands index then derives its references automatically.

## differential motion: lessons 01–04

1. **One orbit**, 16 s. One point completes a turn every eight seconds. Change only the final `R` angle and compare the return time.
2. **Differential ensemble**, 16 s. Four explicit trajectories use rates 1:2:3:4 at fixed radii. Inspect the split at four seconds and the common ray at eight seconds.
3. **Rate laws**, 32 s. Compare consecutive rates with odd rates 1:3:5:7 in two sixteen-second sections. Keep radius, point size, level and period unchanged. Odd rates share the opposite ray at four seconds.
4. **Break and return**, 24 s. Only the fourth point misses the eight-second alignment by thirty degrees. All recover at sixteen seconds, followed by an eight-second hold. Replace `1380` with `1350` to remove the perturbation.

The authoring rule is `angle(i,t) = -90 + 360 × rate(i) × t / 8`. For a sixteen-second score, write each endpoint as `-90 + 720 × rate(i)`. It is expanded into ordinary numeric paths: syNo does not evaluate this indexed expression inside `v[]`. A runtime ensemble operator with arbitrary rate/phase/radius laws remains future work. These original studies use Whitney’s differential-motion procedures as a reference, without assuming musical consonance or an emotional response.

## adaptation: lessons 05–06

5. **Stationary adaptation**, 22 s. Twelve seconds of stationary grating, two seconds of uniform rest, eight seconds of uniform test. A small fixation cue remains. The rest and test intentionally render identical images; their roles differ temporally.
6. **Motion adaptation**, 22 s. Six phase cycles over twelve seconds, two seconds of uniform rest, eight seconds of stationary test. The test retains the final phase without drawing reverse motion.

Play these from the beginning: selecting Test alone omits exposure. There is no feedback or retained pixel history. The renderer schedules stimuli; an afterimage or motion aftereffect is an observer response, not an output it guarantees. `s12v6` has computational midpoint 1/3, matched by the uniform bar `b2,2v3`. This is a shader-value relationship, not a measured physical luminance match.

## context and visibility: lessons 07–08

7. **Identical targets**, 16 s. Two `v4.5` patches sit on different surrounds. Each uses `(b...)O1` to replace the underlying image, preserving digital equality. During Reveal the patches approach each other over a common background. Ordinary additive siblings would change their target values and invalidate this comparison.
8. **Visibility sweep**, 12 s. A fixed left reference and changing right pattern share computational midpoint 0.5. `K` confines each field; `O` changes its contrast over a `b2,2v4.5` background. Away from mask edges, the composite is `L = 0.5 + opacity × 0.5 × sine`. The left opacity stays 0.12; the right follows `0>.02>.2>.02>0`, with three seconds between waypoints.

Native output is grayscale. Equality here means equality of rendered values, not calibrated projector luminance or equal appearance. The sweep records no responses and estimates no threshold. Chromatic context, declared colour pipelines and response-based threshold estimation remain separate next steps.

## image and sound: lesson 09

9. **Shared clock, independent sound**, 16 s. Repeat the differential ensemble with independent cues at 0, 4, 8 and 12 seconds. The 880 Hz cues mark the initial and returning ray; 440 Hz marks the split. Move just one onset to compare coincidence with deliberate offset.

The points do not produce this sound. Marks and audio share the score clock, without an automatic pitch-to-radius or pitch-to-colour mapping. Existing `s!`/`n!` field sends remain the distinct route for coupling the field generator to audio.

## commands used here

| command | explanation | type | where |
| --- | --- | --- | --- |
| `R` | Rotates material around the zenith in degrees. | geometry | `v[]` |
| `p` | Creates a point, or sets field phase in radians after a generator. | mark / phase | `v[]` |
| `b` | Creates a rectangular mark with full width and height. | mark | `v[]` |
| `x`, `y` | Positions marks in the unit-radius master disc. | coordinate | `v[]` |
| `v` | Sets grayscale level from zero to nine. | level | `v[]` |
| `K` | Masks the receiver with another field. | composition | `v[]` |
| `O` | Sets source-over opacity, scaling level and coverage together. | composition | `v[]` |
| `>` | Interpolates numeric waypoints across the owning duration. | path | `v[]` |
| `'` | Sets event duration in seconds. | time | `v[]` |
| `;` | Advances to the latest end; root labels declare named sections. | time | visual / score |

Detailed native syntax: [visual grammar](../visual-grammar.md). Index generation and display: [commands](../command-index.md).

## temporal functions: lessons 10–15

Continue with [visual temporal functions](visual-functions.md): named and inline `[=…]` controls, global/owner clocks, phase, contrast, independent sound and actual marked-field audio. Numeric `>` paths keep their existing meaning.

## verification

`tests/perception-lessons.test.ts` checks registration, served sources, Help references, exact returns, epoch boundaries, selected-section continuity and independent audio onsets. Run it through `npm test`.

`node tools/perception/verify-studies.mjs` checks actual GPU values, final-master PNG export and the visible Help at desktop and 380 px. Its report and review images are written to `output/perception/`. The equal targets render as 128/255 in both contexts; rest and uniform test match exactly; the fixed contrast reference remains unchanged. These checks validate the authored stimulus, not an observer response or venue calibration.

[Growth visuals](growth-visuals.md) binds nested visual templates to actual growth excitations, sharing gate, node values and envelope. Library study 16 changes seed and audio timing without regenerating marks.
