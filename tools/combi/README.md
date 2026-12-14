# tools/combi — combinatorial timbre and behaviour

Read a score, list the synthesis/behaviour combinations it can grow into from
simplest to most complex, and mix seeded complex timbres.

```sh
npx tsx tools/combi/explore.ts library/autocode/10-Formal-macroform.syn --hz 220 --max 4
npx tsx tools/combi/explore.ts <file> --random 8
```

Core: [`src/core/combinatorics.ts`](../../src/core/combinatorics.ts).
Design: [`docs/agents/combinatorics.md`](../../docs/agents/combinatorics.md).
