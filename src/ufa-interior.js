/* Ufa concept reconstructed from approved images. Dimensions are provisional. */
(function(){'use strict';
const stoneMaps=new Map();
function build(T,data,texture){
 const root=new T.Group(),alt=data.palette==='alternate',[sage,plum,ivory,woodColor]=data.colors,day=data.light==='day',off=data.light==='off',height=2.72;
 const material=(color,roughness=.7,metalness=0,map=null)=>new T.MeshStandardMaterial({color,roughness,metalness,map});
 const m={sage:material(sage,.83,0,texture('wall')),plum:material(plum,.95,0,texture('fabric')),ivory:material(ivory,.86,0,texture('wall')),wood:material(woodColor,.55,0,texture('wood')),linen:material('#ede7db',.95,0,texture('fabric')),white:material('#f9f6ee',.3),tile:material('#d1c3a7',.35),grout:material('#e9dfcc'),greenTile:material(sage,.22),metal:material('#b49b67',.25,.75),chrome:material('#c2c9c6',.16,.9),screen:material('#1d2428',.18,.4),mirror:material('#a5b8b5',.08,.92),dark:material('#443c35',.8),leaf:material('#65794d',.85)};
 const surfaces=window.InteriorSurfaces,soft=window.SoftFurnishings?.make(T);
 if(data.walk&&surfaces){Object.assign(m,{
 sage:surfaces.material(T,'paint',sage),ivory:surfaces.material(T,'paint',ivory),
 wood:surfaces.material(T,'wood',woodColor),linen:surfaces.material(T,'linen','#ede7db'),
 plum:surfaces.material(T,'velvet',plum),tile:surfaces.material(T,alt?'terrazzo':'stone',alt?'#ffffff':'#e0d5c2'),
 greenTile:surfaces.material(T,'glaze',alt?plum:sage),backsplash:surfaces.material(T,'glaze',alt?plum:'#e9e1d2')
 });m.white=new T.MeshPhysicalMaterial({color:'#f1eee6',roughness:.24,clearcoat:.45,clearcoatRoughness:.18});}
 const emit=(color,power)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:off?0:power,roughness:.35});
 const glow=emit('#ffe0ab',day?.3:1.7),pink=emit('#e6a0cc',2);
 const trimGlow=glow.clone();
 const onLighting=(room,apply)=>surfaces?.onLighting(room,apply);
 function modePower(room,light,dayPower,eveningPower,offPower=0){
  if(light)onLighting(room,(_mode,day,off)=>{light.intensity=off?offPower:day?dayPower:eveningPower;});
 }
 function practical(room,w,d,type){
  const ceiling=surfaces?.ceilingLight(T,room,{power:0,color:'#ffe5c6',quality:data.quality});
  const cove=surfaces?.cove(T,room,w,d,0);
  onLighting(room,(mode,day,off)=>{
   if(ceiling)ceiling.intensity=off?0:type==='bath'?(mode==='color'?.22:day?3:1.3):type==='kitchen'&&day?.9:3.4;
   if(cove)cove.intensity=(off?0:day?.45:type==='bath'?(mode==='color'?.12:.8):2.8)*.22;
  });
 }
 function group(p,name){const g=new T.Group();g.name=name;if(name)g.userData.furniture=name;p.add(g);return g;}
 function box(p,x,y,z,w,h,d,mat,round=0){let geometry;if(round&&Math.min(w,h,d)>.06){let r=Math.min(round,w/6,h/6,d/6);const shape=new T.Shape();shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);geometry=new T.ExtrudeGeometry(shape,{depth:d-r*2,bevelEnabled:true,bevelSize:r*.45,bevelThickness:r,bevelSegments:3,steps:1,curveSegments:6});geometry.translate(0,0,-d/2+r);}else geometry=new T.BoxGeometry(w,h,d);const mesh=new T.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;p.add(mesh);return mesh;}
 function cylinder(p,x,y,z,r,h,mat,r2=r){const mesh=new T.Mesh(new T.CylinderGeometry(r,r2,h,32),mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;p.add(mesh);return mesh;}
 function pipe(p,points,r,mat){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));const mesh=new T.Mesh(new T.TubeGeometry(curve,24,r,8,false),mat);p.add(mesh);return mesh;}
 function sphere(p,x,y,z,r,mat,sx=1,sy=1,sz=1){const mesh=new T.Mesh(new T.SphereGeometry(r,24,16),mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);p.add(mesh);return mesh;}

 // Continuous ceramic/steel shell: outer wall -> rounded rim -> sloped bowl -> floor.
 // Rings are ordered from outside-bottom to inside-bottom; no plane closes the opening.
 function vessel(p,name,x,z,rings,mat,power=4){const vertices=[],uv=[],indices=[],N=64;for(const [a,b,y] of rings)for(let j=0;j<=N;j++){const t=j/N*Math.PI*2,co=Math.cos(t),si=Math.sin(t),xx=Math.sign(co)*Math.pow(Math.abs(co),2/power)*a/2,zz=Math.sign(si)*Math.pow(Math.abs(si),2/power)*b/2;vertices.push(xx,y,zz);uv.push(j/N*Math.max(a,b)*Math.PI,y);}
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.userData.metricUV=true;const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.position.set(x,0,z);mesh.castShadow=true;mesh.receiveShadow=true;p.add(mesh);return mesh;
 }
 function roundPart(p,x,y,z,a,b,c,mat,r=.02){if(soft&&(Math.min(a,b,c)>.07||mat===m.linen||mat===m.plum)){const o=soft.upholstery(a,b,c,mat,r);o.position.set(x,y,z);p.add(o);return o;}return box(p,x,y,z,a,b,c,mat,r);}
 function torus(p,x,y,z,r,t,mat,axis='y'){const o=new T.Mesh(new T.TorusGeometry(r,t,8,48),mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;}
 function drain(p,x,y,z,r=.025){cylinder(p,x,y,z,r,.005,m.chrome);torus(p,x,y+.003,z,r*.74,.002,m.dark);for(let i=0;i<6;i++){const a=i*Math.PI/3;cylinder(p,x+Math.cos(a)*r*.42,y+.004,z+Math.sin(a)*r*.42,.0025,.002,m.screen);}}
 function faucet(p,x,y,z,dir=1){cylinder(p,x,y+.06,z,.021,.12,m.chrome);cylinder(p,x,y+.004,z,.029,.008,m.chrome);pipe(p,[[x,y+.06,z],[x,y+.20,z],[x+dir*.04,y+.25,z],[x+dir*.13,y+.25,z],[x+dir*.155,y+.21,z]],.012,m.chrome);cylinder(p,x+dir*.155,y+.205,z,.015,.012,m.chrome);roundPart(p,x,y+.135,z+.028,.022,.014,.075,m.chrome,.006);}
 function bottle(p,x,y,z,color,h=.16,pump=false){const glass=new T.MeshPhysicalMaterial({color,roughness:.28,metalness:.05,clearcoat:.6});vessel(p,'toiletry',x,z,[[.052,.052,y],[.064,.064,y+.014],[.064,.064,y+h*.72],[.048,.048,y+h*.83],[.024,.024,y+h*.87],[.024,.024,y+h]],glass,2);cylinder(p,x,y+h,z,.015,.018,m.dark);if(pump){cylinder(p,x,y+h+.023,z,.006,.035,m.chrome);roundPart(p,x+.017,y+h+.042,z,.045,.012,.014,m.dark,.004);}box(p,x-.033,y+h*.43,z,.001,.052,.043,m.linen);}
 function countertop(p,x,y,z,a,b,c,hole){const shape=new T.Shape();shape.moveTo(-a/2,-c/2);shape.lineTo(a/2,-c/2);shape.lineTo(a/2,c/2);shape.lineTo(-a/2,c/2);shape.closePath();const path=new T.Path();for(let i=0;i<=64;i++){const t=-i/64*Math.PI*2,xx=hole.x+Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.5)*hole.w/2,zz=-hole.z+Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.5)*hole.d/2;i?path.lineTo(xx,zz):path.moveTo(xx,zz);}path.closePath();shape.holes.push(path);const geo=new T.ExtrudeGeometry(shape,{depth:b,bevelEnabled:false,curveSegments:8});geo.rotateX(-Math.PI/2);const o=new T.Mesh(geo,m.wood);o.position.set(x,y-b/2,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function plant(p,x,y,z,size=.24){cylinder(p,x,y+size*.55,z,size*.42,size,m.white,size*.32);for(let i=0;i<7;i++){const a=i*2.4;pipe(p,[[x,y+size,z],[x+Math.sin(a)*size*.4,y+size*2,z+Math.cos(a)*size*.4]],.009,m.leaf);const leaf=sphere(p,x+Math.sin(a)*size*.4,y+size*2,z+Math.cos(a)*size*.4,size*.34,m.leaf,.5,1.8,.3);leaf.rotation.z=Math.sin(a)*.65;}}
 function curtain(p,x,z,width,drop=2.55,material=m.linen,axis='x'){if(soft){material=surfaces&&material===m.linen?surfaces.material(T,'linen','#ece5d7'):material;const o=soft.curtain({width,drop,top:drop+.055,center:axis==='x'?x:z,z:axis==='x'?z:-x,material});if(axis!=='x')o.rotation.y=-Math.PI/2;p.add(o);return o;}const n=Math.max(5,Math.round(width/.065));for(let i=0;i<n;i++){const delta=-width/2+i*width/n,wave=Math.sin(i*.95)*.027;const mesh=box(p,x+(axis==='x'?delta:wave),drop/2+.055,z+(axis==='x'?wave:delta),axis==='x'?width/n+.015:.045,drop,axis==='x'?.045:width/n+.015,material,.01);mesh.castShadow=false;}}
 function wall(p,x,z,w,d,color=m.ivory){return box(p,x,(data.walk?height:1.25)/2,z,w,data.walk?height:1.25,d,color);}
 function mouldings(p,w,d){for(let z=-d/2+.65;z<d/2-.6;z+=1.2){const x=-w/2+.05;for(const zz of [z-.5,z+.5])box(p,x,1.45,zz,.028,1.75,.028,m.sage);for(const yy of [.58,2.32])box(p,x,yy,z,.028,.028,1.02,m.sage);}}
 function windowBack(p,w,d,kitchen){const ww=Math.min(w-.3,kitchen?1.65:2.45),bottom=kitchen?.12:.86,top=2.42,winH=top-bottom;const lightColor=day?'#d7e6e8':'#3f5268',glass=new T.MeshStandardMaterial({color:lightColor,emissive:lightColor,emissiveIntensity:day?.4:.12,roughness:.16});
  if(data.walk){box(p,0,bottom/2,-d/2,w,bottom,.1,m.ivory);box(p,0,(height+top)/2,-d/2,w,height-top,.1,m.ivory);for(const sign of [-1,1])box(p,sign*(ww/2+(w-ww)/4),(bottom+top)/2,-d/2,(w-ww)/2,winH,.1,m.ivory);}
  const glazing=box(p,0,(bottom+top)/2,-d/2-.035,ww,winH,.025,glass);glazing.name=kitchen?'kitchen-window-glazing':'living-window-glazing';if(data.walk&&kitchen&&!window.ClayWorld&&typeof document!=='undefined'){const t=new T.TextureLoader().load(window.OBITA_TEXTURES?.['city-context.png']||'textures/city-context.png',()=>window.dispatchEvent(new CustomEvent('obita-textures-ready')));t.colorSpace=T.SRGBColorSpace;glazing.material=new T.MeshBasicMaterial({map:t,color:day?'#bfc9cf':'#53677d',toneMapped:false});glazing.castShadow=false;}
  onLighting(p,(_mode,day)=>{
   const mat=glazing.material,color=mat.isMeshBasicMaterial?(day?'#bfc9cf':'#53677d'):(day?'#d7e6e8':'#3f5268');
   mat.color.set(color);
   if(mat.emissive){mat.emissive.set(color);mat.emissiveIntensity=day?.4:.12;}
  });
  for(const x of [-ww/2,-ww/6,ww/6,ww/2])box(p,x,(bottom+top)/2,-d/2+.04,.04,winH+.08,.08,m.white);
  for(const y of [bottom,top])box(p,0,y,-d/2+.05,ww+.1,.045,.09,m.white);
  if(!kitchen){box(p,0,bottom-.03,-d/2+.10,ww+.16,.06,.25,m.white);for(let x=-.85;x<.85;x+=.065)box(p,x,.42,-d/2+.10,.045,.52,.12,m.white,.01);curtain(p,-ww/2-.02,-d/2+.18,.4);curtain(p,ww/2+.02,-d/2+.18,.4);}else{box(p,0,2.18,-d/2+.09,ww,.38,.03,m.linen);for(let x=.5;x<.95;x+=.07)box(p,x,.4,-d/2+.13,.04,.52,.12,m.white);}
 }
 function architecture(p,w,d,type){const backWindow=['living','bedroom','kitchen'].includes(type),tile=type!=='living'&&type!=='bedroom';box(p,0,-.08,0,w,.16,d,tile?m.tile:m.wood);if(tile){for(let x=-w/2+.5;x<w/2;x+=.6)box(p,x,.006,0,.003,.003,d,m.grout);for(let z=-d/2+.5;z<d/2;z+=.6)box(p,0,.006,z,w,.003,.003,m.grout);}else{for(let x=-w/2+.19;x<w/2;x+=.19){box(p,x,.006,0,.005,.006,d,m.dark);const z=-d/2+.7+((Math.round(x*100)%3+3)%3)*.6;for(let k=z;k<d/2;k+=1.8)box(p,x-.095,.007,k,.19,.005,.004,m.dark);}}
  if(data.connectedRoom&&type==='hall'){
   const opening=(axis,at,length,holes,color)=>{const sorted=holes.slice().sort((a,b)=>a-b);let start=-length/2;for(const c of sorted){const edge=c-.41;if(edge>start){const mid=(start+edge)/2;axis==='x'?wall(p,mid,at,edge-start,.1,color):wall(p,at,mid,.1,edge-start,color);}axis==='x'?box(p,c,2.43,at,.82,.58,.1,color):box(p,at,2.43,c,.1,.58,.82,color);start=c+.41;}if(start<length/2){const mid=(start+length/2)/2;axis==='x'?wall(p,mid,at,length/2-start,.1,color):wall(p,at,mid,.1,length/2-start,color);}};
   opening('z',-w/2,d,[0],m.sage);wall(p,w/2,0,.1,d,m.sage);opening('x',-d/2,w,[-1.01,.82],m.ivory);
  }else{wall(p,-w/2,0,.1,d,type==='living'||type==='hall'?m.sage:m.ivory);wall(p,w/2,0,.1,d,type==='hall'?m.sage:m.ivory);if(backWindow)windowBack(p,w,d,type==='kitchen');else wall(p,0,-d/2,w,.1,type==='hall'?m.sage:m.ivory);}
  const doorX=type==='living'?w/2-.57:0,dw=.82;
  if(data.walk){const left=doorX-dw/2+w/2,right=w/2-doorX-dw/2;if(left>0)box(p,-w/2+left/2,height/2,d/2,left,height,.1,m.ivory);if(right>0)box(p,w/2-right/2,height/2,d/2,right,height,.1,m.ivory);box(p,doorX,2.43,d/2,dw,.58,.1,m.ivory);box(p,0,height,0,w,.08,d,m.ivory);if(!data.connectedRoom||type==='hall'){const door=box(p,doorX,1.06,d/2,dw,2.12,.07,m.ivory,.015);if(!data.connectedRoom)door.userData.action='next-room';box(p,doorX+.26,1,d/2-.06,.13,.025,.04,m.metal);}const sw=box(p,doorX-dw/2-.13,1.12,d/2-.06,.09,.13,.03,m.white,.01);sw.userData.action='light';}
  if(!(data.connectedRoom&&type==='hall')){for(const x of [-w/2+.055,w/2-.055])box(p,x,.055,0,.025,.11,d,m.ivory);box(p,0,.055,-d/2+.055,w,.11,.025,m.ivory);}
  const ledY=data.walk?height-.075:1.23;
  for(const x of [-w/2+.08,w/2-.08])box(p,x,ledY,0,.025,.025,d-.15,trimGlow);
  for(const z of [-d/2+.08,d/2-.08])box(p,0,ledY,z,w-.15,.025,.025,trimGlow);
  onLighting(p,(_mode,day,off)=>{
   glow.emissiveIntensity=off?0:day?.3:1.7;
   trimGlow.emissiveIntensity=glow.emissiveIntensity;
   trimGlow.color.copy(off?m.ivory.color:glow.color);
  });
  if(data.walk){
   const lampY=height-.30;
   cylinder(p,0,lampY,0,type==='hall'?.24:.3,.28,m.linen);
   cylinder(p,0,lampY-.145,0,type==='hall'?.235:.295,.012,glow);
   cylinder(p,0,height-.1,0,.045,.2,m.metal);
   practical(p,w,d,type);
  }
 }
 function cabinetDoor(p,x,y,z,w,h,mat,axis='x'){box(p,x,y,z,axis==='x'?w:.024,h,axis==='x'?.024:w,mat,.007);box(p,x+(axis==='x'?w*.33:-.022),y+.12,z+(axis==='x'?-.025:w*.33),axis==='x'?.012:.035,.21,axis==='x'?.035:.012,m.metal);}
 function roomFurniture(p,w,d,cfg){const on=k=>cfg[k]!==false;
  if(on('bed')){const z=-d/2+1.30,linen=surfaces?surfaces.material(T,'linen','#ede7db'):m.linen,wood=surfaces?surfaces.material(T,'wood',woodColor):m.wood,plum=surfaces?surfaces.material(T,'velvet',data.colors[1]):m.plum;const b=window.ObitaBed.build(T,{w,d,oak:wood,linen,plum});p.add(b);const t=group(p,'bedside');box(t,-w/2+.32,.32,z+.98,.55,.58,.43,m.wood,.015);cylinder(t,-w/2+.32,.65,z+.98,.08,.05,m.metal);plant(t,-w/2+.32,.67,z+.98,.12);}
  if(on('sofa')){const fabric=(kind,color,fallback)=>surfaces?surfaces.material(T,kind,color):fallback;p.add(window.ObitaSofa.build(T,{w,oak:fabric('wood',woodColor,m.wood),plum:fabric('velvet',data.colors[1],m.plum),sage:fabric('velvet',data.colors[0],m.sage),linen:fabric('linen','#ece5d7',m.linen),corner:cfg.sofaShape==='corner'}));}
  if(on('rug')){const rug=group(p,'rug');box(rug,-.15,.018,.7,2.35,.025,2.25,m.linen,.02);for(let i=0;i<40;i++)box(rug,-1.27+i*.058,.034,.7,.009,.004,2.2,m.ivory);}
  const tv=group(p,'tv-unit');box(tv,w/2-.22,.4,.6,.4,.7,1.75,m.wood,.02);box(tv,w/2-.06,1.40,.6,.065,.85,1.35,m.screen,.015);for(const zz of [.05,.6,1.15])box(tv,w/2-.43,.39,zz,.025,.6,.52,m.wood,.008);plant(tv,w/2-.25,.77,1.1,.14);
  if(on('wardrobe')){const ward=group(p,'wardrobe');const x=-.42,z=d/2-.32;box(ward,x,1.3,z,1.9,2.6,.6,m.ivory,.015);for(const xx of [x-.64,x+.64])cabinetDoor(ward,xx,1.3,z-.32,.6,2.52,m.ivory);if(on('mirror')){const mirror=box(ward,x,1.3,z-.34,.61,2.49,.027,m.mirror,.015);mirror.name='mirror';mirror.userData.action='mirror-curtain';if(cfg.mirrorCurtain)curtain(ward,x,z-.39,.66,2.53);else curtain(ward,x-.30,z-.39,.17,2.53);}}
  if(on('divider')){const div=group(p,'divider'),z=-.22;box(div,0,2.66,z,w-.15,.025,.025,m.white);const closed=cfg.dividerClosed;if(closed)curtain(div,0,z,w-.2,2.59);else for(const sign of [-1,1])curtain(div,sign*(w/2-.22),z,.36,2.59);div.userData.action='divider';}
  if(on('table')){const table=group(p,'table');if(cfg.tableShape==='rect')box(table,-.25,.46,.90,.75,.045,.52,m.wood,.025);else cylinder(table,-.25,.46,.90,.36,.045,m.wood);cylinder(table,-.25,.23,.90,.11,.46,m.wood,.20);plant(table,-.25,.49,.9,.12);}
  mouldings(p,w,d);
  // Abstract artwork, kept as a real object rather than a photograph on the wall.
  box(p,-w/2+.065,1.64,.9,.035,1.1,.70,m.metal);box(p,-w/2+.09,1.64,.9,.018,1.05,.65,m.ivory);for(let i=0;i<7;i++)sphere(p,-w/2+.105,1.25+i*.12,.9+Math.sin(i)*.19,.14,i%2?m.plum:m.sage,.04,1.1,1);
 }
 function kitchenFurniture(p,w,d,cfg){const on=k=>cfg[k]!==false;
  if(on('kitchen')){const k=group(p,'kitchen'),x=w/2-.31,z=-.15,len=d-(data.walk&&window.ObitaExperience?1.3:.9),sinkZ=.45;
   // Carcass is hollow around the sink; recessed plinth and 3 mm front reveals.
   box(k,x+.25,.48,z,.08,.80,len,m.ivory);box(k,x,.13,z,.58,.06,len,m.ivory);box(k,x+.05,.055,z,.42,.11,len-.08,m.dark);
   countertop(k,x,.94,z,.65,.055,len+.04,{x:0,z:sinkZ-z,w:.405,d:.515});
   const count=Math.ceil(len/.6),module=len/count;
   for(let i=0;i<count;i++){const zz=z-len/2+module*(i+.5);box(k,x,.49,z-len/2+i*module,.59,.77,.016,m.ivory);
    if(Math.abs(zz+.72)>.30){roundPart(k,x-.307,.47,zz,.022,.77,module-.006,m.sage,.004);box(k,x-.322,.47,zz,.008,.62,module-.12,m.sage);for(const q of [-1,1])box(k,x-.336,.58+q*.075,zz+module*.32,.025,.009,.01,m.metal);box(k,x-.351,.58,zz+module*.32,.01,.16,.01,m.metal);}
    // Hood and microwave have individual niches, not a solid block behind their doors.
    const micro=Math.abs(zz-.55)<module*.54,hood=Math.abs(zz+.72)<module*.54;
    const low=micro?2.17:hood?1.78:1.62,high=2.64;
    box(k,x+.08,(low+high)/2,zz,.40,high-low,module-.004,m.ivory);roundPart(k,x-.132,(low+high)/2,zz,.025,high-low-.008,module-.007,m.ivory,.004);
    box(k,x-.165,low+.19,zz+module*.32,.032,.008,.01,m.metal);box(k,x-.165,low+.34,zz+module*.32,.032,.008,.01,m.metal);box(k,x-.185,low+.265,zz+module*.32,.01,.16,.01,m.metal);
   }
   vessel(k,'kitchen-sink',x,sinkZ,[[.36,.46,.76],[.43,.55,.967],[.435,.555,.975],[.40,.515,.98],[.375,.49,.966],[.33,.43,.79],[.30,.40,.775],[.001,.001,.772]],m.chrome,5);drain(k,x,.777,sinkZ,.029);faucet(k,x+.20,.968,sinkZ,-1);
   bottle(k,x+.17,.97,sinkZ+.34,'#9d8059',.13,true);roundPart(k,x-.01,.978,sinkZ+.34,.11,.018,.06,m.sage,.01);
   roundPart(k,x,.978,-.72,.46,.016,.56,m.screen,.008);for(const zz of [-.88,-.56])for(const xx of [x-.12,x+.12]){torus(k,xx,.988,zz,.071,.0015,m.chrome);torus(k,xx,.989,zz,.048,.001,m.chrome);}
   roundPart(k,x-.325,.49,-.72,.036,.58,.56,m.chrome,.012);roundPart(k,x-.348,.46,-.72,.014,.40,.48,m.screen,.008);box(k,x-.358,.46,-.72,.002,.27,.38,m.mirror);for(const zz of [-.91,-.53])box(k,x-.38,.68,zz,.06,.018,.018,m.chrome);roundPart(k,x-.414,.68,-.72,.018,.022,.41,m.chrome,.008);box(k,x-.36,.75,-.72,.005,.045,.15,m.screen);for(const zz of [-.92,-.52]){const dial=cylinder(k,x-.375,.76,zz,.024,.021,m.chrome);dial.rotation.z=Math.PI/2;}
   roundPart(k,x,1.62,-.72,.61,.075,.63,m.chrome,.012);for(let i=0;i<11;i++)box(k,x-.03,1.578,-.96+i*.047,.38,.004,.014,m.dark);for(const zz of [-.93,-.51])cylinder(k,x-.18,1.575,zz,.025,.005,glow);box(k,x-.308,1.62,-.72,.008,.025,.13,m.screen);for(let i=0;i<3;i++)sphere(k,x-.315,1.62,-.76+i*.04,.007,m.chrome);
   box(k,x+.025,1.76,.55,.40,.025,.59,m.ivory);for(const zz of [.257,.843])box(k,x+.025,1.96,zz,.40,.40,.016,m.ivory);roundPart(k,x+.025,1.955,.55,.36,.36,.54,m.chrome,.008);roundPart(k,x-.163,1.955,.50,.016,.28,.39,m.screen,.006);box(k,x-.173,1.95,.50,.003,.22,.33,m.mirror);roundPart(k,x-.185,1.95,.70,.022,.22,.015,m.chrome,.006);box(k,x-.166,2.04,.78,.004,.035,.06,m.screen);for(const yy of [1.89,1.94,1.99]){const dial=cylinder(k,x-.174,yy,.78,.009,.008,m.chrome);dial.rotation.z=Math.PI/2;}
   if(!data.walk||!window.ObitaExperience)roundPart(k,x,1.05,d/2-.40,.65,2.1,.7,m.white,.025);
   for(let zz=z-len/2+.15;zz<z+len/2;zz+=.3)for(let yy=1.05;yy<1.55;yy+=.15)box(p,w/2-.065,yy,zz,.012,.146,.296,m.backsplash||m.ivory,.003);
   if(!data.walk)box(p,w/2-.20,1.55,z,.022,.018,len,glow);plant(k,x,.98,-1.26,.10);
   roundPart(k,x+.19,1.16,-1.15,.028,.37,.22,m.wood,.035);bottle(k,x+.08,.97,-1.02,'#726745',.19);bottle(k,x+.17,.97,-.97,'#8b673e',.13);
  }
  if(on('table')){const table=group(p,'table'),x=-w/2+.40,z=-.3;roundPart(table,x,.76,z,.7,.045,1.13,m.wood,.018);for(const xx of [x-.28,x+.28])for(const zz of [z-.48,z+.48]){const leg=cylinder(table,xx,.37,zz,.024,.73,m.wood,.016);leg.rotation.z=(xx-x)*-.09;}
   for(const sign of [-1,1]){const zz=z+sign*.80;const seat=soft?soft.cushion(.44,.09,.44,m.plum,4,true):new T.Group();seat.position.set(x,.46,zz);table.add(seat);const back=roundPart(table,x,.73,zz+sign*.18,.45,.44,.075,m.plum,.045);back.rotation.x=sign*.12;for(const xx of [x-.16,x+.16])for(const dz of [-.15,.15]){const leg=cylinder(table,xx,.22,zz+dz,.018,.44,m.wood,.012);leg.rotation.x=-dz*.25;}}
   plant(table,x,.79,z-.23,.11);cylinder(table,x,.793,z+.30,.085,.012,m.white);vessel(table,'tea-cup',x,z+.30,[[.07,.07,.80],[.085,.085,.87],[.072,.072,.87],[.06,.06,.813],[.001,.001,.813]],m.white,2);torus(table,x+.045,.84,z+.30,.024,.005,m.white,'x');
  }
  if(on('shelf')){const shelf=group(p,'shelf'),x=-w/2+.2,z=d/2-.35;for(const zz of [z-.3,z+.3])box(shelf,x,1,zz,.35,2,.025,m.wood);for(let i=0;i<4;i++){const y=.18+i*.43;box(shelf,x,y,z,.35,.025,.65,m.wood);if(i<2){roundPart(shelf,x,y+.12,z,.28,.20,.52,m.linen,.018);for(let j=0;j<18;j++)box(shelf,x+.145,y+.12,z-.25+j*.029,.004,.18,.007,m.wood);}else for(let j=0;j<3;j++){vessel(shelf,'ceramic-storage',x,z-.18+j*.18,[[.1,.1,y+.02],[.11,.11,y+.15],[.09,.09,y+.15],[.07,.07,y+.03],[.001,.001,y+.03]],m.white,2);}}plant(shelf,x,1.92,z,.13);}
 }
 function bathroomFurniture(p,w,d,cfg){const on=k=>cfg[k]!==false;
  for(let x=-w/2+.1;x<w/2;x+=.19)for(let y=.75;y<2.55;y+=.32)box(p,x,y,-d/2+.065,.18,.31,.018,m.greenTile,.008);
  if(on('tub')){const tub=group(p,'tub');const z=-d/2+.39;vessel(tub,'acrylic-bathtub',0,z,[[w-.13,.70,.08],[w-.1,.74,.12],[w-.1,.74,.58],[w-.12,.73,.625],[w-.17,.68,.64],[w-.28,.55,.635],[w-.30,.53,.60],[w-.34,.51,.50],[w-.40,.47,.28],[w-.44,.44,.18],[w-.49,.40,.163],[.001,.001,.163]],m.white,6);drain(tub,w/2-.35,.169,z,.032);const overflow=cylinder(tub,w/2-.165,.54,z,.022,.008,m.chrome);overflow.rotation.z=Math.PI/2;pipe(tub,[[w/2-.13,.75,z],[w/2-.13,1.35,z-.12],[w/2-.13,1.9,z-.12]],.014,m.chrome);cylinder(tub,w/2-.13,1.94,z-.12,.07,.03,m.chrome);for(const y of [1.05,1.4]){roundPart(tub,-w/2+.22,y,-d/2+.22,.34,.025,.28,m.chrome,.022);pipe(tub,[[-w/2+.07,y+.05,-d/2+.36],[-w/2+.37,y+.05,-d/2+.36],[-w/2+.38,y+.05,-d/2+.1]],.005,m.chrome);bottle(tub,-w/2+.14,y+.016,-d/2+.18,'#70503c',.17,true);bottle(tub,-w/2+.28,y+.016,-d/2+.18,'#d7c4a5',.13,true);}box(tub,0,2.18,z+.35,w-.1,.022,.022,m.chrome);for(let i=0;i<6;i++)torus(tub,w/2-.32+i*.047,2.16,z+.35,.025,.003,m.chrome,'x');pipe(tub,[[w/2-.13,.77,z],[w/2-.20,.83,z],[w/2-.26,1.08,z],[w/2-.21,1.40,z-.1],[w/2-.13,1.65,z-.12]],.008,m.chrome);curtain(tub,w/2-.19,z+.35,.28,2.1);}
  if(on('vanity')){const van=group(p,'vanity'),x=-w/2+.26,z=d/2-.43;box(van,x,.48,z,.47,.72,.64,m.wood,.018);box(van,x,.875,z,.49,.045,.66,m.wood);vessel(van,'ceramic-washbasin',x,z,[[.33,.48,.89],[.40,.55,.96],[.41,.56,1.015],[.39,.54,1.025],[.34,.47,1.02],[.30,.41,.96],[.24,.34,.924],[.001,.001,.92]],m.white,4);drain(van,x,.926,z,.024);faucet(van,x-.19,.90,z,1);for(const yy of [.32,.67]){roundPart(van,x+.244,yy,z,.021,.33,.62,m.wood,.004);box(van,x+.258,yy+.13,z,.009,.016,.54,m.dark);}bottle(van,x-.10,.90,z-.27,'#baa98f',.12,true);box(van,-w/2+.04,1.6,z,.04,.85,.68,m.wood);box(van,-w/2+.07,1.6,z,.015,.80,.63,m.mirror);box(van,-w/2+.1,2.06,z,.035,.035,.65,glow);}
  const washer=group(p,'washer');const x=-w/2+.30,z=-d/2+1.12;box(washer,x,.43,z,.56,.84,.58,m.white,.025);torus(washer,x+.289,.43,z,.195,.021,m.white,'x');torus(washer,x+.305,.43,z,.172,.012,m.chrome,'x');torus(washer,x+.307,.43,z,.15,.009,m.dark,'x');const glass=cylinder(washer,x+.295,.43,z,.146,.008,m.screen);glass.rotation.z=Math.PI/2;roundPart(washer,x+.295,.75,z+.13,.008,.10,.23,m.white,.008);box(washer,x+.302,.72,z+.13,.01,.005,.14,m.dark);box(washer,x+.294,.76,z-.17,.006,.045,.09,m.screen);box(washer,x,.88,z,.60,.045,.62,m.wood);
  const wc=group(p,'wc'),wx=w/2-.25,wz=d/2-.5;vessel(wc,'porcelain-wc',wx,wz-.04,[[.27,.35,.035],[.31,.40,.08],[.29,.39,.23],[.38,.52,.39],[.40,.54,.455],[.34,.46,.47],[.28,.39,.44],[.20,.28,.33],[.001,.001,.30]],m.white,2.5);vessel(wc,'wc-seat',wx,wz-.04,[[.40,.54,.466],[.40,.54,.487],[.38,.52,.496],[.285,.395,.496],[.275,.385,.479],[.28,.39,.466]],m.white,2.5);roundPart(wc,wx,.70,wz+.20,.39,.46,.17,m.white,.045);roundPart(wc,wx,.94,wz+.20,.40,.025,.18,m.white,.012);cylinder(wc,wx,.956,wz+.20,.029,.005,m.chrome);pipe(wc,[[w/2-.08,.85,wz-.4],[w/2-.11,.3,wz-.40],[w/2-.11,.28,wz-.65],[w/2-.10,.87,wz-.61]],.012,m.chrome);roundPart(wc,w/2-.10,.91,wz-.61,.035,.14,.025,m.chrome,.01);const esc=cylinder(wc,w/2-.055,.85,wz-.40,.035,.015,m.chrome);esc.rotation.z=Math.PI/2;const hook=cylinder(wc,w/2-.06,.90,wz-.61,.025,.035,m.chrome);hook.rotation.z=Math.PI/2;const roll=cylinder(wc,w/2-.10,1.04,wz+.12,.052,.11,m.linen);roll.rotation.z=Math.PI/2;const core=cylinder(wc,w/2-.16,1.04,wz+.12,.016,.004,m.dark);core.rotation.z=Math.PI/2;box(wc,w/2-.1,1.95,wz-.15,.15,.65,.58,m.ivory,.015);
  box(p,0,.018,.3,.65,.025,1.25,m.plum,.02);pipe(p,[[w/2-.07,1.63,-.24],[w/2-.13,1.63,-.24],[w/2-.13,1.63,.14],[w/2-.07,1.63,.14]],.009,m.chrome);if(data.walk&&soft){const towel=curtain(p,w/2-.145,-.05,.34,.60,m.plum,'z');towel.position.y+=.96;}else box(p,w/2-.08,1.30,-.05,.025,.64,.36,m.plum,.025);
  const pinkStrip=box(p,-w/2+.1,2.64,0,.03,.035,d,pink);
  pinkStrip.userData.unbatched=true;
  pinkStrip.castShadow=false;
  const color=new T.PointLight('#c69af5',0,3.5,2);
  color.position.set(-w/2+.5,.18,d/2-.43);
  p.add(color);
  const colorLights=[
   [color,2.8],
   [surfaces?.area(T,p,'#eb91b7',0,1.4,.07,0,2.57,-d/2+.09,0,1,-d/2+.8,'bath-pink-cove'),7],
   [surfaces?.area(T,p,'#a7a6f3',0,.07,1.8,w/2-.10,1.65,0,0,1.1,0,'bath-lavender-wash'),3],
   [surfaces?.area(T,p,'#efa8c4',0,.08,.80,-w/2+.13,1.6,d/2-.43,-w/2,1.6,d/2-.43,'mirror-pink-wash'),5],
  ];
  onLighting(p,mode=>{
   pinkStrip.visible=mode==='color';
   pink.emissiveIntensity=mode==='color'?2:0;
   for(const [light,power] of colorLights)if(light)light.intensity=mode==='color'?power:0;
  });
 }
 // Rounded wall-plane outlines shared by mirror glass, rim and joinery.
 function roundedOutline(width,tall,r){const sh=new T.Shape(),a=width/2,b=tall/2;r=Math.min(r,a,b);sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);sh.lineTo(a,b-r);sh.quadraticCurveTo(a,b,a-r,b);sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);sh.closePath();return sh;}
 function hallPanel(p,name,x,y,z,width,tall,depth,mat,r=.003){const geo=new T.ExtrudeGeometry(roundedOutline(width-.0012,tall-.0012,r),{depth:Math.max(.001,depth-.0012),bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:2,curveSegments:12});geo.translate(0,0,-depth/2);geo.rotateY(Math.PI/2);geo.userData.metricUV=true;const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=o.receiveShadow=true;p.add(o);return o;}
 function hallwayFurniture(p,w,d,cfg){const on=k=>cfg[k]!==false,L=-w/2,R=w/2,front=R-.64,back=R-.065,edge=d/2-.17,nicheWidth=.69,nicheZ=-edge+nicheWidth/2+.025;
  const lacquer=m.sage.clone();lacquer.roughness=.48;if(lacquer.bumpScale)lacquer.bumpScale*=.12;
  const reveal=material('#36392e',.76),brass=m.metal.clone();brass.roughness=.34;
  if(on('wardrobe')){const ward=group(p,'wardrobe');ward.userData.hallNiche={front,back,center:nicheZ,width:nicheWidth};
   // True 56 cm carcass: the niche is open rather than painted over a solid cabinet.
   box(ward,back,1.35,0,.024,2.56,edge*2, m.wood);
   box(ward,(front+back)/2,.065,0,back-front-.08,.13,edge*2-.055,reveal);
   for(const zz of [-edge,edge,nicheZ+nicheWidth/2+.018])box(ward,(front+back)/2,1.36,zz,back-front,2.58,.024,lacquer);
   box(ward,(front+back)/2,2.66,0,back-front,.035,edge*2+.025,lacquer);
   box(ward,(front+back)/2,2.13,nicheZ,back-front,.026,nicheWidth,m.wood);
   box(ward,back-.016,1.32,nicheZ,.018,1.58,nicheWidth-.025,m.wood);
   for(const zz of [nicheZ-nicheWidth/2+.014,nicheZ+nicheWidth/2-.014])box(ward,(front+back)/2,1.33,zz,back-front-.018,1.57,.018,m.wood);
   const start=nicheZ+nicheWidth/2+.036,finish=edge-.018,doorWidth=(finish-start)/2;
   for(let i=0;i<2;i++){const zz=start+doorWidth*(i+.5);hallPanel(ward,'hall-full-height-front',front-.011,1.386,zz,doorWidth-.004,2.49,.022,lacquer,.0025);
    // Flush edge pull: dark recess behind a slender brushed-metal return.
    const handleZ=zz+doorWidth/2-.027;hallPanel(ward,'recessed-edge-pull',front-.024,1.05,handleZ,.022,.54,.005,reveal,.009);hallPanel(ward,'brass-pull-return',front-.029,1.05,handleZ+.008,.005,.51,.008,brass,.002);
   }
   for(const sign of [-1,1])hallPanel(ward,'hall-overhead-front',front-.011,2.40,nicheZ+sign*nicheWidth/4,nicheWidth/2-.005,.489,.022,lacquer,.002);
   // Small metal hooks have cylindrical stems, real mounting discs and screw heads.
   for(const zz of [nicheZ-.19,nicheZ+.19]){const plate=cylinder(ward,back-.039,1.56,zz,.026,.008,brass);plate.rotation.z=Math.PI/2;const stem=cylinder(ward,back-.066,1.56,zz,.008,.046,brass);stem.rotation.z=Math.PI/2;const cap=cylinder(ward,back-.092,1.56,zz,.021,.008,brass);cap.rotation.z=Math.PI/2;box(ward,back-.098,1.56,zz,.001,.002,.009,reveal);}
   box(ward,front+.09,2.107,nicheZ,.015,.009,nicheWidth-.055,glow);
   // A shallow oak pocket keeps small belongings inside the niche footprint.
   box(ward,back-.11,1.03,nicheZ,.20,.021,.48,m.wood);box(ward,back-.215,1.055,nicheZ,.012,.055,.48,m.wood);for(const zz of [nicheZ-.24,nicheZ+.24])box(ward,back-.11,1.055,zz,.20,.055,.012,m.wood);
   const tray=vessel(ward,'key-tray',back-.115,nicheZ,[[.10,.18,1.042],[.12,.20,1.061],[.10,.18,1.064],[.08,.16,1.047],[.001,.001,1.047]],brass,4);tray.castShadow=false;
   torus(ward,back-.12,1.051,nicheZ-.025,.013,.002,m.chrome);for(let q=0;q<2;q++){const key=box(ward,back-.13-q*.012,1.05,nicheZ+.008,.008,.003,.038,m.chrome);key.rotation.y=q*.45;}
  }
  if(on('bench')){const bench=group(p,'bench'),seatX=(front+back)/2-.018;const seatZ=on('wardrobe')?nicheZ:0;
   box(bench,seatX,.23,seatZ,.54,.33,nicheWidth-.04,m.wood);box(bench,seatX,.07,seatZ,.45,.09,nicheWidth-.075,reveal);
   hallPanel(bench,'shoe-drawer-front',front-.006,.255,seatZ,nicheWidth-.05,.285,.019,m.wood,.003);hallPanel(bench,'drawer-finger-pull',front-.018,.388,seatZ,.25,.017,.004,reveal,.007);
   const cushion=soft?soft.cushion(.53,.095,nicheWidth-.045,m.plum,3,true):new T.Group();cushion.name='hall-bench-cushion';cushion.position.set(seatX,.455,seatZ);bench.add(cushion);
   // Stitching is included in the cushion geometry; a small woven tag sits at the back.
   box(bench,back-.075,.452,seatZ+nicheWidth/2-.018,.035,.009,.012,m.linen);
  }
  if(on('mirror')){const mir=group(p,'mirror'),mz=data.connectedRoom?d/2-.41:.2;mir.userData.hallMirrorCenter=mz;
   const backlight=glow.clone();
   hallPanel(mir,'mirror-backlight-diffuser',L+.066,1.35,mz,.68,2.17,.008,backlight,.108);
   onLighting(p,(_mode,day,off)=>{
    backlight.color.copy(off?lacquer.color:glow.color);
    backlight.emissiveIntensity=off?0:day?.3:1.7;
   });
   hallPanel(mir,'mirror-backplate',L+.082,1.35,mz,.66,2.15,.020,reveal,.101);
   const rim=roundedOutline(.66,2.15,.101);rim.holes.push(roundedOutline(.632,2.122,.087));const geo=new T.ExtrudeGeometry(rim,{depth:.021,bevelEnabled:false,curveSegments:12});geo.rotateY(Math.PI/2);geo.userData.metricUV=true;const frame=new T.Mesh(geo,brass);frame.name='continuous-brass-mirror-frame';frame.position.set(L+.083,1.35,mz);frame.castShadow=frame.receiveShadow=true;mir.add(frame);
   hallPanel(mir,'mirror-glass-backing',L+.102,1.35,mz,.630,2.12,.003,m.mirror,.086);
  }
  // Details on the entry door remain behind the walking area.
  const entry=new T.Group();entry.name='entry-door-details';p.add(entry);for(const xx of [-.44,.44])box(entry,xx,1.09,d/2-.067,.045,2.18,.025,m.ivory);box(entry,0,2.195,d/2-.067,.925,.045,.025,m.ivory);
  const peephole=cylinder(entry,0,1.55,d/2-.044,.012,.016,brass);peephole.rotation.x=Math.PI/2;const lens=cylinder(entry,0,1.55,d/2-.056,.006,.003,m.screen);lens.rotation.x=Math.PI/2;
  if(on('plant')){const accessories=group(p,'hall-accessories'),x=L+.28,z=-d/2+.30;
   // Tall, narrow umbrella pot: confined to the unused corner, outside all door swings.
   vessel(accessories,'umbrella-stand',x,z,[[.19,.19,.025],[.22,.22,.045],[.22,.22,.45],[.19,.19,.455],[.18,.18,.05],[.001,.001,.05]],m.dark,2);
   for(let i=0;i<2;i++){const xx=x+(i-.5)*.06;pipe(accessories,[[xx,.06,z],[xx+.018,.67,z],[xx+.023,.83,z],[xx-.025,.86,z],[xx-.044,.81,z]],.007,brass);vessel(accessories,'folded-umbrella',xx,z,[[.016,.016,.09],[.063,.063,.26],[.04,.04,.64],[.012,.012,.69]],i?m.plum:m.sage,2);}
  }
 }
 function roomDetails(p,w,d,type,cfg){if(!data.walk)return;p.userData.refinedMaterials=true;
 function fill(color,power,x,y,z,distance=2){const lamp=new T.PointLight(color,0,distance,2);lamp.position.set(x,y,z);p.add(lamp);modePower(p,lamp,power,power);}
 function reflectingMirror(parent,x,y,z,width,tall,rounded=false){if(!window.Reflector||data.quality==='low')return;const mirror=new window.Reflector(rounded?new T.ShapeGeometry(roundedOutline(width,tall,.085),12):new T.PlaneGeometry(width,tall),{textureWidth:data.walk?1024:512,textureHeight:rounded?1024:data.walk?1536:768,multisample:0,color:0xd5d8d0,clipBias:.004});mirror.name='room-reflection';mirror.position.set(x,y,z);mirror.rotation.y=Math.PI/2;parent.add(mirror);}
 if(type==='kitchen'){
  const windowLight=surfaces?.area(T,p,'#e4edf4',0,1.55,2.10,0,1.35,-d/2+.13,0,1,0,'kitchen-window-light');
  modePower(p,windowLight,3.1,.12,.12);
  if(windowLight)onLighting(p,(_mode,day)=>windowLight.color.set(day?'#e4edf4':'#a8bfda'));
 }
 if(type==='kitchen'&&cfg.kitchen!==false){
  const x=w/2-.29,len=d-1.38;
  surfaces?.accentStrip(T,p,{name:'kitchen-worktop-strip',position:[x,1.56,-.15],size:[.036,.016,len],beam:[.13,len],aim:[x-.06,.94,-.15],dayPower:1.1,eveningPower:3.8});
 }
 if(type==='hall'){
  const x=w/2-(cfg.wardrobe===false?.076:.67),len=d-.56;
  surfaces?.accentStrip(T,p,{name:'hall-floor-strip',position:[x,.103,0],size:[.018,.013,len],beam:[len,.067],aim:[x-.30,.01,0],dayPower:.36,eveningPower:2.4});
 }
 if(type==='bath'){
  const z=-d/2+(cfg.tub===false?.083:.782),len=w-.37;
  surfaces?.accentStrip(T,p,{name:'bath-floor-strip',position:[0,.11,z],size:[len,.013,.028],beam:[len,.095],aim:[0,.008,z+.22],dayPower:.64,eveningPower:3.5,color:'#ffd3a0'});
 }
 if(type==='hall'){
  const mir=p.getObjectByName('mirror');
  if(mir){
   const mz=mir.userData.hallMirrorCenter;
   reflectingMirror(mir,-w/2+.106,1.35,mz,.628,2.118,true);
   for(const zz of [mz-.32,mz+.32])modePower(p,surfaces?.area(T,p,'#ffe0b0',0,.04,1.9,-w/2+.08,1.35,zz,-w/2,1.35,zz,'hall-mirror-wall-wash'),.35,1.2);
  }
  const wardrobe=p.getObjectByName('wardrobe');
  if(cfg.wardrobe!==false&&wardrobe){
   const n=wardrobe.userData.hallNiche;
   modePower(p,surfaces?.area(T,p,'#ffdda5',0,n.width-.07,.07,n.front+.11,2.09,n.center,n.back,1.25,n.center,'hall-niche-light'),8,18);
   modePower(p,surfaces?.area(T,p,'#ffe7ca',0,1.65,1.8,w/2-1.3,1.65,.1,w/2,1.45,.1,'hall-joinery-bounce'),1.25,2);
  }
  const mat=box(p,0,.012,d/2-.39,.77,.012,.47,m.linen,.02);
  mat.name='entry-mat';
  for(const zz of [d/2-.62,d/2-.16])box(p,0,.02,zz,.76,.004,.014,m.dark);
 }

 if(type==='bath'){const van=p.getObjectByName('vanity');if(van){reflectingMirror(van,-w/2+.081,1.6,d/2-.43,.61,.78);fill('#ffe4c1',.38,-w/2+.20,1.95,d/2-.43,1.6);}const washer=p.getObjectByName('washer');if(washer){for(let i=0;i<3;i++){const towel=roundPart(washer,-w/2+.30,.92+i*.032,-d/2+1.12,.38,.028,.28,i===1?m.plum:m.linen,.012);towel.rotation.y=i*.05;const cloth=new T.PlaneGeometry(.36,.26,16,12);cloth.rotateX(-Math.PI/2);const v=cloth.attributes.position;for(let q=0;q<v.count;q++)v.setY(q,.0025*Math.sin(v.getX(q)*65+i)+.0015*Math.cos(v.getZ(q)*52));cloth.computeVertexNormals();const fold=new T.Mesh(cloth,i===1?m.plum:m.linen);fold.position.set(-w/2+.30,.936+i*.032,-d/2+1.12);fold.rotation.y=i*.05;fold.receiveShadow=true;washer.add(fold);}for(const z of [-d/2+.98,-d/2+1.08]){const dial=cylinder(washer,-w/2+.60,.75,z,.017,.012,m.chrome);dial.rotation.z=Math.PI/2;}}}
 }
 const dimensions={living:[3.5,19.55/3.5],kitchen:[2.3,9.82/2.3],hall:data.connectedRoom?[3.5,8.95/3.5]:[2.9,8.95/2.9],bath:[1.8,4.22/1.8]};
 const rooms=data.focus?data.rooms.filter(r=>r.id===data.focus):data.rooms;
 rooms.forEach((r,i)=>{if(data.walk&&r.type==='living'&&window.BedroomRealistic){root.add(window.BedroomRealistic.build(T,data,r,texture));return;}const base=dimensions[r.type]||[3,3],factor=Math.sqrt(r.weight/(base[0]*base[1])),w=base[0]*factor,d=base[1]*factor;const p=new T.Group();p.name=r.id;p.userData.roomId=r.id;const layout={living:[-1.8,1.25],kitchen:[1.25,1.9],hall:[1.5,-1.85],bath:[-2.05,-2.8]};const pos=data.focus?[0,0]:layout[r.type]||[i*4,0];p.position.set(pos[0],0,pos[1]);p.userData.bounds={minX:pos[0]-w/2+.16,maxX:pos[0]+w/2-.16,minZ:pos[1]-d/2+.16,maxZ:pos[1]+d/2-.16};root.add(p);architecture(p,w,d,r.type);if(r.selected){const cfg=data.furniture[r.id]||{};if(r.type==='living'||r.type==='bedroom')roomFurniture(p,w,d,cfg);else if(r.type==='kitchen')kitchenFurniture(p,w,d,cfg);else if(r.type==='bath')bathroomFurniture(p,w,d,cfg);else{hallwayFurniture(p,w,d,cfg);}}roomDetails(p,w,d,r.type,data.furniture[r.id]||{});if(data.walk)window.ApartmentDetails?.enrich(T,p,r.type,w,d,data.furniture[r.id]||{});if(data.walk){const context={w,d,data,cfg:data.furniture[r.id]||{}};if(r.type==='kitchen')window.KitchenCraft?.enrich(T,p,context);if(r.type==='bath')window.BathCraft?.enrich(T,p,context);window.RoomCraft?.enrich(T,p,r.type,context);surfaces?.patchUV(T,p);surfaces?.contacts(T,p);window.ApartmentLightmaps?.apply(T,p,{...data,light:'day'},r.type,factor);surfaces?.bakedLighting(T,p,r.type);}p.userData.preferredSpawn={x:pos[0]+(r.type==='living'?w/2-.55:0),z:pos[1]+d/2-.48};surfaces?.setLighting(p,data.light);});
 root.userData={ufa:true,rooms:rooms.length,style:'approved-ufa',provisionalDimensions:true};return root;
}
window.UfaInterior={build};
})();
