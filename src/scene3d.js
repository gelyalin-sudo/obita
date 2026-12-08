/* Local schematic interior viewer. Three.js MIT; no network or AI calls. */
(function(){
'use strict';
const T=window.THREE;
const profiles={classic:{round:.04,legs:.12,trim:true},minimal:{round:.13,legs:.05},japandi:{round:.035,legs:.06,slats:true},scandi:{round:.07,legs:.23},midcentury:{round:.09,legs:.28,slats:true},eclectic:{round:.18,legs:.15,trim:true}};
const textureCache={};
function materialTexture(kind){
 if(textureCache[kind])return textureCache[kind];
 if(typeof document==='undefined'||!document.createElement)return null;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');if(!c||!c.fillRect)return null;
 let seed=41;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 c.fillStyle='#f1eee8';c.fillRect(0,0,256,256);
 if(kind==='wood'){for(let i=0;i<160;i++){c.strokeStyle=`rgba(75,59,48,${.025+rand()*.08})`;c.lineWidth=.3+rand()*1.2;c.beginPath();let x=rand()*256;for(let y=0;y<=256;y+=8){let xx=x+Math.sin(y*.02+i)*3+Math.sin(y*.06+i)*.8;if(y===0)c.moveTo(xx,y);else c.lineTo(xx,y);}c.stroke();}}
 else if(kind==='fabric'){for(let i=0;i<256;i+=2){c.fillStyle=i%4?'#dfddd9':'#ece9e4';c.fillRect(i,0,1,256);c.fillStyle='#b5b1ab22';c.fillRect(0,i,256,1);}}
 else {for(let i=0;i<4500;i++){const v=190+Math.floor(rand()*55);c.fillStyle=`rgba(${v},${v},${v},.25)`;c.fillRect(rand()*256,rand()*256,1,1);}}
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(kind==='fabric'?3:2,kind==='wood'?2:3);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textureCache[kind]=map;return map;
}
function buildModel(data){
 if(data.ufa&&data.walk&&data.connected&&window.ConnectedApartment)return window.ConnectedApartment.build(T,data,materialTexture);
 if(data.ufa&&window.UfaInterior)return window.UfaInterior.build(T,data,materialTexture);
 const root=new T.Group(),colors=data.colors,profile=profiles[data.style]||profiles.classic;
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78});
 const wall=mat(colors[0]),fabric=mat(colors[1]),cream=mat(colors[2]),wood=mat(colors[3]),white=mat('#faf8f1'),metal=mat('#a78b56'),dark=mat('#343332'),mirror=new T.MeshStandardMaterial({color:'#b5c6c5',metalness:.83,roughness:.13});
 for(const [m,kind] of [[wood,'wood'],[fabric,'fabric'],[wall,'wall']]){const map=materialTexture(kind);if(map)m.map=map;}
 const total=data.rooms.reduce((s,r)=>s+r.weight,0)||43,scale=Math.sqrt(total/(800*490)), W=800*scale,H=490*scale;
 const rooms=data.focus?data.rooms.filter(r=>r.id===data.focus):data.rooms;
 function box(parent,x,y,z,w,h,d,m,round=0){let geo;if(round>0&&Math.min(w,h,d)>.08){const b=Math.min(round,w/5,h/5,d/5),s=new T.Shape();s.moveTo(-w/2+b,-h/2);s.lineTo(w/2-b,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+b);s.lineTo(w/2,h/2-b);s.quadraticCurveTo(w/2,h/2,w/2-b,h/2);s.lineTo(-w/2+b,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-b);s.lineTo(-w/2,-h/2+b);s.quadraticCurveTo(-w/2,-h/2,-w/2+b,-h/2);geo=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b/2,bevelSegments:2,steps:1,curveSegments:4});geo.translate(0,0,-d/2+b);}else geo=new T.BoxGeometry(w,h,d);const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function cylinder(parent,x,y,z,r,h,m){const mesh=new T.Mesh(new T.CylinderGeometry(r,r*.94,h,24),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 const led=new T.MeshStandardMaterial({color:data.light==='color'?'#eda4d1':'#ffe6b3',emissive:data.light==='color'?'#ff53b5':'#ffc86e',emissiveIntensity:data.light==='day'?.1:2.3});
 rooms.forEach(r=>{
  const g=new T.Group();g.name=r.id;g.userData.roomId=r.id;root.add(g);
  const w=r.w*scale-.08,d=r.h*scale-.08,cx=(r.x-35+r.w/2)*scale-W/2,cz=(r.y-35+r.h/2)*scale-H/2;
  g.position.set(cx,0,cz);g.userData.bounds={minX:cx-w/2+.16,maxX:cx+w/2-.16,minZ:cz-d/2+.16,maxZ:cz+d/2-.16};
  const tiled=['bath','wc','kitchen'].includes(r.type);
  box(g,0,-.10,0,w,.18,d,tiled?cream:wood);
  const grout=mat(tiled?'#c9c1b3':'#725743');
  for(let x=-w/2+.4;x<w/2;x+=tiled?.55:.22)box(g,x,.002,0,.008,.004,d,grout);
  if(tiled)for(let z=-d/2+.4;z<d/2;z+=.55)box(g,0,.003,z,w,.005,.008,grout);
  if(data.walk){
   const ceiling=2.75,windowW=Math.min(1.8,d*.5);
   box(g,0,ceiling/2,-d/2,w,ceiling,.09,wall);
   box(g,w/2,ceiling/2,0,.09,ceiling,d,wall);
   box(g,-w/2,.5,0,.09,1,d,wall);box(g,-w/2,2.55,0,.09,.4,d,wall);
   for(const side of [-1,1])box(g,-w/2,1.675,side*(windowW/2+(d-windowW)/4),.09,1.35,(d-windowW)/2,wall);
   const glass=new T.MeshStandardMaterial({color:data.light==='day'?'#cce4ec':'#303b65',emissive:data.light==='day'?'#a9cbd5':'#26365c',emissiveIntensity:data.light==='day'?.6:.25,roughness:.2});
   box(g,-w/2-.02,1.675,0,.025,1.35,windowW,glass);
   for(const z of [-windowW/2,0,windowW/2])box(g,-w/2+.06,1.675,z,.09,1.38,.035,white);
   box(g,-w/2+.07,1,0,.14,.045,windowW+.12,white);box(g,-w/2+.06,2.35,0,.08,.035,windowW+.12,white);
   const doorW=Math.min(.88,w*.4);for(const side of [-1,1])box(g,side*(doorW/2+(w-doorW)/4),ceiling/2,d/2,(w-doorW)/2,ceiling,.09,wall);
   box(g,0,2.46,d/2,doorW,.58,.09,wall);
   const door=box(g,0,1.07,d/2,doorW,2.14,.07,cream,.025);door.userData.action='next-room';
   box(g,doorW*.32,1,d/2-.06,.12,.03,.035,metal);
   box(g,0,ceiling,0,w,.08,d,white);
   const sw=box(g,doorW/2+.15,1.12,d/2-.065,.095,.135,.025,white,.015);sw.userData.action='light';
   const toggle=box(g,doorW/2+.15,1.12,d/2-.085,.055,.08,.015,metal,.008);toggle.userData.action='light';
   const art=box(g,w/2-.06,1.6,0,.035,.8,.65,wood,.02);box(g,w/2-.085,1.6,0,.015,.72,.57,fabric);
   if(!['bath','wc','hall','wardrobe'].includes(r.type))for(const side of [-1,1])for(let i=0;i<7;i++)box(g,-w/2+.12+(i%2)*.03,1.3,side*(windowW/2+.07+i*.04),.07,2.55,.055,cream,.02);
  }else{box(g,0,.65,-d/2,w,1.3,.07,wall);box(g,-w/2,.65,0,.07,1.3,d,wall);}
  box(g,0,.04,d/2,w,.08,.07,white);box(g,w/2,.04,0,.07,.08,d,white);
  box(g,0,.06,-d/2+.05,w,.12,.025,white);box(g,-w/2+.05,.06,0,.025,.12,d,white);
  if(profile.trim){for(let x=-w/2+.2;x<w/2-.5;x+=.85){box(g,x+.3,.7,-d/2+.05,.6,.025,.03,cream);box(g,x,.7,-d/2+.05,.025,.7,.03,cream);box(g,x+.6,.7,-d/2+.05,.025,.7,.03,cream);box(g,x+.3,.35,-d/2+.05,.6,.025,.03,cream);}}
  if(!r.selected)return;
  const cfg=data.furniture[r.id]||{},on=k=>cfg[k]!==false;
  const f=new T.Group();f.name='furniture';g.add(f);const fit=Math.min(1,w/3.55,d/4.5);f.scale.set(fit,1,fit);
  const fw=w/fit,fd=d/fit,left=-fw/2,right=fw/2,back=-fd/2,front=fd/2;
  const object=(key,fn)=>{const group=new T.Group();group.name=key;group.userData.furniture=key;f.add(group);fn(group);};
  function wardrobe(x,z){object('wardrobe',p=>{box(p,x,.99,z,1.45,1.98,.55,cream,.025);for(let n=0;n<3;n++){box(p,x-.48+n*.48,1,z+.29,.455,1.91,.035,profile.slats?wood:wall,.01);box(p,x-.34+n*.48,.95,z+.325,.018,.27,.018,metal);}if(profile.slats)for(let n=0;n<18;n++)box(p,x-.67+n*.077,1,z+.32,.025,1.85,.015,wood);});}
  function sofa(x,z){object('sofa',p=>{const wide=cfg.sofaShape==='corner'?2.25:1.85,leg=profile.legs;box(p,x,.29+leg,z,wide,.4,.83,fabric,profile.round);box(p,x,.73+leg,z-.33,wide,.65,.2,fabric,profile.round);for(const dx of [-1,1]){box(p,x+dx*(wide/2-.08),.58+leg,z,.18,.44,.92,fabric,profile.round);for(const dz of [-.3,.3])box(p,x+dx*(wide/2-.22),leg/2,z+dz,.06,leg,.06,wood);}for(const dx of [-.44,.44])box(p,x+dx,.6+leg,z+.03,.78,.13,.65,fabric,.07);box(p,x-.5,.9+leg,z-.13,.36,.36,.12,cream,.07);if(cfg.sofaShape==='corner')box(p,x+.62,.38+leg,z+.64,.9,.5,1.18,fabric,.1);p.rotation.y=Math.PI;p.position.set(2*x,0,2*z);});}
  function bed(){object('bed',p=>{const x=left+.95,z=back+1.17;box(p,x,.25,z,1.55,.32,2.05,wood,.03);box(p,x,.49,z,1.52,.22,2.0,white,.06);box(p,x,.63,z+.28,1.56,.08,1.42,cream,.035);box(p,x,.75,back+.13,1.68,1.15,.18,fabric,profile.round);for(const dx of [-.38,.38])box(p,x+dx,.67,back+.49,.62,.16,.38,white,.08);box(p,x,.69,z+.72,1.57,.05,.4,fabric);});}
  function mirrorItem(){object('mirror',p=>{box(p,right-.15,1,back+1.02,.055,1.8,.76,metal,.02);box(p,right-.19,1,back+1.02,.02,1.69,.65,mirror);});}
  function kitchen(){object('kitchen',p=>{const x=left+.35;box(p,x,.46,0,.6,.9,2.9,wall,.02);box(p,x,.94,0,.67,.06,3,cream);for(let z=-1.2;z<1.5;z+=.6){box(p,x+.315,.46,z,.025,.8,.56,wall);box(p,x+.34,.76,z,.025,.025,.2,metal);}box(p,x+.03,.98,-.8,.45,.025,.5,dark);box(p,x+.06,1.13,.7,.025,.3,.025,metal);box(p,x,.979,.7,.4,.025,.42,mirror);box(p,x,1.72,-.8,.65,.12,.6,dark);box(p,x,1.98,-.8,.25,.4,.23,metal);box(p,x,1.3,1.1,.53,.35,.48,dark);box(p,x+.28,1.3,1.1,.025,.22,.36,mirror);box(p,left+.4,1,back+.4,.72,2,.7,cream,.03);});}
  if(['living','bedroom','child','studio','other'].includes(r.type)){
   if(on('rug'))object('rug',p=>{box(p,0,.025,front-1.3,2.65,.025,1.75,cream,.025);for(let n=0;n<5;n++)box(p,-1+n*.5,.043,front-1.3,.012,.008,1.6,fabric);});
   if(on('bed'))bed();if(on('sofa'))sofa(.1,front-.58);if(on('wardrobe'))wardrobe(right-.86,back+.34);if(on('mirror'))mirrorItem();
   if(on('table'))object('table',p=>{if(cfg.tableShape==='rect'){box(p,0,.5,front-1.55,.9,.08,.54,wood,.04);box(p,0,.25,front-1.55,.3,.5,.3,wood);}else{cylinder(p,0,.5,front-1.55,.42,.08,wood);cylinder(p,0,.25,front-1.55,.16,.5,wood);}});
   if(on('divider'))object('divider',p=>{box(p,left+1.15,2.05,back+2.45,2.25,.025,.025,metal);const curtain=new T.MeshStandardMaterial({color:colors[2],transparent:true,opacity:.83,side:T.DoubleSide});for(let n=0;n<(data.walk?5:17);n++)box(p,left+.08+n*.13,1.11,back+2.45+(n%2)*.04,.14,1.84,.025,curtain);});
   if(r.type==='studio'&&on('kitchen')){const k=new T.Group();f.add(k);box(k,right-.35,.45,0,.6,.9,1.8,wall);box(k,right-.35,.93,0,.65,.06,1.85,cream);}
  }else if(r.type==='kitchen'){
   if(on('kitchen'))kitchen();if(on('table'))object('table',p=>{cylinder(p,right-.85,.77,.3,.6,.08,wood);cylinder(p,right-.85,.38,.3,.1,.76,wood);for(const z of [-.6,1.2]){box(p,right-.85,.45,z,.48,.08,.48,fabric,.06);box(p,right-.85,.73,z+(z<0?-.2:.2),.49,.5,.07,fabric,.04);for(const dx of [-.18,.18])box(p,right-.85+dx,.22,z,.05,.44,.35,wood);}});
   if(on('shelf'))object('shelf',p=>{for(let y=.3;y<1.8;y+=.43)box(p,right-.45,y,back+.3,.75,.035,.43,wood);for(const dx of [-.34,.34])box(p,right-.45+dx,.95,back+.3,.035,1.9,.4,dark);});
  }else if(['bath','wc'].includes(r.type)){
   if(r.type==='bath'&&on('tub'))object('tub',p=>{box(p,left+.48,.33,back+1.0,.88,.65,1.85,white,.1);box(p,left+.48,.66,back+1,.64,.018,1.55,mirror,.06);box(p,left+.48,.8,back+.18,.22,.05,.05,metal);for(let y=1;y<1.7;y+=.32)box(p,left+.15,y,back+1.3,.22,.035,.6,wood);});
   object('wc',p=>{box(p,right-.44,.42,front-.5,.47,.48,.63,white,.1);box(p,right-.44,.7,front-.29,.48,.56,.22,white,.05);box(p,right-.12,.68,front-.56,.025,.23,.03,metal);});
   if(on('vanity'))object('vanity',p=>{box(p,right-.48,.58,back+.4,.8,.5,.66,wood,.035);box(p,right-.48,.86,back+.4,.84,.07,.68,white,.04);box(p,right-.48,1.4,back+.08,.7,.8,.035,mirror,.06);box(p,right-.48,.98,back+.17,.035,.23,.035,metal);});
  }else if(['hall','wardrobe'].includes(r.type)){if(on('wardrobe'))wardrobe(left+.83,back+.34);if(on('mirror'))mirrorItem();if(on('bench'))object('bench',p=>{box(p,right-.42,.45,front-.7,.65,.16,1.1,fabric,.08);box(p,right-.42,.21,front-.7,.5,.4,.9,wood,.03);});}
  else if(on('table'))object('table',p=>{box(p,0,.75,back+.5,1.4,.07,.65,wood,.04);for(const x of [-.6,.6])box(p,x,.36,back+.5,.07,.72,.5,wood);box(p,0,.43,back+1.15,.5,.08,.5,fabric,.05);});
  if(on('plant'))object('plant',p=>{cylinder(p,right-.27,.22,front-.25,.19,.4,cream);for(let n=0;n<5;n++){const leaf=new T.Mesh(new T.SphereGeometry(.2,8,6),mat('#627751'));leaf.scale.set(.6,2,.6);leaf.position.set(right-.27+Math.sin(n*2)*.13,.65+(n%2)*.16,front-.25+Math.cos(n*2)*.12);p.add(leaf);}});
  if(data.light!=='day'&&data.light!=='off'){
   const ledY=data.walk?2.68:1.25;
   box(g,0,ledY,-d/2+.06,w-.1,.018,.025,led);box(g,-w/2+.06,ledY,0,.025,.018,d-.1,led);
   if(data.walk){box(g,0,ledY,d/2-.06,w-.1,.018,.025,led);box(g,w/2-.06,ledY,0,.025,.018,d-.1,led);}
   const glow=new T.PointLight(r.type==='bath'&&data.light==='color'?'#f880d3':'#ffd4a0',data.walk?3.2:1.4,Math.max(w,d)*2,1.7);glow.position.set(0,data.walk?2.4:1.6,0);g.add(glow);
  }
  if(data.walk){const lamp=new T.MeshStandardMaterial({color:'#f8f1df',emissive:'#ffdeb0',emissiveIntensity:data.light==='off'?0:1});cylinder(g,0,2.6,0,.28,.12,lamp);}

 });
 root.userData={width:W,depth:H,rooms:rooms.length,style:data.style};return root;
}
let realisticProfile=false,experience=null,poseTransition=null,sceneReady=false;
let renderer,scene,camera,model,host,observer,frame=0,lastData,focusKey='',theta=.7,phi=.8,distance=13,target,abort;
let roomVisibility,interiorLights=[],interiorMaterials=[],interiorFill,shadowActors=[],coat;
let areaSources=[],areaLights=[];
let walkWarmup,catCompanion;
let viewportWidth=0,viewportHeight=0,reflectionFrame=0,lightRevision=0,lastLookInput=0,shadowRevision=0;
const walkMinScale=.72,walkMaxScale=1.30,walkPixelBudget=580000,catCompanionLayer=29;
let pixelScale=walkMaxScale,frameBudget=0,drawBudget=0,budgetSamples=0;
let standReturn=null,paused=false;
let walkPos,walkYaw=0,walkPitch=0,walkBounds,obstacles=[],pose='stand',keys=new Set(),lastTime=0,jumpStart=0,callback=()=>{},reducedMotion=false;
const roomEnvironments=new Map();
let pmrem;
const coatPosition=new T.Vector3();
// Opt-in local diagnostics are rendered in the page for browser QA.
const qaEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).has('qa');
let qaLifeMs=0,qaDrawMs=0,qaRenderMs=0,qaLightStart=0,qaLightMs=0;let qaLast=0,qaPaint=0,qaFrames=[],qaBadCat=0,qaContactMax=0;
function qaReadout(now){if(!qaEnabled||!lastData.walk)return;const gap=now-qaLast;qaLast=now;if(gap>0&&gap<500)qaFrames.push(gap);if(qaFrames.length>120)qaFrames.shift();const d=experience?.debug?.(),cat=d?.owner?.runtime.debug().cat,door=d?.doors?.debug(),g=door?.gesture;if(cat&&cat.position.y<.1&&!d.nav.free(cat.position.x,cat.position.z,d.nav.catRadius))qaBadCat++;if(g&&g.elapsed/g.duration>=.25&&g.elapsed/g.duration<.48){const target=door.doors.find(x=>x.id===g.id).handles[g.handle].getWorldPosition(new T.Vector3());qaContactMax=Math.max(qaContactMax,door.hand.position.distanceTo(target));}if(now-qaPaint<250)return;qaPaint=now;let el=host.parentElement.querySelector('#qa-readout');if(!el){el=document.createElement('output');el.id='qa-readout';el.className='qa-readout';el.setAttribute('aria-label','Диагностика прогулки');host.parentElement.appendChild(el);}const n=v=>v?.toFixed(2),f=qaFrames.length?1000/(qaFrames.reduce((a,b)=>a+b,0)/qaFrames.length):0;el.textContent=`QA · ${f.toFixed(1)} FPS · ${renderer.info.render.triangles} triangles
${renderer.info.render.calls} draw calls · ${Math.round(renderer.getPixelRatio()*100)}% render scale
CPU life ${qaLifeMs.toFixed(1)} / draw ${qaDrawMs.toFixed(1)} / render ${qaRenderMs.toFixed(1)} ms
Light ${lastData.light} · ${qaLightMs.toFixed(1)} ms to frame
Viewer ${n(walkPos.x)}, ${n(walkPos.z)} · yaw ${n(walkYaw)} · ${pose}
Cat ${n(cat?.position.x)}, ${n(cat?.position.z)} · blocked samples ${qaBadCat} · waiting ${cat?.userData.waitingDoor||'none'}
Doors ${door?.doors.map(x=>x.id+':'+n(x.state.angle)).join(' ')}
Hand contact max ${(qaContactMax*100).toFixed(1)} cm · ${g?g.id+' '+n(g.elapsed/g.duration):'idle'}`;}

