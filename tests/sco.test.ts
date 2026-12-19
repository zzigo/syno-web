import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseSco, renderScore, scoreHTML, SP} from '../src/packages/sco/index';
import {split, notate, breakSystem, timeMap, showsMeter} from '../src/packages/sco/metric';
import {scoToSyno} from '../src/packages/sco/sound';
import {wrap, shortYear} from '../src/packages/sco/cover';
import {scoBlocks, maskScoBlocks, scoSpans} from '../src/packages/sco-block';
import {synoRealizer} from '../src/core/sco-realize';
import {compile} from '../src/core/parser';

/** A score file is a syNo document: its first sco[ … ] block, read with syNo's realizer. */
const load = (path: string) => {
  const text = readFileSync(path, 'utf8'), b = scoBlocks(text)[0];
  assert.ok(b?.closed, `${path} has a closed sco[ block`);
  return parseSco(text.slice(b.bodyFrom, b.bodyTo), {line: b.line, realize: synoRealizer()});
};

test('sco: header, organic, systems and items parse into the IR', () => {
  const s = parseSco(`!t INCURSION\n!composer Azzigotti\n!year 2021 - 23\n!for 4th slide amplified tuba\n!to Jack\n!paper A4 portrait\n@tu tuba.slide4\n§ 60 n4 =44 "note"\nmark 0 10.5\n| 1.8 10.5\nv1,v2 0-29.6 bar\nsl 10-20 curve 10:0 20:1\nst 10-18 note Bb3 <> #green ppp "sempre"\nbelow 33 "text"`);
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.meta.title, 'INCURSION'); assert.equal(s.meta.paper, 'A4'); assert.equal(s.meta.orientation, 'portrait');
  assert.equal(s.instruments[0].alias, 'tu');
  const sys = s.systems[0];
  assert.equal(sys.duration, 60); assert.equal(sys.tempo, 44); assert.equal(sys.label, '4'); assert.equal(sys.note, 'note');
  assert.deepEqual(sys.marks, [0, 10.5]); assert.deepEqual(sys.sync, [1.8, 10.5]);
  assert.deepEqual(sys.items.filter(i => i.shape === 'bar').map(i => i.lane), ['v1', 'v2']);
  assert.deepEqual(sys.items.find(i => i.shape === 'curve')?.points, [[10, 0], [20, 1]]);
  const note = sys.items.find(i => i.shape === 'note')!;
  assert.equal(note.pitch, 'Bb3'); assert.equal(note.head, 'diamond'); assert.equal(note.dyn, 'ppp'); assert.equal(note.text, 'sempre'); assert.equal(note.color, '#1fa34a');
  assert.equal(sys.below[0].text, 'text');
});

test('sco: mistakes become line-numbered diagnostics, never throws', () => {
  const s = parseSco(`!nope\n@x violin\n@tu tuba.slide4\nv1 0-1 bar\n§ 10\nzz 0-1 bar\nv1 5-2 bar\nv1 0 blob\nsl 0-1 curve 0:1\nst 0-1 note\n!paper A5`);
  assert.deepEqual(s.diagnostics.map(d => d.line), [1, 2, 4, 6, 7, 8, 9, 10, 11]);
  assert.match(s.diagnostics[3].message, /no lane "zz"/);
});

