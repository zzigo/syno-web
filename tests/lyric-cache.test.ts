import {test} from 'node:test';
import assert from 'node:assert/strict';
import {voiceKey,readVoice,writeVoice} from '../src/audio/lyric-cache';
test('voice cache keys are stable per exact text and change with any edit',async()=>{
  const a=await voiceKey('I am the figure.'),b=await voiceKey('I am the figure.'),c=await voiceKey('I am the figure!'),d=await voiceKey('I am the figure. ');
  assert.equal(a,b);assert.match(a,/^[0-9a-f]{64}$/);assert.notEqual(a,c);assert.notEqual(a,d);
});
test('without IndexedDB the cache misses quietly and writes are harmless',async()=>{
  assert.equal(await readVoice('anything'),undefined);
  await writeVoice('anything',{samples:new Float32Array(4),sampleRate:24000});
});
