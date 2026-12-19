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

A line written like syNo — `target[fragment]time modifiers` — is a **syNo fragment** on that
staff. syNo's own compiler realizes it (the host injects it as `realize`, see
`src/core/sco-realize.ts`), so sco and sound never disagree.

```
vn1[n5 e f# g a]'8 mp               # ' the phrase total: four notes in 8 s
vn2[pc4 0 4 7 11]'2 p               # pitch classes from octave 4
va[m 53 55 57]:2 pp                 # : each cell's duration
bcl[n4 c c d e]:n4 o<mf             # [n …] notes; :n4 each cell a quarter
pno[c c7 g7]                        # [c …] is syNo's chord clef: two chords, C7 then G7
4vn2[n4 g [a b] c5]'16              # a number before the target shifts the onset (seconds)
m10bcl[n5 1 3 4 2]:n8               # m10 starts at bar 10 (bars count across systems)
```

The spaced form `bcl 4-20 [n4 g [a b] c5]` is still read: the span then divides the list
like `'`, and `;` can join several items on one line.

- The clef decides, as in syNo: `[c …]` chords, `[n …]` note names (`c4`), `[m …]` MIDI,
  `[pc …]` pitch classes. A chord is drawn as one stack; a piano spreads it over its two
  staves.
- `:n2` gives each cell a half note, `]'n1` the whole list a whole note. A `§` without
  `=tempo` is quarter = 60 for syNo too.
- Clefs: `[n …]` names, `[n4 …]` names from octave 4, `[pc4 …]` pitch classes from
  octave 4 (`[pcD3 …]` with a root), `[m …]` MIDI. Every syNo form works because syNo
  reads it.
- Time: when the fragment carries its own time (`'`, `:` …) it keeps it; otherwise the
  item's span divides it like `'`. Without a span or a time, syNo's default applies.
- Modifiers after the fragment (`pp`, `"text"`, `<>`, `#green`) apply to every note;
  the dynamic and the text mark only the first.
- `[n g5]` is a single note; it replaces `note G5` (still read, for older files).
- Chords: `,` layers whole voices as in syNo/Tidal, one voice per chord tone:
  `[n g5 . g5 g5, b5 . b5 b5]'2.4`. `.` is a rest. With layers prefer `'` (the
  phrase total): `:` then scales the whole cycle, as syNo does.
- In a metric system the system's tempo is syNo's `!b`, so `:n4`, `:n8` and syNo's
  tuplet values follow the score: `[pc 1 2 [3 3 3] 1]:n4` writes a triplet.
- A line with an open `[` continues on the next lines, so a long fragment can be laid
  out bar by bar.
- shortcut: pitches round to the semitone; they spell with flats when the fragment
  writes flats (`bb`, `eb`), else with sharps. Quarter tones come later.
- Planned: talea, transposing parts.

## Hairpins

```
vn[n5 c d e f]'4 p<ff           # from p, crescendo to ff over the item
4vc[n2 eb]'4 f>p                # end or start dynamic optional
bcl[c d]:n2 o<mf                # dal niente: a circle at the narrow tip (0<mf too)
bcl[e]:n1 mf>o                  # al niente (mf>0 too)
!hairpin5                       # line weight 1–9 for the whole score; default 4
```

`<` crescendo, `>` diminuendo, with optional dynamics either side, written as one word.
A hairpin with no closing dynamic stops two spaces before its end, leaving room for the
dynamic that may follow.
The hairpin runs from the item's first attack to its end (the whole fragment), under
the staff, with the closing dynamic after it. `f` is a dynamic here and never a pitch:
sco pitches are capitals (`F5`) and syNo pitches live inside `[ ]`.

## Multiphonics and extended techniques

```
bcl 0-3 M3 pp<mp                           # catalog entry of the instrument (techniques.ts)
bcl 3-6 M[g#5 c6+] f                       # two or more of its pitches find the entry: its keymap is drawn
bcl 6-9 M[d4 a4+ f#5] k[T 1 2 3 4 5 | | f] # own tablature
```

