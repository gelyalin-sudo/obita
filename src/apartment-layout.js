/* Layout corrections independent of the rendering style. */
(function(){
function roomClearances(T,room){
 const type=room.userData.type,move=(name,x=0,y=0,z=0)=>{const o=room.getObjectByName(name);if(o)o.position.add(new T.Vector3(x,y,z));return o;};
 if(type==='living'){
  // Compact bedside cabinet fits between the duvet and the privacy curtain.
  const bedside=move('bedside');if(bedside){const center=-room.userData.depth/2+2.38;bedside.scale.z=.54;bedside.position.z=center*(1-.54);}
  move('bedside',.015);move('bed',.025);move('bedside-lamp',0,0,.18);
  const sofa=move('sofa',.055);if(sofa){sofa.scale.z=.97;sofa.position.z=.94*(1-.97);}move('wardrobe',0,0,-.04);
  const divider=move('divider');if(divider){divider.scale.x=.97;divider.scale.z=.45;divider.position.z=-.13-(-.22*.45);}
  move('tv-unit',-.045,0,.30);
  const cloth=room.getObjectByName('gravity-draped-woven-throw');if(cloth){cloth.geometry=cloth.geometry.clone();const p=cloth.geometry.attributes.position;cloth.geometry.computeBoundingBox();const low=cloth.geometry.boundingBox.min.y;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.40)p.setY(i,.035+(y-low)*(.365/(.40-low)));}p.needsUpdate=true;cloth.geometry.computeVertexNormals();cloth.geometry.computeBoundingBox();cloth.geometry.computeBoundingSphere();}
 }
 if(type==='kitchen'){
  // Keep the countertop's rear edge inside the wall without moving the sink opening.
  const top=room.getObjectByName('radiused-worktop-with-open-sink-cutout');if(top){top.geometry=top.geometry.clone();const p=top.geometry.attributes.position,limit=room.userData.width/2-.052-top.position.x;for(let i=0;i<p.count;i++)if(p.getX(i)>limit)p.setX(i,limit);p.needsUpdate=true;top.geometry.computeVertexNormals();top.geometry.computeBoundingBox();top.geometry.computeBoundingSphere();}
 }
 if(type==='bath'){
  // Keep all sanitary parts in one frame; the tank sits BEHIND the seat.
  const R=room.userData.width/2,F=room.userData.depth/2,wc=room.getObjectByName('wc');
  if(wc&&!wc.getObjectByName('aligned-wc-assembly')){
   const wx=R-.25,wz=F-.5,origin=new T.Vector3(wx,0,wz-.04),fixture=new T.Group();fixture.name='aligned-wc-assembly';
   const names=new Set(['porcelain-wc','wc-seat','soft-close-wc-lid','cast-ceramic-cistern','cistern-removable-cap','dual-flush-button-division','seat-hinge-chrome','foot-bolt-ceramic-cap']);
   for(const o of [...wc.children]){
    const flush=Math.abs(o.position.x-wx)<.001&&Math.abs(o.position.y-.956)<.001&&Math.abs(o.position.z-wz-.20)<.001;
    if(!names.has(o.name)&&!flush)continue;
    o.position.sub(origin);fixture.add(o);
    if(/cistern|flush/.test(o.name)||flush)o.position.z+=.13;
    if(o.name==='cast-ceramic-cistern')o.geometry=window.RoomCraft.edgeBox(T,.39,.46,.17,.014);
    if(o.name==='cistern-removable-cap')o.geometry=window.RoomCraft.edgeBox(T,.40,.025,.18,.005);
    o.material=o.material.clone();o.material.lightMap=null;o.material.aoMap=null;o.material.needsUpdate=true;
   }
   fixture.userData.furniture='wc';delete wc.userData.furniture;
   fixture.position.set(R-.52,0,F-.5);fixture.rotation.y=Math.PI/2;wc.add(fixture);
   for(const o of wc.children)if(Math.abs(o.position.y-1.04)<.001&&Math.abs(o.position.z-wz-.12)<.001){o.position.y=.73;o.position.z=F-.13;}
   // Previous baked silhouettes no longer match the new wall-facing fixture.
   for(const wall of room.children)if(wall.isMesh&&Math.abs(wall.position.x-R)<.001&&wall.position.y>1&&wall.material?.isMaterial){wall.material=wall.material.clone();wall.material.lightMap=null;wall.material.aoMap=null;wall.material.needsUpdate=true;}
  }

  move('washer',.06,.004,.055);
  move('acrylic-bathtub',0,0,.04);
  const vanity=room.getObjectByName('vanity');vanity?.traverse(o=>{if(!o.isMesh||o.isReflector||/mirror/.test(o.name))return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);if(b.min.x< -room.userData.width/2+.05&&b.max.y<1.2)o.position.x+=.04;});
 }

 if(type==='hall'){
  move('hall-accessories',.10,0,1.75);
  const drawer=room.getObjectByName('storage-drawer');drawer?.traverse(o=>{if(['drawer-bottom','drawer-side'].includes(o.name))o.position.y+=.045;});
 }
}
function apply(T,root){
 if(!root)return;
 if(!root.userData.layoutClearances){
 const rooms=root.userData.roomGroups||root.children.filter(o=>o.userData.roomId);
 rooms.forEach(room=>roomClearances(T,room));
 root.userData.layoutClearances=true;root.updateMatrixWorld(true);
 }
 const nav=root.userData.navigation,cat=root.getObjectByName('cat');
 if(nav&&!root.userData.layoutActorsSettled){nav.refresh();if(cat&&cat.position.y<.15&&!nav.free(cat.position.x,cat.position.z,nav.catRadius)){const safe=nav.nearest(cat.position,nav.catRadius,nav.roomAt(cat.position.x,cat.position.z));if(safe)cat.position.set(safe.x,.02,safe.z);}root.userData.layoutActorsSettled=true;}
}
window.ApartmentLayout={apply};})();
