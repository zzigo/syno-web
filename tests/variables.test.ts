import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {numberRoles} from '../src/core/number-roles';
import {syntaxSpans} from '../src/editor/syntax';

test('a scalar variable @name substitutes for any numeric value',()=>{
  const r=compile("@time = 0.13\n@f = 330\ns@f'@timev3");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.events.length,1);
  assert.equal(r.events[0].freq.start,330);                 // frequency position
  assert.equal(+r.events[0].dur.toFixed(3),0.13);           // gate / collective duration
  assert.equal(r.events[0].volume.start,3);                 // v3 modifier after the variable
});

test('one variable is reused across statements and in modifier position',()=>{
  const r=compile("@d = 0.25\n@g = 5\ns220'@dv@g s330'@dv@g");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.events.length,2);
  assert.ok(r.events.every(e=>+e.dur.toFixed(3)===0.25&&e.volume.start===5));
});

test('the longest defined variable wins when one name prefixes another',()=>{
  const r=compile("@f = 100\n@freq = 440\ns@freqv3");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.events[0].freq.start,440);
});

test('an undefined variable is a clear error, not silent',()=>{
  const r=compile("s440'@nope");
  assert.equal(r.events.length,0);
  assert.match(r.diagnostics[0].message,/Unknown variable @nope/);
});

test('a non-numeric alias is rejected in a numeric position',()=>{
  const r=compile("@br = yaxu/clean-breaks\ns440'@br");
  assert.match(r.diagnostics[0].message,/not a number/);
});

test('a defined variable is highlighted as a single variable token',()=>{
  const src="@time = 0.13\ns440'@timev3r4";
  const vars=syntaxSpans(src).filter(s=>s.cls==='syno-variable').map(s=>src.slice(s.from,s.to));
  assert.deepEqual(vars,['@time','@time']);                 // definition + reference, trailing v3r4 excluded
});

test('a leading time-shift number gets its own highlight role',()=>{
  const shifts=numberRoles("2(s440'1)\nkick=s60'0.2\n0.5kick").filter(r=>r.kind==='timeshift').map(r=>r.text);
  assert.deepEqual(shifts,['2','0.5']);                     // group delay and delayed call, not the frequencies
  assert.ok(numberRoles("s440v3").every(r=>r.kind!=='timeshift'));
});
