/* Authored upholstery and hanging-cloth geometry; all dimensions in metres.
 * Closed cushions, metre-scaled UVs, local folds instead of uniform displacement. */
(function(){'use strict';
function make(T){
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 function geometry(pos,uv,indices){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();g.userData.metricUV=true;return g;}
 function mesh(parent,g,m,name){const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function piping(parent,points,mat,r=.0016,closed=true){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal');const m=mat.clone();m.color.multiplyScalar(.91);const seam=mesh(parent,new T.TubeGeometry(curve,Math.max(32,points.length*2),r,5,closed),m,'tailored-piping');seam.castShadow=false;return seam;}
 function corner(x,z,hw,hd,r){const ix=clamp(x,-hw+r,hw-r),iz=clamp(z,-hd+r,hd-r),dx=x-ix,dz=z-iz,len=Math.hypot(dx,dz);if(len>r){x=ix+dx/len*r;z=iz+dz/len*r;}return [x,z];}
 function cushion(a,b,c,mat,seed=0,firm=false){
  const root=new T.Group();root.name=firm?'seat-cushion':'loose-cushion';
  const thin=a<=b&&a<=c?0:b<=c?1:2,thickness=[a,b,c][thin],w=thin===0?c:a,d=thin===1?c:b;
  // This mapping retains orientation: the positive face points out of the thin axis.
  const point=(u,n,v)=>thin===0?[n,v,u]:thin===1?[u,n,v]:[u,v,n];
  const nx=32,nz=28,stride=nx+1,count=stride*(nz+1),pos=[],uv=[],ind=[],rim=[];
  const radius=Math.min(w,d)*.10,edge=firm?thickness*.26:.007;
  function surface(u,v,sign){
   let [x,z]=corner(u*w/2,v*d/2,w/2,d/2,radius);
   const envelope=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),firm?.45:.38);
   let h=edge+(thickness/2-edge)*envelope;
   const nearEdge=Math.exp(-Math.pow((1-Math.max(Math.abs(u),Math.abs(v)))/.22,2));
   const crease=.0035*Math.sin(v*25+u*4+seed)*nearEdge*Math.sin(Math.PI*(u+1)/2);
   const dent=(firm?.007:.012)*Math.exp(-((u-.18*Math.sin(seed))**2/.17+(v+.12)**2/.32));
   h=Math.max(edge*.8,h+crease-dent*envelope);
   x+=.003*Math.sin(v*4+seed)*(1-u*u);z+=.003*Math.sin(u*5+seed)*(1-v*v);
   return point(x,sign*h,z);
  }
  for(const sign of [1,-1])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/nz*2-1;pos.push(...surface(u,v,sign));uv.push((u+1)*w/2,(v+1)*d/2);}
  function tri(a,b,c,axis,positive){const A=new T.Vector3().fromArray(pos,a*3),B=new T.Vector3().fromArray(pos,b*3),C=new T.Vector3().fromArray(pos,c*3);const n=B.sub(A).cross(C.sub(A));if(n.getComponent(axis)*(positive?1:-1)<0)ind.push(a,c,b);else ind.push(a,b,c);}
  for(let side=0;side<2;side++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=side*count+j*stride+i;tri(k,k+stride,k+1,thin,!side);tri(k+1,k+stride,k+stride+1,thin,!side);}
  const boundary=[];for(let i=0;i<=nx;i++)boundary.push(i);for(let j=1;j<=nz;j++)boundary.push(j*stride+nx);for(let i=nx-1;i>=0;i--)boundary.push(nz*stride+i);for(let j=nz-1;j>0;j--)boundary.push(j*stride);
  for(let k=0;k<boundary.length;k++){const a=boundary[k],b=boundary[(k+1)%boundary.length],pa=new T.Vector3().fromArray(pos,a*3),pb=new T.Vector3().fromArray(pos,b*3);const center=pa.clone().add(pb).multiplyScalar(.5);center.setComponent(thin,0);const n=new T.Vector3().fromArray(pos,(a+count)*3).sub(pa).cross(pb.clone().sub(pa));if(n.dot(center)>0)ind.push(a,a+count,b,b,a+count,b+count);else ind.push(a,b,a+count,b,b+count,a+count);if(k%2===0){pa.setComponent(thin,0);rim.push(pa.toArray());}}
  mesh(root,geometry(pos,uv,ind),mat,'sewn-cushion-cover');piping(root,rim,mat,firm?.0019:.0014);root.userData.softDimensions={a,b,c};return root;
 }
 function upholstery(a,b,c,mat,r=.05){
  const root=new T.Group();root.name='padded-upholstery';r=Math.min(r,a*.45,b*.45,c*.45);const size=[a,b,c],pos=[],uv=[],ind=[],walkIndex=[];
  function samples(half){const list=[];for(let j=0;j<=20;j++)list.push(-half+j*half/10);for(let i=0;i<=4;i++)list.push(-half+r*i/4);list.push(0);for(let i=4;i>=0;i--)list.push(half-r*i/4);return [...new Set(list)].sort((a,b)=>a-b);}
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const uAxis=(axis+1)%3,vAxis=(axis+2)%3,us=samples(size[uAxis]/2),vs=samples(size[vAxis]/2),start=pos.length/3;
   for(const v of vs)for(const u of us){const p=new T.Vector3();p.setComponent(axis,sign*size[axis]/2);p.setComponent(uAxis,u);p.setComponent(vAxis,v);const inner=p.clone();for(let q=0;q<3;q++)inner.setComponent(q,clamp(p.getComponent(q),-size[q]/2+r,size[q]/2-r));const n=p.clone().sub(inner).normalize();p.copy(inner).addScaledVector(n,r);const bulge=.0035*Math.sin(Math.PI*(u/size[uAxis]+.5))*Math.sin(Math.PI*(v/size[vAxis]+.5));const edge=Math.max(Math.abs(u/size[uAxis]*2),Math.abs(v/size[vAxis]*2)),crease=.0014*Math.exp(-Math.pow((edge-.80)/.17,2))*Math.sin(u*85+v*17+axis*2)*Math.exp(-Math.pow((v/size[vAxis]-.25)/.22,2));p.addScaledVector(n,bulge+crease);pos.push(...p.toArray());uv.push(u+size[uAxis]/2,v+size[vAxis]/2);}
   for(let j=0;j<vs.length-1;j++)for(let i=0;i<us.length-1;i++){const k=start+j*us.length+i;if(sign>0)ind.push(k,k+1,k+us.length,k+1,k+us.length+1,k+us.length);else ind.push(k,k+us.length,k+1,k+1,k+us.length,k+us.length+1);}
   for(let j=0;j<vs.length-1;j+=2)for(let i=0;i<us.length-1;i+=2){
    const top=start+j*us.length,bottom=start+Math.min(j+2,vs.length-1)*us.length,right=Math.min(i+2,us.length-1);
    if(sign>0)walkIndex.push(top+i,top+right,bottom+i,top+right,bottom+right,bottom+i);
    else walkIndex.push(top+i,bottom+i,top+right,top+right,bottom+i,bottom+right);
   }
  }
  const shell=geometry(pos,uv,ind),p=shell.attributes.position,n=shell.attributes.normal,sums=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(',');for(let i=0;i<p.count;i++){const k=key(i),v=sums.get(k)||new T.Vector3();v.add(new T.Vector3().fromBufferAttribute(n,i));sums.set(k,v);}for(let i=0;i<p.count;i++){const v=sums.get(key(i)).normalize();n.setXYZ(i,v.x,v.y,v.z);}
  // Baked meshes replace their geometry, keeping the original lightmap topology.
  shell.walkIndex=new T.Uint16BufferAttribute(walkIndex,1);
  mesh(root,shell,mat,'tailored-fabric-shell');return root;
 }
 function curtain({width,drop=2.58,top=2.65,center=0,z=0,phase=0,folds=Math.max(4,Math.round(width/.25)),material}){
  const root=new T.Group();root.name='tailored-curtain';const nx=Math.max(60,folds*12),ny=24,pos=[],uv=[],ind=[];
  // Fullness is stored in the cloth's UVs; opening gathers it instead of stretching its weave.
  function at(u,v,currentWidth,currentCenter){
   const edge=Math.sin(Math.PI*u),gather=folds*u+.065*Math.sin(u*6.28+phase)*edge;
   const drift=.80*v*v*Math.sin(u*9+phase)+.22*Math.sin(v*4+phase)*v;
   const q=Math.PI*2*gather+drift;
   const fabricScale=Math.min(1,drop/.9),amp=(.052+.019*v)*(1+.17*Math.sin(u*11+phase))*fabricScale;
   const wave=amp*(Math.sin(q)+.12*Math.sin(2*q+.35));
   const sway=.028*v*v*Math.sin(u*7+phase)*edge;
   const sag=.012*Math.sin(Math.PI*v)*Math.pow(Math.sin(Math.PI*gather),2);
   const flare=Math.min(.022,currentWidth*.055)*v*v*(2*u-1)*edge;
   return [currentCenter+(u-.5)*currentWidth+flare+.016*Math.sin(v*3.8)*edge*Math.sin(u*8+phase),top-v*drop-sag-.004*v**8*(1+Math.sin(q)),z+wave+sway];
  }
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){pos.push(...at(i/nx,j/ny,width,center));uv.push(i/nx*width*1.85,j/ny*drop);if(i<nx&&j<ny){const k=j*(nx+1)+i;ind.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);}}
  const m=material.clone();m.side=T.DoubleSide;m.roughness=.94;if(m.isMeshPhysicalMaterial){m.sheen=.42;m.sheenRoughness=.83;m.sheenColor=new T.Color('#ded7c7');}if(m.normalScale)m.normalScale.set(.18,.18);
  const g=geometry(pos,uv,ind),cloth=mesh(root,g,m,'continuous-curtain-cloth');cloth.castShadow=true;
  const hemMat=m.clone();hemMat.color.multiplyScalar(.975);const trims=[];
  // Actual doubled bands on the header, weighted hem and both finished side edges.
  const strips=[{u0:0,u1:1,v0:0,v1:.025,nu:nx,nv:2,name:'gathered-header'},{u0:0,u1:1,v0:.975,v1:1,nu:nx,nv:2,name:'weighted-bottom-hem'},{u0:0,u1:.009,v0:0,v1:1,nu:1,nv:ny,name:'left-stitched-selvedge'},{u0:.991,u1:1,v0:0,v1:1,nu:1,nv:ny,name:'right-stitched-selvedge'}];
  for(const strip of strips){const hp=[],hu=[],hi=[];for(let j=0;j<=strip.nv;j++)for(let i=0;i<=strip.nu;i++){const u=strip.u0+(strip.u1-strip.u0)*i/strip.nu,v=strip.v0+(strip.v1-strip.v0)*j/strip.nv,p=at(u,v,width,center);p[2]+=.0016;hp.push(...p);hu.push(u*width*1.85,v*drop);if(i<strip.nu&&j<strip.nv){const k=j*(strip.nu+1)+i;hi.push(k,k+1,k+strip.nu+1,k+1,k+strip.nu+2,k+strip.nu+1);}}const hg=geometry(hp,hu,hi);mesh(root,hg,hemMat,strip.name).castShadow=false;trims.push({...strip,g:hg});}
  let previousWidth=width,previousCenter=center;
  root.userData.setPanel=(currentWidth,currentCenter)=>{if(Math.abs(currentWidth-previousWidth)+Math.abs(currentCenter-previousCenter)<.0002)return;previousWidth=currentWidth;previousCenter=currentCenter;
   const p=g.attributes.position;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.setXYZ(j*(nx+1)+i,...at(i/nx,j/ny,currentWidth,currentCenter));p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
   for(const strip of trims){const a=strip.g.attributes.position;for(let j=0;j<=strip.nv;j++)for(let i=0;i<=strip.nu;i++){const u=strip.u0+(strip.u1-strip.u0)*i/strip.nu,v=strip.v0+(strip.v1-strip.v0)*j/strip.nv,p=at(u,v,currentWidth,currentCenter);p[2]+=.0016;a.setXYZ(j*(strip.nu+1)+i,...p);}a.needsUpdate=true;strip.g.computeVertexNormals();strip.g.computeBoundingSphere();strip.g.computeBoundingBox();}
  };
  return root;
 }
 function cover({x0,x1,z0,z1,y,material,drop=.28,endDrop=false,throwBlanket=false}){
  const root=new T.Group();root.name=throwBlanket?'woven-bed-throw':'lofted-duvet';const nx=48,nz=56,pos=[],uv=[],ind=[];
  function at(u,v){const side=smooth((Math.abs(v-.5)-.405)/.095),foot=endDrop?smooth((u-.91)/.09):0;
   const topRipple=.004*Math.sin(u*17+v*6)+.003*Math.sin(v*23+u*4),tension=.008*Math.sin(u*35+v*3)*side;
   const loft=throwBlanket?.009:.025*Math.pow(Math.sin(Math.PI*u)*Math.sin(Math.PI*v),2),turn=throwBlanket?.014*Math.exp(-(((u-.06)/.065)**2)):.025*Math.exp(-(((u-.16)/.055)**2));
   return [x0+u*(x1-x0),y+loft+turn+topRipple+tension-side*drop-foot*.14,z0+v*(z1-z0)];}
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){pos.push(...at(i/nx,j/nz));uv.push(i/nx*(x1-x0),j/nz*(z1-z0));if(i<nx&&j<nz){const k=j*(nx+1)+i;ind.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}}
  const m=material.clone();m.side=T.DoubleSide;mesh(root,geometry(pos,uv,ind),m,'draped-cloth').castShadow=false;
  const edge=[];for(let i=0;i<=48;i++)edge.push(at(i/48,0));for(let j=1;j<=56;j++)edge.push(at(1,j/56));for(let i=47;i>=0;i--)edge.push(at(i/48,1));for(let j=55;j>0;j--)edge.push(at(0,j/56));piping(root,edge,material,throwBlanket?.002:.0045);
  if(throwBlanket){const threads=[];for(let i=0;i<38;i++){const p=at(1,.03+i*.94/37);threads.push(...p,p[0]+.009,p[1]-.055-(i%3)*.006,p[2]+.004*Math.sin(i));}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(threads,3));root.add(new T.LineSegments(g,new T.LineBasicMaterial({color:material.color})));}
  return root;
 }
 return {cushion,upholstery,curtain,cover};
}
window.SoftFurnishings={make};
})();
