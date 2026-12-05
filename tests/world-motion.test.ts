import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {movePose,moveEvents,hitAt} from '../src/packages/world/motion';
import {entitySignalAt} from '../src/packages/world/camera-signals';
const world=(body:string)=>{const r=compile(`x[room0[8,4,8] ${body} player[room0[4,1.6,7]]]`);assert.deepEqual(r.diagnostics.map(d=>d.message),[]);return r.world!;};
test('a dropped ball falls, bounces lower each time, comes to rest and stays in the room',()=>{
  const w=world('sphere[room0[4,3,4],.4,name[b],move[bounce[.7]]]'),b=w.props[0];
  assert.ok(Math.abs(movePose(w,b,.3).position[1]-(3-.5*9.8*.09))<.02,'free fall');
  const {impacts}=moveEvents(w,b,10);assert.ok(impacts.length>=3);
  for(let i=1;i<4;i++)assert.ok(impacts[i].speed<impacts[i-1].speed,'each bounce loses speed');
  assert.ok(Math.abs(impacts[0].speed-Math.sqrt(2*9.8*2.8))<.1,'impact speed from the height');
  assert.ok(Math.abs(movePose(w,b,20).position[1]-.2)<1e-3,'rests on the floor');
  for(let t=0;t<20;t+=.37){const p=movePose(w,b,t).position;assert.ok(p.every((v,i)=>v>=.2-1e-3&&v<=[8,4,8][i]-.2+1e-3),'inside the room');}
});
test('g[0] floats forever with bounce[1]; g<0 rises to the ceiling; the flight is the same every time',()=>{
  const w=world('sphere[room0[4,2,4],.4,move[v[1.5,.7,-1.1],g[0],bounce[1]]] cube[room0[2,1,2],.3,move[g[-2]]]');
  const speed=(t:number)=>Math.hypot(...movePose(w,w.props[0],t).velocity);
  assert.ok(Math.abs(speed(0)-speed(55))<1e-3,'no loss: it floats and bounces forever');
  assert.ok(moveEvents(w,w.props[0],60).impacts.length>20);
  assert.ok(Math.abs(movePose(w,w.props[1],20).position[1]-(4-.15))<1e-3,'rests on the ceiling');
  const again=world('sphere[room0[4,2,4],.4,move[v[1.5,.7,-1.1],g[0],bounce[1]]] cube[room0[2,1,2],.3,move[g[-2]]]');
  assert.deepEqual(movePose(again,again.props[0],37.3),movePose(w,w.props[0],37.3));
});
test('foley writes an impact on the body for each wall, and @name signals read the flight',()=>{
  const r=compile(readFileSync('library/world/25-Bodies-in-flight.syn','utf8'));assert.deepEqual(r.diagnostics,[]);
  const w=r.world!,ball=w.props.findIndex(p=>p.name==='pelota');
  assert.ok(r.outputBuses.some(b=>b.worldProp===ball),'foley sits on the ball');
  const first=moveEvents(w,w.props[ball],60).impacts[0];
  assert.ok(r.events.some(e=>Math.abs(e.t-first.t)<.01),'a sound at the first impact');
  assert.ok(entitySignalAt(w,'pelota','hit',first.t+.01)>.5,'the impact strikes');
  assert.ok(entitySignalAt(w,'pelota','y',0)>entitySignalAt(w,'pelota','y',30));
  assert.ok(hitAt(w,w.props[ball],first.t-.01)<.01);
});
test('errors: foley without move, unknown material, a signal from an entity that is not there',()=>{
  assert.match(compile('x[sphere[room0[1,1,1],.3,foley[wood]]]').diagnostics[0].message,/move/);
  assert.match(compile('x[sphere[room0[1,1,1],.3,foley[cheese],move[]]]').diagnostics[0].message,/rubber, wood/);
  assert.match(compile("s110@nadie.y[0>100]'2\nx[room0]").diagnostics[0].message,/no entity named nadie/);
  assert.match(compile("s110@pelota.facing[0>100]'2").diagnostics[0].message,/speed, x, y, z, hit/);
});
import {cameraKick,clearLivePushes,livePushes,performedWorld,impactsBetween} from '../src/packages/world/motion';
import {writeTake} from '../src/packages/world/take';
test('bodies bounce off each other: head-on equal balls exchange their velocities',()=>{
  const w=world('sphere[room0[2,2,4],.4,name[a],move[v[1,0,0],g[0],bounce[1]]] sphere[room0[6,2,4],.4,name[b],move[g[0],bounce[1]]]');
  const [a,b]=w.props;const t=3.8;
  assert.ok(Math.abs(movePose(w,a,t).velocity[0])<.05&&Math.abs(movePose(w,b,t).velocity[0]-1)<.05,'a stops, b leaves at a’s speed');
  assert.ok(moveEvents(w,a,t).impacts.some(i=>i.axis===3&&i.with===1));
});
test('standing things are solid; a walking figure kicks the ball',()=>{
  const w=world('cube[room0[4,.5,4],1] sphere[room0[4,3,4],.4,move[bounce[.8]]]');
  assert.ok(movePose(w,w.props[1],3).position[1]>1.1,'the ball lands on the cube, not through it');
  const f=world("asset[kunstfigur01,room0[1,1,4],2,name[fig],path[room0[1,1,4]'3 room0[7,1,4]'3]] sphere[room0[4,.2,4],.4,name[ball],move[]]");
  const ball=f.props[1];assert.ok(Math.abs(movePose(f,ball,.5).position[0]-4)<1e-3,'still before the figure arrives');
  assert.ok(movePose(f,ball,2.5).position[0]>4.3,'kicked along the figure’s walk');
  assert.ok(moveEvents(f,ball,3).impacts.some(i=>i.with===0),'the kick is an impact, so it sounds');
});
test('kick[cam]: the camera pushes, every copy of the world follows, the take writes it back',()=>{
  clearLivePushes();
  const src="x[room0[8,4,8] sphere[room0[4,.2,4],.4,name[ball],foley[rubber],move[kick[cam]]] player[room0[4,1.6,7]]]";
  const a=compile(src).world!,b=compile(src).world!;assert.ok(performedWorld(a));
  assert.equal(compile(src).events.length,0,'performed: no written foley');
  movePose(b,b.props[0],2);// b has already simulated past the kick
  cameraKick(a,1,[4,1.6,4.5],[0,0,-3]);
  assert.equal(livePushes().length,1);
  assert.ok(movePose(a,a.props[0],1.5).position[2]<3.6&&movePose(b,b.props[0],1.5).position[2]<3.6,'both copies follow the kick');
  assert.ok(impactsBetween(a,0,5).length>=0);
  const kicked=movePose(a,a.props[0],1.5).position[2],take=writeTake(src,a,livePushes())!;assert.equal(take.count,1);assert.match(take.source,/kick\[cam\],push\[1\[/);
  clearLivePushes();const c=compile(take.source).world!;
  assert.ok(Math.abs(movePose(c,c.props[0],1.5).position[2]-kicked)<.06,'the written take replays the kick');
  assert.ok(Math.abs(movePose(a,a.props[0],1.5).position[2]-4)<.01,'cleared: the live copy forgets the kick');
});
