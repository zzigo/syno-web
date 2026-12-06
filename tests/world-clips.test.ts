import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {resolveMotion,motionSamples,type ResolvedMotion} from '../src/packages/world/clip-motion';
const clips=[{name:'atem',duration:4},{name:'marsch',duration:1},{name:'kreisel',duration:8},{name:'geste',duration:6},{name:'kopf',duration:2}];
const resolved=(m:ReturnType<typeof resolveMotion>)=>{assert.notEqual(typeof m,'string',String(m));return m as ResolvedMotion;};
test('clip[] parses index, name, rate, fade and programs; clip[0] keeps its legacy index',()=>{
 const score=compile("x[asset[fig,room0,1,clip[0]] asset[fig,room0,1,clip[kreisel,.5]] asset[fig,room0,1,clip[atem'4 3 kreisel'8,2,.3]]]");
 assert.deepEqual(score.diagnostics,[]);const [a,b,c]=score.world!.props;
 assert.equal(a.clip,0);assert.deepEqual(a.motion,{steps:[{clip:0}],rate:1,fade:0});
 assert.equal(b.clip,undefined);assert.deepEqual(b.motion,{steps:[{clip:'kreisel'}],rate:.5,fade:0});
 assert.deepEqual(c.motion,{steps:[{clip:'atem',seconds:4},{clip:3},{clip:'kreisel',seconds:8}],rate:2,fade:.3});
 for(const body of ['clip[]','clip[.5]',"clip[atem'0]",'clip[atem,0]','clip[atem,1,-1]','clip[atem','clip[a b,1,1,1]'])assert.ok(compile('x[asset[fig,room0,1,'+body+']]').diagnostics.length,body);
 assert.ok(compile('x[cube[room0,clip[atem]]]').diagnostics.length);
});
test('clip programs are deterministic functions of score time',()=>{
 const m=resolved(resolveMotion({steps:[{clip:'atem',seconds:4},{clip:1},{clip:'kreisel',seconds:8}],rate:2,fade:.5},clips));
 assert.deepEqual(m.steps.map(s=>[s.index,s.seconds]),[[0,4],[1,.5],[2,8]]);assert.equal(m.period,12.5);assert.equal(m.fade,.5);
 assert.deepEqual(motionSamples(m,0),[{index:0,time:0,weight:1}]);
 assert.deepEqual(motionSamples(m,1.5),[{index:0,time:3,weight:1}]);
 const fade=motionSamples(m,4.25);assert.equal(fade.length,2);assert.equal(fade[0].index,0);assert.equal(fade[1].index,1);assert.ok(Math.abs(fade[0].weight+fade[1].weight-1)<1e-12);assert.ok(Math.abs(fade[1].weight-.5)<1e-12);assert.ok(Math.abs(fade[1].time-.5)<1e-12);
 const wrap=motionSamples(m,12.5);assert.deepEqual(wrap.map(s=>s.index),[2,0]);assert.equal(wrap[1].weight,0);
 assert.deepEqual(motionSamples(m,40.25),motionSamples(m,40.25));assert.deepEqual(motionSamples(m,4.25+12.5*3).map(s=>s.index),[0,1]);
 const single=resolved(resolveMotion({steps:[{clip:'geste'}],rate:.5,fade:0},clips));assert.deepEqual(motionSamples(single,13),[{index:3,time:.5,weight:1}]);
 assert.match(String(resolveMotion({steps:[{clip:'salto'}],rate:1,fade:0},clips)),/no clip salto.*atem, marsch/);
 assert.equal(typeof resolveMotion({steps:[{clip:9}],rate:1,fade:0},clips),'string');
});
test('the Schlemmer study compiles to 36 s and its three figures use clip programs and sounds',()=>{
 const score=compile(readFileSync('library/world/11-Schlemmer-triadic.syn','utf8'));assert.deepEqual(score.diagnostics,[]);
 const figures=score.world!.props.filter(p=>p.kind==='asset');assert.deepEqual(figures.map(p=>p.name),['gelb','rosa','schwarz']);
 for(const f of figures){assert.equal(f.asset,'kunstfigur01');assert.ok(f.sound);const m=resolved(resolveMotion(f.motion!,clips));assert.ok(Math.abs(36%m.period)<1e-9,f.name+' period '+m.period);}
 assert.equal(score.outputBuses.length,3);assert.ok(Math.max(...(eventData(score) as {t:number;dur:number}[]).map(e=>e.t+e.dur))<=36+1e-9);
});
test('the three bundled figures share 19 joints and the seven standard clips',()=>{
 const joints:string[][]=[];
 for(const id of ['kunstfigur01','spiralfigur01','scheibenfigur01']){
  const data=readFileSync(`public/library/world/assets/${id}.glb`),length=data.readUInt32LE(12),json=JSON.parse(data.subarray(20,20+length).toString('utf8'));
  assert.deepEqual(json.animations.map((a:{name:string})=>a.name),['atem','marsch','kreisel','geste','kopf','sprechen','wenden']);
  assert.equal(json.skins[0].joints.length,19);joints.push(json.skins[0].joints.map((n:number)=>json.nodes[n].name));
 }
 assert.deepEqual(joints[1],joints[0]);assert.deepEqual(joints[2],joints[0]);
});

