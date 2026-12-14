import {hasHydraDirector} from '../src/core/hydra-scenes';
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {musicalCanonical,setViewMessage} from '../src/core/visualization';
import {parseHydra,hydraRanges,activeHydraCue,evaluateHydraExpr,HYDRA_SIGNALS,type HydraExpr} from '../src/core/hydra';
import {lyricRanges,stripScoreComments} from '../src/core/lyrics';
import {performanceSlots} from '../src/core/performance';
import {contextCommandAt} from '../src/core/context-command';
import {syntaxSpans} from '../src/editor/syntax';
import {libraryStudies} from '../src/core/library.generated';

test('h[] is visual material: same events, same musical identity, cue at the section time',()=>{
  const music="!sa\ns[220 330]v3'n8\n;b\ns440'1";
  const visual="!vh\nh[osc(30 .1 $o).out()]\n!sa\ns[220 330]v3'n8\n;b\nh[noise(4).out()]\ns440'1";
  const a=compile(music),b=compile(visual);
  assert.deepEqual(b.diagnostics,[]);assert.equal(b.visualization,'hydra');
  assert.deepEqual(eventData(a),eventData(b));
  assert.equal(musicalCanonical(a.canonical),musicalCanonical(b.canonical));
  assert.deepEqual(b.hydra!.map(c=>c.t),[0,.5]);
  assert.equal(activeHydraCue(b.hydra,0.4)!.t,0);assert.equal(activeHydraCue(b.hydra,0.6)!.t,.5);
});

test('Hydra chains are parsed as data with syNo spacing, signals and arithmetic',()=>{
  const program=parseHydra('osc(30 -0.1, 1.2).kaleid($o*6+2).modulate(src(fold) $x*.3).out(o1) render(o1) speed=0.5');
  assert.equal(program.statements.length,3);
  const chain=program.statements[0];assert.equal(chain.k,'chain');
  if(chain.k!=='chain')return;
  assert.equal(chain.out,'o1');assert.deepEqual(chain.calls.map(c=>c.name),['osc','kaleid','modulate']);
  assert.deepEqual(chain.calls[0].args,[{k:'num',v:30},{k:'num',v:-0.1},{k:'num',v:1.2}]);
  assert.equal(evaluateHydraExpr(chain.calls[1].args[0] as HydraExpr,name=>name==='o'?0.5:0),5);
  assert.deepEqual(program.signals.sort(),['o','x']);
  assert.deepEqual(parseHydra('osc(1 - 2)').statements[0].k==='chain'&&(parseHydra('osc(1 - 2)').statements[0] as {calls:{args:unknown[]}[]}).calls[0].args,[{k:'num',v:-1}]);
  assert.ok(parseHydra('shape([3 4 5].fast(2).smooth())'));
  assert.ok(parseHydra('// comment\nosc() # also a comment\n.out()'));
});

test('min and max are numeric folds inside Hydra arguments',()=>{
  const program=parseHydra('osc(8).brightness(-1+min(1,$u/.06,(1-$u)/.1)).out()');
  const chain=program.statements[0];assert.equal(chain.k,'chain');if(chain.k!=='chain')return;
  const fade=chain.calls[1].args[0] as HydraExpr;
  assert.equal(evaluateHydraExpr(fade,()=>0),-1);
  assert.equal(evaluateHydraExpr(fade,()=>.06),0);
  assert.equal(evaluateHydraExpr(fade,()=>.5),0);
  assert.equal(evaluateHydraExpr(fade,()=>1),-1);
  assert.equal(evaluateHydraExpr(parseHydra('osc(max(1,2)).out()').statements[0].k==='chain'?(parseHydra('osc(max(1,2)).out()').statements[0] as {calls:{args:HydraExpr[]}[]}).calls[0].args[0]:{k:'num',v:0},()=>0),2);
  assert.deepEqual(compile("s110'30\nh[osc(8,.08,.8).brightness(-1+min(1,$u/.06,(1-$u)/.1)).out()]'30").diagnostics,[]);
});