test('sco: renders a zz cover and true-size pages with Bravura glyphs', () => {
  const s = load('library/scores/incursion-p1.sco');
  assert.deepEqual(s.diagnostics, []);
  const pages = renderScore(s);
  assert.equal(pages.length, 2);
  assert.match(pages[0], /INCURSION/); assert.match(pages[0], /AZZIGOTTI \/23/); assert.match(pages[0], /to Jack Adler-McKean/);
  assert.match(pages[1], /width="420mm" height="297mm"/);
  assert.ok(pages[1].includes('\uE050') && pages[1].includes('\uE062'), 'treble and bass clefs');
  assert.match(scoreHTML(s), /@page\{size:420mm 297mm/);
  assert.deepEqual(wrap('FOR 4TH SLIDE AMPLIFIED TUBA', 14), ['FOR 4TH SLIDE', 'AMPLIFIED TUBA']);
  assert.equal(shortYear('2021 - 23'), '23');
});

test('sco: quartet template — alias targets, staff names, clefs per instrument, SMuFL divider', () => {
  const s = load('library/scores/template-string-quartet.sco');
  assert.deepEqual(s.diagnostics, []);
  assert.deepEqual(s.instruments.map(i => i.label), ['Vn. I', 'Vn. II', 'Va.', 'Vc.']);
  assert.deepEqual(s.systems[2].items.filter(i => i.shape === 'note' && i.pitch === 'D5').map(i => i.instrument), ['vn1', 'vn2']);
  const pages = renderScore(s, {font: 'file:///Bravura.otf'});
  assert.ok(pages[1].includes('\uE05C'), 'alto clef for the viola');
  assert.ok(pages[1].includes('\uE007'), 'system divider glyph between systems');
  assert.match(pages[1], />Va\.</);
  assert.match(pages[1], /@font-face\{font-family:ScoBravura;src:url\("file:\/\/\/Bravura\.otf"\)\}/);
});

test('sco: orchestra template — staff size shrinks so one system fits an A3 portrait page', () => {
  const s = load('library/scores/template-orchestra.sco');
  assert.deepEqual(s.diagnostics, []);
  const pages = renderScore(s);
  assert.equal(pages.length, 3, 'cover + one system per page');
  assert.ok(SP < 28 && SP >= 18, `staff space ${SP}`);
  assert.ok(pages[1].includes('\uE069'), 'percussion clef');
  assert.ok(pages[1].includes('\uE529'), 'pppp');
});

test('sco: an alias that is not defined is a diagnostic', () => {
  const s = parseSco('@vn1 vn\n@vc vc\n§ 10\nvx 0-1 bar\nvn1.zz 0 dot');
  assert.deepEqual(s.diagnostics.map(d => d.line), [4, 5]);
});

test('sco[ block: syNo skips it, keeps the code around it, and lines stay document lines', () => {
  const doc = 's220\nsco[\n@vn vn\n§ 20\nvn 0-8 [n5 e f# g a] mp ; 9 nope\n]\nt330';
  assert.deepEqual(scoBlocks(doc).map(b => [b.line, b.closed]), [[2, true]]);
  assert.equal(maskScoBlocks(doc).split('\n').length, doc.split('\n').length);
  assert.deepEqual(compile(doc, 1, 0, 0, true).events.map(e => Math.round(e.freq.start)), [220, 330]);
  const b = scoBlocks(doc)[0], s = parseSco(doc.slice(b.bodyFrom, b.bodyTo), {line: b.line, realize: synoRealizer()});
  assert.deepEqual(s.diagnostics.map(d => d.line), [5], 'the bad shape is reported on its document line');
  assert.match(s.diagnostics[0].message, /Unknown shape "nope"/);
});

test('sco: syNo pitch lists use syNo time — a span divides, \' and : keep their own', () => {
  const r = synoRealizer();
  const s = parseSco("@vn vn\n§ 20\nvn 4-12 [n4 c d e f] pp ; 14 [m 72 74]:1 ; 16 [pc4 0 4 7]'1.5 ; 18-20 [n4 g [a b]]", {realize: r});
  assert.deepEqual(s.diagnostics, []);
  const notes = s.systems[0].items.map(i => `${i.t0}-${i.t1} ${i.pitch}`);
  assert.deepEqual(notes, ['4-6 C4', '6-8 D4', '8-10 E4', '10-12 F4', '14-15 C5', '15-16 D5',
    '16-16.5 C4', '16.5-17 E4', '17-17.5 G4', '18-19 G4', '19-19.5 A4', '19.5-20 B4']);
  assert.equal(s.systems[0].items[0].dyn, 'pp');
  assert.equal(s.systems[0].items[1].dyn, undefined, 'a dynamic marks the first note of the list');
  assert.match(parseSco('@vn vn\n§ 4\nvn 0 [n4 c x]').diagnostics[0].message, /read by syNo/);
});

test('sco[ highlight: sco roles outside fragments, syNo tokens inside, f# is not a comment', () => {
  const doc = 'sco[\n# note\nvn 0-8 [n5 e f# g] pp "dolce" ; 9 dot #green\n]';
  const {spans, fragments} = scoSpans(doc, scoBlocks(doc)[0]);
  const at = (t: string) => spans.find(s => doc.slice(s.from, s.to) === t)?.cls;
  assert.equal(at('# note'), 'syno-comment');
  assert.equal(at('0-8'), 'syno-timeshift');
  assert.equal(at('pp'), 'syno-intensity');
  assert.equal(at('dot'), 'syno-process');
  assert.equal(at('#green'), 'syno-param');
  assert.deepEqual(fragments.map(f => doc.slice(f.from, f.to)), ['[n5 e f# g]']);
});

test('sco: !staffsize and !separation set the staff space and the gaps', () => {
  const base = '@vn vn\n@vc vc\n§ 10\nvn 0 dot';
  renderScore(parseSco('!staffsize 6\n' + base)); assert.equal(SP, 15, '6 mm staff = 1.5 mm space');
  const tight = renderScore(parseSco('!staffsize 6\n' + base))[1], wide = renderScore(parseSco('!staffsize 6\n!separation 12 20\n' + base))[1];
  const staffY = (svg: string) => [...svg.matchAll(/<line x1="[\d.]+" y1="([\d.]+)"/g)].map(m => Number(m[1]));
  assert.ok(Math.max(...staffY(wide)) > Math.max(...staffY(tight)), 'wider separation pushes the cello down');
  assert.deepEqual(parseSco('!staffsize 0\n!separation a\n!separation 2 3 4').diagnostics.map(d => d.line), [1, 2, 3]);
  const s = parseSco('!separation 5 12\n' + base);
  assert.deepEqual([s.meta.separation, s.meta.systemGap], [5, 12]);
});

test('sco: a staff makes room for its ledger notes so neighbours never collide', () => {
  const doc = (pitch: string) => `!cover none\n!staffsize 6\n!separation 3\n@a perc\n@hp hp\n§ 10\nhp 1 note ${pitch}`;
  const firstHarpLine = (pitch: string) => {
    const ys = [...renderScore(parseSco(doc(pitch)))[0].matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="\2"/g)]
      .filter(m => Number(m[3]) - Number(m[1]) > 500).map(m => Number(m[2])); // staff lines span the page; ledgers are short
    return [...new Set(ys)].sort((x, y) => x - y)[5]; // perc staff has 5 lines; the 6th line is the harp's top
  };
  assert.ok(firstHarpLine('F#6') > firstHarpLine('C5'), 'a high harp note pushes the harp staff down');
  assert.equal(firstHarpLine('C5'), firstHarpLine('E5'), 'notes inside the staff change nothing');
});

