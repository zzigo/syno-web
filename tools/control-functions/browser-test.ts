import {compile} from '../../src/core/parser';
import {AudioEngine} from '../../src/audio/engine';
const report=document.querySelector('#result')!;
const assert=(condition:unknown,message:string)=>{if(!condition)throw Error(message);};
const energy=(data:Float32Array,from=0,to=data.length)=>{let power=0;for(let i=from;i<to;i++){assert(Number.isFinite(data[i]),'Nonfinite audio sample');power+=data[i]**2;}return Math.sqrt(power/(to-from));};
const render=async(source:string)=>{const score=compile(source);assert(!score.diagnostics.length,JSON.stringify(score.diagnostics));return (await new AudioEngine().render(score,false,.6)).buffer;};
document.querySelector<HTMLButtonElement>('#run')!.onclick=async()=>{
 try{
  report.textContent='Rendering controls through OfflineAudioContext…';
  const pan=await render("s220v[=.4sin(pi*$u)]p[=2*$u-1]e0'1");
  const left=pan.getChannelData(0),right=pan.getChannelData(1),rate=pan.sampleRate;
  const startLeft=energy(left,rate*.05,rate*.3),startRight=energy(right,rate*.05,rate*.3),endLeft=energy(left,rate*.7,rate*.95),endRight=energy(right,rate*.7,rate*.95);
  assert(startLeft>startRight*1.5&&endRight>endLeft*1.5,'Continuous pan curve did not reach the audio graph');
  const silence=await render("(s220v.4'.1~?[1])4");assert(energy(silence.getChannelData(0))===0,'Probability-one silence leaked audio');
  const correlated="accent=[=?]\n(n2v[=.1+.3accent]f[=2+5accent]p[=2accent-1]e1354'.2)6";
  const noise=await render(correlated),repeat=await render(correlated);let maxDifference=0;
  for(let ch=0;ch<2;ch++){const a=noise.getChannelData(ch),b=repeat.getChannelData(ch);for(let i=0;i<a.length;i++)maxDifference=Math.max(maxDifference,Math.abs(a[i]-b[i]));}
  assert(energy(noise.getChannelData(0))>1e-5,'Correlated noise is silent');assert(maxDifference<1e-5,'Same seeded controls rendered differently');
  const fm=await render("(t[=165+20sin($n)]:s41.25i[=1+2sin(pi*$u)]v[=.2sin(pi*$u)]e0'.3)4");assert(energy(fm.getChannelData(0))>1e-5,'FM control curves are silent');
  const feedback=await render("{n1v.02e0'.02}d[=.02+.002sin($u*pi)]g[=.7+.1sin($u*pi)]f5v.4'1");assert(energy(feedback.getChannelData(0))>0,'Feedback controls are silent');
  const result={pass:true,continuousPan:{startLeft,startRight,endLeft,endRight},silence:0,correlatedRms:energy(noise.getChannelData(0)),repeatMaxDifference:maxDifference,fmRms:energy(fm.getChannelData(0)),feedbackRms:energy(feedback.getChannelData(0))};
  report.textContent=JSON.stringify(result,null,2);await fetch('/result',{method:'POST',body:JSON.stringify(result,null,2)});
 }catch(error){report.textContent=error instanceof Error?error.stack??error.message:String(error);await fetch('/result',{method:'POST',body:JSON.stringify({pass:false,error:String(error)})});}
};
