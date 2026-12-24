// The boy with the red scarf and the village pickup truck.
import * as THREE from '../vendor/three.min.js';

const mat = (color, rough = 0.85) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough });

export function buildBoy() {
  const g = new THREE.Group();
  const skin = mat(0xe0aa7e, 0.7), jacket = mat(0x33526b), trousers = mat(0x4a4238);
  const scarfMat = mat(0xb8302a, 0.75);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.78, 12), jacket);
  torso.position.y = 1.12; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), skin);
  head.position.y = 1.78; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 12, 0, Math.PI * 2, 0, 1.65),
    mat(0x241a16, 0.95));
  hair.position.y = 1.82; g.add(hair);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.095, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2 - 0.25; scarf.position.y = 1.52; g.add(scarf);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.045), scarfMat);
  scarfTail.position.set(0.1, 1.24, -0.34); scarfTail.rotation.x = 0.35; g.add(scarfTail);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), mat(0x6b7a3a));
  pack.position.set(0, 1.16, -0.38); pack.castShadow = true; g.add(pack);

  const limbs = {};
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.38, 1.42, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.66, 9), jacket);
    arm.position.y = -0.3; arm.castShadow = true; armPivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), skin);
    hand.position.y = -0.66; armPivot.add(hand);
    g.add(armPivot);
    limbs[side < 0 ? 'armL' : 'armR'] = armPivot;

    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.16, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.74, 9), trousers);
    leg.position.y = -0.36; leg.castShadow = true; legPivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.32), mat(0x8a3324));
    shoe.position.set(0, -0.72, 0.07); legPivot.add(shoe);
    g.add(legPivot);
    limbs[side < 0 ? 'legL' : 'legR'] = legPivot;
  }
  return { group: g, limbs, scarfTail, walkPhase: 0 };
}

export function animateBoy(boy, speed, dt, airborne) {
  boy.walkPhase += dt * (2.2 + speed * 1.55);
  const swing = Math.min(speed / 5.5, 1) * 0.78;
  const s = Math.sin(boy.walkPhase) * swing;
  if (airborne) {
    boy.limbs.armL.rotation.x = -2.5; boy.limbs.armR.rotation.x = -2.1;
    boy.limbs.legL.rotation.x = 0.55; boy.limbs.legR.rotation.x = -0.35;
  } else {
    boy.limbs.armL.rotation.x = s; boy.limbs.armR.rotation.x = -s;
    boy.limbs.legL.rotation.x = -s; boy.limbs.legR.rotation.x = s;
  }
  boy.scarfTail.rotation.x = 0.35 + Math.min(speed, 9) * 0.075 +
    Math.sin(boy.walkPhase * 0.9) * 0.09;
}

export function buildTruck() {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xa52a22, roughness: 0.32, metalness: 0.15, clearcoat: 0.7 });
  const dark = mat(0x2c2c30, 0.6), chrome = new THREE.MeshStandardMaterial({
    color: 0xb8bcc2, metalness: 0.85, roughness: 0.3 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 2.5), paint);
  bed.position.set(0, 0.92, -1.35); bed.castShadow = true; g.add(bed);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 2.26), mat(0x5e4230));
  bedFloor.position.set(0, 1.3, -1.35); g.add(bedFloor);
  for (let i = 0; i < 3; i++) { // crates riding in the back
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.62), mat(0x8a6a4a));
    crate.position.set(-0.45 + (i % 2) * 0.9, 1.6, -1.9 + Math.floor(i / 2) * 0.95);
    crate.rotation.y = i * 0.24; crate.castShadow = true; g.add(crate);
  }
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.05, 1.7), paint);
  cab.position.set(0, 1.28, 0.75); cab.castShadow = true; g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.62, 1.5),
    new THREE.MeshPhysicalMaterial({ color: 0x2e4256, roughness: 0.12, metalness: 0.4 }));
  glass.position.set(0, 1.98, 0.72); g.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.74), paint);
  roof.position.set(0, 2.35, 0.72); roof.castShadow = true; g.add(roof);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.62, 1.15), paint);
  hood.position.set(0, 1.06, 2.12); hood.castShadow = true; g.add(hood);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.1), chrome);
  grille.position.set(0, 0.92, 2.72); g.add(grille);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.16), chrome);
  bumper.position.set(0, 0.48, 2.78); g.add(bumper);

  const wheels = [];
  for (const [wx, wz] of [[-0.95, 1.85], [0.95, 1.85], [-0.95, -1.75], [0.95, -1.75]]) {
    const pivot = new THREE.Group(); pivot.position.set(wx, 0.46, wz);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 18), dark);
    tyre.rotation.z = Math.PI / 2; tyre.castShadow = true; pivot.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.37, 12), chrome);
    hub.rotation.z = Math.PI / 2; pivot.add(hub);
    g.add(pivot); wheels.push(pivot);
  }

  const beams = [];
  for (const sx of [-0.62, 0.62]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14),
      new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffd9a0, emissiveIntensity: 0.25 }));
    lamp.rotation.x = Math.PI / 2; lamp.position.set(sx, 1.12, 2.72); g.add(lamp);
    const beam = new THREE.SpotLight(0xffd9a0, 0, 46, 0.42, 0.55, 1.4);
    beam.position.set(sx, 1.12, 2.75);
    beam.target.position.set(sx * 1.6, 0.2, 26);
    g.add(beam, beam.target); beams.push({ beam, lamp });
  }
  return { group: g, wheels, beams, speed: 0, steer: 0 };
}

export function setHeadlights(truck, on) {
  for (const { beam, lamp } of truck.beams) {
    beam.intensity = on ? 650 : 0;
    lamp.material.emissiveIntensity = on ? 3.2 : 0.25;
  }
}