test('sco metric: § bars =bpm gives the duration; values, rests, beams and signatures are drawn', () => {
  assert.deepEqual(split(2.5), [2, 0.5]);
  assert.deepEqual(split(1.5), [1.5]);
  const s = parseSco('!cover none\n@vn vn\n@vc vc\n§ 2×4/4 3/8 =60\nvn 0-1 note C5 ; 1-1.5 note D5 ; 1.5-2 note E5 ; 2-4 note F5 ; 4-9 note G4\nvc 0-4 note C3', {realize: synoRealizer()});
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.systems[0].duration, 9.5);
  assert.deepEqual(s.systems[0].meters?.map(m => `${m.num}/${m.den}`), ['4/4', '4/4', '3/8']);
  const svg = renderScore(s)[0];
  assert.ok(svg.includes('\uE084'), 'time signature digit 4');
  assert.ok(svg.includes('\uE083\uE088') || svg.includes('\uE083'), 'time signature 3/8');
  assert.ok(svg.includes('\uE0A3'), 'half note head for F5');
  assert.ok(svg.includes('\uE4E3'), 'whole-bar rest where the cello is silent');
  assert.ok(svg.includes(`stroke-width="${SP * 0.5}"`), 'a beam joins D5 and E5');
  assert.match(parseSco('§ 4/5').diagnostics[0].message, /lower number/);
});

