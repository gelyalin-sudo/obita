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
