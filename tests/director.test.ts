import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {directStep,parseProposal,readState,readLog,stageScene,initialState,parseArc,arcTension,cleanLine,findBlock,interlude,readAsides,readTakes,freezeScore,makeMotif,cueFor,dayPreset,directorMessages,type Proposal} from '../src/agents/director/director';
import {speechEnvelope} from '../src/audio/speech-envelope';
const prompt="a comedy of three bodies that slowly becomes a tragedy; night falls; lang es; arc 1>8>3'120";
const first={tension:2,intent:'two figures meet at dawn',ops:[
  {op:'env',preset:'dawn'},{op:'music',cue:'drone'},
  {op:'enter',name:'gelb',figure:'kunstfigur01',voice:'alex',at:[2,3],sheet:{desire:'to be seen',fear:'the door'}},
  {op:'enter',name:'rosa',figure:'spiralfigur01',voice:'dora',at:[5,3]},
  {op:'say',name:'narrator',text:'Dos cuerpos en una habitación.'},
  {op:'say',name:'gelb',text:'¿Hay alguien?',prosody:'whisper'},
  {op:'approach',name:'rosa',target:'gelb'},
  {op:'say',name:'rosa',text:'Siempre hubo alguien.',prosody:'calm'},
  {op:'sheet',name:'rosa',desire:'to leave',relation:{to:'gelb',feeling:'pity'}},
  {op:'gesture',name:'gelb',clip:'geste'}]} as Proposal;
