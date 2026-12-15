# Development log

## 2026-12-15 — Increment 2: scaffolds and rails

New prototype src/core/growth-rails.ts separates an authored scaffold (root and
regime-specific permitted operators) from host-owned rails, graph state and
untrusted growth intents. The transaction checks revision, regime, growth kind,
operator, parent, duplicate identity, depth, total nodes, children per parent,
and per-tick budget. Rejection returns the unchanged graph and a reason.
Successful admission produces a new graph revision. No code is executed from
model strings. The three initial growth kinds are accretive, branching and
clonal; only clonal currently has a distinct inheritance check. Full musical
material inheritance, canonical deduplication, selection, parser integration and
the agent service remain future work. Policy and graph must be host-owned; TS
readonly is not a runtime security boundary.

Default rails (provisional): 128 total nodes including root, depth 8, 4 children
per parent, 2 accepted additions per logical tick. These are experimental bounds,
not biologically derived constants. The agent cannot supply rails, host tick or
host regime through the proposal. Distinguish independent runtime scheduling
from model proposal latency. A valid proposal is not an artistic evaluation.

Candidate notation remains Y738&(G234(s110) | S432(n2)). Keep defaults implicit,
but inspectable. Current kernel does not yet connect Y state to the transaction:
the host must supply the current regime explicitly. No change to main or deployment.

Tests: tests/growth-rails.test.ts specifies four checks (immutability, rejection,
genealogy across regimes, clonal inheritance). Tests are written, not yet verified
by CI. The previous branch run 49661417542 failed at npm run check with 79 errors
and 4 warnings in 8 files, including missing WebGPU types; npm test and build
were skipped. These errors need independent diagnosis against main; do not
attribute or claim they are unrelated without a baseline run.

Next engineering step: integrate pure controller + admission through a host-owned
instance and recorded context/proposal stream; then add Y parser/IR and tests.
Do not create executable Library examples before integration.

Paper: venue-neutral Markdown/BibTeX dossier established. xCoAx remains only a
potential venue; no registration or submission. No access to local Mac path.
