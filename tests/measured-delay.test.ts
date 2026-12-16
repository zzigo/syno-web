import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';
import {contextCommandAt} from '../src/core/context-command';
const ok=(source:string)=>{const s=compile(source,3181);assert.deepEqual(s.diagnostics,[],source);return s;};
const delay=(source:string)=>ok(source).events[0].delay!;
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);

test('delay figures use the same tempo, dotted, tuplet, ratio and meter semantics as gates',()=>{
 for(const bpm of [60,96,120,144])for(const figure of ['n1','n2','n4','n8','n16','n3','n5','n7','n8.','n16..','n8/3','b2','n8*3+3+2']){
  const time=ok(`!b${bpm} s440'${figure}`).events[0].dur;
  near(delay(`!b${bpm} s440d${figure}`).start,time);
 }
 near(delay('!b120 s440dn1').start,2);
 near(delay('!b120 s440dn8').start,.25);
 near(delay('!b120 s440dn3').start,1/6);
 near(delay('!b60 s440d3').start,3);
 near(delay('!b120 s440d3').start,3);
});

test('measured delay reaches sample heads, local notes, calls, groups and feedback returns',()=>{
 near(delay('!b120 bandn8').start,.25);
 near(delay('!b120 ban_[pc 047]:n8dn8').start,.25);
 near(delay('!b60 ban[pc 4dn8 7]').start,.5);
 near(delay('!b120 tone=s*\ntone440dn8').start,.25);
 near(delay('!b120 s440?[dn8]').start,.25);
 for(const body of ['(s440)','{s440}','((s440)dn8)']){
  const s=ok(`!b120 ${body}dn8`);
  assert.ok(s.outputBuses.some(b=>b.effects.some(e=>e.kind==='delay'&&e.value===.25)));
 }
 const f=ok('!b120 {s440}dn8,n4b220,880g.5v1').feedback[0];
 near(f.delay.start,.25);near(f.delayRight!.start,.5);
 near(delay('!b120 s440dcn8,2').start,.25);
 assert.deepEqual(eventData(ok('!b120 s440dn8')),eventData(ok('!b120 s440d.25')));
});

test('delay paths retain musical endpoints, seconds, exponential interpolation and GEN bindings',()=>{
 const ramp=delay("!b120 s440dn8>n4'n1");
 near(ramp.start,.25);near(ramp.end,.5);near(ramp.duration,2);
 const reverse=delay('!b120 s440dn8<n4');near(reverse.start,.5);near(reverse.end,.25);
 const mixed=delay('!b120 s440dn8>.4>n4');near(mixed.start,.25);near(mixed.end,.5);
 assert.ok(mixed.points?.some(p=>Math.abs(p.value-.4)<1e-9));
 assert.equal(delay('!b120 s440dn8^n4').exponential,true);
 assert.ok(delay('!b120 env=[0:.5 1:1]\ns440dn8[env]').points?.length);
 near(delay('@echo=n8\n!b120 s440d@echo').start,.25);
});

test('invalid measured delays keep the existing delay bounds',()=>{
 for(const code of ['!b20 s440dn1','s440dn0','s440db0','s440dn8/0','s440dn8*0','!b60 {s440}dn1*3'])assert.ok(compile(code).diagnostics.length,code);
});

test('musical delay figures highlight as times, and cursor Help identifies the delay',()=>{
 for(const source of ['s440dn8','bandn8','ban[pc 4dn8]','{s440}dn8,n4b220,880g.5']){
  const at=source.indexOf('dn8')+1,spans=syntaxSpans(source);
  assert.ok(spans.some(s=>s.from===at&&s.cls==='syno-talea-unit'),source);
  assert.ok(!spans.some(s=>s.from===at&&s.cls==='syno-atom'),source);
 }
 const code='s440dn8>n4';
 assert.equal(contextCommandAt(code,code.indexOf('n4')+1,ok(code))?.name,'Tempo-synced delay');
 assert.ok(syntaxSpans('s[dn8]').some(s=>s.cls==='syno-atom'&&'s[dn8]'.slice(s.from,s.to)==='dn8'));
});
