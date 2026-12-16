# Score pod and performance techniques

The default layout reserves 300 logical pixels per bar (previously 190), so
runs of eighth notes have more horizontal room. The formatter uses a lower
duration-spacing contrast (softmax factor 2) to give short notes more space
relative to longer values. This remains engraving only; timing stays exact in
the compiled score.

Zoom re-engraves against the logical width `pod width / zoom`: zooming out
fits more bars per system while keeping the visible staff width fitted to the
pod. It reflows again on resize, including the master overlay.

Eighths and shorter notes now use VexFlow beams. The compiler traces each
written subdivision into its events: `s_[pc[te][ee]]:n4` makes two groups of
two eighths, while `s_[pc[79te]]:n2` makes one group of four. A metered outer
bar group leaves its ungrouped notes to the quarter-note pulse. Rests, long
notes and barlines break a beam. Group provenance is display metadata,
excluded from `eventData`; beaming does not retime the score.

Pitched sample instruments now reach the same projection as oscillators:
`ban_[pc[047]:n8]`, `piano_` and `choir_` send their marked notes to Score in
scroll and event modes. Staves use the instrument family (bandoneon, piano,
choir), with named voices taking priority. Unpitched samples such as bandoneon
breath/button sounds stay excluded. The `_` mark does not change playback.

Inside `pc` frequency lists, `s/t/a/q` ignore recognized bandoneon layer
selectors such as `.stacc` and `.sus`; they retain the pitches and group grid
with local duration exceptions. A marked compact bandoneon phrase can therefore
be auditioned as `s_`, `t_`, `a_` or `q_` without rewriting its notes. Unknown
selectors and uses outside those tonal `pc` lists retain their errors.

Update 2026-12-06: the transparent footer reserves space for visible **− / +**
zoom controls (also keyboard − / +, 0 to reset). A left connector and shared
barlines join simultaneous staves in every system. Narrow panels use fewer
bars per system. Note underlines retain absolute beat positions across bars
and selected-section playback.

**Ctrl+Shift+Z** now cycles seven views. **Ctrl+6** selects WORLD MASTER;
**Ctrl+7** selects WORLD MASTER + SCORE. The latter places the marked score
at the bottom, across the full viewport, with white ink and CSS
`mix-blend-mode: difference`. It shows one current system, follows playback
and stopped section selection, and retains its own zoom. The existing five
views and their direct shortcuts remain in their original order. Esc returns
to the normal workspace; docked pods retain their state. This is a live
presentation overlay; the dome media exporter still renders the clean master.

Status 2026-12-02: **first version implemented.** The pod exists (`SCORE`,
Cmd/Ctrl+3), renders with VexFlow and has the two requested modes, toggled from
a bare bottom-left letter bar: **E** (one event at a time, pitch information
only, no rests; click to step through the marked events) and **S** (the marked
material scrolling system by system, following playback), plus **M / A**
(marked only or all). No header, no frames: the pod is the staves. Each staff
row grows with its ledger lines, so a note four or twelve lines below the staff
still shows the five staff lines and is never cut by the system.

The clef is chosen **per bar** from that bar's notes: when a passage would need
three or more ledger lines, the staff switches to bass at that barline (and
back), instead of dragging one clef through the whole piece. When even that is
not enough the engraver may write the passage with a written octave shift,
annotated on the clef (8va above the written pitch, 8vb below), so extreme
registers stay readable.

During playback every sounding note carries a lime **underline** under its
notehead (the same 2 px `#c2fbaa` line the editor draws under sounding source),
driven by the transport clock without re-engraving; a chord underlines each of
its heads. The same underline appears in `E` mode while its event sounds. Zoom: the discreet `−` `+` at the
bottom right, or `+` `−` `0` on the keyboard once the pod has focus (click it).
In `E` mode clicking anywhere in the pod steps through the marked events, and
←/→ do the same.

Quarter-tone notation is native: every pitch is spelled on a quarter-tone grid
with the Stein–Zimmermann glyphs VexFlow's Bravura already carries ("+" quarter
sharp, "++" three-quarter sharp, "d" quarter flat, "db" three-quarter flat,
plus # and b). Residual cents stay available for the pitch line, so the same
engine can later draw HEJI accidentals from the Centauro/HYLON tuning work.

LilyPond remains a future static export; the technique model below is still
planning.

![Score pod: the guitar study, scroll mode](score-pod.png)

Implemented in `src/core/notation.ts` (projection), `src/visuals/score-svg.ts`
(engraving) and `src/components/Score.svelte` (pod). The engraver awaits
VexFlow's font (`VexFlow.loadFonts('Bravura')`) before drawing — without that
the first render shows stems and staff lines with blank noteheads. Known
limits of v1: sixteenth-note quantisation, one staff per voice, clef chosen by
ledger-line count (a guitar written in bass clef is possible), no ties across
systems, no technique glyphs yet, and score-level `!b` changes collapse to one
tempo.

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

## 3b. Selecting lines: `s_` / `k_` / `gt_`

Not every line belongs on the staff. The marker sits between the atom (or the
instrument name) and its arguments, exactly like `l_` marks a lyric for
captions — a line without it never reaches the score:

```
s_[220 330]v3            # this line is notated
s[220 330]v3             # audible, not notated
k_[c am7],12,0.2,n       # a modal chord, notated
vn_196,0.2'1.2v4         # an instrument call, notated
```

The pod defaults to `marked` and shows only marked material; the **all** switch
is there to inspect the whole piece. A named instrument also takes a pitch list,
so a melodic line with one instrument is one line:

```
vn_[n c d e]'n8         # one call per note, spaced by the written gate
s_[n a b c]'n8          # a stepped sequence: one notated note per step
```

A continuous sequence compiles to one event carrying a stepped pitch curve; the
projection splits it at every step, so `s[220 330 440]` is three notes, never
one. Marking never changes the music:
`eventData` is identical with and without the marker (the canonical source hash
changes, as any text edit does). There is no trailing form: `_` belongs to the
atom, so a group is marked member by member — `(s_220 s_330)`.

**Font note:** the pod's glyphs are VexFlow's Bravura font, shipped as a `data:`
URL. The page CSP must allow it (`font-src 'self' data: blob:`); with only
`default-src 'self'` the faces load with status `error` and the staff renders
without noteheads. Stems, clefs and staff lines are repainted with the pod's
paper colour after engraving.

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
