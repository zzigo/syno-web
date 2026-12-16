// SPDX-License-Identifier: 0BSD
import {drawSystemNetwork} from './system-network';
import type {SignalPlotData} from '../audio/signal-plot';
import {systemsFrame,type SystemsHistory} from '../core/systems-view';
import type {CompiledScore} from '../core/types';
export interface SystemsViewOptions {process:number;circuit:boolean;signals:boolean;time:boolean;lineage:boolean}
const ink='#acc6b3',dim='#526f60',line='#294338',lime='#c4dda7',coral='#cf9c87',blue='#9acdd2',violet='#bcafd1';
/** Draw on FOLD's existing canvas, with the same background/editor inset as vplot.
 * All motion is taken from compiled/audio-clock state. No simulation or RNG here. */
export function drawSystems(ctx:CanvasRenderingContext2D,width:number,height:number,score:CompiledScore,time:number,history:SystemsHistory|undefined,options:SystemsViewOptions,background=false,full=false,traces:SignalPlotData[]=[],live?:import('./system-network').NetworkLive){
 if(!score.hybrids?.length)return drawSystemNetwork(ctx,width,height,score,traces,time,options,background,full,live);
 ctx.clearRect(0,0,width,height);
 const inset=background&&!full&&width>700?Math.min(width*.4,400):0;
 const left=inset+24,right=width-24,top=background?42:24,bottom=height-64,w=right-left;
 const h=score.hybrids?.find(h=>h.id===options.process)??score.hybrids?.[0];
 ctx.save();ctx.font='10px ui-monospace,monospace';ctx.textBaseline='middle';ctx.lineWidth=1;
 const text=(s:string,x:number,y:number,color=dim,size=10)=>{ctx.fillStyle=color;ctx.font=`${size}px ui-monospace,monospace`;ctx.fillText(s,x,y);};
 const path=(points:number[][],color=line,dash:number[]=[] )=>{ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);};
 const circle=(x:number,y:number,r:number,color=ink,fill?:string)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}ctx.strokeStyle=color;ctx.stroke();};
 if(!h||w<70||bottom<=top){if(!h){circle(left+15,top+22,10,dim);text('Y(A | B)',left+39,top+22,ink);path([[left+27,top+22],[left+35,top+22]],dim);}ctx.restore();return {tick:0,regimes:0,nodes:0,records:0,pods:0,inset};}
 const f=systemsFrame(score,h,time,history),state=f.sample,dt=h.window.config.dt;
 const enabled=(['circuit','signals','time','lineage'] as const).filter(key=>options[key]);
 const weights={circuit:2.2,signals:1.25,time:1,lineage:1.2},unit=(bottom-top)/enabled.reduce((n,key)=>n+weights[key],0);
 let y=top;
 for(const key of enabled){
  const panelH=unit*weights[key],y0=y+20,y1=y+panelH-14,ph=Math.max(12,y1-y0);
  path([[left,y],[left+8,y]],dim);text(({circuit:'q · δ',signals:'x · m · θ',time:'t · q',lineage:'& · G'} as const)[key],left+15,y,ink);
  path([[left+83,y],[right,y]],line);
  if(key==='circuit'){
   const n=h.buses.length,cols=Math.min(n,4),rows=Math.ceil(n/cols),radius=Math.min(15,w/(cols*6),ph/(rows*4));
   const px=(q:number)=>left+w*(rows===1?(q+1)/(n+1):((Math.floor(q/cols)%2?cols-1-q%cols:q%cols)+.5)/cols);
   const py=(q:number)=>y0+ph*(Math.floor(q/cols)+.5)/rows;
   for(let q=0;q<n-1;q++){
    const ax=px(q),ay=py(q),bx=px(q+1),by=py(q+1),dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1;
    for(const direction of [1,-1]){
     const sign=direction,offset=radius*1.7,normalX=-dy/d*offset*sign,normalY=dx/d*offset*sign;
     const sx=direction===1?ax:bx,sy=direction===1?ay:by,ex=direction===1?bx:ax,ey=direction===1?by:ay;
     const cx=(ax+bx)/2+normalX,cy=(ay+by)/2+normalY;
     const tx=ex-cx,ty=ey-cy,td=Math.hypot(tx,ty)||1,endX=ex-tx/td*(radius+4),endY=ey-ty/td*(radius+4);
     ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(cx,cy,endX,endY);ctx.strokeStyle=line;ctx.stroke();
     const angle=Math.atan2(ty,tx);path([[endX-5*Math.cos(angle-.5),endY-5*Math.sin(angle-.5)],[endX,endY],[endX-5*Math.cos(angle+.5),endY-5*Math.sin(angle+.5)]],dim);
     if(n<=4){const guard=f.boundaries[q]+sign*f.hysteresis;const label=`x${sign===1?'≥':'≤'}${guard.toFixed(2)}`;const lx=(ax+bx)/2-label.length*2.7,ly=(ay+by)/2+normalY*.7+(sign===1?-8:8);text(label,lx,ly,dim,9);}
     const edges=h.window.transitions.filter(e=>e.tick<=f.tick),last=edges.at(-1);
     const target=last?.regime??h.window.start.q,from=edges.at(-2)?.regime??h.window.start.q;
     const age=last?(f.tick-last.tick)*dt:Infinity;
     if(f.active&&Math.sign(target-from)===sign&&Math.min(target,from)===q&&age<.35){const t=Math.min(1,age/.35),u=1-t;circle(u*u*sx+2*u*t*cx+t*t*endX,u*u*sy+2*u*t*cy+t*t*endY,2,lime,lime);}
    }
   }
   for(let q=0;q<n;q++){
    const x=px(q),y=py(q),active=f.active&&q===state.q;
    if(active){circle(x,y,radius+5,lime);ctx.fillStyle='#c4dda710';ctx.beginPath();ctx.arc(x,y,radius+10,0,Math.PI*2);ctx.fill();}
    circle(x,y,radius,active?lime:dim,active?'#8baa7028':'#0d1513');
    ctx.strokeStyle=blue;ctx.beginPath();ctx.arc(x,y,radius+8,-Math.PI/2,-Math.PI/2+2*Math.PI*f.weights[q]);ctx.stroke();
    text(String(q+1),x-3,y,active?lime:ink,10);
    if(n<=8)text(h.operators?.[q]??'Y',x-5,y+radius+22,dim,9);
   }
   if(n<=4){
    const mx=left+w/2,my=y1-10;
    for(let q=0;q<n;q++)path([[px(q),py(q)+radius+10],[px(q),my],[mx+(px(q)<mx?-12:12),my]],line);
    circle(mx,my,11,dim,'#0d1513');text('Σ',mx-4,my,ink,12);
   }
   text(`τ≥${h.window.config.refractorySeconds.toFixed(2)}`,left,y1,dim,9);
   text(`Y${h.id+1}${h.agent?'&':''}`,right-24,y1,ink,9);
  }else if(key==='signals'){
   const samples=h.window.samples??[],start=h.window.start.tick;
   const endIndex=Math.min(samples.length-1,Math.max(0,f.tick-start)),span=Math.max(.01,h.duration);
   for(const v of [0,.5,1])path([[left,y1-v*ph],[right,y1-v*ph]],line,[2,5]);
   for(const [field,color] of [['x',blue],['m',violet],['theta',coral]] as const){
    ctx.beginPath();const step=Math.max(1,Math.floor(samples.length/Math.max(1,w)));
    for(let i=0;i<=endIndex;i+=step){const s=samples[i],x=left+((s.tick*dt-h.window.origin)/span)*w,yy=y1-s[field]*ph;i?ctx.lineTo(x,yy):ctx.moveTo(x,yy);}
    ctx.strokeStyle=color;ctx.stroke();circle(left+f.local/span*w,y1-state[field]*ph,2,color,color);
   }
   text('x',right-52,y0,blue);text('m',right-33,y0,violet);text('θ',right-14,y0,coral);
  }else if(key==='time'){
   const n=h.buses.length,lane=ph/Math.max(2,n),x=(t:number)=>left+Math.max(0,Math.min(1,t/h.duration))*w;
   for(let q=0;q<n;q++){const yy=y0+(q+.5)*lane;path([[left,yy],[right,yy]],line);text(String(q+1),left-14,yy,dim,8);}
   const ends=[...h.window.transitions.map(t=>({time:t.tick*dt-h.window.origin,q:t.regime})),{time:h.duration,q:state.q}];let at=0,q=h.window.start.q;
   for(const end of ends){const yy=y0+(q+.5)*lane;path([[x(at),yy],[x(end.time),yy]],at<=f.local?ink:dim,at>f.local?[2,4]:[]);if(end.time<h.duration)path([[x(end.time),yy],[x(end.time),y0+(end.q+.5)*lane]],line);at=end.time;q=end.q;}
   for(const record of f.records.slice(-32)){const xx=x(record.tick*dt-h.window.origin);if(record.accepted)circle(xx,y1-2,2,lime,lime);else{path([[xx-2,y1-5],[xx+2,y1-1]],coral);path([[xx+2,y1-5],[xx-2,y1-1]],coral);}}
   path([[x(f.local),y0-3],[x(f.local),y1+4]],blue);text('0',left,y1+12,dim,8);text(`${h.duration.toFixed(1)}s`,right-30,y1+12,dim,8);
  }else{
   const nodes=f.owned?.graph.nodes??[{id:'root',parent:null,depth:0,operator:'Y'}];
   const depth=Math.max(1,...nodes.map(n=>n.depth)),levels=new Map<number,typeof nodes[number][]>();
   for(const node of nodes)levels.set(node.depth,[...(levels.get(node.depth)??[]),node]);
   const positions=new Map<string,number[]>();
   for(const [d,level] of levels)level.forEach((node,i)=>positions.set(node.id,[left+(i+.5)/level.length*w,y0+d/depth*(ph-10)]));
   for(const node of nodes){const point=positions.get(node.id)!;if(node.parent){const parent=positions.get(node.parent);if(parent)path([parent,[parent[0],(parent[1]+point[1])/2],[point[0],(parent[1]+point[1])/2],point],line);}circle(point[0],point[1],node.parent?2.5:5,node.parent?ink:violet,node.parent?ink:undefined);}
   if(nodes.length===1&&h.agent){const [x,yy]=positions.get('root')!;path([[x,yy+9],[x,Math.min(y1,yy+35)]],dim,[2,4]);text('?',x-3,Math.min(y1,yy+44),dim);}
   text(`${nodes.length} / ${f.owned?.rails.maxNodes??'–'}`,right-55,y1+8,dim,8);
  }
  y+=panelH;
 }
 ctx.restore();return {tick:f.tick,regimes:h.buses.length,nodes:f.owned?.graph.nodes.length??1,records:f.records.length,pods:enabled.length,inset};
}
