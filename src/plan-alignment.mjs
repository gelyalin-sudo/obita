// Conservative raster support check, not a semantic or dimensional guarantee.
// Work in source-image pixels so portrait and landscape plans use the same units.
export function assessContours(rooms,{width,height,data}){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||data?.length!==width*height*4)return {available:false,rooms:[]};
  const mask=new Uint8Array(width*height);let ink=0;
  for(let i=0;i<mask.length;i++){const k=i*4,alpha=data[k+3]/255,luma=(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])*alpha+255*(1-alpha);if(luma<170){mask[i]=1;ink++;}}
  if(ink/mask.length<.002||ink/mask.length>.45)return {available:false,rooms:[]};
  const radius=Math.max(2,Math.min(8,Math.round(Math.min(width,height)*.008)));
  function supported(x,y){for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<width&&yy<height&&mask[yy*width+xx])return true;}return false;}
  return {available:true,rooms:rooms.map(room=>{
    const edges=room.points.map((a,i)=>{const b=room.points[(i+1)%room.points.length],length=Math.hypot((b.x-a.x)*width,(b.y-a.y)*height),n=Math.max(8,Math.min(600,Math.ceil(length/2)));let hits=0;
      for(let k=0;k<n;k++){const t=(k+.5)/n;if(supported(Math.round((a.x+(b.x-a.x)*t)*width),Math.round((a.y+(b.y-a.y)*t)*height)))hits++;}
      return {length,support:hits/n};});
    const total=edges.reduce((n,e)=>n+e.length,0),support=edges.reduce((n,e)=>n+e.support*e.length,0)/(total||1),unsupportedEdges=edges.filter(e=>e.length>radius*4&&e.support<.55).length;
    return {id:room.id,support,unsupportedEdges,suspect:unsupportedEdges>0||support<.7};
  })};
}
