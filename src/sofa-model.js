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
 const lumbar=add(soft.cushion(.17,.26,.47,linen,7),'linen-lumbar-pillow',L+.46,.73,sz+.43);lumbar.rotation.z=.17;
 // A folded woven throw lies on the front of the seat, with one short gravity-led hem.
 const nx=32,nz=24,stride=nx+1,count=stride*(nz+1),pos=[],uv=[],idx=[];
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function point(u,v){const drop=smooth((u-.78)/.22);return [L+.38+Math.min(u/.76,1)*.515+Math.max(0,(u-.76)/.24)*.025,.665+.008*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+.002*Math.sin(v*18+u*7)-.18*drop,sz+.30+v*.43];}
 for(const lower of [false,true])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=point(i/nx,j/nz);if(lower)p[1]-=.008;pos.push(...p);uv.push(i/nx*.54,j/nz*.43);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*stride+i,b=k+count;idx.push(k,k+stride,k+1,k+1,k+stride,k+stride+1,b,b+1,b+stride,b+1,b+stride+1,b+stride);}
 const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=nz;j++)edge.push(j*stride+nx);for(let i=nx-1;i>=0;i--)edge.push(nz*stride+i);for(let j=nz-1;j>0;j--)edge.push(j*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];idx.push(a,b,a+count,b,b+count,a+count);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.userData.metricUV=true;
 add(new T.Mesh(g,linen),'folded-woven-sofa-throw',0,0,0);
 const hem=linen.clone();hem.color.multiplyScalar(.91);const pts=edge.filter((_,i)=>i%2===0).map(i=>new T.Vector3(pos[i*3],pos[i*3+1]-.002,pos[i*3+2]));
 add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),128,.0015,5,true),hem),'throw-stitched-edge',0,0,0);
 for(let i=0;i<19;i++){const p=point(1,(i+.5)/19),curve=new T.CatmullRomCurve3([new T.Vector3(...p),new T.Vector3(p[0]+.002,p[1]-.014,p[2]),new T.Vector3(p[0]+.003,p[1]-.025,p[2]+.001*Math.sin(i))]);add(new T.Mesh(new T.TubeGeometry(curve,4,.0012,4,false),linen),'throw-fringe-'+i,0,0,0);}
 if(corner)add(soft.cushion(1.12,.35,.77,plum,3,true),'chaise-cushion',L+1.05,.51,sz-.58);
 return sofa;
}
window.ObitaSofa={build};})();
