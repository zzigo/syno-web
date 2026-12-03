import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {dbapMetres,dbap,roomScale} from '../src/core/spatial';
import {parseWorld} from '../src/packages/world/model';
import {worldListening,worldGains,spawnListener} from '../src/packages/world/listening';
import {worldPoint,connectedRooms,roomAt} from '../src/packages/world/geometry';
import {deriveLSystem} from '../src/core/lsystem';
const layout='!spk[[1 0 1 0] [2 6 1 0] [3 6 1 6] [4 0 1 6]]';
const sound="drone=s220v1e0'2\nx[spk room0[6,3,6] cube[room0[2,1,2],sound[drone]] player[room0[3,1,4]]]";
test('WORLD accepts the existing physical speaker layout and its visual overlay is audio-neutral',()=>{
 const result=compile(layout+'\n'+sound);assert.deepEqual(result.diagnostics,[]);assert.equal(result.world!.showSpeakers,true);
 assert.deepEqual(eventData(result),eventData(compile(layout+'\n'+sound.replace('spk room0','room0'))));
 assert.match(compile('x[spk]').diagnostics[0].message,/!spk/);
 const observer=spawnListener(result.world!),a=worldGains(result.world!,0,observer,result.speakers),b=worldGains(result.world!,0,{...observer,yaw:2},result.speakers);
 assert.deepEqual(a,b);assert.ok(a[0]>a[2]);
 assert.deepEqual(a,dbapMetres([2,1,2],result.speakers!).map(v=>v*worldListening(result.world!,0,observer).gain));
});
test('metre DBAP shares the original normalized spatial-output kernel without changing it',()=>{
 const s=compile(layout+" s220'1").speakers!,half=roomScale(s,[6,3,6]);
 assert.deepEqual(dbap([.2,-.3,.4],s,[6,3,6]),dbapMetres([.2,-.3,.4].map((v,i)=>v*half[i]),s,.6));
 for(const point of [[0,0,0],[2,1,2],[6,1,6]]){const g=dbapMetres(point,s);assert.ok(g.every(Number.isFinite));assert.ok(Math.abs(g.reduce((n,v)=>n+v*v,0)-1)<1e-12);}
});
test('hearing radius is a smooth proximity gate, independent of DBAP direction',()=>{
 const world=parseWorld('x[hear[12,2] cube[room0[0,0,0]] player[room0[0,0,0]]]').world,listener=spawnListener(world);
 assert.equal(worldListening(world,0,listener).gain,1);
 assert.equal(worldListening(world,0,{...listener,position:[0,0,2]}).gain,1);
 assert.ok(worldListening(world,0,{...listener,position:[0,0,6]}).gain>0);
 assert.equal(worldListening(world,0,{...listener,position:[0,0,12]}).gain,0);
 assert.equal(worldListening(world,0,{...listener,position:[0,0,13]}).gain,0);
 for(const source of ['x[hear[0]]','x[hear[2,3]]','x[hear[2] hear[3]]'])assert.ok(compile(source).diagnostics.length,source);
});
test('world L reuses rewriting and produces deterministic metric rooms and walkable passages',()=>{
 const source='x[L[2:F/90 F>F[+F]F[-F]F,6,3,1] cube[room1[1.5,1.5,1.5]]]';
 const a=compile(source),b=compile(source);assert.deepEqual(a.diagnostics,[]);assert.deepEqual(a,b);
 assert.equal(a.world!.generation!.word,deriveLSystem([{symbol:'F',replacement:'F[+F]F[-F]F'}],2,'F').word);
 assert.ok(a.world!.rooms.length>6);assert.ok(a.world!.rooms.length<=32);assert.ok(a.world!.passages!.length>5);
 assert.deepEqual(a.world!.rooms[0].origin,[0,0,0]);assert.deepEqual(a.world!.rooms[1].origin,[0,0,-6]);
 assert.equal(roomAt(a.world!,[1.5,1.5,-4],'room0'),'room1');assert.ok(connectedRooms(a.world!,'room0').has('room1'));
 assert.deepEqual(worldPoint(a.world!,'room1',[1,1,1]),[1,1,-5]);
 assert.ok(worldListening(a.world!,0,spawnListener(a.world!)).gain>0);
});
test('manual rooms can be placed and linked; invalid or excessive procedural worlds fail before rendering',()=>{
 const a=compile('x[room0 room1 place[room1[6,0,0]] link[room0,room1,1]]');assert.deepEqual(a.diagnostics,[]);assert.deepEqual(a.world!.rooms[1].origin,[6,0,0]);
 for(const source of ['x[L[3:F/90 F>F[+F]F[-F]F]]','x[L[1:F/0 F>FF]]','x[L[1:F/90 F>F[+F]]', 'x[L[1:F/90 F>FF,2,3,1]]','x[L[1:X/90 X>XX]]','x[room0 L[1:F/90 F>FF]]','x[link[room0,room0]]'])assert.ok(compile(source).diagnostics.length,source);
});

test('the World library contains executable scenes and ten individually voiced objects',()=>{
 const files=['01-First-world','02-Hearing-radius','03-Physical-speakers','04-Octophony','05-L-rooms','06-Ten-objects'];
 for(const file of files){const source=readFileSync(new URL('../library/world/'+file+'.syn',import.meta.url),'utf8'),result=compile(source);assert.deepEqual(result.diagnostics,[],file);assert.ok(result.world);}
 const source=readFileSync(new URL('../library/world/06-Ten-objects.syn',import.meta.url),'utf8'),scene=compile(source);
 assert.equal(scene.world!.props.length,10);assert.equal(new Set(scene.world!.props.map(p=>p.sound!.name)).size,10);assert.equal(scene.speakers!.length,8);
 assert.ok(Math.abs(scene.duration-60)<1e-8);assert.equal(scene.outputBuses.filter(b=>b.worldProp!==undefined).length,10);
});

test('physical metre DBAP is invariant when the whole array and scene are translated',()=>{
 const speakers=compile(layout+" s220'1").speakers!,offset=[100,-20,300],point=[2,1,2];
 const moved=speakers.map(s=>({...s,x:s.x+offset[0],y:s.y+offset[1],z:s.z+offset[2]}));
 assert.deepEqual(dbapMetres(point,speakers),dbapMetres(point.map((v,i)=>v+offset[i]),moved));
});
