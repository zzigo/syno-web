# Sequences · per-cell effects and local sweeps

A modifier glued to a sequence cell applies to **that cell only**. It has
always worked on samples and on articulated sequences; it now also works in a
continuous sequence, and it can move across the cell.

```
m 40f9        filter 9 for that step          m 40f9>1     filter 9 → 1 across it
m 40p-1<1     pan 1 → -1 (< reverses)         m 40f9^1     the same exponentially
m 40v3^7      velocity 3 → 7                  hh.f9>2      the same on a drum cell
m 40h2>8      chopper 2 → 8                   m 40.d0.2    the dot form still works
```

Values are validated where the parameter is validated: filter 0–20000 (below 20
is the 0–9 perceptual scale), pan −1…1, volume 0–9, chop 0–9, delay 0.001–9 s,
reverb 0–9, and `^` needs positive endpoints.

## The two sequence modes

- **Articulated** (`!sa`, and every sample cell): each cell is its own voice, so
  the ramp spans exactly that cell and per-cell **delay and reverb** work.
- **Continuous** (default): the whole bracket is one voice. Per-cell values
  become *stepped* automation points, and a swept cell contributes an
  interpolated segment inside its own step. Everything else stays stepped.

```
a[m 33 40f9>1 45]     → 20000 (step) · 9 (step) · 1 (glide) · 20000 (step)
```

Per-cell **delay or reverb** cannot live inside one continuous voice — the echo
has to retrigger per step — so such a sequence stays articulated automatically:
`s[n c d e f g.r4]` becomes one voice per cell without needing `!sa`. A single
`d`/`r` on the sound (same value for every cell) still merges as usual.

## Limits

- Continuous interpolation is per cell only; the ramp's duration is the cell's.
- Stepped segments and interpolated segments share one ramp, via per-point
  `step` flags (`Ramp.points[i].step`), so the engine and the cursor preview
  agree.
- Chords (`[c …]`) take articulation modifiers, not these per-note ones.

See Library → Arpeggiators & sequences → **Per-cell effects**.
