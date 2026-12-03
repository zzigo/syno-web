import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWorld} from '../src/packages/world/model';
import {parseFace,faceState,facePeriod,FACE_DEFAULTS} from '../src/packages/world/face';

const fail=(message:string):never=>{throw Error(message);};

test('face segments auto-advance and interpolate', () => {
  const timeline=parseFace("jaw.1'1 jaw.5>0.9'2 lips.4'0.5",fail);
  assert.deepEqual(timeline.map(s=>[s.channel,s.at,s.from,s.to,s.seconds]),[
    ['jaw',0,0.1,0.1,1],
    ['jaw',1,0.5,0.9,2],
    ['lips',3,0.4,0.4,0.5],
  ]);
  assert.equal(facePeriod(timeline),3.5);
  assert.equal(faceState(timeline,0.5).jaw,0.1);
  assert.equal(faceState(timeline,1.5).jaw,0.6);
  assert.equal(faceState(timeline,3.2).lips,0.4);
  assert.equal(faceState(timeline,0).brow,FACE_DEFAULTS.brow);
});

test('a chimera prop carries its face timeline and a name', () => {
  const {world}=parseWorld("x[room0[7,4,7] chimera[room0[3.5,0,3.5],.95,name[head],face[jaw.1'1 lips.2'1 jaw.6>0.2'1]] cam[close[head]'4]]");
  const prop=world.props[0];
  assert.equal(prop.kind,'chimera');
  assert.equal(prop.name,'head');
  assert.equal(prop.size,0.95);
  assert.deepEqual(prop.face?.map(segment=>segment.channel),['jaw','lips','jaw']);
  assert.equal(world.camera?.shots[0].target,'head');
});

test('face rejects bad channels, values and empty timelines', () => {
  assert.throws(()=>parseFace('nose.2',fail),/channels/);
  assert.throws(()=>parseFace('jaw2',fail),/0–1/);
  assert.throws(()=>parseFace('',fail),/at least one/);
  assert.throws(()=>parseFace("jaw.1'0",fail),/positive/);
});

test('the chimera study compiles', async () => {
  const {readFileSync}=await import('node:fs');
  const source=readFileSync('library/world/20-Chimera-face.syn','utf8');
  const block=source.slice(source.indexOf('x['));
  const {world}=parseWorld(block);
  assert.equal(world.props[0].kind,'chimera');
  assert.ok((world.props[0].face?.length??0)>=5);
});
