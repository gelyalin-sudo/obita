/* A hand-sculpted plasticine finish for the existing continuous apartment.
   Preserves action groups and adds measured clearances after sculpting. */
(function(){'use strict';
const processed=new WeakSet(),materialCache=new WeakMap();let clayBump=null;
function texture(T){if(clayBump)return clayBump;const n=256,a=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;let h=.5+.025*Math.sin(u*19+Math.sin(v*11))+.018*Math.sin(v*27+u*13);for(const [cx,cy,ang] of [[.24,.36,.7],[.78,.73,-.5]]){const xx=u-cx,yy=v-cy,rx=xx*Math.cos(ang)-yy*Math.sin(ang),ry=xx*Math.sin(ang)+yy*Math.cos(ang),d=Math.sqrt(rx*rx*1.4+ry*ry*.7),mask=Math.exp(-Math.pow(d/.16,4));h+=.028*Math.sin(d*320)*mask;}const i=(y*n+x)*4;for(let k=0;k<3;k++)a[i+k]=Math.round(h*255);a[i+3]=255;}
 const t=new T.DataTexture(a,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.repeat.set(2.5,2.5);t.needsUpdate=true;clayBump=t;return t;
}
function ancestor(o,predicate){for(let p=o;p;p=p.parent)if(predicate(p))return p;return null;}
function character(o){return ancestor(o,p=>p.userData.clayCharacter||p.userData.characterModel||['cat','first-person-body','body-connected-arm','door-gesture'].includes(p.name));}
function flat(T,color){const m=new T.MeshStandardMaterial({color,roughness:.67,metalness:0,bumpMap:texture(T),bumpScale:.0012});m.userData.clayWorld=true;m.userData.envMultiplier=.65;return m;}
function rounded(T,a,b,c,r){return window.RoomCraft.edgeBox(T,a,b,c,r);}
function ceramicPlant(T,group){
 group.clear();const pot=flat(T,'#b88567'),leaf=flat(T,'#819568'),dark=flat(T,'#72553e');
 const add=(geo,m,x,y,z,s)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);if(s)o.scale.set(...s);o.castShadow=o.receiveShadow=true;o.userData.clayAuthored=true;group.add(o);return o;};
 add(new T.LatheGeometry([[0,0],[.14,0],[.19,.04],[.205,.30],[.218,.325],[.22,.35],[.18,.35],[.175,.32],[.165,.055],[0,.055]].map(v=>new T.Vector2(...v)),40),pot,0,0,0);
 add(new T.CylinderGeometry(.17,.17,.015,32),dark,0,.31,0);
 for(let i=0;i<7;i++){const a=i*2.4,x=Math.sin(a)*.18,z=Math.cos(a)*.18,h=.60+(i%3)*.09;const curve=new T.CatmullRomCurve3([new T.Vector3(0,.32,0),new T.Vector3(x*.4,.52,z*.4),new T.Vector3(x,h,z)]);add(new T.TubeGeometry(curve,12,.012,7),leaf,0,0,0);for(let j=0;j<2;j++){const q=add(new T.SphereGeometry(1,20,12),leaf,x+(j?-.045:.035),h-j*.11,z,[.075,.15,.035]);q.rotation.set(.3, a, (j?-.4:.4));}}
 group.name='sculpted-clay-plant';group.userData.clayAuthored=true;
}
function city(T,room,type,data){
 const w=room.userData.width||3.5,d=room.userData.depth||19.55/3.5,B=-d/2,night=data.light!=='day';
 let outside=room.getObjectByName('approximate-city-view');if(outside)outside.clear();else{outside=new T.Group();outside.name='approximate-city-view';room.add(outside);}
 const sky=new T.Mesh(new T.PlaneGeometry(140,90),new T.MeshBasicMaterial({color:night?'#496179':'#b7d6d2'}));sky.position.set(0,15,B-70);outside.add(sky);
 const buildingColors=['#caa58d','#c5c1a5','#a7bcb4','#d6b39d','#b7b9c7'];
 for(let i=0;i<13;i++){const h=7+(i*7%8),x=(i-6)*4.5,z=B-30-(i%3)*4,m=flat(T,buildingColors[i%5]);const b=new T.Mesh(rounded(T,3.5,h,3,.35),m);b.position.set(x,h/2-4,z);outside.add(b);const wm=new T.MeshBasicMaterial({color:night?'#efce8b':'#8babab'});const inst=new T.InstancedMesh(new T.PlaneGeometry(.60,.82),wm,Math.floor((h-1)/1.5)*3);let k=0;const tr=new T.Matrix4();for(let y=-3;y<h-5;y+=1.5)for(const dx of [-.95,0,.95]){if(k>=inst.count)break;tr.makeTranslation(x+dx,y,z+1.54);inst.setMatrixAt(k++,tr);}inst.count=k;outside.add(inst);}
 const ground=new T.Mesh(new T.PlaneGeometry(140,90),flat(T,'#b8c4a1'));ground.rotation.x=-Math.PI/2;ground.position.set(0,-4.4,B-36);outside.add(ground);
 for(let i=0;i<9;i++){const trunk=new T.Mesh(new T.CylinderGeometry(.22,.32,2.7,12),flat(T,'#ad896d'));trunk.position.set((i-4)*4,-3.05,B-24);outside.add(trunk);const tree=new T.Mesh(new T.SphereGeometry(1,20,14),flat(T,i%2?'#8eac83':'#759781'));tree.position.set((i-4)*4,-1.7,B-24);tree.scale.set(1.9,2.8,1.6);outside.add(tree);}
 outside.traverse(o=>{o.userData.clayAuthored=true;o.castShadow=o.receiveShadow=false;});
 if(type==='kitchen')room.traverse(o=>{if(o.isMesh&&o.name==='kitchen-window-glazing'){o.material=new T.MeshPhysicalMaterial({color:'#cce4df',transparent:true,opacity:.10,roughness:.2,depthWrite:false});o.userData.clayAuthored=true;}});
}
function floorBoards(T,room){
 const w=room.userData.width||3.5,d=room.userData.depth||19.55/3.5,n=12,span=w/n,parts=[];
 for(let i=0;i<n;i++){let z=-d/2;let count=0;while(z<d/2-.01){const len=Math.min(count===0?(i%2?1.05:1.8):1.8,d/2-z);parts.push([(-w+span)/2+i*span,.006,z+len/2,len]);z+=len;count++;}}
 const mat=flat(T,'#b58d6e'),inst=new T.InstancedMesh(rounded(T,span-.003,.012,1,.004),mat,parts.length),m=new T.Matrix4();parts.forEach(([x,y,z,len],i)=>{m.compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(1,1,len-.003));inst.setMatrixAt(i,m);inst.setColorAt(i,new T.Color().setScalar(.94+(i%5)*.015));});inst.name='hand-rolled-floor-planks';inst.receiveShadow=true;inst.userData.clayAuthored=true;room.add(inst);
}
function finishMaterial(T,o,m){
 if(!m||m.userData.clayWorld||m.userData.clayCharacter||!m.isMeshStandardMaterial)return m;
 const kind=m.userData.interiorSurface,wood=kind==='wood'||m.userData.realTexture==='joinery'||o.name==='oak-floor';
 const isArt=m.map?.name==='bedroom-art.png'||o.geometry?.type==='PlaneGeometry'&&m.map&&!kind&&ancestor(o,p=>p.name==='picture'||p.name==='wall-art');
 if(isArt)return m;
 const architecture=kind==='paint'&&!!o.geometry.attributes.uv1&&!o.userData.clayGeometry&&!ancestor(o,p=>p.userData.furniture);const key=(wood?'wood':kind||'plain')+(architecture?':architecture':':object');let cache=materialCache.get(m);if(!cache){cache={};materialCache.set(m,cache);}if(cache[key])return cache[key];
 const n=m.clone();n.map=null;n.normalMap=null;n.roughnessMap=null;n.metalnessMap=null;n.displacementMap=null;n.bumpMap=texture(T);n.bumpScale=kind==='paint'?.0004:.0016;n.metalness=0;n.roughness=kind==='glaze'?.48:.66;n.clearcoat=0;n.clearcoatRoughness=.58;n.sheen=0;n.vertexColors=false;
 if(wood)n.color.set(o.name==='oak-floor'?'#b18868':'#98704f');else{const hsl={};n.color.getHSL(hsl);if(hsl.l<.04)n.color.lerp(new T.Color('#50454d'),.16);else if(kind==='velvet')n.color.lerp(new T.Color('#b38799'),.15);}
 n.lightMap=architecture?m.lightMap:null;n.lightMapIntensity=architecture?Math.min(m.lightMapIntensity,.85):0;n.aoMap=architecture?m.aoMap:null;n.aoMapIntensity=.18;n.envMapIntensity=.65;n.userData={...m.userData,clayWorld:true,envMultiplier:.85};if(m.transparent){n.bumpMap=null;n.roughness=.28;}
 cache[key]=n;return n;
}
// Clearances are applied to assembled objects, including their sculpted details.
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
  move('washer',.06,.004,.055);
  move('acrylic-bathtub',0,0,.04);
  const vanity=room.getObjectByName('vanity');vanity?.traverse(o=>{if(!o.isMesh||o.isReflector||/mirror/.test(o.name))return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);if(b.min.x< -room.userData.width/2+.05&&b.max.y<1.2)o.position.x+=.04;});
 }

 if(type==='hall'){
  move('hall-accessories',.10,0,1.75);
  const drawer=room.getObjectByName('storage-drawer');drawer?.traverse(o=>{if(['drawer-bottom','drawer-side'].includes(o.name))o.position.y+=.045;});
 }
}
function apply(T,root,data={}){
 if(!root)return;window.ClayCharacters?.apply(T,root);
 if(!root.userData.clayWorld){
  const rooms=root.userData.roomGroups||root.children.filter(o=>o.userData.roomId);
  for(const room of rooms){const type=room.userData.type||(room.userData.realisticBedroom?'living':null);if(type==='living'||type==='kitchen')city(T,room,type,data);if(type==='living')floorBoards(T,room);window.ClaySculpt?.apply(T,room,data);if(type==='kitchen')window.ClayKitchen?.apply(T,room,data);if(type==='bath')window.ClayBath?.apply(T,room,data);roomClearances(T,room);}
  const plants=[];root.traverse(o=>{if(['detailed-plant','botanical-kitchen-plant'].includes(o.name))plants.push(o);});plants.forEach(p=>ceramicPlant(T,p));root.userData.clayWorld=true;
  // Runtime actors were constructed before the final sculpted furniture envelopes.
  // Resolve their initial floor position once, against the completed layout.
  const nav=root.userData.navigation,cat=root.getObjectByName('cat');if(nav){nav.refresh();if(cat&&cat.position.y<.15&&!nav.free(cat.position.x,cat.position.z,.18)){const safe=nav.nearest(cat.position,.18,nav.roomAt(cat.position.x,cat.position.z));if(safe)cat.position.set(safe.x,.02,safe.z);}}

 }
 root.traverse(o=>{
  if(!o.isMesh||o.isReflector||character(o)||o.userData.clayAuthored)return;
  if(!processed.has(o)){
   if(o.name==='woven-wool-loops'){o.visible=false;processed.add(o);return;}
   const g=o.geometry;g?.computeBoundingBox();const size=g?.boundingBox?.getSize(new T.Vector3()),center=g?.boundingBox?.getCenter(new T.Vector3());
   if(size&&!o.userData.clayGeometry&&g.type==='BoxGeometry'&&Math.max(size.x,size.y,size.z)<2.65&&Math.min(size.x,size.y,size.z)>.015){const radius=Math.min(.055,Math.min(size.x,size.y,size.z)*.36);o.userData.clayGeometry=true;o.geometry=window.ClaySculpt?window.ClaySculpt.pillow(T,size.x,size.y,size.z,4.8,8):rounded(T,size.x,size.y,size.z,radius);o.geometry.translate(...center.toArray());window.InteriorSurfaces?.uv(o.geometry,o.material);}
   if(o.name==='authored-sewn-cushion'&&!o.userData.clayGeometry){o.userData.clayGeometry=true;const pillow=window.SoftFurnishings.make(T).cushion(size.x,size.y,size.z,o.material,2);o.geometry=pillow.children[0].geometry;o.geometry.translate(...center.toArray());}
   processed.add(o);o.userData.clayWorld=true;
  }
  o.material=Array.isArray(o.material)?o.material.map(m=>finishMaterial(T,o,m)):finishMaterial(T,o,o.material);
 });
}
function lighting(T,scene,root,data){
 const off=data.light==='off',day=data.light==='day';const ambient=new T.HemisphereLight(day?'#fff1da':'#ffdfc3','#947993',off?.10:day?.40:.32);ambient.name='clay-soft-studio-fill';scene.add(ambient);
 root.traverse(o=>{if(o.isDirectionalLight){o.intensity*=.80;o.shadow.normalBias=.012;o.shadow.radius=4;}if(o.isSpotLight){o.shadow.radius=4;o.penumbra=.95;} });
}
window.ClayWorld={apply,lighting};})();
