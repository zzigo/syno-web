# Score pod and performance techniques

Status 2026-12-02: **first version implemented.** The pod exists (`SCORE`,
Cmd/Ctrl+3), renders with VexFlow and has the two requested modes: **1 event**
(the caret event, one bar) and **scroll** (the whole compiled score, system by
system, following playback). LilyPond remains a future static export; the
technique model below is still planning.

![Score pod: the guitar study, scroll mode](score-pod.png)

Implemented in `src/core/notation.ts` (projection), `src/visuals/score-svg.ts`
(engraving) and `src/components/Score.svelte` (pod). Known limits of v1:
sixteenth-note quantisation with an `≈` note when it moves a note, one staff
per voice, overlapping lines drawn as extra voices on the same staff, clef
chosen by ledger-line count (a guitar written in bass clef is possible), no
ties across systems, no technique glyphs yet, and score-level `!b` changes are
collapsed to one tempo.

## 1. What the pod is for

FOLD shows growth, Stocky shows the exact time-proportional score, Events shows
the stream, Navigator shows the piece at a glance. None of them shows *notation*:
pitches spelled on a staff, note values, technique marks, rehearsal marks.

The orchestral line needs it. A performer reading `18-gt` or `19-vl` needs
`pizz.` / `arco` / `s.t.` / `s.p.` written where they happen, and the paper
needs conventional figures. So the pod is a **reading and export view**, not a
new transport.

## 2. Engraver: VexFlow in the pod, LilyPond as export

Constraints first: static hosting, no server for the core, works offline after
first load. A browser cannot run LilyPond.

| option | realtime in the page | licence | engraving | cost |
| --- | --- | --- | --- | --- |
| **VexFlow** | yes (SVG) | MIT | good; beaming, tuplets and accidentals are our job | small |
| **LilyPond** | no (native binary) | GPL | best | export only |
| Verovio (MEI→SVG, WASM) | yes | LGPL-3.0 | very good | heavy, licensing |
| abcjs | yes | MIT | simple | text-first |

**Decision: one notation model, two backends.** VexFlow renders the live pod;
the same model emits `.ly` text as an export (the composer compiles it
locally for print). LilyPond never enters the browser; Verovio is rejected for
licence weight and bundle size.

## 3. The hard part is the projection, not the engraver

syNo is free-time and microtonal; the compiled score is seconds and hertz. Two
gaps:

1. **Pitch spelling.** Events carry Hz only. `u` tuning state is compiler state
   and is not stored per event, so the pod cannot know that a 275 Hz note is
   degree 5 of a just scale rather than a detuned C#.
   - Accurate path: the compiler emits `spelling{degree, cents, octave}` (and
     the active tuning name/span) per event.
   - MVP path: re-derive 12-TET nearest pitch + a cents annotation for anything
     further than ~10 cents off.
2. **Duration.** Quantise seconds to a grid using the tempo map (nearest 1/16,
   detect tuplets). The pod must **never hide the quantisation**: mark inexact
   events with a small `≈` and keep Stocky as the exact view.
   - Better path: the parser already knows the written value (`'n4`,
     `'[x . x x]'`, `'0.37`); it can emit `written{value, dots, tuplet}` so most
     of the score needs no guessing.

Polyphony: group events by `voiceName` first (named instruments, as the
Navigator already does), then by oscillator family. Named instruments get their
own stave; anonymous material becomes a grouped stave.

## 4. Realtime behaviour

- Re-render on edit (the editor already debounces at 300 ms); redraw a system,
  not the world.
- The playhead is a CSS-transformed line over the SVG — no re-render per frame.
- Click a note → editor caret to `event.soundRange.from`; hover → the same data
  the Navigator shows. The source ranges already exist.
- The pod is a view: it does not seek audio.
- Whole-piece export (PNG/PDF) renders offscreen; the pod itself stays paginated.

## 5. Technique model (violin first, 19-vl) — planning, not implemented

Three axes, and they are not the same kind of thing:

| axis | values | physics | in syNo |
| --- | --- | --- | --- |
| excitation | arco / pizz / col legno | bounded energy (bow) versus impulse (pluck) | different bodies: `pizz` reuses the modal string, `arco` needs a sustained voice |
| contact point | tasto … ordinario … ponticello | bow/pluck position β ∈ 0…1; harmonic amplitude ∝ sin(nπβ)/n for bow, /n² for pluck | one continuous argument, same as the guitar's pluck position |
| modifier | con sordino, flautando, harmonics | damping and spectral tilt | effect + body-bank change |

`pizz` is free: the modal string family from 18-gt already is a pluck. `arco`
needs a **new voice**: Helmholtz-like excitation (saw/impulse train with
A_n ∝ sin(nπβ)/n), a small body-resonance bank (violin formants ≈ 280 / 460 /
700 Hz, bridge hill ≈ 2–3 kHz) and bow pressure/speed controlling noise and
brightness. It sustains while the gate lasts; the modal body cannot.

Technique vocabulary in the score should stay small and orthogonal, e.g.

```
vnp196,0.2'2          pizz, pluck at 20 %
vn196,0.03'2          arco, sul ponticello (β = 0.03)
vn196,0.42'2          arco, sul tasto (β = 0.42)
vn196,0.15'2,s        arco con sordino
```

The event then carries `technique{bow, contact, mute}`, and the notation model
turns it into text (`arco`, `pizz.`, `s.t.`, `s.p.`, `con sord.`) plus optional
dashed spanners from one technique to the next.

## 6. What the compiler must add

1. `NoteEvent.technique?: {bow?:'arco'|'pizz'|'colLegno'; contact?:Ramp;
   mute?:'none'|'sordino'; flautando?:boolean}`.
2. `NoteEvent.written?: {value:'1'|'2'|'4'|'8'|'16'; dots:number;
   tuplet?:{n:number;in:number}}` — written duration, not inferred.
3. `NoteEvent.spelling?: {degree:number; cents:number; octave:number}` (or a
   tuning span in `CompiledScore`) for microtonal notation.

## 7. Order

1. `score` pod with VexFlow: 12-TET from Hz, 1/16 grid, sections as marks,
   tempo, one stave per named voice, playhead, click-back. Prove it on 18-gt.
2. `written` duration hints from the parser (removes most quantisation error).
3. Technique field + the `arco` body (19-vl) with tasto/ponticello.
4. LilyPond export from the same model, techniques as `\textMark`.
5. Microtonal spelling from tuning spans.

## 8. Open decisions

- New `score` pod, or a mode of Stocky? Recommendation: a new pod; Stocky stays
  the exact graphic view.
- Quantisation default and whether inexact events get a `≈` flag or a
  proportional fallback.
- Microtonal accidentals: ± arrows, cents text, or a custom glyph.
- Named voices: one stave each, or one stave per family with divisi.
- Technique syntax: a second named definition (`vnp`) versus a technique
  argument with a default (`vn(…,arco)`) — numbers only for arguments today.
