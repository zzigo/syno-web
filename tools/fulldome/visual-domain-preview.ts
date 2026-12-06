import {EditorState} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {scoreColors} from '../../src/editor/syntax';
import '../../src/style.css';

export function preview(){
 document.body.replaceChildren();
 const host=document.createElement('main');host.style.cssText='padding:24px;max-width:850px;margin:auto;box-sizing:border-box';
 const title=document.createElement('h1');title.textContent='syNo · notation domains';title.style.cssText='font:16px monospace;color:#cce4bd;margin:0 0 20px';host.append(title);document.body.append(host);
 const source="# AUDIO\ns110:s55i2v3'10\n\n# WORLD\nx[\n  room0[6,3,6]\n  sphere[room0[3,1.5,3],.5]\n]\n\n# VISUAL DRAFT · editor support only\nv[\n  s12:s3i2v0>7>0'10\n  n2v[=sin($t)]'10\n]";
 new EditorView({parent:host,state:EditorState.create({doc:source,extensions:[scoreColors,EditorState.readOnly.of(true),EditorView.lineWrapping,EditorView.theme({'&':{fontSize:'14px',backgroundColor:'#0b1210',color:'#cce4bd'},'.cm-content':{padding:'16px',fontFamily:'monospace'},'.cm-scroller':{overflow:'auto'}})]})});
 const visual=document.querySelector('.syno-visual-region')!,world=document.querySelector('.syno-world-region')!,phase=document.querySelector('.syno-visual.syno-phase-modulation')!;
 return {visualBackground:getComputedStyle(visual).backgroundColor,worldBackground:getComputedStyle(world).backgroundColor,phaseColour:getComputedStyle(phase).color,visualText:[...document.querySelectorAll('.syno-visual')].map(e=>e.textContent).join(''),fitsViewport:document.documentElement.scrollWidth<=innerWidth};
}
