/* Manufactured kitchen details and upholstered dining shells.
 * Authored geometry in metres; no remote dependencies, no lights or interaction changes. */
(function(){'use strict';
function enrich(T,room,context={}){
 if(room.userData.kitchenCraft)return;
 const w=context.w||2.3,d=context.d||9.82/2.3,data=context.data||{},cfg=context.cfg||{},k=room.getObjectByName('kitchen'),table=room.getObjectByName('table'),shelf=room.getObjectByName('shelf');
 let replaced=0,added=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function finish(g){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData.metricUV=true;return g;}
 function mesh(parent,g,m,name,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);added++;return o;}
 function material(color,roughness=.5,metalness=0){return new T.MeshPhysicalMaterial({color,roughness,metalness});}
 function firstMaterial(o){let found=null;o?.traverse(n=>{if(!found&&n.material?.isMeshStandardMaterial)found=n.material;});return found;}
 function roundedBox(a,b,c,r=.002){
  r=Math.min(r,a*.32,b*.32,c*.32);const g=new T.BoxGeometry(a,b,c,4,4,4),p=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv,size=[a,b,c],sums=new Map();
  for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i),inner=v.clone();for(let j=0;j<3;j++)inner.setComponent(j,clamp(v.getComponent(j),-size[j]/2+r,size[j]/2-r));v.sub(inner).normalize().multiplyScalar(r).add(inner);p.setXYZ(i,v.x,v.y,v.z);const ax=Math.abs(normal.getX(i)),ay=Math.abs(normal.getY(i)),az=Math.abs(normal.getZ(i));if(ay>ax&&ay>az)uv.setXY(i,v.x,v.z);else if(ax>az)uv.setXY(i,v.z,v.y);else uv.setXY(i,v.x,v.y);}
  g.computeVertexNormals();const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e7)).join(',');for(let i=0;i<p.count;i++){const s=sums.get(key(i))||new T.Vector3();s.add(new T.Vector3().fromBufferAttribute(normal,i));sums.set(key(i),s);}for(let i=0;i<p.count;i++){const n=sums.get(key(i)).normalize();normal.setXYZ(i,n.x,n.y,n.z);}g.userData.metricUV=true;return g;
 }
 // Keep tile faces planar: bevel support loops sit within 1.2 mm of the edge,
 // instead of interpolating rounded-edge normals across the whole tile face.
 function glazedTile(){
  const size=[.012,.146,.296],r=.0012,g=new T.BoxGeometry(...size,2,8,8),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  const remap=(v,h)=>{const j=Math.round((v/h+1)*4);return [-h,-h+r*.15,-h+r*.5,-h+r,0,h-r,h-r*.5,h-r*.15,h][j];};
  for(let i=0;i<p.count;i++){
   const face=new T.Vector3().fromBufferAttribute(n,i),v=new T.Vector3().fromBufferAttribute(p,i);
   for(let a=0;a<3;a++)v.setComponent(a,remap(v.getComponent(a),size[a]/2));
   const inner=v.clone();for(let a=0;a<3;a++)inner.setComponent(a,clamp(v.getComponent(a),-size[a]/2+r,size[a]/2-r));
   const normal=v.clone().sub(inner).normalize();v.copy(inner).addScaledVector(normal,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z);
   if(Math.abs(face.x)>.5)uv.setXY(i,v.z,v.y);else if(Math.abs(face.y)>.5)uv.setXY(i,v.x,v.z);else uv.setXY(i,v.x,v.y);
  }
  g.userData.metricUV=true;g.userData.manufacturedTile=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 function box(parent,name,x,y,z,a,b,c,m,r=.002){return mesh(parent,roundedBox(a,b,c,r),m,name,x,y,z);}
 function dimensions(o){o.geometry?.computeBoundingBox();return o.geometry?.boundingBox?.getSize(new T.Vector3());}
 function remove(parent,predicate){for(const o of [...parent.children])if(!o.userData.action&&!o.userData.dynamicCollision&&predicate(o)){parent.remove(o);replaced++;}}
 function pipeGeometry(points,r=.004,segments=24){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),segments,r,8,false);}
 function merge(parent,name,parts,m){if(!parts.length)return;const p=[],n=[],u=[];for(const part of parts){let g=part.g.index?part.g.toNonIndexed():part.g.clone();if(part.matrix)g.applyMatrix4(part.matrix);const gp=g.attributes.position,gn=g.attributes.normal,gu=g.attributes.uv;for(let i=0;i<gp.count;i++){p.push(gp.getX(i),gp.getY(i),gp.getZ(i));n.push(gn.getX(i),gn.getY(i),gn.getZ(i));u.push(gu?gu.getX(i):0,gu?gu.getY(i):0);}g.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.userData.metricUV=true;return mesh(parent,g,m,name);}
 function partBox(parts,x,y,z,a,b,c,r=.001){const g=roundedBox(a,b,c,r);g.translate(x,y,z);parts.push({g});}
 function softenedFinish(m,roughness){const o=m.clone();o.roughness=roughness;o.metalness=0;if(o.isMeshPhysicalMaterial){o.clearcoat=.10;o.clearcoatRoughness=.42;}o.userData={...m.userData,kitchenFinish:'satin-lacquer'};return o;}
 const brass=material('#ad9162',.34,.84),steel=material('#b9c3c4',.28,1),blackGlass=new T.MeshPhysicalMaterial({color:'#15201f',roughness:.18,metalness:.03,clearcoat:.85,clearcoatRoughness:.12}),rubber=material('#282c28',.93),ceramic=material('#e6dfd2',.32);
 let sageMaterial=null,ivoryMaterial=null,woodMaterial=null,plumMaterial=null;
 if(k){
  const x=w/2-.31,z=-.15,len=d-(data.walk!==false&&window.ObitaExperience?1.3:.9),count=Math.ceil(len/.6),module=len/count;
  const lower=k.children.find(o=>o.isMesh&&Math.abs(o.position.x-(x-.307))<.003&&Math.abs(o.position.y-.47)<.01);
  const upper=k.children.find(o=>o.isMesh&&Math.abs(o.position.x-(x-.132))<.003&&o.position.y>1.7);
  sageMaterial=softenedFinish(lower?.material||material(data.colors?.[0]||'#9da58a'),.47);ivoryMaterial=softenedFinish(upper?.material||material('#e9e1d2'),.43);
  woodMaterial=k.children.find(o=>o.geometry?.type==='ExtrudeGeometry'&&Math.abs(o.position.y-(.94-.055/2))<.01)?.material||material('#b58d66',.69);
  const hardware=[];
  // Four individually machined rails surround a recessed centre panel; no raised slab pretending to be a frame.
  for(let i=0;i<count;i++){
   const zz=z-len/2+module*(i+.5),h=.77,c=module-.006;
   if(Math.abs(zz+.72)>.30){
    remove(k,o=>o.isMesh&&Math.abs(o.position.z-zz)<.003&&Math.abs(o.position.y-.47)<.003&&o.position.x<x-.30&&o.position.x>x-.33);
    for(const sign of [-1,1]){box(k,'shaker-door-rail',x-.307,.47+sign*(h-.065)/2,zz,.022,.065,c,sageMaterial,.0017);box(k,'shaker-door-stile',x-.307,.47,zz+sign*(c-.065)/2,.022,h-.13,.065,sageMaterial,.0017);}
    box(k,'recessed-shaker-centre',x-.296,.47,zz,.016,h-.119,c-.119,sageMaterial,.0014);
    const hz=zz+module*.32;remove(k,o=>o.isMesh&&o.material?.metalness>.65&&o.material?.metalness<.86&&Math.abs(o.position.z-hz)<.01&&Math.abs(o.position.y-.58)<.09&&o.position.x<x-.33);
    hardware.push({g:pipeGeometry([[x-.322,.505,hz],[x-.345,.505,hz],[x-.350,.515,hz],[x-.350,.645,hz],[x-.345,.655,hz],[x-.322,.655,hz]],.0042)});
   }
   const micro=Math.abs(zz-.55)<module*.54,hood=Math.abs(zz+.72)<module*.54,low=micro?2.17:hood?1.78:1.62,high=2.64;
   const front=k.children.find(o=>o.isMesh&&Math.abs(o.position.x-(x-.132))<.003&&Math.abs(o.position.z-zz)<.003&&o.position.y>1.5);
   if(front){front.geometry=roundedBox(.025,high-low-.008,module-.007,.0018);front.material=ivoryMaterial;front.name='satin-upper-cabinet-front';}
   const hz=zz+module*.32,cy=low+.265;
   remove(k,o=>o.isMesh&&o.material?.metalness>.65&&o.material?.metalness<.86&&Math.abs(o.position.z-hz)<.009&&Math.abs(o.position.y-cy)<.09&&o.position.x<x-.15&&o.position.x>x-.20);
   hardware.push({g:pipeGeometry([[x-.147,cy-.075,hz],[x-.174,cy-.075,hz],[x-.180,cy-.067,hz],[x-.180,cy+.067,hz],[x-.174,cy+.075,hz],[x-.147,cy+.075,hz]],.0041)});
  }
  merge(k,'cast-brass-cabinet-pulls',hardware,brass);
  // True edge radius on the worktop, preserving the sink cutout and its dimensions.
  const top=k.children.find(o=>o.isMesh&&o.geometry?.type==='ExtrudeGeometry'&&Math.abs(o.position.y-(.94-.055/2))<.01);
  if(top){const a=.65,c=len+.04,r=.003,shape=new T.Shape();shape.moveTo(-a/2+r,-c/2);shape.lineTo(a/2-r,-c/2);shape.quadraticCurveTo(a/2,-c/2,a/2,-c/2+r);shape.lineTo(a/2,c/2-r);shape.quadraticCurveTo(a/2,c/2,a/2-r,c/2);shape.lineTo(-a/2+r,c/2);shape.quadraticCurveTo(-a/2,c/2,-a/2,c/2-r);shape.lineTo(-a/2,-c/2+r);shape.quadraticCurveTo(-a/2,-c/2,-a/2+r,-c/2);const hole=new T.Path();for(let j=0;j<=64;j++){const t=-j/64*Math.PI*2,xx=Math.sign(Math.cos(t))*Math.sqrt(Math.abs(Math.cos(t)))*.405/2,zz=-(.45-z)+Math.sign(Math.sin(t))*Math.sqrt(Math.abs(Math.sin(t)))*.515/2;j?hole.lineTo(xx,zz):hole.moveTo(xx,zz);}shape.holes.push(hole);const g=new T.ExtrudeGeometry(shape,{depth:.053,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:2,curveSegments:8});g.rotateX(-Math.PI/2);top.geometry=g;top.name='radiused-worktop-with-open-sink-cutout';}
  const sink=k.getObjectByName('kitchen-sink');if(sink){sink.material=steel.clone();sink.material.roughness=.30;sink.material.userData.realFinish='brushed-stainless-bowl';}
  // The oven and microwave use dark glass, rather than mirrored chrome fronts.
  for(const o of k.children){if(!o.isMesh)continue;const q=dimensions(o);if(!q)continue;
   if(o.position.x<x-.34&&Math.abs(o.position.z+.72)<.01&&Math.abs(o.position.y-.46)<.02&&q.x<.006)o.material=blackGlass;
   if(o.position.x<x-.17&&Math.abs(o.position.z-.50)<.02&&Math.abs(o.position.y-1.95)<.02&&q.x<.007)o.material=blackGlass;
   if(Math.abs(o.position.y-.978)<.004&&Math.abs(o.position.z+.72)<.003){o.material=blackGlass;o.name='vitroceramic-hob';}
  }
  // The extractor filters are recessed lattices with a slim retaining frame.
  remove(k,o=>o.isMesh&&Math.abs(o.position.y-1.578)<.002&&o.position.z>-.98&&o.position.z<-.47);
  const filterBars=[],filterBack=[];
  for(const sz of [-.87,-.57]){partBox(filterBack,x-.025,1.579,sz,.40,.003,.255);for(const side of [-1,1]){partBox(filterBars,x-.025+side*.195,1.575,sz,.008,.005,.255);partBox(filterBars,x-.025,1.575,sz+side*.124,.40,.005,.007);}for(let j=0;j<17;j++)partBox(filterBars,x-.208+j*.023,1.575,sz,.003,.004,.238);for(let j=0;j<7;j++)partBox(filterBars,x-.025,1.573,sz-.105+j*.035,.385,.003,.002);}
  merge(k,'extractor-dark-filter-recess',filterBack,material('#363c38',.72,.35));merge(k,'extractor-woven-metal-filters',filterBars,steel);
  // Subtle, physically modelled control marks. No brand or fictional product labels.
  const legends=[];for(const yy of [1.89,1.94,1.99])partBox(legends,x-.181,yy,.78,.001,.002,.008,.0004);for(const zz of [-.92,-.52])partBox(legends,x-.389,.778,zz,.001,.009,.001,.0003);merge(k,'appliance-control-index-marks',legends,ceramic);
  // Glass cooking zones are etched grey, not shiny protruding steel coils.
  for(const o of k.children)if(o.geometry?.type==='TorusGeometry'&&o.position.y>.985&&o.position.y<.995&&o.position.z<-.45){const m=o.material.clone();m.color.set('#7b8580');m.metalness=.12;m.roughness=.51;o.material=m;o.scale.z=.72;}
  // All existing backsplash tiles acquire a small glaze edge radius.
  for(const o of room.children){if(!o.isMesh||Math.abs(o.position.x-(w/2-.065))>.001||o.position.y<1||o.position.y>1.57)continue;const sz=dimensions(o);if(sz&&Math.abs(sz.y-.146)<.002){o.geometry=glazedTile();o.name='glazed-backsplash-tile';}}
 }
 // Continuous curved, upholstered chair backs with closed edges and stitched borders.
 function chairBack(parent,x,z,sign,mat){
  const nx=28,ny=20,pos=[],uv=[],indices=[],count=(nx+1)*(ny+1),point=(u,v,layer)=>{const angle=u*.88,width=.284*(.88+.12*v),xx=Math.sin(angle)*width,zz=sign*(.075+Math.cos(angle)*.117+layer*.017),yy=.515+v*(.435-.015*Math.abs(u)**2);return [xx,yy,zz];};
  for(const layer of [1,-1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){pos.push(...point(i/nx*2-1,j/ny,layer));uv.push(i/nx*.46,j/ny*.44);}
  for(let side=0;side<2;side++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=side*count+j*(nx+1)+i,tri=[a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1];if((side===0)===(sign>0))indices.push(...tri);else for(let k=0;k<tri.length;k+=3)indices.push(tri[k],tri[k+2],tri[k+1]);}
  const boundary=[];for(let i=0;i<=nx;i++)boundary.push(i);for(let j=1;j<=ny;j++)boundary.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)boundary.push(ny*(nx+1)+i);for(let j=ny-1;j>0;j--)boundary.push(j*(nx+1));
  for(let i=0;i<boundary.length;i++){const a=boundary[i],b=boundary[(i+1)%boundary.length],tri=sign>0?[a,a+count,b,b,a+count,b+count]:[a,b,a+count,b,b+count,a+count];indices.push(...tri);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);const o=mesh(parent,finish(g),mat,'curved-dining-chair-back',x,0,z);
  const edge=[];for(let i=0;i<=44;i++)edge.push(point(i/44*2-1,1,0));for(let j=1;j<=20;j++)edge.push(point(1,1-j/20,0));for(let i=1;i<=44;i++)edge.push(point(1-i/44*2,0,0));for(let j=1;j<20;j++)edge.push(point(-1,j/20,0));const pipingMat=mat.clone();pipingMat.color.multiplyScalar(.85);const seam=mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(edge.map(v=>new T.Vector3(...v)),true),128,.00125,5,true),pipingMat,'chair-tailored-edge-seam',x,0,z);seam.castShadow=false;return o;
 }
 function replacePlant(parent,px,py,pz,tall){if(!window.BedroomAssets?.plant||cfg.plant===false)return;
  remove(parent,o=>{if(!o.isMesh||o.name||o.userData.action)return false;o.updateMatrix();o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrix),c=bb.getCenter(new T.Vector3());if(bb.min.y<py-.002||bb.max.y>py+tall*1.7)return false;return Math.abs(c.x-px)<tall*.45&&Math.abs(c.z-pz)<tall*.45;});
  const plant=window.BedroomAssets.plant(T);plant.name='botanical-kitchen-plant';plant.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(plant),size=bb.getSize(new T.Vector3()),sc=tall/Math.max(.001,size.y);plant.scale.setScalar(sc);plant.position.set(px-(bb.min.x+bb.max.x)*sc/2,py-bb.min.y*sc,pz-(bb.min.z+bb.max.z)*sc/2);plant.traverse(o=>{if(o.isMesh&&o.name.includes('pot')){o.material=o.material.clone();o.material.color.set('#d8cbb4');o.material.roughness=.78;}});parent.add(plant);added++;}
 if(table){const x=-w/2+.40,z=-.3;
  const seat=table.children.find(o=>Math.abs(o.position.y-.46)<.01);plumMaterial=firstMaterial(seat)||material(data.colors?.[1]||'#61364e',.94);const fabric=plumMaterial.clone();fabric.roughness=.9;
  for(const sign of [-1,1]){const zz=z+sign*.80;
   remove(table,o=>(Math.abs(o.position.y-.73)<.01&&Math.abs(o.position.z-(zz+sign*.18))<.01)||(Math.abs(o.position.y-.46)<.01&&Math.abs(o.position.z-zz)<.01));
   chairBack(table,x,zz,sign,fabric);
   const base=window.BedroomAssets?.seat?window.BedroomAssets.seat(T,.44,.085,.44,fabric,sign):window.SoftFurnishings?.make(T).cushion(.44,.085,.44,fabric,sign,true);if(base){base.name='fitted-chair-seat';base.position.set(x,.465,zz);table.add(base);added++;}
  }
  const feet=[];for(const sign of [-1,1])for(const dx of [-.16,.16])for(const dz of [-.15,.15]){const g=new T.CylinderGeometry(.0128,.0128,.010,16);g.translate(x+dx,.006,z+sign*.8+dz);feet.push({g});}merge(table,'chair-felt-foot-glides',feet,rubber);
  replacePlant(table,x,.79,z-.23,.255);
  // A thin tea surface sits inside the existing open cup, below its ceramic lip.
  const tea=new T.MeshPhysicalMaterial({color:'#694530',roughness:.19,metalness:0,clearcoat:.8,clearcoatRoughness:.1});mesh(table,new T.CylinderGeometry(.033,.033,.0015,40),tea,'tea-inside-cup',x,.848,z+.30);
 }
 if(k)replacePlant(k,w/2-.31,.98,-1.26,.225);
 if(shelf)replacePlant(shelf,-w/2+.2,1.92,d/2-.35,.30);
 room.userData.kitchenCraft={revision:8,replaced,added};
 return room.userData.kitchenCraft;
}
window.KitchenCraft={enrich};
})();
