# .sco syntax (draft 0.1)

A `.sco` file is lines. Blank lines and lines starting with `# ` are ignored. Order:
header directives, instruments (the organic), then systems. Every mistake becomes a
diagnostic with its line number; parsing never stops. Grammar source: `parse.ts`;
keep this page and the parser in step (the syntax workstream owns both).

## Header

| Directive | Meaning | Default |
|---|---|---|
| `!sco` | Marks the file as a score. Optional in a `.sco` file; required to switch syNo's editor into score mode. | — |
| `!t TITLE` | Title (the cover shows it in caps). | — |
| `!composer Name` | Composer. | — |
| `!year 2021 - 23` | Year or span; the cover uses the last two digits (`/23`). | — |
| `!for 4th slide amplified tuba` | Instrumentation line (`FOR …` on the cover, wrapped). | — |
| `!to Name` | Dedication (`to Name`, bottom right of the cover). | — |
| `!paper A3 landscape` | `A3`, `A4` or `tablet` (280 × 210 mm); `landscape` or `portrait`. | `A3 landscape` |
| `!cover zz` | Cover template: `zz` (house style) or `none`. | `zz` |

Planned: `!font`, `!parts`, `!lang`, `!edition`, `!notes` (performance notes pages).

## Organic

```
@tu tuba.slide4
@bc bcl
```

`@alias library-id` adds an instrument. The alias names it in lane lines. Library ids
and lanes: [INSTRUMENTS](INSTRUMENTS.md).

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

With one instrument the alias may be omitted. Several lanes (`v1,v2`) receive the same
items. `;` separates items.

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
| `ppp pp p mp mf f ff fff` | Dynamic (Bravura glyph). |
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
