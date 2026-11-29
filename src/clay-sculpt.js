/* Hand-built soft solids: each silhouette, not just its finish, is sculpted. */
(function(){'use strict';
function pillow(T,w,h,d,power=5,segments=12){
 const g=new T.BoxGeometry(w,h,d,segments,segments,segments),p=g.attributes.position,n=g.attributes.normal,half=[w/2,h/2,d/2];
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i)/half[0],p.getY(i)/half[1],p.getZ(i)/half[2]],den=Math.pow(v.reduce((s,x)=>s+Math.pow(Math.abs(x),power),0),1/power);
  const q=v.map(x=>x/den),normal=new T.Vector3(...q.map((x,k)=>Math.sign(x)*Math.pow(Math.abs(x),power-1)/half[k])).normalize();
  p.setXYZ(i,q[0]*half[0],q[1]*half[1],q[2]*half[2]);n.setXYZ(i,...normal.toArray());
 }
 g.userData.claySculpt=true;return g;
}
function replace(T,o,power=5,scale=[1,1,1]){
 if(!o.geometry||o.isReflector)return;const g=o.geometry;g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(Math.min(s.x,s.y,s.z)<.001)return;
 o.geometry=pillow(T,s.x*scale[0],s.y*scale[1],s.z*scale[2],power);o.geometry.translate(c.x,c.y,c.z);o.userData.clayGeometry=true;
}
function material(T,color){const m=new T.MeshStandardMaterial({color,roughness:.73});m.userData.clayWorld=true;return m;}
function tube(T,parent,points,r,mat,name,closed=false){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(32,points.length*2),r,10,closed),mat);m.name=name;m.castShadow=m.receiveShadow=true;m.userData.clayGeometry=true;parent.add(m);return m;}
function hall(T,room,data){
 const nodes=[];room.traverse(o=>{if(o.isMesh&&!o.isReflector)nodes.push(o);});
 for(const o of nodes){
  if(/hall-full-height-front|hall-overhead-front|shoe-drawer-front/.test(o.name)){replace(T,o,4,[2.4,1,1]);o.userData.clayCabinetFront=true;}
  if(/recessed-edge-pull|brass-pull-return|drawer-finger-pull/.test(o.name))o.visible=false;
  if(/sculpted-boxed-seat|authored-sewn-cushion/.test(o.name))replace(T,o,3.2,[1,1.25,1]);
  if(/continuous-brass-mirror-frame/.test(o.name)){
   const pts=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);pts.push(new T.Vector3(.005,Math.sign(sn)*Math.pow(Math.abs(sn),.45)*1.09,Math.sign(cs)*Math.pow(Math.abs(cs),.45)*.345));}
   o.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),128,.029,12,true);o.material=material(T,'#bb9369');o.userData.clayGeometry=true;
  }
 }
 const cream=material(T,'#e1c8a4'),walnut=material(T,'#98704f');
 for(const o of nodes.filter(o=>o.userData.clayCabinetFront)){
  o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
  const height=o.name==='hall-full-height-front'?.28:.075,r=o.name==='hall-full-height-front'?.021:.017;
  const points=[new T.Vector3(c.x-s.x/2-.002,c.y-height/2,c.z),new T.Vector3(c.x-s.x/2-.035,c.y-height/2+.035,c.z),new T.Vector3(c.x-s.x/2-.035,c.y+height/2-.035,c.z),new T.Vector3(c.x-s.x/2-.002,c.y+height/2,c.z)];
  // Handles belong to the original panel, so the storage door carries them when opened.
  tube(T,o,points,r,cream,'clay-loop-cabinet-pull');
 }
 const bench=room.getObjectByName('hall-bench-cushion');if(bench){bench.clear();const cushion=new T.Mesh(pillow(T,.53,.16,.645,3.4),material(T,data.colors?.[1]||'#61364e'));cushion.name='hall-soft-clay-seat';cushion.castShadow=cushion.receiveShadow=true;cushion.userData.clayGeometry=true;bench.add(cushion);const pts=[];for(let i=0;i<64;i++){let a=i/64*Math.PI*2;pts.push(new T.Vector3(Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.4)*.25,0,Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.4)*.30));}tube(T,bench,pts,.008,walnut,'rolled-cushion-seam',true);}
}
function living(T,room){
 room.traverse(o=>{if(!o.isMesh||o.isReflector)return;
  if(/sculpted-boxed-seat|authored-sewn-cushion/.test(o.name))replace(T,o,3.4);
  if(/double-sewn-seat-edge|headboard-sewn-welt/.test(o.name))o.visible=false;
 });
}
function apply(T,room,data){if(room.userData.claySculptV2)return;room.userData.claySculptV2=true;
 if(room.userData.type!=='living'){
  const w=room.userData.width,d=room.userData.depth;
  if(w&&d){const nx=Math.ceil(w/.58),nz=Math.ceil(d/.58),a=w/nx,b=d/nz,g=pillow(T,a-.006,.014,b-.006,6,6),m=material(T,'#d6c8b0'),tiles=new T.InstancedMesh(g,m,nx*nz),matrix=new T.Matrix4();let k=0;
   for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){matrix.makeTranslation(-w/2+(x+.5)*a,.008,-d/2+(z+.5)*b);tiles.setMatrixAt(k,matrix);tiles.setColorAt(k++,new T.Color().setScalar(.96+((x+z*3)%4)*.012));}
   tiles.name='hand-pressed-floor-tiles';tiles.receiveShadow=true;tiles.userData.clayAuthored=true;room.add(tiles);
  }
 }
 if(room.userData.type==='hall')hall(T,room,data);if(room.userData.type==='living')living(T,room);
}
window.ClaySculpt={pillow,replace,material,tube,apply};
})();
