# tools/laws — musical-law probes

Notation-side proxies for the composer's eight musical laws (variation/repetition,
deviation, tension/reset, polyphony, classic↔baroque phase, silence, articulation,
tutti). It compiles a score and prints a report with a score, the measured signal
and structural suggestions. It is a probe, not a judge: it does not hear audio,
performance or culture.

```sh
npx tsx tools/laws/analyze.ts [score.syn]
```

The design note and the critique are in
[docs/agents/musical-laws.md](../../docs/agents/musical-laws.md).

`npx tsx tools/laws/check.ts` runs the minimal units in `units/` and checks the
law profile of each one (9/9).

Playable law studies live in `library/autocode/agentic-laws/` and appear in
Library → Autocode → **The 3 and 8 laws**.
