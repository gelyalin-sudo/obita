/* Hand-shaped kitchen: geometry, not a photographic texture filter. */
(function(){'use strict';
const done=new WeakSet();
const signed=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
// Closed superellipsoid: a small exponent makes a softly inflated slab; a larger
// exponent makes a marshmallow. Dimensions stay inside the supplied envelope.
function pillow(T,a,b,c,p=.34){
 const g=new T.SphereGeometry(1,24,16),v=g.attributes.position;
 for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),h=Math.hypot(x,z),lat=Math.atan2(y,h),lon=Math.atan2(z,x),cl=Math.cos(lat);v.setXYZ(i,a/2*signed(cl,p)*signed(Math.cos(lon),p),b/2*signed(Math.sin(lat),p),c/2*signed(cl,p)*signed(Math.sin(lon),p));}
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData.claySculpt=true;return g;
}
function vessel(T,rings,power=3.2){const pos=[],uv=[],idx=[],N=64;for(const [a,b,y] of rings)for(let j=0;j<=N;j++){const t=j/N*Math.PI*2;pos.push(signed(Math.cos(t),2/power)*a/2,y,signed(Math.sin(t),2/power)*b/2);uv.push(j/N,y);}for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,b,c,d);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.userData.claySculpt=true;return g;}
function mat(T,color){const m=new T.MeshStandardMaterial({color,roughness:.68});m.userData.clayWorld=true;return m;}
function add(T,parent,name,g,m,pos){const o=new T.Mesh(g,m);o.name=name;if(pos)o.position.set(...pos);o.castShadow=o.receiveShadow=true;o.userData.clayGeometry=true;parent.add(o);return o;}
function shape(T,o,p=.32,extra){if(!o.geometry||o.isInstancedMesh)return;const bb=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox),s=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());if(extra)extra(s,c);const g=pillow(T,s.x,s.y,s.z,p);g.translate(c.x,c.y,c.z);o.geometry=g;o.userData.clayGeometry=true;}
function pipe(T,parent,name,points,r,m){return add(T,parent,name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),32,r,12),m);}
function apply(T,room,data={}){
 if(!room||done.has(room))return;done.add(room);
 const w=room.userData.width||2.3,d=room.userData.depth||9.82/2.3,k=room.getObjectByName('kitchen'),table=room.getObjectByName('table'),shelf=room.getObjectByName('shelf');
 const x=w/2-.31,z=-.15,sage=mat(T,data.colors?.[0]||'#9da58a'),plum=mat(T,data.colors?.[1]||'#61364e'),cream=mat(T,'#eee3cb'),wood=mat(T,'#a77c59'),brass=mat(T,'#b99a61'),black=mat(T,'#384044');let replaced=0;
 // Give all manufactured furniture a clay silhouette while preserving the
 // existing group, interaction pivots and dimensions of small functional parts.
 for(const group of [k,table,shelf,room.getObjectByName('fridge-body'),room.getObjectByName('fridge-door')])group?.traverse(o=>{if(!o.isMesh||!o.geometry||o.userData.clayGeometry||o.isReflector)return;const bb=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox),s=bb.getSize(new T.Vector3());if((o.geometry.type==='BoxGeometry'||o.geometry.type==='ExtrudeGeometry')&&Math.max(s.x,s.y,s.z)<2.7&&Math.min(s.x,s.y,s.z)>.012&&!/cutout/.test(o.name)){shape(T,o,.28);replaced++;}});
 if(k){
  // Replace the narrow shaker rails with single sculpted door slabs; their
  // convex centres and wide radii read as clay from across the room.
  const centres=k.children.filter(o=>o.name==='recessed-shaker-centre');
  for(const o of k.children)if(['shaker-door-rail','shaker-door-stile','cast-brass-cabinet-pulls','recessed-shaker-centre'].includes(o.name))o.visible=false;
  for(const old of centres){const b=old.geometry.boundingBox||(old.geometry.computeBoundingBox(),old.geometry.boundingBox),sz=b.getSize(new T.Vector3()),height=sz.y+.119,width=sz.z+.119,front=x-.319;
   add(T,k,'kneaded-lower-cabinet-front',pillow(T,.082,height,width,.28),sage,[front+.041,.47,old.position.z]);
   const hz=old.position.z+width*.32;pipe(T,k,'rolled-clay-cabinet-pull',[[front-.006,.52,hz],[front-.035,.54,hz],[front-.035,.63,hz],[front-.006,.65,hz]],.012,brass);
  }
  for(const o of k.children)if(o.name==='satin-upper-cabinet-front'){
   shape(T,o,.32,(s,c)=>{const old=s.x;s.x=.080;c.x+=(s.x-old)/2;});o.material=cream;const b=o.geometry.boundingBox,s=b.getSize(new T.Vector3()),front=o.position.x+b.min.x,hz=o.position.z+s.z*.32;
   pipe(T,k,'rolled-clay-upper-pull',[[front-.003,o.position.y-.07,hz],[front-.03,o.position.y-.055,hz],[front-.03,o.position.y+.055,hz],[front-.003,o.position.y+.07,hz]],.011,brass);
  }
  // A chunky rolled wooden edge follows the real counter and leaves the sink
  // opening intact. Its broad top is continuous with the existing cutout mesh.
  const top=k.getObjectByName('radiused-worktop-with-open-sink-cutout');if(top){top.material=wood;const bb=top.geometry.boundingBox||(top.geometry.computeBoundingBox(),top.geometry.boundingBox),sz=bb.getSize(new T.Vector3());add(T,k,'rolled-worktop-front',pillow(T,.07,.065,sz.z,.22),wood,[x-.29,.935,z]);}
  const sink=k.getObjectByName('kitchen-sink');if(sink){sink.geometry=vessel(T,[[.34,.44,.76],[.43,.55,.94],[.435,.555,.967],[.425,.545,.98],[.390,.510,.985],[.360,.480,.970],[.320,.425,.80],[.29,.385,.780],[.001,.001,.777]],3.2);sink.material=cream;sink.userData.clayGeometry=true;}
  // Thicken the tap into a soft bent clay cord, retaining its outlet location.
  k.traverse(o=>{if(o.isMesh&&o.geometry?.type==='TubeGeometry'&&o.geometry.parameters.radius>.009&&o.geometry.parameters.radius<.016){const p=o.geometry.parameters;if(p.path){o.geometry=new T.TubeGeometry(p.path,32,.020,12);o.material=cream;o.userData.clayGeometry=true;}}});
  // Hood and microwave take a warm enamel-clay finish, with raised simple
  // controls, avoiding the razor-thin metallic read of the previous scene.
  for(const o of k.children){if(!o.isMesh||!o.visible||o.userData.clayGeometry===false)continue;const yy=o.position.y,zz=o.position.z;if(yy>1.56&&yy<1.67&&zz<-.40&&zz>-.99&&!/filter|index/.test(o.name)){o.material=cream;}if(yy>1.76&&yy<2.15&&zz>.25&&zz<.85&&o.material?.metalness>.1)o.material=cream;}
  // Sculpted control beads remain at the appliance face, not in the aisle.
  for(const yy of [1.89,1.94,1.99])add(T,k,'microwave-clay-button',new T.SphereGeometry(.012,16,12),brass,[x-.182,yy,.78]);
  // Rounded chopping board, folded towel and a little lidded clay pot make the
  // workspace feel physically handmade, while fitting the existing rear strip.
  add(T,k,'rolled-clay-tea-pot',vessel(T,[[.10,.10,0],[.14,.14,.025],[.145,.145,.10],[.105,.105,.135],[.001,.001,.14]],2.4),cream,[x-.10,.974,-1.11]);
  add(T,k,'tea-pot-lid-knob',new T.SphereGeometry(.020,16,12),brass,[x-.10,1.13,-1.11]);
 }
 // Pillow-shaped glazed tiles: raised centres, wide rounded corners and deep
 // little grout valleys. Every tile occupies its existing patch of wall.
 room.traverse(o=>{if(o.name!=='glazed-backsplash-tile')return;shape(T,o,.36,(s,c)=>{s.x=.026;c.x-=.006;});o.material=cream;replaced++;});
 if(table){
  // Rebuild chair backs as plump closed cushions; preserve their curved pose.
  for(const o of table.children){if(o.name==='curved-dining-chair-back'){shape(T,o,.52);o.material=plum;}if(o.name==='chair-tailored-edge-seam')o.visible=false;if(o.name==='fitted-chair-seat'){
   const bb=new T.Box3().setFromObject(o),s=bb.getSize(new T.Vector3());o.traverse(n=>{if(n.isMesh)n.visible=false;});add(T,o,'soft-clay-dining-seat',pillow(T,.44,.105,.44,.55),plum,[0,0,0]);
  }}
  const tabletop=table.children.find(o=>o.isMesh&&Math.abs(o.position.y-.76)<.008);if(tabletop){shape(T,tabletop,.35);tabletop.material=wood;}
  // Soft rounded table legs remain inside the existing seating footprint.
  table.traverse(o=>{if(o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.height>.3){o.material=wood;const q=o.geometry.parameters;const h=q.height;const g=new T.CapsuleGeometry(Math.max(q.radiusTop,q.radiusBottom),Math.max(.001,h-2*Math.max(q.radiusTop,q.radiusBottom)),6,12);o.geometry=g;o.userData.clayGeometry=true;}});
  const cup=table.getObjectByName('tea-cup');if(cup){cup.geometry=vessel(T,[[.07,.07,.80],[.087,.087,.813],[.094,.094,.862],[.087,.087,.878],[.068,.068,.878],[.061,.061,.864],[.057,.057,.815],[.001,.001,.815]],2);cup.material=cream;cup.userData.clayGeometry=true;}
 }
 const fridge=room.getObjectByName('fridge-door');if(fridge){for(const o of fridge.children){if(!o.isMesh)continue;const b=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox),s=b.getSize(new T.Vector3());if(s.y>2&&s.z>.65){shape(T,o,.30);o.material=cream;}if(o.geometry.type==='TubeGeometry'&&o.geometry.parameters.path){o.geometry=new T.TubeGeometry(o.geometry.parameters.path,32,.022,12);o.material=brass;o.userData.clayGeometry=true;}}}
 room.userData.clayKitchen={revision:2,replaced};return room.userData.clayKitchen;
}
window.ClayKitchen={apply,pillow};
})();
