// Dianchi Dusk expansion: living village, quests, collectibles, race,
// night sky, fireflies and generative music. All procedural, no assets.
import * as THREE from '../vendor/three.min.js';
import { WORLD, roadXAt } from './world.js';

const mat = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function person(shirt, pants, skin = 0xe0aa7e, hat = null) {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.37, 0.8, 12), mat(shirt));
  torso.position.y = 1.12; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), mat(skin, 0.7));
  head.position.y = 1.78; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 10, 0, Math.PI * 2, 0, 1.55), mat(0x241a16, 0.95));
  hair.position.y = 1.83; g.add(hair);
  if (hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.06, 16), mat(hat));
    brim.position.y = 1.98; g.add(brim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.24, 14), mat(hat));
    top.position.y = 2.1; g.add(top);
  }
  const limbs = {};
  for (const side of [-1, 1]) {
    const ap = new THREE.Group(); ap.position.set(side * 0.38, 1.42, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.66, 8), mat(shirt));
    arm.position.y = -0.3; arm.castShadow = true; ap.add(arm); g.add(ap);
    const lp = new THREE.Group(); lp.position.set(side * 0.16, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.74, 8), mat(pants));
    leg.position.y = -0.36; leg.castShadow = true; lp.add(leg); g.add(lp);
    limbs[side < 0 ? 'aL' : 'aR'] = ap; limbs[side < 0 ? 'lL' : 'lR'] = lp;
  }
  return { group: g, limbs, phase: Math.random() * 9 };
}
function walkAnim(p, speed, dt) {
  p.phase += dt * (2 + speed * 1.6);
  const s = Math.sin(p.phase) * Math.min(speed / 4, 1) * 0.7;
  p.limbs.aL.rotation.x = s; p.limbs.aR.rotation.x = -s;
  p.limbs.lL.rotation.x = -s; p.limbs.lR.rotation.x = s;
}

export const NPC_DEFS = [
  { name: 'Grandma A-Lan', x: 24, z: 72, shirt: 0x7a3a4e, pants: 0x3a3444, hat: 0xc8a44e,
    lines: ['Ah, the lantern boy. Eight posts tonight — the lake remembers every one.',
            'Your grandfather lit them in 1962, in worse wind than this.',
            'Mind the gulls at the dock. They steal hats and secrets.'] },
  { name: 'Uncle Shui', x: -38, z: 38, shirt: 0x3f6b5a, pants: 0x4a4238, hat: 0x8a6a4a,
    lines: ['Wind is turning east. Good night for sky lanterns, boy.',
            'Caught three silver fish today. The lake is generous at dusk.',
            'If you take the pickup, ease off near my nets, eh?'] },
  { name: 'Mei the shopkeeper', x: 25, z: 62, shirt: 0xb8302a, pants: 0x33526b,
    lines: ['Popsicles five mao, same as always. You look like you need one.',
            'Race the checkpoints in the pickup and I will chalk your time on my board.',
            'Twelve memory postcards are hidden in the village. Find them all?'] },
  { name: 'Old Chen', x: 58, z: -112, shirt: 0x5e5a6b, pants: 0x3a3a34, hat: 0x6b7a3a,
    lines: ['The pagoda has watched this lake for six hundred years.',
            'Light the last lantern and watch the water. Trust an old man.',
            'Stars come out one by one, like neighbours lighting windows.'] },
  { name: 'Little Tao', x: 14, z: -8, shirt: 0xe8b84e, pants: 0x7a4a34,
    lines: ['Race you to the pagoda! ...Okay, you have the truck. Unfair.',
            'I hid a postcard by the haystack. Or was it the well? Both!',
            'When I grow up I will light a hundred lanterns.'] },
  { name: 'Auntie Fen', x: 34, z: -46, shirt: 0x4a6b8a, pants: 0x5e4230,
    lines: ['Supper smoke, lake wind, lantern light. That is the whole poem.',
            'Your scarf is crooked. There. Now you look like a hero.',
            'Come back tomorrow — I am making rice cakes.'] },
];

