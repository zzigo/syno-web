# tools/godel — weight ladder dry run

Deterministic simulation of the `&k` mutation weights (`k/9`): it measures form
growth and behavioural displacement, plans the edits, calibrates the operator
costs from what actually moved, and writes a prompt patch. It never touches the
compiler or the application prompts.

```sh
npx tsx tools/godel/run.ts
```

Reads `seed.syn`; writes to `output/godel/`:

- `L1.syn` … `L9.syn` — one valid daughter per level;
- `report.json` — capacity, learned costs, per-level measurements and hashes;
- `prompt-patch.md` — the patch a real `&k` call would receive.

The design note is [docs/agents/godel-weights.md](../../docs/agents/godel-weights.md).
