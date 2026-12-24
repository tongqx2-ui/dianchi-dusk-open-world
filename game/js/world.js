// World building for Dianchi Dusk: lake, village, pagoda, road and sky.
// Everything is procedural geometry and canvas textures; no external assets.
import * as THREE from '../vendor/three.min.js';

export const WORLD = {
  size: 420,            // playable square, metres
  lakeEdgeX: -46,       // shoreline; water lies west of this line
  roadX: 18,            // the dirt road runs north-south here
  pagoda: new THREE.Vector3(74, 0, -132),
  dock: new THREE.Vector3(-52, 0, 44),
  shop: new THREE.Vector3(30, 0, 66),
};

// Eight lantern posts trace the route: dock, shore, shop, village, pagoda.
export const LANTERN_SPOTS = [
  [-40, 44], [-24, 96], [8, 70], [26, 30],
  [12, -18], [30, -64], [52, -102], [70, -124],
];

const rand = (() => { let s = 19961224; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const pick = (a) => a[Math.floor(rand() * a.length)];

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const plasterTex = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#e8dcc8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${150 + rand() * 60},${125 + rand() * 45},${95 + rand() * 35},.25)`;
    g.fillRect(rand() * w, rand() * h, 2, 2);
  }
  g.fillStyle = 'rgba(120,95,70,.35)'; g.fillRect(0, h - 14, w, 14);
});
const roofTex = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#4c4a52'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 10) {
    g.fillStyle = x % 20 ? '#5a5763' : '#3e3c46'; g.fillRect(x, 0, 5, h);
  }
  for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 2); }
});
const grassTex = () => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#5d6b35'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    g.strokeStyle = `rgba(${70 + rand() * 70},${95 + rand() * 60},${35 + rand() * 30},.8)`;
    const x = rand() * w, y = rand() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 3 - 1.5, y - 3 - rand() * 4); g.stroke();
  }
});
const dirtTex = () => canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(${100 + rand() * 70},${75 + rand() * 50},${45 + rand() * 30},.5)`;
    g.fillRect(rand() * w, rand() * h, 2, 2);
  }
  g.fillStyle = 'rgba(70,50,32,.55)';
  g.fillRect(w * 0.22, 0, 7, h); g.fillRect(w * 0.72, 0, 7, h); // cart ruts
});
const woodTex = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#7a5636'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 18) {
    g.fillStyle = 'rgba(40,24,12,.6)'; g.fillRect(0, y, w, 2);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = 'rgba(60,38,20,.45)';
      const yy = y + 3 + rand() * 13;
      g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w / 3, yy + 2, w / 2, yy - 2, w, yy); g.stroke();
    }
  }
});
function signTexture(text, bg, fg) {
  return canvasTexture(256, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = fg; g.font = 'bold 46px "Songti SC", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

export function buildSkyAndLights(scene) {
  scene.fog = new THREE.FogExp2(0x8a5a63, 0.0016);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { sunDir: { value: new THREE.Vector3(-0.72, 0.14, -0.35).normalize() } },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vDir; uniform vec3 sunDir;
        void main(){
          float h = clamp(vDir.y, -0.08, 1.0);
          vec3 horizon = vec3(0.99, 0.55, 0.32);
          vec3 mid = vec3(0.62, 0.34, 0.45);
          vec3 zenith = vec3(0.16, 0.15, 0.34);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
          col = mix(col, zenith, smoothstep(0.2, 0.75, h));
          float sun = pow(max(dot(normalize(vDir), sunDir), 0.0), 220.0);
          float glow = pow(max(dot(normalize(vDir), sunDir), 0.0), 6.0);
          col += vec3(1.0, 0.62, 0.3) * glow * 0.55 + vec3(1.0, 0.8, 0.55) * sun * 2.4;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffb37a, 2.6);
  sun.position.set(-180, 62, -88);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -190; sun.shadow.camera.right = 190;
  sun.shadow.camera.top = 190; sun.shadow.camera.bottom = -190;
  sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x8d7bb8, 0x4a3a2c, 0.85));
  const fill = new THREE.DirectionalLight(0x7a86c8, 0.35);
  fill.position.set(120, 90, 140); scene.add(fill);
  return sun;
}

function buildGround(scene) {
  const grass = grassTex(); grass.repeat.set(46, 46);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.size + 260, WORLD.size + 260),
    new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  // Sandy shore strip where the village meets the water.
  const shore = new THREE.Mesh(
    new THREE.PlaneGeometry(17, WORLD.size + 120),
    new THREE.MeshStandardMaterial({ color: 0xa98a64, roughness: 1 }));
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(WORLD.lakeEdgeX + 6, 0.03, 0); shore.receiveShadow = true;
  scene.add(shore);

  // Winding dirt road: a ribbon of quads following a gentle S-curve.
  const dirt = dirtTex(); dirt.repeat.set(1, 30);
  const pts = [];
  for (let z = -210; z <= 210; z += 10) pts.push(new THREE.Vector3(WORLD.roadX + Math.sin(z * 0.016) * 13, 0, z));
  const pos = [], uv = [], idx = [];
  pts.forEach((p, i) => {
    const next = pts[Math.min(i + 1, pts.length - 1)], prev = pts[Math.max(i - 1, 0)];
    const dir = next.clone().sub(prev).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(3.4);
    pos.push(p.x - side.x, 0.05, p.z - side.z, p.x + side.x, 0.05, p.z + side.z);
    uv.push(0, i / 2, 1, i / 2);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  roadGeo.setIndex(idx); roadGeo.computeVertexNormals();
  const road = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 }));
  road.receiveShadow = true; scene.add(road);
  return pts;
}

export function roadXAt(z) { return WORLD.roadX + Math.sin(z * 0.016) * 13; }

function buildLake(scene, clock) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(-0.72, 0.14, -0.35).normalize() },
    },
    vertexShader: `varying vec3 vWorld;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `varying vec3 vWorld; uniform float uTime; uniform vec3 uSun;
      float wave(vec2 p){ return sin(p.x*0.55 + uTime*1.1) * sin(p.y*0.42 - uTime*0.8)
        + 0.6*sin(p.x*1.7 - uTime*1.9) * sin(p.y*1.3 + uTime*1.4); }
      void main(){
        vec2 p = vWorld.xz;
        float e = 0.9;
        vec3 n = normalize(vec3(wave(p+vec2(e,0.))-wave(p-vec2(e,0.)), 2.6,
                                wave(p+vec2(0.,e))-wave(p-vec2(0.,e))));
        vec3 view = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(view, n), 0.0), 2.2);
        vec3 deep = vec3(0.10, 0.20, 0.34);
        vec3 skyRef = vec3(0.85, 0.45, 0.42);
        vec3 col = mix(deep, skyRef, 0.25 + fres * 0.65);
        vec3 refl = reflect(-view, n);
        float glitter = pow(max(dot(refl, uSun), 0.0), 90.0);
        col += vec3(1.0, 0.62, 0.32) * glitter * 1.7;
        float dist = length(cameraPosition - vWorld);
        col = mix(col, vec3(0.54, 0.35, 0.39), 1.0 - exp(-dist * 0.0016));
        gl_FragColor = vec4(col, 0.94);
      }`,
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(560, 760), mat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(WORLD.lakeEdgeX - 272, 0.12, 0);
  scene.add(lake);
  clock.push((t) => { mat.uniforms.uTime.value = t; });
}

