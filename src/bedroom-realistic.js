/* Authored walkable Ufa bedroom. Approximate shell 3.50 x 5.586 x 2.72 m.
 * PBR maps: Poly Haven wood_floor / velour_velvet, CC0. No remote runtime requests. */
(function(){'use strict';
const textures=new Map();
function assetTexture(T,name,repeatX=1,repeatY=1,color=false){
 if(window.ClayWorld&&name!=='bedroom-art.png')return null;
 if(typeof document==='undefined'||!document.createElementNS)return null;
 const key=[name,repeatX,repeatY,color].join('|');if(textures.has(key))return textures.get(key);
 const url=window.OBITA_TEXTURES?.[name]||'textures/'+name+'?models=7';
 const tex=new T.TextureLoader().load(url,()=>window.dispatchEvent(new CustomEvent('obita-textures-ready')),undefined,()=>window.dispatchEvent(new CustomEvent('obita-texture-error',{detail:name})));
 tex.name=name;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=8;textures.set(key,tex);return tex;
}
function canvasTexture(T,key,paint){if(textures.has(key))return textures.get(key);if(typeof document==='undefined'||!document.createElement)return null;const c=document.createElement('canvas');c.width=c.height=512;const p=c.getContext('2d');if(!p?.createRadialGradient)return null;paint(p);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.set(key,tex);return tex;}
function build(T,data,r,procedural){
 const p=new T.Group();p.name=r.id;p.userData.roomId=r.id;p.userData.realisticBedroom=true;
 const factor=Math.sqrt((Number(r.weight)||19.55)/19.55),w=3.5*factor,d=(19.55/3.5)*factor,H=2.72,L=-w/2,R=w/2,B=-d/2,F=d/2,colors=data.colors,cfg=data.furniture[r.id]||{},on=k=>cfg[k]!==false;
 p.userData.bounds={minX:L+.17,maxX:R-.17,minZ:B+.17,maxZ:F-.17};
 p.userData.preferredSpawn={x:R-1.15,z:F-.71};
 p.userData.preferredLook=new T.Vector3(-.52,.97,-1.05);
 p.userData.approximateDimensions={width:w,depth:d,height:H};
 const surfaces=window.InteriorSurfaces,soft=window.SoftFurnishings?.make(T);
 const mat=(color,roughness=.75,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const surface=(kind,color)=>surfaces?surfaces.material(T,kind,color):mat(color);
 const fabric=color=>surface('velvet',color);
 const sage=surface('paint',colors[0]),ivory=surface('paint','#e8e1d4'),ceiling=surface('paint','#eee9df'),oak=surface('wood',colors[3]),plum=fabric(colors[1]),throwFabric=surface('rug',colors[1]),linen=surface('linen','#ece5d7'),sageFabric=fabric(colors[0]),gold=mat('#b59a65',.32,.82),black=mat('#222829',.24,.15),white=mat('#f5f2e9',.36),darkWood=surface('wood','#67513c'),seam=mat('#50313f',.95);

 for(const m of [plum,sageFabric]){m.map=assetTexture(T,'velvet-color.jpg',2,2,true);m.normalMap=assetTexture(T,'velvet-normal.jpg',2,2);m.roughnessMap=assetTexture(T,'velvet-rough.jpg',2,2);m.normalScale=new T.Vector2(.28,.28);m.bumpMap=null;m.roughness=.94;m.sheen=.72;m.sheenRoughness=.80;}
 for(const m of [linen]){m.map=assetTexture(T,'linen-color.jpg',3,3,true);m.normalMap=assetTexture(T,'linen-normal.jpg',3,3);m.roughnessMap=assetTexture(T,'linen-rough.jpg',3,3);m.normalScale=new T.Vector2(.30,.30);m.bumpMap=null;m.roughness=.96;m.sheen=.24;}
 // Dedicated real timber maps for joinery; floor planks remain a separate material.
 for(const m of [oak,darkWood]){m.map=assetTexture(T,'joinery-color.jpg',1,1,true);m.normalMap=assetTexture(T,'joinery-normal.jpg');m.roughnessMap=assetTexture(T,'joinery-rough.jpg');m.normalScale=new T.Vector2(.18,.18);m.bumpMap=null;m.userData.realTexture='joinery';m.color.set(data.palette==='alternate'?'#9b7756':'#d9bc94');m.roughness=.72;m.clearcoat=.04;}
 const onLighting=apply=>surfaces?.onLighting(p,apply);
 const emit=color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0,roughness:.65});
 const glow=emit('#ffdfad');
 onLighting((_mode,day,off)=>{glow.emissiveIntensity=off?0:day?.35:3;});
 function group(name){const g=new T.Group();g.name=name;g.userData.furniture=name;p.add(g);return g;}
 function mesh(parent,geo,m,x=0,y=0,z=0){const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a;}
 function box(parent,x,y,z,a,b,c,m){return mesh(parent,new T.BoxGeometry(a,b,c),m,x,y,z);}
 function round(parent,x,y,z,a,b,c,m,radius=.035){if(window.RoomCraft)return mesh(parent,window.RoomCraft.edgeBox(T,a,b,c,radius),m,x,y,z);const geo=new T.BoxGeometry(a,b,c,4,4,4),v=geo.attributes.position,q=new T.Vector3();const rx=Math.max(.001,a/2-radius),ry=Math.max(.001,b/2-radius),rz=Math.max(.001,c/2-radius);for(let i=0;i<v.count;i++){q.set(v.getX(i),v.getY(i),v.getZ(i));const inner=new T.Vector3(Math.max(-rx,Math.min(rx,q.x)),Math.max(-ry,Math.min(ry,q.y)),Math.max(-rz,Math.min(rz,q.z)));q.sub(inner).normalize().multiplyScalar(Math.min(radius,a/2,b/2,c/2)).add(inner);v.setXYZ(i,q.x,q.y,q.z);}geo.computeVertexNormals();return mesh(parent,geo,m,x,y,z);}
 function tube(parent,points,r,m,closed=false){const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)),closed);return mesh(parent,new T.TubeGeometry(curve,Math.max(16,points.length*4),r,6,closed),m);}
 function cylinder(parent,x,y,z,rad,height,m,bottom=rad){return mesh(parent,new T.CylinderGeometry(rad,bottom,height,32),m,x,y,z);}
 function padding(parent,x,y,z,a,b,c,m,r=.06){if(!soft)return round(parent,x,y,z,a,b,c,m,r);const o=soft.upholstery(a,b,c,m,r);o.position.set(x,y,z);parent.add(o);return o;}
 function pillow(parent,x,y,z,a,b,c,m,phase=0){if(window.BedroomAssets?.seat&&b<a&&b<c&&a>.6){const o=window.BedroomAssets.seat(T,a,b,c,m,phase);o.position.set(x,y,z);parent.add(o);return o;}if(window.BedroomAssets&&!(b<a&&b<c&&a>.6)){const o=window.BedroomAssets.pillow(T,a,b,c,m,phase);o.position.set(x,y,z);parent.add(o);return o;}if(soft){const o=soft.cushion(a,b,c,m,phase,b<a&&b<c&&a>.6);o.position.set(x,y,z);parent.add(o);return o;}const nx=48,ny=28,pos=[],uv=[],indices=[],sg=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);for(let j=0;j<=ny;j++){const v=-Math.PI/2+j/ny*Math.PI;for(let i=0;i<=nx;i++){const u=i/nx*Math.PI*2,xx=sg(Math.cos(v),.38)*sg(Math.cos(u),.32),zz=sg(Math.cos(v),.38)*sg(Math.sin(u),.32),yy=sg(Math.sin(v),.58);const wrinkle=.0025*Math.sin(24*u+phase)*Math.pow(Math.abs(yy),.7)+.0015*Math.sin(v*35+u*3);pos.push(xx*a/2,yy*b/2+wrinkle,zz*c/2);uv.push(i/nx,j/ny);if(i<nx&&j<ny){const k=j*(nx+1)+i;indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,m,x,y,z);}
 function cloth(parent,x0,x1,z0,z1,y,material,options={}){if(soft){const o=soft.cover({x0,x1,z0,z1,y,material,...options,throwBlanket:material===throwFabric});parent.add(o);return o;}const nx=60,nz=72,pos=[],uv=[],indices=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/nz,x=x0+u*(x1-x0),z=z0+v*(z1-z0),edge=Math.pow(Math.max(0,(Math.abs(v-.5)-.40)/.10),1.35),end=options.endDrop?Math.pow(Math.max(0,(u-.87)/.13),1.4):0;const folds=.003*Math.sin(u*25+v*7)+.002*Math.sin(v*36-u*6)+.013*Math.sin(u*9+v*5)*Math.exp(-u*2)+.006*Math.sin(v*17+u*3);pos.push(x,y-edge*(options.drop??.24)-end*.15+folds,z);uv.push(u*(x1-x0),v*(z1-z0));if(i<nx&&j<nz){const k=j*(nx+1)+i;indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.userData.metricUV=true;const m=material.clone();m.side=T.DoubleSide;return mesh(parent,g,m);}
 function drape(parent,center,z,width,drop=2.58,phase=0){if(soft){const o=soft.curtain({center,z,width,drop,top:H-.07,phase,material:linen});o.traverse(a=>{if(a.material){a.material.userData.envMultiplier=2.4;a.material.emissive.set('#c1a67f');onLighting((_mode,day,off)=>{a.material.emissiveIntensity=day||off?0:.12;});}});parent.add(o);return o;}const nx=Math.max(32,Math.round(width*100)),ny=48,pos=[],uv=[],ind=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,x=center+(u-.5)*width,wave=Math.sin(u*Math.PI*2*Math.max(3,width*13)+phase),depth=wave*(.025+v*.027)+Math.sin(v*8+u*5)*.007;pos.push(x+(u-.5)*v*v*.045,H-.07-v*drop+Math.cos(u*28)*.006,z+depth);uv.push(u*width*2,v*drop);if(i<nx&&j<ny){const k=j*(nx+1)+i;ind.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.userData.metricUV=true;const m=linen.clone();m.side=T.DoubleSide;return mesh(parent,g,m);}
 function contact(x,z,a,b,opacity=.2){const map=canvasTexture(T,'contact-shadow',c=>{const g=c.createRadialGradient(256,256,20,256,256,256);g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.5,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,512,512);});if(!map)return;const m=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false});const aMesh=mesh(p,new T.PlaneGeometry(a,b),m,x,.008,z);aMesh.rotation.x=-Math.PI/2;aMesh.castShadow=false;}
 function vase(parent,x,y,z,size=.2){const profile=[[.055,0],[.075,.025],[.09,.09],[.08,.16],[.04,.23],[.035,.27]].map(([a,b])=>new T.Vector2(a*size/.2,b*size/.2));const v=mesh(parent,new T.LatheGeometry(profile,32),mat('#c9bca2',.83),x,y,z);if(!on('plant'))return v;for(let i=0;i<6;i++){const dx=Math.sin(i*2.4)*size, dz=Math.cos(i*2.4)*size*.6; tube(parent,[[x,y+size,z],[x+dx*.3,y+size*2,z+dz*.3],[x+dx,y+size*3.1,z+dz]],.004,mat('#766a44'));for(let n=0;n<3;n++){const leaf=mesh(parent,new T.SphereGeometry(.025,10,6),mat(i%2?'#77805a':'#9ba17a'),x+dx*(.5+n*.2),y+size*(1.9+n*.45),z+dz*(.5+n*.2));leaf.scale.set(.55,1.8,.16);leaf.rotation.z=dx*3;}}return v;}
 function picture(){const map=assetTexture(T,'bedroom-art.png',1,1,true);box(p,L+.065,1.62,.95,.026,1.12,.72,gold);const art=mesh(p,new T.PlaneGeometry(.68,1.08),new T.MeshStandardMaterial({map,color:map?'#ffffff':colors[1],roughness:1}),L+.083,1.62,.95);art.rotation.y=Math.PI/2;}
 // Architecture and physically scaled oak floor maps.
 const floorMat=new T.MeshStandardMaterial({color:data.palette==='alternate'?'#ae8965':'#e6d6bd',roughness:.62,map:assetTexture(T,'oak-color.jpg',w/1.7,d/1.7,true),normalMap:assetTexture(T,'oak-normal.jpg',w/1.7,d/1.7),roughnessMap:assetTexture(T,'oak-rough.jpg',w/1.7,d/1.7)});if(data.palette!=='alternate')floorMat.color.set('#fff9e9');floorMat.normalScale.set(.12,.12);floorMat.roughnessMap=null;floorMat.roughness=.76;const floor=mesh(p,new T.PlaneGeometry(w,d),floorMat,0,.001,0);floor.rotation.x=-Math.PI/2;floor.name='oak-floor';box(p,0,-.07,0,w,.14,d,oak);
 box(p,L,H/2,0,.12,H,d,sage);box(p,R,H/2,0,.12,H,d,ivory);box(p,0,H,0,w,.10,d,ceiling);
 const doorX=R-.56,dw=.82;box(p,(L+doorX-dw/2)/2,H/2,F,doorX-dw/2-L,H,.12,ivory);box(p,(R+doorX+dw/2)/2,H/2,F,R-doorX-dw/2,H,.12,ivory);box(p,doorX,2.45,F,dw,.55,.12,ivory);
 if(!data.connectedRoom){ const door=round(p,doorX,1.065,F-.02,dw-.04,2.13,.045,ivory,.012);door.userData.action='next-room';tube(p,[[doorX+.25,1.02,F-.06],[doorX+.25,1.02,F-.11],[doorX+.13,1.02,F-.11]],.012,gold);}for(const xx of [doorX-dw/2-.025,doorX+dw/2+.025])box(p,xx,1.10,F-.065,.065,2.20,.035,white);box(p,doorX,2.20,F-.065,.94,.065,.035,white);
 const sw=round(p,doorX-dw/2-.13,1.08,F-.09,.085,.13,.025,white,.012);sw.userData.action='light';box(p,doorX-dw/2-.13,1.08,F-.107,.047,.085,.01,ivory);
 const winW=2.40,winBase=.86,winTop=2.43;box(p,0,winBase/2,B,w,winBase,.12,ivory);box(p,0,(H+winTop)/2,B,w,H-winTop,.12,ivory);for(const sign of [-1,1])box(p,sign*(winW/2+(w-winW)/4),(winBase+winTop)/2,B,(w-winW)/2,winTop-winBase,.12,ivory);
 for(const x of [-winW/2,-winW/6,winW/6,winW/2])round(p,x,(winBase+winTop)/2,B+.025,.045,winTop-winBase+.06,.10,white,.008);for(const y of [winBase,winTop])box(p,0,y,B+.025,winW+.08,.045,.10,white);box(p,0,winBase-.035,B+.08,winW+.22,.065,.30,white);
 // Illustrative distant city backdrop. Room geometry remains fully walkable.
 const outside=new T.Group();outside.name='approximate-city-view';p.add(outside);const cityMap=assetTexture(T,'city-context.png',1,1,true);const cityMat=new T.MeshBasicMaterial({map:cityMap,color:'#c6ccd0',toneMapped:false});const city=mesh(outside,new T.PlaneGeometry(200,133.33),cityMat,0,9,B-100);outside.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
 onLighting((_mode,day,off)=>cityMat.color.set(day?'#c6ccd0':off?'#344455':'#637c96'));
 round(p,0,.43,B+.125,1.82,.52,.12,white,.012);for(let i=0;i<48;i++)round(p,-.88+i*.0375,.43,B+.188,.014,.48,.012,white,.006);for(const x of [-.91,.91])tube(p,[[x,.18,B+.12],[x,.11,B+.12],[x,.11,B+.05]],.014,white);
 for(const sign of [-1,1]){const curtain=new T.Group();curtain.name=sign<0?'window-curtain-left':'window-curtain-right';curtain.userData.action='window-curtains';p.add(curtain);const panel=drape(curtain,sign*.75,B+.32,1.50,2.58,sign<0?0:1.4);if(soft){curtain.userData.setCurtain=t=>{const span=.44+1.06*t;panel.userData.setPanel(span,sign*(1.50-span/2));};curtain.userData.setCurtain(0);}else{curtain.scale.x=.26;curtain.position.x=sign*1.11;}}box(p,0,H-.09,B+.32,2.95,.025,.025,white);
 for(const xx of [L+.062,R-.062]){box(p,xx,.06,0,.025,.12,d,ivory);box(p,xx,H-.055,0,.06,.11,d,ceiling);}for(const z of [B+.055,F-.055])box(p,0,H-.055,z,w,.11,.06,ceiling);
 for(const zz of [B+.7,B+1.9,.3,1.6]){for(const z of [zz-.45,zz+.45])round(p,L+.066,1.47,z,.022,1.73,.022,sage,.005);for(const y of [.60,2.34])round(p,L+.066,y,zz,.022,.022,.92,sage,.005);}picture();
 const bedZ=B+1.30,bedX=L+1.17;
 if(on('bed')){p.add(window.ObitaBed.build(T,{w,d,oak,linen,plum,throwFabric}));contact(bedX,bedZ,2.4,2.1,.25);}
 if(on('bed')){const bedside=group('bedside');round(bedside,L+.32,.31,bedZ+1.08,.54,.57,.46,oak,.018);round(bedside,L+.32,.31,bedZ+1.32,.50,.25,.014,oak,.008);box(bedside,L+.32,.4,bedZ+1.34,.17,.012,.018,gold);vase(bedside,L+.32,.60,bedZ+1.08,.12);const bra=group('bedside-lamp');tube(bra,[[L+.08,1.25,bedZ+.95],[L+.30,1.25,bedZ+.95],[L+.35,1.12,bedZ+.95]],.012,gold);const shade=cylinder(bra,L+.35,1.07,bedZ+.95,.075,.16,gold,.055);shade.rotation.z=.2;}
 if(on('sofa')){p.add(window.ObitaSofa.build(T,{w,oak,plum,sage:sageFabric,linen,corner:cfg.sofaShape==='corner'}));contact(L+.46,.94,1.3,2.25,.22);}
 if(on('rug')){const rug=group('rug');const rugMat=surface('rug','#d7ccb7');round(rug,-.15,.022,.72,2.30,.027,2.20,rugMat,.008);for(const xx of [-1.23,.93])box(rug,xx,.038,.72,.014,.004,2.10,linen);for(const z of [-.28,1.72])box(rug,-.15,.038,z,2.16,.004,.014,linen);const fringe=[];for(let i=0;i<110;i++)for(const sign of [-1,1])fringe.push(-1.27+i*.0203,.025,.72+sign*1.1,-1.27+i*.0203,.021,.72+sign*1.14);const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fringe,3));rug.add(new T.LineSegments(fg,new T.LineBasicMaterial({color:'#c9bda4'})));}
 const tv=group('tv-unit');round(tv,R-.22,.40,.6,.40,.70,1.75,oak,.018);for(const z of [.03,.60,1.17])round(tv,R-.43,.40,z,.015,.61,.55,oak,.004);const tvGlass=new T.MeshPhysicalMaterial({color:'#161b1c',roughness:.48,metalness:0,clearcoat:.1,clearcoatRoughness:.4});tvGlass.userData.envMultiplier=.004;round(tv,R-.075,1.40,.6,.065,.84,1.35,black,.012);box(tv,R-.112,1.4,.6,.008,.78,1.29,tvGlass);if(on('plant')&&window.BedroomAssets){const plant=window.BedroomAssets.plant(T);plant.scale.setScalar(.37);plant.position.set(R-.25,.77,1.05);tv.add(plant);}else vase(tv,R-.25,.77,1.05,.15);round(tv,R-.25,.79,.1,.26,.035,.25,ivory,.008);round(tv,R-.25,.82,.1,.24,.025,.22,sage,.008);contact(R-.22,.6,.8,2.0,.18);
 if(on('wardrobe')){const ward=group('wardrobe'),x=-.42,z=F-.32;round(ward,x,1.3,z,1.9,2.6,.60,ivory,.015);for(const dx of [-.64,.64]){round(ward,x+dx,1.3,z-.32,.615,2.52,.025,ivory,.009);tube(ward,[[x+dx+.22,.92,z-.35],[x+dx+.22,1.20,z-.35]],.006,gold);}if(on('mirror')){box(ward,x,1.3,z-.345,.62,2.50,.02,gold);let mirror;if(window.Reflector&&data.quality!=='low'){mirror=new window.Reflector(new T.PlaneGeometry(.595,2.475),{textureWidth:768,textureHeight:1024,multisample:0,color:0xd7d7d7,clipBias:.002});mirror.position.set(x,1.3,z-.358);mirror.rotation.y=Math.PI;ward.add(mirror);}else mirror=box(ward,x,1.3,z-.36,.60,2.48,.008,new T.MeshStandardMaterial({color:'#adc0b8',roughness:.08,metalness:1}));mirror.name='mirror';mirror.userData.action='mirror-curtain';drape(ward,cfg.mirrorCurtain?x:x-.29,z-.40,cfg.mirrorCurtain?.65:.17,2.54);}}
 if(on('divider')){const curtainGroup=group('divider');curtainGroup.userData.action='divider';box(curtainGroup,0,H-.055,-.22,w-.1,.018,.024,white);if(cfg.dividerClosed)drape(curtainGroup,0,-.22,w-.18,2.59);else{drape(curtainGroup,L+.19,-.22,.34,2.59);drape(curtainGroup,R-.19,-.22,.34,2.59,1);}}
 if(on('table')){const table=group('table');if(cfg.tableShape==='rect')round(table,-.25,.46,.90,.75,.05,.52,oak,.025);else cylinder(table,-.25,.46,.90,.36,.05,oak);cylinder(table,-.25,.23,.90,.11,.46,oak,.20);vase(table,-.25,.49,.90,.11);contact(-.25,.9,.9,.9,.16);}
 // The sky, area lights, and shadow casting sun are independent real light sources.
 if(window.RectAreaLightUniformsLib){
  const windowLight=new T.RectAreaLight('#eef0e8',0,2.25,1.45);
  windowLight.position.set(-.22,1.76,B+.16);
  windowLight.lookAt(.4,.86,.5);
  p.add(windowLight);
  const floorBounce=surfaces?.area(T,p,'#eed3ab',0,1.55,.64,R-.28,.42,.65,L+.35,.56,-.35,'warm-floor-bounce');
  onLighting((_mode,day,off)=>{
   windowLight.color.set(day?'#eef0e8':'#a6b8d3');
   windowLight.intensity=day?4.5:off?.10:.18;
   if(floorBounce)floorBounce.intensity=day?1.20:0;
  });
 }
 const sun=new T.DirectionalLight('#ffe6bf',0);
 sun.name='window-sun';
 sun.position.set(-2.6,4.5,B-5);
 sun.target.position.set(.42,.20,.77);
 sun.castShadow=true;
 onLighting((_mode,day)=>{sun.intensity=day?2:0;});
 sun.shadow.mapSize.setScalar(data.quality==='low'?1024:2048);
 Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:20});
 sun.shadow.bias=-.00018;sun.shadow.normalBias=.014;sun.shadow.radius=3;
 p.add(sun,sun.target);
 const ambient=new T.HemisphereLight('#e7e8e1','#bd9e76',0);
 p.add(ambient);
 const coveGlow=emit('#ffe0b6');
 onLighting((_mode,day,off)=>{
  ambient.color.set(day?'#e7e8e1':'#e5cfb1');
  ambient.groundColor.set(day?'#bd9e76':'#806b52');
  ambient.intensity=day?.30:off?.10:.14;
  coveGlow.emissiveIntensity=off?0:day?.24:2.25;
 });
 function coveStrip(x,z,width,depth){const strip=box(p,x,H-.105,z,width,.012,depth,coveGlow);strip.name='bedroom-ceiling-strip';strip.castShadow=false;}
 for(const x of [L+.089,R-.089])coveStrip(x,0,.020,d-.16);
 for(const z of [B+.089,F-.089])coveStrip(0,z,w-.16,.020);
 const cove=surfaces?.cove(T,p,w,d,0);
 if(cove)onLighting((_mode,day,off)=>{cove.intensity=day||off?0:6*.22;});
 const shadeMat=linen.clone();
 shadeMat.side=T.DoubleSide;
 shadeMat.emissive=new T.Color('#c1a276');
 shadeMat.emissiveIntensity=0;
 const pendant=mesh(p,new T.CylinderGeometry(.245,.288,.27,40,1,true),shadeMat,0,H-.30,.4);
 pendant.name='woven-pendant-shade';
 const trim=shadeMat.clone();
 trim.color.multiplyScalar(.78);
 onLighting((_mode,day,off)=>{trim.emissiveIntensity=shadeMat.emissiveIntensity=off?0:day?.08:.38;});
 for(const [y,radius] of [[H-.165,.245],[H-.435,.288]]){
  const rim=mesh(p,new T.TorusGeometry(radius,.0035,8,48),trim,0,y,.4);
  rim.rotation.x=Math.PI/2;
 }
 cylinder(p,0,H-.400,.4,.261,.009,glow);
 cylinder(p,0,H-.08,.4,.035,.16,gold);
 const ceilingLight=surfaces?.ceilingLight(T,p,{y:H-.51,z:.4,power:0,quality:data.quality,color:'#ffe3bb'});
 const reading=new T.PointLight('#ffd5a0',0,2,2);
 reading.position.set(L+.38,1.04,bedZ+1);
 p.add(reading);
 onLighting((_mode,day,off)=>{
  if(ceilingLight)ceilingLight.intensity=off?0:day?.35:3.8;
  reading.intensity=off?0:day?.08:.55;
 });
 window.RoomCraft?.enrich(T,p,'living',{w,d,data});surfaces?.patchUV(T,p);p.userData.renderProfile='bedroom-pathtraced-v2';window.BedroomLightmaps?.apply(T,p,{...data,light:'day'},factor);surfaces?.bakedLighting(T,p,'bedroom');surfaces?.setLighting(p,data.light);return p;
}
window.BedroomRealistic={build};
})();