const start=`!&dpsk !tts say\nx&[${prompt}]\n`;
const ok=async(source:string,proposal:Proposal,library={})=>{const r=await directStep(source,prompt,proposal,{library});assert.ok('source' in r,(r as {error:string}).error);return r as Exclude<typeof r,{error:string}>;};
test('a first step writes a block that compiles, with sheets, motifs, steps and a chained log',async()=>{
  const {source}=await ok(start,first);
  const score=compile(source);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.equal(score.world?.props.length,2);assert.equal(score.world?.env?.at(-1)?.preset,'sunrise');
  const lines=score.events.filter(e=>e.lyrics).map(e=>[e.lyrics!.voice,e.lyrics!.lang,e.lyrics!.text,e.lyrics!.tts]);
  assert.deepEqual(lines,[['ef_dora','es','Dos cuerpos en una habitación.','say'],['em_alex','es','¿Hay alguien?','say'],['ef_dora','es','Siempre hubo alguien.','say']]);
  const state=readState(source)!;assert.equal(state.scene,1);assert.equal(state.cast.length,2);
  assert.equal(state.sheets!.gelb.desire,'to be seen');assert.equal(state.sheets!.rosa.desire,'to leave');assert.deepEqual(state.sheets!.rosa.relations,{gelb:'pity'});
  assert.equal(state.sheets!.gelb.motif.length,4);assert.deepEqual(state.sheets!.gelb.motif,makeMotif('gelb','kunstfigur01'));
  assert.ok(score.events.filter(e=>!e.lyrics&&e.dur<=.06).length>=4,'footsteps while walking');
  assert.match(readLog(source)[0],/^#& log 001 [0-9a-f]{12} env sunrise/);
});
test('the next scene: exit, a voice from behind the door, the curve sets form, the log chains',async()=>{
  const {source}=await ok(start,first);
  const {source:next,state}=await ok(source,{tension:6,intent:'one leaves',ops:[{op:'say',name:'rosa',text:'Me voy.',prosody:'shout/sad'},{op:'exit',name:'rosa'}]} as Proposal);
  assert.equal(next.split('#&{ x& director').length,2);assert.equal(readLog(next).length,2);
  const score=compile(next);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.equal(score.world?.props.length,2,'the leaving figure walks out during this scene');
  assert.equal(state.cast.length,1);assert.ok(state.sheets!.rosa,'a sheet outlives the exit');
  const {source:third}=await ok(next,{tension:3,intent:'she calls',ops:[{op:'say',name:'rosa',text:'Todavía estoy aquí.'}]} as Proposal);
  const props=compile(third).world!.props;assert.ok(props.some(p=>p.kind==='sphere'&&p.name==='rosa_off'),'offstage voice from the door');
  assert.ok(next.startsWith(start.trimEnd()),'text outside the marks is untouched');
  assert.equal(readState(third)!.music,cueFor(Math.round(arcTension(parseArc(prompt),readState(next)!.clock)!)));
});
test('characters return from the cast library with sheet, figure, voice and motif',async()=>{
  const {state}=await ok(start,first);
  const library={rosa:state.sheets!.rosa};
  const {state:again}=await ok(`x&[${prompt}]\n`,{tension:2,intent:'',ops:[{op:'enter',name:'rosa'},{op:'say',name:'rosa',text:'Volví.'}]} as Proposal,library);
  assert.equal(again.cast[0].figure,'spiralfigur01');assert.equal(again.cast[0].voice,'ef_dora');assert.equal(again.sheets!.rosa.desire,'to leave');
  const messages=directorMessages(prompt,initialState('es'),'',library);assert.match(messages[1].content,/RECURRING CHARACTERS.*rosa/);
});
test('chimera enters as a mask and speaks with its own voice',async()=>{
  const {source}=await ok(start,{tension:2,intent:'',ops:[{op:'enter',name:'maske',figure:'chimera',at:[4,2]},{op:'say',name:'maske',text:'Hablo sin cuerpo.'}]} as Proposal);
  const score=compile(source);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.equal(score.world!.props[0].kind,'chimera');
  assert.match(stageScene(readState(source)!,{tension:1,intent:'',ops:[{op:'move',name:'maske',to:[1,1]}]} as Proposal) as string,/does not walk/);
});
test('interludes keep the fiction going, even on an empty stage',async()=>{
  const {source,summary}=await ok(start,interlude(initialState('es')));assert.match(summary,/^interlude/);
  assert.deepEqual(compile(source).diagnostics.map(d=>d.message),[]);
  const withCast=await ok(source,first);const next=await ok(withCast.source,interlude(withCast.state));assert.equal(readState(next.source)!.interludes,2);
});
test('performer interventions are offered once; takes freeze and replay the performance',async()=>{
  const source=`${start}x&+[the lights go out]\n`;assert.deepEqual(compile(source).diagnostics.map(d=>d.message),[]);
  const asides=readAsides(source);assert.equal(asides.length,1);
  assert.match(directorMessages(prompt,initialState('es'),'',{},asides.map(a=>a.text))[1].content,/PERFORMER INTERVENTIONS.*lights go out/);
  const {source:after,state}=await ok(source,first);assert.deepEqual(state.asides,[asides[0].hash]);
  const frozen=freezeScore(after,prompt,{1:first});assert.ok(!findBlock(frozen));assert.equal(readTakes(frozen).size,1);
  assert.deepEqual(compile(frozen).diagnostics.map(d=>d.message),[]);
  const replay=await ok(frozen,readTakes(frozen).get(1)!);assert.equal(readLog(replay.source)[0].split(' ')[3],readLog(after)[0].split(' ')[3],'same take, same hash');
});
test('operations are validated by code, not trusted',()=>{
  const s=initialState('en');
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'say',name:'ghost',text:'hi'}]} as never) as string,/not a known character/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'enter',name:'night'}]} as never) as string,/reserved/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'env',preset:'noon'}]} as never) as string,/environment/);
  assert.match(stageScene(s,{tension:1,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'x',prosody:'angry'}]} as never) as string,/Unknown prosody/);
  assert.equal(cleanLine('see https://x.y [s220] #tag ok'),'see s220 tag ok');
  assert.equal(cleanLine('a bad word',['bad']),undefined);
  assert.equal(typeof parseProposal('no json'),'string');
  assert.equal((parseProposal('{"tension":3,"intent":"x","ops":[{"op":"music","cue":"drone"}],"synopsis":"So far."}') as Proposal).synopsis,'So far.');
});
test('form: the arc, the day clock and the music by tension',()=>{
  const arc=parseArc(prompt)!;assert.deepEqual(arc,{points:[1,8,3],seconds:120});
  assert.equal(arcTension(arc,0),1);assert.equal(arcTension(arc,60),8);assert.equal(arcTension(arc,500),3);
  assert.deepEqual([0,100,180,260].map(t=>dayPreset(300,t)),['sunrise','sunshine','sunset','night']);
  assert.deepEqual([0,3,5,7,9].map(cueFor),['drone','chorale','pulse','tension','tension']);
  const loud=stageScene(initialState('en'),{tension:0,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'Now.'}]} as Proposal,{prompt:"arc 9>9'60"});
  assert.deepEqual(typeof loud!=='string'&&loud.lines[0].prosody,['urgent'],'the curve, not the model, colours an unmarked line');
  const quiet=stageScene(initialState('en'),{tension:9,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'Hush.'}]} as Proposal,{prompt:"arc 0>0'60"});
  assert.equal(typeof quiet!=='string'&&quiet.lines[0].prosody,undefined,'low tension leaves lines plain');
});
test('x&[prompt] alone compiles to a sounding dawn stage that the director can fill',()=>{
  const score=compile(`!&dpsk\nx&[${prompt}]`);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.ok(score.world);assert.ok(score.events.length>0);
  const region=score.mutations?.find(m=>m.target==='world');assert.ok(region?.agent);assert.equal(region?.directive,prompt);assert.equal(region?.interval,2);
});
test('a marker named inside a comment is not the block',async()=>{
  const commented=`# the marks #&{ x& director … #&} x& director\n${start}`;assert.equal(findBlock(commented),undefined);
  const {source}=await ok(commented,first);assert.ok(source.startsWith('# the marks #&{ x& director'));assert.equal(findBlock(source)!.from,source.indexOf('\n#&{ x& director')+1);
});
test('pace: tight scenes, rare whispers, objects found with their sound, cuts on the lines, the space grows',async()=>{
  const ops=[{op:'enter',name:'gelb'},{op:'enter',name:'rosa',figure:'scheibenfigur01'},{op:'say',name:'gelb',text:'¿Quién cerró?',prosody:'whisper'},{op:'say',name:'rosa',text:'Nadie.',prosody:'whisper'},{op:'object',name:'llave',kind:'cube',at:[6,2],meaning:'la llave de la puerta',sound:'bell'},{op:'find',name:'rosa',object:'llave'}];
  const scene=stageScene(initialState('es'),{tension:3,intent:'',ops} as Proposal);assert.ok(typeof scene!=='string');
  assert.ok(['whisper','murmur'].includes(scene.lines[0].prosody![0]));assert.equal(scene.lines[1].prosody,undefined,'one whisper per scene');
  assert.equal(scene.lines[0].r,1,'plate reverb, close');
  assert.ok(scene.seconds<16,'no padding beyond the action');assert.equal(scene.state.objects![0].found,'rosa');
  let {source}=await ok(start,{tension:3,intent:'',ops} as Proposal);
  const score=compile(source);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);
  assert.ok(score.world!.props.some(p=>p.kind==='cube'&&p.name==='o_llave'&&p.sound));
  const cam=score.world!.camera!.shots,total=cam.reduce((a,s)=>a+s.seconds,0);assert.ok(Math.abs(total-readState(source)!.clock)<.11,'the shot list is the scene');
  assert.ok(Math.abs(score.duration-readState(source)!.clock)<.2,'the loop is the scene');
  for(let i=0;i<4;i++)source=(await ok(source,interlude(readState(source)!))).source;
  assert.match(source,/^ {2}L\[0:F\/90/m);assert.ok(compile(source).world!.rooms.length>1);
});
test('whispers are sometimes murmurs, always in close-up; percussive sounds never start hard',async()=>{
  const texts=Array.from({length:24},(_,i)=>'linea '+i);const kinds=new Set<string>();
  for(const text of texts){const sc=stageScene(initialState('en'),{tension:2,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text,prosody:'whisper'}]} as Proposal);if(typeof sc!=='string')kinds.add(sc.lines[0].prosody![0]);}
  assert.deepEqual([...kinds].sort(),['murmur','whisper']);
  const {source}=await ok(start,{tension:2,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'cerca',prosody:'whisper'}]} as Proposal);
  assert.match(source,/close\[aa\]/);assert.doesNotMatch(source.slice(source.search(/^#&\{/m)),/e0[^0-9]/);
});
test('day N writes a continuous day: an hour can hold the whole day',async()=>{
  const p="a long day; day 3600";const r=await directStep(`x&[${p}]\n`,p,{tension:2,intent:'',ops:[{op:'enter',name:'aa'},{op:'say',name:'aa',text:'Morning.'}]} as Proposal);
  assert.ok('source' in r);assert.match(r.source,/env\[daytime\[0\.0600,0\.06\d\d\]'/);assert.deepEqual(compile(r.source).diagnostics.map(d=>d.message),[]);
});
test('the camera never stands still for two lines',async()=>{
  const ops=[{op:'enter',name:'aa'},{op:'enter',name:'bb'},...[1,2,3,4,5].map(i=>({op:'say',name:i%2?'aa':'bb',text:'one two three four five six seven eight '+i}))];
  const {source}=await ok(start,{tension:3,intent:'',ops} as Proposal);
  const shots=compile(source).world!.camera!.shots;
  for(let i=1;i<shots.length;i++)assert.notEqual(shots[i].kind,shots[i-1].kind,'consecutive shots differ');
  assert.ok(shots.some(s=>s.kind==='track'||s.kind==='orbit'),'there is movement');
});
test('the speech envelope follows the phrase and is normalised',()=>{
  const sr=1000,samples=new Float32Array(sr).map((_,i)=>i<500?0:Math.sin(i));const env=speechEnvelope(samples,sr,100);
  assert.equal(env.length,100);assert.equal(env[0],0);assert.ok(Math.abs(Math.max(...env)-1)<1e-6);
});
test('languages from the prompt: lang en+nb, locale codes and named languages',async()=>{
  const {promptLangs}=await import('../src/agents/director/director');
  assert.deepEqual(promptLangs('mostly English, one figure speaks Norwegian Bokmal; lang en+nb_NO'),['en','nb']);
  assert.deepEqual(promptLangs('three bodies, one speaks Norwegian'),['nb']);
  assert.deepEqual(promptLangs("x; lang es; arc 1>3'10"),['es']);
  const p='a scene; lang en+nb';const r=await directStep(`x&[${p}]\n`,p,{tension:2,intent:'',ops:[{op:'enter',name:'nora',lang:'nb_NO'},{op:'say',name:'nora',text:'Hei.'}]} as Proposal);assert.ok('state' in r);const {state}=r;
  assert.equal(state.lang,'en');assert.equal(state.cast[0].lang,'nb');
  assert.match(directorMessages(p,state)[1].content,/LANGUAGES: en \(narrator and default\), nb/);
});
test('every scene carries a drawn texture that fits it and compiles',async()=>{
  let source=start;
  for(let i=0;i<8;i++){const {source:next}=await ok(source,i?interlude(readState(source)!):first);source=next;
    const score=compile(source);assert.deepEqual(score.diagnostics.map(d=>d.message),[]);assert.ok(score.duration<=readState(source)!.clock+.6+(score.world?.credits?60:0),'credits may extend the tail');}
});
test('director styles: tarkovsky holds long takes, godard jump-cuts, varda travels',async()=>{
  const ops=[{op:'enter',name:'aa'},{op:'enter',name:'bb'},...[1,2,3,4,5].map(i=>({op:'say',name:i%2?'aa':'bb',text:'one two three four five six seven eight nine ten '+i}))];
  const shotsFor=async(style:string)=>{const p=`two figures; @${style}`;const r=await directStep(`x&[${p}]\n`,p,{tension:3,intent:'',ops} as Proposal);assert.ok('source' in r);
    assert.deepEqual(compile(r.source).diagnostics.map(d=>d.message),[]);return compile(r.source).world!.camera!.shots;};
  const t=await shotsFor('tarkovski'),g=await shotsFor('godard'),v=await shotsFor('vardas');
  assert.ok(t.length<=2,`long takes: ${t.length}`);assert.ok(g.length>t.length*4,`jump cuts: ${g.length}`);
  assert.ok(g.every(s=>['close','side','low','top'].includes(s.kind)),'godard frames, it does not travel');
  assert.ok(v.some(s=>s.kind==='track'||s.kind==='follow'),'varda travels');
});
