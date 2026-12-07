// SPDX-License-Identifier: 0BSD
/** Presentation only: lookup keys, commands and examples retain their exact source spelling. */
export function helpLabel(text:string):string{
  return text.split(/(\bWORLD\b|\bsyNo\b|(?<![A-Za-z0-9_])[A-Z](?![A-Za-z0-9_]))/g)
    .map(part=>/^(?:WORLD|syNo|[A-Z])$/.test(part)?part:part.toLowerCase()).join('');
}
export function helpHeadingHtml(html:string):string{
  return html.replace(/<(h[1-6])(\b[^>]*)>([\s\S]*?)<\/\1>/gi,(_match,tag,attributes,body)=>{
    const content=body.split(/(<(?:code|kbd)\b[^>]*>[\s\S]*?<\/(?:code|kbd)>|<[^>]+>)/gi)
      .map((part:string)=>part.startsWith('<')?part:helpLabel(part)).join('');
    return `<${tag}${attributes}>${content}</${tag}>`;
  });
}
