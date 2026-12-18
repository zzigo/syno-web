/**
 * npx tsx src/packages/sco/cli.ts <in.sco> <out.pdf|out.html>
 * Parses, prints diagnostics, writes printable HTML and, for .pdf, prints it with
 * headless Chrome at the score's paper size. CHROME=/path overrides the browser.
 */
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseSco, scoreHTML} from './index';

const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error('usage: tsx src/packages/sco/cli.ts <in.sco> <out.pdf|out.html>'); process.exit(2); }
const score = parseSco(readFileSync(input, 'utf8'));
for (const d of score.diagnostics) console.error(`${input}:${d.line}: ${d.message}`);
const html = scoreHTML(score);
if (output.endsWith('.html')) writeFileSync(output, html);
else {
  const page = path.join(mkdtempSync(path.join(tmpdir(), 'sco-')), 'score.html');
  writeFileSync(page, html);
  const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  execFileSync(chrome, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${path.resolve(output)}`, 'file://' + page], {stdio: 'ignore'});
}
console.log(`${output} · ${score.systems.length} system(s) · ${score.diagnostics.length} diagnostic(s)`);
process.exit(score.diagnostics.length ? 1 : 0);
