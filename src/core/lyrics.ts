import {chordRanges,isMusicalSharp} from './chords';
import type {NoteEvent} from './types';
import {hydraRanges} from './hydra';
import {quiltRanges} from './quilt';
export interface LyricScan {
 end:number;
 spokenText:string;
 rawText:string;
 directives:{from:number;to:number;directive:string}[];
 hasIllegalNestedBracket:boolean;
}

export const AGENT_DIRECTIVE_HEAD_RE=/^&(?:\d+)?(?::\d+)?(?:'(?:[bn])?(?:\d+(?:\.\d*)?|\.\d+))?[dae]?\[/;

/** Scans inside l[...] / l_[...] allowing inline &[directive] prompts while rejecting bare nested brackets. */
export function scanLyricLiteral(source:string,openBracketIndex:number):LyricScan{
 const directives:{from:number;to:number;directive:string}[]=[];
 let spoken='';let chunkStart=openBracketIndex+1;let hasIllegalNestedBracket=false;let end=-1;
 for(let i=openBracketIndex+1;i<source.length;i++){
  const ch=source[i];
  const dirHead=ch==='&'?source.slice(i).match(AGENT_DIRECTIVE_HEAD_RE)?.[0]:undefined;
  if(dirHead){
   spoken+=source.slice(chunkStart,i);
   const bOpen=i+dirHead.length-1;
   let depth=1,j=bOpen+1;
   while(j<source.length&&depth>0){
    if(source[j]==='[')depth++;
    else if(source[j]===']')depth--;
    if(depth>0)j++;
   }
   if(depth!==0){end=-1;chunkStart=source.length;break;}
   directives.push({from:i,to:j+1,directive:source.slice(bOpen+1,j).trim()});
   chunkStart=j+1;i=j;continue;
  }
  if(ch==='['){hasIllegalNestedBracket=true;continue;}
  if(ch===']'){spoken+=source.slice(chunkStart,i);end=i;break;}
 }
 if(end<0&&chunkStart<source.length)spoken+=source.slice(chunkStart);
 const rawText=source.slice(openBracketIndex+1,end<0?source.length:end);
 return {end,spokenText:spoken.replace(/\s+/g,' ').trim(),rawText,directives,hasIllegalNestedBracket};
}

/** Lyric payloads, Hydra chains, directives and piece titles are literal text, never numeric notation or comments. */
export function lyricRanges(source:string){
 const ranges:{from:number;to:number;text:string;kind?:'hydra'|'quilt'|'directive';bracketFrom?:number}[]=[],chords=chordRanges(source),hydra=hydraRanges(source),quilt=quiltRanges(source);
 for(let at=0;at<source.length;at++){
  const shader=quilt.find(r=>r.from===at);if(shader){ranges.push({from:shader.from,to:shader.to,text:shader.text,kind:'quilt'});at=shader.to-1;continue;}
  const visual=hydra.find(r=>r.from===at);if(visual){ranges.push({from:visual.from,to:visual.to,text:visual.text,kind:'hydra'});at=visual.to-1;continue;}
  const chord=chords.find(r=>r.from===at);if(chord){at=chord.to-1;continue;}
  if(source[at]==='#'&&!isMusicalSharp(source,at)){const end=source.indexOf('\n',at);at=end<0?source.length:end;continue;}
  const dirHead=source[at]==='&'?source.slice(at).match(AGENT_DIRECTIVE_HEAD_RE)?.[0]:undefined;
  if(dirHead){
   const bracketFrom=at+dirHead.length-1;
   let depth=1,end=-1;
   for(let j=bracketFrom+1;j<source.length;j++){if(source[j]==='[')depth++;else if(source[j]===']'&&--depth===0){end=j;break;}}
   ranges.push({from:at,to:end<0?source.length:end+1,text:source.slice(bracketFrom+1,end<0?undefined:end),kind:'directive',bracketFrom});
   at=end<0?source.length:end;continue;
  }
  const prefix=source.slice(at).match(/^(?:l_?|!t(?:itle)?)\[/)?.[0];
  if(prefix&&!/[a-z_]/.test(source[at-1]??'')){
   const start=at+prefix.length;
   if(prefix[0]==='l'){
    const scanned=scanLyricLiteral(source,start-1);
    ranges.push({from:at,to:scanned.end<0?source.length:scanned.end+1,text:scanned.spokenText||scanned.rawText});
    at=scanned.end<0?source.length:scanned.end;
   }else{
    const end=source.indexOf(']',start);ranges.push({from:at,to:end<0?source.length:end+1,text:source.slice(start,end<0?undefined:end)});at=end<0?source.length:end;
   }
  }
 }
 return ranges;
}
export function lyricDuration(text:string){return Math.max(1,Math.min(60,text.trim().split(/\s+/u).length*.4+.4));}
export function stripScoreComments(source:string){
 const protectedRanges=[...lyricRanges(source),...chordRanges(source)].sort((a,b)=>a.from-b.from);
 let out='',depth=0;
 for(let i=0;i<source.length;i++){
  const p=protectedRanges.find(r=>i>=r.from&&i<r.to);
  if(p){out+=source.slice(i,p.to);i=p.to-1;continue;}
  const c=source[i];
  if(c==='[')depth++;
  else if(c===']'&&depth>0)depth--;
  else if(c==='#'&&!isMusicalSharp(source,i,depth>0)){
   const end=source.indexOf('\n',i);
   if(end<0)break;
   i=end-1;continue;
  }
  out+=c;
 }
 return out;
}

/** Gate-clock synchronization, not inferred word/phoneme alignment. Chopper gaps retain the verse. */
export function lyricCaption(events:NoteEvent[],time:number){
 const active=events.filter(e=>e.lyrics?.captions&&time>=e.t&&time<e.t+e.dur).sort((a,b)=>b.t-a.t||a.id-b.id);
 return [...new Set(active.map(e=>e.lyrics!.text.trim()))].slice(0,2).join('\n');
}

function syllabifyWord(word: string): string[] {
  if (word.includes('-')) return word.split('-').filter(Boolean);
  const clean = word.replace(/[^a-zA-Z0-9áéíóúüÁÉÍÓÚÜ]/g, '');
  if (clean.length <= 3) return [word];
  const vowelRe = /[aeiouyáéíóúüAEIOUYÁÉÍÓÚÜ]+/g;
  const vowels: { start: number; end: number }[] = [];
  for (const m of clean.matchAll(vowelRe)) {
    vowels.push({ start: m.index!, end: m.index! + m[0].length });
  }
  // Drop trailing silent 'e' if preceded by another vowel group in English words
  if (vowels.length > 1) {
    const last = vowels[vowels.length - 1];
    if (last.end === clean.length && last.end - last.start === 1 && /e/i.test(clean[last.start]) && !/[aeiouy]/i.test(clean[last.start - 1] ?? '')) {
      vowels.pop();
    }
  }
  if (vowels.length <= 1) return [word];
  const splits: number[] = [0];
  for (let i = 0; i < vowels.length - 1; i++) {
    const cStart = vowels[i].end, cEnd = vowels[i + 1].start;
    const cLen = cEnd - cStart;
    if (cLen <= 1) splits.push(cStart);
    else splits.push(cStart + Math.floor(cLen / 2));
  }
  splits.push(clean.length);
  return Array.from({ length: splits.length - 1 }, (_, i) => clean.slice(splits[i], splits[i + 1])).filter(Boolean);
}

export function splitLyricSyllables(text: string): { text: string; from: number; to: number }[] {
  const words = text.trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return [{ text: '', from: 0, to: 1 }];
  const syllables: string[] = [];
  for (const w of words) syllables.push(...syllabifyWord(w));
  const weights = syllables.map(s => Math.max(2, s.replace(/[^a-zA-Z0-9áéíóúüÁÉÍÓÚÜ]/g, '').length));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return syllables.map((syl, i) => {
    const from = acc / total;
    acc += weights[i];
    const to = acc / total;
    return { text: syl, from, to };
  });
}
