# syNo Syntax

Syntax highlighting for `.syn` scores in Visual Studio Code.

Install the generated `syno-syntax-0.1.0.vsix` with **Extensions: Install from
VSIX…** in the Command Palette. Open a `.syn` file; its language mode should
be **syNo**. Select **Preferences: Color Theme → syNo Dark** for the web
editor's palette. Your other themes remain available.

The semantic provider bundles the web editor's actual `syntaxSpans` lexer,
including numeric roles, named expressions, notes, chords, taleas, sample
scrubbing, visual phase modulation and nested visual operators. The same
WORLD and native-visual range scanners distinguish blue `x[]` from plum
`v[]`. Hydra `h[]` keeps its function and signal colours. Background tints
can be disabled with `syno.domainBackgrounds`.

The palette and theme are generated from the web editor's CSS. TextMate
provides initial/fallback highlighting, and the semantic provider refines
it using the shared lexer. The standalone grammar is
`syntaxes/syno.tmLanguage.json`; editors using only TextMate receive the
lexical approximation rather than the compiler-aware numeric roles.

This package supplies highlighting and bracket/comment editing. Playback,
export, diagnostics and live sounding-note animations belong to the syNo app.
It performs no audio playback, network requests or subprocess execution.
Apostrophes introduce durations and are deliberately not auto-closed as strings.

To rebuild from the syNo repository:

```sh
npm run export:vscode
```

This generates the grammar, palette, theme and bundled lexer, then packages
the extension with Microsoft's `@vscode/vsce`. The first packaging run needs
network access to obtain that tool. `npm run export:vscode -- --no-vsix`
generates the unpacked extension without downloading the packaging tool.
The VSIX is written to `output/vscode/`.

VS Code's syntax and semantic extension formats:

- https://code.visualstudio.com/api/language-extensions/syntax-highlight-guide
- https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide

License: 0BSD. Bundled third-party notices are included separately.
