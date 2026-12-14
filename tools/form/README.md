# tools/form — form before notes

Prototype of the two-stage agent contract: first conjecture a **macro/micro
attack form**, then write pitches and timbres inside it. The host renders a
playable skeleton so the model never has to invent time ad hoc.

```sh
npx tsx tools/form/plan.ts [apollonian 0..1] [duration seconds]
```

- `apollonian` 1 → geometric, periodic, balanced sections; 0 → irregular,
  asymmetric, baroque durations and attacks.
- Outputs `output/form/plan.json` (macro sections, density, register, tutti,
  silence; micro grid, talea, ornament, drift) and `output/form/skeleton.syn`.

The model's first response should be the plan JSON; the host validates the time
budget and renders the skeleton; the second response fills each section. The
skeleton is a placeholder composition, not a finished piece.

Design note: [docs/agents/musical-laws.md](../../docs/agents/musical-laws.md).
