# Notation references

The treatises sco checks its engraving rules against. The PDFs stay in the author's
library (not in this repository: they are copyrighted):

`~/Library/CloudStorage/GoogleDrive-…/My Drive/libros/s123.biblio/notación/`

- `tratados de notación/Gould_2011_Behind bars the definitive guide to music notation.pdf`
  (text layer; `pdftotext -layout` then grep works).
- `tratados de notación/Stone_1980_Music notation in the twentieth century a practical guidebook.pdf`
  (scanned, no text layer: read pages as images).
- The rest of the folder: TENOR proceedings, Cage *Notations*, Dimpker *Extended
  notation*, parametric, spatial, electronic and non-linear notation.

## Rules applied, with their source

| Rule | Source | Where in sco |
|---|---|---|
| A staff space either side of a barline before a symbol | Gould p. 42 | `render-svg.ts` `x` (metric pad) |
| Barlines join instrumental sections, as margin brackets do | Gould p. 518 | `metric.ts` barline runs, `instruments.ts` `section` |
| A square bracket per section (also one stave); a brace per keyboard/harp part, inside | Gould pp. 516–517 | `render-svg.ts` `drawMargin` |
| The systemic barline joins every staff at the left edge | Gould p. 521 | `render-svg.ts` `drawSystem` |
| A hairpin may cross a barline, never start or end on one | Gould p. 105 | `drawHairpin` starts after the attack |
| Score order: woodwind, brass, percussion, keyboards, strings | Gould p. 511 | templates, `@` order |

Add a row whenever a rule from these books changes the renderer.
