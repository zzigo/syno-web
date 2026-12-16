import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

const ok=(source:string)=>{
  const score=compile(source,3181);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const music=(source:string)=>{
  const score=ok(source);
  return {duration:score.duration,events:score.events.map(e=>[e.t,e.dur,e.freq,e.sample,e.volume])};
};

test('pc runs may touch repeated rests and subdivision brackets',()=>{
  for(const head of ['s','ban']){
    assert.deepEqual(music(`${head}[pc 0~~[te][ee]~~7]:n8`),music(`${head}[pc 0 ~ ~ [t e] [e e] ~ ~ 7]:n8`));
    if(head==='ban')assert.deepEqual(music(`${head}[pc[0~~[te][ee]7]:n8]`),music(`${head}[pc [0 ~ ~ [t e] [e e] 7]:n8]`));
  }
  const silent=ok('ban[pc[0~~]:n8]');
  assert.equal(silent.events.length,1);
  assert.equal(silent.duration,0.75);
});

test('letter-only pc runs are literals and named row references still resolve',()=>{
  assert.deepEqual(music('s[pc te ee TE EE]:n8'),music('s[pc 10 11 11 11 10 11 11 11]:n8'));
  const rows='tri=[pc 0 4 7]\n';
  assert.deepEqual(music(rows+'s[pc[tri tri! tri<]]:n8'),music('s[pc[[047] [085] [740]]]:n8'));
  assert.ok(compile('s[pc missing]').diagnostics.length);
  assert.deepEqual(music('s[pcD3[te][ee]]:n8'),music('s[pcD3 [t e] [e e]]:n8'));
});

test('a suffix after a compact run belongs to its last note',()=>{
  assert.deepEqual(music('ban[pc[34.stacc 67.sus 9]:n8]'),music('ban[pc[3 4.stacc 6 7.sus 9]:n8]'));
  assert.deepEqual(music("ban[pc[34'n4 56v'n2 7]:n8]"),music("ban[pc[3 4'n4 5 6v'n2 7]:n8]"));
  assert.deepEqual(music('s[pc 34v2 7]:n8'),music('s[pc 3 4v2 7]:n8'));
  const source='ban[pc 34.stacc]:n8',score=ok(source);
  assert.equal(source.slice(score.events[0].from,score.events[0].to),'3');
  assert.equal(source.slice(score.events[1].from,score.events[1].to),'4.stacc');
});

test('the corrected compact Fuga preserves its spaced pitches, rests, timing and banks',()=>{
  const file=readFileSync(new URL('../library/orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn',import.meta.url),'utf8');
  const compact=file.slice(file.indexOf('{',file.indexOf('# Versión comprimida')));
  const spaced=`{
ban[pc
  [-e.stacc]:n8
  [4.sus 3 4.stacc 6.stacc 7.sus 6 7.stacc 9.stacc]:n8
  [t.sus e [++0 t] e'n4. ~ +e.stacc]:n8
  [++4.sus ++2 ++0.stacc +e.stacc t.sus 7 [6 4] 6]:n8
  [~ [5 6] [7 6] [e e] +e.stacc'n4 +e.stacc]:n8
  [++2.sus [++0 +e] +9 +8.stacc ~ +e.sus 5 4]:n8
  [9 8 [9 e] ++0 ~ ~ [9 e] [9 e]]:n8
  [++0 [e 9] 7 6.stacc ~ 9.sus 2 0]:n8
  [7 6 [7 9] e ~ [t e] [e e] [e e]]:n8
  [e [9 7] 6 4 ~ e [9 7] [6 4]]:n8
  [t [9 7] 6 4v'n4 t [9 7] [6 4]]:n8
  [9 [7 6] 4 3v'n4 9 [7 6] [4 3]]:n8
  [4 3 4 6 7 6 7 9 t e]:n16
]
}r4`;
  assert.deepEqual(music('!b144\n'+compact),music('!b144\n'+spaced));
});

test('pc[ and letter-only runs keep the clef and pitch colours',()=>{
  const source='ban[pc[0~~[te][ee]]:n8]';
  const spans=syntaxSpans(source);
  assert.ok(spans.some(s=>source.slice(s.from,s.to)==='pc'&&s.cls==='syno-clef'));
  for(const run of ['te','ee'])assert.ok(spans.some(s=>source.slice(s.from,s.to)===run&&s.cls==='syno-pitch'));
});


test('compact pc rules do not change ordinary sound or sample lists',()=>{
  const hz=ok('s[34 67]:n8');
  assert.deepEqual(hz.events.map(e=>e.freq.start),[34,67]);
  const sample=ok('s[te ee]:n8');
  assert.deepEqual(sample.events.map(e=>e.sample?.name),['te','ee']);
  assert.deepEqual(sample.events.map(e=>e.freq.start),[220,220]);
  assert.deepEqual(ok('s[220~~330]:n8').events.map(e=>e.sample?.name),['220~~330']);
  assert.deepEqual(ok('s[n4 c4 d4]:n8').events.map(e=>e.freq.start),[261.6255653005986,293.6647679174076]);
});
