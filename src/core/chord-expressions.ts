import {parseChord,type Chord} from './chords';
import {rng} from '../vendor/fold-generators.js';
export interface ChordExpression {parts:({random:true}|{chord:Chord}|{reference:string})[];bass?:string}
const roots=['c','c#','d','eb','e','f','f#','g','ab','a','bb','b'];
/** A small harmonic vocabulary, rather than an unbounded list of arbitrary tensions. */
export const randomChordQualities=['','m','.2','4','6','7','7+','m7','m11','7+9','d','d7'];
export function parseChordExpression(token:string):ChordExpression {
 const [body,bass,...extra]=token.split('/');if(extra.length||bass!==undefined&&!/^(?:[a-g][#b]?|\?)$/.test(bass))throw Error('A chord bass is /c, /eb or /?.');
 const terms=body.split(/\+(?=[a-z_?])/);if(terms.length>4||terms.some(t=>!t))throw Error('Combine one to four chords with +.');
 const parts=terms.map(term=>{if(term==='?')return {random:true} as const;try{return {chord:parseChord(term)};}catch(error){if(/^[a-z_][A-Za-z_]+$/.test(term))return {reference:term};throw error;}});
 return {parts,...(bass===undefined?{}:{bass})};
}
/** Separate seeded streams for each root, quality and bass; stable on recompile, new per loop. */
export function resolveChordExpression(expression:ChordExpression,seed:number,id:number,cycle:number,reference:(name:string)=>Chord):Chord {
 const choose=(length:number,salt:number)=>Math.floor(rng((seed^Math.imul(id+1,0x9e3779b9)^Math.imul(cycle,0x85ebca6b)^salt)>>>0)()*length);
 const chords=expression.parts.map((part,index)=>'chord'in part?part.chord:'reference'in part?reference(part.reference):parseChord(roots[choose(roots.length,Math.imul(index+1,0x632be5ab))]+randomChordQualities[choose(randomChordQualities.length,Math.imul(index+1,0x27d4eb2f))]));
 const first=chords[0],chord:Chord=chords.length===1?{...first}:{name:chords.map(c=>c.name).join('+'),root:first.root,bass:first.bass,tones:[...new Set(chords.flatMap(c=>c.tones))],third:first.third,collection:true};
 if(expression.bass!==undefined){const name=expression.bass==='?'?roots[choose(roots.length,0x165667b1)]:expression.bass;chord.bass=parseChord(name).root;chord.name+='/'+name;}
 return chord;
}
export function hasRandomChord(expression:ChordExpression){return expression.parts.some(p=>'random'in p)||expression.bass==='?';}