export function buildVillagers(scene) {
  const npcs = NPC_DEFS.map((def, i) => {
    const p = person(def.shirt, def.pants, 0xe0aa7e, def.hat);
    p.group.position.set(def.x, 0, def.z);
    // Name marker: a soft floating diamond so players spot talkable folk.
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.16),
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb35c, emissiveIntensity: 2 }));
    mark.position.y = 2.55; p.group.add(mark);
    scene.add(p.group);
    return { ...def, ...p, mark, home: V3(def.x, 0, def.z),
      target: V3(def.x, 0, def.z), wait: i * 1.7, lineIdx: 0, speed: 1.1 + (i % 3) * 0.25 };
  });
  return npcs;
}
export function updateVillagers(npcs, dt, t, heroPos) {
  for (const n of npcs) {
    n.mark.position.y = 2.55 + Math.sin(t * 2.4 + n.phase) * 0.09;
    n.mark.rotation.y = t * 2;
    const toHero = heroPos.distanceTo(n.group.position);
    if (toHero < 3.4) { // stop and face the player
      const a = Math.atan2(heroPos.x - n.group.position.x, heroPos.z - n.group.position.z);
      n.group.rotation.y += (a - n.group.rotation.y) * Math.min(1, dt * 6);
      walkAnim(n, 0, dt);
      continue;
    }
    if (n.wait > 0) { n.wait -= dt; walkAnim(n, 0, dt); continue; }
    const d = n.target.clone().sub(n.group.position); d.y = 0;
    if (d.length() < 0.6) {
      n.wait = 2 + Math.random() * 4;
      n.target.set(n.home.x + (Math.random() - 0.5) * 22, 0, n.home.z + (Math.random() - 0.5) * 22);
      n.target.x = Math.max(WORLD.lakeEdgeX + 6, n.target.x);
    } else {
      d.normalize();
      n.group.position.addScaledVector(d, n.speed * dt);
      n.group.rotation.y = Math.atan2(d.x, d.z);
      walkAnim(n, n.speed, dt);
    }
  }
}

export function buildDog(scene) {
  const g = new THREE.Group();
  const fur = mat(0xc8a44e), dark = mat(0x8a6a34);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), fur);
  body.scale.set(0.85, 0.8, 1.45); body.position.y = 0.52; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), fur);
  head.position.set(0, 0.78, 0.52); head.castShadow = true; g.add(head);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 10), dark);
  snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.72, 0.82); g.add(snout);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), dark);
    ear.position.set(sx * 0.15, 1.02, 0.45); ear.rotation.z = -sx * 0.3; g.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.55, 7), fur);
  tail.position.set(0, 0.72, -0.55); tail.rotation.x = -0.9; g.add(tail);
  const legs = [];
  for (const [lx, lz] of [[-0.18, 0.32], [0.18, 0.32], [-0.18, -0.34], [0.18, -0.34]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.5, 7), dark);
    leg.position.set(lx, 0.25, lz); g.add(leg); legs.push(leg);
  }
  g.position.set(-30, 0, 48); scene.add(g);
  return { group: g, tail, legs, phase: 0 };
}
export function updateDog(dog, dt, t, heroPos, driving) {
  const pos = dog.group.position;
  const goal = heroPos.clone(); goal.x += 2.2; goal.z += 2.2;
  const d = goal.sub(pos); d.y = 0;
  const dist = d.length();
  const speed = driving ? 13 : dist > 9 ? 8.5 : dist > 3 ? 4.2 : 0;
  if (dist > 2.6 && speed > 0) {
    d.normalize(); pos.addScaledVector(d, Math.min(speed * dt, dist - 2.2));
    dog.group.rotation.y = Math.atan2(d.x, d.z);
    dog.phase += dt * speed * 2.4;
    dog.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(dog.phase + (i % 2) * Math.PI) * 0.7; });
    pos.y = Math.abs(Math.sin(dog.phase)) * 0.08;
  } else pos.y = 0;
  dog.tail.rotation.z = Math.sin(t * 9) * 0.55;
}

