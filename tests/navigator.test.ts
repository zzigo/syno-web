import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {buildNavigatorModel,commentNavigatorSections,navigatorCellAt,navigatorClock,navigatorPosition} from '../src/core/navigator';

test('navigator lanes follow voices and keep time-proportional cells',()=>{
  const score=compile("s220v3'0.5\n0.5t330v2'0.5");
  const model=buildNavigatorModel(score);
  assert.equal(model.duration,1);
  assert.deepEqual(model.lanes.map(l=>l.label).sort(),['sine','triangle']);
  const sine=model.lanes.find(l=>l.label==='sine')!;
  assert.deepEqual(sine.cells.map(c=>[c.from,c.to]),[[0,.5]]);
  assert.equal(model.voiceCount,2);
  assert.equal(model.eventCount,2);
});

test('a stepped pitch list is drawn as its cells, not one long bar',()=>{
  const score=compile("s[100 200 300]:2");
  const model=buildNavigatorModel(score);
  assert.equal(model.lanes.length,1);
  assert.deepEqual(model.lanes[0].cells.map(c=>[+c.from.toFixed(3),+c.to.toFixed(3)]),[[0,2],[2,4],[4,6]]);
  assert.equal(model.duration,6);
});

test('parameterised named calls become one instrument lane with their own colour',()=>{
  const score=compile("vln=s*:[s*i*]'*\n0vln220,110,2,1\n0.5vln330,165,3,1\n1vln165,82.5,1,1");
  const model=buildNavigatorModel(score);
  assert.equal(model.lanes.length,1);
  assert.equal(model.lanes[0].label,'vln');
  assert.equal(model.lanes[0].cells.length,3);
  assert.match(model.lanes[0].color,/^#/);
  const hit=navigatorCellAt(model,0.6);
  assert.equal(hit?.lane.label,'vln');
  assert.ok(hit);
  assert.equal(hit?.cell.from,0);
});

test('named sections are kept as navigator marks',()=>{
  const score=compile(";intro\ns220v1'1\n;next\ns330v1'1");
  const model=buildNavigatorModel(score);
  assert.deepEqual(model.sections.map(s=>[s.name,s.t]),[['intro',0],['next',1]]);
});

test('a recurring root loop exposes its period; the position wraps inside it',()=>{
  const score=compile("(s220v1e0'0.5)'1");
  const model=buildNavigatorModel(score);
  assert.equal(model.period,1);
  assert.equal(navigatorPosition(2.25,model.duration),.25);
});

test('the two written loop examples deploy into visible cells',()=>{
  const first=compile("s[100 200 300]'[x . x x]'4n");
  assert.deepEqual(first.diagnostics,[]);
  const a=buildNavigatorModel(first);
  assert.equal(a.eventCount,3);
  assert.equal(a.lanes.length,1);
  assert.ok(a.lanes[0].cells.every(cell=>cell.to>cell.from));

  const second=compile("s[20 60 50]'[(x x x)3]8n");
  assert.deepEqual(second.diagnostics,[]);
  const b=buildNavigatorModel(second);
  assert.equal(b.eventCount,9);
  const gaps=b.lanes[0].cells.slice(1).map((cell,index)=>+(cell.from-(b.lanes[0].cells[index].to)).toFixed(6));
  assert.ok(gaps.every(gap=>gap>=0),'cells stay ordered and do not overlap');
  // the compact modulor also works with the second apostrophe
  assert.deepEqual(compile("s[100 200 300]'[x . x x]'4n").diagnostics,[]);
});

test('absolute-time scores expose their comment section headers',()=>{
  const source='# T0 · origin 0 s\n0s220v1\n# T286 · origin 165 s\n165s220v1\n# Section: END · section origin 949 s';
  assert.deepEqual(commentNavigatorSections(source).map(mark=>[mark.name,mark.t]),[['T0',0],['T286',165],['END',949]]);
});

test('clock formatting and empty scores are safe',()=>{
  assert.equal(navigatorClock(0),'0:00.00');
  assert.equal(navigatorClock(65.25),'1:05.25');
  const empty=buildNavigatorModel(compile('# nothing'));
  assert.equal(empty.duration,0);
  assert.deepEqual(empty.lanes,[]);
  assert.equal(navigatorCellAt(empty,1),undefined);
});
