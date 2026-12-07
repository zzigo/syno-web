import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';import {activeRanges} from '../src/editor/active-ranges';

test('a sounding named call marks its definition and its call site',()=>{
 const source="xx=(s110f2'1)\n0.5xx\n1xx";
 const score=compile(source),ids=score.events.map(event=>event.id);
 const ranges=activeRanges(score,ids);
 const definitions=ranges.filter(range=>range.kind==='definition');
 const calls=ranges.filter(range=>range.kind==='call');
 assert.equal(definitions.length,1);
 assert.equal(source.slice(definitions[0].from,definitions[0].to),"s110f2'1");
 assert.equal(calls.length,2);
 assert.deepEqual(calls.map(range=>source.slice(range.from,range.to)),['0.5xx','1xx']);
});

test('a plain sound has only a definition underline',()=>{
 const score=compile("s110f2'1"),ranges=activeRanges(score,[score.events[0].id]);
 assert.deepEqual(ranges,[{from:0,to:8,kind:'definition'}]);
});
