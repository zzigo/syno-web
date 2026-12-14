# NIME 2027 paper draft — Musical Agentic Writing in syNo

Anonymous review build of the NIME 2027 Paper & Research submission.

- `main.tex` — source (`\documentclass[sigconf,anonymous,review]{nimeart}`).
- `main.pdf` — compiled review PDF.
- `nimeart.cls` — NIME paper class, from the official
  [nime-template](https://github.com/NIME-conference/nime-template) repository
  (LPPL; a fork of ACM `acmart`).
- Word count: about 3,340 words in the main text (NIME 2027 allows 2,000–6,000,
  excluding title, abstract, references and the ethical statement).

Build:

```sh
latexmk -pdf -interaction=nonstopmode main.tex
```

The paper is double-blind: author and affiliation are placeholders. The camera-ready
version changes the class options to `\documentclass[sigconf]{nimeart}` and adds the
real authors. No identifying URLs, no author names and no acknowledgements are in
the review build.

The paper reports the `&k` weight ladder, the calibration loop, the eight-law probes,
the nine minimal units and the one-second scale-gate case. The code and the design
notes live in the repository: `tools/godel/`, `tools/laws/`, `docs/agents/`.