test('unknown Hydra names, arity, textures and signals are rejected at their position',()=>{
  const cases:[string,RegExp][]=[
    ['h[eval(1)]',/not a Hydra source/],['h[osc().alert()]',/not a Hydra transform/],['h[osc(1 2 3 4)]',/at most 3/],
    ['h[osc().add(2)]',/first takes a texture/],['h[osc($q)]',/Unknown signal/],['h[osc($ghost)]',/named expression ghost/],
    ['h[osc().out(o7)]',/Outputs are o0–o3/],['h[bpm=120 osc()]',/written syNo tempo/],['(h[osc()])',/score level/],['h[osc(',/Close the Hydra|Expected/]
  ];
  for(const [source,message] of cases){const result=compile(source+"\ns220'1");assert.match(result.diagnostics[0]?.message??'',message,source);}
  const located=compile("s220'1\nh[osc().kaleid(4).wobble()]");assert.equal(located.diagnostics[0].from,"s220'1\nh[osc().kaleid(4).".length);
});

test('h[ is only material at a statement start; inside a sound h remains the chopper',()=>{
  assert.deepEqual(hydraRanges("s220h[1 2]'1"),[]);
  const chop=compile("s220h[1 3]'1");assert.deepEqual(chop.diagnostics,[]);assert.equal(chop.hydra,undefined);
  assert.equal(hydraRanges('h[osc([1 2].fast(2)).out()] s220').length,1);
  assert.equal(hydraRanges('h[osc([1 2].fast(2)).out()] s220')[0].to,'h[osc([1 2].fast(2)).out()]'.length);
});

test('h[] text is protected like lyrics: no comments stripped, no PLAY faders, Hydra colours',()=>{
  const source="h[osc(30 .1 $o) # glow\n.out()]\ns220v3'1";
  assert.equal(lyricRanges(source)[0].kind,'hydra');
  assert.ok(stripScoreComments(source).includes('# glow'));
  assert.ok(performanceSlots(source,0).every(slot=>slot.from>lyricRanges(source)[0].to));
  assert.match(contextCommandAt(source,5)!.name,/Hydra/);
  const spans=syntaxSpans(source);assert.ok(spans.some(s=>s.cls==='syno-hydra-signal'&&source.slice(s.from,s.to)==='$o'));assert.ok(spans.some(s=>s.cls==='syno-hydra'&&source.slice(s.from,s.to)==='osc'));
});

test('named expressions stamp voice names for $name signals without changing the event hash data',()=>{
  const score=compile("kick=(s55v4'0.2)\npad=(t220'1)\nkick\npad\nh[osc($kick.o $pad $kick.a).out()]");
  assert.deepEqual(score.diagnostics,[]);
  assert.deepEqual(score.events.map(e=>e.voiceName).sort(),['kick','pad']);
  assert.ok(!JSON.stringify(eventData(score)).includes('voiceName'));
});

test('!vh is a view message and !mon declares monitor colour (default neutral)',()=>{
  assert.equal(setViewMessage("!vc\ns220'1",'hydra',[]),"!vh\ns220'1");
  assert.equal(compile("s220'1").monitor,undefined);assert.equal(compile("!mon\ns220'1").monitor,true);
  assert.match(compile("(!mon s220'1)").diagnostics[0].message,/score level/);
  assert.ok(Object.keys(HYDRA_SIGNALS).includes('a'));
});

test('Visuals Library Hydra studies compile and enter live Hydra or the timed WORLD director',()=>{
  const studies=libraryStudies.filter(s=>s.file?.startsWith('visuals/')&&!s.file.includes('-Native-'));
  assert.ok(studies.length>=4);
  for(const study of studies){const score=compile(study.code);assert.deepEqual(score.diagnostics,[],study.file);assert.ok(score.visualization==='hydra'||hasHydraDirector(score),study.file);assert.ok(score.hydra?.length,study.file);assert.equal(study.category,study.file?.includes('Dome-song')?'Dome':'Hydra',study.file);assert.equal(study.group,undefined,study.file);}
});

test('external sources s0–s3 init a camera, screen, image or video and feed src()',()=>{
  const p=parseHydra('s0.initCam() src(s0).color(-1,1).out()');
  assert.deepEqual(p.statements[0],{k:'source',id:'s0',method:'initCam'});
  assert.equal(p.statements[1].k,'chain');
  assert.equal((parseHydra('s2.initImage("https://host/x.jpg") src(s2).out()').statements[0] as any).arg,'https://host/x.jpg');
  // src() accepts an external source now
  assert.deepEqual((parseHydra('src(s1).out()').statements[0] as any).calls[0].args[0],{k:'ref',name:'s1'});
});

test('an external source rejects an unknown init and initImage demands a URL',()=>{
  assert.throws(()=>parseHydra('s0.spin() src(s0).out()'),/initCam/);
  assert.throws(()=>parseHydra('s2.initImage(5) src(s2).out()'),/URL/);
});
