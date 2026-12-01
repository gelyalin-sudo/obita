/* One upholstered bed for the dollhouse preview and the free walkthrough. */
(function(){'use strict';
function build(T,{w=3.5,d=19.55/3.5,oak,linen,plum,throwFabric=plum}){
 const soft=window.SoftFurnishings.make(T),L=-w/2,z=-d/2+1.30,x=L+1.17;
 const bed=new T.Group();bed.name='bed';bed.userData.furniture='bed';bed.userData.seatYaw=Math.PI/2;bed.userData.unifiedBed=true;
 function add(o,name,x=0,y=0,z=0){o.name=name;o.position.set(x,y,z);bed.add(o);o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});return o;}
 add(new T.Mesh(window.RoomCraft.edgeBox(T,2.1,.36,1.68,.014),oak),'walnut-bed-base',x,.27,z);
 add(soft.upholstery(2.05,.23,1.62,linen,.055),'rounded-tailored-mattress',x,.50,z);
 add(soft.upholstery(.15,1.16,1.77,linen,.045),'upholstered-bed-headboard',L+.11,.88,z);
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

 // Give the fabric a visible edge thickness and keep weave coordinates in metres.
 function textile(name,material,point,width,length,thickness,nx,nz){
  const stride=nx+1,count=stride*(nz+1),positions=[],uv=[],indices=[];
  for(const bottom of [false,true])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/nz,[px,py,pz]=point(u,v);
   positions.push(px,py-(bottom?thickness:0),pz);
   uv.push(u*width,v*length);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const a=j*stride+i,b=a+count;
   indices.push(a,a+stride,a+1,a+1,a+stride,a+stride+1,b,b+1,b+stride,b+1,b+stride+1,b+stride);
  }
  const edge=[];
  for(let i=0;i<=nx;i++)edge.push(i);
  for(let j=1;j<=nz;j++)edge.push(j*stride+nx);
  for(let i=nx-1;i>=0;i--)edge.push(nz*stride+i);
  for(let j=nz-1;j>0;j--)edge.push(j*stride);
  for(let i=0;i<edge.length;i++){
   const a=edge[i],b=edge[(i+1)%edge.length];
   indices.push(a,b,a+count,b,b+count,a+count);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData.metricUV=true;
  add(new T.Mesh(geometry,material),name);
  const seam=material.clone();
  seam.color.multiplyScalar(.86);
  const points=edge.filter((_,i)=>i%2===0).map(i=>new T.Vector3(
   positions[i*3],positions[i*3+1]-thickness/2,positions[i*3+2]));
  const piping=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),160,.0027,5,true);
  add(new T.Mesh(piping,seam),name+'-hem');
 }

 function duvet(u,v){
  const side=smooth((Math.abs(v-.5)-.409)/.091);
  const foot=smooth((u-.88)/.12);
  const loft=.047*Math.sin(Math.PI*u)**.65*Math.sin(Math.PI*v)**.4;
  const fold=.012*Math.sin(18*u+4*v+.8*Math.sin(v*10))*(.4+.6*side);
  const corner=.014*Math.sin(24*u+v*9)*side+.009*Math.sin(32*v)*foot;
  const drop=Math.max(side*.165,foot*.15);
  return [L+.27+u*(1.96+.014*Math.sin(19*v)*foot),.653+loft+fold+corner-drop,z+(v-.5)*(1.79+.021*Math.cos(u*15)*side)];
 }
 textile('lofted-duvet',linen,duvet,1.96,1.79,.024,54,42);
 add(soft.upholstery(.23,.066,1.59,linen,.025),'duvet-turned-top',L+.52,.682,z);
 for(const [i,dz] of [-.41,.41].entries()){
  const pillow=add(soft.cushion(.55,.29,.67,linen,2+i),'sleeping-pillow-'+i,L+.39,.779,z+dz);
  pillow.rotation.set(i?.07:-.05,0,.42);
  const accent=add(soft.cushion(.23,.36,.42,plum,5+i),'accent-pillow-'+i,L+.69,.795,z+dz);
  accent.rotation.set(i?-.07:.11,.07,.31);
 }
 function throwPoint(u,v){
  const hanging=smooth((Math.abs(v-.5)-.437)/.063);
  const folds=(.010+.018*hanging)*Math.sin(u*16+v*5+1.1*Math.sin(v*11+u*3));
  return [L+1.59+u*.55+.011*Math.sin(v*8+u*3),.722+folds-.245*hanging,z+(v-.5)*1.88];
 }
 textile('draped-foot-throw',throwFabric,throwPoint,.55,1.88,.014,46,48);
 const fringe=[];
 for(const side of [0,1])for(let i=0;i<32;i++){
  const [px,py,pz]=throwPoint((i+.5)/32,side);
  fringe.push(px,py-.007,pz,px+.006*Math.sin(i),py-.041-(i%3)*.005,pz+(side-.5)*.012);
 }
 const threads=new T.BufferGeometry();
 threads.setAttribute('position',new T.Float32BufferAttribute(fringe,3));
 bed.add(new T.LineSegments(threads,new T.LineBasicMaterial({color:throwFabric.color})));

 return bed;
}
window.ObitaBed={build};})();