const plaster = () => new THREE.MeshStandardMaterial({ map: plasterTex(), roughness: 0.95 });
const roofMat = () => new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.9 });
const woodMat = () => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.9 });
const windowGlow = new THREE.MeshStandardMaterial({
  color: 0x3a2a18, emissive: 0xffb35c, emissiveIntensity: 1.5 });

function house(w, d, floors) {
  const g = new THREE.Group();
  const wallH = floors * 2.7;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), plaster());
  body.position.y = wallH / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.9, 4), roofMat());
  roof.position.y = wallH + 0.92; roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.hypot(w, d) * 1.42, 1, d / Math.hypot(w, d) * 1.42);
  roof.castShadow = true; g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.9, 0.08), woodMat());
  door.position.set(-w / 4, 0.95, d / 2 + 0.03); g.add(door);
  for (let f = 0; f < floors; f++) for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.06),
      rand() > 0.35 ? windowGlow : woodMat());
    win.position.set(sx * w / 4, 1.55 + f * 2.7, d / 2 + 0.03); g.add(win);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.08), woodMat());
    frameV.position.copy(win.position); frameV.position.z += 0.01; g.add(frameV);
  }
  if (rand() > 0.45) { // chimney, smoke added by caller list
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x8a6a58, roughness: 1 }));
    chim.position.set(w / 3, wallH + 1.35, -d / 5); chim.castShadow = true; g.add(chim);
    g.userData.chimney = chim.position.clone();
  }
  return g;
}

