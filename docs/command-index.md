# Automatic Help command index

Open **Help → commands**. Click the order control to cycle **↑**, **↓**,
and **topics**. Topic and context controls also cycle; hold any control to
open its custom menu. Shift-click cycles backward; arrow keys open a menu,
and Escape or an outside click closes it.

Rows show **command · explanation · type · where** with no separators or
vertical padding. Explanations use at most 15 words; expand a row to read its
full definition and references. The small footer shows only the filtered/total
count. Combine the shared search field with topic and context controls. Expand an
entry and click a reference to open the corresponding Guide section.

Entries are keyed by spelling **and context**. Audio `f`, formula `f()`, visual
`W`, audio `W`, and WORLD keywords retain separate records. Formula aliases
link to their canonical operations; score alternatives are not mislabeled as
the mathematical absolute-value alias.

The index combines these sources automatically:

- Every Help inline reference and code example, classified with the editor's
  lexer and its domain scanners.
- Messages, score symbols and WORLD keywords harvested from parser AST facts
  by `scripts/language-catalog.mjs`.
- The actual audio formula and Hydra function/signal catalogues.

`scripts/sync-library.mjs` regenerates `language-catalog.generated.ts` during
dev, test and build preparation. It also refreshes Help lessons from their
`.syn` source files. The UI builds the searchable index lazily when first
opened. There is no manually sorted duplicate command table.

Topics come from Help's chapter metadata, so a new theme appears without
editing the index implementation. A new command should still receive a Help
reference/example. Parser/catalogue entries without a dedicated reference are
listed with that status and link to their family reference; they are not
silently omitted or presented as fully documented. Negative examples of unknown
messages are excluded by the compiler's message validation.

This is a public language reference, including aliases and typed sublanguages;
it does not index arbitrary user-defined function names as built-in commands.
