/* Authored, deterministic seamless interior materials. Dimensions are metres.
 * Shared textures survive scene rebuilds; no per-frame texture generation. */
(function(){'use strict';
const cache=new Map(),TAU=Math.PI*2;
function maps(T,kind){
 if(cache.has(kind))return cache.get(kind);
 const n=512,color=new Uint8Array(n*n*4),bump=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 let seed=91;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const chips=Array.from({length:256},()=>({x:8+rand()*16,y:8+rand()*16,r:1+rand()*8,c:Math.floor(rand()*4),phase:rand()*6}));
 const wave=(u,v,a,b,p=0)=>Math.sin(TAU*(a*u+b*v)+p);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=(y*n+x)*4;
  const fine=wave(u,v,117,53)*wave(u,v,73,-139),broad=(wave(u,v,2,3)+wave(u,v,5,-2,1.2)+wave(u,v,11,7,2)) / 3;
  let shade=.96,height=.5,r=.85,rgb=null;
  if(kind==='wood'){
   const bend=2.4*wave(u,v,1,1)+1.3*wave(u,v,3,2)+.5*wave(u,v,7,1),grain=Math.sin(TAU*22*u+bend*3),pores=Math.pow(Math.max(0,Math.sin(TAU*109*u+bend*9)),12);
   shade=.96+.025*grain+.012*broad-.03*pores;height=.5+.06*grain-.08*pores;r=.82+.06*pores+.02*broad;
  }else if(['linen','velvet','rug'].includes(kind)){
   const f=kind==='rug'?40:kind==='linen'?96:128;
   const warp=Math.cos(TAU*f*u),weft=Math.cos(TAU*f*v),weave=warp*weft;
   shade=.95+.022*weave+.012*broad+.008*fine;height=.5+.20*weave+.06*fine;r=.91+.06*weave;
  }else if(kind==='terrazzo'){
   const chip=chips[Math.floor(y/32)*16+Math.floor(x/32)],dx=x%32-chip.x,dy=y%32-chip.y,inside=Math.hypot(dx,dy)<chip.r*(.86+.14*Math.sin(Math.atan2(dy,dx)*5+chip.phase));rgb=inside?[[133,142,111],[151,116,90],[189,171,145],[216,207,185]][chip.c]:[236,226,207];shade=1+.018*fine;height=.5+.025*fine;r=.85+.035*broad;
  }else if(kind==='stone'){
   shade=.94+.035*broad+.012*fine;height=.5+.065*broad+.035*fine;r=.84+.07*broad;
  }else if(kind==='glaze'){
   shade=.97+.022*broad;height=.5+.20*broad+.015*fine;r=.82+.13*broad;
  }else{shade=.98+.008*broad+.006*fine;height=.5+.16*fine+.05*broad;r=.95+.025*fine;}
  for(let k=0;k<3;k++){color[i+k]=Math.round(Math.min(255,Math.max(0,shade*(rgb?rgb[k]:255))));bump[i+k]=Math.round(height*255);rough[i+k]=Math.round(r*255);}color[i+3]=bump[i+3]=rough[i+3]=255;
 }
 function tex(pixels,srgb){const t=new T.DataTexture(pixels,n,n,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
 const size={wood:.7,linen:.32,velvet:.24,rug:.34,stone:1.2,terrazzo:1.2,glaze:.42,paint:.35}[kind]||.35;
 const out={map:tex(color,true),bumpMap:tex(bump,false),roughnessMap:tex(rough,false),size};
 for(const t of [out.map,out.bumpMap,out.roughnessMap])t.repeat.set(1/size,1/size);
 cache.set(kind,out);return out;
}
function scanned(T,kind){if(window.ClayWorld)return null;
 if(typeof document==='undefined'||!document.createElementNS||!['linen','velvet','rug'].includes(kind))return null;
 const key='scan-'+kind;if(cache.has(key))return cache.get(key);const base=kind==='velvet'?'velvet':'linen',repeat=kind==='rug'?1.7:kind==='linen'?3:2;
 const out={};for(const [slot,suffix,color] of [['map','color',true],['normalMap','normal',false],['roughnessMap','rough',false]]){const file=base+'-'+suffix+'.jpg';const t=new T.TextureLoader().load(window.OBITA_TEXTURES?.[file]||'textures/'+file+'?craft=8',()=>window.dispatchEvent(new CustomEvent('obita-textures-ready')));t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;out[slot]=t;}cache.set(key,out);return out;
}
function material(T,kind,color){
 const textures=maps(T,kind),opts={color,map:textures.map,bumpMap:textures.bumpMap,roughnessMap:textures.roughnessMap,roughness:.85,bumpScale:.0005};
 if(kind==='wood')Object.assign(opts,{roughness:.55,bumpScale:.0007,clearcoat:.12,clearcoatRoughness:.4});
 if(kind==='linen')Object.assign(opts,{roughness:.98,bumpScale:.00065,sheen:.32,sheenColor:new T.Color('#e9e1d2'),sheenRoughness:.9});
 if(kind==='velvet')Object.assign(opts,{roughness:.92,bumpScale:.0004,sheen:.65,sheenColor:new T.Color(color).lerp(new T.Color('#e4d5d0'),.18),sheenRoughness:.78});
 if(kind==='rug')Object.assign(opts,{roughness:1,bumpScale:.002,sheen:.2,sheenRoughness:1});
 if(kind==='glaze')Object.assign(opts,{roughness:.23,bumpScale:.0018,clearcoat:.65,clearcoatRoughness:.14});
 if(kind==='stone'||kind==='terrazzo')Object.assign(opts,{roughness:.72,bumpScale:.0007});
 const scan=scanned(T,kind);if(scan)Object.assign(opts,scan,{bumpMap:null,normalScale:new T.Vector2(kind==='rug'?.32:.22,kind==='rug'?.32:.22)});
 const m=new T.MeshPhysicalMaterial(opts);if(['linen','velvet','rug'].includes(kind))m.shadowSide=T.FrontSide;m.name='interior-'+kind;m.userData.interiorSurface=kind;return m;
}
// Planar box faces use metre-scaled UVs, so a cupboard and its door have equal grain size.
function uv(geometry,mat){
 if(!mat?.userData.interiorSurface||geometry.userData.metricUV)return geometry;
 const p=geometry.attributes.position,n=geometry.attributes.normal,t=geometry.attributes.uv;if(!p||!n||!t)return geometry;
 const kind=geometry.type;
 if(['BoxGeometry','ExtrudeGeometry','PlaneGeometry'].includes(kind)){
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(ny>nx&&ny>nz)t.setXY(i,x,z);else if(nx>nz)t.setXY(i,z,y);else t.setXY(i,x,y);}
 }else{
  geometry.computeBoundingBox();const b=geometry.boundingBox,s=b.getSize(new (window.THREE.Vector3)());
  const su=kind==='CylinderGeometry'?Math.PI*Math.max(s.x,s.z):Math.max(s.x,s.z),sv=kind==='CylinderGeometry'?s.y:Math.max(s.y,Math.min(s.x,s.z));
  for(let i=0;i<t.count;i++)t.setXY(i,t.getX(i)*su,t.getY(i)*sv);
 }
 t.needsUpdate=true;geometry.userData.metricUV=true;return geometry;
}
function patchUV(T,room){room.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))uv(o.geometry,o.material);});}
function contacts(T,room){
 let tex=cache.get('contact');if(!tex){const n=128,a=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=Math.pow(Math.abs((x+.5)/n*2-1),4)+Math.pow(Math.abs((y+.5)/n*2-1),4),i=(y*n+x)*4;a[i+3]=Math.round(Math.max(0,1-d)**3*80);}tex=new T.DataTexture(a,n,n,T.RGBAFormat);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;cache.set('contact',tex);}
 room.updateMatrixWorld(true);
 const entries=room.children.filter(o=>o.userData.furniture&&!['mirror','rug','divider','window-curtain-left','window-curtain-right'].includes(o.name));
 for(const o of entries){const b=new T.Box3().setFromObject(o);if(b.isEmpty()||b.min.y>.15)continue;const center=room.worldToLocal(b.getCenter(new T.Vector3())),size=b.getSize(new T.Vector3());if(size.x<.2||size.z<.2)continue;
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.65,polygonOffset:true,polygonOffsetFactor:-1});const q=new T.Mesh(new T.PlaneGeometry(size.x+.24,size.z+.24),m);q.name='soft-contact-shadow';q.rotation.x=-Math.PI/2;q.position.set(center.x,.009,center.z);q.renderOrder=1;room.add(q);
 }
}
function ceilingLight(T,parent,{x=0,y=2.21,z=0,power=2,color='#ffe4c1',quality='high',name='ceiling-practical'}={}){
 const light=new T.SpotLight(color,power,6.5,1.15,.8,2);light.name=name;light.position.set(x,y,z);light.target.position.set(x,.05,z);light.castShadow=true;light.shadow.mapSize.set(quality==='low'?512:1024,quality==='low'?512:1024);light.shadow.bias=-.00035;light.shadow.normalBias=.012;light.shadow.radius=3;light.shadow.camera.near=.08;light.shadow.camera.far=6.5;parent.add(light,light.target);return light;
}
function area(T,parent,color,power,w,h,x,y,z,tx,ty,tz,name){if(!window.RectAreaLightUniformsLib)return null;const light=new T.RectAreaLight(color,power,w,h);light.name=name;light.position.set(x,y,z);light.lookAt(tx,ty,tz);parent.add(light);return light;}
const lightingUpdates=new WeakMap();
function onLighting(room,apply){
 if(!lightingUpdates.has(room))lightingUpdates.set(room,[]);
 lightingUpdates.get(room).push(apply);
}
function setLighting(room,mode){
 for(const apply of lightingUpdates.get(room)||[])apply(mode,mode==='day',mode==='off');
}
function bakedLighting(T,room,kind){
 if(typeof document==='undefined')return;
 const materials=new Set();
 room.traverse(({material})=>{
  if(material?.lightMap&&(material.userData.bedroomBaked||material.userData.apartmentBaked))materials.add(material);
 });
 if(!materials.size)return;
 const name=kind+'-evening.png';
 if(!cache.has(name)){
  const texture=new T.TextureLoader().load(window.OBITA_TEXTURES?.[name]||'textures/'+name,
   ()=>window.dispatchEvent(new CustomEvent('obita-textures-ready')),undefined,
   ()=>window.dispatchEvent(new CustomEvent('obita-texture-error',{detail:name})));
  texture.channel=1;
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  cache.set(name,texture);
 }
 const eveningMap=cache.get(name);
 for(const material of materials){
  const dayMap=material.lightMap,dayPower=material.lightMapIntensity*.89;
  const {interiorSurface,textileSurface}=material.userData;
  const textile=textileSurface||['linen','velvet','rug'].includes(interiorSurface);
  const eveningPower=(textile?.8:interiorSurface==='paint'?2.1:3)*.94;
  // Keep a light map bound in every mode so turning it off doesn't change the shader.
  onLighting(room,(_mode,day,off)=>{
   material.lightMap=day?dayMap:eveningMap;
   material.lightMapIntensity=off?0:day?dayPower:eveningPower;
  });
 }
}
function accentStrip(T,parent,{name,position,size,beam,aim,dayPower,eveningPower,color='#ffdbab'}){
 const diffuser=new T.Mesh(new T.BoxGeometry(...size),new T.MeshStandardMaterial({
  color:'#e8dfcf',emissive:color,emissiveIntensity:0,roughness:.65,
 }));
 diffuser.name=name;
 diffuser.position.set(...position);
 parent.add(diffuser);
 const light=area(T,parent,color,0,...beam,...position,...aim,name+'-light');
 onLighting(parent,(_mode,day,off)=>{
  const power=off?0:day?dayPower:eveningPower;
  diffuser.material.emissiveIntensity=Math.min(2.2,power*.65);
  if(light)light.intensity=power;
 });
}
function cove(T,parent,w,d,power){
 // A ceiling-facing source gives the cornice a broad pool of reflected-looking light.
 return area(T,parent,'#ffdfb3',power*.22,w-.3,d-.3,0,2.53,0,0,2.72,0,'cove-ceiling-wash');
}
window.InteriorSurfaces={material,uv,patchUV,contacts,ceilingLight,area,accentStrip,cove,onLighting,setLighting,bakedLighting,maps};
})();
