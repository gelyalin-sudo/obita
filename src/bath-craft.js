/* Bathroom craft pass, revision 8. Authored geometry; no remote assets or runtime simulation.
 * Dimensions stay within the approved Ufa layout. Call before baking/material finalisation. */
(function(){'use strict';
function enrich(T,room,context={}){
 if(room.userData.bathCraft)return;
 const w=context.w||1.8,d=context.d||4.22/1.8,L=-w/2,R=w/2,B=-d/2,F=d/2;
 const source=room.getObjectByName('porcelain-wc')?.material||room.getObjectByName('ceramic-washbasin')?.material;
 const ceramic=new T.MeshPhysicalMaterial({color:source?.color||'#f1eee6',roughness:.19,metalness:0,clearcoat:.32,clearcoatRoughness:.14,ior:1.5});ceramic.name='fired-vitreous-ceramic';
 const acrylic=ceramic.clone();acrylic.name='satin-white-acrylic';acrylic.roughness=.23;acrylic.clearcoat=.20;
 const steel=new T.MeshPhysicalMaterial({color:'#c2c9c6',roughness:.20,metalness:1,clearcoat:.12,clearcoatRoughness:.21});steel.name='sanitary-polished-chrome';
 const satin=steel.clone();satin.roughness=.33;const rubber=new T.MeshStandardMaterial({color:'#343d3c',roughness:.76}),dark=new T.MeshStandardMaterial({color:'#242c2c',roughness:.65}),paper=new T.MeshStandardMaterial({color:'#e8e0cd',roughness:.98});
 function put(parent,g,m,name,x=0,y=0,z=0){const mesh=new T.Mesh(g,m);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function remove(o){if(o?.parent)o.parent.remove(o);}
 function near(a,b,eps=.006){return Math.abs(a-b)<eps;}
 function replaceNamed(name,geo,mat){const o=room.getObjectByName(name);if(!o)return null;o.geometry=geo;o.material=mat;o.userData.authoredCraft=8;return o;}
 function tube(parent,points,r,mat,name){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return put(parent,new T.TubeGeometry(curve,Math.max(24,points.length*8),r,8,false),mat,name);}
 function cylinder(parent,name,x,y,z,r,h,mat,axis='y',rb=r){const o=put(parent,new T.CylinderGeometry(r,rb,h,40,1),mat,name,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
 function rounded(a,b,c,r=.008){r=Math.min(r,a/2-.0002,b/2-.0002,c/2-.0002);const shape=new T.Shape(),hx=a/2-r,hy=b/2-r;shape.moveTo(-hx,-b/2+r*.5);shape.lineTo(hx,-b/2+r*.5);shape.quadraticCurveTo(a/2-r*.5,-b/2+r*.5,a/2-r*.5,-hy);shape.lineTo(a/2-r*.5,hy);shape.quadraticCurveTo(a/2-r*.5,b/2-r*.5,hx,b/2-r*.5);shape.lineTo(-hx,b/2-r*.5);shape.quadraticCurveTo(-a/2+r*.5,b/2-r*.5,-a/2+r*.5,hy);shape.lineTo(-a/2+r*.5,-hy);shape.quadraticCurveTo(-a/2+r*.5,-b/2+r*.5,-hx,-b/2+r*.5);const g=new T.ExtrudeGeometry(shape,{depth:c-r,bevelEnabled:true,bevelSize:r*.5,bevelThickness:r*.5,bevelSegments:3,curveSegments:6});g.translate(0,0,-(c-r)/2);return g;}
 function box(parent,name,x,y,z,a,b,c,mat,r=.006){return put(parent,rounded(a,b,c,r),mat,name,x,y,z);}
 // Catmull-Rom rings give smooth manufactured radii, with a genuine open bowl.
 function shell(rings,power=3,segments=80,subdiv=4){const path=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(...r)),false,'centripetal'),steps=(rings.length-1)*subdiv,p=[],uv=[],ind=[];
  for(let j=0;j<=steps;j++){const v=path.getPoint(j/steps),a=Math.max(.00015,v.x),b=Math.max(.00015,v.y);for(let i=0;i<=segments;i++){const t=i/segments*Math.PI*2,cs=Math.cos(t),sn=Math.sin(t);p.push(Math.sign(cs)*Math.pow(Math.abs(cs),2/power)*a/2,v.z,Math.sign(sn)*Math.pow(Math.abs(sn),2/power)*b/2);uv.push(i/segments*Math.max(a,b)*Math.PI,j/steps);if(i<segments&&j<steps){const k=j*(segments+1)+i;ind.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}}}
  if(rings[rings.length-1][0]<.005){const centre=p.length/3;p.push(0,rings[rings.length-1][2],0);uv.push(.5,.5);for(let i=0;i<segments;i++){const a=steps*(segments+1)+i;ind.push(a,centre,a+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  // Smooth the duplicated seam explicitly; retain UV continuity for material grain.
  const n=g.attributes.normal;for(let j=0;j<=steps;j++){const a=j*(segments+1),b=a+segments,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}g.userData.metricUV=true;return g;
 }
 function bounds(o){o.geometry?.computeBoundingBox();return o.geometry?.boundingBox?.clone().translate(o.position);}
 // Fired wall tiles have broad planar faces and a 1 mm eased edge, never upholstered bulges.
 const tileGeometry=rounded(.18,.31,.018,.002);tileGeometry.userData.metricUV=true;let tileMaterial;
 for(const o of room.children){if(!o.isMesh||!near(o.position.z,B+.065)||o.position.y<.70||o.position.y>2.60)continue;const b=bounds(o);if(!b||!near(b.max.x-b.min.x,.18,.003)||!near(b.max.y-b.min.y,.31,.003))continue;
  if(!tileMaterial){tileMaterial=o.material.clone();tileMaterial.bumpScale=.00015;if(tileMaterial.normalScale)tileMaterial.normalScale.set(.08,.08);tileMaterial.roughness=.25;tileMaterial.clearcoat=.40;tileMaterial.clearcoatRoughness=.18;tileMaterial.name='planar-fired-wall-glaze';}
  o.geometry=tileGeometry;o.material=tileMaterial;o.name='flat-glazed-wall-tile';o.userData.authoredCraft=8;
 }
 const tub=room.getObjectByName('tub');
 if(tub){
  replaceNamed('acrylic-bathtub',shell([[w-.15,.68,.075],[w-.11,.73,.10],[w-.10,.74,.15],[w-.10,.74,.55],[w-.11,.735,.609],[w-.125,.72,.630],[w-.16,.685,.638],[w-.22,.60,.638],[w-.28,.55,.625],[w-.30,.53,.596],[w-.32,.515,.54],[w-.36,.49,.40],[w-.42,.455,.25],[w-.47,.42,.18],[w-.50,.395,.164],[w-.55,.37,.160],[.001,.001,.160]],5.5,80,3),acrylic);
  // Remove the old upright pipe, flat disk shower head and heavy rubber-like hose.
  for(const o of [...tub.children]){if(!o.isMesh)continue;const b=bounds(o);if(o.geometry.type==='TubeGeometry'&&b&&b.min.x>0&&b.max.y>1.2)remove(o);if(o.geometry.type==='CylinderGeometry'&&near(o.position.y,1.94))remove(o);}
  const shower=new T.Group();shower.name='crafted-shower-assembly';tub.add(shower);const sx=R-.16,sz=B+.15;
  cylinder(shower,'sliding-shower-rail',sx,1.48,sz,.009,.84,steel);
  for(const y of [1.08,1.88]){cylinder(shower,'rail-wall-rosette',sx,y,B+.076,.026,.012,steel,'z');tube(shower,[[sx,y,B+.082],[sx,y,sz]],.010,steel,'rail-wall-standoff');}
  box(shower,'adjustable-shower-slider',sx,1.68,sz,.036,.063,.035,steel,.01);
  const handset=new T.Group();handset.name='hand-held-shower';handset.position.set(sx-.018,1.64,sz+.024);handset.rotation.z=.16;handset.rotation.x=.12;shower.add(handset);
  put(handset,new T.LatheGeometry([[.010,0],[.012,.014],[.013,.11],[.016,.15],[.019,.17]].map(p=>new T.Vector2(...p)),40),steel,'contoured-shower-grip');
  cylinder(handset,'shower-head-back',0,.19,.001,.048,.017,steel,'z');const face=cylinder(handset,'shower-head-silicone-face',0,.19,.012,.0425,.003,rubber,'z');face.castShadow=false;
  for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){const x=col*.010,y=row*.010;if(x*x+y*y>.00135)continue;const jet=cylinder(handset,'shower-nozzle',x,.19+y,.0145,.0017,.0025,paper,'z');jet.castShadow=false;}
  // Flexible metallic hose, just over 10 mm diameter, within the original tub footprint.
  tube(shower,[[sx-.018,1.65,sz+.024],[sx-.07,1.26,sz+.10],[sx-.15,.80,sz+.10],[sx-.12,.70,sz+.15],[R-.14,.76,B+.31]],.0053,satin,'flexible-shower-hose');
  for(const y of [1.05,1.4]){for(const o of [...tub.children])if(o.isMesh&&near(o.position.x,L+.22)&&near(o.position.y,y)&&near(o.position.z,B+.22)){remove(o);break;}
   box(tub,'rounded-shower-shelf',L+.22,y,B+.22,.34,.019,.28,satin,.008);
   // A slim sanitary bead seals the shelf support into the tiled wall.
   box(tub,'shelf-wall-bracket',L+.22,y-.035,B+.091,.20,.062,.018,steel,.004);
  }
  box(tub,'shelf-soap-dish',L+.34,1.063,B+.29,.075,.011,.074,ceramic,.005);box(tub,'olive-soap',L+.34,1.078,B+.29,.060,.022,.053,new T.MeshStandardMaterial({color:'#cfc6a9',roughness:.90}),.009);
  // Drain cover and side overflow retain their original elevations and clear the water surface.
  const dz=B+.39;cylinder(tub,'drain-brushed-centre',R-.35,.172,dz,.021,.003,satin);const overflow=cylinder(tub,'slotted-overflow-cover',R-.165,.54,dz,.023,.005,satin,'x');box(tub,'overflow-slot',R-.170,.537,dz,.002,.004,.025,dark,.0005);
 }
 const van=room.getObjectByName('vanity');
 if(van){
  replaceNamed('ceramic-washbasin',shell([[.325,.475,.891],[.35,.50,.902],[.393,.546,.966],[.408,.56,1.005],[.407,.558,1.016],[.394,.544,1.025],[.377,.522,1.027],[.350,.480,1.016],[.326,.45,.986],[.275,.386,.943],[.24,.344,.927],[.215,.310,.922],[.001,.001,.920]],4.6,80,3),ceramic);
  const x=L+.26,z=F-.43;box(van,'basin-overflow-dark-recess',x-.165,.993,z,.003,.009,.031,dark,.001);box(van,'basin-overflow-chrome-lip',x-.167,.998,z,.003,.002,.033,steel,.0005);
  // Replace the monolithic carcass with flush fronts' unchanged exterior silhouette but real edge breaks.
  for(const o of van.children){if(o.isMesh&&near(o.position.x,x)&&near(o.position.y,.48)&&near(o.position.z,z)){o.geometry=rounded(.47,.72,.64,.005);o.name='veneered-vanity-carcass';}}
  for(const yy of [.32,.67]){const front=van.children.find(o=>near(o.position.x,x+.244)&&near(o.position.y,yy));if(front){front.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.roughness=.54;o.material.clearcoat=.08;}});}}
 }
 const wc=room.getObjectByName('wc');
 if(wc){const wx=R-.25,wz=F-.5;
  replaceNamed('porcelain-wc',shell([[.001,.001,.035],[.26,.34,.035],[.29,.38,.055],[.303,.405,.095],[.292,.397,.175],[.280,.388,.240],[.313,.441,.310],[.365,.505,.385],[.398,.535,.442],[.402,.538,.459],[.371,.503,.470],[.335,.461,.469],[.293,.407,.448],[.251,.355,.398],[.199,.279,.337],[.11,.18,.307],[.001,.001,.302]],2.7,80,3),ceramic);
  const seat=room.getObjectByName('wc-seat');if(seat){seat.geometry=shell([[.386,.526,.470],[.400,.541,.479],[.400,.541,.488],[.389,.527,.496],[.289,.399,.496],[.277,.387,.487],[.280,.390,.473]],2.7,80,2);seat.material=acrylic;}
  // Closed, gently convex soft-close lid matches the approved reference; the bowl still exists beneath.
  const lid=put(wc,shell([[.001,.001,.502],[.377,.506,.502],[.397,.531,.507],[.400,.534,.513],[.393,.525,.519],[.376,.507,.522],[.30,.405,.524],[.18,.245,.525],[.001,.001,.526]],2.7,80,2),acrylic,'soft-close-wc-lid',wx,0,wz-.04);
  for(const o of [...wc.children]){if(near(o.position.x,wx)&&near(o.position.y,.70)&&near(o.position.z,wz+.20)){remove(o);box(wc,'cast-ceramic-cistern',wx,.70,wz+.20,.39,.46,.17,ceramic,.025);}if(near(o.position.x,wx)&&near(o.position.y,.94)&&near(o.position.z,wz+.20)){remove(o);box(wc,'cistern-removable-cap',wx,.94,wz+.20,.40,.025,.18,ceramic,.008);}}
  box(wc,'dual-flush-button-division',wx,.959,wz+.20,.0015,.001,.048,dark,.0003);
  for(const sign of [-1,1]){cylinder(wc,'seat-hinge-chrome',wx+sign*.105,.505,wz+.155,.016,.018,steel);cylinder(wc,'foot-bolt-ceramic-cap',wx+sign*.143,.102,wz-.015,.012,.008,ceramic,'x');}
  // Place the handset forward of the hanging towel, below the cabinet and behind the WC front.
  for(const o of [...wc.children]){if(o.isMesh&&o.geometry.type==='TubeGeometry'){const b=bounds(o);if(b&&b.min.x>R-.20&&b.min.y<.35)remove(o);}if(near(o.position.x,R-.10)&&near(o.position.y,.91)&&near(o.position.z,wz-.61))remove(o);}
  const sprayZ=wz-.36,sprayY=.98;
  const hook=wc.children.find(o=>near(o.position.x,R-.06)&&near(o.position.y,.90)&&near(o.position.z,wz-.61));if(hook){hook.position.set(R-.06,sprayY+.04,sprayZ);hook.name='hygienic-handset-wall-bracket';}
  tube(wc,[[R-.080,.85,wz-.40],[R-.095,.44,wz-.41],[R-.11,.305,wz-.49],[R-.10,.31,wz-.41],[R-.10,sprayY,sprayZ]],.0054,satin,'braided-hygienic-hose');
  const spray=new T.Group();spray.name='hygienic-shower-handset';spray.position.set(R-.10,sprayY,sprayZ);wc.add(spray);put(spray,new T.LatheGeometry([[.0075,0],[.010,.010],[.011,.074],[.014,.099],[.013,.116]].map(p=>new T.Vector2(...p)),40),steel,'hygienic-spray-grip');
  cylinder(spray,'hygienic-spray-head',-.012,.109,0,.017,.024,steel,'x');cylinder(spray,'hygienic-spray-face',-.025,.109,0,.013,.002,rubber,'x');box(spray,'squeeze-trigger',-.014,.056,0,.005,.062,.014,satin,.002);for(const sign of [-1,0,1])cylinder(spray,'sprayer-jet',-.0265,.109+sign*.006,0,.0013,.002,paper,'x');
 }
 const washer=room.getObjectByName('washer');
 if(washer){const x=L+.30,z=B+1.12;
  for(const o of [...washer.children]){if(o.position.y>.905&&o.position.y<1.06)remove(o);if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&near(o.position.x,x+.295)&&near(o.position.y,.43)){o.material=new T.MeshPhysicalMaterial({color:'#8d9b96',roughness:.11,metalness:0,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.28,depthWrite:false});o.name='washer-curved-door-glass';}}
  cylinder(washer,'washer-drum-back',x+.263,.43,z,.139,.013,satin,'x');for(let ring=1;ring<=4;ring++){const count=ring*10;for(let i=0;i<count;i++){const a=i/count*Math.PI*2,r=ring*.027;const hole=put(washer,new T.CircleGeometry(.0018,8),dark,'drum-perforation',x+.270,.43+Math.sin(a)*r,z+Math.cos(a)*r);hole.rotation.y=Math.PI/2;hole.castShadow=false;}}
  for(const zz of [z-.10,z+.10])box(washer,'washer-control-tick',x+.609-.30,.792,zz,.003,.009,.0015,dark,.0004);
  const plumSource=room.children.find(o=>o.material?.color&&near(o.position.y,.018))?.material||new T.MeshStandardMaterial({color:'#61364e',roughness:.96});
  const whiteTowel=window.InteriorSurfaces?.material(T,'linen','#e3dac8')||new T.MeshStandardMaterial({color:'#e3dac8',roughness:.98});const plumTowel=whiteTowel.clone();plumTowel.color.copy(plumSource.color);plumTowel.name='plum-terry-cloth';
  function foldedTowel(mat,offset){const nx=36,nz=24,p=[],uv=[],ind=[],path=new T.CatmullRomCurve3([new T.Vector3(-.18,.009,0),new T.Vector3(.14,.011,0),new T.Vector3(.175,.006,0),new T.Vector3(.181,-.003,0),new T.Vector3(.17,-.013,0),new T.Vector3(-.18,-.014,0)],false,'centripetal');
   for(let i=0;i<=nx;i++){const u=i/nx,c=path.getPoint(u);for(let j=0;j<=nz;j++){const v=j/nz,wrinkle=.0015*Math.sin(v*23+u*7+offset)*Math.exp(-Math.pow((u-.2)/.23,2));p.push(c.x,c.y+wrinkle,(v-.5)*.265+.0018*Math.sin(u*5+offset)*Math.sin(v*Math.PI));uv.push(u*.75,v*.265);if(i<nx&&j<nz){const k=i*(nz+1)+j;ind.push(k,k+1,k+nz+1,k+1,k+nz+2,k+nz+1);}}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.userData.metricUV=true;const m=mat.clone();m.side=T.DoubleSide;const o=put(washer,g,m,'folded-terry-towel',x,.918+offset*.030,z);o.rotation.y=offset*.025;return o;}
  for(let i=0;i<3;i++)foldedTowel(i===1?plumTowel:whiteTowel,i);
  // The hanging towel is one draped sheet with hems, instead of an array of vertical bars.
  const old=room.children.find(o=>o.name==='tailored-curtain'&&near(o.position.y,.96,.02));if(old)remove(old);
  const hanging=new T.Group();hanging.name='hemmed-bath-towel';room.add(hanging);const nx=36,ny=48,p=[],uv=[],ind=[];function point(u,v){return [R-.148-(.008+.017*v)*Math.sin(u*Math.PI*6+.14*v*v)-.014*v*v,1.63-v*.63+.006*Math.sin(u*11)*Math.pow(v,10),-.05+(u-.5)*.35*(1+.018*v*v)];}
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){p.push(...point(i/nx,j/ny));uv.push(i/nx*.35,j/ny*.63);if(i<nx&&j<ny){const k=j*(nx+1)+i;ind.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.userData.metricUV=true;const tm=plumTowel.clone();tm.side=T.DoubleSide;put(hanging,g,tm,'draped-terry-panel');for(const v of [.92,.97]){const points=[];for(let i=0;i<=36;i++){const a=point(i/36,v);a[0]-=.001;points.push(a);}tube(hanging,points,.00065,tm,'woven-towel-border');}
 }
 // Batch tiny repeated hardware so detail does not add a draw call for every hole.
 for(const name of ['drum-perforation','shower-nozzle','sprayer-jet']){const found=[];room.traverse(o=>{if(o.isMesh&&o.name===name)found.push(o);});if(found.length<2)continue;const parent=found[0].parent,parts=found.filter(o=>o.parent===parent),pos=[],normal=[],uv=[];for(const o of parts){o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);pos.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);remove(o);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const batched=put(parent,g,parts[0].material,name+'-batch');batched.castShadow=false;g.userData.metricUV=true;}
 room.userData.bathCraft=8;
}
window.BathCraft={enrich};
})();
