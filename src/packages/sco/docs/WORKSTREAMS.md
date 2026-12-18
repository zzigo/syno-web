# Workstreams — working on sco with several agents

Read this before you touch the package. Each workstream owns files; agents on
different workstreams can run at the same time because they never edit the same file.
The IR (`ir.ts`) is shared and changes only through *Contract changes* below.

## Rules for every agent

1. **Stay in your files.** The table says which files your workstream owns. Need a
   change elsewhere? Write it under *Requests* at the end of this page and stop there.
2. **Never import outside the package.** No `../` import leaving `src/packages/sco/`.
   The package must move to its own repository unchanged.
3. **Pure and total.** Parsing and rendering never throw, never touch the DOM or disk.
   I/O lives in `scripts/sco-pdf.ts` only.
4. **A real piece justifies every feature.** Add or extend a fixture in `library/scores/`
   (new file per piece; do not edit another workstream's example).
5. **Tests pass.** `npx tsx --test tests/sco.test.ts`, then the whole `npm test` before
   handing back. Add tests to your own `describe` area of `tests/sco.test.ts`, or a new
   `tests/sco-<workstream>.test.ts` (preferred, avoids edit conflicts).
6. **Check the PDF.** Render `library/scores/incursion-p1.sco` and look at it next to the
   original (`/Users/zztt/projects/25-zztt/zzttp/public/scores/Azzigotti_2023_Incursion.pdf`,
   page 3). Visual regressions are failures.
7. **Docs move with code.** Change the doc page your workstream owns in the same step.
8. **Local only.** Never make sco reach a deployed bundle; the build guard in
   `vite.config.ts` must stay ([README](../README.md#deployment)).
9. **Commit nothing** unless the user asks; never touch syNo files outside the package
   and `tests/sco*.test.ts`.

## Workstreams

| # | Workstream | Owns | Depends on | Done when |
|---|---|---|---|---|
| 1 | **core** | `ir.ts`, `index.ts`, `scripts/sco-pdf.ts`, `docs/IR.md`, `docs/ARCHITECTURE.md`, this page | — | Contract changes merged; CLI supports `--watch` and HTML preview. |
| 2 | **syntax** | `parse.ts`, `docs/SYNTAX.md`, `tests/sco-syntax.test.ts` | IR | `box`, `glyph`, `syn`, `ly{}` items parse; beats in metric systems; every error has a test. |
| 3 | **engraving** | `render-svg.ts`, `cover.ts`, `smufl.ts`, `docs/BACKENDS.md` (SVG part), `tests/sco-engraving.test.ts` | IR | Bravura bundled (same output on any machine); dynamics and words avoid collisions; 8va small staff; Incursion pages 3–4 reproduced. |
| 4 | **instruments** | `instruments.ts`, `docs/INSTRUMENTS.md`, `library/scores/<piece>.sco` | IR (new lane kinds go through core) | Organ (Apomixis) and bass clarinet with multiphonic diagram lanes, each with a real page. |
| 5 | **lilypond** | `render-ly.ts` (new), `ly/` templates (new), `docs/BACKENDS.md` (LilyPond part), `tests/sco-ly.test.ts` | IR, instruments | A metric passage renders through LilyPond and embeds in a page; `.ly` snapshot tests; templates ported from `My Drive/sco/dev-sco/ly`. |
| 6 | **syno-bridge** | `src/components/ScoPod.svelte` (done: live pages, diagnostics, PDF), `src/packages/sco-block` (blocks, highlight), `maskScoBlocks` in `src/core/parser.ts` `compile`, `src/core/sco-realize.ts`, the dev-only wiring in `Workspace.svelte` and `App.svelte` | syntax | Diagnostics underline editor lines; click a page item to jump to its source line; `.sco` highlighting. |
| 7 | **symbols** | `symbols.ts` (new): glip TAE and syntactile `glyph-doc/v1` loaders | IR (`Item.glyph`) | A glyph placed by its anchor (`data-anchor-x/y`) from a syntactile SVG and a glip id. |
| 8 | **live** | `render-vexflow.ts` (new) | IR, syntax | Dendroreed: the same `.sco` gives a live VexFlow view and a printed part. |

Suggested order: start 2, 3 and 4 in parallel (they share only the IR). Start 5 after
4 has one metric instrument; 6 after 2; 7 after core adds `Item.glyph`; 8 last.

## Contract changes (IR)

Propose here, with the field, its unit and invariant, and which workstreams it
touches. Core applies it to `ir.ts` and `docs/IR.md`; owners update their parts.

- *(open)* `Item.glyph` — for symbols (7). Touches syntax, engraving.
- *(open)* `System.metric`, `Item.beats` — metric lanes (2, 5). Touches syntax, engraving, lilypond.
- *(open)* `Lane.ly` — LilyPond template per lane (4, 5).

## Requests

Write cross-workstream requests here: who asks, which file, what, why.

- *(none yet)*

## Handing back

End each session with: what changed (files), what the PDF looks like now (attach or
describe the page), test results, what you did not finish, and any open request.
