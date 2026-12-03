import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {directStep,parseProposal,readState,readLog,stageScene,initialState,parseArc,arcTension,cleanLine,findBlock} from '../src/agents/director/director';
const prompt="a comedy of three bodies that slowly becomes a tragedy; night falls; lang es; arc 1>8>3'120";
const first={tension:2,intent:'two figures meet at dawn',ops:[
  {op:'env',preset:'dawn'},{op:'music',cue:'drone'},
  {op:'enter',name:'gelb',figure:'kunstfigur01',voice:'alex',at:[2,3]},
  {op:'enter',name:'rosa',figure:'spiralfigur01',voice:'dora',at:[5,3]},
  {op:'say',name:'narrator',text:'Dos cuerpos en una habitación.'},
  {op:'say',name:'gelb',text:'¿Hay alguien?',prosody:'whisper'},
  {op:'approach',name:'rosa',target:'gelb'},
  {op:'say',name:'rosa',text:'Siempre hubo alguien.',prosody:'calm'},
  {op:'gesture',name:'gelb',clip:'geste'}]};
test('a first step writes a block that compiles, with state and a chained log',async()=>{
  const start=`!&dpsk\nx&[${prompt}]\n`;
  const result=await directStep(start,prompt,first as never);assert.ok('source' in result,(result as {error:string}).error);
  const source=(result as {source:string}).source;
  const score=compile(source);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.equal(score.world?.props.length,2);assert.equal(score.world?.env?.[1].preset,'sunrise');
  const lines=score.events.filter(e=>e.lyrics).map(e=>[e.lyrics!.voice,e.lyrics!.lang,e.lyrics!.text]);
  assert.deepEqual(lines,[['ef_dora','es','Dos cuerpos en una habitación.'],['em_alex','es','¿Hay alguien?'],['ef_dora','es','Siempre hubo alguien.']]);
  const state=readState(source)!;assert.equal(state.scene,1);assert.equal(state.lang,'es');assert.equal(state.cast.length,2);
  assert.match(readLog(source)[0],/^#& log 001 [0-9a-f]{12} env sunrise/);
  // second step: exit and night; the log chains and the block is replaced, not duplicated
  const second=await directStep(source,prompt,{tension:6,intent:'one leaves',ops:[{op:'env',preset:'night'},{op:'say',name:'rosa',text:'Me voy.',prosody:'shout/sad'},{op:'exit',name:'rosa'}]} as never);
  const next=(second as {source:string}).source;assert.ok(next,(second as {error:string}).error);
  assert.equal(next.split('#&{ x& director').length,2);assert.equal(readLog(next).length,2);
  const again=compile(next);assert.deepEqual(again.diagnostics.map(d=>d.message),[]);
  assert.equal(again.world?.props.length,2,'the leaving figure walks out during this scene');
  assert.equal(readState(next)!.cast.length,1);
  assert.ok(next.startsWith(`!&dpsk\nx&[${prompt}]`),'text outside the marks is untouched');
});
test('operations are validated by code, not trusted',()=>{
  const s=initialState('en');
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'say',name:'ghost',text:'hi'}]} as never) as string,/not on stage/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'enter',name:'night'}]} as never) as string,/reserved/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'env',preset:'noon'}]} as never) as string,/environment/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'x',prosody:'angry'}]} as never) as string,/Unknown prosody/);
  assert.equal(cleanLine('see https://x.y [s220] #tag ok'),'see s220 tag ok');
  assert.equal(cleanLine('a bad word',['bad']),undefined);
  assert.equal(typeof parseProposal('no json'),'string');
});
test('the dramatic curve in the prompt is read on the director clock',()=>{
  const arc=parseArc(prompt)!;assert.deepEqual(arc,{points:[1,8,3],seconds:120});
  assert.equal(arcTension(arc,0),1);assert.equal(arcTension(arc,60),8);assert.equal(arcTension(arc,500),3);
});
test('x&[prompt] alone compiles to an empty stage that the director can fill',()=>{
  const score=compile(`!&dpsk\nx&[${prompt}]`);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.ok(score.world);assert.ok(score.duration>=8);assert.ok(score.events.length>0,'the empty stage sounds (dawn), so Play can start');
  const region=score.mutations?.find(m=>m.target==='world');assert.ok(region?.agent);assert.equal(region?.directive,prompt);assert.equal(region?.interval,2);
  assert.equal(findBlock('nothing'),undefined);
});
