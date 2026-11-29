/* Sculpted plasticine characters. Existing rigs, gestures, actions and skin weights are retained. */
(function(){'use strict';
const processed=new WeakSet(),materialCache=new Map();let thumbprint=null;
function finish(T,color,kind='clay'){
 const key=color+'|'+kind;if(materialCache.has(key))return materialCache.get(key);
 if(!thumbprint){const n=128,a=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,i=(y*n+x)*4,soft=Math.sin(u*6.283*2+.3*Math.sin(v*6.283))*Math.sin(v*6.283*3),groove=Math.sin(u*6.283*21+.8*Math.sin(v*6.283*2));const b=Math.round(128+soft*7+groove*2);a[i]=a[i+1]=a[i+2]=b;a[i+3]=255;}thumbprint=new T.DataTexture(a,n,n,T.RGBAFormat);thumbprint.wrapS=thumbprint.wrapT=T.RepeatWrapping;thumbprint.magFilter=T.LinearFilter;thumbprint.needsUpdate=true;}
 const m=new T.MeshPhysicalMaterial({color,roughness:kind==='eye'?.36:.72,metalness:0,clearcoat:kind==='eye'?.12:.035,clearcoatRoughness:.5,specularIntensity:.33,bumpMap:kind==='eye'?null:thumbprint,bumpScale:.00032});m.name='plasticine-character-'+kind;m.userData={clayCharacter:true,envMultiplier:.65};materialCache.set(key,m);return m;
}
function ancestry(o,pattern){let p=o;while(p){if(pattern.test(p.name||''))return true;p=p.parent;}return false;}
function catFinish(T,cat){
 const original=cat.getObjectByName('textured-tabby'),rig=original?.skeleton;if(!rig)return;
 const body=rig.bones[0],head=rig.bones[1],tail=rig.bones[2],tailTip=rig.bones[11];
 // Retain the original skeleton and contact source, but none of the scanned silhouette.
 cat.traverse(o=>{if(o.isMesh){o.visible=false;o.userData.clayHidden=true;}});
 const tan=finish(T,'#c5a17c','soft-clay'),cream=finish(T,'#ebd7b4','soft-clay'),dark=finish(T,'#756454','soft-clay'),rose=finish(T,'#bc8783','soft-clay'),eyeMat=finish(T,'#91a888','eye'),pupilMat=finish(T,'#303a34','eye');
 const shapes=[],eyes=[],sphere=new T.SphereGeometry(1,40,28);
 function solid(parent,name,xyz,scale,mat=tan,geometry=sphere){const o=new T.Mesh(geometry,mat);o.name=name;o.position.set(...xyz);o.scale.set(...scale);o.castShadow=o.receiveShadow=true;o.userData.clayCharacter=true;o.userData.claySculpted=true;parent.add(o);shapes.push(o);return o;}
 function pigment(geometry,mode){const geo=geometry.clone(),p=geo.attributes.position,colors=[],base=new T.Color('#c5a17c'),stripe=new T.Color('#8d7660');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),band=Math.sin(z*(mode==='body'?10:7)+x*2+y*1.2),t=Math.max(0,Math.min(1,(band-.56)/.24))*(mode==='body'?.54:.35),c=base.clone().lerp(stripe,t);colors.push(c.r,c.g,c.b);}geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo;}
 const striped=tan.clone();striped.color.set('#ffffff');striped.vertexColors=true;striped.userData.clayCharacter=true;
 const torsoGeo=pigment(sphere,'body');const tp=torsoGeo.attributes.position;for(let i=0;i<tp.count;i++){const x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i),pear=1+.075*z,pressed=1+.008*Math.sin(z*8+x*3)*Math.sin(y*4);tp.setXYZ(i,x*pear*pressed,y*(1+.025*z),z);}torsoGeo.computeVertexNormals();
 const torso=solid(body,'clay-cat-soft-torso',[.035,.237,.018],[.114,.105,.223],striped,torsoGeo);
 solid(body,'clay-cat-soft-chest',[.035,.267,-.113],[.082,.103,.090],tan);
 // Broad, shallow belly and throat patches look kneaded into the silhouette.
 solid(body,'clay-cat-cream-bib',[.035,.274,-.184],[.057,.073,.019],cream);
 const face=new T.Group();face.name='clay-cat-face';face.position.set(.035,.012,-.060);face.userData.clayCharacter=true;head.add(face);
 solid(face,'clay-cat-round-skull',[0,0,0],[.089,.086,.080],striped,pigment(sphere,'head'));
 for(const sign of [-1,1]){
  const earGeo=sphere.clone(),ep=earGeo.attributes.position;for(let i=0;i<ep.count;i++){const x=ep.getX(i),y=ep.getY(i),z=ep.getZ(i),t=(y+1)/2;ep.setXYZ(i,x*(1-.54*t)+sign*t*.22,y,z*(1-.26*t));}earGeo.computeVertexNormals();
  const ear=solid(face,'clay-cat-rounded-ear',[sign*.058,.064,.004],[.035,.048,.026],tan,earGeo);ear.rotation.z=-sign*.16;
  const inner=solid(ear,'clay-cat-inner-ear',[0,.08,-.70],[.56,.62,.18],rose,earGeo);
  const eye=new T.Group();eye.name='clay-cat-eye';eye.position.set(sign*.043,.014,-.065);eye.rotation.y=-sign*.22;face.add(eye);eyes.push(eye);
  solid(eye,'clay-cat-eyelid-rim',[0,0,0],[.023,.026,.012],dark);
  solid(eye,'clay-cat-sage-iris',[0,0,-.007],[.019,.022,.008],eyeMat);
  solid(eye,'clay-cat-pupil',[0,0,-.014],[.006,.016,.0035],pupilMat);
  solid(eye,'clay-cat-eye-glint',[-.005,.007,-.017],[.0035,.004,.0018],finish(T,'#fff4d8','eye'));
  solid(face,'clay-cat-soft-muzzle',[sign*.023,-.032,-.078],[.033,.025,.032],cream);
 }
 solid(face,'clay-cat-rose-nose',[0,-.023,-.108],[.012,.008,.007],rose);
 function tube(parent,name,points,radius,mat){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const geo=new T.TubeGeometry(curve,32,radius,12,false);const o=new T.Mesh(geo,mat);o.name=name;o.castShadow=o.receiveShadow=true;o.userData.clayCharacter=true;o.userData.claySculpted=true;parent.add(o);shapes.push(o);return o;}
 tube(face,'clay-cat-smile',[[0,-.029,-.109],[0,-.041,-.105],[.012,-.046,-.102]],.0016,dark);
 tube(face,'clay-cat-smile-left',[[0,-.041,-.105],[-.006,-.046,-.104],[-.013,-.044,-.102]],.0016,dark);
 for(let i=0;i<4;i++){const upper=rig.bones[3+i],lower=rig.bones[7+i];solid(upper,'clay-cat-haunch-'+i,[0,-.025,0],[i%2?.043:.034,.070,.042],tan);solid(lower,'clay-cat-soft-shin-'+i,[0,-.035,0],[.027,.067,.030],tan);solid(lower,'clay-cat-cushion-paw-'+i,[0,-.087,-.017],[.036,.026,.047],cream);for(const x of [-.011,.011])tube(lower,'clay-cat-paw-crease',[[x,-.069,-.046],[x,-.073,-.054],[x,-.079,-.057]],.0011,dark);}
 solid(tail,'clay-cat-tail-root-cap',[0,0,0],[.027,.028,.027],tan);
 tube(tail,'clay-cat-tail-base',[[0,0,0],[0,.040,.010],[0,.085,.023],[0,.12,.025]],.026,tan);
 // Shared pivot cap overlaps both open tube rings through every tail-bone angle.
 solid(tailTip,'clay-cat-tail-soft-joint',[0,0,0],[.028,.031,.028],tan);
 tube(tailTip,'clay-cat-curled-tail',[[0,0,0],[.005,.060,.016],[.022,.105,.032],[.040,.129,.015],[.044,.126,-.012]],.023,tan);
 solid(tailTip,'clay-cat-tail-round-tip',[.044,.126,-.012],[.023,.023,.023],tan);
 // Contact is measured on the new sculpt, in cat-local coordinates, along the crown/back.
 cat.userData.clayPetContact=function(u){u=Math.max(0,Math.min(1,u));cat.updateMatrixWorld(true);const center=new T.Vector3(.035,.70,-.22+.22*u),origin=cat.localToWorld(center.clone()),direction=new T.Vector3(0,-1,0).transformDirection(cat.matrixWorld),ray=new T.Raycaster(origin,direction,0,.9),hit=ray.intersectObjects(shapes.filter(o=>o.name==='clay-cat-round-skull'||o.name==='clay-cat-soft-torso'||o.name==='clay-cat-soft-chest'),false)[0];return hit?cat.worldToLocal(hit.point.clone()).add(new T.Vector3(0,.011,0)):new T.Vector3(.035,.37,-.2+.18*u);};
 torso.onBeforeRender=()=>{const t=(typeof performance!=='undefined'?performance.now():Date.now())/1000,m=cat.userData.motion||{},blink=Math.pow(Math.max(0,Math.sin(t*.67)),60),relax=m.affection||0;eyes.forEach(e=>e.scale.y=Math.max(.1,1-blink*.87-relax*.2));};
 cat.userData.clayCharacter=true;cat.userData.artDirection='soft-sculpted-plasticine-cat-v2';cat.userData.clayModel={revision:2,visibleShapes:shapes.length,sourceHidden:true};
}
function apply(T,root){if(!root)return;const roots=[];root.traverse(o=>{if(['cat','relaxed-hand','gripping-hand','first-person-body','body-connected-arm'].includes(o.name))roots.push(o);});
 let newCharacters=0;for(const r of roots){if(!processed.has(r)){processed.add(r);newCharacters++;if(r.name==='cat')catFinish(T,r);}
  r.traverse(o=>{o.userData.clayCharacter=true;if(!o.isMesh||o.userData.clayHidden||o.material?.userData.clayCharacter)return;
   const isCat=r.name==='cat',isNail=/nail/.test(o.name||''),clothed=ancestry(o,/trouser|linen-trousers|knitted-wrist-cuff|sleeve/),skin=/anatomical-uv-hand|continuous-hand|arched-foot|toe-|left-leg|right-leg/.test(o.name||'')||ancestry(o,/bare-legs|anatomical-feet/);
   let color=isCat?'#bd9875':isNail?'#e4bca8':skin?'#d9a98d':clothed?'#a5a68a':r.name==='body-connected-arm'?'#a5a68a':'#d9a98d';
   const desired=finish(T,color,isNail?'nail':clothed||r.name==='body-connected-arm'?'cloth':'skin');
   // Restyle the original material in place: setBath reuses its cached skin/wetSkin references every frame.
   if(o.material?.isMaterial){o.material.copy(desired);o.material.userData={...desired.userData};o.material.needsUpdate=true;}else o.material=desired;
   if(o.geometry?.attributes.color&&o.material.vertexColors)o.material.vertexColors=false;
  });r.userData.clayRevision=2;
 }
 return {newCharacters};
}
window.ClayCharacters={apply};})();