function buildVillage(scene, colliders, clock) {
  const smokeSpots = [];
  for (let i = 0; i < 30; i++) {
    const z = -168 + i * 11.6 + rand() * 5;
    const side = i % 3 === 2 ? -1 : 1;
    const x = roadXAt(z) + side * (13 + rand() * 17);
    if (x < WORLD.lakeEdgeX + 16) continue;
    if (Math.hypot(x - WORLD.pagoda.x, z - WORLD.pagoda.z) < 26) continue;
    const h = house(5.5 + rand() * 3.5, 5 + rand() * 3, rand() > 0.55 ? 2 : 1);
    h.position.set(x, 0, z);
    h.rotation.y = (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (rand() - 0.5) * 0.35;
    scene.add(h);
    colliders.push({ x, z, r: 4.6 });
    if (h.userData.chimney) {
      const p = h.userData.chimney.clone().applyEuler(h.rotation).add(h.position);
      smokeSpots.push(p);
    }
    if (rand() > 0.5) { // courtyard wall + haystack
      const wall = new THREE.Mesh(new THREE.BoxGeometry(7, 1.15, 0.28), plaster());
      wall.position.set(x - side * 5.4, 0.58, z + 2.6); wall.castShadow = wall.receiveShadow = true;
      scene.add(wall);
      const hay = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 9),
        new THREE.MeshStandardMaterial({ color: 0xc8a44e, roughness: 1 }));
      hay.position.set(x - side * 4.4, 1.05, z - 3.4); hay.castShadow = true; scene.add(hay);
    }
  }
  // Cooking smoke: soft sprites drifting up from chimneys.
  const puffTex = canvasTexture(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(232,216,228,0.85)');
    grad.addColorStop(1, 'rgba(232,216,228,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  const smokeMat = new THREE.SpriteMaterial({
    map: puffTex, transparent: true, opacity: 0.4, depthWrite: false });
  const puffs = [];
  for (const spot of smokeSpots.slice(0, 12)) for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(smokeMat);
    s.userData = { spot, phase: rand() };
    scene.add(s); puffs.push(s);
  }
  clock.push((t) => {
    for (const s of puffs) {
      const k = (t * 0.07 + s.userData.phase) % 1;
      s.position.set(s.userData.spot.x + k * 3.2, s.userData.spot.y + k * 6.5, s.userData.spot.z + k * 1.1);
      const sc = 1 + k * 3.4; s.scale.set(sc, sc, 1);
    }
  });

  // The village shop: red sign, awning, crates, popsicle poster.
  const shop = house(8.5, 6.5, 1);
  shop.position.copy(WORLD.shop); shop.rotation.y = -Math.PI / 2 - 0.12;
  scene.add(shop); colliders.push({ x: WORLD.shop.x, z: WORLD.shop.z, r: 5.4 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 0.12),
    new THREE.MeshStandardMaterial({ map: signTexture('村口小卖部', '#a52a22', '#ffe9c4'), roughness: 0.8 }));
  sign.position.set(WORLD.shop.x - 3.6, 3.15, WORLD.shop.z); sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 6.4),
    new THREE.MeshStandardMaterial({ color: 0x3f6b5a, roughness: 0.9, side: THREE.DoubleSide }));
  awning.position.set(WORLD.shop.x - 4.1, 2.35, WORLD.shop.z); awning.rotation.z = 0.62;
  awning.castShadow = true; scene.add(awning);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3),
    new THREE.MeshStandardMaterial({ map: signTexture('冰棍五毛', '#f2e3c2', '#a52a22'), roughness: 0.9 }));
  poster.position.set(WORLD.shop.x - 3.32, 1.5, WORLD.shop.z + 2.2); poster.rotation.y = -Math.PI / 2;
  scene.add(poster);
  for (let i = 0; i < 5; i++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.72), woodMat());
    crate.position.set(WORLD.shop.x - 4.3 + rand() * 0.7, 0.25 + (i > 2 ? 0.52 : 0),
      WORLD.shop.z - 2.6 + i * 0.85);
    crate.rotation.y = rand() * 0.7; crate.castShadow = true; scene.add(crate);
  }
}