import {directedFrame,lookAt,shotCamera} from '../src/packages/world/camera-direction';
import {pathPose} from '../src/packages/world/path-motion';
import {emitterPosition} from '../src/packages/world/listening';
test('per-step clip rates: *0 holds a pose, *2 doubles, held steps need seconds',()=>{
 const score=compile("x[asset[fig,room0,1,clip[atem*0'3 kreisel*2 geste'2,.5]]]");assert.deepEqual(score.diagnostics,[]);
 const m=resolved(resolveMotion(score.world!.props[0].motion!,clips));
 assert.deepEqual(m.steps.map(s=>[s.rate,s.seconds]),[[0,3],[1,8],[.5,2]]);
 assert.deepEqual(motionSamples(m,2.9),[{index:0,time:0,weight:1}]);assert.deepEqual(motionSamples(m,5),[{index:2,time:2,weight:1}]);
 assert.ok(compile('x[asset[fig,room0,1,clip[atem*0]]]').diagnostics.length);
});
test('cam[] parses shots, validates kinds, arity and targets, and loops on score time',()=>{
 const score=compile("x[room0[6,4,6] asset[fig,room0[3,1,3],2,name[f1]] cam[wide[f1]'2 close[f1,.5]'1 top[room0,5]'1]]");assert.deepEqual(score.diagnostics,[]);
 const world=score.world!;assert.deepEqual(world.camera!.shots.map(s=>[s.kind,s.target,s.args,s.seconds]),[['wide','f1',[],2],['close','f1',[.5],1],['top','room0',[5],1]]);
 for(const body of ['cam[]','cam[pan[f1]]','cam[wide[nobody]]','cam[close[f1,1,2]]',"cam[wide[f1]'0]",'cam[wide[f1]] cam[wide[f1]]'])assert.ok(compile('x[asset[fig,room0,1,name[f1]] '+body+']').diagnostics.length,body);
 const a=directedFrame(world,.5)!,b=directedFrame(world,2.5)!,c=directedFrame(world,3.5)!;
 assert.equal(a.label,'wide · f1');assert.deepEqual(a.camera.position,[3,1.3,7.4]);assert.ok(Math.abs(a.camera.yaw)<1e-12);assert.ok(a.camera.pitch<0);
 assert.equal(b.label,'close · f1');assert.deepEqual(b.camera.position.map(v=>+v.toFixed(6)),[3,1.72,3.5]);assert.ok(Math.abs(b.camera.pitch)<1e-12);
 assert.equal(c.label,'top · room0');assert.ok(c.camera.pitch<-1.5);assert.deepEqual(c.camera.position,[3,7,3]);
 assert.deepEqual(directedFrame(world,4.5),directedFrame(world,.5));assert.deepEqual(directedFrame(world,40.5),directedFrame(world,40.5));
 assert.equal(directedFrame(compile('x[]').world!,1),undefined);
});
test('look-at convention matches renderer.move forward (sin yaw, ·, −cos yaw)',()=>{
 const right=lookAt([0,0,0],[1,0,0]),back=lookAt([0,0,0],[0,0,1]),up=lookAt([0,0,0],[0,1,1]);
 assert.ok(Math.abs(right.yaw-Math.PI/2)<1e-12);assert.ok(Math.abs(Math.abs(back.yaw)-Math.PI)<1e-12);assert.ok(Math.abs(up.pitch-Math.PI/4)<1e-12);
 const track=[0,.5,1].map(u=>shotCamera({kind:'track',target:'f',args:[2,4],seconds:1},[0,1,0],1,u));
 assert.deepEqual(track.map(t=>t.position[0]),[-2,0,2]);assert.ok(track.every(t=>t.yaw===0&&t.position[2]===2));
});
test('the Schlemmer film: six named scenes, 98 s; paths, clips and shots fill the same 98 s',()=>{
 const score=compile(readFileSync('library/pieces/2026-syNo-Kunstfigur-film/Kunstfigur-film.syn','utf8'));assert.deepEqual(score.diagnostics,[]);
 const ends=(eventData(score) as {t:number;dur:number}[]).map(e=>e.t+e.dur);assert.ok(Math.abs(Math.max(...ends)-98)<1e-9);
 const figures=score.world!.props.filter(p=>p.kind==='asset');assert.deepEqual(figures.map(p=>p.name),['rosa','gelb','schwarz']);
 for(const f of figures){assert.ok(Math.abs(resolved(resolveMotion(f.motion!,clips)).period-98)<1e-9,f.name);assert.ok(Math.abs(f.path!.reduce((a,p)=>a+p.seconds,0)-98)<1e-9,f.name);}
 assert.equal(score.world!.camera!.shots.reduce((sum,s)=>sum+s.seconds,0),98);assert.equal(score.outputBuses.length,3);
 for(let t=0;t<98;t+=.25){const frame=directedFrame(score.world!,t)!;assert.ok(frame.camera.position.every(Number.isFinite),String(t));}
 assert.equal(viewState(score.world!,0).v,0);assert.equal(viewState(score.world!,50).v,1);assert.equal(viewState(score.world!,97.9).v<.05,true);
 const rosa=figures[0];assert.deepEqual(pathPose(score.world!,rosa,90).position,[11,1,3]);assert.ok(Math.abs(pathPose(score.world!,rosa,90).heading)<1e-9);
});
test('path[] walks linearly between waypoints, stands on repeated points and faces its way',()=>{
 const score=compile("x[room0[6,4,6] room1 place[room1[8,0,0]] link[room0,room1] asset[fig,room0[1,1,1],2,name[f],path[room0[1,1,1]'2 room0[1,1,1]'4 room0[5,1,1]'4 room1[1,1,1]'2]] cam[track[f]'4]]");
 assert.deepEqual(score.diagnostics,[]);const world=score.world!,f=world.props[0];
 assert.deepEqual(f.path!.map(p=>[p.room,p.seconds]),[['room0',2],['room0',4],['room0',4],['room1',2]]);
 assert.deepEqual(pathPose(world,f,1).position,[1,1,1]);assert.deepEqual(pathPose(world,f,4).position,[3,1,1]);
 assert.ok(Math.abs(pathPose(world,f,4).heading-Math.PI/2)<1e-12);assert.deepEqual(pathPose(world,f,8).position,[7,1,1]);
 assert.deepEqual(pathPose(world,f,11).position,[5,1,1]);assert.deepEqual(pathPose(world,f,4+12*5),pathPose(world,f,4));
 const moving=emitterPosition(world,0,4)!;assert.deepEqual(moving,[3,1,1]);
 const shot=directedFrame(world,3)!;assert.ok(Math.abs(shot.camera.yaw+Math.PI/2)<1e-12,'track turns with the walker');
 for(const body of ["asset[a,room0,1,path[]]","sims[room0,1,path[room0'1]]","cube[room0,path[room0'1]]","asset[a,room0,1,path[room0'0]]"])assert.ok(compile('x['+body+']').diagnostics.length,body);
});
import {viewState,viewFilter} from '../src/packages/world/view-fx';
test('view[] parses image processes and evaluates them on the score clock',()=>{
 const score=compile("x[room0 view[v0>1'2 5h4 6h0 8v1>0'2 3c90 4f6>0'1] cam[top[room0]'10]]");assert.deepEqual(score.diagnostics,[]);
 const world=score.world!;assert.deepEqual(world.view![0],{control:'v',at:0,from:0,to:1,seconds:2});assert.deepEqual(world.view![1],{control:'h',at:5,from:4,to:4,seconds:0});
 assert.equal(viewState(world,1).v,.5);assert.equal(viewState(world,3).v,1);assert.equal(viewState(world,9).v,.5);assert.equal(viewState(world,11).v,.5,'loops with cam[]');
 assert.equal(viewState(world,5.1).v,1);assert.equal(viewState(world,5.2).v,0,'strobe gate');assert.equal(viewState(world,6.2).v,1);
 assert.equal(viewState(world,4.5).f,3);assert.equal(viewFilter(viewState(world,3.5)),'hue-rotate(90.0deg)');assert.equal(viewFilter(viewState(world,2.5)),'none');
 for(const body of ['view[q1]','view[v5]','view[i2]',"view[v1>0'1",'view[v1] view[v0]'])assert.ok(compile('x['+body+']').diagnostics.length,body);
});
import {creditsAt,disruptionSeed} from '../src/packages/world/view-fx';
test('credits[] parse modes, lines and logos, and run after the film',()=>{
 const score=compile("s220'6\nx[room0 cam[top[room0]'4] credits[scroll'2,1\n  A title\n\n  Role, Name One\n  caption, logo-<syno, nmh>\n]]");
 assert.deepEqual(score.diagnostics,[]);const c=score.world!.credits!;
 assert.equal(c.mode,'scroll');assert.equal(c.pause,2);assert.equal(c.rate,1);
 assert.deepEqual(c.pages,[[{title:'A title'}],[{role:'Role',name:'Name One'},{role:'caption',logos:['syno','nmh']}]]);
 assert.equal(c.start,8,'max(music 6, cam 4) + pause 2');assert.equal(score.duration,8+c.duration);
 assert.equal(creditsAt(score.world!,7),undefined);assert.ok(creditsAt(score.world!,9)!.progress>0);
 const fixed=compile("s220'4\nx[room0 credits[\n  one\n\n  two\n]]").world!.credits!;assert.equal(fixed.mode,'static');assert.equal(fixed.start,5);assert.equal(fixed.duration,6);
 assert.equal(creditsAt(compile("s220'4\nx[room0 credits[\n  one\n\n  two\n]]").world!,8.5)!.page,1);
 for(const body of ["credits[]","credits[static'1,0.1\n a]","credits[ a, logo-<Bad Name!> ]","credits[a] credits[b]"])assert.ok(compile('x['+body+']').diagnostics.length,body);
 assert.equal(compile("x[credits[\n Light, view[]\n]]").diagnostics.length,0,'brackets inside credits text');
});
test('view[] k colorize and d disruption',()=>{
 const world=compile("x[room0 view[k1 c200 2d.5] cam[top[room0]'4]]").world!;
 assert.equal(viewFilter(viewState(world,1)),'sepia(1.000) saturate(3.000) hue-rotate(200.0deg)');
 assert.match(viewFilter(viewState(world,3),'glitch'),/url\(#glitch\)$/);assert.equal(viewFilter(viewState(world,3)).includes('url'),false);
 assert.equal(disruptionSeed(1),disruptionSeed(1.05));assert.notEqual(disruptionSeed(1),disruptionSeed(1.1));
});
test('the view and credits studies compile and fill their loops',()=>{
 for(const [file,duration] of [['13-View-light',16],['14-View-colour',16],['15-View-focus',16],['16-View-strobe-disruption',16],['17-Credits',14.5]] as const){
  const score=compile(readFileSync('library/world/'+file+'.syn','utf8'));assert.deepEqual(score.diagnostics,[],file);assert.ok(Math.abs(score.duration-duration)<1e-9,file+' '+score.duration);
 }
 const film=compile(readFileSync('library/pieces/2026-syNo-Kunstfigur-film/Kunstfigur-film.syn','utf8'));assert.equal(film.world!.credits!.start,99);
 assert.ok((eventData(film) as {name?:string;t:number;dur:number}[]).filter(e=>['gust','air','whistle'].includes(e.name??'')).every(e=>e.t+e.dur<=14+1e-9),'wind only in the opening');
});
