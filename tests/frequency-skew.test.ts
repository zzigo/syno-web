import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {AudioEngine} from '../src/audio/engine';

test('S applies one multiplier around 1 to the whole graph',()=>{
  const r=compile("skew=[0:-.5 1:.04 2:.08 3:.01 5:.03]\ns1000:[s2618i2 s1618i1]%.016[skew]'12");
  assert.deepEqual(r.diagnostics,[]);
  const skew=r.events[0].skew!;
  assert.equal(+skew.start.toFixed(3),0.992);
  assert.equal(+skew.end.toFixed(5),1.00048);
  assert.equal(skew.duration,12);
  assert.equal(skew.points!.length,5);
});

test('a legacy cascade becomes one FM graph when a skew is present',()=>{
  const r=compile("s440:s100i2%.01'2");
  assert.deepEqual(r.diagnostics,[]);
  const e=r.events[0];
  assert.equal(e.fmModulators!.length,1);
  assert.equal(e.fmModulators![0].freq.start,100);
  assert.equal(e.fmModulators![0].index.start,2);
  assert.equal(+e.skew!.start.toFixed(3),1.01);
});

test('skew is not carrier-only modulation: it is a graph frequency transform',()=>{
  const r=compile("skew=[0:0 1:.1]\ns1000:[s2000i1 s3000i1]%.016[skew]'4");
  const e=r.events[0];
  // all nominal frequencies stay independent and the multiplier is separate from FM index
  assert.deepEqual(e.fmModulators!.map(op=>op.freq.start),[2000,3000]);
  assert.equal(+e.skew!.start.toFixed(3),1);
  assert.ok(Math.abs(e.skew!.end-1.0016)<1e-9);
});

test('skew rejects noise and out-of-range multipliers',()=>{
  assert.match(compile("n2%.5'1").diagnostics[0].message,/tonal/);
  assert.match(compile("s440%2'1").diagnostics[0].message,/between -1 and 1/);
});

class Context {
  currentTime=0;sampleRate=48000;destination={};nodes:any[]=[];sources:any[]=[];constantSources:any[]=[];
  param(){return {value:0,calls:[] as {kind:string;value:number;time:number}[],setValueAtTime(value:number,time:number){this.calls.push({kind:'set',value,time});},linearRampToValueAtTime(value:number,time:number){this.calls.push({kind:'linear',value,time});},exponentialRampToValueAtTime(value:number,time:number){this.calls.push({kind:'exp',value,time});},setTargetAtTime(){},cancelScheduledValues(){},cancelAndHoldAtTime(){}};}
  node(extra:any={}){const n={connections:[] as unknown[],disconnected:false,connect(target:unknown){this.connections.push(target);return target;},disconnect(){this.disconnected=true;},...extra};this.nodes.push(n);return n;}
  createPeriodicWave(real:Float32Array,imag:Float32Array){return {real:Array.from(real),imag:Array.from(imag)};}
  createGain(){return this.node({gain:this.param()});}createStereoPanner(){return this.node({pan:this.param()});}
  createDynamicsCompressor(){return this.node({threshold:this.param(),knee:this.param(),ratio:this.param()});}
  createAnalyser(){return this.node({fftSize:256});}createChannelSplitter(){return this.node();}createChannelMerger(){return this.node();}
  createConvolver(){return this.node({buffer:null});}
  createDelay(maximum=1){return this.node({delayTime:this.param(),maximum});}createBiquadFilter(){return this.node({frequency:this.param(),Q:this.param()});}createWaveShaper(){return this.node();}
  createBuffer(channels:number,length:number){const data=Array.from({length:channels},()=>new Float32Array(length));return {getChannelData:(c:number)=>data[c]};}
  source(extra:any={}){const n=this.node({startAt:0,stopAt:0,start(t:number){this.startAt=t;},stop(t:number){this.stopAt=t;},...extra});this.sources.push(n);return n;}
  createBufferSource(){return this.source({playbackRate:this.param()});}
  createOscillator(){const osc=this.source({frequency:this.param()});osc.setPeriodicWave=(wave:unknown)=>osc.periodicWave=wave;return osc;}
  createConstantSource(){const source=this.source({offset:this.param()});this.constantSources.push(source);return source;}
  async resume(){}
}
async function withEngine(source:string,run:(engine:AudioEngine,ctx:Context)=>void){
  const original=globalThis.AudioContext;globalThis.AudioContext=Context as unknown as typeof AudioContext;
  const engine=new AudioEngine();
  try{await engine.start(compile(source));await run(engine,engine.context as unknown as Context);}finally{engine.stop();globalThis.AudioContext=original;}
}

test('the engine routes carrier and both modulators through one skew signal',async()=>withEngine("skew=[0:-.5 1:.04]\ns1000:[s1618i2 s2618i1]%.016[skew]'2",(_engine,ctx)=>{
  assert.equal(ctx.sources.filter((source:any)=>'frequency' in source).length,3,'carrier + two parallel modulators');
  assert.equal(ctx.constantSources.length,4,'one skew source + one nominal frequency per oscillator');
  assert.ok(ctx.sources.filter((source:any)=>'frequency' in source).every(osc=>osc.frequency.calls.length===0),'frequencies are multiplied, not set directly');
  const skewSource=ctx.constantSources.find(source=>source.offset.calls.some((call:any)=>Math.abs(call.value+0.008)<1e-9));
  assert.ok(skewSource,'%.016 × F(-0.5) gives a −0.008 delta');
  assert.equal(skewSource.connections.length,3,'the shared skew reaches every frequency multiplier');
  const depths=ctx.nodes.filter(node=>node.gain?.calls?.some((call:any)=>Math.abs(call.value-3236)<1e-6||Math.abs(call.value-2618)<1e-6));
  assert.equal(depths.length,2,'index × modulator frequency for each operator');
}));

test('without skew the direct frequency path is exactly the old one',async()=>withEngine("s1000:[s1618i2 s2618i1]'2",(_engine,ctx)=>{
  assert.equal(ctx.sources.filter((source:any)=>'frequency' in source).length,3);
  assert.equal(ctx.constantSources.length,0);
  assert.ok(ctx.sources.filter((source:any)=>'frequency' in source).every(osc=>osc.frequency.calls.some((call:any)=>call.value>0)));
}));