Each instrument library may carry techniques (`src/packages/sco/techniques.ts`); the
first family is multiphonics: written pitches plus the fingering that makes them.

- Pitches are written (transposed) pitches, low to high, in either case; a trailing `+`
  or `-` is Rehfeldt's "higher / lower than written", drawn as Smith's arrow.
- `k[holes | left-hand keys | right-hand keys]` follows LilyPond's woodwind-diagram
  (`cc`, `lh`, `rh`): holes `1`…`6` closed (`2h` half-covered), `T` thumb, `R` register
  key; keys by LilyPond name (`gis`, `e`, `f` …) or by a source's numbers (Bok & Wendel).
  Everything not listed is open.
- The chord is drawn stemless with whole heads and a thin sustain line per tone; the
  diagram stands above it, clear of time signatures: thumb and register key on top,
  holes 1–3, a rule, holes 4–6, keys written beside their hand.
- A dyad not in the catalog and without `k[…]` is drawn, with a diagnostic asking for
  its fingering.
- Planned: the same addressing for other techniques per instrument (slap, flz, key
  clicks, bisbigliando), as syNo cells already take `.stacc`/`.sus`; techniques on
  syNo cells (`[n c#5.M2]`); trills and tremolos between multiphonics.
- shortcut: a multiphonic right at a system's start crowds its arrows against the clef.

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

- Stem direction is decided per beam group (its notes' average against the middle
  line), so a tuplet or a run crossing the middle line is beamed, not flagged.
- shortcut: beams are horizontal; slanted beams (and a `!dynfrench` that slants dynamics
  with them) are planned.
- Tuplets: a duration that no plain value writes is tried as 3:2, 5:4, 6:4, 7:4, 9:8;
  the number goes above the group inside a bracket whose hooks point at the notes.
- Barlines run through each orchestral section (wind, brass, perc, keys, strings, from
  the instrument library), as margin brackets do (Gould, *Behind Bars* p. 518).
- Each bar starts a staff space after its barline, and 2.4 more when it shows a time
  signature, so the first event never meets the signature (Gould p. 42): x is
  proportional inside a bar and padded between bars.
- In a metric system x is proportional to time only while there is room: every onset keeps
  the width its notehead needs (more before an accidental), and the long values give that
  space back. Free (proportional) systems stay strictly proportional.
- A `§` longer than the line breaks at barlines into several systems: bars are added while
  their comfortable width fits (a quarter is 2.5 spaces, never below the minima; a line may
  squeeze 15%). Each `§` still starts a new system. Continued systems repeat no header and
  show a time signature only where it changes; hairpins and curves continue across the break.
- shortcut: a single bar wider than the line is squeezed evenly; a note tied across a system
  break restarts without its tie.
- Dynamics (Gould pp. 102–105): below a single staff, centred on the notehead, never on
  the staff; every dynamic and hairpin of a staff in one system shares one horizontal
  line, low enough to clear the lowest ledger note and the stems that hang from notes on
  the upper half; on a grand staff (harp, piano)
  they go between the staves.
- shortcut: a dynamic between grand staves can meet a note or text in that gap.
- Margin: a square bracket per section and a brace per grand staff (harp, piano), the
  brace inside the bracket (Gould pp. 516–517). Instruments without a section (graphic
  ones) take none. This holds in every system, metric or not.
- shortcut: values shorter than a 32nd are dropped; nested tuplets and rests inside a
  tuplet are written plain.
- Planned: beam direction per group, cue-size notes.

## PLAY

While the SCO pod is open, PLAY sounds the score: every note becomes a syNo line
(`src/packages/sco/sound.ts`), `{t}{head}[m {midi}]'{dur}v{level}`, after the document's own
code. Dynamics set the level (ppp 1 … fff 8), hairpins ramp it, dal niente starts from 0.
`pno` sounds through syNo's piano sampler; an instrument without a sampler sounds as a sine
until the sample library grows. A playhead follows the cycle time across the systems.

- shortcut: written pitch sounds as written; transposing instruments (B. Cl.) are not
  transposed yet.
- shortcut: one line per note; a long orchestral score makes a long hidden syNo text.

