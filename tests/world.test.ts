import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {parseWorld,WORLD_EXAMPLE} from '../src/packages/world/model';
import {cameraAt,move} from '../src/packages/world/renderer';
test('world defaults, implicit rooms and metre coordinates',()=>{
  const {world,to}=parseWorld(WORLD_EXAMPLE);
  assert.equal(to,WORLD_EXAMPLE.length);
  assert.deepEqual(world.rooms,[{id:'room0',size:[3,3,3]}]);
  assert.equal(world.props.length,2);
  assert.deepEqual(parseWorld('x[cube[room0[2,-3,400]]]').world.props[0].position,[2,-3,400]);
  assert.equal(parseWorld('x[cube[room4]]').world.player.room,'room4');
  assert.deepEqual(parseWorld('x[cube[room2] room2[2,4,6]]').world.rooms[0].size,[2,4,6]);
});
test('world is compiled without changing audio event data',()=>{
  const audio="s220'1";
  const a=compile(audio),b=compile(WORLD_EXAMPLE+'\n'+audio);
  assert.deepEqual(b.diagnostics,[]);
  assert.deepEqual(eventData(a),eventData(b));
  assert.equal(a.duration,b.duration);
  assert.deepEqual(compile(WORLD_EXAMPLE).diagnostics,[]);
  assert.deepEqual(b.world,compile(WORLD_EXAMPLE+'\n'+audio).world);
});
test('invalid worlds are rejected',()=>{
  for(const source of ['x[room0','x[cube[room0[1000000001,0,0]]]','x[foo[room0]]','x[player[room0] player[room1]]','x[room0 room0]','x[] x[]','(x[])2']){
    const result=compile(source);assert.ok(result.diagnostics.length,source);assert.equal(result.world,undefined);
  }
});
test('camera uses metres and travels freely beyond room boundaries',()=>{
  const position:[number,number,number]=[1.5,1.5,1.5],camera=cameraAt(position);
  move(camera,1,0);assert.deepEqual(camera.position,[1.5,1.5,.5]);assert.deepEqual(position,[1.5,1.5,1.5]);
  move(camera,100,100,-100);assert.deepEqual(camera.position,[101.5,-98.5,-99.5]);
});

// Regression coverage for the integration with existing notation and editor tools.
import {readFileSync} from 'node:fs';
import {musicalCanonical} from '../src/core/visualization';
import {performanceSlots} from '../src/core/performance';
import {contextCommandAt} from '../src/core/context-command';
import {worldRanges} from '../src/packages/world/ranges';
import {syntaxSpans,sequenceTokens} from '../src/editor/syntax';
test('empty world, independent defaults and the piece compile without audio',()=>{
  const a=compile('x[]'),b=compile('x[]');
  assert.deepEqual(a.diagnostics,[]);assert.equal(a.duration,0);assert.deepEqual(a.events,[]);
  a.world!.rooms[0].size[0]=9;assert.equal(b.world!.rooms[0].size[0],3);
  const piece=readFileSync(new URL('../library/pieces/2026-syNo-FYRDRØM/01-World.syn',import.meta.url),'utf8');
  const score=compile(piece);assert.deepEqual(score.diagnostics,[]);assert.equal(score.world!.rooms.length,2);
});
test('world declarations preserve seeded music, buses, feedback, sections and root loops',()=>{
  for(const audio of ["s?[110:440]'1", "{s220 t330}r3", "{s220'1}g.3x.2", "phrase=(s220'1)\n;intro\nphrase", "(s220e0'2)'1", "!room[3 4 5] !spk[132 323] s220p[x .5 .2 .8]'1"]){
    const a=compile(audio,42,2),b=compile(WORLD_EXAMPLE+'\n'+audio,42,2);
    assert.deepEqual(a.diagnostics,[],audio);assert.deepEqual(b.diagnostics,[],audio);
    assert.deepEqual(eventData(a),eventData(b),audio);assert.equal(a.duration,b.duration);assert.equal(a.period,b.period);
    assert.deepEqual(a.sections?.map(s=>[s.name,s.t]),b.sections?.map(s=>[s.name,s.t]));
    assert.equal(musicalCanonical(a.canonical),musicalCanonical(b.canonical));
  }
});
test('world validation enforces finite dimensions, positions, nesting and resource limits',()=>{
  const invalid=['x[room0[0,3,3]]','x[room0[1e10,3,3]]','x[cube[room0,.001]]','x[sphere[room0,-1]]','x[player[room0[1e10,0,0]]]','x[room0[NaN,3,3]]',
    'foo=x[]\nfoo','{x[]}', 'x['+Array.from({length:33},(_,i)=>'room'+i).join(' ')+']','x['+'cube[room0] '.repeat(257)+']'];
  for(const source of invalid){const score=compile(source);assert.ok(score.diagnostics.length,source);assert.equal(score.world,undefined);assert.deepEqual(score.events,[]);}
  assert.deepEqual(compile('x['+'cube[room0] '.repeat(256)+']').diagnostics,[]);
  assert.deepEqual(compile('x[ # comment ] is ignored\n cube[room0] ]').diagnostics,[]);
});
test('editor treats x[] as spatial data and leaves musical x cross-feedback intact',()=>{
  const source=WORLD_EXAMPLE+"\ns220v3'1";
  assert.deepEqual(performanceSlots(source,0).map(s=>s.text),['220','3','1']);
  assert.equal(contextCommandAt(source,0)?.section,'WORLD · x[] spatial material');
  assert.equal(contextCommandAt('{s220}g3x2',9)?.name,'Stereo cross-feedback');
  assert.deepEqual(sequenceTokens(WORLD_EXAMPLE),[]);
  assert.ok(syntaxSpans(source).some(s=>s.from===0&&s.to===1&&s.cls==='syno-message'));
  assert.deepEqual(worldRanges('l[x[room9]] # x[]\n!t[x[]]'),[]);
  assert.deepEqual(worldRanges('s[repo x[room0]]'),[]);
  assert.deepEqual(worldRanges('x[room0['),[{from:0,to:8}]);
});

test('long tunnels, large props and omitted locations resolve in metres after dimensions',()=>{
  const result=compile('x[cube[room0] player[room0[1.5,1.5,999999]] room0[3,3,1e6] sphere[room0[-2,10,50000],25]]');
  assert.deepEqual(result.diagnostics,[]);assert.deepEqual(result.world!.rooms[0].size,[3,3,1e6]);
  assert.deepEqual(result.world!.props[0].position,[1.5,1.5,500000]);
  assert.deepEqual(result.world!.player.position,[1.5,1.5,999999]);assert.equal(result.world!.props[1].size,25);
  assert.deepEqual(parseWorld('x[player[room2] room2[6,4,20]]').world.player.position,[3,2,10]);
  assert.deepEqual(parseWorld('x[room2[6,4,20]]').world.player.position,[3,2,17]);
});
