/** Harmonic lists are score data. No audio, renderer or unseeded randomness. */
export interface Chord {name:string;root:number;bass:number;tones:number[];third?:number;collection?:boolean}
const roots:Record<string,number>={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const pc=(n:number)=>(n%12+12)%12;
function pitch(text:string){const m=text.trim().toLowerCase().match(/^([a-g])([#b]?)$/);if(!m)throw Error('Chord roots/basses use a–g, optionally # or b.');return pc(roots[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0));}
export function parseChord(name:string):Chord {
 const parts=name.split('/');if(parts.length>2)throw Error('A chord has at most one /bass.');
 const match=parts[0].match(/^([a-g][#b]?)(.*)$/i);if(!match)throw Error(`Unknown chord ${name}.`);
 const root=pitch(match[1]),bass=parts[1]===undefined?root:pitch(parts[1]);let suffix=match[2];
 // maj7 / M7 are common spellings of the major seventh (7+); maj9/11/13 are 7+9/11/13.
 if(/^M(7|9|11|13)$/.test(suffix))suffix='7+'+(suffix.slice(1)==='7'?'':suffix.slice(1));
 suffix=suffix.toLowerCase();
 suffix=suffix.replace(/^(?:maj|major)(7|9|11|13)$/,(_,degree)=>'7+'+(degree==='7'?'':degree));
 let intervals=[0,4,7],third:number|undefined=4;
 if(suffix.startsWith('-'))suffix='m'+suffix.slice(1);
 if(['dim7','7dim','7d','d7'].includes(suffix))suffix='d7';else if(['dim','d'].includes(suffix))suffix='d';
 const sections=suffix.replace(/(?<!\.)([#b])(?=\d)/g,'.$1').split('.');suffix=sections.shift()!;
 if(suffix==='d'||suffix==='d7'){intervals=suffix==='d7'?[0,3,6,9]:[0,3,6];third=3;suffix='';}
 if(suffix.startsWith('m')){intervals=[0,3,7];third=3;suffix=suffix.slice(1);}
 const majorExtension=suffix.match(/^7\+(9|11|13)$/);
 if(majorExtension){const degree=Number(majorExtension[1]);intervals.push(11,14);if(degree>=11)intervals.push(17);if(degree>=13)intervals.push(21);}
 else if(suffix){const quality=suffix.match(/^(2|4|5|6|7|9|11|13)([+-]?)$/);if(!quality)throw Error(`Unknown chord quality ${suffix}; use 2, 4, 6, 7, 7+, 7+9, 9-, 5+, 11+ or 13+.`);
  const degree=Number(quality[1]),alter=quality[2]==='+'?1:quality[2]==='-'?-1:0;
  if(degree===2){intervals.push(2+alter);}else if(degree===4){intervals=[0,5+alter,7];third=undefined;}
  else if(degree===5){intervals[2]=7+alter;}else if(degree===6){intervals.push(9+alter);}
  else {intervals.push(10+(degree===7?alter:0));if(degree>=9)intervals.push(14+(degree===9?alter:0));if(degree>=11)intervals.push(17+(degree===11?alter:0));if(degree>=13)intervals.push(21+alter);}
 }
 const altered=new Set<number>();
 for(const section of sections){
  if(section==='2'&&sections.length===1&&!suffix){intervals=[0,2,7];third=undefined;continue;}
  const alteration=section.match(/^([#b])(5|7|9|11|13)$/);if(!alteration)throw Error('Use .2 for sus2, or dotted alterations such as .#9.#5.');
  const degree=Number(alteration[2]);if(altered.has(degree))throw Error('Do not alter the same chord degree twice.');altered.add(degree);
  const base:Record<number,number>={5:7,7:10,9:14,11:17,13:21},natural=base[degree],value=natural+(alteration[1]==='#'?1:-1);
  intervals=intervals.filter(interval=>interval!==natural);intervals.push(value);
 }

 return {name,root,bass,tones:[...new Set(intervals.map(n=>pc(root+n)))],third:third===undefined?undefined:pc(root+third)};
}
/** Resolve degree/Hz data before octave placement; duplicate data stays in the definition. */
export function chordFromFrequencies(name:string,frequencies:number[]):Chord {
 if(!frequencies.length||frequencies.some(f=>!Number.isFinite(f)||f<20||f>20000))throw Error('Chord collection pitches must resolve to 20–20000 Hz.');
 const tones=[...new Set(frequencies.map(f=>pc(Number(pc(69+12*Math.log2(f/440)).toFixed(9)))))];
 return {name,root:tones[0],bass:tones[0],tones,collection:true};
}
export interface ChordVoicing {left:number[];right:number[]}
/** Distinct tones first; only root/fifth may be repeated between hands. */
export function voiceChord(chord:Chord,previous?:ChordVoicing):ChordVoicing {
 const {root,bass,tones,third}=chord,fifth=tones.find(t=>t!==root&&t!==third&&pc(t-root)>=6&&pc(t-root)<=8);
 const available=chord.collection&&bass!==tones[0]?[bass,...tones.filter(t=>t!==bass)]:tones;
 const selected=available.length>6?[...available.slice(0,5),available.at(-1)!]:available;
 const leftPC=chord.collection?selected.slice(0,Math.min(3,Math.max(2,Math.floor(selected.length/2)))):[...new Set([bass,...(third===undefined?[]:[third]),fifth??root])];
 const remaining=(chord.collection?selected:tones).filter(t=>!leftPC.includes(t));let rightPC=remaining.length>3?[remaining[0],remaining[1],remaining.at(-1)!]:[...remaining];
 for(const tone of (chord.collection?[root,fifth]:[root,fifth,...tones])){if(rightPC.length>=(chord.collection?2:3))break;if(tone!==undefined&&tone!==third&&!rightPC.includes(tone))rightPC.push(tone);}
 // Keep the low defining tones and highest extension when a six-note reduction is needed.
 rightPC=rightPC.slice(-3);
 const low=48+bass,left=[low];for(const tone of leftPC.slice(1)){let note=48+tone;while(note<=left.at(-1)!)note+=12;left.push(note);}if(chord.collection&&left.length===1)left.push(low+12);
 if(chord.collection&&rightPC.length<2)rightPC.push(root+12);
 const candidates:number[][]=[];
 const search=(at:number,notes:number[])=>{if(at===rightPC.length){candidates.push([...notes].sort((a,b)=>a-b));return;}for(let note=60+rightPC[at];note<84;note+=12)search(at+1,[...notes,note]);};search(0,[]);
 const cost=(notes:number[])=>notes.reduce((sum,n,i)=>sum+Math.abs(n-(previous?.right[i]??(64+i*4))),0)+(notes.length?Math.max(0,notes.at(-1)!-notes[0]-12)*2:0);
 candidates.sort((a,b)=>cost(a)-cost(b));return {left,right:candidates[0]??[]};
}
export function albertiNotes(voicing:ChordVoicing){
 const pattern=(notes:number[],opposite=false)=>{const middle=notes[Math.floor((notes.length-1)/2)];return opposite?[notes.at(-1)!,notes[0],notes.at(-1)!,middle]:[notes[0],notes.at(-1)!,middle,notes.at(-1)!];};
 return {left:pattern(voicing.left),right:pattern(voicing.right,true)};
}
/** True when '#' at `at` is a sharp accidental (e.g. g/f#, f#m7, c.#9, nc#4, oF#2) rather than a comment. */
export function isMusicalSharp(source:string,at:number,insideBracket?:boolean):boolean {
 if(source[at]!=='#')return false;
 if(at>=2&&source[at-2]==='o'&&/[a-gA-G]/.test(source[at-1]))return true;
 if(!(at>=1&&/[a-gA-G.]/.test(source[at-1])))return false;
 if(insideBracket!==undefined)return insideBracket;
 let depth=0;
 for(let i=0;i<at;i++){
  const ch=source[i];
  if(ch==='#'&&depth===0&&!(i>=2&&source[i-2]==='o'&&/[a-gA-G]/.test(source[i-1]))){
   const nl=source.indexOf('\n',i);
   if(nl<0||nl>=at)return false;
   i=nl;continue;
  }
  const lit=source.slice(i).match(/^(?:l_?|!t(?:itle)?)\[/)?.[0];
  if(lit){const end=source.indexOf(']',i+lit.length);if(end<0||end>=at)return false;i=end;continue;}
  if(ch==='[')depth++;
  else if(ch===']'&&depth>0)depth--;
 }
 return depth>0;
}

/** Protect accidentals from the ordinary # comment lexer, including unfinished lists. */
export function chordRanges(source:string){
 const ranges:{from:number;to:number;selector:number}[]=[];
 for(let i=0;i<source.length;i++){
  if(source[i]==='#'&&!isMusicalSharp(source,i)){const end=source.indexOf('\n',i);if(end<0)break;i=end;continue;}
  const literal=source.slice(i).match(/^(?:l_?|!t(?:itle)?)\[/)?.[0];if(literal){const end=source.indexOf(']',i+literal.length);i=end<0?source.length:end;continue;}
  const prefix=source.slice(i).match(/^\[\s*c(?=[\s,\]])/);if(!prefix)continue;
  let depth=1,end=i+1;for(;end<source.length;end++){if(source[end]==='[')depth++;if(source[end]===']'&&!--depth)break;}
  ranges.push({from:i,to:Math.min(source.length,end+1),selector:i+prefix[0].lastIndexOf('c')});i=end;
 }
 return ranges;
}
export function chordTokens(source:string){return chordRanges(source).flatMap(r=>[{from:r.selector,to:r.selector+1,selector:true,reference:false},...[...source.slice(r.selector+1,r.to).matchAll(/[^\s,\[\]]+/g)].filter(m=>m[0]!=='~').map(m=>{let reference=false;try{parseChord(m[0]);}catch{reference=/^[a-z_][A-Za-z_]+$/.test(m[0]);}return {from:r.selector+1+m.index!,to:r.selector+1+m.index!+m[0].length,selector:false,reference};})]);}
