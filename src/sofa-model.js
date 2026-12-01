/* Shared, metre-scaled upholstered sofa for the overview and walkthrough. */
(function(){'use strict';
function build(T,{w=3.5,oak,plum,sage,linen,corner=false}){
 const soft=window.SoftFurnishings.make(T),L=-w/2,sx=L+.46,sz=.94;
 const sofa=new T.Group();sofa.name='sofa';sofa.userData.furniture='sofa';sofa.userData.seatYaw=Math.PI/2;sofa.userData.unifiedSofa=true;
 function add(o,name,x,y,z){o.name=name;o.position.set(x,y,z);sofa.add(o);o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});return o;}
 // A recessed timber underframe, padded rails and individually sewn cushions.
 add(soft.upholstery(.83,.26,1.95,plum,.065),'padded-sofa-base',sx,.325,sz);
 for(const dx of [-.31,.31])for(const dz of [-.77,.77])add(new T.Mesh(new T.CylinderGeometry(.025,.033,.20,20),oak),'tapered-walnut-leg',sx+dx,.10,sz+dz);
 add(soft.upholstery(.20,.64,1.96,plum,.065),'padded-sofa-back',L+.12,.72,sz);
 for(const [i,dz] of [-.89,.89].entries())add(soft.upholstery(.90,.34,.19,plum,.075),'rounded-arm-'+i,sx,.61,sz+dz);
 for(const [i,dz] of [-.415,.415].entries()){
  add(soft.cushion(.68,.22,.80,plum,2+i,true),'seat-cushion-'+i,L+.52,.55,sz+dz);
  const back=add(soft.cushion(.24,.55,.80,plum,4+i),'back-cushion-'+i,L+.27,.84,sz+dz);back.rotation.z=.10;
 }
 const accent=add(soft.cushion(.20,.40,.42,sage,3),'sage-loose-pillow',L+.44,.80,sz-.51);accent.rotation.set(-.13,.05,.22);
 const lumbar=add(soft.cushion(.17,.29,.45,linen,7),'linen-lumbar-pillow',L+.44,.735,sz+.34);
 lumbar.rotation.set(.17,-.12,.34);

 // The throw follows the arm profile, then hangs freely on both sides.
 const armZ=sz+.89;
 const profile=new T.CatmullRomCurve3([
  [-.128,.64],[-.109,.72],[-.075,.783],[-.034,.802],[.032,.801],
  [.071,.781],[.099,.742],[.116,.654],[.127,.501],
 ].map(([z,y])=>new T.Vector3(0,y,z)));
 const nx=44,nz=36,stride=nx+1,count=stride*(nz+1),pos=[],uv=[],idx=[];
 const width=.49,pattern=new T.Vector3();
 const length=profile.getLength();
 function point(u,v){
  profile.getPointAt(v,pattern);
  const freeEdge=Math.pow(Math.abs(v-.5)*2,2.4);
  const wave=Math.sin(u*17+1.3*Math.sin(v*8)+v*3);
  const secondFold=Math.sin(u*31-v*5);
  const crease=.0035*wave+.002*secondFold;
  const x=L+.26+u*width+.014*Math.sin(v*4+u*3);
  const y=pattern.y+crease+(v*v*v)*(.011*secondFold-.012*u);
  const z=armZ+pattern.z+freeEdge*(.018*wave+.003*secondFold);
  return [x,y,z];
 }
 for(const lower of [false,true])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/nz,p=point(u,v);
  if(lower)p[1]-=.007;
  pos.push(...p);
  uv.push(u*width,v*length);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*stride+i,b=k+count;idx.push(k,k+stride,k+1,k+1,k+stride,k+stride+1,b,b+1,b+stride,b+1,b+stride+1,b+stride);}
 const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=nz;j++)edge.push(j*stride+nx);for(let i=nx-1;i>=0;i--)edge.push(nz*stride+i);for(let j=nz-1;j>0;j--)edge.push(j*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];idx.push(a,b,a+count,b,b+count,a+count);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.userData.metricUV=true;
 const throwMat=linen.clone();
 throwMat.color.set('#bda991');
 throwMat.roughness=1;
 add(new T.Mesh(g,throwMat),'folded-woven-sofa-throw',0,0,0);
 const hem=throwMat.clone();hem.color.multiplyScalar(.88);const pts=edge.filter((_,i)=>i%2===0).map(i=>new T.Vector3(pos[i*3],pos[i*3+1]-.0035,pos[i*3+2]));
 add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),128,.0015,5,true),hem),'throw-stitched-edge',0,0,0);
 const fringe=[];
 for(let i=0;i<34;i++){
  const [x,y,z]=point((i+.5)/34,1);
  fringe.push(x,y-.004,z,x+.004*Math.sin(i),y-.027-.006*(i%4)/3,z+.003*Math.cos(i));
 }
 const threads=new T.BufferGeometry();
 threads.setAttribute('position',new T.Float32BufferAttribute(fringe,3));
 add(new T.LineSegments(threads,new T.LineBasicMaterial({color:hem.color})),'throw-fringe',0,0,0);
 if(corner)add(soft.cushion(1.12,.35,.77,plum,3,true),'chaise-cushion',L+1.05,.51,sz-.58);
 return sofa;
}
window.ObitaSofa={build};})();