function bedroomEnvironment(light){
 if(!renderer.isWebGLRenderer)return null;
 const key=light==='day'?'day':light==='off'?'off':'evening';if(roomEnvironments.has(key))return roomEnvironments.get(key).texture;
 const day=key==='day',off=key==='off',env=new T.Scene();
 const shell=new T.Mesh(new T.BoxGeometry(7,4.5,8),new T.MeshBasicMaterial({color:day?'#8b8a80':off?'#151c26':'#574631',side:T.BackSide}));env.add(shell);
 const panel=(w,h,color,x,y,z,rx=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.x=rx;env.add(m);};
 panel(2.8,1.9,new T.Color().setRGB(day?3:.15,day?3.4:.2,day?3.8:.3),0,.35,-3.95);
 if(!off)panel(3.8,1.1,new T.Color().setRGB(day?.9:2.2,day?.85:1.6,day?.7:.9),0,2.20,0,Math.PI/2);
 pmrem??=new T.PMREMGenerator(renderer);
 const target=pmrem.fromScene(env,.02,.1,30);env.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});roomEnvironments.set(key,target);return target.texture;
}
function disposeModel(){catCompanion?.button.remove();catCompanion=null;walkWarmup=null;experience?.dispose();experience=null;if(!model)return;const geos=new Set(),mats=new Set();model.traverse(o=>{if(o.isReflector)o.dispose();o.shadow?.map?.dispose();if(o.geometry)geos.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());scene.remove(model);}
function canStand(x,z){if(model?.userData.connected)return model.userData.navigation.free(x,z,.13);return !!walkBounds&&x>=walkBounds.minX&&x<=walkBounds.maxX&&z>=walkBounds.minZ&&z<=walkBounds.maxZ&&!obstacles.some(o=>o.object.userData.blocksWalk?o.object.userData.blocksWalk(x,z,.13):x>o.box.min.x-.13&&x<o.box.max.x+.13&&z>o.box.min.z-.13&&z<o.box.max.z+.13);}
function findSpawn(bounds,blocks){if(model?.userData.connected){const nav=model.userData.navigation,active=experience?.activeRoom()||lastData.focus,room=model.userData.roomGroups.find(r=>r.name===active)||model.userData.roomGroups[0],reference=walkPos||room.localToWorld(new T.Vector3(room.userData.preferredSpawn.x,1.62,room.userData.preferredSpawn.z));const entry=room.localToWorld(new T.Vector3(room.userData.preferredSpawn.x,1.62,room.userData.preferredSpawn.z));return nav.nearest(reference,.13,active,entry)||nav.nearest(reference,.13);}
 const center=new T.Vector3((bounds.minX+bounds.maxX)/2,1.62,(bounds.minZ+bounds.maxZ)/2),candidates=[];for(let x=bounds.minX+.1;x<bounds.maxX;x+=.16)for(let z=bounds.minZ+.1;z<bounds.maxZ;z+=.16){if(!blocks.some(o=>x>o.box.min.x-.14&&x<o.box.max.x+.14&&z>o.box.min.z-.14&&z<o.box.max.z+.14))candidates.push({x,z,score:Math.hypot(x-center.x,z-center.z)});}candidates.sort((a,b)=>a.score-b.score);if(candidates[0]){center.x=candidates[0].x;center.z=candidates[0].z;}return center;}
function startFacing(room){
 walkYaw=-(room.userData.yaw||0);
 walkPitch=-.08;
 pose='stand';
 jumpStart=0;
 if(!room.userData.preferredLook)return;
 const point=room.localToWorld(room.userData.preferredLook.clone());
 const dx=point.x-walkPos.x,dz=point.z-walkPos.z;
 walkYaw=Math.atan2(dx,-dz);
 walkPitch=Math.atan2(point.y-1.62,Math.hypot(dx,dz));
}
function setupWalking(resetPosition){
 if(model.userData.connected){
  const nav=model.userData.navigation;
  nav.refresh();
  walkBounds=nav.bounds;
  obstacles=nav.objects();
  if(resetPosition||!walkPos||pose==='stand'&&!nav.free(walkPos.x,walkPos.z)){
   const room=model.userData.roomGroups.find(r=>r.name===lastData.focus)||model.userData.roomGroups[0];
   const start=room.userData.preferredSpawn;
   const point=room.localToWorld(new T.Vector3(start.x,1.62,start.z));
   walkPos=nav.nearest(point,.13,room.name)||nav.nearest(point,.13);
   startFacing(room);
  }
  return;
 }
 model.updateMatrixWorld(true);
 const room=model.children[0];
 if(!room)return;
 walkBounds=room.userData.bounds;
 obstacles=[];
 room.traverse(o=>{
  if(o.userData.furniture&&!['rug','divider','mirror'].includes(o.userData.furniture)){
   obstacles.push({key:o.userData.furniture,object:o,box:new T.Box3().setFromObject(o)});
  }
 });
 if(resetPosition||!walkPos||pose==='stand'&&!canStand(walkPos.x,walkPos.z)){
  walkPos=findSpawn(walkBounds,obstacles);
  const start=room.userData.preferredSpawn;
  if(start&&canStand(start.x,start.z)){
   walkPos.x=start.x;
   walkPos.z=start.z;
  }
  startFacing(room);
 }
}
function transitionPose(duration=1.35){if(!experience||reducedMotion){poseTransition=null;return;}poseTransition={from:camera.position.clone(),rotation:camera.quaternion.clone(),elapsed:0,duration};keys.clear();jumpStart=0;}
function settleLook(point){const y=experience?.poseHeight(pose)??(pose==='sofa'?1.05:pose==='bed'?1.65:1.62),dx=point.x-walkPos.x,dz=point.z-walkPos.z;transitionPose(.55);walkYaw=Math.atan2(dx,-dz);walkPitch=Math.max(-1.05,Math.min(1.05,Math.atan2(point.y-y,Math.hypot(dx,dz))));}
function sampleFrameBudget(elapsed){
 if(!lastData.walk||elapsed<8||elapsed>150)return;
 frameBudget=frameBudget?frameBudget*.86+elapsed*.14:elapsed;
 drawBudget=drawBudget?drawBudget*.86+qaDrawMs*.14:qaDrawMs;
 if(++budgetSamples<16)return;
 // A 30 Hz browser or screen can still have plenty of rendering headroom.
 // Only resize on recovery once the visitor has finished looking around.
 if(frameBudget>46||frameBudget>34&&drawBudget>12){
  pixelScale=Math.max(walkMinScale,Math.min(pixelScale,renderer.getPixelRatio())*.9);
 }else if(frameBudget<36&&drawBudget<12&&!keys.size&&performance.now()-lastLookInput>=180){
  pixelScale=Math.min(walkMaxScale,pixelScale+.06);
 }
 budgetSamples=0;
}
function tick(now){frame=0;if(!host||!renderer||document.hidden)return;if(walkWarmup){prepareWalkFrame(now);schedule();return;}if(paused){draw(now);lastTime=0;return;}const dt=Math.min(.10,(now-(lastTime||now))/1000);lastTime=now;
 sampleFrameBudget(dt*1000);
 if(lastData.walk&&keys.size&&walkPos&&!poseTransition&&!experience?.isBusy()){if(pose!=='stand'&&experience){action('stand');return;}if(pose!=='stand'){pose='stand';walkPos=findSpawn(walkBounds,obstacles);}let forward=(keys.has('forward')?1:0)-(keys.has('back')?1:0),side=(keys.has('right')?1:0)-(keys.has('left')?1:0);const length=Math.hypot(forward,side)||1,speed=2.25*dt/length,dx=(Math.sin(walkYaw)*forward+Math.cos(walkYaw)*side)*speed,dz=(-Math.cos(walkYaw)*forward+Math.sin(walkYaw)*side)*speed;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.025));for(let i=0;i<steps;i++){if(canStand(walkPos.x+dx/steps,walkPos.z))walkPos.x+=dx/steps;if(canStand(walkPos.x,walkPos.z+dz/steps))walkPos.z+=dz/steps;}}
 if(poseTransition)poseTransition.elapsed=Math.min(poseTransition.duration,poseTransition.elapsed+dt);
 const lifeStart=performance.now();const lifeBusy=lastData.walk&&experience?.tick(dt,now,{pos:walkPos,pose,yaw:walkYaw});if(!model.userData.connected)for(const ob of obstacles)if(ob.object.userData.dynamicCollision)ob.box.setFromObject(ob.object);qaLifeMs=performance.now()-lifeStart;const drawStart=performance.now();draw(now);qaDrawMs=performance.now()-drawStart;if(keys.size||jumpStart||lifeBusy||poseTransition)schedule();else lastTime=0;
}
function prepareWalkRendering(){
 camera.layers.set(0);
 roomVisibility=model.userData.connected?window.ConnectedApartment.roomVisibility(T,model,camera):null;
 const mirrors=[];interiorLights=[];shadowActors=[];areaSources=[];areaLights=[];coat=null;
 model.updateMatrixWorld(true);
 model.traverse(object=>{
  if(lastData.walk&&object.geometry?.walkIndex){object.geometry.setIndex(object.geometry.walkIndex);delete object.geometry.walkIndex;}
  if(object.name==='skinned-short-coat')coat=object;
  if(object.isReflector){
   let room=object.parent;
   while(room.parent&&room.parent!==model)room=room.parent;
   mirrors.push({object,room});
   if(lastData.walk){const target=object.getRenderTarget(),scale=Math.min(1,320/Math.max(target.width,target.height));target.setSize(Math.round(target.width*scale),Math.round(target.height*scale));}
  }
  if(object.userData.dynamicCollision||object.name==='cat'||object.name==='opening-window')
   shadowActors.push({object,position:object.position.clone(),yaw:object.rotation.y});
  if(roomVisibility&&object.isRectAreaLight){
   let room=object.parent;
   while(room.parent&&room.parent!==model)room=room.parent;
   areaSources.push({object,room:room.name,position:object.getWorldPosition(new T.Vector3()),
    rotation:object.getWorldQuaternion(new T.Quaternion()),priority:0});
   object.layers.set(30);
  }
  if(realisticProfile&&object.shadow&&(object.castShadow||object.name==='ceiling-practical')){
   object.shadow.autoUpdate=false;
   const practical=object.name==='ceiling-practical';
   const size=Math.min(object.shadow.mapSize.x,practical?384:768);
   object.shadow.mapSize.set(size,size);
   let room=object.parent;
   while(room.parent!==model&&room.parent)room=room.parent;
   interiorLights.push({object,room,practical,updated:-Infinity,revision:-1});
  }
 });
 if(roomVisibility){
  // Reuse a fixed light count. Visible rooms share it instead of each adding
  // another group of expensive area lights to the shader.
  for(let i=0;i<Math.min(7,areaSources.length);i++){
   const light=new T.RectAreaLight('#ffffff',0);
   areaLights.push(light);
   scene.add(light);
  }
  window.ConnectedApartment.batchStaticMeshes(T,model);
 }
 let lastReflectionFrame=-1;
 for(const {object:mirror,room} of mirrors){
  const renderReflection=mirror.onBeforeRender;
  let lastReflection=-Infinity;
  let reflectedLight=-1,reflectedShadows=-1;
  const reflectedPosition=new T.Vector3(),reflectedRotation=new T.Quaternion();
  mirror.camera.layers.mask=roomVisibility?.maskFor(room.name)??1;
  mirror.onBeforeRender=function(...args){
   if(walkWarmup)return;
   const now=performance.now();
   const view=args[2],movingView=keys.size>0||now-lastLookInput<150;
   const changedView=reflectedPosition.distanceToSquared(view.position)>.0001||Math.abs(reflectedRotation.dot(view.quaternion))<.99996;
   const changedLight=reflectedLight!==lightRevision;
   if(lastReflectionFrame===reflectionFrame||now-lastReflection<(movingView?140:70)||
      !changedView&&!changedLight&&(reflectedShadows===shadowRevision||now-lastReflection<320))return;
   lastReflection=now;
   lastReflectionFrame=reflectionFrame;
   reflectedPosition.copy(view.position);reflectedRotation.copy(view.quaternion);
   reflectedLight=lightRevision;reflectedShadows=shadowRevision;
   const visibleMirrors=mirrors.map(item=>item.object).filter(item=>item!==mirror&&item.visible);
   for(const item of visibleMirrors)item.visible=false;
   try{renderReflection.apply(this,args);}finally{
    for(const item of visibleMirrors)item.visible=true;
   }
  };
 }
}

