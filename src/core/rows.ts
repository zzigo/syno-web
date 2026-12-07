/**
 * Pitch-class rows: twelve-tone (and smaller) ordered sets, Babbitt/Forte style.
 * Pitch classes are 0–11 with C = 0 (t = 10, e = 11); order positions count from 0.
 * Forms follow the row matrix: P (as written), I (mirrored around the first pitch class,
 * so I starts where P starts), R (P backwards), RI (I backwards), and Tn after the form.
 */
export interface RowForm {retrograde:boolean;inversion:boolean;transpose:number}

const mod12=(x:number)=>((x%12)+12)%12;

/** A literal pitch class: 0–11, or t / e. (A and B are not accepted: they read as note names.) */
export function pitchClass(token:string):number|undefined{
  const t=token.toLowerCase();
  if(t==='t')return 10;
  if(t==='e')return 11;
  if(!/^\d{1,2}$/.test(t))return undefined;
  const n=Number(t);return n<12?n:undefined;
}

/**
 * One token of pitch classes: `7`, `10`, `11`, `t`, `e`, or the compact form, where every
 * character is one pitch class: `0123456789te`, `47`, `1011` (1 0 1 1). Only a token that is
 * exactly 10 or 11 reads as one number; inside a compact token write t and e.
 */
export function pitchClassToken(token:string):number[]|undefined{
  const one=pitchClass(token);if(one!==undefined)return [one];
  if(!/^[0-9te]{2,}$/i.test(token))return undefined;
  return [...token].map(c=>pitchClass(c)!);
}

/** `name`, `name!`, `name<`, `name<!` (or `name!<`), each optionally followed by +n / -n (n may be t or e). */
export const ROW_REFERENCE=/^([+]+|[-]+)?([a-z_][A-Za-z_]+)(<!|!<|<|!)?([+-](?:\d{1,2}|[te]))?$/;

export function parseRowReference(token:string):{register:number;name:string;form:RowForm}|undefined{
  const m=token.match(ROW_REFERENCE);if(!m)return undefined;
  const signs=m[1]??'',ops=m[3]??'';
  return {register:signs.length*(signs[0]==='-'?-1:1),name:m[2],form:{retrograde:ops.includes('<'),inversion:ops.includes('!'),transpose:m[4]?(m[4][0]==='-'?-1:1)*(pitchClass(m[4].slice(1))??Number(m[4].slice(1))):0}};
}

export function applyForm(row:readonly number[],form:RowForm):number[]{
  const first=row[0]??0;
  let out=row.map(pc=>form.inversion?mod12(2*first-pc):pc);
  out=out.map(pc=>mod12(pc+form.transpose));
  return form.retrograde?out.reverse():out;
}

/** The row's matrix: line k is I's k-th pitch class taken as the first note of a P form. */
export function rowMatrix(row:readonly number[]):number[][]{
  const inv=applyForm(row,{retrograde:false,inversion:true,transpose:0});
  return inv.map(start=>row.map(pc=>mod12(pc-row[0]+start)));
}

/** Twelve-tone equal temperament, scientific octave: pitch class 0 in octave 4 is C4. */
export function pitchClassHz(pc:number,octave:number):number{
  return 440*2**((12*(octave+1)+pc-69)/12);
}

export const PC_NAMES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export const pcLabel=(pc:number)=>pc===10?'t':pc===11?'e':String(pc);

/** Parse the body of `name = [pc …]`: literals and references to rows defined before. */
export function parseRowBody(body:string,rows:ReadonlyMap<string,readonly number[]>):number[]{
  const out:number[]=[];
  for(const token of body.split(/[\s,]+/).filter(Boolean)){
    const pcs=pitchClassToken(token);
    if(pcs){out.push(...pcs);continue;}
    const ref=parseRowReference(token);
    if(!ref)throw Error(`Expected a pitch class 0–11, a compact run such as 047te, or a row name in [pc …]; found '${token}'.`);
    if(ref.register)throw Error('A row definition holds pitch classes; registers +/- belong where the row is played.');
    const row=rows.get(ref.name);
    if(!row)throw Error(`Define the row ${ref.name} before using it: ${ref.name} = [pc 0 1 …].`);
    out.push(...applyForm(row,ref.form));
  }
  if(!out.length)throw Error('A row needs at least one pitch class.');
  if(out.length>48)throw Error('A row holds at most 48 pitch classes.');
  return out;
}
