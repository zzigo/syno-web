import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile('src/core/help-content.ts','utf8');
const start=source.indexOf('export const helpSections: HelpSection[] = ')+'export const helpSections: HelpSection[] = '.length;
const end=source.indexOf(';\n\nexport const helpChapters');
const sections=JSON.parse(source.slice(start,end));
const appendix=sections.map(section=>`<details>\n<summary>${section.title}</summary>\n\n${section.html}\n\n</details>`).join('\n\n');
const readme=await readFile('README.md','utf8');
if(!readme.includes('<!-- SYNO_HELP_START -->')||!readme.includes('<!-- SYNO_HELP_END -->'))throw Error('README help markers are missing.');
await writeFile('README.md',readme.replace(/<!-- SYNO_HELP_START -->[\s\S]*?<!-- SYNO_HELP_END -->/,`<!-- SYNO_HELP_START -->\n${appendix}\n<!-- SYNO_HELP_END -->`));
