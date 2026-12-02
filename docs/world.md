# WORLD — spatial package, step 1

The root statement `x[...]` declares a static world, not the acoustic speaker-room (`!room`) or FOLD. Open the WORLD dock (Cmd/Ctrl+5). It previews the current valid score independently of audio Play. Use WASD / Q E, arrow keys, drag to look, or the on-screen navigation controls. The room selector switches independent spaces; it is not a portal.

```
x[room0 cube[room0[.25,.5,.35]] sphere[room0[.75,.5,.65]] player[room0[.5,.5,.85]]]
```

One block per score; roomN is an identifier and auto-created at first use. A room defaults to 3×3×3 metres; roomN[w,h,d] overrides dimensions. Positions are local normalized XYZ, y up, origin at a corner. cube[roomN[x,y,z],size] and sphere[...] accept an optional size in metres (edge or diameter, default .35); omitted position is the centre. Player defaults to the first room, [.5,.5,.85], looking toward -Z. x[] creates the default world. All data is deterministic; bounds: 32 rooms, 256 props. Static declarations do not emit or modify audio events.

The implementation is a pure model/parser plus a Canvas 2D perspective wireframe renderer (following existing FOLD conventions) and a Svelte dock. No new dependency. It is deliberately not a physics engine: navigation clamps the camera at room boundaries but has no prop collision, portals, assets, AI, network, scheduling or sound bindings. These can be added independently. Renderer can be replaced with Three.js through the same world data contract.

The first score is in the Pieces folder but is not registered in the public review library. Do not deploy this experimental branch to the anonymous review site.
