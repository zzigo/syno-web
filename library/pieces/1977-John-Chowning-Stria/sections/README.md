# Generated section scores

These six files are produced by [`../tools/import-csound.mjs`](../tools/import-csound.mjs)
from Kevin Dahan's Csound reconstruction (SHA-256
`d11c41cf9333ca336e479af26a8e5291e448e3674fefdad151d37859c4f36be8`). Each is a
self-contained native syNo score, timed from its own section origin:

| file | elements | written span |
| --- | --- | --- |
| `T0.syn` | 44 | 165 s |
| `T286.syn` | 98 | 256 s |
| `T466.syn` | 91 | 144 s |
| `T610.syn` | 76 | 144 s |
| `T754G.syn` | 47 | 110 s |
| `END.syn` | 27 | 144 s |

Every emitted number is display-rounded to **3 decimals** by default (integers
print without `.0`, `-0` becomes `0`); the exact extraction stays in `../data/`.
Add `--precision 12` or `--exact` to regenerate the unrounded scores.

The complete arrangement (absolute times, 383 elements, 949 s) is
[`../Stria-CCRMA.syn`](../Stria-CCRMA.syn). Sections overlap in the original, so
they are not a partition: T286→T466 +4 s, T466→T610 +1 s, T610→T754G +1 s,
T754G→END +8 s. Use the section files to audition or analyse one section; use the
complete score to hear the arrangement.

Do not edit these files by hand: regenerate them with

```sh
node ../tools/import-csound.mjs /tmp/stria/stria-reference.csd --write   # default precision 3
node ../tools/verify-reconstruction.mjs /tmp/stria/stria-reference.csd
```

The mapping, calibrations and known limitations are documented in
[`../RECONSTRUCTION.md`](../RECONSTRUCTION.md). The musical work is John
Chowning's; the event data follows Dahan's published reconstruction. See
[`../PROVENANCE.md`](../PROVENANCE.md) before republishing.