function queueWalkPreparation(){
 const textures=new Set();
 const meshes=[],mirrors=[];
 model.traverseVisible(object=>{
  if(object.geometry&&object.frustumCulled)meshes.push(object);
  if(object.isReflector){mirrors.push(object);return;}
  if(!object.material)return;
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   for(const value of Object.values(material)){
    if(value?.isTexture&&!value.isRenderTargetTexture)textures.add(value);
   }
  }
 });
 walkWarmup={
  textures,meshes,mirrors,viewport:new T.Vector4(),camera:camera.clone(),
  rooms:[...model.userData.roomGroups],deadline:performance.now()+5000,
 };
}

function prepareWalkFrame(now){
 const prep=walkWarmup;
 const start=performance.now();
 for(const texture of prep.textures){
  if(!texture.image)continue;
  renderer.initTexture(texture);
  prep.textures.delete(texture);
  if(performance.now()-start>=12)return;
 }
 const room=prep.rooms.shift();
 if(!room){
  if(!prep.textures.size||now>=prep.deadline){
   const cat=experience?.debug().owner?.runtime.debug().cat;
   if(cat)renderCatCompanion(ensureCatCompanion(cat),cat,0,0,2,2);
   walkWarmup=null;
  }
  return;
 }

 // Draw the whole room behind the loading overlay. This uploads geometry and
 // links the actual screen and reflection shaders, including unseen surfaces.
 const view=prep.camera;
 view.position.setFromMatrixPosition(room.matrixWorld);
 view.position.y=1.42;
 view.lookAt(view.position.x,view.position.y,view.position.z-1);
 view.layers.mask=roomVisibility.maskFor(room.name);
 const shadowAuto=renderer.shadowMap.autoUpdate;
 renderer.getViewport(prep.viewport);
 for(const mesh of prep.meshes)mesh.frustumCulled=false;
 try{
  for(const entry of interiorLights){
   if(entry.practical)entry.object.castShadow=entry.room===room;
   if(entry.room===room){
    entry.object.shadow.needsUpdate=true;
    entry.updated=now;
    entry.revision=shadowRevision;
   }
  }
  renderer.setViewport(0,0,2,2);
  renderer.render(scene,view);
  renderer.shadowMap.autoUpdate=false;
  for(const mirror of prep.mirrors){
   if(!mirror.layers.test(view.layers))continue;
   const target=mirror.getRenderTarget(),viewport=target.viewport.clone();
   mirror.visible=false;
   try{
    target.viewport.set(0,0,2,2);
    renderer.setRenderTarget(target);
    renderer.render(scene,view);
   }finally{
    target.viewport.copy(viewport);
    mirror.visible=true;
   }
  }
 }finally{
  renderer.setRenderTarget(null);
  renderer.setViewport(prep.viewport);
  renderer.shadowMap.autoUpdate=shadowAuto;
  for(const mesh of prep.meshes)mesh.frustumCulled=true;
 }
}

