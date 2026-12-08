/* One persistent apartment, approximate measured-area shell, world-space navigation. */
(function(){'use strict';
const catRadius=.15;
const collisionLayer=31;
function build(T,data,texture){
 const root=new T.Group();root.name='connected-ufa';const front=19.55/3.5/2,hallDepth=8.95/3.5,hallZ=front+.12+hallDepth/2;
 const definitions=[{type:'living',w:3.5,d:19.55/3.5,x:0,z:0,yaw:0},{type:'kitchen',w:2.3,d:9.82/2.3,x:3.02,z:front-9.82/2.3/2,yaw:0},{type:'hall',w:3.5,d:hallDepth,x:2.2,z:hallZ,yaw:0},{type:'bath',w:1.8,d:4.22/1.8,x:.45-.12-4.22/1.8/2,z:hallZ,yaw:Math.PI/2}];
 const rooms=[];
 for(const def of definitions){const info=data.rooms.find(r=>r.type===def.type);if(!info)continue;const factor=Math.sqrt(info.weight/(def.w*def.d));if(Math.abs(factor-1)>.001)throw Error('Для общей прогулки нужны исходные площади уфимского примера.');const single=window.UfaInterior.build(T,{...data,connected:false,connectedRoom:true,focus:info.id},texture),r=single.children[0];r.position.set(def.x,0,def.z);r.rotation.y=def.yaw;r.userData.localBounds={...r.userData.bounds};r.userData.type=def.type;r.userData.title=info.name||def.type;r.userData.width=def.w;r.userData.depth=def.d;r.userData.yaw=def.yaw;root.add(r);rooms.push(r);}
 root.updateMatrixWorld(true);
 const floors=rooms.map(r=>{const w=r.userData.width,d=r.userData.depth,points=[[-w/2,-d/2],[w/2,d/2]].map(([x,z])=>r.localToWorld(new T.Vector3(x,0,z)));return {id:r.name,minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))};});
 const portals=[{x:1.19,z:front+.06,yaw:0,from:rooms[0].name,to:rooms[2].name},{x:3.02,z:front+.06,yaw:0,from:rooms[1].name,to:rooms[2].name},{x:.39,z:hallZ,yaw:Math.PI/2,from:rooms[3].name,to:rooms[2].name}];
 const ivory=new T.MeshStandardMaterial({color:'#e6dfd2',roughness:.75}),wood=new T.MeshStandardMaterial({color:'#b09774',roughness:.65}),gold=new T.MeshStandardMaterial({color:'#a98c58',metalness:.7,roughness:.3});
 function box(p,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
 for(const portal of portals){
  const frame=new T.Group();frame.name='doorway-'+portal.from;frame.position.set(portal.x,0,portal.z);frame.rotation.y=portal.yaw;root.add(frame);
  box(frame,0,-.035,0,.84,.07,.35,wood);
  for(const x of [-.435,.435])box(frame,x,1.095,0,.045,2.19,.26,ivory);
  box(frame,0,2.19,0,.92,.05,.26,ivory);
  if(portal.from===rooms[1].name)continue;
  const leaf=new T.Group();leaf.name='open-door';leaf.userData.furniture='open-door';leaf.position.set(-.395,0,-.06);leaf.rotation.y=-Math.PI/2;frame.add(leaf);
  box(leaf,.395,1.055,0,.79,2.11,.035,ivory);window.ApartmentDoors?.install(T,portal,leaf,gold);
 }
 const bounds={minX:Math.min(...floors.map(f=>f.minX)),maxX:Math.max(...floors.map(f=>f.maxX)),minZ:Math.min(...floors.map(f=>f.minZ)),maxZ:Math.max(...floors.map(f=>f.maxZ))};
 root.userData={ufa:true,connected:true,provisionalDimensions:true,rooms:4,floors,portals,bounds,roomGroups:rooms};window.ApartmentLayout?.apply(T,root);return root;
}
function navigation(T,model){const {floors,portals,bounds,roomGroups}=model.userData;const bathroom=roomGroups.find(room=>room.userData.type==='bath')?.name;let objects=[];const grids=new Map(),moving=new Map();
 function refresh(){grids.clear();moving.clear();model.updateMatrixWorld(true);objects=[];model.traverse(o=>{if(o.userData.furniture&&!['rug','divider','mirror'].includes(o.userData.furniture))objects.push({key:o.userData.furniture,object:o,box:new T.Box3().setFromObject(o)});});}
 function obstacleUpdate(){
  for(const {object,box} of objects){
   if(!object.userData.dynamicCollision||object.userData.portalDoor)continue;
   const previous=moving.get(object);
   if(previous?.x===object.position.x&&previous.yaw===object.rotation.y)continue;
   box.setFromObject(object);
   moving.set(object,{x:object.position.x,yaw:object.rotation.y});
  }
 }
 function contains(f,x,z,m=0){return x>=f.minX+m&&x<=f.maxX-m&&z>=f.minZ+m&&z<=f.maxZ-m;}
 function onFloor(x,z,r){return floors.some(f=>contains(f,x,z,r+.055))||portals.some(p=>{const dx=x-p.x,dz=z-p.z,along=Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz,across=Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz;return Math.abs(along)<=.41-r&&Math.abs(across)<=.37;});}
 function free(x,z,r=.13){return onFloor(x,z,r)&&!portals.some(p=>{if(!p.door||p.door.state.angle< -1.35)return false;const dx=x-p.x,dz=z-p.z;return Math.abs(Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz)<.47+r&&Math.abs(Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)<.12+r;})&&!objects.some(o=>o.object.userData.blocksWalk?o.object.userData.blocksWalk(x,z,r):o.object.userData.portalDoor?window.ApartmentDoors.collision(T,o.object.userData.portalDoor,x,z,r):x>o.box.min.x-r&&x<o.box.max.x+r&&z>o.box.min.z-r&&z<o.box.max.z+r);}
 function roomAt(x,z,previous){return floors.find(f=>contains(f,x,z))?.id||previous||roomGroups[0].name;}
 function nearest(point,r=.13,roomId,reachableFrom){
 const step=.10,nx=Math.ceil((bounds.maxX-bounds.minX)/step),nz=Math.ceil((bounds.maxZ-bounds.minZ)/step),nodes=[];let seed=-1,seedDist=Infinity;
 for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=bounds.minX+.08+ix*step,z=bounds.minZ+.08+iz*step,ok=free(x,z,r)&&(!roomId||roomAt(x,z)===roomId),id=nodes.length;nodes.push({x,z,ok});if(ok&&reachableFrom){const d=(x-reachableFrom.x)**2+(z-reachableFrom.z)**2;if(d<seedDist){seedDist=d;seed=id;}}}
 let reachable=null;if(reachableFrom&&seed>=0){reachable=new Set([seed]);const queue=[seed];for(let q=0;q<queue.length;q++){const i=queue[q],a=nodes[i];for(const j of [i-1,i+1,i-nx,i+nx]){const b=nodes[j];if(!b?.ok||reachable.has(j)||Math.hypot(a.x-b.x,a.z-b.z)>step*1.1||!free((a.x+b.x)/2,(a.z+b.z)/2,r))continue;reachable.add(j);queue.push(j);}}}
 let best=null,dist=Infinity;for(let i=0;i<nodes.length;i++){const n=nodes[i];if(!n.ok||reachable&&!reachable.has(i))continue;const d=(n.x-point.x)**2+(n.z-point.z)**2;if(d<dist){dist=d;best=new T.Vector3(n.x,1.62,n.z);}}return best;
 }

 function path(from,to,r=catRadius){
  obstacleUpdate();
  const startRoom=roomAt(from.x,from.z),endRoom=roomAt(to.x,to.z);
  // The aisle between the toilet and washer is narrower than the regular grid spacing.
  const step=startRoom===bathroom||endRoom===bathroom ? .08 : .12;
  const nx=Math.ceil((bounds.maxX-bounds.minX)/step)+1,nz=Math.ceil((bounds.maxZ-bounds.minZ)/step)+1,prev=new Map();const stamp=[r,step,...portals.map(p=>p.door?.state.angle??0),...objects.filter(o=>o.object.userData.dynamicCollision).flatMap(o=>[o.box.min.x,o.box.max.x,o.box.min.z,o.box.max.z])].map(v=>Number(v).toFixed(4)).join('|');const gridKey=step+'|'+r;let grid=grids.get(gridKey);if(grid?.stamp!==stamp){const nodes=[];for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=bounds.minX+ix*step,z=bounds.minZ+iz*step;nodes.push({x,z,ix,iz,ok:free(x,z,r)});}grid={stamp,nodes};grids.set(gridKey,grid);}const nodes=grid.nodes;let a=-1,b=-1,da=Infinity,db=Infinity;nodes.forEach((n,id)=>{if(!n.ok)return;const d1=(n.x-from.x)**2+(n.z-from.z)**2,d2=(n.x-to.x)**2+(n.z-to.z)**2;if(d1<da){da=d1;a=id;}if(d2<db){db=d2;b=id;}});if(a<0||b<0)return[];const queue=[a];prev.set(a,-1);for(let q=0;q<queue.length;q++){const i=queue[q];if(i===b)break;const n=nodes[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=n.ix+dx,zz=n.iz+dz,j=zz*nx+xx;if(xx<0||zz<0||xx>=nx||zz>=nz||prev.has(j)||!nodes[j].ok)continue;const v=nodes[j];if(!free((n.x+v.x)/2,(n.z+v.z)/2,r))continue;prev.set(j,i);queue.push(j);}}let waitingDoor=null;if(!prev.has(b)){const queueRooms=[{id:startRoom,via:[]}],seen=new Set([startRoom]);let gates=[];for(const item of queueRooms){if(item.id===endRoom){gates=item.via;break;}for(const p of portals){const next=p.from===item.id?p.to:p.to===item.id?p.from:null;if(next&&!seen.has(next)){seen.add(next);queueRooms.push({id:next,via:[...item.via,p]});}}}const closed=gates.find(p=>p.door&&p.door.state.angle>=-1.35);if(!closed)return[];waitingDoor=closed.from;let best=Infinity;for(const id of prev.keys()){const n=nodes[id],d=(n.x-closed.x)**2+(n.z-closed.z)**2;if(d<best){best=d;b=id;}}}const out=[];for(let i=b;i!==-1;i=prev.get(i))out.push({x:nodes[i].x,z:nodes[i].z});out.reverse();out.waitingDoor=waitingDoor;return out;}
 refresh();return {free,onFloor,roomAt,nearest,path,refresh,obstacleUpdate,bounds,catRadius,objects:()=>objects};
}
function experience(T,model,data,callback,reduced){const nav=navigation(T,model),rooms=model.userData.roomGroups;model.userData.navigation=nav;let active=data.focus||rooms[0].name,notified=null,owner=null;const entries=[];
 for(const room of rooms){const roomData={...data,focus:room.name,connected:true,runtimeActive:room.name===active,catOwner:room.userData.type==='living',globalTick:room.userData.type==='bath',navigation:nav};const proxy={children:[room],updateMatrixWorld:force=>model.updateMatrixWorld(force)};const runtime=window.ObitaExperience.create(T,proxy,roomData,(a,v)=>callback(a,v),reduced);const e={room,data:roomData,runtime,camera:new T.PerspectiveCamera(),
  worldToRoom:room.matrixWorld.clone().invert(),inverseRotation:room.getWorldQuaternion(new T.Quaternion()).invert(),
  viewer:{pos:new T.Vector3(),pose:'stand',yaw:0}};entries.push(e);if(roomData.catOwner)owner=e;}
 nav.refresh();const doors=window.ApartmentDoors?.create(T,model,callback,reduced,()=>owner?.runtime.debug().cat);
 function localViewer(e,v){const p=v.pos.clone().applyMatrix4(e.worldToRoom);return {...v,pos:p,yaw:(v.yaw||0)+e.room.userData.yaw};}
 function actionEntry(name){if(['pet-cat','cat-follow','cat-bed'].includes(name))return owner;if(name==='fridge')return entries.find(e=>e.room.userData.type==='kitchen');return entries.find(e=>e.room.name===active)||entries[0];}
 function act(name,viewer){if(name==='door-nearest'||name.startsWith('door:')){if(entries[0].runtime.isBusy())return{};return doors?.act(name,viewer)||{};}if(doors?.isBusy()&&name!=='fridge')return{};const e=actionEntry(name);if(!e)return{};const result=e.runtime.act(name,localViewer(e,viewer));if(result?.camera){const c=result.camera,p=e.room.localToWorld(new T.Vector3(c.x,c.y,c.z));result.camera={...c,x:p.x,y:p.y,z:p.z,yaw:c.yaw-e.room.userData.yaw};}if(result?.lookAt)result.lookAt=e.room.localToWorld(result.lookAt.clone());if(result?.stepTo)result.stepTo=e.room.localToWorld(result.stepTo);return result;}
 function tick(dt,now,viewer){const doorBusy=doors?.tick(dt,viewer);nav.obstacleUpdate();active=nav.roomAt(viewer.pos.x,viewer.pos.z,active);let busy=doorBusy;for(const e of entries){e.data.runtimeActive=e.room.name===active;e.viewer.pos.copy(viewer.pos).applyMatrix4(e.worldToRoom);e.viewer.yaw=(viewer.yaw||0)+e.room.userData.yaw;e.viewer.pose=e.data.runtimeActive?viewer.pose:'stand';busy=e.runtime.tick(dt,now,e.viewer)||busy;}if(notified!==active){notified=active;callback('current-room',active);}return busy;}
 function afterCamera(camera,pose,blend){for(const e of entries){e.camera.position.copy(camera.position).applyMatrix4(e.worldToRoom);e.camera.quaternion.multiplyQuaternions(e.inverseRotation,camera.quaternion);e.camera.aspect=camera.aspect;e.runtime.afterCamera(e.camera,e.data.runtimeActive?pose:'stand',blend);}doors?.afterCamera(camera);}
 return {handles:n=>n==='door-nearest'||n.startsWith('door:')||entries[0].runtime.handles(n),act,tick,afterCamera,poseHeight:pose=>entries.find(e=>e.data.runtimeActive)?.runtime.poseHeight(pose),isBusy:()=>doors?.isBusy()||entries[0].runtime.isBusy(),cancelMotion:()=>{doors?.cancel();const motion=window.ObitaExperience.state().interaction;if(motion)entries.find(e=>e.runtime.debug().motion?.room===e.room.name)?.runtime.cancelMotion();},dispose:()=>{doors?.dispose();entries.forEach(e=>e.runtime.dispose());},activeRoom:()=>active,refreshLighting:()=>entries.forEach(e=>e.runtime.refreshLighting()),debug:()=>({entries,owner,nav,active,doors}),navigation:nav};
}
// A room can only be seen through a doorway. Keep the current room and any
// neighbors reached through doorways in the camera frustum.
function roomVisibility(T,model,camera){
 const {portals,roomGroups,navigation}=model.userData;
 const frustum=new T.Frustum(),viewProjection=new T.Matrix4(),seen=new Set();
 const masks=new Map();
 const sharedActors=[model.getObjectByName('cat')];
 for(const [index,room] of roomGroups.entries()){
  const layer=index+1;
  masks.set(room.name,1<<layer);
  // Keep the lights on the common layer so passing a doorway doesn't recompile shaders.
  room.traverse(object=>{
   if(object.geometry)object.layers.set(layer);
   if(object.userData.firstPerson)sharedActors.push(object);
  });
 }
 // Hands follow the camera even when their animation belongs to another room.
 for(const actor of sharedActors)actor?.traverse(object=>object.layers.set(0));
 const doors=portals.map(portal=>{
  const x=Math.abs(Math.cos(portal.yaw))*.55+Math.abs(Math.sin(portal.yaw))*.30;
  const z=Math.abs(Math.sin(portal.yaw))*.55+Math.abs(Math.cos(portal.yaw))*.30;
  return {portal,opening:new T.Box3(new T.Vector3(portal.x-x,-.12,portal.z-z),new T.Vector3(portal.x+x,2.36,portal.z+z))};
 });
 function apply(active){
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  seen.clear();seen.add(navigation.roomAt(camera.position.x,camera.position.z,active));
  for(let size=0;size!==seen.size;){
   size=seen.size;
   for(const {portal,opening} of doors){
    if(seen.has(portal.from)===seen.has(portal.to))continue;
    if(frustum.intersectsBox(opening)||opening.containsPoint(camera.position)){seen.add(portal.from);seen.add(portal.to);}
   }
  }
  camera.layers.mask=1;
  for(const room of seen)camera.layers.mask|=masks.get(room)||0;
 }
 return {apply,has:room=>seen.has(room),maskFor:room=>1|(masks.get(room)||0)};
}
function batchStaticMeshes(T,model){
 const matrix=new T.Matrix4(),inverse=new T.Matrix4(),position=new T.Vector3();
 for(const room of model.userData.roomGroups){
  inverse.copy(room.matrixWorld).invert();
  const groups=new Map();
  function collect(object){
   if(!object.visible||object.name==='life-interactions'||object.userData.action||object.userData.dynamicCollision||object.userData.unbatched)return;
   const geometry=object.geometry,material=object.material;
   if(object.isMesh&&!object.isReflector&&!object.isInstancedMesh&&!object.isSkinnedMesh&&material?.isMaterial&&
      !material.transparent&&!geometry.morphAttributes.position&&geometry.drawRange.count===Infinity&&
      Object.values(geometry.attributes).every(attribute=>!attribute.isInterleavedBufferAttribute&&attribute.array instanceof Float32Array)){
    const {x,y,z}=position.setFromMatrixPosition(object.matrixWorld).applyMatrix4(inverse);
    const cell=[x,y,z].map(value=>Math.floor(value/2)).join(',');
    const layout=Object.entries(geometry.attributes).map(([name,attribute])=>[name,attribute.itemSize,attribute.normalized]).sort();
    const key=JSON.stringify([material.id,cell,layout,object.castShadow,object.receiveShadow,object.renderOrder,object.layers.mask]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(object);
   }
   for(const child of object.children)collect(child);
  }
  collect(room);
  for(const meshes of groups.values()){
   if(meshes.length<4)continue;
   const first=meshes[0],vertices=meshes.reduce((sum,mesh)=>sum+mesh.geometry.attributes.position.count,0);
   const combined=new T.BufferGeometry(),attributes={};
   for(const [name,attribute] of Object.entries(first.geometry.attributes)){
    const array=new Float32Array(vertices*attribute.itemSize);
    attributes[name]=array;
    combined.setAttribute(name,new T.BufferAttribute(array,attribute.itemSize,attribute.normalized));
   }
   const indexCount=meshes.reduce((sum,mesh)=>sum+(mesh.geometry.index?.count??mesh.geometry.attributes.position.count),0);
   const indices=vertices>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
   let vertexOffset=0,indexOffset=0;
   for(const mesh of meshes){
    const geometry=mesh.geometry.clone();
    geometry.applyMatrix4(matrix.multiplyMatrices(inverse,mesh.matrixWorld));
    for(const [name,array] of Object.entries(attributes)){
     const attribute=geometry.attributes[name];
     array.set(attribute.array,vertexOffset*attribute.itemSize);
    }
    const count=geometry.index?.count??geometry.attributes.position.count;
    for(let i=0;i<count;i++)indices[indexOffset++]=vertexOffset+(geometry.index?.getX(i)??i);
    vertexOffset+=geometry.attributes.position.count;
    mesh.userData.unbatchedLayer=mesh.layers.mask;
    mesh.layers.set(collisionLayer);
   }
   combined.setIndex(new T.BufferAttribute(indices,1));
   const batch=new T.Mesh(combined,first.material);
   batch.name='static-room-batch';
   batch.layers.mask=first.userData.unbatchedLayer;
   batch.castShadow=first.castShadow;
   batch.receiveShadow=first.receiveShadow;
   batch.renderOrder=first.renderOrder;
   batch.raycast=()=>{};
   room.add(batch);
  }
 }
}
// Test the actual camera frame and occluders before choosing the companion view.
function catVisible(T,cat,camera,nav){
 const point=cat.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.25,0));
 const projected=point.clone().project(camera);
 if(projected.z< -1||projected.z>1||Math.abs(projected.x)>.86||Math.abs(projected.y)>.82)return false;
 const distance=camera.position.distanceTo(point);
 const ray=new T.Ray(camera.position,point.clone().sub(camera.position).normalize()),hit=new T.Vector3();
 if(nav?.objects().some(({key,box})=>{
  // The bed's aggregate box includes the tall headboard, above its mattress.
  if(key==='bed'&&point.y>.7&&point.x>=box.min.x&&point.x<=box.max.x&&point.z>=box.min.z&&point.z<=box.max.z)return false;
  return ray.intersectBox(box,hit)&&hit.distanceTo(camera.position)<distance-.35;
 }))return false;
 if(nav)for(let t=0;t<1;t+=.025){const p=camera.position.clone().lerp(point,t);if(!nav.onFloor(p.x,p.z,0))return false;}
 return true;
}
window.ConnectedApartment={catVisible,build,navigation,experience,roomVisibility,batchStaticMeshes,collisionLayer};
})();
