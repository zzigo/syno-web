import {visualControlRanges} from '../visuals/control-ranges';
import {hydraSceneRanges} from './hydra-scenes';
import {visualRanges} from '../visuals/visual-ranges';
import {chordRanges,chordTokens} from './chords';
import {worldRanges} from '../packages/world/ranges';
import {lyricRanges} from './lyrics';
import {quiltRanges} from './quilt';
import type{CompiledScore}from'./types';
export interface ContextCommand{from:number;to:number;token:string;name:string;section:string}
const names:Record<string,[string,string]>={
 z:['Pulse modulation voice · z[rates]','Pulse modulation · z · pulses and carrier'],j:['z jump · Hz per pulse','Pulse modulation · j · the jump'],y:['z memory · leaky integrator, y.4 or y~1000','Pulse modulation · y · the memory'], s:['Sine oscillator','Sound atoms'],t:['Triangle oscillator','Sound atoms'],a:['Sawtooth oscillator','Sound atoms'],q:['Square oscillator','Sound atoms'],n:['Noise generator','Sound atoms'],'?':['Mutable timbre / pitch','Mutable timbre · ?'],
 w:['Voice / vocoder blend','Lyrics · l[text] · voice and vocoder'],v:['Intensity contour','Intensity contours'],p:['Stereo panning','Continuous controls'],e:['Attack–decay–sustain–release','Envelope · e0153'],f:['Low-pass filter','Filter, chopper, reverb'],r:['Reverberation','Filter, chopper, reverb'],h:['Chopper','Chopper · visual gate'],d:['Delay','Common delay · d3'],i:['FM modulation index','FM'],o:['Frequency','Continuous controls'],g:['Feedback return gain','Feedback · closed circuit'],x:['Stereo cross-feedback','Two-band feedback'],b:['Band-pass frequencies','Two-band feedback'],k:['Saturation drive','Two-band feedback'],
 G:['Phyllotaxis growth','Growth shorthand · G A S H R K · N U D'],A:['Apomixis growth','Growth shorthand · G A S H R K · N U D'],S:['Stolon growth','Growth shorthand · G A S H R K · N U D'],H:['Apical dominance','Growth shorthand · G A S H R K · N U D'],R:['Tropism growth','Growth shorthand · G A S H R K · N U D'],K:['Space colonisation','Growth shorthand · G A S H R K · N U D'],N:['Growth generations','Control tables · growth N U D · compact digits'],U:['Growth mutation','Control tables · growth N U D · compact digits'],D:['Growth spread','Control tables · growth N U D · compact digits'],L:['Lindenmayer rewriting','L-system · rewriting'],F:['Gradual phase','Future and F · gradual phase of a named phrase']
};
/** A lexical command survives incomplete drafts; targets are exact trusted Help section titles. */
export function contextCommandAt(source:string,cursor:number,score?:CompiledScore):ContextCommand|undefined{
 cursor=Math.max(0,Math.min(source.length,cursor));
 const scene=hydraSceneRanges(source).find(r=>r.duration&&cursor>=r.from&&cursor<=r.to);if(scene)return {...scene,token:source.slice(scene.from,scene.to),name:'Hydra scene · duration, clocks and memory',section:'Hydra scenes · duration · $e $u · memory'};
 const quilt=quiltRanges(source).find(r=>cursor>=r.from&&cursor<=r.to);if(quilt&&visualRanges(source).some(r=>quilt.from>r.from&&quilt.to<=r.to))return {...quilt,token:source.slice(quilt.from,quilt.to),name:'Quilt shader · q[]',section:'Quilt shader · q[] · $ signals'};
 const visual=visualRanges(source).find(r=>cursor>=r.from&&cursor<r.to);if(visual){const formula=visualControlRanges(source,visual).find(r=>cursor>=r.from&&cursor<r.to);if(formula&&/\$(?:x|y|z|gen|born|energy|kin)\b/.test(source.slice(formula.from,formula.to)))return {...formula,token:source.slice(formula.from,formula.to),name:'Growth visual node control',section:'Growth visuals · shared node excitations'};if(formula)return {...formula,token:source.slice(formula.from,formula.to),name:'Visual temporal control · $t $e $u',section:'Visual functions · [=] · clocks and paths'};const composition=/\)[KDOW]/.test(source.slice(visual.from,visual.to))||/(?:^|[\s[(;])(?:\d+(?:\.\d*)?|\.\d+)?[KDOW](?:[-.0-9>]*\s*)?\(/.test(source.slice(visual.from,visual.to));if(composition&&/\)W|(?:^|[\s[(;])(?:\d+(?:\.\d*)?|\.\d+)?W/.test(source.slice(visual.from,visual.to)))return {...visual,token:source.slice(visual.from,visual.to),name:'Visual displacement · W · v[]',section:'Native visual displacement · W · coordinate fields'};if(composition)return {...visual,token:source.slice(visual.from,visual.to),name:'Visual composition · masks, difference and opacity · v[]',section:'Native visual composition · K D O · masks and layers'};const geometry=/(?:^|[\s[(;])(?:\d+(?:\.\d*)?|\.\d+)?(?:[SMR]\s*[-.0-9]|[pb]\s*[.0-9])/.test(source.slice(visual.from,visual.to));return {...visual,token:source.slice(visual.from,visual.to),name:geometry?'Visual geometry · S M R · v[]':'Visual field · spatial phase modulation · v[]',section:geometry?'Native visual geometry · S M R · marks and flash-lag':'Native visual fields · v[] · spatial phase modulation'};}
 const world=worldRanges(source).find(r=>cursor>=r.from&&cursor<r.to);if(world)return {...world,token:source.slice(world.from,world.to),name:'WORLD spatial · x[]',section:'WORLD · x[] spatial material'};
 const chords=chordRanges(source),token=chordTokens(source).find(t=>cursor>=t.from&&cursor<=t.to);if(token){const text=source.slice(token.from,token.to);return {...token,token:text,name:token.selector?'Chord list · pad by default':'Chord · '+text,section:token.selector?'Chords · c inside lists · pad default · noise resonators':/[?+]/.test(text)?'Random chords · ?/? · ?+? · chord unions':'Chords · c inside lists · pad default · noise resonators'};}
 const literals=lyricRanges(source);const literal=literals.find(r=>cursor>=r.from&&cursor<r.to);if(literal){if(literal.kind==='directive')return {...literal,token:source.slice(literal.from,literal.to),name:'Agent directive · &[…]',section:'Autocode · local suffix G and agentic &G'};if(literal.kind==='quilt')return {...literal,token:source.slice(literal.from,literal.to),name:'Quilt shader · q[]',section:'Quilt shader · q[] · $ signals'};return {...literal,token:source.slice(literal.from,literal.to),name:literal.kind==='hydra'?'Hydra visual · h[]':source[literal.from]==='!'?'Piece title':'Lyrics / voice',section:literal.kind==='hydra'?'Hydra · h[] visual material · $ signals · !vh':source[literal.from]==='!'?'Piece title · named sections · transport':'Lyrics · l[text] · voice and vocoder'};}
 const lineFrom=source.lastIndexOf('\n',Math.max(0,cursor-1))+1,lineTo=source.indexOf('\n',cursor),line=source.slice(lineFrom,lineTo<0?undefined:lineTo),comment=[...line.matchAll(/#/g)].find(m=>![...literals,...chords].some(r=>lineFrom+m.index!>=r.from&&lineFrom+m.index!<r.to))?.index??-1;
 if(comment>=0&&cursor>=lineFrom+comment)return;
 for(const formula of source.matchAll(/\[=/g)){
  let end=formula.index!+2,depth=1;for(;end<source.length&&depth;end++){if(source[end]==='[')depth++;if(source[end]===']')depth--;}
  if(cursor<formula.index!+2||cursor>=end)continue;
  const before=source.slice(formula.index!+2,cursor),prefix=before.match(/[a-z_]+$/)?.[0]??'',word=source.slice(cursor-prefix.length).match(/^[a-z_]+/)?.[0]??'';
  const lesson=word==='abs'||source[cursor]==='|'||source[cursor-1]==='|'?'04 · Math and limits':word==='lag'?'05 · Lag':['lp','hp','f','fh'].includes(word)?'06 · Filters':word==='follow'?'07 · Amplitude follower':['edge','decay','e'].includes(word)?'08 · Edges and decay':word==='hold'?'09 · Sample and hold':['since','interval'].includes(word)?'10 · Waiting time':'02 · Arithmetic and scaling';
  return {from:formula.index!,to:end,token:source.slice(formula.index!,end),name:'Signal formula · arithmetic and sample processing',section:'Signals '+lesson};
 }

 const end=comment<0?lineFrom+line.length:lineFrom+comment;
 const make=(from:number,to:number,name:string,section:string):ContextCommand=>({from,to,token:source.slice(from,to),name,section});
 const hit=(from:number,to:number)=>cursor>=from&&(cursor<to||cursor===to&&(cursor===end||/\s/.test(source[cursor]??'')));
 const bracket=(at:number)=>{let depth=0;do{const c=source[at++];if(c==='[')depth++;if(c===']')depth--;}while(at<end&&depth>0);return at;};
 const valueEnd=(at:number)=>{while(at<end){if(source[at]==='['){at=bracket(at);continue;}if(/[?\d.<>^+\-/,*]/.test(source[at])){at++;continue;}break;}return at;};
 for(let at=lineFrom;at<end;){
  if(/\s/.test(source[at])){at++;continue;}const from=at,c=source[at],rest=source.slice(at,end);let name='',section='';
  const message=rest.match(/^!(?:f(?:[nb])?[\d./]+:\d+\s+[a-z_]+\s+-?\d+|[a-z]+(?:-?[\d.]+)?)/);
  const preset=rest.match(/^!?spk(?:\d+(?:\.\d+){0,2}|[A-Z]{3})(?=\s|$|[)}])/);
  if(preset){at+=preset[0].length;name='Speaker preset';section='Speaker presets · spk8 · spk5.1 · spk7.1.4';}
  else if(message){at+=message[0].length;const command=message[0].match(/^![a-z]+/)![0];
   if(command==='!vplot'||command==='!spk'||command==='!speakers'||command==='!room'||command==='!r'){while(/\s/.test(source[at]??''))at++;if(source[at]==='[')at=bracket(at);}
   [name,section]=command==='!vsystems'?['Hybrid systems · regimes and genealogy','Systems view · !vsystems']:command==='!vplot'?['Signal plot · live formulas and waveforms','Signals 01 · Time and plot']:command==='!xcanvasmode'||command==='!xthreemode'?['WORLD renderer','WORLD · x[] spatial material']:command==='!spk'||command==='!speakers'||command==='!room'||command==='!r'?['Speaker layout / spatial view','Spatial output · raw speakers · !spk · !vs']:command==='!b'?['Tempo · beats per minute','Sequences · totals, cells, groups and arps']:command==='!tts'?['Speech engine for later lyrics','Voices and languages · !lang · !voice · l[@voice]']:command==='!mood'?['Prosody of later lyrics','Prosody · l[@/whisper …] · !mood']:command==='!lang'||command==='!voice'?[command==='!lang'?'Language of later lyrics':'Voice of later lyrics','Voices and languages · !lang · !voice · l[@voice]']:command==='!f'?['Future phrase rotation','Future and F · gradual phase of a named phrase']:command==='!i'?['Input channel trim','Input · i, channel trim, mic and effects']:(command.startsWith('!v')||command==='!st'||command==='!stocky')?['Visual mode','Visual messages']:[{'!sc':'Continuous sequence','!sa':'Articulated default (deprecated no-op)','!sx':'Spatial sequence'}[command]??'Message','Sequences · totals, cells, groups and arps'];
  }else if(c===':'&&/^:(?:[nb](?=\d|\.\d)|\d|\.\d)/.test(rest)&&/(?:'arp[^\s:]*|\])\s*$/.test(source.slice(lineFrom,from))){
   at++;if(/[nb]/.test(source[at]??''))at++;at=valueEnd(at);while(/[nb]/.test(source[at]??'')&&/[<>]/.test(source[at-1]??''))at=valueEnd(at+1);name='Duration / musical figure';section='Time · duration, onset and pulse';
  }else if(c==='@'){
   // Keep the target alphabet in step with MAP_TARGETS in parser.ts.
   const map=rest.match(/^@[pofvrhdigmwjt_]{3}(?:>[pofvrhdigmwjt_]{3}(?:,[\d.]+){0,2})?(?:\/(?:born|dfs|bfs|nnb))?/);
   if(map){at+=map[0].length;name='XYZ parameter routing';section='Compact growth · XYZ routing';}
   else {const binding=rest.match(/^@[A-Z]+=[a-z_]+[\d.,-]*/);at+=binding?.[0].length??1;name='L-system symbol binding';section='L-system · rewriting';}
  }else if(c==='l'&&/^l_?\[/.test(source.slice(at))){at=bracket(at+(source[at+1]==='_'?2:1));name='Lyrics / voice';section='Lyrics · l[text] · voice and vocoder';
  }else if(c==='u'&&/^u(?:[A-Z]|\d|\[)/.test(rest)){
   at++;at=source[at]==='['?bracket(at):at+(source.slice(at,end).match(/^(?:[A-Z]{3}\d*|\d+)/)?.[0].length??0);if(source[at]===':')at=valueEnd(at+1);name='Tuning / intonation';section='Tuning · cents, ratios, periods';
  }else if(c==="'"&&/^'arp/i.test(rest)){
   const token=rest.match(/^'arp\d*[sdl]?\d*\??/i)?.[0]??rest.match(/^'arp[^\s;]*/i)![0];
   at+=token.length;
   const tail=source.slice(at);
   const noteArp=/^'\//.test(tail)||/^'[nb][\d.]+\)/.test(tail)||/^\[/.test(tail);
   name=noteArp?'Arp from a note / local arp':'Arpeggio · chord-tone orders';
   section=noteArp?'MIDI IN · channels (planned) · arp from a note (executable)':"Arpeggio · 'arp chord-tone orders";
  }else if(c==="'"){
   at++;if(/[nb]/.test(source[at]??''))at++;at=valueEnd(at);while(/[nb]/.test(source[at]??'')&&/[<>]/.test(source[at-1]??''))at=valueEnd(at+1);name='Duration / musical figure';section='Time · duration, onset and pulse';
  }else if(c===';'){
   at++;const label=source.slice(at).match(/^(?:<[^>]*>|[A-Za-z_][A-Za-z_0-9-]*)/);if(label&&!/^[nb]\d/.test(label[0]))at+=label[0].length;else{if(/[nb]/.test(source[at]??''))at++;at=valueEnd(at);}name='Relative section / wait';section='Sections · ; · relative waits and repeated groups';
  }else if(c==='F'&&/^F\s+[a-z_][A-Za-z_]+/.test(rest)){
   at+=rest.match(/^F\s+[a-z_][A-Za-z_]+/)![0].length;
   while(/\s/.test(source[at]??''))at++;
   at=valueEnd(at);
   name='Gradual phase';section='Future and F · gradual phase of a named phrase';
  }else if(c==='Y'){
   at++;const digits=source.slice(at).match(/^\d*/)?.[0]??'';at+=digits.length;name='Hybrid dynamics · sensitivity, memory, plasticity';section='Hybrid systems · Y · context and memory';
  }else if(/[GASHRKNUDL]/.test(c)){
   at=valueEnd(at+1);[name,section]=names[c];if(c==='p'&&/^p\[(?:o|x|\d{3})/.test(source.slice(from,at))){name=source[from+2]==='o'?'Discrete speaker output':'Spatial XYZ trajectory';section='Spatial output · raw speakers · !spk · !vs';}if(source[at]==='&'){at++;name+=' · agent';section='Autocode · local suffix G and agentic &G';}
  }else if(c==='d'&&/^dc?[nb](?=\d|\.\d)/.test(rest)){
   at=valueEnd(at+(source[at+1]==='c'?3:2));
   while(/[nb]/.test(source[at]??'')&&/[<>^]/.test(source[at-1]??''))at=valueEnd(at+1);
   name='Tempo-synced delay';section='Common delay · d3';
  }else if(c==='d'&&/^dc(?=[0-9.*?\[\s]|$)/.test(rest)){
   at=valueEnd(at+2);name='Timed comb · delay and T60';section='Sources 13 · Timed comb';
  }else if(c==='o'&&rest.startsWith('o:')){
   at+=2;name='Exponential pitch · semitone source';section='Sources 14 · Exponential pitch';
  }else if(/[a-z_]/.test(c)&&/^[a-z_][A-Za-z_]+/.test(rest)){
   at+=rest.match(/^[a-z_][A-Za-z_]+/)![0].length;name='Named expression';section='Groups · finite repetition and names';
  }else if(names[c]){
   at=valueEnd(at+1);[name,section]=names[c];if(c==='p'&&/^p\[(?:o|x|\d{3})/.test(source.slice(from,at))){name=source[from+2]==='o'?'Discrete speaker output':'Spatial XYZ trajectory';section='Spatial output · raw speakers · !spk · !vs';}
   const previous=source.slice(lineFrom,from).trimEnd().at(-1),input=c==='i'&&(!previous||/[=(;{]/.test(previous)||/\s/.test(source[from-1]??''));
   if(input){name='Audio input channel';section='Input · i, channel trim, mic and effects';}
   const circuit=score?.feedback.some(f=>from>=f.from&&from<f.to)&&source.lastIndexOf('}',from)>source.lastIndexOf('{',from);
   if(c==='q'&&circuit){name='Band-pass reciprocal bandwidth';section='Two-band feedback';}
   const tokenStart=Math.max(source.lastIndexOf(' ',from-1),source.lastIndexOf('\n',from-1),source.lastIndexOf('\t',from-1),lineFrom-1)+1,inZ=/(?:^|[\s(=;{])z[\d.]*\[[^\]]*\][^\s]*$/.test(source.slice(lineFrom,from));
   if(c==='w'&&(score?.events.some(e=>e.pulseWidth&&from>=e.from&&from<e.to)||/^q(?:[0-9.?*\[]|$)/.test(source.slice(tokenStart,from)))){name='Pulse width · w · PWM';section='PWM 09 · PWM';}
   if(c==='r'&&source.slice(from+1,at).replace(/[\[\]]/g,'').trim().split(/[,\s]+/).length>=3)name='FreeVerb · mix, room, damping, wet return';
   if(c==='f'&&source.slice(from,at).includes(',')){name='Filter cutoff and Q';section='PWM 10 · Resonant filter';}
   if(c==='i'&&inZ&&!input){name='z PM index';section='Pulse modulation · ~ and i · phase modulation';}
   if(c==='x'&&!circuit&&!/[{(]/.test(source.slice(tokenStart,from))){name='Distortion · drive, curve, tone, tight, bias, mix';section='Distortion · x';}
  }else if(/[\d.]/.test(c)){
   at=valueEnd(at);if(at===from)at++;name='Onset / time offset';section='Time · duration, onset and pulse';
  }else{
   at++;if(c===')')at+=source.slice(at,end).match(/^\d+/)?.[0].length??0;
   const punctuation:Record<string,[string,string]>={':':['Frequency modulation','FM'],'>':['Linear interpolation','Interpolation'],'<':['Reverse interpolation','Interpolation'],'^':['Exponential frequency glide','Interpolation'],'(':['Group / finite repetition','Groups · finite repetition and names'],')':['Group / finite repetition','Groups · finite repetition and names'],'{':['Audio bus / explicit feedback','Audio buses · {} · ordered chains'],'}':['Audio bus / explicit feedback','Audio buses · {} · ordered chains'],'*':['Open parameter','Open parameters'],'=':['Expression definition','Open parameters'],'&':['Agentic mutation','Autocode · local suffix G and agentic &G'],'~':['Rest cell','Sequences · totals, cells, groups and arps'],'%':['Frequency skew','FM graphs · parallel modulators and frequency skew']};
   if(punctuation[c])[name,section]=punctuation[c];
   if(c==='~'&&/(?:^|[\s(=;{])z[\d.]*\[[^\]]*\][^\s]*$/.test(source.slice(lineFrom,from))){if(/[mn]/.test(source[from+1]??''))at=from+2;name='z phase source · ~ self · ~m memory · ~n noise';section='Pulse modulation · ~ and i · phase modulation';}
  }
  if(name&&hit(from,at)){
   const system=score?.lSystems.find(s=>from>=s.from&&from<s.to);if(system&&/[A-Z]/.test(c)&&c!=='L')return make(from,at,'L-system production','L-system · rewriting');
   const char=source[cursor];if(['>','<','^'].includes(char))return make(cursor,cursor+1,char==='^'?'Exponential frequency glide':'Linear interpolation','Interpolation');
   if(char==='~'&&!section.startsWith('z · '))return make(cursor,cursor+1,'Rest cell','Sequences · totals, cells, groups and arps');
   return make(from,at,name,section);
  }
 }
}