test('sco rhythm: syNo groups make tuplets, hairpins parse, [ continues lines, sections share barlines', () => {
  assert.deepEqual(notate(1 / 3), [{w: 0.5, real: 1 / 3, k: 3}]);
  assert.deepEqual(notate(0.2), [{w: 0.25, real: 0.2, k: 5}]);
  const s = parseSco("!cover none\n@vn vn\n@va va\n@hn hn\n§ 4/4 =60\nvn 0 [pc5 1 2 [3 3 3] 1]:n4 p<ff\nva 0 [n c4 . c4 c4,\n  e4 . e4 e4]'4\nhn 0-4 [n bb4] f>p", {realize: synoRealizer()});
  assert.deepEqual(s.diagnostics, []);
  const vn = s.systems[0].items.filter(i => i.instrument === 'vn');
  assert.equal(vn.length, 6);
  assert.deepEqual(vn[0].hairpin, {dir: '<', to: 'ff', t1: 4});
  assert.equal(vn[0].dyn, 'p');
  assert.equal(s.systems[0].items.filter(i => i.instrument === 'va').length, 6, 'two layered voices across a line break');
  assert.equal(s.systems[0].items.find(i => i.instrument === 'hn')?.pitch, 'Bb4', 'flats spell as flats');
  const svg = renderScore(s)[0];
  assert.ok(svg.includes('\uE883'), 'tuplet number 3');
  assert.equal((svg.match(/\uE003/g) ?? []).length, 2, 'one bracket for the strings, one for the horn');
  assert.ok(/<path d="M [\d.]+ [\d.]+ L/.test(svg), 'the triplet has a bracket');
  // vn and va (strings) share one barline; hn (brass) has its own: two bar-end lines at the same x.
  const ends = [...svg.matchAll(/<line x1="([\d.]+)" y1="[\d.]+" x2="\1"/g)].map(m => m[1]);
  assert.equal(ends.filter(x => x === ends.at(-1)).length, 2);
});

test('sco multiphonics: catalog id, a dyad that finds its catalog entry, own tablature, diagnostics', () => {
  const s = parseSco('!cover none\n@bcl bcl\n§ 12\nbcl 0-3 M3 pp<mp ; 3-6 M[g#5 c6+] f ; 6-9 M[d4 a4+ f#5] k[T 1 2 3 4 5 | | f]\nbcl 9 M9\nbcl 10 M[c4 d4]\nbcl 11 M[c4 x4] k[T]\nbcl 11 M[c4 e4] k[T 7]');
  const items = s.systems[0].items;
  assert.deepEqual(items[0].pitches, ['A3', 'C4', 'F#4', 'C5']);
  assert.deepEqual(items[0].fingering?.holes, ['T', '1', '2', '3']);
  assert.deepEqual(items[1].pitches, ['G#5', 'C6+'], 'the dyad is drawn as written');
  assert.deepEqual(items[1].fingering?.rh, ['e', 'f'], 'with M1\'s keymap');
  assert.deepEqual(items[2].fingering, {holes: ['T', '1', '2', '3', '4', '5'], lh: [], rh: ['f']});
  assert.deepEqual(s.diagnostics.map(d => d.line), [5, 6, 7, 8]);
  assert.match(s.diagnostics[0].message, /M9 is not in the bcl catalog: M1 M2 M3/);
  assert.match(s.diagnostics[1].message, /write its fingering with k\[/);
  const svg = renderScore(s)[0];
  assert.equal((svg.match(/<circle /g) ?? []).length, 8 * 3, 'thumb, register and six holes per diagram; the uncatalogued dyad has none');
});

test('sco spacing: onsets keep a minimum width, a long § breaks at barlines', () => {
  const note = (t0: number, pitch: string) => ({instrument: 'bcl', lane: 'staff', shape: 'note' as const, t0, pitch, line: 1});
  // Five 16ths after a long note: proportional time would crush them, the map keeps each ≥ 1.8 spaces.
  const sys = {duration: 4, tempo: 60, meters: [{num: 4, den: 4}], marks: [], sync: [], below: [], line: 1,
    items: [note(0, 'C4'), ...[0, 1, 2, 3, 4].map(i => note(3 + i * 0.2, i % 2 ? 'F#4' : 'G4'))]};
  const x = timeMap(sys, SP * 30);
  for (let i = 0; i < 4; i++) assert.ok(x(3 + (i + 1) * 0.2) - x(3 + i * 0.2) >= SP * 1.8 - 1e-6);
  assert.ok(Math.abs(x(4) - SP * 30) < 1e-6, 'the line is filled exactly');
  // Twelve busy bars of 4/4 on a narrow line become several systems; only the first shows 4/4 and the tempo.
  const meters = Array.from({length: 12}, () => ({num: 4, den: 4}));
  const busy = {...sys, duration: 48, meters, items: Array.from({length: 96}, (_, i) => note(i * 0.5, 'D4'))};
  const parts = breakSystem(busy, SP * 120);
  assert.ok(parts.length > 1);
  assert.equal(parts.reduce((a, p) => a + p.meters!.length, 0), 12);
  assert.equal(parts.reduce((a, p) => a + p.items.length, 0), 96);
  assert.deepEqual(parts.map(p => showsMeter(p)[0]), [true, ...parts.slice(1).map(() => false)]);
});

test('sco syNo form: shift+target[fragment], bars, [c chords, niente hairpins, !hairpin', () => {
  const src = `!hairpin6\n@bcl bcl\n§ 4/4 4/4 =60\nbcl[n4 c c d e]:n4 o<mf\nm2bcl[n4 c5 d5]:n2 mf>o\n0.5bcl[n4 g]`;
  const s = parseSco(src, {realize: synoRealizer()});
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.meta.hairpin, 6);
  const items = s.systems[0].items;
  assert.deepEqual(items.slice(0, 4).map(i => [i.t0, i.pitch]), [[0, 'C4'], [1, 'C4'], [2, 'D4'], [3, 'E4']]);
  assert.deepEqual(items[0].hairpin, {dir: '<', to: 'mf', niente: true, t1: 4});
  assert.equal(items[0].dyn, undefined, 'o is niente, not a dynamic');
  assert.deepEqual(items.slice(4, 6).map(i => [i.t0, i.pitch]), [[4, 'C5'], [6, 'D5']], 'm2 starts at bar 2; n2 is a half note');
  assert.equal(items[4].hairpin?.niente, true);
  // [c is syNo's chord clef: [c c7 g7] is two chords, C7 then G7; a § without =tempo is quarter = 60 for syNo too.
  const pno = parseSco('@pno pno\n§ 4/4 4/4\npno[c c7 g7]', {realize: synoRealizer()}).systems[0].items;
  assert.deepEqual([...new Set(pno.map(i => i.t0))], [0, 4]);
  assert.ok(pno.filter(i => i.t0 === 0).length >= 4, 'a chord is several notes at once');
  assert.match(scoToSyno(parseSco('@pno pno\n§ 4/4\npno[n4 c d]:n2 p', {realize: synoRealizer()})), /^0pno\[m 60\]'2v3\n2pno\[m 62\]'2v3$/);
  assert.match(parseSco('@bcl bcl\n§ 4/4 =60\nm3bcl[c]', {realize: synoRealizer()}).diagnostics[0].message, /Bar 3 is not in this system \(bars 1–1\)/);
  assert.match(renderScore(s).join(''), /<circle[^>]*fill="none"/);
});
