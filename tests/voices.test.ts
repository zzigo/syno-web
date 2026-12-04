import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {lyricKey,lyricVoiceTag,parseVoice,prosodyShape,resolveVoice} from '../src/core/voices';
import {voiceKey} from '../src/audio/lyric-cache';
const lyrics=(source:string)=>compile(source).events.filter(e=>e.lyrics).map(e=>e.lyrics!);
test('the default English voice leaves lyric events and cache keys as before',async()=>{
  const [l]=lyrics('l[I am the figure.]');
  assert.deepEqual(l,{text:'I am the figure.',vocoder:false});
  assert.equal(lyricKey(l),'I am the figure.');
  assert.equal(await voiceKey('x'),await voiceKey('x',{voice:'af_heart',lang:'en'}));
  assert.notEqual(await voiceKey('x'),await voiceKey('x',{voice:'af_heart',lang:'es'}));
});
test('!lang and !voice set the score defaults; a voice alone speaks its own language',()=>{
  assert.deepEqual(lyrics('!lang es\nl[Hola.]')[0],{text:'Hola.',vocoder:false,voice:'ef_dora',lang:'es'});
  assert.deepEqual(lyrics('!voice=alex\nl[Hola.]')[0],{text:'Hola.',vocoder:false,voice:'em_alex',lang:'es'});
  assert.deepEqual(lyrics('!lang de\nl[Ich bin die Kunstfigur.]')[0],{text:'Ich bin die Kunstfigur.',vocoder:false,voice:'em_alex',lang:'de'});
  assert.deepEqual(lyrics('!lang pt !voice dora\nl[Olá.]')[0],{text:'Olá.',vocoder:false,voice:'pf_dora',lang:'pt'});
});
test('a leading @tag sets the voice or language of one phrase and is not spoken',()=>{
  const [a,b,c,d]=lyrics("!lang es\nl[@alex Hola.]'2 l[@heart:en I am.]'2 l[@:fr Je suis.]'2 l_[Fin.]'2");
  assert.deepEqual([a.voice,a.lang,a.text],['em_alex','es','Hola.']);
  assert.deepEqual(b,{text:'I am.',vocoder:false});assert.equal(lyricKey(b),'I am.');
  assert.deepEqual([c.voice,c.lang,c.text],['ff_siwis','fr','Je suis.']);
  assert.deepEqual([d.voice,d.lang,d.captions],['ef_dora','es',true]);
  assert.notEqual(lyricKey(a),lyricKey({...a,voice:'em_santa'}));
});
test('a score language is kept by a tagged voice from another language',()=>{
  assert.deepEqual(resolveVoice({lang:'de'},{voice:'af_bella'}),{voice:'af_bella',lang:'de'});
  assert.deepEqual(resolveVoice({voice:'af_heart'},{lang:'fr'}),{voice:'ff_siwis',lang:'fr'});
  assert.equal(parseVoice('santa','es'),'em_santa');assert.equal(parseVoice('santa'),'am_santa');
  assert.equal(lyricVoiceTag('@nobody hi')?.error?.startsWith('Unknown voice'),true);
});
test('unknown languages and voices are reported',()=>{
  const message=(source:string)=>compile(source).diagnostics.map(d=>d.message).join(' ');
  assert.match(message('!lang xx\nl[a]'),/Unknown language/);
  assert.match(message('!voice nobody\nl[a]'),/Unknown voice/);
  assert.match(message('l[@:xx hi]'),/Unknown voice language/);
});
test('prosody marks: one delivery and one emotion per phrase, !mood as the default',()=>{
  const [a,b,c]=lyrics("l[@/whisper Come closer.]'2 l[@alex:es/shout/urgent ¡Ahora!]'2 !mood sad\nl[It is late.]'2");
  assert.deepEqual(a,{text:'Come closer.',vocoder:false,prosody:['whisper']});
  assert.deepEqual([b.voice,b.lang,b.prosody,b.text],['em_alex','es',['shout','urgent'],'¡Ahora!']);
  assert.deepEqual(c.prosody,['sad']);
  const message=(source:string)=>compile(source).diagnostics.map(d=>d.message).join(' ');
  assert.match(message('l[@/whisper/shout a]'),/exclude/);
  assert.match(message('l[@/angry a]'),/Unknown prosody/);
  assert.match(message('l[@/sad/calm a]'),/One emotion/);
});
test('prosody shapes combine and a changed speed renders a new phrase',()=>{
  const shape=prosodyShape(['shout','sad']);
  assert.equal(shape.speed,Math.round(1.1*.78*1000)/1000);assert.equal(shape.pitch,0);assert.equal(shape.drive,1);assert.equal(shape.lowpass,3200);
  assert.equal(lyricKey({text:'a'}),'a');
  assert.notEqual(lyricKey({text:'a',prosody:['sad']}),'a');
  assert.equal(lyricKey({text:'a',prosody:['cold']}),'a');
});
test('!tts say marks later lyrics for the system voice and keys them apart',()=>{
  const [a,b,c]=lyrics("l[one.]'1 !tts say\nl[@:es dos.]'1 !tts kokoro\nl[three.]'1");
  assert.deepEqual(a,{text:'one.',vocoder:false});
  assert.equal(b.tts,'say');assert.equal(lyricKey(b),'say|ef_dora|es|dos.');
  assert.equal(c.tts,undefined);
  assert.match(compile('!tts espeak\nl[a]').diagnostics[0].message,/!tts say/);
});
test('the system voice WAV (32-bit float) parses to samples',async()=>{
  const {parseFloatWav}=await import('../src/audio/lyric-speech');
  const samples=new Float32Array([0,.5,-.5,.25]),buffer=new ArrayBuffer(44+samples.byteLength),view=new DataView(buffer);
  const put=(at:number,text:string)=>[...text].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));
  put(0,'RIFF');view.setUint32(4,36+samples.byteLength,true);put(8,'WAVE');put(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,3,true);view.setUint16(22,1,true);view.setUint32(24,24000,true);view.setUint32(28,96000,true);view.setUint16(32,4,true);view.setUint16(34,32,true);
  put(36,'data');view.setUint32(40,samples.byteLength,true);new Float32Array(buffer,44).set(samples);
  const pcm=parseFloatWav(buffer);assert.equal(pcm.sampleRate,24000);assert.deepEqual([...pcm.samples],[0,.5,-.5,.25]);
});
test('!tts, !lang, !voice and !mood highlight as messages with their value as a name',async()=>{
  const {syntaxSpans}=await import('../src/editor/syntax');
  for(const source of ['!tts=say','!lang es','!voice = dora','!mood whisper/sad']){
    const spans=syntaxSpans(source),valueAt=source.search(/[a-z][a-z/]*$/);
    assert.ok(spans.some(s=>s.from===0&&/message/.test(s.cls)),source+' message');
    assert.ok(spans.some(s=>s.from===valueAt&&/name/.test(s.cls)&&s.to===source.length),source+' value');
  }
  assert.match(compile('!tts=sam\nl[a]').diagnostics[0].message,/Unknown speech engine 'sam'/);
  assert.equal(compile('!tts=system\nl[a]').events[0].lyrics!.tts,'say');
});
