# Native visual grammar: agreed direction and editor support

Status: design agreement plus editor highlighting. The compiler and renderer do not yet execute v[]; no visual process glyphs are reserved by this document. Existing h[] fulldome rendering remains the executable prototype.

## Agreed foundations

- A statement-level `v[...]` is the native visual domain. It gets an independent region background and token palette, analogous to the distinct `x[...]` WORLD domain.
- One-character functions are interpreted in their enclosing domain. The audio namespace and existing WORLD/Hydra notation retain their current semantics.
- Preserve native field synthesis as the lower layer: compact atoms, spatial frequency, envelopes, duration and modulation. Perceptual processes extend this layer rather than replacing it.
- Inside the proposed visual language, `:` means **spatial phase modulation**. It is not a generic blend or an amplitude multiplier. `i` controls modulation depth; zero depth restores the unmodulated carrier.
- The phase model is `F(p,t) = sin(phi_carrier(p,t) + I(t) * sin(phi_modulator(p,t)))`. Spatial frequency units, coordinates, explicit phase motion and the index's user-facing scale remain design decisions.
- Higher-level processes grow from Purjinke collective and the source-grounded research in the sibling dome project. Their proposed names include Symmetry, Interference, DifferentialMotion, Adaptation, ColourContext and ThresholdStudy. Their eventual glyphs and parameter signatures are not final.

## Illustrative phrase (not executable yet)

```text
v[
  s12:s3i0>4v0>7>0'10
]
```

Within this proposal, the carrier is spatial, the modulator deforms its phase, the modulation depth evolves, and the visual intensity has its own envelope. No brightness-to-sound, pitch-to-colour or threshold measurement is implied.

## Editor implementation

The native visual region has a dark plum background, a pink token family and a warm phase-modulation colon. WORLD keeps its blue family; musical tokens retain their audio palette. Both CodeMirror and generated score HTML mark the visual domain. Incomplete statements remain highlighted while writing; comments and nested formula brackets do not prematurely terminate them.

Audio suffixes such as `s110v[shape]`, scalar `v[=formula]`, numeric lists and bare control references keep their current treatment. The draft scanner is deliberately conservative about ambiguous bare names; it is not a replacement for the future typed parser. A visual named-call rule will need to be resolved alongside scalar control references before the runtime grammar is implemented.

Visual values are excluded from musical numeric-role inference. A draft v[] score is still rejected by the audio compiler; highlighting must never imply that the visual runtime already works or silently strip invalid material to play the remainder.

## Verification

- `node --import tsx --test tests/visual-domain.test.ts`: scope boundaries, scalar-volume compatibility, nested/incomplete blocks, independent token roles, viewport clipping and HTML escaping.
- `node tools/fulldome/verify-visual-domain.mjs`: real CodeMirror decorations, computed domain colours, desktop and 380 px mobile layout. Screenshots are saved in output/visual-domain/.
- Full existing suite: 838 tests passed at integration; type checks reported no errors or warnings.
