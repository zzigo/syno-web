# Back ends

Every back end takes a `Score` (the IR) and nothing else.

## SVG / PDF (working)

`render-svg.ts` → one SVG string per page; `index.ts` `scoreHTML` → printable HTML;
`cli.ts` → PDF through headless Chrome.

- **Units**: 0.1 mm. `PAGE` holds A3 (4200 × 2970), A4 (2970 × 2100) and tablet
  (2800 × 2100, 4:3) in both orientations. SVGs carry `width`/`height` in mm.
- **Staff space**: `SP` = 28 (2.8 mm). Lane heights multiply it.
- **Layout**: systems stack top to bottom; a page holds as many as fit; a `//`
  separator goes between systems; page 1 has the title line; page numbers at the
  bottom right in monospace. x maps seconds linearly from after the clefs to the
  right margin.
- **Fonts**: music glyphs are text in `Bravura` (SMuFL, SIL OFL). Today Chrome uses the
  installed `/Library/Fonts/Bravura.otf`. To do: bundle Bravura (woff2) with an
  `@font-face` in `scoreHTML`, or convert glyphs to paths with the SMuFL metadata, so
  pages render the same on any machine and in browsers. Text uses Helvetica Neue (titles,
  cover) and Courier New (performance notes), the faces of Incursion.
- **PDF**: `--print-to-pdf` with CSS `@page {size: W H; margin: 0}`; one `<section>`
  per page. For tablets, `!paper tablet` gives 280 × 210 mm pages that forScore and
  similar readers show full screen.
- **Known limits of the proof**: no collision avoidance (dynamics and words can
  overlap); 8va is a number, not the small staff of Incursion; one SP for the whole
  score; electronics haze shares space with low ledger lines.

## LilyPond (planned)

Goal: perfect metric engraving where a passage is metric, without anyone writing
LilyPond.

1. `render-ly.ts`: IR (metric lanes only) → `.ly` text. Instruments map to templates
   from the research folder (`Lane.ly`, see [INSTRUMENTS](INSTRUMENTS.md)).
2. Run `lilypond -dbackend=svg -dno-point-and-click` (installed at
   `/opt/homebrew/bin/lilypond`) once per system, with `\paper` width = the system's
   width in mm and no headers.
3. Embed each LilyPond SVG system inside sco's page at the lane's position: sco keeps
   the page, the cover, the time-space layers and the guides; LilyPond draws only the
   staff.
4. For parts (the clarinettist's clean copy in Dendroreed), a full LilyPond document
   is also possible: `render-ly.ts` with the whole layout handed to LilyPond.

Test: the `.ly` text is a pure function (snapshot tests); the LilyPond run is an
integration test skipped when the binary is missing.

## VexFlow (planned)

For live scores (Dendroreed: agents writing to the player in real time). syNo already
draws VexFlow 5 with Bravura in `src/visuals/score-svg.ts`. A `render-vexflow.ts`
would turn metric lanes of the IR into VexFlow staves, in the browser, at screen size.
The same IR then gives the live view (VexFlow) and the printed part (LilyPond or SVG).

## Choosing a back end

| Need | Back end |
|---|---|
| Time-space layers, covers, graphic notation, any paper | SVG / PDF |
| Dense metric engraving, parts | LilyPond (embedded or whole) |
| Live, changing scores in a browser | VexFlow |
