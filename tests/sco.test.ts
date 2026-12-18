import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseSco, renderScore, scoreHTML} from '../src/packages/sco/index';
import {wrap, shortYear} from '../src/packages/sco/cover';

test('sco: header, organic, systems and items parse into the IR', () => {
  const s = parseSco(`!sco\n!t INCURSION\n!composer Azzigotti\n!year 2021 - 23\n!for 4th slide amplified tuba\n!to Jack\n!paper A4 portrait\n@tu tuba.slide4\n§ 60 n4 =44 "note"\nmark 0 10.5\n| 1.8 10.5\nv1,v2 0-29.6 bar\nsl 10-20 curve 10:0 20:1\nst 10-18 note Bb3 <> #green ppp "sempre"\nbelow 33 "text"`);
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
  const s = parseSco(readFileSync('src/packages/sco/examples/incursion-p1.sco', 'utf8'));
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