export const POSTCARD_SPOTS = [
  [-44, 52, 'The dock, where every journey starts'],
  [-18, 104, 'Reeds taller than a boy'],
  [22, 80, 'Grandma A-Lan\'s courtyard'],
  [36, 58, 'Behind the village shop'],
  [4, 34, 'The old well, still cold'],
  [40, 6, 'Haystacks at harvest dusk'],
  [2, -34, 'Power lines humming home'],
  [44, -52, 'Auntie Fen\'s rice cakes'],
  [18, -88, 'The bend where the road sighs'],
  [62, -96, 'Pagoda steps, worn smooth'],
  [84, -140, 'Behind the pagoda, the whole lake'],
  [-30, -70, 'Where the gulls sleep'],
];
export function buildPostcards(scene) {
  return POSTCARD_SPOTS.map(([x, z, caption], i) => {
    const g = new THREE.Group();
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf6e8d8, emissive: 0xffb35c, emissiveIntensity: 0.55 }));
    card.castShadow = true; g.add(card);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.05), mat(0xb8302a));
    stripe.position.y = 0.14; g.add(stripe);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.86, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = -1.15; g.add(halo);
    g.position.set(x, 1.25, z); scene.add(g);
    return { group: g, caption, index: i, taken: false, pos: V3(x, 0, z) };
  });
}

export const RACE_GATES = [120, 70, 20, -30, -80, -118].map((z) => ({ x: roadXAt(z), z }));
export function buildRaceGates(scene) {
  return RACE_GATES.map(({ x, z }, i) => {
    const g = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x7ad8c8, emissive: 0x2a9a8a, emissiveIntensity: 1.4, transparent: true, opacity: 0.9 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 10, 36), ringMat);
    ring.position.y = 3.4; g.add(ring);
    for (const sx of [-3.4, 3.4]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.4, 7), mat(0x5e4230));
      pole.position.set(sx, 1.7, 0); pole.castShadow = true; g.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.04), mat(i === 5 ? 0x222228 : 0xb8302a));
      flag.position.set(sx + (sx < 0 ? 0.45 : -0.45), 3.15, 0); g.add(flag);
    }
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(roadXAt(z - 10) - roadXAt(z + 10), -20);
    scene.add(g);
    return { group: g, ring, ringMat, pos: V3(x, 0, z), index: i };
  });
}

export function buildSkyExtras(scene) {
  // Stars that fade in as dusk deepens, a low moon, drifting cloud bands.
  const starGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.asin(Math.random() * 0.96);
    pts.push(Math.cos(a) * Math.cos(e) * 820, Math.sin(e) * 820 + 12, Math.sin(a) * Math.cos(e) * 820);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff3cf, size: 2.1, sizeAttenuation: false,
    transparent: true, opacity: 0.12, depthWrite: false, fog: false });
  scene.add(new THREE.Points(starGeo, starMat));

  const moon = new THREE.Mesh(new THREE.CircleGeometry(26, 36),
    new THREE.MeshBasicMaterial({ color: 0xf6ead2, fog: false, transparent: true, opacity: 0.9 }));
  moon.position.set(430, 300, -620); moon.lookAt(0, 40, 0); scene.add(moon);
  const moonGlow = new THREE.Mesh(new THREE.CircleGeometry(52, 36),
    new THREE.MeshBasicMaterial({ color: 0xf6ead2, fog: false, transparent: true, opacity: 0.14, depthWrite: false }));
  moonGlow.position.copy(moon.position); moonGlow.lookAt(0, 40, 0); scene.add(moonGlow);

  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xe88a7a, transparent: true, opacity: 0.34, depthWrite: false, fog: false });
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), cloudMat);
    c.scale.set(46 + Math.random() * 80, 4.5 + Math.random() * 4, 13 + Math.random() * 16);
    c.position.set(-560 + Math.random() * 900, 120 + Math.random() * 130, -560 + Math.random() * 1120);
    scene.add(c); clouds.push(c);
  }
  return { starMat, clouds, moon };
}