function buildPagoda(scene, colliders) {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x9a8d80, roughness: 1 });
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(17, 26, 5.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x66713c, roughness: 1 }));
  hill.position.y = 2.4; hill.receiveShadow = true; g.add(hill);
  for (let s = 0; s < 9; s++) { // stone steps up the west face
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 4.6), stone);
    step.position.set(-19 + s * 1.55, 0.4 + s * 0.58, 0); step.receiveShadow = true; g.add(step);
  }
  let y = 5.1, w = 7.6;
  for (let floor = 0; floor < 5; floor++) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 2.9, w), plaster());
    tier.position.y = y + 1.45; tier.castShadow = tier.receiveShadow = true; g.add(tier);
    for (const [wx, wz, ry] of [[0, w / 2, 0], [0, -w / 2, Math.PI], [w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 0.08), windowGlow);
      win.position.set(wx, y + 1.5, wz); win.rotation.y = ry; g.add(win);
    }
    const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 0.86, 1.55, 4), roofMat());
    eave.position.y = y + 3.55; eave.rotation.y = Math.PI / 4; eave.castShadow = true; g.add(eave);
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) { // eave lanterns
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a3c, emissiveIntensity: 2.2 }));
      lamp.scale.y = 1.25;
      lamp.position.set(cx * w * 0.58, y + 2.95, cz * w * 0.58); g.add(lamp);
    }
    y += 3.15; w *= 0.84;
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xc8a44e, metalness: 0.65, roughness: 0.35 }));
  spire.position.y = y + 1.9; g.add(spire);
  const beacon = new THREE.PointLight(0xffb35c, 900, 95, 1.9);
  beacon.position.y = y - 2; g.add(beacon);
  g.position.copy(WORLD.pagoda);
  scene.add(g);
  colliders.push({ x: WORLD.pagoda.x, z: WORLD.pagoda.z, r: 8.5 });
}

function buildDockAndBoats(scene, clock) {
  const dock = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 0.35, 3.4), woodMat());
  deck.position.y = 0.85; deck.castShadow = deck.receiveShadow = true; dock.add(deck);
  for (let i = 0; i < 8; i++) for (const sz of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.7, 7), woodMat());
    post.position.set(-14 + i * 4, 0.2, sz); dock.add(post);
  }
  dock.position.set(WORLD.dock.x + 4, 0, WORLD.dock.z);
  scene.add(dock);

  const boats = [];
  for (let i = 0; i < 7; i++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.35, 5.6, 8),
      new THREE.MeshStandardMaterial({ color: pick([0x7a4a34, 0x4a5e6b, 0x8a6a4a]), roughness: 0.85 }));
    hull.rotation.z = Math.PI / 2; hull.scale.z = 0.62; hull.castShadow = true; boat.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.4, 6), woodMat());
    mast.position.y = 2.7; boat.add(mast);
    const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 4.6), new THREE.Vector2(2.9, 0.4)]);
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({ color: 0xf2e6d0, side: THREE.DoubleSide, roughness: 0.9 }));
    sail.position.set(0.08, 0.7, 0); sail.castShadow = true; boat.add(sail);
    boat.position.set(-78 - rand() * 95, 0.35, -130 + i * 42 + rand() * 18);
    boat.rotation.y = rand() * Math.PI * 2;
    boat.userData.phase = rand() * 9;
    scene.add(boat); boats.push(boat);
  }
  clock.push((t) => {
    for (const b of boats) {
      b.position.y = 0.35 + Math.sin(t * 0.8 + b.userData.phase) * 0.14;
      b.rotation.z = Math.sin(t * 0.6 + b.userData.phase) * 0.045;
    }
  });
}