function updateAreaLights(){
 if(!areaLights.length)return;
 const active=experience.activeRoom();
 for(const source of areaSources){
  source.priority=source.object.intensity>0&&roomVisibility.has(source.room)
   ? (source.room===active?100:20)-source.position.distanceToSquared(camera.position)*.04
   : -Infinity;
 }
 areaSources.sort((a,b)=>b.priority-a.priority);
 for(const [index,light] of areaLights.entries()){
  const source=areaSources[index];
  light.intensity=Number.isFinite(source.priority)?source.object.intensity:0;
  if(!light.intensity)continue;
  light.position.copy(source.position);
  light.quaternion.copy(source.rotation);
  light.color.copy(source.object.color);
  light.width=source.object.width;
  light.height=source.object.height;
 }
}

// Keep baked lighting and reuse the realtime shadow maps between updates.
function refreshInteriorShadows(now){
 const active=experience?.activeRoom?.();
 for(const actor of shadowActors){
  const {object,position,yaw}=actor;
  if(position.distanceToSquared(object.position)<.0016&&Math.abs(yaw-object.rotation.y)<.10)continue;
  position.copy(object.position);actor.yaw=object.rotation.y;shadowRevision++;
 }
 const movingView=keys.size>0||now-lastLookInput<150;
 let next=null;
 for(const entry of interiorLights){
  const {object,room,practical}=entry;
  if(practical)object.castShadow=!roomVisibility||room.name===active;
  if(!object.castShadow||object.intensity===0||(roomVisibility&&!roomVisibility.has(room.name)))continue;
  if(!movingView&&(!object.shadow.map||(entry.revision!==shadowRevision&&now-entry.updated>320))){
   if(!next||entry.updated<next.updated)next=entry;
  }
 }
 if(next){next.object.shadow.needsUpdate=true;next.updated=now;next.revision=shadowRevision;}
}
function ensureCatCompanion(cat){
 if(!catCompanion){
  const button=document.createElement('button');button.type='button';button.hidden=true;
  button.setAttribute('aria-label','Посмотреть на кота');
  button.style.cssText='position:absolute;left:16px;top:72px;z-index:8;padding:0;border:1px solid #e8dfcf;border-radius:14px;background:transparent;color:#423a35;cursor:pointer;overflow:hidden;box-shadow:0 5px 20px #0002;font:12px inherit;';
  const label=document.createElement('span');label.textContent='Кот рядом ↗';
  label.style.cssText='position:absolute;bottom:0;left:0;right:0;padding:7px 3px;background:#f4eee4e8;';button.appendChild(label);
  for(const event of ['pointerdown','pointerup','pointermove'])button.addEventListener(event,e=>e.stopPropagation());
  button.addEventListener('click',()=>{settleLook(cat.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.25,0)));schedule();});
  host.appendChild(button);
  const view=new T.PerspectiveCamera(35,1,.03,15);view.layers.set(catCompanionLayer);
  cat.traverse(o=>o.layers.enable(catCompanionLayer));
  const fill=new T.HemisphereLight('#fff4df','#8d8279',2.2);fill.layers.set(catCompanionLayer);scene.add(fill);
  catCompanion={button,view,background:new T.Color('#e7dfd2'),lastCheck:0,visible:false,
   center:new T.Vector3(),rotation:new T.Quaternion(),viewport:new T.Vector4(),scissor:new T.Vector4()};
 }
 return catCompanion;
}

