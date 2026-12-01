import {numberRoles} from './number-roles';
/** Agent-written notation uses a tenth grid. Never turn a nonzero gate into zero. */
export function agentNumber(value:number){
 const magnitude=Math.round((Math.abs(value)+Number.EPSILON)*10)/10;
 return String(value===0?0:Math.sign(value)*(magnitude||.1));
}
export function compactAgentNumbers(source:string){
 let result=source;
 for(const role of numberRoles(source).reverse()){
  if(!role.text.includes('.'))continue;
  const value=Number(role.text);if(!Number.isFinite(value))continue;
  result=result.slice(0,role.from)+agentNumber(value)+result.slice(role.to);
 }
 return result;
}
export function formatDomainNumber(value:number,decimals:number){
 if(!Number.isFinite(value)||value===0)return '0';
 const factor=10**decimals;
 const mag=Math.round((Math.abs(value)+Number.EPSILON)*factor)/factor;
 const minStep=1/factor;
 return String(Math.sign(value)*(mag||minStep));
}
/** Domain-aware precision for advanced synthesis: preserves feedback delays (4 dec), GEN tables, and 2-dec controls. */
export function compactDomainNumbers(source:string){
 let result=source;
 for(const role of numberRoles(source).reverse()){
  if(!role.text.includes('.'))continue;
  const value=Number(role.text);if(!Number.isFinite(value))continue;
  // Preserve GEN function tables name=[t:v ...] verbatim
  const before=source.slice(Math.max(0,role.from-48),role.from);
  const after=source.slice(role.to,Math.min(source.length,role.to+2));
  if(/\[[^\]]*$/.test(before)&&(after.startsWith(':')||/:[\s-]*$/.test(before)))continue;
  const prevOp=source.slice(Math.max(0,role.from-1),role.from);
  const decimals=prevOp==='d'?4:/[gqkx']/.test(prevOp)?3:2;
  result=result.slice(0,role.from)+formatDomainNumber(value,decimals)+result.slice(role.to);
 }
 return result;
}
