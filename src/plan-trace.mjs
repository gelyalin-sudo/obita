import {validPolygon,signedArea} from './plan-core.mjs';
// Extract geometry from pixels, independently of language-model coordinates.
// This conservative pass targets crisp, axis-aligned architectural plans.
export function traceRooms({width:w,height:h,data}){
 if(w<32||h<32||w*h>2500000||data?.length!==w*h*4)return {rooms:[],warnings:['Не удалось выделить стены исходника.']};
 const n=w*h,ink=new Uint8Array(n),mask=new Uint8Array(n),minRun=Math.max(10,Math.round(Math.min(w,h)*.02)),gap=Math.round(Math.min(w,h)*.28);
 for(let i=0;i<n;i++){const k=i*4,a=data[k+3]/255,r=data[k]*a+255*(1-a),g=data[k+1]*a+255*(1-a),b=data[k+2]*a+255*(1-a),max=Math.max(r,g,b),min=Math.min(r,g,b);ink[i]=max<155||max-min>75&&min<165?1:0;}
 // Discard isolated labels and symbols before closing gaps: otherwise tall letters
 // can connect to walls and become artificial partitions.
 const seen=new Uint8Array(n),component=new Int32Array(n);
 for(let start=0;start<n;start++){if(!ink[start]||seen[start])continue;let head=0,tail=1,minX=w,maxX=0,minY=h,maxY=0;component[0]=start;seen[start]=1;
 while(head<tail){const p=component[head++],x=p%w,y=Math.floor(p/w);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy,q=yy*w+xx;if(xx>=0&&xx<w&&yy>=0&&yy<h&&ink[q]&&!seen[q]){seen[q]=1;component[tail++]=q;}}}
 if(Math.max(maxX-minX,maxY-minY)<Math.min(w,h)*.1)for(let i=0;i<tail;i++)ink[component[i]]=0;
 }
 // Long strokes distinguish walls/windows from furniture outlines and letters.
 const horizontal=new Uint8Array(n),verticalMask=new Uint8Array(n);
 function strokes(vertical,target){const count=vertical?w:h,length=vertical?h:w,idx=(a,b)=>vertical?b*w+a:a*w+b;
 for(let a=0;a<count;a++){let start=-1;for(let b=0;b<=length;b++){const on=b<length&&ink[idx(a,b)];if(on&&start<0)start=b;if(!on&&start>=0){if(b-start>=minRun){const widths=[.25,.5,.75].map(t=>{const pos=Math.floor(start+(b-start-1)*t);let low=a,high=a;while(low>0&&ink[idx(low-1,pos)])low--;while(high<count-1&&ink[idx(high+1,pos)])high++;return high-low+1;}).sort((x,y)=>x-y);if(b-start>=widths[0]*2)for(let c=start;c<b;c++)target[idx(a,c)]=1;}start=-1;}}}}
 strokes(false,horizontal);strokes(true,verticalMask);
 // Directional anchors prevent false partitions through open hallways. Cross-wall
 // anchors are allowed only when the gap has a visible pale neutral opening strip.
 for(let i=0;i<n;i++)mask[i]=horizontal[i]||verticalMask[i];
 function bridge(vertical){const target=vertical?verticalMask:horizontal,count=vertical?w:h,length=vertical?h:w,idx=(a,b)=>vertical?b*w+a:a*w+b;for(let a=0;a<count;a++){let last=-1,run=0;for(let b=0;b<length;b++){if(mask[idx(a,b)]){if(last>=0&&b-last-1<=gap&&b-last>1&&run>=6){let end=b;while(end<length&&mask[idx(a,end)])end++;if(end-b>=6){let neutral=0;for(let c=last+1;c<b;c++){const k=idx(a,c)*4,m=Math.max(data[k],data[k+1],data[k+2]),l=Math.min(data[k],data[k+1],data[k+2]);if(m-l<14&&l>180)neutral++;}
 const left=Math.max(0,last-Math.floor(run/2)),right=Math.floor((b+end-1)/2);
 const anchor=(pos,thickness)=>{if(target[idx(a,pos)])return true;let low=a,high=a;while(low>0&&ink[idx(low-1,pos)])low--;while(high<count-1&&ink[idx(high+1,pos)])high++;return Math.min(a-low,high-a)<=thickness*1.5;};
 const directional=target[idx(a,left)]&&target[idx(a,right)];
 if(directional||neutral/(b-last-1)>.8&&anchor(left,run)&&anchor(right,end-b))for(let c=last+1;c<b;c++)mask[idx(a,c)]=1;
 }}run=b===last+1?run+1:1;last=b;}}}}
 bridge(false);bridge(true);
 const labels=new Int32Array(n),queue=new Int32Array(n),regions=[];let label=0;
 for(let start=0;start<n;start++){if(mask[start]||labels[start])continue;label++;let tail=1,head=0,touch=false,sx=0,sy=0;queue[0]=start;labels[start]=label;
 while(head<tail){const p=queue[head++],x=p%w,y=Math.floor(p/w);sx+=x;sy+=y;if(x===0||y===0||x===w-1||y===h-1)touch=true;for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&!mask[q]&&!labels[q]){labels[q]=label;queue[tail++]=q;}}
 if(!touch&&tail>n*.006&&tail<n*.85)regions.push({label,size:tail,cx:sx/tail,cy:sy/tail});
 }
 const rooms=[];
 for(const r of regions){
  const edges=new Map();const add=(a,b)=>{if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b);};const vertex=(x,y)=>y*(w+1)+x;
  let seed=null,nearest=Infinity;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(labels[p]!==r.label)continue;const d=(x-r.cx)**2+(y-r.cy)**2;if(d<nearest){nearest=d;seed={x:(x+.5)/w,y:(y+.5)/h};}
   if(y===0||labels[p-w]!==r.label)add(vertex(x,y),vertex(x+1,y));
   if(x===w-1||labels[p+1]!==r.label)add(vertex(x+1,y),vertex(x+1,y+1));
   if(y===h-1||labels[p+w]!==r.label)add(vertex(x+1,y+1),vertex(x,y+1));
   if(x===0||labels[p-1]!==r.label)add(vertex(x,y+1),vertex(x,y));
  }
  const loops=[];while(edges.size){const start=edges.keys().next().value;let at=start;const path=[];for(let limit=0;limit<n;limit++){path.push({x:at%(w+1),y:Math.floor(at/(w+1))});const next=edges.get(at);if(!next)break;const to=next.pop();if(!next.length)edges.delete(at);at=to;if(at===start){loops.push(path);break;}}}
  loops.sort((a,b)=>Math.abs(signedArea(b))-Math.abs(signedArea(a)));if(!loops.length)continue;
  let p=loops[0];p=p.filter((v,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return (v.x-a.x)*(b.y-v.y)!==(v.y-a.y)*(b.x-v.x);});
  if(p.length>4){let far=1;for(let i=2;i<p.length;i++)if(distance(p[0],p[i])>distance(p[0],p[far]))far=i;p=[...simplify(p.slice(0,far+1),2).slice(0,-1),...simplify([...p.slice(far),p[0]],2).slice(0,-1)];}
  p=alignRasterEdges(p);const points=p.map(v=>({x:v.x/w,y:v.y/h}));if(!validPolygon(points))continue;
  rooms.push({id:'region-'+(rooms.length+1),points,seed,pixelArea:r.size});
 }
 return {rooms:rooms.slice(0,30),warnings:['Контуры выделены по линиям изображения; дверные и оконные разрывы замкнуты автоматически. Проверьте проёмы и открытые зоны.']};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function simplify(p,tolerance){if(p.length<=2)return p;const a=p[0],b=p.at(-1),dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;let max=0,index=0;for(let i=1;i<p.length-1;i++){const t=den?Math.max(0,Math.min(1,((p[i].x-a.x)*dx+(p[i].y-a.y)*dy)/den)):0,d=Math.hypot(p[i].x-a.x-t*dx,p[i].y-a.y-t*dy);if(d>max){max=d;index=i;}}return max>tolerance?[...simplify(p.slice(0,index+1),tolerance).slice(0,-1),...simplify(p.slice(index),tolerance)]:[a,b];}

function alignRasterEdges(points){
 const p=points.map(v=>({...v}));
 for(const [axis,other] of [['x','y'],['y','x']]){const parent=p.map((_,i)=>i),root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
 for(let i=0;i<p.length;i++){const j=(i+1)%p.length;if(Math.abs(p[i][axis]-p[j][axis])<=2&&Math.abs(p[i][other]-p[j][other])>4)parent[root(j)]=root(i);}
 const groups=new Map();p.forEach((v,i)=>{const id=root(i);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(i);});for(const ids of groups.values()){const value=ids.reduce((sum,i)=>sum+p[i][axis],0)/ids.length;for(const i of ids)p[i][axis]=value;}
 }
 return p.filter((v,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return Math.abs((v.x-a.x)*(b.y-v.y)-(v.y-a.y)*(b.x-v.x))>1e-8;});
}
