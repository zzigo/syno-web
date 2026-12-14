# Growth visuals

A native visual template can follow a sound inside a growth body:

```syno
G234(
 s220v4'1e1454
 v[p.04x[=.65*$x]y[=.65*$z]v9]
)
```

The compiler binds the visual block to the actual audio events emitted by the immediately preceding statement in that scope. Each excitation receives its own copy of the template. The generator is not run twice. A named sound call can be that preceding statement. The same mechanism supports the existing static growth families and cloud excitation gates.

The complete template timeline fits the final excitation duration. Without an explicit visual duration, a single point spans the source gate. Explicit visual gates, offsets and local sections establish proportions within that template before fitting. Existing `>` paths remain numeric interpolation across the resulting owner gate. `$t` is global time, `$e` owner elapsed time and `$u` normalized owner time. Geometry and composition retain their complete-body clocks.

| Source | Value inside the template |
| --- | --- |
| `$x`, `$y`, `$z` | Node birth coordinates, the same values available to its sound |
| `$gen` | Normalized ancestry depth |
| `$born` | Normalized birth order |
| `$energy` | Normalized node energy |
| `$kin` | Normalized lineage sector |

These are node values, not a screen projection or live trajectory. Choose the projection explicitly: `x[=.65*$x]y[=.65*$z]` is a top-down view; mapping `$y` to size is a separate authored relation. Time functions can animate the mark independently. Independent root-level `v[]` keeps its existing clock and meaning, and does not receive node variables.

Written template level is multiplied by source level / 9 and its excitation envelope. `v9` therefore follows the written source level and envelope. Level curves include gate edges, ADSR corners and source automation breakpoints, with bounded intermediate samples. They do not estimate post-filter output, reverberant energy or perceived loudness. A cloud creates one visual excitation per cloud gate rather than one per random grain; modal tails do not extend the visual excitation.

Resolution occurs after inheritance, clonal alignment and call suffixes. Thus changes to seed, growth geometry, audio gate or written level update both streams during normal compilation, without an external authoring script. Visual source metadata records the source audio event ID for inspection. Changing only visual position, size, geometry or masks leaves musical identity unchanged when the source timing is unchanged.

The excitation envelope is applied once around the completed template, preserving mask and displacement-driver values. This uses one of the eight allowed process levels. Template copies have independent process IDs, avoiding accidental mask, opacity or rotation sharing between nodes. Existing limits remain: sixteen simultaneous native visual leaves, process depth and compilation point budgets. Oversized growth templates fail explicitly. A template needs preceding growth events in the same scope. Nested standalone visual blocks outside growth and `!` audio sends inside templates are rejected; independent `s!` fields remain available at score level.

Library → Perception → **16 · Growth excitations** is a 24-second study: birth/position, inheritance/size, cloud/body. Keep Loop off, seed 3181. Change the seed, then the `tone` gate, then only the visual projection scale. Help → **Growth visuals · shared node excitations** documents the same notation, and Commands lists the Visual node sources.

This path prepares a shared event model for later 3D representations. Texture binding and authored `x[]` fulldome output remain separate future work.
