import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('scrub steps parse a stretch factor and global algorithm',()=>{
 const score=compile("!stretch=paul\ns[switchangel/pad swpad:0[0.2~8'2 0.5~2]]'8");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.stretch,'paul');
 const steps=score.events[0].sample?.scrub;
 assert.deepEqual(steps?.map(step=>step.stretch),[8,2]);
 assert.equal(steps?.[0].hold,2);
});

test('stretch and speed are mutually exclusive',()=>{
 const score=compile("s[switchangel/pad swpad:0[0.2~4:1.5]]'4");
 assert.ok(score.diagnostics.length);
});
