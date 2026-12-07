// SPDX-License-Identifier: 0BSD
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../../output/simulation-review/',import.meta.url),output=new URL('listening/',root);
const report=JSON.parse(await readFile(new URL('after-verification.json',root),'utf8'));
const manifest=JSON.parse(await readFile(new URL('manifest.json',output),'utf8'));
const numbers=process.argv.slice(2).length?process.argv.slice(2):['07','08','09','10','11'];
const items=numbers.map(number=>{
 const result=report.results.find(r=>r.file.startsWith(number+'-'));
 if(!result)throw Error(`Missing simulation ${number}`);
 const audio=manifest.comparisons.find(r=>r.file===result.file);
 return {result,audio};
});
let time=0;const timeline=[],args=['-v','error','-y'];
for(const {result,audio} of items){
 args.push('-i',fileURLToPath(new URL(audio.audio,output)));
 timeline.push({file:result.file,start:time,duration:result.renderedDuration,sections:result.sections.map(s=>({name:s.name,t:time+s.t}))});
 time+=result.renderedDuration+.6;
}
const pads=items.map((_,i)=>`[${i}:a]apad=pad_dur=${i===items.length-1?0:.6}[a${i}]`).join(';');
const mix=items.map((_,i)=>`[a${i}]`).join('')+`concat=n=${items.length}:v=0:a=1[out]`;
const name='procedural-five-listening.wav';
args.push('-filter_complex',pads+';'+mix,'-map','[out]','-c:a','pcm_s24le',fileURLToPath(new URL(name,output)));execFileSync('ffmpeg',args);
await writeFile(new URL('procedural-five-timeline.json',output),JSON.stringify({audio:name,processing:'One peak-based gain per complete study, shared by its two sections; 0.6-second separators between studies.',timeline},null,2));
console.log(JSON.stringify(timeline,null,2));
