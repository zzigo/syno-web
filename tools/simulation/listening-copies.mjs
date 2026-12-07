// SPDX-License-Identifier: 0BSD
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const output=new URL('../../output/simulation-review/',import.meta.url),listening=new URL('listening/',output);
await mkdir(listening,{recursive:true});
const before=JSON.parse(await readFile(new URL('before-verification.json',output),'utf8'));
const after=JSON.parse(await readFile(new URL('after-verification.json',output),'utf8'));
const manifest=[];
for(const result of after.results){
 const previous=before.results.find(r=>r.file===result.file),gain=.8/Math.max(result.peak,previous?.peak??0);
 const name=result.file.replace(/\.syn$/,'')+(previous?'-before-after.wav':'-listening.wav');
 const args=['-v','error','-y'];
 if(previous){
  args.push('-i',fileURLToPath(new URL(previous.audio,output)),'-i',fileURLToPath(new URL(result.audio,output)),
   '-filter_complex',`[0:a]apad=pad_dur=0.75[first];[first][1:a]concat=n=2:v=0:a=1,volume=${gain}[out]`,'-map','[out]');
 }else args.push('-i',fileURLToPath(new URL(result.audio,output)),'-af',`volume=${gain}`);
 args.push('-c:a','pcm_s24le',fileURLToPath(new URL(name,listening)));execFileSync('ffmpeg',args);
 manifest.push({file:result.file,audio:name,gain,order:previous?['original','0.75 s silence','revised']:result.sections.map(s=>s.name),sectionStarts:previous?undefined:result.sections,revisedStartsAt:previous?previous.renderedDuration+.75:undefined});
}
await writeFile(new URL('manifest.json',listening),JSON.stringify({processing:'One common linear gain per comparison pair. Raw engine exports remain in the parent directory.',comparisons:manifest},null,2));
console.log(fileURLToPath(listening));