export function buildFireflies(scene, count = 260) {
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(count * 3), phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    base[i * 3] = -38 + Math.random() * 180;
    base[i * 3 + 1] = 0.5 + Math.random() * 3.2;
    base[i * 3 + 2] = -190 + Math.random() * 380;
    phase[i] = Math.random() * 9;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const matF = new THREE.PointsMaterial({ color: 0xd8f29a, size: 0.17, transparent: true,
    opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, matF); scene.add(points);
  return { points, base, phase, mat: matF, count };
}
export function updateFireflies(f, t, nightK) {
  f.mat.opacity = nightK * (0.55 + Math.sin(t * 1.7) * 0.3);
  const pos = f.points.geometry.attributes.position;
  for (let i = 0; i < f.count; i++) {
    const p = f.phase[i];
    pos.array[i * 3] = f.base[i * 3] + Math.sin(t * 0.5 + p) * 1.6;
    pos.array[i * 3 + 1] = f.base[i * 3 + 1] + Math.sin(t * 0.9 + p * 2) * 0.45;
    pos.array[i * 3 + 2] = f.base[i * 3 + 2] + Math.cos(t * 0.4 + p) * 1.6;
  }
  pos.needsUpdate = true;
}

export function buildBeacon(scene) {
  // A pillar of light over the next unlit lantern: the route always reads.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 46, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffc87a, transparent: true, opacity: 0.16,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 23; scene.add(beam);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a3c, emissiveIntensity: 2.2 }));
  arrow.rotation.x = Math.PI; scene.add(arrow);
  return { beam, arrow };
}

export function buildMarket(scene, colliders) {
  // Evening market stalls near the shop: striped canopies, lanterns, crates.
  const spots = [[16, 88], [8, 76], [20, 44], [6, 18], [38, -22], [24, -58]];
  const cols = [0xb8302a, 0x3f6b5a, 0xe8b84e, 0x4a6b8a, 0x7a3a4e, 0xa55a22];
  spots.forEach(([x, z], i) => {
    const g = new THREE.Group();
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.5), mat(0x7a5636));
    table.position.y = 0.45; table.castShadow = table.receiveShadow = true; g.add(table);
    for (let k = 0; k < 7; k++) {
      const goods = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 7),
        mat([0xe8b84e, 0xb8302a, 0x7a9a4a, 0xe88a4e][k % 4], 0.65));
      goods.position.set(-1.3 + k * 0.44, 1.02, (k % 2 ? 0.3 : -0.28)); g.add(goods);
    }
    for (const [px, pz] of [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), mat(0x5e4230));
      pole.position.set(px, 1.25, pz); g.add(pole);
    }
    for (let s = 0; s < 6; s++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 2.1),
        mat(s % 2 ? 0xf2e3c2 : cols[i], 0.85));
      strip.position.set(-1.55 + s * 0.62, 2.62, 0); strip.rotation.z = 0.1; strip.castShadow = true; g.add(strip);
    }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 9),
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a3c, emissiveIntensity: 2.4 }));
    lamp.scale.y = 1.25; lamp.position.set(0, 2.15, 0.85); g.add(lamp);
    const glow = new THREE.PointLight(0xffb35c, 42, 17, 1.9);
    glow.position.copy(lamp.position); g.add(glow);
    g.position.set(x, 0, z); g.rotation.y = (i % 2 ? -0.5 : 0.4) + i * 0.22;
    scene.add(g); colliders.push({ x, z, r: 2.1 });
  });
}

