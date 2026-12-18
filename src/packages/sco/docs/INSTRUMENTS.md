# Instruments

An instrument is a list of **lanes**, top to bottom: everything the player reads.
Source: `instruments.ts`. The library grows one real piece at a time.

## Lane kinds

| Kind | Ground drawn | Used for |
|---|---|---|
| `line` | One thin line; optional boxed `label`, optional `icon: 'bell'`. | valves, keys, bell, bow position |
| `band` | `lines` thin lines and a bracket; boxed label in the middle. | slide position, pressure, any continuous parameter |
| `staff` | One 5-line staff with treble clef. | single-staff instruments |
| `grand` | Treble and bass staves (pitch chooses the staff: ≥ C4 treble). | sounding pitch, piano, tuba |
| `lane` | Nothing (an empty strip); items use the lane's `tint`. | electronics, actions |

`height` and `gap` are in staff spaces. `tint` colours items that give no colour.

## Library

| Id | Lanes | Piece |
|---|---|---|
| `tuba.slide4` | `v5 v6` · `v1 v2 v3` (valves) · `sl` (4th slide band, 6 lines) · `bell` · `st` (grand) · `el` | *Incursion* (2021–23) |
| `bcl` | `st` (staff) · `el` | *Dendroreed* (2026) |
| `vn` `va` `vc` `cb` | `st` (staff: treble, alto, bass, bass) | string quartet and orchestra templates |
| `fl` `ob` `cl` `bn` `hn` `tpt` `tbn` `tba` | `st` (staff, usual clef) | orchestra template |
| `perc` | `st` (staff, percussion clef) | orchestra template |
| `hp` `pno` | `st` (grand) | orchestra template |

Templates live in `library/scores/` (`template-string-quartet.sco`, `template-orchestra.sco`).
A staff lane may set `clef: 'treble' | 'bass' | 'alto' | 'perc'`; an instrument may set
`short`, its default printed name. Transposing instruments are written as they sound
for now (no transposed parts yet).

## Adding an instrument

1. Take a real page that needs it. Add the page to `library/scores/` as a `.sco` file.
2. Add the entry to `instruments.ts` with lane ids that read well in the source
   (short, lower case, no dots). The comment names the piece.
3. If it needs a new lane kind, that is an IR change ([IR](IR.md)) and an engraving
   change: coordinate through [WORKSTREAMS](WORKSTREAMS.md).
4. Add a test that parses the example with no diagnostics.
5. Add the row to the table above.

## Special techniques and the LilyPond libraries

Instrument-specific vocabulary (multiphonics with fingering diagrams, airtones,
slap, half-valve, mutes) belongs to two places:

- **glip** holds the technique itself (a TAE: gesture, symbol, sound, descriptors).
  The score refers to it by id (`glyph glip:<id>`, planned).
- **LilyPond `.ily` files** from `My Drive/sco/dev-sco/ly` become back-end templates
  attached to a lane (`Lane.ly`, planned). Examples worth porting first:
  `lib-26/ctime2.ily` (irrational time signatures), `lib/express-stave.ily`,
  `lib/ColorSpanDef.ily` (coloured spans, close to Incursion's lines),
  `lib/fancygliss.ly`, `lib/microtonality/`.

Planned instruments, in the order pieces need them: organ (Apomixis, with Hylon),
bass clarinet multiphonic diagrams (Dendroreed), voice, piano.
