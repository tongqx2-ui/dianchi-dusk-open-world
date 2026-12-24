// Dianchi Dusk: walk or drive a 1996 lakeside village at sunset and
// light the eight sky lanterns between the dock and the pagoda.
import * as THREE from '../vendor/three.min.js';
import { WORLD, buildWorld, lightLantern, roadXAt } from './world.js';
import { buildBoy, animateBoy, buildTruck, setHeadlights } from './actors.js';
import { Interface, Ambience } from './interface.js';
import { buildVillagers, updateVillagers, buildDog, updateDog, buildPostcards,
  buildRaceGates, buildSkyExtras, buildFireflies, updateFireflies, buildBeacon,
  buildMarket, buildTerracesAndBridge, Score } from './expansion.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1600);
const world = buildWorld(scene);
const ui = new Interface();
const ambience = new Ambience();
const score = new Score();
const villagers = buildVillagers(scene);
const dog = buildDog(scene);
const postcards = buildPostcards(scene);
const gates = buildRaceGates(scene);
const skyExtras = buildSkyExtras(scene);
const fireflies = buildFireflies(scene);
const beacon = buildBeacon(scene);
buildMarket(scene, world.colliders);
const scenery = buildTerracesAndBridge(scene, world.colliders);

const boy = buildBoy();
boy.group.position.set(-34, 0, 52);
scene.add(boy.group);

const truck = buildTruck();
truck.group.position.set(roadXAt(58) - 1, 0, 58);
truck.group.rotation.y = Math.PI; // nose pointing north, up the road
scene.add(truck.group);

const state = {
  keys: new Set(),
  yaw: 2.55, pitch: 0.34, dist: 15,
  vy: 0, grounded: true, facing: Math.PI,
  driving: false, cinema: false, cinemaAngle: 0,
  litCount: 0, finaleDone: false, finaleT: 0,
  velocity: new THREE.Vector3(),
  postcards: 0, raceGate: 0, raceStart: 0, raceBest: 0, talking: null,
  startTime: performance.now(), stepAcc: 0, nightK: 0,
};

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') ev.preventDefault();
  if (ev.repeat) return;
  state.keys.add(ev.code);
  if (ev.code === 'KeyE') toggleTruck();
  if (ev.code === 'KeyC') {
    state.cinema = !state.cinema;
    ui.showToast(state.cinema ? 'Cinema camera' : 'Follow camera', 1.4);
  }
  if (ev.code === 'KeyM') {
    const on = ambience.toggle(); score.on !== on && score.toggle();
    ui.showToast(on ? 'Music on — lake wind, gulls and a pentatonic tune' : 'Sound off', 1.6);
  }
  if (ev.code === 'KeyF') talk();
  if (ev.code === 'KeyP') { document.body.classList.toggle('photo'); ui.showToast('Photo mode — P to return', 1.4); }
  if (ev.code === 'KeyR') location.reload();
});
window.addEventListener('keyup', (ev) => state.keys.delete(ev.code));

