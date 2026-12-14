// SPDX-License-Identifier: 0BSD
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {withBrowser} from './browser.mjs';
const args=process.argv.slice(2),value=name=>{const at=args.indexOf(name);if(at<0)return undefined;const result=args[at+1];if(!result||result.startsWith('--'))throw Error(`${name} needs a value.`);return result;};
if(args.includes('--help')||!args.length){console.log(`syNo offline fulldome exporter\n\n npm run fulldome -- --score /path/pilot.syn --out /path/new-render --size 4096 --preview\n\n --size 4096       square PNG resolution (2048 quick check; 512 development)\n --fps 30          constant integer frame rate\n --master 0.6      common audio gain, 0–1\n --diagnostic      orientation grid, channel labels and sync marks for channel-check.syn\n --preview         also encode a 2048-square H.264 / stereo AAC review MP4 (requires ffmpeg)\n\nThe output directory must not exist. Frames start at zero; time = frame/fps.\nSeven WAVs: one extensible 5.1 and six classic mono PCM24/48 kHz.\nNo automatic external app export, room calibration, commit or deployment.\nSYNO_CHROME overrides the installed Chrome executable.`);process.exit(0);}
const known=new Set(['--score','--out','--size','--fps','--master','--diagnostic','--preview']);for(let i=0;i<args.length;i++){if(!known.has(args[i]))throw Error(`Unknown argument ${args[i]}`);if(!['--preview','--diagnostic'].includes(args[i]))i++;}
const scorePath=value('--score'),outArg=value('--out');if(!scorePath||!outArg)throw Error('--score and --out are required.');
const source=await readFile(resolve(scorePath),'utf8'),out=resolve(outArg);
const options={size:Number(value('--size')??4096),fps:Number(value('--fps')??30),master:Number(value('--master')??.6),diagnostic:args.includes('--diagnostic')};
await mkdir(dirname(out),{recursive:true});await mkdir(out);await mkdir(join(out,'frames'));await mkdir(join(out,'audio'));
await writeFile(join(out,'score.syn'),source);
let manifest={status:'rendering',sourceFile:resolve(scorePath),options,frames:[]};
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2));
const hash=data=>createHash('sha256').update(data).digest('hex');
try{
 await withBrowser(async({evaluate,audioBytes,frameBytes,errors})=>{
  const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},${JSON.stringify(options)})`);manifest={...manifest,...meta};
  console.log(`Rendering ${meta.duration}s, ${meta.frames} frames at ${meta.width} × ${meta.height} / ${meta.fps} fps`);
  const audioMeta=await evaluate('synoDome.audio()');manifest={...manifest,...audioMeta};
  manifest.audioFiles=[];
  for(let index=-1;index<6;index++){
   const data=await audioBytes(index),name=index===-1?'mix-5.1.wav':`${['L','R','C','LFE','Ls','Rs'][index]}.wav`;
   await writeFile(join(out,'audio',name),data);manifest.audioFiles.push({file:`audio/${name}`,bytes:data.length,sha256:hash(data)});
  }
  // meta.frames is a count; the manifest frame entries are a separate ordered list.
  const frameCount=audioMeta.frames??meta.frames;manifest.frameCount=frameCount;manifest.frames=[];
  for(let frame=0;frame<frameCount;frame++){
   const data=await frameBytes(frame),file=`frames/dome_${String(frame).padStart(6,'0')}.png`;
   await writeFile(join(out,file),data);manifest.frames.push({file,sha256:hash(data)});
   if(frame%30===0||frame===frameCount-1)console.log(`Frames ${frame+1}/${frameCount}`);
  }
  if(errors.length)throw Error(errors.join('\n'));
 });
 if(args.includes('--preview')){
  const command=['-hide_banner','-loglevel','error','-n','-framerate',String(options.fps),'-start_number','0','-i',join(out,'frames/dome_%06d.png'),'-i',join(out,'audio/mix-5.1.wav'),'-map','0:v','-map','1:a','-vf','scale=2048:2048:flags=lanczos','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-ac','2','-b:a','320k','-movflags','+faststart',join(out,'preview.mp4')];
  await new Promise((resolve,reject)=>{const process=spawn('ffmpeg',command,{stdio:['ignore','inherit','inherit']});process.once('error',reject);process.once('exit',code=>code===0?resolve():reject(Error(`ffmpeg exited ${code}`)));});
  const data=await readFile(join(out,'preview.mp4'));manifest.preview={file:'preview.mp4',bytes:data.length,sha256:hash(data),audio:'stereo downmix for review only'};
 }
 manifest.status='complete';manifest.compatibility={auditionOrLogicExport:'pending manual export',physicalPlayback:'pending venue test',colourAndLevels:'pending venue confirmation'};
 await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2));
 console.log(`Complete: ${out}`);
}catch(error){manifest.status='failed';manifest.error=String(error);await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2));throw error;}
