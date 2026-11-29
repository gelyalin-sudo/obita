/* Metre-scale manufactured edges and woven pile, authored for the approved apartment. */
(function(){'use strict';
function edgeBox(T,a,b,c,r=.002){
 r=Math.min(r,a*.18,b*.18,c*.18);const g=new T.BoxGeometry(a,b,c,8,8,8),p=g.attributes.position,n=g.attributes.normal,half=[a/2,b/2,c/2];
 for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map((v,k)=>{const h=half[k],j=Math.round((v/h+1)*4);return [-h,-h+r*.15,-h+r*.5,-h+r,0,h-r,h-r*.5,h-r*.15,h][j];}),inner=q.map((v,k)=>Math.max(-half[k]+r,Math.min(half[k]-r,v))),delta=q.map((v,k)=>v-inner[k]),len=Math.hypot(...delta)||1;for(let k=0;k<3;k++)q[k]=inner[k]+delta[k]/len*r;p.setXYZ(i,...q);n.setXYZ(i,...delta.map(v=>v/len));}
 g.userData.manufacturedEdge=true;return g;
}
function pile(T,parent,center,width,depth,color){
 const positions=[],normals=[],colors=[];let seed=864;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},base=new T.Color(color);
 // Short closed wool loops, one draw call. Kept below 4 mm to avoid furry carpet silhouettes.
 for(let i=0;i<Math.round(width*depth*1800);i++){const x=center[0]+(rand()-.5)*(width-.025),z=center[2]+(rand()-.5)*(depth-.025),y=center[1],h=.0015+rand()*.0025,ang=rand()*6.283,s=.0016,dx=Math.cos(ang)*s,dz=Math.sin(ang)*s;const pts=[[x-dx,y,z-dz],[x,y+h,z],[x+dx,y,z+dz]],shade=.88+rand()*.18;
  for(let j=0;j<2;j++){const A=pts[j],B=pts[j+1],vx=-Math.sin(ang)*.0007,vz=Math.cos(ang)*.0007;for(const v of [[A[0]-vx,A[1],A[2]-vz],[A[0]+vx,A[1],A[2]+vz],[B[0]+vx,B[1],B[2]+vz],[A[0]-vx,A[1],A[2]-vz],[B[0]+vx,B[1],B[2]+vz],[B[0]-vx,B[1],B[2]-vz]]){positions.push(...v);normals.push(0,1,0);colors.push(base.r*shade,base.g*shade,base.b*shade);}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});m.userData.envMultiplier=.35;const o=new T.Mesh(g,m);o.name='woven-wool-loops';o.receiveShadow=true;o.userData.skipBake=true;parent.add(o);
}
function enrich(T,p,type,{w,d,data}={}){
 const rigid=[];p.traverse(o=>{if(!o.isMesh||o.isReflector||o.geometry.type!=='BoxGeometry'||Array.isArray(o.material))return;const q=o.geometry.parameters;if(!q||q.widthSegments>1||o.material.transparent||o.material.userData?.interiorSurface==='rug')return;const dims=[q.width,q.height,q.depth];if(Math.min(...dims)<.008||Math.max(...dims)>2.65||o.position.y<0)return;rigid.push(o);});
 for(const o of rigid){const q=o.geometry.parameters;o.geometry=edgeBox(T,q.width,q.height,q.depth,.0017);window.InteriorSurfaces?.uv(o.geometry,o.material);}
 if(type==='living'){
  const rug=p.getObjectByName('rug');if(rug)pile(T,rug,[-.15,.038,.72],2.28,2.18,'#c5b9a2');
  // An upholstered headboard has a sewn perimeter rather than a solid plastic edge.
  const bed=p.getObjectByName('bed');if(bed){const L=-w/2,z=-d/2+1.30,pts=[];for(let i=0;i<=80;i++){const t=i/80*Math.PI*2;pts.push(new T.Vector3(L+.192,.88+Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.14)*.545,z+Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.14)*.845));}const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),160,.0015,5,true);const seam=new T.Mesh(geo,window.InteriorSurfaces.material(T,'linen','#c7bdac'));seam.name='headboard-sewn-welt';bed.add(seam);}
 }
 if(type==='hall'){
  const mat=p.getObjectByName('entry-mat');if(mat)pile(T,p,[0,.021,d/2-.39],.75,.44,'#8e8574');
  const ward=p.getObjectByName('wardrobe'),leaf=p.getObjectByName('storage-leaf');
  if(ward&&leaf){const metal=new T.MeshStandardMaterial({color:'#a9aaa4',metalness:.8,roughness:.28});for(const y of [.28,1.22,2.16]){const hinge=new T.Mesh(edgeBox(T,.028,.064,.042,.001),metal);hinge.name='concealed-door-hinge';hinge.position.set(.027,y,.023);leaf.add(hinge);const screw=new T.Mesh(new T.CylinderGeometry(.003,.003,.003,12),metal);screw.rotation.z=Math.PI/2;screw.position.set(.009,y+.018,.023);leaf.add(screw);}}
 }
 p.userData.craftRevision=8;
}
window.RoomCraft={enrich,edgeBox};})();