let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (ev) => {
  dragging = true; lastX = ev.clientX; lastY = ev.clientY;
  canvas.setPointerCapture(ev.pointerId);
});
canvas.addEventListener('pointermove', (ev) => {
  if (!dragging) return;
  state.yaw -= (ev.clientX - lastX) * 0.0052;
  state.pitch = THREE.MathUtils.clamp(state.pitch + (ev.clientY - lastY) * 0.004, 0.06, 1.25);
  lastX = ev.clientX; lastY = ev.clientY;
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('wheel', (ev) => {
  state.dist = THREE.MathUtils.clamp(state.dist + Math.sign(ev.deltaY) * 1.6, 6, 34);
}, { passive: true });

function toggleTruck() {
  const boyPos = boy.group.position, truckPos = truck.group.position;
  if (state.driving) {
    state.driving = false;
    setHeadlights(truck, false);
    boy.group.visible = true;
    const side = new THREE.Vector3(2.1, 0, 0).applyEuler(truck.group.rotation);
    boyPos.copy(truckPos).add(side); boyPos.y = 0;
    ui.showToast('Back on foot', 1.3);
  } else if (boyPos.distanceTo(truckPos) < 4.6) {
    state.driving = true;
    setHeadlights(truck, true);
    boy.group.visible = false;
    ui.showToast('The old red pickup coughs awake', 1.8);
  }
}

function collide(pos, radius) {
  const half = WORLD.size / 2 - 4;
  pos.x = THREE.MathUtils.clamp(pos.x, WORLD.lakeEdgeX - 14, half);
  pos.z = THREE.MathUtils.clamp(pos.z, -half, half);
  for (const c of world.colliders) {
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const d2 = dx * dx + dz * dz, min = c.r + radius;
    if (d2 < min * min && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      pos.x = c.x + dx / d * min;
      pos.z = c.z + dz / d * min;
    }
  }
}

const forward = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3();

function updateBoy(dt) {
  const k = state.keys;
  forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
  right.set(-forward.z, 0, forward.x);
  wish.set(0, 0, 0);
  if (k.has('KeyW') || k.has('ArrowUp')) wish.add(forward);
  if (k.has('KeyS') || k.has('ArrowDown')) wish.sub(forward);
  if (k.has('KeyD') || k.has('ArrowRight')) wish.add(right);
  if (k.has('KeyA') || k.has('ArrowLeft')) wish.sub(right);
  const running = k.has('ShiftLeft') || k.has('ShiftRight');
  const topSpeed = running ? 9.2 : 5.4;
  if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(topSpeed);
  state.velocity.x = THREE.MathUtils.damp(state.velocity.x, wish.x, 9, dt);
  state.velocity.z = THREE.MathUtils.damp(state.velocity.z, wish.z, 9, dt);
  const pos = boy.group.position;
  pos.x += state.velocity.x * dt;
  pos.z += state.velocity.z * dt;
  collide(pos, 0.55);

  if (k.has('Space') && state.grounded) { state.vy = 6.4; state.grounded = false; }
  state.vy -= 17 * dt;
  pos.y += state.vy * dt;
  if (pos.y <= 0) { pos.y = 0; state.vy = 0; state.grounded = true; }

  const speed = Math.hypot(state.velocity.x, state.velocity.z);
  if (speed > 0.4) {
    const target = Math.atan2(state.velocity.x, state.velocity.z);
    let diff = target - state.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.facing += diff * Math.min(1, dt * 11);
    boy.group.rotation.y = state.facing;
  }
  animateBoy(boy, speed, dt, !state.grounded);
  if (speed > 1 && state.grounded) {
    state.stepAcc += speed * dt;
    if (state.stepAcc > 2.6) { state.stepAcc = 0; score.footstep(running); }
  }
  return speed;
}

function updateTruck(dt) {
  const k = state.keys;
  const throttle = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) -
                   (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  const steerIn = (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) -
                  (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0);
  truck.speed += throttle * (throttle > 0 ? 11 : 15) * dt;
  truck.speed -= truck.speed * 0.55 * dt;              // rolling drag
  if (!throttle) truck.speed -= truck.speed * 0.8 * dt;
  truck.speed = THREE.MathUtils.clamp(truck.speed, -9, 27);
  if (Math.abs(truck.speed) < 0.04 && !throttle) truck.speed = 0;
  truck.steer = THREE.MathUtils.damp(truck.steer, steerIn * 0.52, 7, dt);
  const grip = THREE.MathUtils.clamp(Math.abs(truck.speed) / 6, 0, 1);
  truck.group.rotation.y += truck.steer * grip * Math.sign(truck.speed || 1) * dt * 1.35;
  const dir = new THREE.Vector3(0, 0, 1).applyEuler(truck.group.rotation);
  truck.group.position.addScaledVector(dir, truck.speed * dt);
  collide(truck.group.position, 1.7);
  truck.group.position.y = Math.abs(truck.speed) > 2
    ? Math.abs(Math.sin(performance.now() * 0.018)) * 0.035 : 0;
  for (const wheel of truck.wheels) wheel.rotation.x += truck.speed * dt / 0.46;
  camera.fov = THREE.MathUtils.damp(camera.fov, 58 + Math.abs(truck.speed) * 0.55, 4, dt);
  camera.updateProjectionMatrix();
  ui.setSpeed(truck.speed * 3.6, true);
}

function nearestVillager() {
  let best = null, bd = 4.2;
  for (const n of villagers) {
    const d = boy.group.position.distanceTo(n.group.position);
    if (d < bd) { bd = d; best = n; }
  }
  return state.driving ? null : best;
}
function talk() {
  const n = state.talking || nearestVillager();
  const box = document.getElementById('dialogue');
  if (!n) { box.hidden = true; state.talking = null; return; }
  if (state.talking === n && n.lineIdx >= n.lines.length) {
    box.hidden = true; state.talking = null; n.lineIdx = 0; return;
  }
  state.talking = n;
  document.getElementById('dlg-name').textContent = n.name;
  document.getElementById('dlg-text').textContent = n.lines[n.lineIdx % n.lines.length];
  n.lineIdx++;
  box.hidden = false;
}
function sideQuestText() {
  const race = state.raceBest ? `best ${state.raceBest.toFixed(1)}s` : 'race the teal gates';
  document.getElementById('side-quests').textContent =
    `✉ ${state.postcards}/12 postcards · 🏁 ${race} · 💬 F talk to villagers`;
}
function checkQuests(dt, t) {
  const hero = state.driving ? truck.group.position : boy.group.position;
  for (const card of postcards) {
    if (card.taken) continue;
    card.group.rotation.y = t * 1.6 + card.index;
    card.group.position.y = 1.25 + Math.sin(t * 2 + card.index * 1.7) * 0.16;
    if (hero.distanceTo(card.pos) < (state.driving ? 3.6 : 2.1)) {
      card.taken = true; card.group.visible = false; state.postcards++;
      score.collect(); sideQuestText();
      ui.showToast(`✉ Postcard ${state.postcards}/12 — ${card.caption}`, 3);
    }
  }
  const gate = gates[state.raceGate];
  gates.forEach((g, i) => {
    g.ringMat.emissiveIntensity = i === state.raceGate ? 2.4 + Math.sin(t * 5) * 0.8 : 0.55;
    g.ring.rotation.z = t * (i === state.raceGate ? 0.7 : 0.15);
  });
  if (gate && hero.distanceTo(gate.pos) < 4.6) {
    if (state.raceGate === 0) { state.raceStart = t; ui.showToast('🏁 Race started — follow the teal gates south!', 2.4); }
    state.raceGate++;
    score.collect();
    if (state.raceGate >= gates.length) {
      const secs = t - state.raceStart;
      if (!state.raceBest || secs < state.raceBest) state.raceBest = secs;
      state.raceGate = 0; sideQuestText(); score.fanfare();
      ui.showToast(`🏁 Finished in ${secs.toFixed(1)}s — Mei chalks it on her board!`, 3.6);
    } else ui.showToast(`Gate ${state.raceGate}/${gates.length} · ${(t - state.raceStart).toFixed(1)}s`, 1.6);
  }
  // Beacon over the next unlit lantern.
  const next = world.posts.find((post) => !post.lit);
  beacon.beam.visible = beacon.arrow.visible = !!next;
  if (next) {
    beacon.beam.position.x = next.worldPos.x; beacon.beam.position.z = next.worldPos.z;
    beacon.arrow.position.set(next.worldPos.x, 6.4 + Math.sin(t * 2.2) * 0.5, next.worldPos.z);
    beacon.arrow.rotation.y = t * 1.8;
  }
  // Dusk deepens: stars and fireflies arrive as lanterns are lit.
  state.nightK = THREE.MathUtils.damp(state.nightK, 0.25 + state.litCount / 8 * 0.75, 0.25, dt);
  skyExtras.starMat.opacity = 0.1 + state.nightK * 0.85;
  for (const c of skyExtras.clouds) { c.position.x += dt * 1.6; if (c.position.x > 620) c.position.x = -620; }
  scenery.sails.rotation.z += dt * 0.35;
  updateFireflies(fireflies, t, state.nightK);
  updateVillagers(villagers, dt, t, hero);
  updateDog(dog, dt, t, hero, state.driving);
  score.setEngine(truck.speed * 3.6, state.driving);
}
function checkLanterns() {
  const hero = state.driving ? truck.group.position : boy.group.position;
  for (const post of world.posts) {
    if (post.lit) continue;
    if (hero.distanceTo(post.worldPos) < (state.driving ? 4.4 : 2.6)) {
      lightLantern(post);
      state.litCount++;
      ambience.chime(state.litCount - 1);
      ui.setLanterns(state.litCount, world.posts.map((p) => p.lit)); sideQuestText();
      if (state.litCount === world.posts.length) startFinale();
      else ui.showToast(`Lantern ${state.litCount} of 8 is lit`);
    }
  }
}

function startFinale() {
  state.finaleDone = true;
  ui.showFinale(); score.fanfare();
  const mins = ((performance.now() - state.startTime) / 60000).toFixed(1);
  document.getElementById('finale-score').textContent =
    `✉ ${state.postcards}/12 postcards · 🏁 ${state.raceBest ? state.raceBest.toFixed(1) + 's best race' : 'race unrun'} · ⏱ ${mins} min · R to play again`;
  ui.showToast('The village lets go at once', 4);
  // Every floating lantern on the lake rises into the dusk.
  for (const lamp of world.floating.items) lamp.userData.rising = 0.6 + Math.random() * 1.5;
}

function updateFinale(dt) {
  if (!state.finaleDone) return;
  state.finaleT += dt;
  for (const lamp of world.floating.items) {
    if (lamp.userData.rising) {
      lamp.position.y += lamp.userData.rising * dt;
      lamp.position.x += dt * 1.1;
      lamp.userData.baseY = lamp.position.y;
    }
  }
}

const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
function updateCamera(dt, t) {
  const hero = state.driving ? truck.group.position : boy.group.position;
  camTarget.copy(hero); camTarget.y += state.driving ? 2.2 : 1.7;
  if (state.cinema) {
    state.cinemaAngle += dt * 0.11;
    const r = 30 + Math.sin(t * 0.05) * 9;
    camPos.set(hero.x + Math.cos(state.cinemaAngle) * r,
               9 + Math.sin(t * 0.13) * 3.5,
               hero.z + Math.sin(state.cinemaAngle) * r);
    camera.position.lerp(camPos, Math.min(1, dt * 2.2));
  } else {
    const dist = state.driving ? state.dist + 5 : state.dist;
    camPos.set(
      hero.x + Math.sin(state.yaw) * Math.cos(state.pitch) * dist,
      hero.y + Math.sin(state.pitch) * dist + 1.6,
      hero.z + Math.cos(state.yaw) * Math.cos(state.pitch) * dist);
    camera.position.lerp(camPos, Math.min(1, dt * 7));
  }
  camera.lookAt(camTarget);
}

// Screenshot staging: ?shot=1 village street, 2 lakeshore, 3 driving.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === '1') {
  boy.group.position.set(roadXAt(34) - 2, 0, 34);
  boy.group.rotation.y = Math.PI + 0.5; state.facing = boy.group.rotation.y;
  state.yaw = 0.5; state.pitch = 0.26; state.dist = 12.5;
  lightLantern(world.posts[3]); lightLantern(world.posts[2]);
  state.litCount = 2;
} else if (shot === '2') {
  boy.group.position.set(-36, 0, 50);
  boy.group.rotation.y = -Math.PI / 2 + 0.4; state.facing = boy.group.rotation.y;
  state.yaw = 1.95; state.pitch = 0.2; state.dist = 14;
  lightLantern(world.posts[0]); state.litCount = 1;
} else if (shot === '3') {
  truck.group.position.set(roadXAt(-30), 0, -30);
  truck.group.rotation.y = Math.PI + 0.35;
  boy.group.visible = false; state.driving = true;
  setHeadlights(truck, true);
  state.yaw = 0.85; state.pitch = 0.26; state.dist = 12;
  lightLantern(world.posts[4]); lightLantern(world.posts[5]);
  state.litCount = 2;
}
ui.setLanterns(state.litCount, world.posts.map((p) => p.lit)); sideQuestText();
camera.position.set(boy.group.position.x + 12, 8, boy.group.position.z + 14);

// Golden dust hanging in the last light over the road.
const dustGeo = new THREE.BufferGeometry();
{
  const pts = [];
  for (let i = 0; i < 420; i++) {
    pts.push(-40 + Math.random() * 190, 0.4 + Math.random() * 7, -190 + Math.random() * 380);
  }
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
}
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xffd9a0, size: 0.14, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(dust);

const clock = new THREE.Clock();
let elapsed = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  for (const update of world.clock) update(elapsed);
  dust.rotation.y = elapsed * 0.004;
  dust.position.y = Math.sin(elapsed * 0.24) * 0.35;
  if (state.driving) updateTruck(dt); else { updateBoy(dt); ui.setSpeed(0, false); }
  checkLanterns();
  checkQuests(dt, elapsed);
  updateFinale(dt);
  updateCamera(dt, elapsed);
  const hero = state.driving ? truck.group.position : boy.group.position;
  ui.setHeading(state.yaw + Math.PI);
  ui.drawMinimap(hero, state.driving ? truck.group.rotation.y : state.facing,
    world.posts.map((p) => p.lit), state.driving ? null : truck.group.position);
  const talker = nearestVillager();
  if (talker && !state.talking) ui.showPrompt(`Press F to talk to ${talker.name}`);
  else if (!state.driving && boy.group.position.distanceTo(truck.group.position) < 4.6) {
    ui.showPrompt('Press E to drive the red pickup');
  } else if (state.driving) {
    ui.showPrompt('W / S drive · A / D steer · E step out');
  } else {
    ui.showPrompt(null);
  }
  renderer.render(scene, camera);
}
frame();
