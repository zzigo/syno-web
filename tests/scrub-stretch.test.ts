import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {resolveScrubSteps} from '../src/core/scrub-random';

test('scrub steps parse a stretch factor and global algorithm',()=>{
 const score=compile("!stretch=paul\ns[switchangel/pad swpad:0[0.2~8'2 0.5~2]]'8");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.stretch,'paul');
 const steps=score.events[0].sample?.scrub;
 assert.deepEqual(steps?.map(step=>step.stretch),[8,2]);
 assert.equal(steps?.[0].hold,2);
});

test('a step may stretch and transpose at once',()=>{
 const score=compile("s[switchangel/pad swpad:0[0.2~p40:2'4 0.5~3:-0.5]]'6");
 assert.deepEqual(score.diagnostics,[]);
 const steps=score.events[0].sample?.scrub;
 assert.deepEqual(steps?.map(step=>[step.stretch,step.speed,step.stretchAlgorithm]),[[40,2,'paul'],[3,-0.5,undefined]]);
});

test('a scrub step may choose its own stretch algorithm',()=>{
 const score=compile("!stretch=wsola\ns[switchangel/pad swpad:0[0.2~p24'6 0.5~w2'2 0.7~3]]'10");
 assert.deepEqual(score.diagnostics,[]);
 const steps=score.events[0].sample?.scrub;
 assert.deepEqual(steps?.map(step=>step.stretch),[24,2,3]);
 assert.deepEqual(steps?.map(step=>step.stretchAlgorithm),['paul','wsola',undefined]);
 assert.equal(steps?.[0].hold,6);
});

test('a per-step algorithm still needs a valid factor',()=>{
 assert.ok(compile("s[switchangel/pad swpad:0[0.2~p'2]]'4").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.2~p0'2]]'4").diagnostics.length);
});

test('a scrub speed may glide linearly or exponentially',()=>{
 const score=compile("s[switchangel/pad swpad:0[0.4:1>1.5'0.3 0.4:1^2'0.3 0~p60:1^2'4 0.6:-1>-2]]'6");
 assert.deepEqual(score.diagnostics,[]);
 const steps=score.events[0].sample?.scrub;
 assert.deepEqual(steps?.map(step=>[step.speed,step.speedEnd,step.speedCurve]),[[1,1.5,'lin'],[1,2,'exp'],[1,2,'exp'],[-1,-2,'lin']]);
});

test('a scrub glide keeps one direction and a valid end',()=>{
 assert.ok(compile("s[switchangel/pad swpad:0[0.4:1>-1]]'2").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.4:1>0]]'2").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.4:1>]]'2").diagnostics.length);
});

test('any part of a scrub step may be a seeded random bracket',()=>{
 const score=compile("(s[switchangel/pad swpad:0[?[0.3:0.5]:?[0.9:1.1]^?[1.6:2.2]'?[0.2:0.4] 0.5~p?[60 140]:?[1 2]'2]]'1)3");
 assert.deepEqual(score.diagnostics,[]);
 const step=score.events[0].sample?.scrub?.[0];
 assert.deepEqual((step?.random?.pos as {range:[number,number]}).range,[0.3,0.5]);
 assert.deepEqual(score.events[0].sample?.scrub?.[1].random?.stretch,{choices:[60,140]});
});

test('random scrub draws are deterministic, in range and differ per event and loop',()=>{
 const score=compile("(s[switchangel/pad swpad:0[?[0.3:0.5]:?[0.9:1.1]^?[1.6:2.2]'?[0.2:0.4] 0.5~p?[60 140]'2]]'1)4");
 const draw=(id:number,cycle:number)=>resolveScrubSteps(score.events[0].sample!.scrub!,3181,id,cycle);
 assert.deepEqual(draw(7,2),draw(7,2));
 assert.notDeepEqual(draw(7,2)[0],draw(8,2)[0]);
 assert.notDeepEqual(draw(7,2)[0],draw(7,3)[0]);
 for(let id=0;id<200;id++){
  const [a,b]=draw(id,0);
  assert.ok(a.pos>=0.3&&a.pos<=0.5&&a.speed!>=0.9&&a.speed!<=1.1&&a.speedEnd!>=1.6&&a.speedEnd!<=2.2&&a.hold!>=0.2&&a.hold!<=0.4);
  assert.ok(b.stretch===60||b.stretch===140);
  assert.equal(a.random,undefined);
 }
});

test('random scrub speeds keep one direction and exclude zero',()=>{
 assert.ok(compile("s[switchangel/pad swpad:0[0.4:?[-1:1]]]'2").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.4:?[0 2]]]'2").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[?[0.2:1.4]]]'2").diagnostics.length);
 assert.deepEqual(compile("s[switchangel/pad swpad:0[0.4:?[-2:-0.5]]]'2").diagnostics,[]);
});

test('Paulstretch options parse per step and may be seeded random',()=>{
 const score=compile("s[switchangel/pad swpad:0[0.2~p40.w4096.r9.s5.f'6 0.5~p?[8:24].w?[1024:4096].r?[0:9]'3]]'9");
 assert.deepEqual(score.diagnostics,[]);
 const steps=score.events[0].sample?.scrub!;
 assert.equal(steps[0].stretchWindow,4096);
 assert.equal(steps[0].stretchPhase,9);
 assert.equal(steps[0].stretchSpread,5);
 assert.equal(steps[0].stretchFreeze,true);
 assert.ok(steps[1].random?.window);
 assert.ok(steps[1].random?.phase);
 const resolved=resolveScrubSteps(steps,3181,1,0);
 assert.ok((resolved[1].stretchWindow??0)>=1024&&(resolved[1].stretchWindow??0)<=4096);
 assert.ok((resolved[1].stretchPhase??-1)>=0&&(resolved[1].stretchPhase??10)<=9);
});

test('Paulstretch options validate their ranges',()=>{
 assert.ok(compile("s[switchangel/pad swpad:0[0.2~p40.w100'2]]'4").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.2~p40.r10'2]]'4").diagnostics.length);
 assert.ok(compile("s[switchangel/pad swpad:0[0.2~p40.s-1'2]]'4").diagnostics.length);
});
