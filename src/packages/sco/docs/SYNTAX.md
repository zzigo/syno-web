# .sco syntax (draft 0.1)

A score lives in a **`sco[ … ]` block** inside a syNo document, like `h[ ]`, `v[ ]` and
`x[ ]`. syNo blanks the block before compiling (lines kept), so the syNo code around it
still sounds; the editor tints the block in its own palette (ink on paper) while every
token keeps its syNo role colour. A `.sco` file is a syNo document whose first block is
the score; comment lines outside the block are fine. Diagnostics carry document lines.

The body is lines. Blank lines and lines starting with `# ` are ignored (`f#` and `#green`
are not comments). Order:
header directives, instruments (the organic), then systems. Every mistake becomes a
diagnostic with its line number; parsing never stops. Grammar source: `parse.ts`;
keep this page and the parser in step (the syntax workstream owns both).

## Header

| Directive | Meaning | Default |
|---|---|---|
| `!t TITLE` | Title (the cover shows it in caps). | — |
| `!composer Name` | Composer. | — |
| `!year 2021 - 23` | Year or span; the cover uses the last two digits (`/23`). | — |
| `!for 4th slide amplified tuba` | Instrumentation line (`FOR …` on the cover, wrapped). | — |
| `!to Name` | Dedication (`to Name`, bottom right of the cover). | — |
| `!paper A3 landscape` | `A3`, `A4` or `tablet` (280 × 210 mm); `landscape` or `portrait`. | `A3 landscape` |
| `!cover zz` | Cover template: `zz` (house style) or `none`. | `zz` |
| `!staffsize 6` | Staff height in mm (five lines). An explicit size wins even if a system overflows the page. | largest size that fits one system per page (max 11.2 mm) |
| `!separation 5 12` | Minimum staff spaces between instruments' staves, then optionally between systems. A gap grows on its own to clear ledger notes and the dynamics or text above them (over the whole score, so every system keeps one layout). Lanes inside one instrument keep their own gaps. | each instrument's gap · 6 |

Planned: `!font`, `!parts`, `!lang`, `!edition`, `!notes` (performance notes pages).

## Organic

```
@tu tuba.slide4
@bc bcl
```

`@alias library-id ["Name"]` adds an instrument. The alias names it in lane lines; the
optional name is printed left of its staff (default: the library's short name, e.g.
`Vn.`). Library ids and lanes: [INSTRUMENTS](INSTRUMENTS.md).

```
@vn1 vn "Vn. I"
@fl fl "Fl. 1·2"
```

## Systems

```
§ 60 n4 =44 "conditional tempo, // make different tempi states"
```

`§ seconds` starts a system that lasts that many seconds; x is proportional to time.
Optional, in any order: `n<label>` big label at top left, `=bpm` metronome mark,
`"text"` performance note on top. Everything below belongs to the last `§`.

| Line | Meaning |
|---|---|
| `mark 0 10.5` | Rehearsal marks at these times; numbering runs across the whole score. |
| `\| 1.8 10.5 13.9` | Dashed vertical synchronisation guides at these times. |
| `below 33.9 "text"` | Text under the system at that time. |
| `lanes items` | Items on one or more lanes; see below. |

## Lane lines

```
[alias.]lane[,lane…]  item ; item ; …
```

A target is `alias.lane`, an **alias alone** (its staff, else its first lane: `vn1 0-10
note E5`) or, with one instrument, a bare lane (`sl`). Several targets (`v1,v2`,
`vn1,vn2`) receive the same items. `;` separates items.

An item is `time shape modifiers…`, where time is `t` (a point) or `t0-t1` (a span),
in seconds from the system start.

| Shape | Draws | Typical lanes |
|---|---|---|
| `bar` | Thick line over the span. | valves, band |
| `dash` | Thick dashed line. | valves |
| `curve` | Thick polyline through `t:v` points; `v` 0 = lane top, 1 = bottom. | slide band, pressure |
| `wedge` | Filled wedge from the start (with a square) to the point at the end. | bell, air |
| `arrow` | Rising arrow over the span. | bell |
| `dot` | Filled dot at the start, with a short bar to the end if a span. | bell |
| `ring` | Open circle. | bell |
| `note` | Notehead at the pitch, accidental, sustain line to the end. Needs a pitch. | grand, staff |
| `text` | Monospaced text at the point, e.g. `"[o]"`. | any |
| `haze` | Soft tinted band (electronics). | el |

