import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {parseWorld,metres,WORLD_EXAMPLE} from '../src/packages/world/model';
import {cameraAt,move} from '../src/packages/world/renderer';
test('world defaults, implicit rooms and normalized coordinates',()=>{
  const {world,to}=parseWorld(WORLD_EXAMPLE);
  assert.equal(to,WORLD_EXAMPLE.length);
  assert.deepEqual(world.rooms,[{id:'room0',size:[3,3,3]}]);
  assert.equal(world.props.length,2);
  assert.deepEqual(metres([.5,.2,1],world.rooms[0]),[1.5,.2*3,3]);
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
  for(const source of ['x[room0','x[cube[room0[2,0,0]]]','x[foo[room0]]','x[player[room0] player[room1]]','x[room0 room0]','x[] x[]','(x[])2']){
    const result=compile(source);assert.ok(result.diagnostics.length,source);assert.equal(result.world,undefined);
  }
});
test('camera stays in local bounds',()=>{
  const room=parseWorld('x[]').world.rooms[0],camera=cameraAt(room,[.5,.5,.5]);
  move(camera,room,1,0);assert.deepEqual(camera.position,[1.5,1.5,.5]);
  move(camera,room,100,100,-100);assert.ok(camera.position.every((v,i)=>v>0&&v<room.size[i]));
});
