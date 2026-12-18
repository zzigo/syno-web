/**
 * npx tsx scripts/sco-pdf.ts <in.sco|in.syn> <out.pdf|out.html>
 * Reads the first sco[ … ] block (or the whole file when it has none), realizes syNo
 * pitch/time fragments with syNo's compiler, prints diagnostics with document lines,
 * writes printable HTML and, for .pdf, prints it with headless Chrome at the score's
 * paper size. CHROME=/path overrides the browser. Local tool: sco is never deployed.
 */
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseSco, scoreHTML} from '../src/packages/sco/index';
import {scoBlocks} from '../src/packages/sco-block';
import {synoRealizer} from '../src/core/sco-realize';

const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error('usage: tsx scripts/sco-pdf.ts <in.sco> <out.pdf|out.html>'); process.exit(2); }
const text = readFileSync(input, 'utf8');
const block = scoBlocks(text)[0];
const score = parseSco(block ? text.slice(block.bodyFrom, block.bodyTo) : text, {line: block?.line ?? 1, realize: synoRealizer()});
for (const d of score.diagnostics) console.error(`${input}:${d.line}: ${d.message}`);
const font = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/packages/sco/fonts/Bravura.otf')).href;
const html = scoreHTML(score, {font});
if (output.endsWith('.html')) writeFileSync(output, html);
else {
  const page = path.join(mkdtempSync(path.join(tmpdir(), 'sco-')), 'score.html');
  writeFileSync(page, html);
  const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  execFileSync(chrome, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${path.resolve(output)}`, 'file://' + page], {stdio: 'ignore'});
}
console.log(`${output} · ${score.systems.length} system(s) · ${score.diagnostics.length} diagnostic(s)`);
process.exit(score.diagnostics.length ? 1 : 0);
