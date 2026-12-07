// SPDX-License-Identifier: 0BSD
import type {SignalPlotData} from '../audio/signal-plot';
const colors=['#96e1c6','#ebb779','#aaacf2','#e88da9'];
/** Draw measured audio histories into the existing FOLD surface. */
export function drawSignalPlot(ctx:CanvasRenderingContext2D,width:number,height:number,traces:SignalPlotData[],labels:string[],seconds:number,background=false,full=false){
  ctx.clearRect(0,0,width,height);
  // The ordinary background leaves the code side clear, as FOLD's geometry does.
  const inset=background&&!full&&width>700?Math.min(width*.4,400):0;
  const left=inset+Math.min(58,width*.16),right=width-18,top=background?42:32,bottom=height-(background?70:44);
  const count=Math.max(1,traces.length||labels.length),row=Math.max(50,(bottom-top)/count);
  ctx.font='11px ui-monospace,monospace';ctx.textAlign='left';
  if(!traces.length){
    labels.forEach((label,i)=>{ctx.fillStyle=colors[i%4];ctx.fillText(label,left,top+i*row);});
    ctx.fillStyle='#8fa99b';ctx.fillText(labels.length?'Press Play to read the audio signals.':'Add !vplot[pressure slip] to inspect named formulas.',left,top+22);return;
  }
  const end=Math.max(seconds,...traces.map(t=>t.points.at(-1)?.t??0)),start=end-seconds;
  traces.forEach((trace,index)=>{
    const y0=top+index*row+16,y1=top+(index+1)*row-27,points=trace.points.filter(p=>p.t>=start&&p.t<=end);
    let low=Infinity,high=-Infinity;for(const p of points){low=Math.min(low,p.low);high=Math.max(high,p.high);}
    if(!points.length)low=high=0;
    const magnitude=Math.max(.01,Math.abs(low),Math.abs(high))*1.1;
    const x=(t:number)=>left+(t-start)/seconds*(right-left),y=(value:number)=>y0+(1-value/magnitude)*.5*(y1-y0);
    ctx.strokeStyle='#294037';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,y(0));ctx.lineTo(right,y(0));ctx.stroke();
    ctx.fillStyle='#7d968a';ctx.fillText(magnitude.toPrecision(2),inset+5,y0+4);ctx.fillText('0',left-18,y(0)+4);ctx.fillText((-magnitude).toPrecision(2),inset+5,y1+4);
    ctx.fillStyle=colors[index%4];ctx.fillText(trace.label,left,y0-12);
    ctx.textAlign='right';ctx.fillText('min '+low.toPrecision(3)+'   max '+high.toPrecision(3),right,y0-12);ctx.textAlign='left';
    ctx.strokeStyle=colors[index%4];ctx.beginPath();
    for(let i=0;i<points.length;i++){const p=points[i];ctx.moveTo(x(p.t),y(p.low));ctx.lineTo(x(p.t),y(p.high));if(i){ctx.moveTo(x(points[i-1].t),y(points[i-1].value));ctx.lineTo(x(p.t),y(p.value));}}
    ctx.stroke();ctx.fillStyle='#7d968a';ctx.fillText(start.toFixed(seconds<1?3:1)+' s',left,y1+16);ctx.textAlign='right';ctx.fillText(end.toFixed(seconds<1?3:1)+' s',right,y1+16);ctx.textAlign='left';
  });
}