function buildNature(scene) {
  // Trees: instanced trunks and canopies scattered east of the shore.
  const COUNT = 240;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.26, 2.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x5e4230, roughness: 1 }), COUNT);
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: 0x64763a, roughness: 1, flatShading: true }), COUNT);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < COUNT; i++) {
    let x = -34 + rand() * 235, z = -205 + rand() * 410;
    if (Math.abs(x - roadXAt(z)) < 7) x += 12;
    const s = 0.75 + rand() * 1.15;
    e.set(0, rand() * Math.PI, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, 1.3 * s, z), q, new THREE.Vector3(s, s, s));
    trunk.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, (2.6 + 1.5) * s, z), q, new THREE.Vector3(s, s * 1.12, s));
    canopy.setMatrixAt(i, m);
  }
  trunk.castShadow = canopy.castShadow = true;
  scene.add(trunk, canopy);

  // Reeds along the shoreline, grass clumps and wildflowers inland.
  const reed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 2.1, 5),
    new THREE.MeshStandardMaterial({ color: 0x7a8448, roughness: 1 }), 520);
  for (let i = 0; i < 520; i++) {
    const z = -205 + rand() * 410, x = WORLD.lakeEdgeX - 2 + rand() * 7;
    e.set((rand() - 0.5) * 0.24, 0, (rand() - 0.5) * 0.24); q.setFromEuler(e);
    const s = 0.7 + rand() * 0.8;
    m.compose(new THREE.Vector3(x, 0.95 * s, z), q, new THREE.Vector3(s, s, s));
    reed.setMatrixAt(i, m);
  }
  scene.add(reed);

  const flower = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0xe8b84e, roughness: 0.8 }), 260);
  for (let i = 0; i < 260; i++) {
    m.compose(new THREE.Vector3(-30 + rand() * 220, 0.32, -200 + rand() * 400),
      q.identity(), new THREE.Vector3(1, 1, 1));
    flower.setMatrixAt(i, m);
  }
  scene.add(flower);

  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.7, 0),
    new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 1, flatShading: true }), 90);
  for (let i = 0; i < 90; i++) {
    e.set(rand() * 3, rand() * 3, rand() * 3); q.setFromEuler(e);
    const s = 0.4 + rand() * 1.3;
    m.compose(new THREE.Vector3(WORLD.lakeEdgeX - 4 + rand() * 26, 0.25 * s, -205 + rand() * 410),
      q, new THREE.Vector3(s, s * 0.7, s));
    rock.setMatrixAt(i, m);
  }
  rock.castShadow = true; scene.add(rock);

  // Distant western hills across the lake, layered silhouettes.
  for (const [dist, hgt, col, zOff] of [[460, 58, 0x6a5570, -190], [520, 84, 0x55466a, 40],
                                        [640, 118, 0x443c5e, -60], [560, 72, 0x5e4c6e, 230]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(dist * 0.42, 20, 12),
      new THREE.MeshBasicMaterial({ color: col, fog: true }));
    hill.position.set(-dist, -hgt * 0.32, zOff);
    hill.scale.set(1, hgt / (dist * 0.42), 1.9); scene.add(hill);
  }
}

function buildPowerLines(scene, clock) {
  const poleMat = woodMat();
  const tops = [];
  for (let z = -180; z <= 180; z += 36) {
    const x = roadXAt(z) + 6.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.6, 7), poleMat);
    pole.position.set(x, 3.8, z); pole.castShadow = true; scene.add(pole);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.12), poleMat);
    cross.position.set(x, 7.15, z); scene.add(cross);
    tops.push(new THREE.Vector3(x, 7.2, z));
    if (z % 72 === 0) { // street lamp with a warm pool of light
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb35c, emissiveIntensity: 3 }));
      lamp.position.set(x - 0.9, 6.7, z); scene.add(lamp);
      const glow = new THREE.PointLight(0xffb35c, 60, 26, 1.9);
      glow.position.copy(lamp.position); scene.add(glow);
    }
  }
  const wireMat = new THREE.LineBasicMaterial({ color: 0x241a26, transparent: true, opacity: 0.8 });
  for (let i = 0; i < tops.length - 1; i++) for (const off of [-0.85, 0.85]) {
    const a = tops[i].clone(); a.x += off;
    const b = tops[i + 1].clone(); b.x += off;
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 1.15; // sag
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(14)), wireMat));
  }
  clock.push(() => {});
}

