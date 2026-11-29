/* Clay bathroom sculpture: rounded ceramic volumes and kneaded details, in metres.
   Applies after the interaction rig is created; semantic roots and runtime refs stay intact. */
(function(){'use strict';
function apply(T,room,data={}){
 if(!room||room.userData.clayBathRevision)return;
 const w=room.userData.width||1.8,d=room.userData.depth||4.22/1.8,L=-w/2,R=w/2,B=-d/2,F=d/2;
 const mat=(color)=>{const m=new T.MeshStandardMaterial({color,roughness:.68});m.userData={clayWorld:true,envMultiplier:.55};return m;};
 const cream=mat('#efe4cc'),sage=mat(data.colors?.[0]||'#9da58a'),plum=mat(data.colors?.[1]||'#61364e'),wood=mat('#b18c6d'),metal=mat('#b7b5a0'),dark=mat('#464b48'),rose=mat('#c58f85'),yellow=mat('#ecc36e');
 const meshes=[];room.traverse(o=>{if(o.isMesh&&!o.isReflector)meshes.push(o);});
 function put(p,g,m,name,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.userData.clayGeometry=true;o.userData.clayAuthored=true;p.add(o);return o;}
 function puff(a,b,c,power=.45){const g=new T.SphereGeometry(1,32,20),pos=g.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const q=v=>Math.sign(v)*Math.pow(Math.abs(v),power);pos.setXYZ(i,q(x)*a/2,q(y)*b/2,q(z)*c/2);}g.computeVertexNormals();return g;}
 function replace(o,g,m){if(!o)return;o.geometry=g;o.material=m||mat('#'+(o.material?.color?.getHexString()||'efe4cc'));o.userData.clayGeometry=true;o.userData.clayAuthored=true;}
 function refit(o,power=.4,scale=[1,1,1],material){o.geometry.computeBoundingBox();const box=o.geometry.boundingBox,size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),g=puff(size.x*scale[0],size.y*scale[1],size.z*scale[2],power);g.translate(c.x,c.y,c.z);replace(o,g,material);}
 function tube(parent,points,r,m,name,closed=false){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal');return put(parent,new T.TubeGeometry(curve,Math.max(24,points.length*2),r,10,closed),m,name);}
 // A continuous rolled shell, genuinely hollow: thick outer wall flows over a soft rim into the bowl.
 function shell(rings){const path=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(...r)),false,'centripetal'),steps=(rings.length-1)*3,n=72,p=[],uv=[],indices=[];
  for(let j=0;j<=steps;j++){const r=path.getPoint(j/steps),a=Math.max(.0001,r.x),b=Math.max(.0001,r.y),power=5.6;for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,xx=Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),2/power),zz=Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),2/power);p.push(xx*a/2,r.z,zz*b/2);uv.push(i/n,j/steps);if(j<steps&&i<n){const k=j*(n+1)+i;indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();const normal=g.attributes.normal;for(let j=0;j<=steps;j++){const a=j*(n+1),b=a+n,v=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);}return g;
 }
 const tub=room.getObjectByName('acrylic-bathtub');
 if(tub)replace(tub,shell([[w-.28,.56,.08],[w-.14,.69,.13],[w-.10,.74,.25],[w-.10,.74,.52],[w-.13,.71,.61],[w-.18,.66,.65],[w-.23,.61,.65],[w-.28,.55,.63],[w-.30,.53,.60],[w-.32,.51,.52],[w-.36,.49,.40],[w-.43,.44,.22],[w-.49,.40,.17],[.001,.001,.17]]),cream);
 const basin=room.getObjectByName('ceramic-washbasin');
 if(basin)replace(basin,shell([[.30,.44,.90],[.35,.49,.92],[.41,.56,.98],[.41,.56,1.013],[.39,.54,1.041],[.35,.49,1.042],[.32,.45,1.018],[.28,.39,.963],[.21,.30,.934],[.001,.001,.925]]),cream);
 const toilet=room.getObjectByName('porcelain-wc');
 if(toilet)replace(toilet,shell([[.001,.001,.035],[.25,.33,.04],[.30,.40,.08],[.31,.42,.19],[.35,.47,.33],[.40,.54,.43],[.40,.54,.465],[.35,.48,.479],[.28,.39,.46],[.21,.29,.36],[.001,.001,.31]]),cream);
 // Puffy formed pieces replace flat machine-made slab shapes, retaining each original centre.
 let towelCount=0,tileCount=0;
 for(const o of meshes){
  if(o.name==='flat-glazed-wall-tile'){refit(o,.38,[.99,.99,1.65],sage);o.name='kneaded-clay-wall-tile';tileCount++;continue;}
  if(o.name==='folded-terry-towel'){refit(o,.43,[1,1.65,1],towelCount===1?plum:cream);o.position.y+=towelCount*.012;towelCount++;continue;}
  if(o.name==='soft-close-wc-lid'){refit(o,.65,[1,1.65,1],cream);continue;}
  if(/cast-ceramic-cistern|cistern-removable-cap/.test(o.name)){refit(o,.42,[1,1,1],cream);continue;}
  if(/rounded-shower-shelf|shelf-soap-dish|olive-soap/.test(o.name)){refit(o,.4,[1,o.name==='rounded-shower-shelf'?2.8:1.3,1],o.name==='olive-soap'?sage:cream);continue;}
  if(o.name==='veneered-vanity-carcass'){refit(o,.32,[1,1,1],wood);continue;}
  if(o.name==='toiletry'){refit(o,.67,[1.12,1,1.12],o.material.color?.getHexString()==='70503c'?plum:rose);continue;}
  // Rolled clay hardware: deliberately thicker, warmer and softer than metal wire.
  if(o.geometry?.type==='TubeGeometry'&&/hose|rail-wall-standoff/.test(o.name)){const p=o.geometry.parameters;replace(o,new T.TubeGeometry(p.path,p.tubularSegments,Math.max(p.radius*1.65,.010),10,p.closed),metal);continue;}
  if(/shower-head-back|shower-head-silicone-face|hygienic-spray-head|hygienic-spray-face|rail-wall-rosette/.test(o.name)){o.material=/face/.test(o.name)?dark:metal;continue;}
  if(/drum-perforation|shower-nozzle|sprayer-jet|woven-towel-border|dual-flush-button-division|washer-control-tick/.test(o.name)){o.visible=false;continue;}
  // All bath furniture slabs with visible thickness become pebble-like, including washer, cupboards and mat.
  const parent=o.parent?.name;
  if((['washer','vanity','wc'].includes(parent)||o.parent===room)&&o.geometry?.type==='BoxGeometry'){
   o.geometry.computeBoundingBox();const s=o.geometry.boundingBox.getSize(new T.Vector3());if(Math.max(s.x,s.y,s.z)<1.3&&Math.min(s.x,s.y,s.z)>.015&&o.position.y<2.2){refit(o,.33);}
  }
 }
 // Give the hanging towel a closed 18 mm soft thickness rather than a single paper-thin surface.
 const towel=room.getObjectByName('draped-terry-panel');if(towel){const nx=28,ny=40,count=(nx+1)*(ny+1),vertices=[],coords=[],indices=[];for(const sign of [-1,1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny;vertices.push(R-.148-(.012+.023*v)*Math.sin(u*Math.PI*6+.14*v*v)-.014*v*v+sign*.008,1.63-v*.63+.006*Math.sin(u*11)*Math.pow(v,10),-.05+(u-.5)*.35*(1+.018*v*v));coords.push(u,v);}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2,k+count,k+count+1,k+count+nx+1,k+count+1,k+count+nx+2,k+count+nx+1);}const seam=(a,b)=>indices.push(a,b,a+count,b,b+count,a+count);for(let i=0;i<nx;i++){seam(i,i+1);seam(ny*(nx+1)+i+1,ny*(nx+1)+i);}for(let j=0;j<ny;j++){seam((j+1)*(nx+1),j*(nx+1));seam(j*(nx+1)+nx,(j+1)*(nx+1)+nx);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));g.setIndex(indices);g.computeVertexNormals();replace(towel,g,plum);}
 // A thick clay frame surrounds the real mirror; reflection itself remains intact.
 const van=room.getObjectByName('vanity');if(van){const z=F-.43,pts=[];for(let i=0;i<64;i++){const t=i/64*Math.PI*2;pts.push([L+.079,1.6+Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.44)*.420,z+Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.44)*.342]);}tube(van,pts,.019,wood,'hand-rolled-bath-mirror-frame',true);}
 // Keep the runtime duck group; replace only its children, so water bobbing and click action continue.
 const duck=room.getObjectByName('rubber-duck');if(duck){duck.clear();const ell=(name,x,y,z,a,b,c,m)=>put(duck,new T.SphereGeometry(1,28,18),m,name,x,y,z).scale.set(a,b,c);ell('clay-duck-plump-body',0,.034,.006,.076,.058,.087,yellow);ell('clay-duck-round-head',0,.105,-.043,.047,.050,.046,yellow);const beak=ell('clay-duck-pill-beak',0,.092,-.088,.031,.015,.029,mat('#d99156'));for(const s of [-1,1]){ell('clay-duck-soft-wing',s*.058,.052,.014,.023,.031,.054,yellow);ell('clay-duck-black-eye',s*.030,.117,-.079,.006,.007,.004,dark);ell('clay-duck-eye-glint',s*.031,.119,-.082,.0016,.0016,.001,cream);}ell('clay-duck-tail',0,.063,.069,.033,.034,.033,yellow);duck.userData.clayAuthored=true;}
 // Water remains an actual animated surface; preserve its geometry and reference exactly.
 const water=room.getObjectByName('bath-water');if(water){water.material.color.set('#8dbab5');water.material.roughness=.24;water.material.clearcoat=.15;water.material.userData.clayWorld=true;}
 // Align the sanitary fixture to the side wall as one assembly. Wall-mounted
 // shower, paper holder and cabinet stay on their existing wall anchors.
 const wc=room.getObjectByName('wc');if(wc){
  const wx=R-.25,wz=F-.5,origin=new T.Vector3(wx,0,wz-.04),fixture=new T.Group();fixture.name='aligned-wc-assembly';
  const names=new Set(['porcelain-wc','wc-seat','soft-close-wc-lid','cast-ceramic-cistern','cistern-removable-cap','dual-flush-button-division','seat-hinge-chrome','foot-bolt-ceramic-cap']);
  const parts=wc.children.filter(o=>names.has(o.name)||(Math.abs(o.position.x-wx)<.001&&Math.abs(o.position.y-.956)<.001&&Math.abs(o.position.z-wz-.20)<.001));
  for(const o of parts){o.position.sub(origin);fixture.add(o);}
  fixture.position.set(R-.415,0,F-.5);fixture.rotation.y=Math.PI/2;wc.add(fixture);
  // Keep the paper within reach beside the fixture, rather than behind its tank.
  for(const o of wc.children)if(Math.abs(o.position.y-1.04)<.001&&Math.abs(o.position.z-wz-.12)<.001){o.position.y=.73;o.position.z=F-.13;}
  // The old baked wall shadow encoded the previous tank/holder positions.
  // Use the current dynamic lights here so no phantom silhouette remains.
  for(const wall of room.children)if(wall.isMesh&&Math.abs(wall.position.x-R)<.001&&wall.position.y>1&&wall.material?.isMaterial){wall.material=wall.material.clone();wall.material.lightMap=null;wall.material.aoMap=null;wall.material.needsUpdate=true;}
 }
 room.userData.clayBathRevision=2;room.userData.clayBathSculpt={tiles:tileCount,foldedTowels:towelCount};
}
window.ClayBath={apply};})();
