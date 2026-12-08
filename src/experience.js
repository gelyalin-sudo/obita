/* Local embodied interactions. Authored geometry; no remote requests. */
(function(){'use strict';
const state={windowOpen:false,curtainsClosed:false,fridgeOpen:false,cola:'shelf',colaOpen:false,colaRemaining:1,storageOpen:false,drawerOpen:false,water:0,tap:false,draining:false,catFollowing:true,catRoom:'space-ufa-0',catPosition:null,catYaw:0,catGoal:null,catMotion:null,catJump:null,sound:false};
let audioContext,handMotion=null,bodyBlendState={room:null,alpha:0};
const fridgeMotion={progress:0,target:0,delay:0};
function tone(kind){if(!state.sound)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audioContext??=new A();audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;o.type=kind==='pet'?'sine':'triangle';o.frequency.setValueAtTime(kind==='pet'?45:kind==='drink'?220:620,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(kind==='pet'?.08:.018,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+(kind==='pet'?1.2:.3));o.connect(g);g.connect(audioContext.destination);o.start(t);o.stop(t+1.3);}catch{}}
function snapshot(){return {...state,fridgeTargetOpen:fridgeMotion.target===1,interaction:handMotion?.kind||null,catPosition:state.catPosition?{...state.catPosition}:null};}
function create(T,model,data,callback,reduced=false){
 if(!data.ufa||!data.walk||!model.children[0])return null;
 const room=model.children[0],info=data.rooms.find(r=>r.id===data.focus),type=info?.type||'living',bounds=room.userData.bounds,w=bounds.maxX-bounds.minX+(type==='living'?.34:.32),d=bounds.maxZ-bounds.minZ+(type==='living'?.34:.32),L=-w/2,R=w/2,B=-d/2,F=d/2;
 if(!data.connected&&handMotion&&handMotion.room!==room.name)handMotion=null;
 const soft=window.SoftFurnishings?.make(T);const root=new T.Group();root.name='life-interactions';room.add(root);const characterFactory=window.ObitaCharacters?.make(T);let detailedBody=null,detailedCat=null;
 const mat=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const white=mat('#eee8dc'),silver=mat('#bcc2c5',.23,.75),skin=mat('#cfa78d',.83),cloth=mat('#bbb5a4',.95),fur=mat('#a7a198',.95),yellow=mat('#f4c845',.38),red=mat('#a72b39',.4);
 function mesh(parent,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const box=(p,x,y,z,a,b,c,m)=>mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z);
 function rounded(p,x,y,z,a,b,c,m,r=.012){if(!soft)return box(p,x,y,z,a,b,c,m);const g=soft.upholstery(a,b,c,m,r);g.position.set(x,y,z);p.add(g);return g;}
 function pipeDetail(p,points,r,m){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));return mesh(p,new T.TubeGeometry(curve,24,r,10,false),m);}
 function waterSurface(a,b){const shape=new T.Shape();for(let i=0;i<=96;i++){const t=i/96*Math.PI*2,x=Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),1/3)*a/2,y=Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),1/3)*b/2;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();return new T.ShapeGeometry(shape,24);}
 function ell(p,x,y,z,a,b,c,m){const o=mesh(p,new T.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(a,b,c);return o;}
 const cyl=(p,x,y,z,r,h,m)=>mesh(p,new T.CylinderGeometry(r,r,h,24),m,x,y,z);
 function group(name,parent=root){const g=new T.Group();g.name=name;parent.add(g);return g;}
 function label(text,bg){if(typeof document==='undefined'||!document.createElement)return null;const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');if(!x?.fillText)return null;x.fillStyle=bg;x.fillRect(0,0,256,128);x.fillStyle='#fff8e8';x.font='italic bold 58px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,65);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;}
 const colaLabel=label('Cola','#a72b39');
 function can(parent,x,y,z){const g=group('cola-can',parent);g.position.set(x,y,z);const m=red.clone();m.map=colaLabel;cyl(g,0,0,0,.033,.118,m);cyl(g,0,.061,0,.032,.005,silver);cyl(g,0,-.061,0,.032,.005,silver);const tab=group('pull-tab',g);tab.position.set(0,.065,-.007);ell(tab,0,0,0,.012,.002,.007,silver);const mouth=ell(g,0,.064,-.017,.012,.001,.008,mat('#242728',.8));mouth.name='can-opening';g.userData.setOpened=v=>{tab.rotation.x=-v*1.1;mouth.visible=v>.55;};g.userData.setOpened(state.colaOpen?1:0);return g;}
 function hand(parent,grip=false){if(characterFactory)return characterFactory.hand(parent,grip);const h=group('hand',parent);ell(h,0,0,0,.039,.023,.066,skin);for(let i=0;i<4;i++){const f=cyl(h,-.026+i*.017,0,-.075,.008,.065,skin);f.rotation.x=Math.PI/2;}const thumb=ell(h,.045,0,-.015,.013,.018,.035,skin);thumb.rotation.y=-.55;const forearm=cyl(h,0,0,.16,.035,.24,cloth);forearm.rotation.x=Math.PI/2;return h;}
 let lastViewer=null,restViewer=null,tableCan=null;let lastView=null,lastDelta=0,bodyAlpha=bodyBlendState.room===room.name?bodyBlendState.alpha:0;const bodyMaterialClones=new Map();const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*t*(t*(t*6-15)+10);};
 let bubbles=[];
 let windowHinge,curtains=[],fridgeDoor,fridgeLight,stockCola,water,stream,duck,duckBase,avatar,cat,catLegs=[],catHead,catTail,catBody,petHand;
 let winT=state.windowOpen?1:0,curtainT=state.curtainsClosed?1:0,fridgeT=fridgeMotion.progress,petUntil=0,drinkUntil=0,duckUntil=0,jump=null,clock=0,lastProgress=-1,dead=false,bodyPose='stand',route=[],routeAt=0,repath=0,catSpeed=state.catMotion?.speed||0,lastCatGoal=null;
 const fridgeAngle=1.35,fridgeHandle=new T.Vector3(-.08,1.24,-.60);
 const daylight=[];
 if(type==='living')room.traverse(light=>{
  if(light.isDirectionalLight||light.isRectAreaLight&&light.position.z<B+.3||light.isHemisphereLight)daylight.push({light,power:light.intensity});
 });
 function shadeDaylight(){for(const {light,power} of daylight)light.intensity=power*(1-curtainT*.72);}
 function refreshLighting(){
  for(const entry of daylight)entry.power=entry.light.intensity;
  shadeDaylight();
 }
 if(type==='living'&&room.userData.realisticBedroom){
  windowHinge=group('opening-window');windowHinge.position.set(-1.18,1.645,B+.045);windowHinge.userData.action='window';
  for(const xx of [0,.76])box(windowHinge,xx,0,0,.035,1.50,.055,white);for(const yy of [-.75,.75])box(windowHinge,.38,yy,0,.79,.035,.055,white);
  const glass=new T.MeshPhysicalMaterial({color:'#d9e6e8',transparent:true,opacity:.13,roughness:.07,metalness:0,depthWrite:false});const pane=box(windowHinge,.38,0,0,.72,1.44,.012,glass);pane.castShadow=false;box(windowHinge,.70,-.04,.045,.02,.14,.025,silver);
  curtains=['window-curtain-left','window-curtain-right'].map(n=>room.getObjectByName(n)).filter(Boolean);
 }
 if(type==='kitchen'&&room.getObjectByName('kitchen')){
  const x=R-.31,z=F-.40,fridge=group('fridge-body');fridge.userData.furniture='fridge-body';fridge.userData.action='fridge';
  box(fridge,x+.28,1.05,z,.06,2.1,.70,white);for(const zz of [z-.33,z+.33])box(fridge,x,1.05,zz,.60,2.1,.04,white);for(const yy of [.035,2.065])box(fridge,x,yy,z,.6,.07,.70,white);
  const liner=mat('#e9f0eb',.32);box(fridge,x+.24,1.05,z,.018,1.96,.60,liner);
  for(const yy of [.22,.62,1.02,1.42,1.82]){box(fridge,x,yy,z,.55,.022,.61,liner);box(fridge,x-.28,yy,z,.015,.03,.61,silver);}
  for(let shelf=0;shelf<4;shelf++)for(let col=0;col<3;col++){
   const yy=.25+shelf*.4,zz=z-.20+col*.20;
   if(shelf===0){box(fridge,x-.03,yy+.09,zz,.24,.17,.16,mat(['#cc895a','#d9c38e','#b7b98a'][col]));}
   if(shelf===1){for(let i=0;i<2;i++)ell(fridge,x-.12+i*.16,yy+.07,zz,.065,.065,.065,mat(col===0?'#ba3831':col===1?'#83a253':'#ddb856'));}
   if(shelf===2){const jar=mat(['#faf0d5','#d48f56','#789e82'][col],.3);cyl(fridge,x-.04,yy+.10,zz,.058,.18,jar);cyl(fridge,x-.04,yy+.20,zz,.06,.025,silver);}
   if(shelf===3){const bottle=cyl(fridge,x-.02,yy+.13,zz,.045,.23,mat(col===0?'#eae7cf':col===1?'#ce9757':'#5d8058',.3));cyl(fridge,x-.02,yy+.26,zz,.022,.04,white);}
  }
  stockCola=can(fridge,x-.20,1.115,z-.15);stockCola.userData.action='take-cola';stockCola.visible=state.cola==='shelf';
  fridgeDoor=group('fridge-door');fridgeDoor.position.set(x-.325,0,z+.34);fridgeDoor.userData.action='fridge';fridgeDoor.userData.furniture='fridge-door';fridgeDoor.userData.dynamicCollision=true;
  rounded(fridgeDoor,0,1.05,-.34,.07,2.10,.70,white,.017);for(const zz of [-.652,-.028])box(fridgeDoor,.038,1.05,zz,.007,1.98,.012,mat('#a9aaa2'));for(const yy of [.06,2.04])box(fridgeDoor,.038,yy,-.34,.007,.012,.63,mat('#a9aaa2'));pipeDetail(fridgeDoor,[[-.045,1.06,-.60],[-.085,1.09,-.60],[-.085,1.46,-.60],[-.045,1.49,-.60]],.012,silver);box(fridgeDoor,-.036,.64,-.34,.003,.006,.66,mat('#8b8d87'));
  for(const yy of [.35,.85,1.4]){rounded(fridgeDoor,.075,yy,-.34,.13,.025,.57,liner,.006);const bin=new T.MeshPhysicalMaterial({color:'#dbe6df',transparent:true,opacity:.42,roughness:.2,depthWrite:false});rounded(fridgeDoor,.137,yy+.045,-.34,.012,.09,.57,bin,.004);for(const zz of [-.615,-.065])rounded(fridgeDoor,.075,yy+.045,zz,.13,.09,.014,bin,.004);for(let i=0;i<3;i++)cyl(fridgeDoor,.085,yy+.12,-.54+i*.18,.035,.18,mat(['#d7a779','#b7c794','#ebd6b5'][i]));}
  fridgeDoor.rotation.y=fridgeT*fridgeAngle;
  room.updateWorldMatrix(true,false);
  const worldToRoom=room.matrixWorld.clone().invert(),localPoint=new T.Vector3();
  fridgeDoor.userData.blocksWalk=(x,z,r)=>{
   localPoint.set(x,0,z).applyMatrix4(worldToRoom);
   // Keep the swing clear for the cat during opening and while the door is open.
   const swingTarget=fridgeMotion.target>fridgeT?1:fridgeT>0?0:null;
   if(r>=(data.navigation?.catRadius??.18)&&swingTarget!==null&&Math.hypot(localPoint.x-fridgeDoor.position.x,localPoint.z-fridgeDoor.position.z)<.71+r+.025)
    return fridgeSweep(localPoint,r+.025,fridgeT,swingTarget);
   return fridgeCollision(localPoint,r,fridgeT);
  };
  fridgeLight=new T.PointLight('#e4f5ff',fridgeT*.7,2.3,2);fridgeLight.position.set(x-.10,1.90,z);root.add(fridgeLight);
 }
 if(type==='bath'&&room.getObjectByName('tub')){
  const z=B+.39;water=mesh(root,waterSurface(w-.40,.47),new T.MeshPhysicalMaterial({color:'#8fbbc0',transparent:true,opacity:.7,roughness:.1,metalness:.1,clearcoat:1,side:T.DoubleSide}),0,.15,z);water.rotation.x=-Math.PI/2;water.name='bath-water';water.userData.action='bathe';
  for(let i=0;i<18;i++){const bubble=ell(root,Math.sin(i*2.4)*(w/2-.27),.5,z+Math.cos(i*2.4)*.18,.025+(i%3)*.009,.014,.025,mat('#e6ede4',.3));bubble.name='bath-foam';bubbles.push(bubble);}
  const faucet=group('bath-tap');faucet.userData.action='tap';rounded(faucet,R-.14,.76,z-.08,.07,.055,.15,silver,.018);pipeDetail(faucet,[[R-.14,.76,z-.08],[R-.24,.76,z-.08],[R-.31,.745,z-.08],[R-.31,.72,z-.08]],.016,silver);cyl(faucet,R-.31,.714,z-.08,.019,.012,silver);rounded(faucet,R-.14,.804,z-.08,.06,.014,.025,silver,.006);
  stream=cyl(root,R-.31,.45,z-.08,.009,.53,new T.MeshPhysicalMaterial({color:'#b4e1e7',transparent:true,opacity:.6,roughness:.1}));stream.name='water-stream';
  duck=group('rubber-duck');duck.userData.action='duck';duckBase={x:-.08,z:z+.10};ell(duck,0,.025,0,.075,.053,.085,yellow);ell(duck,0,.095,-.045,.046,.047,.045,yellow);box(duck,0,.083,-.097,.047,.018,.038,mat('#e98a36',.4));for(const xx of [-.027,.027])ell(duck,xx,.107,-.077,.006,.007,.004,mat('#202527'));ell(duck,.04,.04,.01,.018,.035,.051,yellow);ell(duck,-.04,.04,.01,.018,.035,.051,yellow);duck.position.set(duckBase.x,.20,duckBase.z);
 }
 // Lower body has physical placement on the support, independent of the camera's gaze.
 let bodyClothes=[],hips;
 if(characterFactory){detailedBody=characterFactory.lowerBody(root);avatar=detailedBody.group;}else{
 avatar=group('first-person-body');avatar.visible=false;bodyClothes=[];
 for(const sign of [-1,1]){const thigh=ell(avatar,sign*.10,-.19,-.52,.085,.085,.27,cloth);const shin=ell(avatar,sign*.10,-.19,-.96,.06,.065,.23,cloth);const foot=ell(avatar,sign*.10,-.16,-1.20,.055,.065,.10,skin);foot.rotation.x=-.35;bodyClothes.push(thigh,shin);}
 hips=ell(avatar,0,-.19,-.25,.18,.085,.18,cloth);
 }
 if(type==='kitchen'&&room.getObjectByName('table')){tableCan=can(root,L+.40,.845,-.12);tableCan.userData.action='pick-cola';tableCan.visible=state.cola==='table';room.getObjectByName('table').userData.action='sit-table';}if(type==='hall'&&room.getObjectByName('bench'))room.getObjectByName('bench').userData.action='sit-bench';
 const held=group('held-cola');held.visible=false;const heldCan=can(held,0,0,0);const holdingHand=hand(held,true);if(characterFactory){holdingHand.position.set(0,0,0);}else{holdingHand.position.set(.02,-.025,.04);holdingHand.rotation.x=.5;}
 petHand=hand(root);petHand.scale.x=-1;petHand.name='petting-hand';petHand.visible=false;const holdingArm=characterFactory?.arm(root),pettingArm=characterFactory?.arm(root);
 for(const actor of [held,petHand,holdingArm?.group,pettingArm?.group])if(actor)actor.userData.firstPerson=true;
 function makeCat(){if(characterFactory){detailedCat=characterFactory.cat(root);catBody=detailedCat.body;catHead=detailedCat.head;catTail=detailedCat.tail;catLegs=detailedCat.legs;return detailedCat.group;}const g=group('cat');g.userData.action='pet-cat';catBody=ell(g,0,.20,0,.145,.16,.25,fur);catHead=group('cat-head',g);catHead.position.set(0,.32,-.23);ell(catHead,0,0,0,.105,.095,.095,fur);const earMat=mat('#b88e89');for(const sign of [-1,1]){const ear=mesh(catHead,new T.ConeGeometry(.045,.11,3),fur,sign*.067,.095,-.005);ear.rotation.z=sign*-.2;const inner=mesh(catHead,new T.ConeGeometry(.025,.07,3),earMat,sign*.067,.095,-.021);inner.rotation.z=sign*-.2;ell(catHead,sign*.041,.014,-.083,.018,.021,.009,mat('#a6b583'));ell(catHead,sign*.041,.014,-.092,.004,.015,.003,mat('#282e27'));ell(catHead,sign*.025,-.03,-.085,.03,.025,.025,white);for(let i=0;i<3;i++){const pts=[new T.Vector3(sign*.025,-.025,-.105),new T.Vector3(sign*.16,-.02+i*.012,-.11)];const geo=new T.BufferGeometry().setFromPoints(pts);catHead.add(new T.Line(geo,new T.LineBasicMaterial({color:'#e4dfd6'})));}}ell(catHead,0,-.022,-.113,.012,.008,.008,mat('#b37f80'));for(const xx of [-.085,.085])for(const zz of [-.15,.17]){const leg=group('cat-leg',g);leg.position.set(xx,.17,zz);ell(leg,0,-.07,0,.038,.095,.042,fur);ell(leg,0,-.14,-.025,.046,.027,.055,white);catLegs.push(leg);}catTail=group('cat-tail',g);catTail.position.set(0,.22,.20);const curve=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.13,.03,.16),new T.Vector3(.21,.14,.22),new T.Vector3(.19,.23,.16)]);mesh(catTail,new T.TubeGeometry(curve,24,.026,8,false),fur);const collar=mesh(g,new T.TorusGeometry(.095,.012,8,24),mat('#61785e'),0,.29,-.19);collar.rotation.x=Math.PI/2;ell(g,0,.22,-.23,.018,.02,.008,silver);return g;}
 const greetVisitor=!state.catPosition&&type==='living';
 const catHere=data.connected?data.catOwner:state.catFollowing||state.catRoom===room.name;
 if(catHere){cat=makeCat();if(data.connected&&state.catPosition){cat.position.copy(state.catPosition);}else if(state.catFollowing){if(state.catRoom===room.name&&state.catPosition)cat.position.copy(state.catPosition);else{const spawn=room.userData.preferredSpawn;cat.position.set(spawn?.x||0,.02,(spawn?.z||0)-.35);}state.catRoom=room.name;}else if(state.catPosition)cat.position.copy(state.catPosition);else cat.position.set(-.65,.73,B+1.14);cat.rotation.y=state.catYaw||0;detailedCat?.restore?.(state.catMotion);if(state.catJump)jump={from:new T.Vector3().copy(state.catJump.from),to:new T.Vector3().copy(state.catJump.to),start:clock-state.catJump.elapsed,up:state.catJump.up};}
 function obstacleBoxes(skip){model.updateMatrixWorld(true);const out=[];room.traverse(o=>{if(o!==skip&&o.userData.furniture&&!['rug','divider','mirror'].includes(o.userData.furniture))out.push(new T.Box3().setFromObject(o));});return out;}
 function free(x,z,blocks,radius=.19){return x>bounds.minX+.03&&x<bounds.maxX-.03&&z>bounds.minZ+.03&&z<bounds.maxZ-.03&&!blocks.some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius);}
 function fridgeCollision(point,radius,progress){
  const angle=progress*fridgeAngle,c=Math.cos(angle),s=Math.sin(angle);
  const dx=point.x-fridgeDoor.position.x,dz=point.z-fridgeDoor.position.z;
  const x=c*dx-s*dz,z=s*dx+c*dz;
  const overlaps=(x0,x1,z0,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))<radius;
  return overlaps(-.036,.044,-.69,.01)||overlaps(.044,.146,-.63,-.05)||overlaps(-.10,-.036,-.618,-.582);
 }
 function fridgeSweep(point,radius,from,to){
  for(let i=0;i<=24;i++)if(fridgeCollision(point,radius,from+(to-from)*i/24))return true;
  return false;
 }
 function fridgeStandingSpot(from,to){
  if(!fridgeSweep(from,.13,fridgeT,to))return null;
  const nav=data.navigation,blocks=nav?null:obstacleBoxes(fridgeDoor);
  const candidate=from.clone(),pathPoint=from.clone(),world=new T.Vector3();
  for(let radius=.08;radius<=.801;radius+=.04){
   for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    candidate.set(from.x+Math.cos(angle)*radius,from.y,from.z+Math.sin(angle)*radius);
    if(fridgeSweep(candidate,.15,fridgeT,to))continue;
    const steps=Math.ceil(radius/.035);
    let clear=true;
    for(let step=1;step<=steps&&clear;step++){
     pathPoint.lerpVectors(from,candidate,step/steps);
     if(nav){room.localToWorld(world.copy(pathPoint));clear=nav.roomAt(world.x,world.z)===room.name&&nav.free(world.x,world.z,.13);}
     else clear=free(pathPoint.x,pathPoint.z,blocks,.13)&&!fridgeCollision(pathPoint,.13,fridgeT);
    }
    if(clear)return candidate;
   }
  }
  return null;
 }
 function toggleFridge(viewer){
  if(!fridgeDoor)return{};
  const target=fridgeMotion.target===1?0:1;
  const stepTo=viewer.pose==='stand'?fridgeStandingSpot(viewer.pos,target):null;
  fridgeMotion.target=target;
  fridgeMotion.delay=stepTo&&!reduced?.25:0;
  tone('click');
  emit(target?'Открываем холодильник.':'Закрываем холодильник.');
  return {lookAt:room.worldToLocal(fridgeDoor.localToWorld(fridgeHandle.clone())),stepTo};
 }
 function moveFridge(dt){
  const target=fridgeMotion.target;
  if(!fridgeDoor||fridgeT===target)return false;
  if(!target&&handMotion&&['take','return'].includes(handMotion.kind))return true;
  if(fridgeMotion.delay>0){fridgeMotion.delay=Math.max(0,fridgeMotion.delay-dt);return true;}
  fridgeT=fridgeMotion.progress=ease(fridgeT,target,dt);
  fridgeDoor.rotation.y=fridgeT*fridgeAngle;
  fridgeLight.intensity=fridgeT*.7;
  if(fridgeT!==target)return true;
  state.fridgeOpen=fridgeT===1;
  emit(state.fridgeOpen?'Холодильник открыт.':'Холодильник закрыт.');
  return false;
 }
 function pathTo(from,to){if(data.connected&&data.navigation)return data.navigation.path(from,to);const blocks=obstacleBoxes(),step=.16,nx=Math.floor((bounds.maxX-bounds.minX)/step)+1,nz=Math.floor((bounds.maxZ-bounds.minZ)/step)+1,nodes=[];for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=bounds.minX+ix*step,z=bounds.minZ+iz*step;nodes.push({x,z,ok:free(x,z,blocks),ix,iz});}let start=-1,end=-1,ds=Infinity,de=Infinity;nodes.forEach((n,i)=>{if(!n.ok)return;const a=Math.hypot(n.x-from.x,n.z-from.z),b=Math.hypot(n.x-to.x,n.z-to.z);if(a<ds){ds=a;start=i;}if(b<de){de=b;end=i;}});if(start<0||end<0)return[];const queue=[start],prev=new Map([[start,-1]]);for(let q=0;q<queue.length;q++){const i=queue[q],n=nodes[i];if(i===end)break;for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=n.ix+dx,zz=n.iz+dz,j=zz*nx+xx;if(xx<0||zz<0||xx>=nx||zz>=nz||!nodes[j].ok||prev.has(j))continue;prev.set(j,i);queue.push(j);}}if(!prev.has(end))return[];const result=[];for(let i=end;i>=0;i=prev.get(i))result.push({x:nodes[i].x,z:nodes[i].z});return result.reverse();}
 function emit(message){callback('experience-state',{...snapshot(),message});}
 function feetPose(name){if(name.startsWith('sit-'))return null;detailedBody?.setSeated?.(false);const b=room.getObjectByName(name==='lie-bed'?'bed':name==='lie-sofa'?'sofa':'tub');if(!b)return null;let x,y,z,yaw;
  if(name==='lie-bed'){x=L+.53;y=1.08;z=B+1.30;yaw=Math.PI/2;}
  else if(name==='lie-sofa'){x=L+.65;y=.96;z=1.65;yaw=0;}
  else {x=L+.35;y=.76;z=B+.39;yaw=Math.PI/2;}
  avatar.position.set(x,y,z);avatar.rotation.y=-yaw;avatar.visible=true;if(detailedBody)detailedBody.setBath(name==='bathe');else{for(const part of bodyClothes)part.material=name==='bathe'?skin:cloth;hips.visible=name!=='bathe';}bodyPose=name;return {pose:name,camera:{x,y,z,yaw,pitch:-.22}};
 }
 function cameraPoint(x,y,z,view=lastView){return view?new T.Vector3(x,y,z).applyQuaternion(view.q).add(view.p):new T.Vector3(x,1.62+y,z);}
 function startHand(kind,viewer){if(handMotion)return false;const durations={take:1.65,return:1.55,drink:2.1,pet:3.2,open:1.7,place:1.5,pick:1.5};const q=lastView?.q.clone()||new T.Quaternion(),p=lastView?.p.clone()||new T.Vector3(viewer.pos.x,1.62,viewer.pos.z);if(!lastView)lastView={p,q};const target=['place','pick'].includes(kind)?tableCan:stockCola;const shelf=target?room.worldToLocal(target.getWorldPosition(new T.Vector3())):null;handMotion={kind,room:room.name,elapsed:0,duration:reduced?0:durations[kind],from:['take','pick'].includes(kind)?cameraPoint(.26,-.68,-.12):kind==='pet'?cameraPoint(-.27,-.68,-.12):held.position.clone(),rotation:q,shelf:shelf?.clone(),gripped:!['take','pick'].includes(kind)};if(reduced)advanceHand(0);return true;}
 function touchControl(key,value,target,viewer){if(Math.hypot(target.x-viewer.pos.x,target.z-viewer.pos.z)>1.15){emit('Подойдите ближе к ручке.');return false;}handMotion={kind:'touch',room:room.name,elapsed:0,duration:reduced?0:1.55,from:cameraPoint(-.27,-.68,-.12),rotation:lastView?.q.clone()||new T.Quaternion(),target:target.clone(),key,value};if(reduced)advanceHand(0);return true;}
 function advanceHand(dt){if(!handMotion)return;const m=handMotion;m.elapsed=Math.min(m.duration,m.elapsed+dt);const t=m.duration?m.elapsed/m.duration:1;
  if(['take','pick'].includes(m.kind)&&t>=.46&&!m.gripped){m.gripped=true;state.cola='held';if(stockCola)stockCola.visible=false;if(tableCan)tableCan.visible=false;emit('Взяли банку. Подносим ближе.');}
  if(['return','place'].includes(m.kind)&&t>=.64&&m.gripped){m.gripped=false;state.cola=m.kind==='place'?'table':'shelf';if(stockCola)stockCola.visible=state.cola==='shelf';if(tableCan)tableCan.visible=state.cola==='table';emit(m.kind==='place'?'Банка на столе. Убираем руку.':'Банка на полке. Убираем руку.');}
  if(m.kind==='touch'&&t>=.42&&!m.committed){m.committed=true;state[m.key]=m.value;}if(m.kind==='open'&&t>=.54&&!m.committed){m.committed=true;state.colaOpen=true;tone('open');emit('Банка открыта.');}if(m.kind==='drink'&&t>=.58&&!m.committed){m.committed=true;state.colaRemaining=Math.max(0,state.colaRemaining-.25);}
  if(m.kind==='pet')petUntil=clock+.12;
  if(t===1){const kind=m.kind;handMotion=null;petUntil=0;if(kind==='take'&&!state.colaOpen){startHand('open',lastViewer);emit('Поднимаем язычок и открываем банку.');return;}emit(kind==='pet'?'Кот поглажен.':kind==='take'?'Банка в руке.':kind==='return'?'Банка возвращена.':kind==='drink'?'Глоток сделан.':'Действие завершено.');}
 }
 function cancelMotion(){if(!handMotion)return;const old=handMotion;handMotion={kind:['pet','touch','open'].includes(old.kind)?'cancel-pet':'cancel',room:room.name,elapsed:0,duration:reduced?0:.5,from:(['pet','touch','open'].includes(old.kind)?petHand:held).position.clone(),rotation:(['pet','touch','open'].includes(old.kind)?petHand:held).quaternion.clone(),gripped:state.cola==='held'};if(reduced)advanceHand(0);}
 const handles=new Set(['lie-bed','lie-sofa','window','window-curtains','fridge','take-cola','return-cola','drink-cola','open-cola','place-cola','pick-cola','sit-table','sit-bench','storage','drawer','tap','drain','bathe','duck','pet-cat','cat-follow','cat-bed','sound']);
 function act(name,viewer){if(!handles.has(name))return null;if(name==='fridge')return toggleFridge(viewer);if(handMotion&&!['sound'].includes(name)){emit('Заканчиваем текущий жест.');return{};}if(state.cola==='held'&&['pet-cat','window','window-curtains','storage','drawer','tap','bathe'].includes(name)){emit('Сначала поставьте банку на стол или верните в холодильник.');return{};}tone(name==='pet-cat'?'pet':name==='drink-cola'?'drink':'click');
  if(name==='sit-table'||name==='sit-bench'){const support=room.getObjectByName(name==='sit-table'?'table':'bench');if(!support){emit('Место для сидения недоступно.');return{};}const b=new T.Box3().setFromObject(support),center=room.worldToLocal(b.getCenter(new T.Vector3()));const x=name==='sit-table'?L+.40:center.x,z=name==='sit-table'?.50:center.z,yaw=name==='sit-table'?0:-Math.PI/2;if(Math.hypot(viewer.pos.x-x,viewer.pos.z-z)>1.25){emit('Подойдите ближе к сиденью.');return{};}avatar.position.set(x,.66,z);avatar.rotation.y=-yaw;detailedBody?.setSeated?.(true);detailedBody?.setBath(false);bodyPose=name;emit('Вы сидите. Осмотритесь; «Встать» вернёт вас в проход.');return {pose:name,camera:{x,y:1.12,z,yaw,pitch:-.12}};}
  if(name==='storage'||name==='drawer'){const part=room.getObjectByName(name==='storage'?'storage-leaf':'storage-drawer');if(!part)return{};const target=room.worldToLocal(new T.Box3().setFromObject(part).getCenter(new T.Vector3()));if(Math.hypot(viewer.pos.x-target.x,viewer.pos.z-target.z)>1.4){emit('Подойдите ближе к шкафу.');return{};}const key=name==='storage'?'storageOpen':'drawerOpen',handle=part.getObjectByName(name==='storage'?'brass-pull-return':'drawer-finger-pull'),contact=handle?room.worldToLocal(new T.Box3().setFromObject(handle).getCenter(new T.Vector3())):target;contact.y=name==='storage'?1.1:.39;if(touchControl(key,!state[key],contact,viewer)){emit('Тянемся к ручке.');return{lookAt:contact};}return{};}
  if(name==='lie-bed'||name==='lie-sofa'){const support=room.getObjectByName(name==='lie-bed'?'bed':'sofa');if(support){const b=new T.Box3().setFromObject(support),v=room.localToWorld(viewer.pos.clone()),q=b.clampPoint(v,new T.Vector3());if(Math.hypot(v.x-q.x,v.z-q.z)>.85){emit('Подойдите ближе к '+(name==='lie-bed'?'кровати.':'дивану.'));return{};}}const result=feetPose(name);emit(result?'Устраиваемся поудобнее. «Встать» возвращает в проход.':'Этот предмет выключен в настройках.');return result||{};}
  if(name==='window'&&windowHinge){if(!state.windowOpen&&(state.curtainsClosed||curtainT>.04)){emit('Сначала раздвиньте оконные шторы.');return{};}const target=room.worldToLocal(new T.Box3().setFromObject(windowHinge).getCenter(new T.Vector3()));target.y=1.35;if(touchControl('windowOpen',!state.windowOpen,target,viewer)){emit('Тянемся к оконной ручке.');return{lookAt:target};}}
  if(name==='window-curtains'&&curtains.length){if(!state.curtainsClosed&&(state.windowOpen||winT>.04)){emit('Сначала закройте окно, чтобы створка не задевала штору.');return{};}state.curtainsClosed=!state.curtainsClosed;emit(state.curtainsClosed?'Задвигаем оконные шторы.':'Открываем оконные шторы.');}
  if(name==='take-cola'||name==='return-cola'){if(!fridgeDoor||!state.fridgeOpen){emit('Сначала откройте холодильник.');return{};}if(fridgeT<.9){emit('Подождите, пока дверца откроется.');return{};}const shelf=room.worldToLocal(stockCola.getWorldPosition(new T.Vector3()));if(Math.hypot(viewer.pos.x-shelf.x,viewer.pos.z-shelf.z)>1.05){emit('Подойдите ближе к холодильнику.');return{};}if(name==='take-cola'&&state.cola==='shelf'){startHand('take',viewer);emit('Тянемся к банке на полке.');return {lookAt:shelf};}if(name==='return-cola'&&state.cola==='held'){startHand('return',viewer);emit('Возвращаем банку на полку.');return {lookAt:shelf};}}
  if(name==='open-cola'&&state.cola==='held'&&!state.colaOpen){startHand('open',viewer);return{};}
  if(name==='place-cola'||name==='pick-cola'){if(!tableCan){emit('Это действие доступно у обеденного стола.');return{};}const target=tableCan.position;if(Math.hypot(viewer.pos.x-target.x,viewer.pos.z-target.z)>1.2){emit('Подойдите к столу.');return{};}if(name==='place-cola'&&state.cola==='held')startHand('place',viewer);if(name==='pick-cola'&&state.cola==='table')startHand('pick',viewer);return{};}
  if(name==='drink-cola'){if(state.cola!=='held'){emit('Сначала возьмите колу на кухне.');return{};}if(!state.colaOpen){startHand('open',viewer);emit('Сначала открываем банку.');return{};}if(state.colaRemaining<=0){emit('Банка пустая. Её можно поставить на стол.');return{};}startHand('drink',viewer);emit('Подносим банку и делаем глоток.');}
  if(name==='tap'&&water){state.tap=!state.tap;state.draining=false;if(state.water>=1)state.tap=false;emit(state.tap?'Вода набирается — около 15 секунд.':'Кран закрыт.');}
  if(name==='drain'&&water){state.draining=state.water>0;state.tap=false;emit(state.draining?'Вода уходит.':'Ванна уже пустая.');if(viewer.pose==='bathe')return {stand:true};}
  if(name==='bathe'&&water){if(state.water<.6){emit('Сначала наберите ванну хотя бы на 60%.');return{};}state.tap=false;state.draining=false;const result=feetPose('bathe');bodyPose='bathe';if(result)result.pose='bathe';emit('Вы в ванне. Уточку можно потрогать; «Встать» — выйти.');return result||{};}
  if(name==='duck'&&duck){duckUntil=clock+1.4;emit('Уточка покачивается на воде.');}
  if(name==='pet-cat'){if(!cat){emit('Кот идёт за вами по квартире.');return{};}if(Math.hypot(viewer.pos.x-cat.position.x,viewer.pos.z-cat.position.z)>1.05){emit('Подойдите чуть ближе к коту — или позовите его.');return{};}startHand('pet',viewer);petUntil=clock+3.2;emit('Протягиваем руку к коту.');return {lookAt:new T.Vector3(cat.position.x,cat.position.y+catHead.position.y,cat.position.z-.22)};}
  if(name==='cat-follow'){state.catGoal=null;state.catFollowing=!state.catFollowing;restViewer=viewer.pos.clone();if(state.catFollowing){if(!cat){cat=makeCat();const p=room.userData.preferredSpawn;cat.position.set(p?.x||0,.02,(p?.z||0)-.35);}state.catRoom=room.name;route=[];repath=0;if(cat.position.y>.15){const path=pathTo(cat.position,cat.position);if(path[0])jump={from:cat.position.clone(),to:new T.Vector3(path[0].x,.006,path[0].z),start:clock,up:false};}emit('Кот спрыгивает и идёт за вами.');}else{state.catRoom=room.name;if(cat)state.catPosition={x:cat.position.x,y:cat.position.y,z:cat.position.z};route=[];emit('Кот останется отдыхать здесь.');}}
  if(name==='cat-bed'){if(viewer.pose==='lie-bed'){emit('Вы уже на кровати — кот устроится рядом на полу.');return{};}if(!cat||!room.getObjectByName('bed')){emit('Кровать сейчас недоступна.');return{};}state.catFollowing=false;restViewer=viewer.pos.clone();state.catGoal='bed';route=[];repath=0;emit('Кот идёт устраиваться на кровать.');}
  if(name==='sound'){state.sound=!state.sound;emit(state.sound?'Тихие звуки включены.':'Звуки выключены.');}
  return{};
 }
 const storageParts=[['storage-leaf','storageOpen'],['storage-drawer','drawerOpen']]
  .map(([name,key])=>({part:room.getObjectByName(name),key}))
  .filter(({part})=>part);
 let appliedCurtainT,paintedBodyAlpha;
 const clamp01=v=>Math.max(0,Math.min(1,v));
 function ease(v,target,dt){return reduced?target:Math.abs(v-target)<.001?target:v+(target-v)*Math.min(1,dt*6);}
 // Prefer the visitor's forward side, while retaining the collision-aware route.
 function companionGoal(viewer){
  if(!data.connected)return viewer.pos;
  const nav=data.navigation,yaw=viewer.yaw||0;
  for(const radius of [.85,.65])for(const angle of [.4,-.4,0,.8,-.8]){
   const p=new T.Vector3(viewer.pos.x+Math.sin(yaw+angle)*radius,0,viewer.pos.z-Math.cos(yaw+angle)*radius);
   if(nav.free(p.x,p.z,nav.catRadius)&&nav.roomAt(p.x,p.z)===nav.roomAt(viewer.pos.x,viewer.pos.z))return p;
  }
  return viewer.pos;
 }
 function tick(dt,now,viewer){if(dead)return false;lastViewer=viewer;if(dt>0&&cat&&!state.catFollowing&&restViewer&&viewer.pose==='stand'&&viewer.pos.distanceTo(restViewer)>.45){state.catFollowing=true;state.catGoal=null;restViewer=null;route=[];repath=0;if(cat.position.y>.15&&!jump){const landing=pathTo(cat.position,viewer.pos)[0];if(landing)jump={from:cat.position.clone(),to:new T.Vector3(landing.x,.006,landing.z),start:clock,up:false};}}lastDelta=dt;clock+=dt;if(!data.connected||handMotion?.room===room.name)advanceHand(dt);let busy=!!handMotion;
  for(const g of [stockCola,tableCan,heldCan])g?.userData.setOpened?.(state.colaOpen?1:handMotion?.kind==='open'?smooth(Math.max(0,(handMotion.elapsed/handMotion.duration-.25)/.35)):0);if(tableCan)tableCan.visible=state.cola==='table';
  for(const {part,key}of storageParts){const target=state[key]?1:0;const old=part.userData.openT||0;let t=ease(old,target,dt);if(t===old&&old===target)continue;if(key==='storageOpen')part.rotation.y=-t*1.40;else part.position.x=part.userData.closedX-t*.32;part.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(part),v=room.localToWorld(viewer.pos.clone());const near=(x,z,r)=>x>box.min.x-r&&x<box.max.x+r&&z>box.min.z-r&&z<box.max.z+r;const cp=state.catPosition;if(near(v.x,v.z,.16)||cp&&near(cp.x,cp.z,.20)){t=old;state[key]=old>.5;if(key==='storageOpen')part.rotation.y=-old*1.40;else part.position.x=part.userData.closedX-old*.32;}part.userData.openT=t;busy=busy||Math.abs(t-target)>.001;}
  const oldWinT=winT,oldCurtainT=curtainT;winT=ease(winT,state.windowOpen?1:0,dt);curtainT=ease(curtainT,state.curtainsClosed?1:0,dt);
  busy=busy||winT!==oldWinT||curtainT!==oldCurtainT||Math.abs(winT-(state.windowOpen?1:0))>.001||Math.abs(curtainT-(state.curtainsClosed?1:0))>.001;
  if(windowHinge)windowHinge.rotation.y=-winT*1.04;
  if(appliedCurtainT!==curtainT){
   appliedCurtainT=curtainT;
   curtains.forEach((g,i)=>{if(g.userData.setCurtain)g.userData.setCurtain(curtainT);else{g.scale.x=.26+.74*curtainT;g.position.x=(i===0?-1:1)*1.11*(1-curtainT);}});
   shadeDaylight();
  }
  busy=moveFridge(dt)||busy;
  if(state.tap&&(!data.connected||data.globalTick)){state.water=Math.min(1,state.water+dt/15);busy=true;if(state.water>=1){state.tap=false;emit('Ванна наполнена, кран закрыт.');}}
  if(state.draining&&(!data.connected||data.globalTick)){state.water=Math.max(0,state.water-dt/8);busy=true;if(state.water===0){state.draining=false;emit('Вода слита.');}}
  if(water){water.visible=state.water>.01;water.position.y=.17+state.water*.33;const fillScale=.86+.14*state.water;water.scale.set(fillScale,fillScale,1);for(const b of bubbles){b.visible=state.water>.3;b.position.y=water.position.y+.01;}if(!reduced&&state.water>.01&&data.runtimeActive!==false){const v=water.geometry.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,Math.sin(v.getX(i)*19+clock*2.5)*.0015+Math.cos(v.getY(i)*27-clock*1.8)*.0015);v.needsUpdate=true;water.geometry.computeVertexNormals();}stream.visible=state.tap;stream.scale.x=reduced?1:1+Math.sin(clock*17)*.1;duck.position.set(duckBase.x+(reduced?0:Math.sin(clock*.7)*.025),state.water>.01?water.position.y+.023:.19,duckBase.z);duck.rotation.z=reduced?0:Math.sin(clock*2)*(clock<duckUntil?.18:.025);duck.rotation.y=reduced?0:Math.sin(clock*.35)*.16;const pct=Math.round(state.water*100);if(pct!==lastProgress){lastProgress=pct;callback('experience-progress',pct);}if(state.water>.01&&!reduced&&data.runtimeActive!==false)busy=true;}

  if(cat){const before=cat.position.clone();let turn=0,jumpPhase=null;const home=new T.Vector3(-.65,.73,B+1.14),returning=state.catGoal==='bed';
   if(returning&&cat.position.y>.4&&!jump){state.catGoal=null;catSpeed=0;emit('Кот устраивается на кровати.');}
   if(jump){const t=reduced?1:Math.min(1,(clock-jump.start)/1.45);jumpPhase=t;
    if(t<.20)cat.position.copy(jump.from);else if(t<.82){const u=(t-.20)/.62;cat.position.lerpVectors(jump.from,jump.to,smooth(u));if(!reduced)cat.position.y+=Math.sin(Math.PI*u)*(jump.up?.24:.13);}else{cat.position.copy(jump.to);}
    if(t===1){const up=jump.up;jump=null;state.catJump=null;if(up){state.catGoal=null;emit('Кот устраивается на кровати.');}}else state.catJump={from:jump.from.toArray().reduce((o,v,i)=>(o[['x','y','z'][i]]=v,o),{}),to:{x:jump.to.x,y:jump.to.y,z:jump.to.z},elapsed:clock-jump.start,up:jump.up};catSpeed=0;busy=true;
   }else if((state.catFollowing||returning)&&clock>petUntil){
    const landing=returning?pathTo(home,home)[0]:null,goal=returning?landing:companionGoal(viewer),stop=returning?.09:goal===viewer.pos?.82:.12;
    if(goal){const distance=Math.hypot(cat.position.x-goal.x,cat.position.z-goal.z);repath-=dt;if(repath<=0&&distance>stop&&(!route[routeAt]||route.waitingDoor||!lastCatGoal||Math.hypot(goal.x-lastCatGoal.x,goal.z-lastCatGoal.z)>.30)){lastCatGoal={x:goal.x,z:goal.z};route=pathTo(cat.position,goal);if(data.connected&&route.waitingDoor!==cat.userData.waitingDoor){cat.userData.waitingDoor=route.waitingDoor||null;if(route.waitingDoor)emit('Кот ждёт у закрытой двери. Откройте её, чтобы он прошёл.');}routeAt=0;repath=.65;}
     while(route[routeAt]&&Math.hypot(route[routeAt].x-cat.position.x,route[routeAt].z-cat.position.z)<.001)routeAt++;
     const target=distance>stop?route[routeAt]:null;let desiredSpeed=0;
     if(target){const dx=target.x-cat.position.x,dz=target.z-cat.position.z,len=Math.hypot(dx,dz),desired=Math.atan2(-dx,-dz);turn=T.MathUtils.euclideanModulo(desired-cat.rotation.y+Math.PI,Math.PI*2)-Math.PI;cat.rotation.y+=turn*(1-Math.exp(-6*dt));desiredSpeed=Math.min(.80,Math.sqrt(Math.max(0,2*1.4*(distance-stop))))*Math.max(.18,1-Math.abs(turn)/Math.PI);catSpeed+=(desiredSpeed-catSpeed)*(1-Math.exp(-(desiredSpeed>catSpeed?4:9)*dt));const step=Math.min(len,dt*catSpeed),nx=cat.position.x+dx/Math.max(len,.0001)*step,nz=cat.position.z+dz/Math.max(len,.0001)*step;if(!data.connected||data.navigation.free(nx,nz,data.navigation.catRadius)){cat.position.x=nx;cat.position.z=nz;}else{route=[];repath=0;catSpeed=0;}}
     else catSpeed*=Math.exp(-12*dt);
     if(returning&&distance<=.12&&!route.waitingDoor){jump={from:cat.position.clone(),to:home,start:clock,up:true};catSpeed=0;route=[];}
    }else catSpeed=0;busy=true;
   }else catSpeed*=Math.exp(-12*dt);
   const travel=jumpPhase==null?Math.hypot(cat.position.x-before.x,cat.position.z-before.z):0,actualSpeed=dt>0?travel/dt:0,petMotion=handMotion?.kind==='pet'?handMotion:null,progress=petMotion&&petMotion.duration?petMotion.elapsed/petMotion.duration:0,stroke=clamp01((progress-.22)/.56),isContact=!!petMotion&&progress>=.22&&progress<=.78;
   if(detailedCat){detailedCat.animate({resting:!state.catFollowing&&!state.catGoal&&!jump,pet:isContact,time:clock,dt,reduced,speed:actualSpeed,distance:travel,turn,stroke:stroke*2,jumpPhase});state.catMotion={...cat.userData.motion};}else{catLegs.forEach((l,i)=>l.rotation.x=actualSpeed>.01?Math.sin(clock*10+i)*.25:0);}
   if(!reduced||petHand.visible)busy=true;state.catYaw=cat.rotation.y;state.catPosition={x:cat.position.x,y:cat.position.y,z:cat.position.z};state.catRoom=data.connected?data.navigation.roomAt(cat.position.x,cat.position.z,room.name):room.name;
  }

  if(clock<drinkUntil||handMotion)busy=true;if(['lie-bed','lie-sofa','bathe','sit-table','sit-bench'].includes(viewer.pose)&&viewer.pose!==bodyPose){if(viewer.pose.startsWith('sit-')){const bench=room.getObjectByName('bench'),center=bench?room.worldToLocal(new T.Box3().setFromObject(bench).getCenter(new T.Vector3())):new T.Vector3();avatar.position.set(viewer.pose==='sit-table'?L+.40:center.x,.66,viewer.pose==='sit-table'?.5:center.z);avatar.rotation.y=viewer.pose==='sit-table'?0:Math.PI/2;detailedBody?.setSeated?.(true);}else feetPose(viewer.pose);bodyPose=viewer.pose;}if(['lie-bed','lie-sofa','bathe','sit-table','sit-bench'].includes(viewer.pose))avatar.visible=true;else bodyPose='stand';if(bodyPose==='stand'?bodyAlpha>.001:bodyAlpha<.998)busy=true;
  return busy;
 }
 function afterCamera(camera,pose,transition={}){
  lastView??={p:new T.Vector3(),q:new T.Quaternion()};
  lastView.p.copy(camera.position);lastView.q.copy(camera.quaternion);
  if(data.connected&&!data.runtimeActive&&handMotion?.room!==room.name){held.visible=petHand.visible=avatar.visible=false;holdingArm?.hide();pettingArm?.hide();return;}
  const lying=['lie-bed','lie-sofa','bathe','sit-table','sit-bench'].includes(pose),bodyTarget=lying?(transition.transition?Math.max(0,((transition.blend??1)-.35)/.65):1):0;bodyAlpha=reduced?bodyTarget:bodyAlpha+(bodyTarget-bodyAlpha)*Math.min(1,lastDelta*9);if(Math.abs(bodyAlpha-bodyTarget)<.002)bodyAlpha=bodyTarget;avatar.visible=bodyAlpha>.001;if(avatar.visible&&paintedBodyAlpha!==bodyAlpha){paintedBodyAlpha=bodyAlpha;avatar.traverse(o=>{if(!o.isMesh)return;let m=o.material;if(!m.userData.bodyFadeMaterial){if(!bodyMaterialClones.has(m)){const clone=m.clone();clone.userData.bodyFadeMaterial=true;clone.transparent=true;bodyMaterialClones.set(m,clone);}o.material=m=bodyMaterialClones.get(m);}m.opacity=bodyAlpha;});}bodyBlendState={room:room.name,alpha:bodyAlpha};const m=!data.connected||handMotion?.room===room.name?handMotion:null,t=m?(m.duration?m.elapsed/m.duration:1):0,grabbing=m&&['take','pick','return','place','cancel'].includes(m.kind);
  held.visible=(!data.connected||data.runtimeActive||grabbing)&&(state.cola==='held'||!!grabbing);heldCan.visible=state.cola==='held';petHand.visible=!!m&&['pet','cancel-pet','open','touch'].includes(m.kind);
  if(!held.visible&&!petHand.visible){holdingArm?.hide();pettingArm?.hide();return;}
  const holdX=.23*Math.min(1,Math.max(.45,(camera.aspect||1.6)/1.35)),holdY=-.23*Math.min(1,Math.max(.72,(camera.aspect||1.6)/1.3));
  const neutral=cameraPoint(holdX,holdY,-.43),withdraw=cameraPoint(.26,-.68,-.12),leftWithdraw=cameraPoint(-.27,-.68,-.12);
  held.position.copy(neutral);held.quaternion.copy(camera.quaternion);
  const arc=(out,a,b,u,lift=.045)=>{out.lerpVectors(a,b,smooth(u));out.y+=Math.sin(Math.PI*Math.max(0,Math.min(1,u)))**2*lift;};
  if(m&&['take','pick'].includes(m.kind)){if(t<.46){arc(held.position,m.from,m.shelf,t/.46);held.quaternion.slerpQuaternions(m.rotation,new T.Quaternion(),smooth(t/.46));}else{arc(held.position,m.shelf,neutral,(t-.46)/.54);held.quaternion.slerpQuaternions(new T.Quaternion(),camera.quaternion,smooth((t-.46)/.54));}}
  if(m&&['return','place'].includes(m.kind)){if(t<.64){arc(held.position,m.from,m.shelf,t/.64);held.quaternion.slerpQuaternions(m.rotation,new T.Quaternion(),smooth(t/.64));}else{arc(held.position,m.shelf,withdraw,(t-.64)/.36);held.quaternion.slerpQuaternions(new T.Quaternion(),camera.quaternion,smooth((t-.64)/.36));}}
  if(m?.kind==='open'){const reach=Math.sin(Math.PI*t);held.position.copy(cameraPoint(holdX,-.18,-.37));petHand.position.copy(held.position).add(new T.Vector3(-.01,.074,.005).applyQuaternion(camera.quaternion));petHand.quaternion.copy(camera.quaternion);if(t<.2)petHand.position.lerp(leftWithdraw,1-smooth(t/.2));if(t>.8)petHand.position.lerp(leftWithdraw,smooth((t-.8)/.2));petHand.userData.setTouch?.(reach);}
  if(m?.kind==='touch'){const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,m.target,new T.Vector3(0,1,0)));q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2));if(t<.42){arc(petHand.position,m.from,m.target,t/.42,.02);petHand.quaternion.slerpQuaternions(m.rotation,q,smooth(t/.42));}else{arc(petHand.position,m.target,leftWithdraw,(t-.42)/.58,.02);petHand.quaternion.slerpQuaternions(q,camera.quaternion,smooth((t-.42)/.58));}}
  if(m?.kind==='drink'){const lift=t<.38?smooth(t/.38):t<.57?1:1-smooth((t-.57)/.43);held.position.copy(cameraPoint(holdX-lift*(holdX-.08),holdY+lift*(-.04-holdY),-.43+lift*.22));held.rotateZ(-lift*.7);held.rotateX(lift*.6);}
  if(m?.kind==='cancel'){arc(held.position,m.from,state.cola==='held'?neutral:withdraw,t,.018);held.quaternion.slerpQuaternions(m.rotation,camera.quaternion,smooth(t));}

  if(m?.kind==='pet'&&cat){const approach=.22,release=.78,stroke=clamp01((t-approach)/(release-approach)),phase=(stroke*2)%1,travel=phase<.72?smooth(phase/.72):1-smooth((phase-.72)/.28),lift=phase<.72?0:Math.sin((phase-.72)/.28*Math.PI)*.025;
   const local=cat.userData.clayPetContact?cat.userData.clayPetContact(travel):detailedCat?.petContact?detailedCat.petContact(travel):new T.Vector3(0,catHead.position.y+.105,-.22),contact=local.clone().add(new T.Vector3(0,lift,0)).applyAxisAngle(new T.Vector3(0,1,0),cat.rotation.y).add(cat.position),yaw=Math.atan2(camera.position.x-contact.x,camera.position.z-contact.z),q=new T.Quaternion().setFromEuler(new T.Euler(-.035, yaw, .025*Math.sin(stroke*Math.PI*2),'YXZ'));
   if(t<approach){arc(petHand.position,m.from,contact,t/approach,.03);petHand.quaternion.slerpQuaternions(m.rotation,q,smooth(t/approach));}else if(t<release){petHand.position.copy(contact);petHand.quaternion.copy(q);}else{arc(petHand.position,contact,leftWithdraw,(t-release)/(1-release),.025);petHand.quaternion.slerpQuaternions(q,camera.quaternion,smooth((t-release)/(1-release)));}petHand.userData.setTouch?.(t>approach&&t<release?Math.sin(stroke*Math.PI):0);
  }else if(m?.kind!=='open')petHand.userData.setTouch?.(0);

  if(m?.kind==='cancel-pet'){arc(petHand.position,m.from,leftWithdraw,t,.02);petHand.quaternion.slerpQuaternions(m.rotation,camera.quaternion,smooth(t));}
  holdingArm?.update(holdingHand,camera,1,held);pettingArm?.update(petHand,camera,-1);
 }
 function poseHeight(pose){return pose==='sit-table'||pose==='sit-bench'?1.12:pose==='lie-bed'?1.08:pose==='lie-sofa'?.96:pose==='bathe'?.76:null;}
 function dispose(){dead=true;for(const [original,clone]of bodyMaterialClones){original.dispose();clone.dispose();}bodyMaterialClones.clear();characterFactory?.dispose();if(colaLabel)colaLabel.dispose();}
 if(cat&&greetVisitor){
  cat.position.set(-.45,.73,B+1.14);cat.rotation.y=.5;
  state.catFollowing=false;state.catGoal=null;
  const start=room.userData.preferredSpawn;
  restViewer=new T.Vector3(start.x,1.62,start.z);
 }
 if(cat&&state.catFollowing&&cat.position.y>.15&&!jump){const landing=pathTo(cat.position,cat.position)[0];if(landing)jump={from:cat.position.clone(),to:new T.Vector3(landing.x,.006,landing.z),start:clock,up:false};}
 tick(0,0,{pos:new T.Vector3(),pose:'stand'});
 return {handles:n=>handles.has(n),act,tick,afterCamera,poseHeight,dispose,cancelMotion,isBusy:()=>!!handMotion,refreshLighting,debug:()=>({root,cat,avatar,water,duck,fridgeDoor,windowHinge,curtains,route,held,heldCan,petHand,motion:handMotion,state:snapshot()}),pathTo};
}
window.ObitaExperience={create,state:snapshot};
})();