// A live second view keeps the same cat visible when the visitor looks away.
function drawCatCompanion(w,h){
 if(!lastData.walk||!model.userData.connected)return;
 const cat=experience?.debug().owner?.runtime.debug().cat;
 if(!cat)return;
 const c=ensureCatCompanion(cat);
 // The inexpensive bounding/ray check is throttled; the cat animation stays live.
 const now=performance.now();
 if(now-c.lastCheck>80||!c.lastCheck){c.lastCheck=now;c.visible=!window.ConnectedApartment.catVisible(T,cat,camera,model.userData.navigation);}
 c.button.hidden=!c.visible;if(!c.visible)return;
 const width=Math.min(144,Math.round(w*.28)),height=Math.min(148,Math.round(h*.36));
 c.button.style.width=width+'px';c.button.style.height=height+'px';
 renderCatCompanion(c,cat,16,h-72-height,width,height);
}

function renderCatCompanion(c,cat,x,y,width,height){
 const center=cat.getWorldPosition(c.center);center.y+=.24;
 c.view.position.set(.45,.35,-.85).applyQuaternion(cat.getWorldQuaternion(c.rotation)).add(center);
 c.view.lookAt(center);
 const aspect=width/height;
 if(c.view.aspect!==aspect){c.view.aspect=aspect;c.view.updateProjectionMatrix();}
 const background=scene.background,shadowAuto=renderer.shadowMap.autoUpdate;
 const viewport=renderer.getViewport(c.viewport),scissor=renderer.getScissor(c.scissor),scissorTest=renderer.getScissorTest();
 try{
  scene.background=c.background;renderer.shadowMap.autoUpdate=false;
  renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width,height);renderer.setScissorTest(true);
  renderer.render(scene,c.view);
 }finally{scene.background=background;renderer.shadowMap.autoUpdate=shadowAuto;renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);}
}
function draw(now=performance.now()){if(!host||!renderer)return;const w=viewportWidth,h=viewportHeight;if(!w||!h)return;const desiredRatio=Math.min(window.devicePixelRatio||1,lastData.walk?Math.min(pixelScale,Math.max(walkMinScale,Math.sqrt(walkPixelBudget/(w*h)))):1.75);if(renderer.getPixelRatio()!==desiredRatio)renderer.setPixelRatio(desiredRatio);if(renderer.domElement.width!==Math.floor(w*desiredRatio)||renderer.domElement.height!==Math.floor(h*desiredRatio))renderer.setSize(w,h,false);
 const aspect=w/h;
 const interiorFov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(51))/aspect));
 const fov=lastData.walk?(realisticProfile?T.MathUtils.clamp(interiorFov,44,60):65):39;
 if(aspect!==camera.aspect||fov!==camera.fov){camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();}
 if(lastData.walk&&walkPos){let rise=0;if(jumpStart){const t=(now-jumpStart)/800;if(t>=1)jumpStart=0;else rise=Math.sin(Math.PI*t)*(pose==='bed'?.28:.22);}camera.position.copy(walkPos);camera.position.y=(experience?.poseHeight(pose)??(pose==='sofa'?1.05:pose==='bed'?1.65:1.62))+rise;camera.lookAt(camera.position.x+Math.sin(walkYaw)*Math.cos(walkPitch),camera.position.y+Math.sin(walkPitch),camera.position.z-Math.cos(walkYaw)*Math.cos(walkPitch));}
 else {const fittedDistance=distance/Math.min(1,camera.aspect);camera.position.set(target.x+fittedDistance*Math.sin(phi)*Math.sin(theta),target.y+fittedDistance*Math.cos(phi),target.z+fittedDistance*Math.sin(phi)*Math.cos(theta));camera.lookAt(target);}let blend=1;if(poseTransition){if(!poseTransition.fitted){poseTransition.duration=Math.max(poseTransition.duration,poseTransition.from.distanceTo(camera.position)*1.875/1.6);poseTransition.fitted=true;}const t=Math.min(1,poseTransition.elapsed/poseTransition.duration);blend=t*t*t*(t*(t*6-15)+10);const destination=camera.position.clone(),rotation=camera.quaternion.clone();camera.position.lerpVectors(poseTransition.from,destination,blend);camera.quaternion.slerpQuaternions(poseTransition.rotation,rotation,blend);if(t===1)poseTransition=null;}camera.updateMatrixWorld();
 experience?.afterCamera(camera,pose,{blend,transition:!!poseTransition});
 roomVisibility?.apply(experience?.activeRoom?.());
 updateAreaLights();
 if(coat){
  const full=coat.geometry.attributes.position.count;
  const nearby=coat.getWorldPosition(coatPosition).distanceToSquared(camera.position)<1.25**2;
  coat.geometry.setDrawRange(0,nearby?full:Math.floor(full/36)*9);
 }
 refreshInteriorShadows(now);
 reflectionFrame++;const renderStart=performance.now();renderer.render(scene,camera);drawCatCompanion(w,h);if(qaLightStart){qaLightMs=performance.now()-qaLightStart;qaLightStart=0;}if(!sceneReady){sceneReady=true;callback('scene-ready');}qaRenderMs=performance.now()-renderStart;qaReadout(now);
}
function schedule(){if(!frame)frame=requestAnimationFrame(tick);}
function reset(){if(!model)return;if(lastData.walk){poseTransition=null;experience?.cancelMotion();setupWalking(true);schedule();return;}const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());target=bounds.getCenter(new T.Vector3());distance=Math.max(size.x,size.z,4)*1.55;theta=.7;phi=.8;schedule();}
function action(name){if(!lastData?.walk)return;if(name==='pause'){callback('pause');return;}if(paused)return;if(lastData.ufa&&(name==='bed'||name==='sofa'))name='lie-'+name;if(model.userData.connected&&name==='next-room'){callback('experience-state',{message:'Дверь открыта — пройдите через проём.'});return;}if(poseTransition&&!['stand','exit','next-room','light','mirror-curtain','divider','fridge'].includes(name))return;if(experience?.isBusy()&&['bed','sofa','jump'].includes(name))return;if(experience?.handles(name)){const result=experience.act(name,{pos:walkPos,pose,yaw:walkYaw});if(result?.camera){if(pose==='stand')standReturn={pos:walkPos.clone(),yaw:walkYaw,pitch:walkPitch};transitionPose();const c=result.camera;walkPos.set(c.x,c.y,c.z);walkYaw=c.yaw;walkPitch=c.pitch;pose=result.pose;keys.clear();jumpStart=0;}if(result?.stepTo)walkPos.copy(result.stepTo);if(result?.lookAt)settleLook(result.lookAt);if(result?.stand)action('stand');schedule();return;}if(['light','next-room','exit','mirror-curtain','divider'].includes(name)){callback(name);return;}if(name==='stand'){experience?.cancelMotion();transitionPose(1.05);pose='stand';if(standReturn&&canStand(standReturn.pos.x,standReturn.pos.z)){walkPos.copy(standReturn.pos);walkYaw=standReturn.yaw;walkPitch=standReturn.pitch;}else walkPos=findSpawn(walkBounds,obstacles);standReturn=null;jumpStart=0;schedule();return;}if(name==='bed'||name==='sofa'){const ob=obstacles.find(o=>o.key===name&&(!model.userData.connected||model.userData.roomGroups.find(r=>r.name===experience.activeRoom())?.getObjectById(o.object.id)));if(!ob)return;transitionPose(.9);walkPos=ob.box.getCenter(new T.Vector3());walkPos.z+=(name==='bed'?.15:-.12);pose=name;walkYaw=ob.object.userData.seatYaw??(name==='bed'?Math.PI:0);walkPitch=-.12;callback('pose',name);schedule();return;}if(name==='jump'&&['lie-bed','lie-sofa','bathe','sit-table','sit-bench'].includes(pose)){callback('experience-state',{message:'Сначала встаньте.'});return;}if(name==='jump'&&!reducedMotion){jumpStart=performance.now();schedule();}if(name==='jump'&&reducedMotion)callback('motion-reduced');}
function contextAction(){if(pose!=='stand'){action('stand');return;}const r=host.getBoundingClientRect();hit({clientX:r.left+r.width/2,clientY:r.top+r.height/2});}
function hit(e){const rect=host.getBoundingClientRect(),pointer=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),ray=new T.Raycaster();ray.setFromCamera(pointer,camera);ray.layers.mask=camera.layers.mask;if(roomVisibility)ray.layers.enable(window.ConnectedApartment.collisionLayer);const hits=ray.intersectObject(model,true);const picked=hits.find(h=>{const layer=h.object.userData.unbatchedLayer;if(layer!==undefined&&!(camera.layers.mask&layer))return false;let a=h.object;while(a){if(!a.visible||['body-connected-arm','door-gesture','held-cola','petting-hand','first-person-body'].includes(a.name))return false;a=a.parent;}return true;});if(!picked)return;const inReach=!lastData.walk||picked.distance<=1.6;for(let o=picked.object;o;o=o.parent){const name=o.userData.action;if(name){if(inReach||name==='fridge')action(name);return;}if(inReach&&['sofa','bed'].includes(o.userData.furniture)){action(o.userData.furniture);return;}}}
function mount(node,data,onAction){if(!node)return;callback=onAction||(()=>{});
 try{if(!T)throw Error('3D-библиотека не загрузилась');reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  if(!renderer){window.RectAreaLightUniformsLib?.init();renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;scene=new T.Scene();camera=new T.PerspectiveCamera(39,1,.035,200);target=new T.Vector3();}
  host=node;node.replaceChildren(renderer.domElement);renderer.domElement.setAttribute('aria-label',data.walk?'Прогулка по комнате: WASD или стрелки — движение, перетаскивание — взгляд, L — свет, пробел — прыжок, E — действие, Escape — пауза.':'3D-квартира: перетаскивайте для вращения, колесо для приближения.');renderer.domElement.tabIndex=0;
  observer?.disconnect();
  const resize=()=>{viewportWidth=node.clientWidth;viewportHeight=node.clientHeight;schedule();};
  observer=new ResizeObserver(resize);observer.observe(node);resize();abort?.abort();abort=new AbortController();const opts={signal:abort.signal};let pointers=new Map(),prevPinch=0,down=null;
  node.addEventListener('pointerdown',e=>{if(e.button>0)return;renderer.domElement.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});down={x:e.clientX,y:e.clientY};node.setPointerCapture(e.pointerId);},opts);
  node.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(lastData.walk){if(poseTransition)return;lastLookInput=performance.now();walkYaw+=(e.clientX-old.x)*.005;walkPitch=Math.max(-1.05,Math.min(1.05,walkPitch-(e.clientY-old.y)*.004));}else if(pointers.size===1){theta-=(e.clientX-old.x)*.009;phi=Math.max(.18,Math.min(1.4,phi+(e.clientY-old.y)*.007));}else{const p=[...pointers.values()],dist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(prevPinch)distance=Math.max(2,Math.min(70,distance*prevPinch/dist));prevPinch=dist;}schedule();},opts);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,e=>{if(name==='pointerup'&&lastData.walk&&down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)hit(e);pointers.delete(e.pointerId);prevPinch=0;down=null;},opts);
  node.addEventListener('wheel',e=>{if(lastData.walk)return;e.preventDefault();distance=Math.max(2,Math.min(70,distance*Math.exp(e.deltaY*.001)));schedule();},{...opts,passive:false});
  const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
  node.addEventListener('keydown',e=>{if(lastData.walk){if(paused&&e.code!=='Escape')return;if(keyMap[e.code]){e.preventDefault();keys.add(keyMap[e.code]);schedule();}else if(!e.repeat&&['Space','KeyL','Escape','Home','KeyE'].includes(e.code)){e.preventDefault();if(e.code==='Home')reset();else if(e.code==='KeyE')contextAction();else action(({Space:'jump',KeyL:'light',Escape:'pause'})[e.code]);}return;}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')reset();else if(['+','='].includes(e.key))distance=Math.max(2,distance*.9);else if(e.key==='-')distance=Math.min(70,distance*1.1);else if(e.key==='ArrowLeft')theta-=.1;else if(e.key==='ArrowRight')theta+=.1;else phi=Math.max(.18,Math.min(1.4,phi+(e.key==='ArrowUp'?-.1:.1)));schedule();}},opts);
  window.addEventListener('obita-textures-ready',schedule,opts);window.addEventListener('obita-texture-error',()=>callback('texture-error'),opts);
  window.addEventListener('keyup',e=>{if(keyMap[e.code])keys.delete(keyMap[e.code]);},opts);window.addEventListener('blur',()=>keys.clear(),opts);document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();lastTime=0;}else schedule();},opts);renderer.domElement.addEventListener('blur',()=>keys.clear(),opts);
  update(data);if(data.walk)renderer.domElement.focus({preventScroll:true});
 }catch(e){node.textContent='3D не удалось запустить. Нужен браузер с поддержкой WebGL. Можно продолжить в режиме «Схема» или открыть «Образы».';node.classList.add('three-error');callback('scene-error');console.error(e);}
}
let modelSignature='';
function setLighting(mode){
 if(!host||!realisticProfile||!model)return false;
 if(lastData.light===mode)return true;
 if(qaEnabled)qaLightStart=performance.now();
 for(const room of model.children)window.InteriorSurfaces?.setLighting(room,mode);
 experience?.refreshLighting?.();
 lastData={...lastData,light:mode};
 applyInteriorLighting(mode);
 lightRevision++;
 if(walkWarmup)queueWalkPreparation();
 schedule();
 return true;
}
function update(data){
 if(!scene)return;
 const signature=JSON.stringify({...data,focus:data.connected?'':data.focus,light:data.ufa&&data.walk?'':data.light});
 if(model&&signature===modelSignature){
  if(lastData.light!==data.light)setLighting(data.light);
  lastData=data;
  if(sceneReady)callback('scene-ready');
  schedule();
  return;
 }
 sceneReady=false;lastData=data;disposeModel();for(const o of [...scene.children]){scene.remove(o);o.dispose?.();o.shadow?.map?.dispose();}model=buildModel(data);if(data.ufa)window.ApartmentLayout?.apply(T,model);scene.add(model);
 experience=model.userData.connected
  ?window.ConnectedApartment.experience(T,model,data,callback,reducedMotion)
  :window.ObitaExperience?.create(T,model,data,callback,reducedMotion)||null;
 if(data.ufa)window.ApartmentLayout?.apply(T,model);
 lightScene(data);
 prepareWalkRendering();
 if(roomVisibility)queueWalkPreparation();
 const key=String(data.ufa)+'|'+String(data.walk)+'|'+(model.userData.connected?'whole-apartment':data.focus)+'|'+data.rooms.map(r=>r.id).join(',');if(key!==focusKey)poseTransition=null;if(data.walk)setupWalking(key!==focusKey);else if(key!==focusKey)reset();focusKey=key;modelSignature=signature;schedule();}
