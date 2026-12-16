// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseConsole,parseConsoleLine,keepControls,formatValue,isConsoleKey,listParameters,scoreCommands,durationSeconds,completeConsole} from '../src/core/console-commands';
import {isControl} from '../src/audio/engine';
import {presets} from '../src/core/presets';
import {compile} from '../src/core/parser';

test('console set accepts syNo pairs, a lag and the SC .set literal verbatim',()=>{
  assert.deepEqual(parseConsole('set switchRate .12 fbAmt .75'),{kind:'set',values:{switchRate:.12,fbAmt:.75},lag:undefined});
  assert.deepEqual(parseConsole('set subFreq 36 lag 4'),{kind:'set',values:{subFreq:36},lag:4});
  assert.deepEqual(parseConsole('~subFilterSwitch.set(\\switchRate, 0.12, \\fbAmt, 0.75);'),{kind:'set',values:{switchRate:.12,fbAmt:.75},lag:undefined});
  assert.deepEqual(parseConsole('  ?  '),{kind:'query',names:[]});
  assert.deepEqual(parseConsole('? subFreq'),{kind:'query',names:['subFreq']});
  assert.deepEqual(parseConsole('keep'),{kind:'keep'});
  assert.deepEqual(parseConsole('stop'),{kind:'action',name:'stop'});
});

test('console rejects malformed lines without partial effects',()=>{
  for(const line of ['set','set a','set a x','set 1a 2','set lag 2','set a 1 lag 99','x.set(\\a)','fly','? 1'])
    assert.equal(parseConsole(line).kind,'error',line);
});

test('keep rewrites only control lines and the score still compiles',()=>{
  const src="$switchRate=[=.35]\n$x=[=n($switchRate,1)]\ns220v0:[=$x],9'4e0";
  const {text,missing}=keepControls(src,{switchRate:.12,nope:1});
  assert.equal(text,src.replace('.35','.12'));assert.deepEqual(missing,['nope']);
  assert.deepEqual(compile(text).diagnostics,[]);
  assert.deepEqual([.12,-2,0.5,1e-7,48].map(formatValue),['.12','-2','.5','1e-7','48']);
});

test('⌃C opens the console, never ⌘C, ⌥C or Ctrl+C over a selection',()=>{
  const k=(o:Partial<{ctrlKey:boolean;metaKey:boolean;altKey:boolean;key:string;code:string}>)=>({ctrlKey:true,metaKey:false,altKey:false,key:'c',code:'KeyC',...o});
  assert.equal(isConsoleKey(k({})),true);assert.equal(isConsoleKey(k({key:'C'})),true,'with Shift');
  assert.equal(isConsoleKey(k({key:'c',code:'KeyI'})),true,'layout key, not position');
  assert.equal(isConsoleKey(k({metaKey:true})),false);assert.equal(isConsoleKey(k({altKey:true})),false);
  assert.equal(isConsoleKey(k({}),true),false,'copy keeps working with a selection');
  assert.equal(isConsoleKey(k({key:'`',code:'Backquote'})),false);
});

test('set reads $name=value, name=value and score brackets; ; runs several commands',()=>{
  assert.deepEqual(parseConsole('set $scUnit=3'),{kind:'set',values:{scUnit:3},lag:undefined});
  assert.deepEqual(parseConsole('$scUnit=3 $subFreq = 36'),{kind:'set',values:{scUnit:3,subFreq:36},lag:undefined});
  assert.deepEqual(parseConsole('$subFreq=[=36]'),{kind:'set',values:{subFreq:36},lag:undefined});
  assert.deepEqual(parseConsole('set a=1 b=2 lag=3'),{kind:'set',values:{a:1,b:2},lag:3});
  assert.deepEqual(parseConsole('? $subFreq'),{kind:'query',names:['subFreq']});
  assert.deepEqual(parseConsoleLine('set a 1; ~x.set(\\b, 2); ?').map(c=>c.kind),['set','set','query']);
  assert.deepEqual(parseConsoleLine(' ; ;'),[]);
  assert.equal(parseConsole('params').kind,'params');assert.equal(parseConsole('listParameters').kind,'params');
});

test('SubFilterSwitch exposes its SynthDef formula arguments as controls and runnable #> presets',()=>{
  const code=presets.find(p=>p.file==='hybrid-systems/08-SubFilterSwitch.syn')!.code,score=compile(code,3181);
  assert.deepEqual(score.diagnostics,[]);
  const controls=(score.livingSignals??[]).filter(isControl).map(s=>({name:s.name,value:s.expression.value}));
  assert.deepEqual(controls.map(c=>c.name),['switchRate','subLevel','subFreq','noiseAmt','distAmt','scUnit']);
  const presetLines=code.split('\n').filter(l=>l.startsWith('#>')).map(l=>l.slice(2).trim());
  for(const line of presetLines)for(const c of parseConsoleLine(line,controls.map(k=>k.name))){assert.equal(c.kind,'set',line);if(c.kind==='set')for(const n of Object.keys(c.values))assert.ok(controls.some(k=>k.name===n),n);}
  const listed=listParameters(score,controls);
  assert.match(listed[0],/^controls · set: switchRate \.35 {2}subLevel \.5/);
  assert.match(listed.join('\n'),/circuits · .*d \.12 g \.55/);assert.match(listed.join('\n'),/limit \.152/);assert.match(listed.join('\n'),/signals · .*parameter/);
});