export function buildTerracesAndBridge(scene, colliders) {
  // Rice terraces stepping down east of the village, water catching the sky.
  for (let i = 0; i < 6; i++) {
    const w = 150 - i * 13, x = 128 + i * 15;
    const step = new THREE.Mesh(new THREE.BoxGeometry(16, 1.6 + i * 1.15, w),
      mat(i % 2 ? 0x66713c : 0x5d6b35, 1));
    step.position.set(x, (1.6 + i * 1.15) / 2 - 0.4, -20); step.receiveShadow = true; scene.add(step);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(13.5, w - 6),
      new THREE.MeshStandardMaterial({ color: 0x9a6a72, roughness: 0.14, metalness: 0.55 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, 1.25 + i * 1.15, -20); scene.add(water);
  }
  // A small arched stone bridge over the shore path, south of the dock.
  const stone = mat(0x9a8d80, 1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * Math.PI * 0.82;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.42, 2.1), stone);
    seg.position.set(-34, 0.4 + Math.cos(a) * 2.0, 118 + Math.sin(a) * 8.5);
    seg.rotation.x = -a * 0.85; seg.castShadow = seg.receiveShadow = true; scene.add(seg);
    for (const sx of [-1.65, 1.65]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), stone);
      rail.position.set(-34 + sx, seg.position.y + 0.5, seg.position.z); scene.add(rail);
    }
  }
  colliders.push({ x: -34, z: 118, r: 2.6 });
  // Windmill silhouette on the north-east rise, sails turning slow.
  const mill = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.6, 11, 10), mat(0xe8dcc8, 0.95));
  tower.position.y = 5.5; tower.castShadow = true; mill.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.2, 10), mat(0x4c4a52, 0.9));
  cap.position.y = 12; mill.add(cap);
  const sails = new THREE.Group(); sails.position.set(0, 10.6, -2.1);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.6, 0.08), mat(0xf2e3c2, 0.9));
    blade.position.y = 3.0;
    const pivot = new THREE.Group(); pivot.rotation.z = i * Math.PI / 2; pivot.add(blade); sails.add(pivot);
  }
  mill.add(sails);
  mill.position.set(112, 0, 96); mill.rotation.y = 0.6; scene.add(mill);
  colliders.push({ x: 112, z: 96, r: 3.4 });
  return { sails };
}

// Generative pentatonic music + footsteps + engine, all synthesised.
export class Score {
  constructor() { this.ctx = null; this.on = false; this.step = 0; }
  toggle() {
    if (!this.ctx) this.build();
    this.on = !this.on;
    if (this.on) { this.ctx.resume(); this.schedule(); } else this.ctx.suspend();
    return this.on;
  }
  build() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.42;
    const verb = ctx.createConvolver();
    const len = ctx.sampleRate * 1.6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    verb.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.4;
    this.master.connect(ctx.destination);
    this.master.connect(verb); verb.connect(wet); wet.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, gain follows speed.
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    this.engineOsc = [0, 7].map((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55; o.detune.value = det;
      o.connect(lp); o.start(); return o;
    });
    lp.connect(this.engineGain); this.engineGain.connect(this.master);
  }
  note(freq, at, dur = 1.6, vol = 0.13, type = 'triangle') {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(this.master); o.start(at); o.stop(at + dur + 0.05);
  }
  schedule() {
    if (!this.on) return;
    const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
    const melody = [4, 5, 4, 2, 3, 4, -1, 2, 1, 2, 3, -1, 4, 3, 2, 1,
                    0, 1, 2, 3, 4, -1, 5, 4, 3, 2, 1, 2, 0, -1, -1, -1];
    const t = this.ctx.currentTime + 0.08;
    const idx = melody[this.step % melody.length];
    if (idx >= 0) this.note(scale[idx], t, 1.9, 0.11);
    if (this.step % 8 === 0) this.note(scale[0] / 2, t, 3.6, 0.1, 'sine');
    if (this.step % 8 === 4) this.note(scale[3] / 2, t, 3.2, 0.08, 'sine');
    this.step++;
    this.timer = setTimeout(() => this.schedule(), 620);
  }
  footstep(run) {
    if (!this.ctx || !this.on) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const len = ctx.sampleRate * 0.07, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = run ? 900 : 620;
    const g = ctx.createGain(); g.gain.value = run ? 0.16 : 0.1;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start(t);
  }
  setEngine(speedKmh, driving) {
    if (!this.ctx) return;
    const target = this.on && driving ? 0.05 + Math.min(Math.abs(speedKmh) / 90, 1) * 0.09 : 0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    const f = 52 + Math.abs(speedKmh) * 1.5;
    for (const o of this.engineOsc) o.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.1);
  }
  fanfare() {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.note(f, t + i * 0.14, 2.2, 0.14));
  }
  collect() {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    this.note(1174.7, t, 0.9, 0.12); this.note(1568, t + 0.09, 1.2, 0.1);
  }
}
