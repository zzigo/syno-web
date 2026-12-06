// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syntaxSpans} from '../src/editor/syntax';
import {numberRoles} from '../src/core/number-roles';
import {compile} from '../src/core/parser';
import {parseHydra,evaluateHydraExpr,type HydraExpr} from '../src/core/hydra';
import {hydraSceneAt} from '../src/core/hydra-scenes';
import {domeSignal} from '../src/capture/dome';
import {musicalCanonical} from '../src/core/visualization';
const value=(text:string,index=0)=>{const statement=parseHydra(text).statements[0];assert.equal(statement.k,'chain');return statement.k==='chain'?statement.calls[0].args[index] as HydraExpr:undefined!;};
const at=(expr:HydraExpr,u:number)=>evaluateHydraExpr(expr,name=>name==='u'?u:0);
test('Hydra > paths interpolate once across normalized scene phase and clamp at either end',()=>{
 const program=parseHydra('solid(0>.12>0,0,0).out()');assert.deepEqual(program.signals,['u']);const expr=value(program.text);const source='h['+program.text+"]'4";assert.deepEqual(numberRoles(source),[]);assert.equal(syntaxSpans(source).find(s=>source.slice(s.from,s.to)==='>')!.cls,'syno-punctuation');
 for(const [u,expected]of [[-.1,0],[0,0],[.25,.06],[.5,.12],[.75,.06],[1,0],[1.1,0]])assert.equal(at(expr,u),expected);
 const phase=value('domeRings(24,0>-48).out()',1);assert.equal(at(phase,.25),-12);assert.equal(at(phase,1),-48);
});
test('path endpoints retain arithmetic precedence and comma-separated arguments stay distinct',()=>{
 assert.equal(at(value('solid(1+1>4*2,0,0).out()'),.5),5);
 assert.equal(at(value('solid((0>1)*.5,0,0).out()'),.5),.25);
 assert.equal(at(value('solid(1/2>3/2,0,0).out()'),.5),1);
 const live=value('solid(0>$e,0,0).out()');assert.equal(evaluateHydraExpr(live,name=>name==='u'?1:6),6);assert.equal(evaluateHydraExpr(live,name=>name==='u'?.5:6),3);
 const s=parseHydra('osc(12, - .1, .5).out()').statements[0];assert.equal(s.k,'chain');if(s.k==='chain')assert.equal(s.calls[0].args.length,3);
 for(const source of ['solid(0>,1,0).out()','solid(0,>1,0).out()','solid(0>,0).out()'])assert.throws(()=>parseHydra(source),source);
});
test('bounded paths coexist with cyclic smoothed arrays and analytic scene expressions',()=>{
 const p=parseHydra('domeRings([16,24,40,24].fast(.5).smooth(1).ease("easeInOutQuad").offset(.5),-48*$u*$u).out()');
 assert.deepEqual(p.signals,['u']);const s=p.statements[0];if(s.k==='chain'){assert.equal(s.calls[0].args[0].k,'arr');assert.equal(at(s.calls[0].args[1] as HydraExpr,.5),-12);}
 assert.throws(()=>parseHydra(`solid(${Array(17).fill('0').join('>')},0,0).out()`),/16/);
 for(const source of ['solid(0>).out()','solid(>1).out()','solid([0>1],0,0).out()','solid(0<1,0,0).out()'])assert.throws(()=>parseHydra(source),source);
});
test('scene paths reset locally across sections and remain visual-only edits',()=>{
 const score=compile("h[solid(0>1,0,0).out()]'8m0 ; h[solid(0>1,0,0).out()]'8m0");assert.deepEqual(score.diagnostics,[]);
 for(const time of [2,10]){const cue=hydraSceneAt(score.hydra,time)!.cue,statement=cue.program.statements[0];assert.equal(statement.k,'chain');if(statement.k==='chain')assert.equal(evaluateHydraExpr(statement.calls[0].args[0] as HydraExpr,name=>domeSignal(score,time,name,cue)),.25);}
 assert.equal(musicalCanonical("h[solid(0>1,0,0).out()]'8 s110'8"),musicalCanonical("h[solid(1>0>1,0,0).out()]'8 s110'8"));
});
test('the Z-tunnel patch contains six timed studies and independent audio at each scene origin',()=>{
 const source=readFileSync('library/visuals/25-Hydra-Z-tunnel.syn','utf8'),s=compile(source);assert.deepEqual(s.diagnostics,[]);assert.equal(s.duration,48);assert.equal(s.visual?.length??0,0);
 assert.deepEqual(s.sections!.map(x=>x.t),[0,8,16,24,32,40]);assert.deepEqual(s.hydra!.map(x=>[x.t,x.dur]),[[0,8],[8,8],[16,8],[24,8],[32,8],[40,8]]);assert.equal(s.hydra![5].memory,'carry');assert.equal(s.hydra![5].transition,undefined);assert.deepEqual(s.hydra!.slice(1,5).map(c=>c.transition),[1,1,1,1]);
 assert.equal(s.events.length,12);assert.ok(s.events.every(e=>!e.visualField));assert.deepEqual([...new Set(s.events.map(e=>e.t))],[0,8,16,24,32,40]);assert.equal(s.speakerLayout!.key,'5.1');
});