function buildGulls(scene, clock) {
  const gulls = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.8 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xc83a2e, roughness: 0.7 });
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bodyMat);
    body.scale.set(1.7, 0.8, 0.8); g.add(body);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), beakMat);
    beak.rotation.z = -Math.PI / 2; beak.position.x = 0.68; g.add(beak);
    const wings = [];
    for (const sz of [-1, 1]) {
      const pivot = new THREE.Group();
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.045, 1.5), bodyMat);
      wing.position.z = sz * 0.8; pivot.add(wing); g.add(pivot); wings.push(pivot);
    }
    g.userData = {
      cx: -70 - rand() * 90, cz: -150 + rand() * 300, r: 16 + rand() * 42,
      h: 13 + rand() * 20, speed: (0.05 + rand() * 0.06) * (rand() > 0.5 ? 1 : -1),
      phase: rand() * 9, wings,
    };
    scene.add(g); gulls.push(g);
  }
  clock.push((t) => {
    for (const g of gulls) {
      const u = g.userData, a = u.phase + t * u.speed;
      g.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.phase) * 1.6, u.cz + Math.sin(a) * u.r);
      g.rotation.y = -a - (u.speed > 0 ? 0 : Math.PI);
      const flap = Math.sin(t * 7 + u.phase * 3) * 0.65;
      u.wings[0].rotation.x = flap; u.wings[1].rotation.x = -flap;
    }
  });
}

export function buildFloatingLanterns(scene, clock, count = 64) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd9a0, emissive: 0xff9a3c, emissiveIntensity: 1.9, roughness: 0.6 });
  const items = [];
  for (let i = 0; i < count; i++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat);
    lamp.scale.y = 1.3;
    lamp.position.set(-62 - rand() * 150, 0.55, -190 + rand() * 380);
    lamp.userData = { phase: rand() * 9, baseY: 0.55 };
    group.add(lamp); items.push(lamp);
  }
  scene.add(group);
  clock.push((t) => {
    for (const lamp of items) {
      lamp.position.y = lamp.userData.baseY + Math.sin(t * 0.9 + lamp.userData.phase) * 0.13;
      lamp.position.x += Math.sin(t * 0.12 + lamp.userData.phase) * 0.0035;
    }
  });
  return { group, items };
}

export function buildLanternPosts(scene) {
  const posts = LANTERN_SPOTS.map(([x, z], i) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.1, 7), woodMat());
    pole.position.y = 1.55; pole.castShadow = true; g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.09), woodMat());
    arm.position.set(0.42, 3.02, 0); g.add(arm);
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xf2e3c2, emissive: 0x000000, emissiveIntensity: 1, roughness: 0.7 });
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 11), shadeMat);
    shade.scale.y = 1.32; shade.position.set(0.85, 2.42, 0); g.add(shade);
    const light = new THREE.PointLight(0xffb35c, 0, 24, 1.8);
    light.position.copy(shade.position); g.add(light);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.72, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; g.add(ring);
    g.position.set(x, 0, z);
    g.rotation.y = rand() * Math.PI * 2;
    scene.add(g);
    return { group: g, shade, shadeMat, light, ring, lit: false, index: i,
             worldPos: new THREE.Vector3(x, 0, z) };
  });
  return posts;
}

export function lightLantern(post) {
  post.lit = true;
  post.shadeMat.emissive.set(0xff9a3c);
  post.shadeMat.emissiveIntensity = 2.4;
  post.light.intensity = 130;
  post.ring.material.opacity = 0.12;
}

export function buildWorld(scene) {
  const clock = [];       // per-frame updaters, called with elapsed seconds
  const colliders = [];   // {x, z, r} circles the player and truck cannot enter
  buildSkyAndLights(scene);
  buildGround(scene);
  buildLake(scene, clock);
  buildVillage(scene, colliders, clock);
  buildPagoda(scene, colliders);
  buildDockAndBoats(scene, clock);
  buildNature(scene);
  buildPowerLines(scene, clock);
  buildGulls(scene, clock);
  const floating = buildFloatingLanterns(scene, clock);
  const posts = buildLanternPosts(scene);
  return { clock, colliders, posts, floating };
}