| Modifier | Meaning |
|---|---|
| `t:v` | Curve point (time, vertical 0–1). At least two for a curve. |
| `#green` `#blue` `#orange` `#magenta` `#lavender` `#grey` `#black` `#rrggbb` | Colour. Without one, the lane's tint or black. |
| `pppp ppp pp p mp mf f ff fff ffff` | Dynamic (Bravura glyph). |
| `Bb3` `F#5` `Bn2` | Pitch, scientific octave (C4 = middle C); `n` draws a natural. |
| `<>` `<o>` `o` | Head: black diamond, white diamond, white (default black). |
| `^` | Accent (marcato) over a wedge. |
| `8va` | Octave sign over a note. |
| `"text"` | Words attached to the item (italic). |

## Errors (examples)

```
!nope                 Unknown directive !nope.
@x violin             Unknown instrument "violin". Known: tuba.slide4, bcl.
v1 0-1 bar            Write a system line (§ seconds) before its content.
zz 0-1 bar            tuba.slide4 has no lane "zz". Lanes: v5 v6 v1 v2 v3 sl bell st el.
v1 5-2 bar            A span ends after it starts.
sl 0-1 curve 0:1      A curve needs at least two t:v points.
```

## Design notes for the syntax workstream

- syNo habits to keep: `!` directives, `@` definitions, `#` colour, `'` and `:` as
  attachment, compactness measured in characters.
- Times are seconds because Incursion is proportional. A metric lane will accept
  beats (`b`) inside a system with `=bpm`; do not change the time unit of the system.
- Planned items: `box "[o]"` (technique box), `glyph id` (glip/syntactile symbol by
  anchor), `syn [= … ]` (syNo sound fragment for electronics), `ly { … }` (a LilyPond
  passage for a metric lane), `gliss`, `trill`, `multiphonic id` (fingering diagram).

## Pitches and time from syNo

After the time or span, an item may be a **syNo fragment** instead of a shape: a list in
any syNo clef, with any syNo time form. syNo's own compiler realizes it (the host injects
it as `realize`, see `src/core/sco-realize.ts`), so sco and sound never disagree.

```
vn1 0-8 [n5 e f# g a] mp            # the span divides the list: four notes of 2 s
vn2 0 [pc4 0 4 7 11]'2 p            # ' gives the list its own total: four notes in 2 s
va 0 [m 53 55 57]:2 pp              # : gives each note its duration
vc 0-20 [n2 c g] f                  # names with an octave clef
vn1 4-20 [n4 g [a b] c5]            # nesting subdivides, as in syNo
```

- Clefs: `[n …]` names, `[n4 …]` names from octave 4, `[pc4 …]` pitch classes from
  octave 4 (`[pcD3 …]` with a root), `[m …]` MIDI. Every syNo form works because syNo
  reads it.
- Time: when the fragment carries its own time (`'`, `:` …) it keeps it; otherwise the
  item's span divides it like `'`. Without a span or a time, syNo's default applies.
- Modifiers after the fragment (`pp`, `"text"`, `<>`, `#green`) apply to every note;
  the dynamic and the text mark only the first.
- shortcut: pitches round to the semitone and spell with sharps; quarter tones and
  spelling from the clef come with the engraving workstream.
- Planned: chords (`([pc4 0 4 7])` as one stacked item), talea, transposing parts.

## Metric systems

```
§ 2×4/4 3/4 3/8 5/4 =50 "rubato"
vn1 0-0.6 note G5 mp ; 1.2-1.8 note G5 ; 2.4 [n5 a b]:.6
```

A system written in bars instead of seconds: `§` followed by time signatures (`2×4/4`
repeats) and the tempo. Its duration follows (beats × 60 / bpm), x is still time, and
items are still written in seconds, so a metric page is proportional notation.

On staff and grand lanes the metric layer (`metric.ts`) turns every note's duration into
values: heads, stems, flags, dots, beams per beat (a dotted quarter in 6/8 9/8 12/8, the
whole bar in other x/8), ties across barlines and into representable values, rests in
every uncovered stretch (a whole-bar rest when a staff is silent) and time signatures
above the system where the meter changes. A note without a span lasts until the next
attack in its staff, at most to its barline. Other shapes draw as in time-space systems.

- shortcut: stem direction is per chord; a beam group whose stems disagree gets flags.
- shortcut: values shorter than a 32nd are dropped; tuplets are not written yet.
- Planned: tuplets from syNo talea, beam direction per group, cue-size notes.