function applyInteriorLighting(mode){
 const day=mode==='day',off=mode==='off';
 renderer.toneMappingExposure=day?1.04:off?1.08:1.14;
 scene.environment=bedroomEnvironment(mode);
 if(interiorFill)interiorFill.intensity=day?.24:.13;
 for(const material of interiorMaterials){
  const fill=material.metalness>.5?(day?.85:off?.12:.72):(day?.32:off?.10:.32);
  material.envMapIntensity=(material.userData.envMultiplier??1)*fill;
 }
}
function lightScene(data){
 const day=data.light==='day',off=data.light==='off';
 realisticProfile=data.ufa&&data.walk;
 scene.background=new T.Color(data.walk?'#d9dbe6':day?'#e5e8e5':'#303b42');
 renderer.toneMappingExposure=1.1;
 scene.environment=null;
 interiorFill=null;
 interiorMaterials=[];
 if(realisticProfile){
  if(!model.children.some(room=>room.userData.realisticBedroom)){
   interiorFill=new T.HemisphereLight('#e5e4dc','#87705d');
   scene.add(interiorFill);
  }
  const materials=new Set();
  model.traverse(o=>{
   if(!o.material||o.isReflector)return;
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    if(material.isMeshStandardMaterial)materials.add(material);
   }
  });
  interiorMaterials=[...materials];
  for(const material of interiorMaterials){
   if(material.aoMap){
    // The baked occlusion carries the small shadows that disappear in the indirect fill.
    material.aoMapIntensity=Math.min(.75,material.aoMapIntensity*2.5);
   }
  }
  applyInteriorLighting(data.light);
  return;
 }

 scene.add(new T.HemisphereLight(day?'#fffbef':'#bdc9ef','#82705b',day?2.3:off?.16:.75));
 const sun=new T.DirectionalLight('#fff0d8',day?3:off?.12:.35);
 sun.position.set(-4,10,6);
 sun.castShadow=!data.walk;
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15});
 sun.shadow.bias=-.002;
 scene.add(sun);
 if(data.walk&&day){
  const room=model.children[0];
  const daylight=new T.PointLight('#e5f6ff',3.5,12,1.5);
  daylight.position.set(room?.position.x||0,2,room?.position.z||0);
  scene.add(daylight);
 }
}
function detach(){observer?.disconnect();abort?.abort();host=null;keys.clear();jumpStart=0;lastTime=0;frameBudget=drawBudget=budgetSamples=0;pixelScale=walkMaxScale;if(frame){cancelAnimationFrame(frame);frame=0;}}
function zoom(f){distance=Math.max(2,Math.min(70,distance*f));schedule();}
function setPaused(value){paused=!!value;keys.clear();lastTime=performance.now();schedule();}
function move(direction,pressed){if(paused)return;if(!['forward','back','left','right'].includes(direction))return;pressed?keys.add(direction):keys.delete(direction);schedule();}
function snapshot(){if(!renderer||!host)return null;draw();return renderer.domElement.toDataURL('image/png');}
window.Svoya3D={mount,update,detach,reset,zoom,buildModel,profiles,move,action,snapshot,findSpawn,setPaused,setLighting};
})();
