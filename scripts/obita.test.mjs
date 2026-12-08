import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';

const source = new URL('../src/', import.meta.url);
const html = readFileSync(new URL('index.html', source), 'utf8');
const assets = html.match(/<template id="obita-3d-assets">([\s\S]*?)<\/template>/)?.[1];
assert.ok(assets, 'The landing page still declares its 3D assets');
const scripts = [...assets.matchAll(/<script src="([^"]+)"/g)].map(([, ref]) => {
  const file = new URL(ref, source);
  return new Script(readFileSync(file, 'utf8'), { filename: file.pathname });
});

const rooms = [
  ['living', 19.55],
  ['kitchen', 9.82],
  ['hall', 8.95],
  ['bath', 4.22],
].map(([type, weight], index) => ({ id: `space-ufa-${index}`, type, weight, selected: true }));

function apartment() {
  const browser = createContext({ atob, performance, console });
  browser.window = browser;
  for (const script of scripts) script.runInContext(browser);
  const { THREE, ConnectedApartment, ObitaExperience, InteriorSurfaces } = browser;
  const data = {
    rooms,
    focus: rooms[0].id,
    ufa: true,
    connected: true,
    walk: true,
    light: 'day',
    colors: ['#879482', '#694855', '#ece5d7', '#ad8e67'],
    furniture: {},
  };
  const build = light => ConnectedApartment.build(THREE, { ...data, light }, () => null);
  const model = build('day');
  const experience = ConnectedApartment.experience(THREE, model, data, () => {});
  const { nav, owner } = experience.debug();
  let time = 0;
  const tick = viewer => {
    time += 1 / 60;
    experience.tick(1 / 60, time * 1000, viewer);
  };
  return { THREE, ConnectedApartment, ObitaExperience, InteriorSurfaces, model, experience, nav, owner, tick };
}

test('the cat follows the player into the bathroom and back to the kitchen', () => {
  const { THREE, nav, tick, owner, ObitaExperience } = apartment();
  const cat = owner.runtime.debug().cat;
  cat.position.set(1.01, .02, 3.80);
  const viewer = { pos: new THREE.Vector3(-1.05, 1.62, 4.22), pose: 'stand', yaw: 0 };

  for (const [id, destination] of [
    [rooms[3].id, [-1.05, 1.62, 4.22]],
    [rooms[1].id, [3.13, 1.62, .79]],
  ]) {
    viewer.pos.set(...destination);
    for (let frame = 0; frame < 1200; frame++) {
      tick(viewer);
      assert.ok(nav.free(cat.position.x, cat.position.z, nav.catRadius), 'the cat stays clear of fixtures');
      if (ObitaExperience.state().catRoom === id && Math.hypot(cat.position.x - viewer.pos.x, cat.position.z - viewer.pos.z) < 1.05) break;
    }
    assert.equal(ObitaExperience.state().catRoom, id);
    assert.ok(Math.hypot(cat.position.x - viewer.pos.x, cat.position.z - viewer.pos.z) < 1.05, 'the cat is close enough to pet');
  }
});

