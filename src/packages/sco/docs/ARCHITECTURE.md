# Architecture

## The problem

Scores like *Incursion* mix traditional staves with notation that no engraver models:
tablature for valves, a continuous curve for the slide, coloured lines for pressure
and voice, wedges, technique boxes, vertical guides, an electronics layer. They were
drawn by hand, so every piece repeats the same Illustrator steps, nothing is
reusable, and the music cannot be played, versioned or regenerated from the score.

## The decision

One **intermediate representation (IR)** in the middle. Many front ends write it;
many back ends read it. Nobody writes LilyPond by hand, and nobody draws by hand.

```
front ends                IR                      back ends
───────────               ──                      ─────────
.sco text   ─┐                                ┌─► SVG pages ─► PDF (A3/A4/tablet)
syNo sco[ ]  ─┼─►  Score { meta, instruments,  ├─► LilyPond .ly ─► engraved metric passages, parts
glip TAEs   ─┘          systems[ items ] }    └─► VexFlow ─► live scores (Dendroreed)
```

### Principles

1. **The IR is the only contract.** Front ends never import back ends and back ends
   never import the parser. `ir.ts` changes are reviewed by every workstream.
2. **Time-space first.** x is proportional to seconds. Metric notation is a lane kind
   rendered inside that time, not the other way round. This is what Incursion is.
3. **Own the page, delegate the staff.** Layout, covers, curves, symbols and colour
   belong to sco. Dense metric engraving (beaming, spacing, collisions, parts) belongs
   to LilyPond, embedded as SVG systems inside sco's page
   ([BACKENDS](BACKENDS.md#lilypond)).
4. **Pure and total.** Parsing and rendering are pure functions: no DOM, no I/O, no
   throws. Errors are diagnostics with a source line, like syNo's compiler.
5. **True size.** Page units are 0.1 mm; what the screen shows is what prints.
6. **SMuFL only.** Every music glyph comes from `smufl.ts` (Bravura), so another
   SMuFL font can replace it.
7. **Grow by pieces.** An instrument, shape or template enters when a real piece needs
   it, with that piece as an example fixture.

## Where it lives

In syNo's tree today, `src/packages/sco/`, beside `src/packages/world/`:

- syNo already has a pure notation model (`src/core/notation.ts`), VexFlow 5 with
  Bravura (`src/visuals/score-svg.ts`) and the editor in which `sco[ ]` blocks live.
- The package imports nothing from syNo. Keep it that way: it must move out unchanged.

It moves to its own repository (`@zztt/sco`) when a second service consumes it,
probably glip. Until then the boundary is enforced by review: no `../` import that
leaves `src/packages/sco/`.

## The ecosystem

| Service | Role for sco | Link |
|---|---|---|
| **syNo** | Front end (`sco[ ]` blocks in the editor; `src/core/sco-realize.ts` realizes pitch lists); host of live VexFlow scores; electronics. | `src/core/parser.ts`, `src/visuals/score-svg.ts` |
| **glip** | Dictionary of timbral actions (TAE): each technique has a symbol, a gesture, samples and descriptors. sco places a TAE's symbol by id. | `glip.md` (Obsidian 07-systems/glip) |
| **syntactile** | Glyph editor: `glyph-doc/v1` symbols built from glyph outlines, exported as cropped SVG with `data-anchor-x/y` (the notehead point). sco places such SVGs by their anchor. | `/Users/zztt/projects/27-syntactile/src/lib/materials/glyph.js` |
| **Dendroreed** | First mixed piece: bass clarinet, syNo and agents producing live VexFlow scores, plus a clean LilyPond part for the player. Proves that live and printed systems coexist on one IR. | Obsidian 04-creation/_on/27 dendroreed |
| **LilyPond research** | Years of `.ily` work (`ctime`, `express-stave`, `ColorSpanDef`, `fancygliss`, microtonality) become back-end templates, never user syntax. | `My Drive/sco/dev-sco/ly` |

## Electronics

Electronics are a lane (`el`) like any other, with its own tint. The same source can
drive syNo: a planned `syn` item will carry a syNo fragment (`[= … ]`, a sound line)
that the score shows as a haze or curve and syNo plays. That is how a player's part
and the electronics stay one document.

## What is deliberately not here

- A WYSIWYG editor. Text is the source; previews are views.
- Traditional engraving from scratch. LilyPond does it better; sco embeds it.
- MusicXML import. Possible later as a front end; not needed by any piece yet.
