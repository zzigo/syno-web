// SPDX-License-Identifier: 0BSD
// Minimal-unit check: each file isolates one law. The thresholds are deliberately
// loose; they catch a broken probe, not a bad piece.
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
const analyze = new URL('./analyze.ts', import.meta.url).pathname;
const units = readdirSync(new URL('./units/', import.meta.url)).filter(f => f.endsWith('.syn')).sort();
const expect: Record<string, Record<string, [number, number] | 'na'>> = {
  '01-repetition': {'1.1': [.7, 1], '2': [0, .2], '4': [0, .5]},
  '02-variation': {'1.1': [.7, 1], '4': [.7, 1]},
  '03-deviation-return': {'2': [.5, 1]},
  '04-saturation-reset': {'3': [.8, 1]},
  '05-order-entropy-order': {'5': [.7, 1]},
  '06-silence': {'6': [.9, 1]},
  '07-articulation': {'7': [.5, 1]},
  '08-tutti-mass': {'8': [.9, 1]},
  '09-vertical': {'2': 'na', '3': 'na', '6': 'na'},
};

const lawOrder = ['1.1', '2', '3', '4', '5', '6', '7', '8'];
const rows: {unit: string; law: Record<string, string>}[] = [];
for (const unit of units) {
  const out = execFileSync('npx', ['tsx', analyze, new URL(`./units/${unit}`, import.meta.url).pathname], {encoding: 'utf8', cwd: here});
  const law: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const m = line.match(/^(.+?)\s{2,}(N\/A|\d+\.\d{2})\s/);
    if (m) law[m[1].trim().split(/\s/)[0]] = m[2];
  }
  rows.push({unit: unit.replace('.syn', ''), law});
}

console.log('unit'.padEnd(26) + lawOrder.map(l => l.padStart(5)).join(''));
for (const row of rows) console.log(row.unit.padEnd(26) + lawOrder.map(l => (row.law[l] ?? '?').padStart(5)).join(''));

const failures: string[] = [];
for (const [unit, checks] of Object.entries(expect)) {
  const row = rows.find(r => r.unit === unit);
  if (!row) { failures.push(`${unit}: missing`); continue; }
  for (const [law, want] of Object.entries(checks)) {
    const got = row.law[law];
    if (want === 'na') { if (got !== 'N/A') failures.push(`${unit} law ${law}: expected N/A, got ${got}`); continue; }
    const n = Number(got);
    if (!Number.isFinite(n) || n < want[0] || n > want[1]) failures.push(`${unit} law ${law}: expected ${want[0]}..${want[1]}, got ${got}`);
  }
}
console.log('');
if (failures.length) { console.log(failures.map(f => 'FAIL ' + f).join('\n')); process.exitCode = 1; }
else console.log(`${rows.length}/${rows.length} units meet the expected law profile.`);
