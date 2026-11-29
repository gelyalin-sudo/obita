/* One upholstered bed for the dollhouse preview and the free walkthrough. */
(function(){'use strict';
function build(T,{w=3.5,d=19.55/3.5,oak,linen,plum,throwFabric=plum}){
 const soft=window.SoftFurnishings.make(T),L=-w/2,z=-d/2+1.30,x=L+1.17;
 const bed=new T.Group();bed.name='bed';bed.userData.furniture='bed';bed.userData.seatYaw=Math.PI/2;bed.userData.unifiedBed=true;
 function add(o,name,x=0,y=0,z=0){o.name=name;o.position.set(x,y,z);bed.add(o);o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});return o;}
 add(new T.Mesh(window.RoomCraft.edgeBox(T,2.1,.36,1.68,.014),oak),'walnut-bed-base',x,.27,z);
 add(soft.upholstery(2.05,.23,1.62,linen,.055),'rounded-tailored-mattress',x,.50,z);
 add(soft.upholstery(.15,1.16,1.77,linen,.045),'upholstered-bed-headboard',L+.11,.88,z);
 // Neatly made, lightly filled duvet: level centre and short, even hems.
 const nx=44,nz=40,stride=nx+1,count=stride*(nz+1),pos=[],uv=[],ind=[],smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function top(u,v){const side=smooth((Math.abs(v-.5)-.445)/.055),foot=smooth((u-.96)/.04),loft=.014*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),ripple=.0015*Math.sin(u*15)*Math.sin(v*Math.PI);return [L+.29+u*1.94,.656+loft+ripple-Math.max(side*.12,foot*.11),z+(v-.5)*1.74];}
 for(const lower of [false,true])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=top(i/nx,j/nz);if(lower)p[1]-=.014;pos.push(...p);uv.push(i/nx*1.94,j/nz*1.74);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*stride+i;ind.push(k,k+stride,k+1,k+1,k+stride,k+stride+1);const b=k+count;ind.push(b,b+1,b+stride,b+1,b+stride+1,b+stride);}
 const edge=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=nz;j++)edge.push(j*stride+nx);for(let i=nx-1;i>=0;i--)edge.push(nz*stride+i);for(let j=nz-1;j>0;j--)edge.push(j*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];ind.push(a,b,a+count,b,b+count,a+count);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();geo.userData.metricUV=true;
 add(new T.Mesh(geo,linen),'neatly-tucked-duvet');
 const seam=linen.clone();seam.color.multiplyScalar(.94);const pts=edge.filter((_,i)=>i%2===0).map(i=>new T.Vector3(pos[i*3],pos[i*3+1]-.006,pos[i*3+2]));
 add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),200,.002,5,true),seam),'duvet-tailored-hem');
 add(soft.upholstery(.20,.028,1.60,linen,.01),'duvet-turned-top',L+.55,.679,z);
 for(const [i,dz] of [-.41,.41].entries()){
  const pillow=add(soft.cushion(.55,.18,.67,linen,0),'sleeping-pillow-'+i,L+.46,.76,z+dz);pillow.rotation.z=-.06;
  const accent=add(soft.cushion(.19,.30,.41,plum,0),'accent-pillow-'+i,L+.72,.817,z+dz);accent.rotation.z=-.12;
 }
 add(soft.upholstery(.48,.037,1.55,throwFabric,.012),'folded-foot-throw',L+1.88,.697,z);

 return bed;
}
window.ObitaBed={build};})();