test('the petting hand and sleeve follow the camera in all four rooms', async t => {
  const { THREE, ConnectedApartment, model, experience, nav, owner, tick } = apartment();
  const { cat, petHand, root } = owner.runtime.debug();
  const camera = new THREE.PerspectiveCamera(52, 1.2, .035, 200);
  const roomVisibility = ConnectedApartment.roomVisibility(THREE, model, camera);
  model.updateMatrixWorld(true);
  ConnectedApartment.batchStaticMeshes(THREE, model);
  assert.ok(model.getObjectByName('static-room-batch'));
  const meshCount = actor => {
    let count = 0;
    actor.traverseVisible(object => {
      if (object.isMesh && object.layers.test(camera.layers)) count++;
    });
    return count;
  };

  for (const room of model.userData.roomGroups) {
    await t.test(room.userData.type, () => {
      const point = (x, z) => room.localToWorld(new THREE.Vector3(x, 1.62, z));
      const player = nav.nearest(point(.12, .3), .13, room.name);
      assert.ok(player);
      const near = [[.1, -.45], [.1, .94], [-.53, .3], [.66, .3]]
        .map(([x, z]) => nav.nearest(point(x, z), nav.catRadius, room.name))
        .find(position => position && position.distanceTo(player) > .38 && position.distanceTo(player) < .99);
      assert.ok(near);
      cat.position.set(near.x, .02, near.z);
      const viewer = { pos: player, pose: 'stand', yaw: 0 };
      camera.position.copy(player);
      camera.lookAt(cat.position.x, .35, cat.position.z);
      camera.updateMatrixWorld();
      const frame = () => {
        tick(viewer);
        experience.afterCamera(camera, 'stand', {});
        roomVisibility.apply(experience.activeRoom());
      };

      frame();
      assert.equal(experience.activeRoom(), room.name);
      assert.ok(experience.act('pet-cat', viewer).lookAt);
      const start = new THREE.Vector3(-.27, -.68, -.12).applyQuaternion(camera.quaternion).add(camera.position);
      assert.ok(owner.runtime.debug().motion.from.distanceTo(start) < 1e-6);
      for (let i = 0; i < 90; i++) frame();
      if (['kitchen', 'bath'].includes(room.userData.type)) assert.equal(roomVisibility.has(rooms[0].id), false);
      const sleeve = root.children.find(object => object.name === 'body-connected-arm' && object.visible);
      assert.ok(meshCount(cat) > 0);
      assert.ok(petHand.visible && meshCount(petHand) > 0);
      assert.ok(sleeve && meshCount(sleeve) > 0);
      for (let i = 0; i < 115; i++) frame();
      assert.equal(petHand.visible, false);
      assert.equal(sleeve.visible, false);
    });
  }
});

test('the kitchen passage stays open and the fridge responds from across the kitchen', () => {
  const { THREE, model, experience, ObitaExperience, nav, tick } = apartment();
  const passage = model.userData.portals.find(portal => portal.from === rooms[1].id);
  assert.equal(passage.door, undefined);
  assert.equal(experience.debug().doors.debug().doors.length, 2);
  for (const offset of [-.25, 0, .25]) assert.ok(nav.free(passage.x, passage.z + offset));
  const kitchen = experience.debug().entries[1];
  const door = kitchen.runtime.debug().fridgeDoor;
  const viewer = { pos: kitchen.room.localToWorld(new THREE.Vector3(0, 1.62, -.6)), pose: 'stand', yaw: 0 };

  for (const open of [true, false]) {
    assert.ok(experience.act('fridge', viewer).lookAt);
    for (let i = 0; i < 110; i++) tick(viewer);
    assert.equal(ObitaExperience.state().fridgeOpen, open);
    assert.equal(door.rotation.y, open ? 1.35 : 0);
  }
});

test('all light modes reuse the room geometry and its lights', () => {
  const { model, experience, InteriorSurfaces, owner, tick, THREE } = apartment();
  const names = ['bedroom-ceiling-strip', 'kitchen-worktop-strip', 'hall-floor-strip', 'bath-floor-strip'];
  const accents = model.userData.roomGroups.map((room, index) => {
    const name = names[index];
    const strip = room.getObjectByName(name);
    const light = room.getObjectByName(index === 0 ? 'cove-ceiling-wash' : `${name}-light`);
    assert.ok(strip, name);
    assert.ok(light, name);
    return { room, strip, light, geometry: strip.geometry, material: strip.material };
  });
  const sun = model.getObjectByName('window-sun');
  const pinkCove = model.getObjectByName('bath-pink-cove');
  const cat = owner.runtime.debug().cat;
  const viewer = { pos: new THREE.Vector3(.65, 1.62, 2.05), pose: 'stand', yaw: 0 };
  for (const mode of ['evening', 'color', 'off', 'day']) {
    for (const { room } of accents) InteriorSurfaces.setLighting(room, mode);
    experience.refreshLighting();
    tick(viewer);
    assert.equal(owner.runtime.debug().cat, cat);
    assert.equal(pinkCove.intensity, mode === 'color' ? 7 : 0);
    assert.ok(mode === 'day' ? sun.intensity > 0 : sun.intensity === 0);
    for (const { room, strip, light, geometry, material } of accents) {
      assert.equal(room.getObjectByName(strip.name), strip);
      assert.equal(room.getObjectByName(light.name), light);
      assert.equal(strip.geometry, geometry);
      assert.equal(strip.material, material);
      assert.ok(mode === 'off' ? material.emissiveIntensity === 0 : material.emissiveIntensity > 0, strip.name);
      assert.ok(mode === 'off' ? light.intensity === 0 : mode === 'day' || light.intensity > 1, light.name);
    }
  }
});

