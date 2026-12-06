// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {visualFields,visualCoordinate} from '../src/visuals/native';
import {visualRanges} from '../src/visuals/visual-ranges';
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);

test('scoped S/M/R compose outer-to-inner and preserve group clocks across onsets and section cuts',()=>{
 const source="v[R0>180(1M90(S4(p.02x.5'2)); p.02x.5'1)]",score=compile(source);
 assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,4);assert.deepEqual(score.visual!.map(e=>e.t),[1,3]);
 assert.deepEqual(score.visual![0].transforms!.map(t=>t.kind),['R','M','S']);
 close(visualFields(score.visual!,2)[0].transforms![0].value,90);
 const cut=sectionScore({...score,sections:[{name:'cut',t:1.5,from:0,to:0}]},1);
 assert.deepEqual(visualFields(cut.visual!,.5),visualFields(score.visual!,2));
 assert.equal(visualRanges('v[1S4(p.02)]').length,1);assert.equal(compile('v[1S4(p.02)]').duration,11);
});

test('cyclic folds are invariant under their sector rotation, mirrors reflect across the written axis',()=>{
 const fold=[{kind:'S' as const,value:6,strength:1}],angle=2*Math.PI/6,x=.44,y=.17;
 const a=visualCoordinate(x,y,fold),b=visualCoordinate(x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),fold);
 close(a[0],b[0]);close(a[1],b[1]);
 const mirror=[{kind:'M' as const,value:90,strength:1}];
 const left=visualCoordinate(-.4,.2,mirror),right=visualCoordinate(.4,.2,mirror);close(left[0],right[0]);close(left[1],right[1]);
 assert.deepEqual(visualCoordinate(x,y,[{kind:'M',value:90,strength:0}]),[x,y]);
 const rotated=visualCoordinate(0,.5,[{kind:'R',value:90,strength:1}]);close(rotated[0],.5);close(rotated[1],0);
});

test('geometry changes neither audio send count nor native generator parameters',()=>{
 const a=compile("v[s!12:s3i2v4'2]"),b=compile("v[S12(M90(R0>90(s!12:s3i2v4'2)))]");
 assert.deepEqual(b.diagnostics,[]);assert.equal(b.events.length,1);assert.equal(b.visual!.length,1);
 assert.deepEqual(a.events.map(({from,to,traces,...e})=>e),b.events.map(({from,to,traces,...e})=>e));
 assert.equal(musicalCanonical(a.canonical),musicalCanonical(b.canonical));
});

test('marks retain size and position paths; malformed processes and non-generator sends fail precisely',()=>{
 const score=compile("v[p.02>.04x0>.5y-.2v3'2 b.02,.12x.5'2]");assert.deepEqual(score.diagnostics,[]);
 const fields=visualFields(score.visual!,1);close(fields[0].size![0],.03);close(fields[0].position![0],.25);assert.equal(fields[1].shape,'bar');
 for(const body of ['S0(s12)','S33(s12)','S2>4(s12)','M90i2(s12)','R0i1(s12)','R0()','R0(s12','p0','b.1','p!.1','p.1:s3','p.1x3',"p.1'1/0",`${'S2('.repeat(9)}p.02${')'.repeat(9)}`])assert.ok(compile(`v[${body}]`).diagnostics.length,body);
});

test('the flash-lag study contains exact angular alignment and exactly one flash frame at 60 fps',()=>{
 const score=compile(readFileSync('library/visuals/15-Native-flash-lag.syn','utf8'));assert.deepEqual(score.diagnostics,[]);assert.equal(score.events.length,0);assert.equal(score.duration,6);
 const flashes=score.visual!.filter(e=>e.dur<.02);assert.equal(flashes.length,3);
 for(const flash of flashes){
  close(flash.dur,1/60);const frame=Math.round(flash.t*60);
  assert.equal(visualFields([flash],(frame-1)/60).length,0);assert.equal(visualFields([flash],frame/60).length,1);assert.equal(visualFields([flash],(frame+1)/60).length,0);
  const moving=visualFields(score.visual!,flash.t).find(e=>e.transforms?.length)!;
  const physicalAngle=moving.transforms![0].value*Math.PI/180;
  const flashAngle=Math.atan2(flash.position![1].start,flash.position![0].start);close(Math.sin(physicalAngle-flashAngle),0);close(Math.cos(physicalAngle-flashAngle),1);
 }
 for(const name of ['12-Native-symmetry','13-Native-mirror','14-Native-rotation'])assert.deepEqual(compile(readFileSync(`library/visuals/${name}.syn`,'utf8')).diagnostics,[],name);
});
