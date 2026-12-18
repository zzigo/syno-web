# sco — professional score writing for the zztt ecosystem

`sco` turns a short text into a printed score: a cover in the house style, then pages
of **time-space notation in layers** (valve tablature, slide curves, coloured pressure
lines, wedges, technique boxes, synchronisation guides) with traditional staves in
SMuFL Bravura as one layer among others. The target is the look of *Incursion* (2023),
which until now was drawn by hand in Illustrator and Figma.

It is a package, not an app. syNo, glip and any other service can write scores
through it. Today it lives in syNo's tree (`src/packages/sco/`), where the notation
model and Bravura already are. It moves to its own repository when a second service
uses it ([ARCHITECTURE](docs/ARCHITECTURE.md#where-it-lives)).

```
.sco text ─┐                      ┌─► SVG pages (this package) ─► PDF A3 / A4 / tablet
syNo sco[ ]┼─► IR: lanes + time ──┼─► LilyPond .ly (planned)  ─► metric passages, parts
glip TAEs ─┘                      └─► VexFlow (planned)       ─► live scores in the browser
```

## Quick start

```bash
npx tsx scripts/sco-pdf.ts library/scores/incursion-p1.sco out.pdf
npx tsx --test tests/sco.test.ts
```

The CLI prints diagnostics as `file:line: message`, writes HTML for `.html` targets,
and prints PDF with headless Chrome (`CHROME=/path` to override). The proof is
`library/scores/incursion-p1.sco`: page 1 of Incursion, transcribed from the 2023 PDF, and
`library/scores/incursion-p1.pdf`, its output (cover and one music page, A3 landscape).

```
!t INCURSION
!composer Azzigotti
!year 2021 - 23
!for 4th slide amplified tuba
!to Jack Adler-McKean
@tu tuba.slide4

§ 60 n4 =44 "conditional tempo, // make different tempi states"
mark 0 10.5
| 1.8 10.5 13.9 18.3
v1,v2 0-29.6 bar
sl 10.5-60 curve 10.5:0 16.2:.65 23.4:1 60:.95
bell 1 text "[o]" ; 1.8-10.3 arrow ; 18.1-22.2 wedge #blue ^
st 10.5-18.3 note Bb3 <> #green ppp "possibile sempre"
el 10.9-18.8 haze
below 33.9 "dont' allow e2 to stabilize"
```

## Writing in syNo (SCO pod)

In the dev server (`npm run dev`), the ribbon has a **SCO** pod (Alt+7). Start an
`sco[ … ]` block anywhere in an editor document: syNo blanks the block (the code around
it keeps sounding), the editor tints it as its own domain, and the pod renders the first
block's pages live beside the editor, with sco's diagnostics on document lines on top.
Pitch lists inside the block (`[n4 c d e]'8`, `[pc4 0 4 7]`, `[m 60 67]`) are read by
syNo's compiler. **PDF** opens Chrome's print dialog at the score's paper size
(choose *Save as PDF*). The pod is `src/components/ScoPod.svelte`; it does not exist
in builds.

## Deployment

**Local only.** sco lives in the repository and on GitHub, but is never deployed:
not to the anonymous review site (Pages) and not to syno.zztt.org. It runs on the
developer's machine (CLI, tests, `npm run dev`), where Chrome and LilyPond are installed.

- Enforced by the `sco-local-only` plugin in `vite.config.ts`: if any module of
  `src/packages/sco/` ends up in a built chunk, the build fails. The dev server is not
  affected, and code behind `import.meta.env.DEV` (the SCO pod) is dropped from builds.
- When it is ready to go online, it goes **only to syno.zztt.org** (the VPS can run
  LilyPond server-side): build with `SYNO_SCO=1 npm run build:identified`. Never set
  `SYNO_SCO` for the anonymous build; scores carry names, dedications and credits.
- Agents: do not import sco from syNo code that ships, and do not remove the guard.
  The syno-bridge workstream keeps its imports behind a dev-only or `SYNO_SCO` path.

## Folder map

| Path | Role | Owner workstream |
|---|---|---|
| `ir.ts` | The contract: the score as data. Changes need every workstream's review. | core |
| `parse.ts` | `.sco` text → IR, with line-numbered diagnostics. | syntax |
| `instruments.ts` | Instrument library: lanes per instrument. | instruments |
| `smufl.ts` | SMuFL codepoints (Bravura). | engraving |
| `render-svg.ts` | IR → true-size SVG pages. | engraving |
| `cover.ts` | Cover templates (`zz` = house style). | engraving |
| `index.ts` | Public API and printable HTML. | core |
| `../../../scripts/sco-pdf.ts` | Command line, PDF via headless Chrome (needs syNo to read pitch lists). | core |
| `../sco-block/` | `sco[ ]` detection and highlight; ships in syNo builds, tiny and score-free. | syno-bridge |
| `library/scores/` (repo root) | Real pieces as acceptance fixtures; they appear under **Scores** in syNo's Library, dev server only. | everyone (add, never edit another's) |
| `docs/` | The contracts below. | the workstream that owns the topic |
| `../../../tests/sco.test.ts` | Tests (`npm test` runs `tests/*.test.ts`). | everyone |

## Documents

- [ARCHITECTURE](docs/ARCHITECTURE.md): layers, principles, how syNo, glip, syntactile and Dendroreed connect.
- [SYNTAX](docs/SYNTAX.md): the `.sco` language, every directive and item.
- [REFERENCES](docs/REFERENCES.md): the notation treatises and the rules taken from them.
- [IR](docs/IR.md): the data contract and its invariants.
- [INSTRUMENTS](docs/INSTRUMENTS.md): lanes, how to add an instrument, the LilyPond `.ily` link.
- [BACKENDS](docs/BACKENDS.md): SVG/PDF today; LilyPond and VexFlow next; fonts and paper.
- [WORKSTREAMS](docs/WORKSTREAMS.md): the plan for several agents working at once, with file ownership and acceptance criteria. **Read this first if you are an agent.**

## Status (2026-12-18)

Proof of concept, working end to end. The syntax is a first draft: expect renames
before 1.0. In: cover `zz`; tuba and bass clarinet; lanes `line band grand staff
lane`; items `bar dash curve wedge arrow dot ring note text haze`; dynamics; marks; sync
guides; system separator; page flow; A3, A4 and tablet; PDF. Out: LilyPond and VexFlow
back ends, glip and syntactile symbols, parts, bundled font.