test('the cat is visible on the bed in the first frame and follows without being called', () => {
  const { THREE, ConnectedApartment, model, owner, nav, tick, ObitaExperience } = apartment();
  const room = model.userData.roomGroups[0];
  const start = room.userData.preferredSpawn;
  const viewer = { pos: nav.nearest(new THREE.Vector3(start.x, 1.62, start.z), .13, room.name), pose: 'stand', yaw: 0 };
  const camera = new THREE.PerspectiveCamera(55, 1.6, .035, 200);
  camera.position.copy(viewer.pos);
  camera.lookAt(room.userData.preferredLook);
  camera.updateMatrixWorld(true);
  const cat = owner.runtime.debug().cat;
  const projected = cat.position.clone().add(new THREE.Vector3(0, .23, 0)).project(camera);
  assert.ok(Math.abs(projected.x) < .8 && Math.abs(projected.y) < .8 && projected.z < 1, 'cat must be comfortably inside the opening frame');
  assert.ok(cat.position.y > .5, 'cat greets the visitor on the bed');
  assert.equal(ConnectedApartment.catVisible(THREE,cat,camera,nav),true,'visible bed cat must not need a duplicate inset');
  for (let i = 0; i < 120; i++) tick(viewer);
  assert.ok(cat.position.y > .5, 'cat stays visible until the visitor starts walking');
  viewer.pos.z -= .6;
  for (let i = 0; i < 900; i++) tick(viewer);
  assert.equal(ObitaExperience.state().catFollowing, true);
  assert.ok(cat.position.y < .1, 'cat jumps down automatically');
  assert.ok(nav.free(cat.position.x, cat.position.z, nav.catRadius));
  assert.ok(Math.hypot(cat.position.x-viewer.pos.x, cat.position.z-viewer.pos.z) < 1.2, JSON.stringify({cat:cat.position,viewer:viewer.pos,route:owner.runtime.debug().route}));
});

test('the following cat moves to the front after the visitor turns, without crossing furniture', () => {
  const { THREE, owner, nav, tick } = apartment();
  const cat=owner.runtime.debug().cat;
  const viewer={pos:nav.nearest(new THREE.Vector3(2.2,1.62,4.25),.13,rooms[2].id),pose:'stand',yaw:0};
  for(let i=0;i<1200;i++)tick(viewer);
  viewer.yaw=Math.PI;
  for(let i=0;i<900;i++){
    const before=cat.position.clone();tick(viewer);
    assert.ok(nav.free(cat.position.x,cat.position.z,nav.catRadius));
    assert.ok(cat.position.distanceTo(before)<.035,'following must not teleport the cat');
  }
  assert.ok(cat.position.z>viewer.pos.z+.2,'cat moves ahead in the new viewing direction');
});

test('the cat visibility check detects a turn away and furniture hiding the cat', () => {
  const context = createContext({ atob, performance, console }); context.window=context;
  for (const script of scripts) script.runInContext(context);
  const { THREE: T, ConnectedApartment: A } = context;
  const cat=new T.Group(); cat.position.set(0,0,-2); cat.updateMatrixWorld(true);
  const camera=new T.PerspectiveCamera(60,1.6,.035,200); camera.position.set(0,1.62,0);
  camera.lookAt(0,.25,-2); camera.updateMatrixWorld(true);
  const blocks=[]; const nav={objects:()=>blocks,onFloor:()=>true};
  assert.equal(A.catVisible(T,cat,camera,nav),true);
  camera.lookAt(0,1.62,2); camera.updateMatrixWorld(true);
  assert.equal(A.catVisible(T,cat,camera,nav),false,'a cat behind the viewer needs the companion window');
  camera.lookAt(0,.25,-2); camera.updateMatrixWorld(true);
  blocks.push({box:new T.Box3(new T.Vector3(-1,0,-1.3),new T.Vector3(1,2,-.7))});
  assert.equal(A.catVisible(T,cat,camera,nav),false,'furniture occlusion needs the companion window');
});