test('#> lines run like SC: the line, its contiguous block, or the selection',()=>{
  const doc='s220\n#> set a 1\n#>set b 2\n\n#> set c 3\n# plain comment';
  assert.deepEqual(scoreCommands(doc,1,1,false),['set a 1']);
  assert.deepEqual(scoreCommands(doc,2,2,true),['set a 1','set b 2'],'block stops at the blank line');
  assert.deepEqual(scoreCommands(doc,0,5,true),['set a 1','set b 2','set c 3'],'a selection takes every #> line in it');
  assert.deepEqual(scoreCommands(doc,0,0,true),[],'plain score lines are not commands');
});

test('set is optional and reads syNo spelling: name.12, name=.12, subFreq36, a>b and timed glides',()=>{
  const names=['switchRate','subFreq','subLevel','scUnit'];
  assert.deepEqual(parseConsole('switchRate.12',names),{kind:'set',values:{switchRate:.12},lag:undefined});
  assert.deepEqual(parseConsole('switchRate .12 subFreq36',names),{kind:'set',values:{switchRate:.12,subFreq:36},lag:undefined});
  assert.deepEqual(parseConsole("switchRate.12>1'n1",names),{kind:'set',values:{switchRate:1},lag:undefined,moves:{switchRate:{from:.12,dur:{figure:'n',value:1,dotted:false}}}});
  assert.deepEqual(parseConsole("subFreq>72'2.5",names),{kind:'set',values:{subFreq:72},lag:undefined,moves:{subFreq:{dur:{seconds:2.5}}}});
  assert.deepEqual(parseConsole("subLevel.7'n4.",names),{kind:'set',values:{subLevel:.7},lag:undefined,moves:{subLevel:{dur:{figure:'n',value:4,dotted:true}}}});
  assert.deepEqual(parseConsole("$scUnit=[=3] lag 2",names),{kind:'set',values:{scUnit:3},lag:2});
  assert.equal(parseConsole('fly').kind,'error');assert.match((parseConsole('fly') as any).message,/Unknown command/);
  assert.equal(parseConsole("x.5'n0").kind,'error');assert.equal(parseConsole("x.5'700").kind,'error');
  assert.deepEqual(parseConsoleLine("switchRate.12; subFreq>40'b2",names).map(c=>c.kind),['set','set']);
  assert.deepEqual([{figure:'n',value:1,dotted:false},{figure:'n',value:4,dotted:true},{figure:'b',value:2,dotted:false},{seconds:3}].map(d=>durationSeconds(d as any,120)),[2,.75,1,3]);
});

test('Tab completion offers controls everywhere and commands only as the first word',()=>{
  const controls=[{name:'subFreq',value:48},{name:'subLevel',value:.5},{name:'switchRate',value:.35}];
  const a=completeConsole('su',2,controls);assert.deepEqual(a.options.map(o=>o.name),['subFreq','subLevel']);assert.equal(a.common,'sub');
  const b=completeConsole('switchRate.1; $sw',17,controls);assert.deepEqual(b.options.map(o=>o.name),['switchRate']);assert.equal(b.from,15);
  const c=completeConsole('pa',2,controls);assert.deepEqual(c.options.map(o=>o.name),['params']);
  const d=completeConsole('subFreq 4',9,controls);assert.equal(d.word,'');
  assert.deepEqual(completeConsole('switchRate.1 s',14,controls).options.map(o=>o.name),['subFreq','subLevel','switchRate','set'].filter(n=>n!=='set'),'no commands mid-line');
});

test('Holographic degeneration: every SynthDef argument read by a formula is a control and every #> preset sets known controls',()=>{
  const source=readFileSync(new URL('../library/hybrid-systems/10-Holographic-degeneration.syn',import.meta.url),'utf8');
  const score=compile(source,3181);assert.deepEqual(score.diagnostics,[]);
  const controls=score.livingSignals!.filter(s=>s.expression.kind==='number').map(s=>s.name);
  assert.equal(controls.length,28);assert.equal(score.livingSignals!.length-controls.length,16);
  const lines=source.split('\n').filter(l=>l.startsWith('#>')).map(l=>l.slice(2));
  for(const line of lines)for(const c of parseConsoleLine(line,controls)){assert.equal(c.kind,'set',line);for(const k of Object.keys((c as any).values))assert.ok(controls.includes(k),k);}
});
