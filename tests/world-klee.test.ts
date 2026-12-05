import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {kleeModule,kleeGeometry,kleeAt,kleeOf,kleePen,KLEE_DEFAULTS,rampAt,knaeulPoint} from '../src/packages/world/klee';
import {emitterPosition} from '../src/packages/world/listening';
import {directedFrame} from '../src/packages/world/camera-direction';
import {collectWorldLines} from '../src/packages/world/renderer';
test('the module is the drawing: nine straight segments, equal gaps, the ninth on the hinge',()=>{
  assert.deepEqual(kleeModule(1),[[1,1],[0,1],[0,.25],[.75,.25],[.75,.75],[.25,.75],[.25,0],[-.25,0],[-.25,1]]);
  for(const t of [1,2,3]){const m=kleeModule(t);for(let i=1;i<m.length;i++)assert.ok(m[i][0]===m[i-1][0]||m[i][1]===m[i-1][1],'no diagonals');}
  assert.equal(kleeModule(1).length-1,8,'eight segments in the plane, the ninth is the next plane’s first');
});
test('six planes close a ring at 60°; two planes make an L at 90°; twist and grow open the ring',()=>{
  const ring=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS});assert.equal(ring.frames.length,6);assert.ok(ring.closed);
  assert.equal(ring.stroke.length,1+6*8);
  for(let i=1;i<ring.stroke.length;i++){const a=ring.stroke[i-1],b=ring.stroke[i],moved=[0,1,2].filter(k=>Math.abs(a[k]-b[k])>1e-9).length;
    assert.ok(moved===1||(Math.abs(a[1]-b[1])<1e-9),'each segment is straight: vertical or horizontal');}
  const dir=(f:number[][])=>{const v=[f[1][0]-f[0][0],f[1][2]-f[0][2]],l=Math.hypot(v[0],v[1]);return [v[0]/l,v[1]/l];};
  const ell=kleeGeometry([0,0,0],1,{...KLEE_DEFAULTS,planes:2});const [a,b]=ell.frames.map(dir);
  assert.ok(Math.abs(a[0]*b[0]+a[1]*b[1])<1e-9,'two planes at 90°');assert.ok(!ell.closed);
  const [p,q]=ring.frames.slice(0,2).map(dir);assert.ok(Math.abs(p[0]*q[0]+p[1]*q[1]-Math.cos(Math.PI/3))<1e-9,'60° between neighbours');
  assert.ok(!kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,twist:10}).closed);assert.ok(!kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,grow:{from:0,to:.3}}).closed);assert.ok(kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,grow:.3}).closed,'an even augmentation keeps the circuit');
  assert.ok(Math.abs(kleeAt(ring,ring.length+1).point[0]-kleeAt(ring,1).point[0])<1e-9,'the pen wraps');
});
test('the study compiles; the pen and its sound travel; the camera rides the line',()=>{
  const score=compile(readFileSync('library/world/22-Klee-circulating.syn','utf8'));assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  const world=score.world!,i=world.props.findIndex(p=>p.kind==='klee'),prop=world.props[i];
  assert.deepEqual([prop.klee!.planes,prop.klee!.thick,prop.klee!.draw],[6,0,true],'a line by default');
  const a=emitterPosition(world,i,0)!,b=emitterPosition(world,i,3)!;assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>.3,'the sound moves with the pen');
  assert.ok(Math.abs(kleePen(world,prop,10).distance-6)<1e-9);
  const frame=directedFrame(world,12)!;assert.equal(frame.label,'follow · kreis');
  const near=kleePen(world,prop,12).point,cam=frame.camera.position;assert.ok(Math.hypot(cam[0]-near[0],cam[2]-near[2])<1.2,'riding near the pen');
  const lines=collectWorldLines(world,world.rooms[0],undefined,5,3181,true);assert.ok(lines.segments.length>kleeOf(world,prop).frames.length*4);
  assert.match(compile("x[room0 klee[room0[1,0,1],1,planes[40]]]").diagnostics[0].message,/1–24/);
  const one=kleeGeometry([0,0,0],1,{...KLEE_DEFAULTS,planes:1});assert.equal(one.frames.length,1);assert.equal(one.stroke.length,9);assert.ok(!one.closed,'one plane: a path, for a camera too');
});
test('the dividual stays square: gap grows the link, grow scales the square, stretch alone deforms it',()=>{
  const side=(f:number[][])=>[Math.hypot(f[1][0]-f[0][0],f[1][2]-f[0][2]),f[2][1]-f[1][1]];
  const gapped=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,gap:{from:0,to:1}});
  for(const f of gapped.frames){const [w,h]=side(f);assert.ok(Math.abs(w-h)<1e-9,'squares stay square');}
  assert.ok(!gapped.closed,'a growing link opens the ring into a spiral');
  const grown=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,grow:{from:0,to:1}});const [w0]=side(grown.frames[0]),[w5,h5]=side(grown.frames[5]);
  assert.ok(Math.abs(w5-2*w0)<1e-9&&Math.abs(w5-h5)<1e-9,'grow is an augmentation');
  const [ws,hs]=side(kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,stretch:.5}).frames[0]);assert.ok(Math.abs(ws-1.5*hs)<1e-9,'stretch deforms');
  const even=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,gap:.5});assert.ok(even.closed,'an even gap keeps the circuit');
});
test('ramps: across the planes without seconds, travelling round the circuit with them',()=>{
  assert.equal(rampAt({from:0,to:1},.25),.25);assert.equal(rampAt(3,.7,10),3);
  const travelling={from:0,to:1,seconds:8};assert.equal(rampAt(travelling,0,0),0);assert.equal(rampAt(travelling,0,4),1);assert.equal(rampAt(travelling,.25,2),1);
  const spec={...KLEE_DEFAULTS,gap:travelling};assert.notDeepEqual(kleeGeometry([0,0,0],2,spec,0).frames[3],kleeGeometry([0,0,0],2,spec,3).frames[3]);
});
test('toward Loser Knäul: coil, noise and smoothing bend the individual line',()=>{
  const coil=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,coil:1});assert.equal(coil.frameAlpha,0);
  const h=kleeGeometry([0,0,0],2,KLEE_DEFAULTS).frames[0][2][1],curve=Array.from({length:4000},(_,i)=>knaeulPoint([0,0,0],2,h,i/4000));
  for(const q of coil.stroke.filter((_,i)=>i%25===0))assert.ok(Math.min(...curve.map(c=>Math.hypot(c[0]-q[0],c[1]-q[1],c[2]-q[2])))<.03,'the line lies on the coil');
  const corner=(g:ReturnType<typeof kleeGeometry>)=>{let max=0;for(let i=1;i<g.stroke.length-1;i++){const a=g.stroke[i-1],b=g.stroke[i],c=g.stroke[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],lu=Math.hypot(...u),lv=Math.hypot(...v);if(lu<1e-9||lv<1e-9)continue;max=Math.max(max,Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/(lu*lv)))));}return max;};
  assert.ok(corner(kleeGeometry([0,0,0],2,KLEE_DEFAULTS))>1.5,'right angles in the drawing');
  assert.ok(corner(kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,smooth:1}))<.6,'the smoother rounds them');
  const a=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,noise:.1},0),b=kleeGeometry([0,0,0],2,{...KLEE_DEFAULTS,noise:.1},20);assert.notDeepEqual(a.stroke[40],b.stroke[40],'the noise drifts with time');
  const score=compile("x[room0[10,5,10] klee[room0[5,0,5],2,gap[0>.6'20],coil[0>1'40],noise[.05],smooth[0>1],thick[.02],speed[.5],draw[1]]]");
  assert.deepEqual(score.diagnostics.map(d=>d.message),[]);assert.deepEqual(score.world!.props[0].klee!.coil,{from:0,to:1,seconds:40});
});
