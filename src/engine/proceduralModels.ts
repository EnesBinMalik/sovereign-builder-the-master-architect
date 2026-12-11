import * as THREE from 'three';
import { HandToolId, MaterialCategory } from '../types/simulation';
import { MaterialLibrary } from './materials';

function tagShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

export interface ArchitectRig {
  root: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  helmet: THREE.Group;
  jacketMat: THREE.MeshStandardMaterial;
  toolGroup: THREE.Group;
  setTool: (tool: HandToolId) => void;
  setWeathering: (dirtFactor: number) => void;
}

export function createArchitectModel(mats: MaterialLibrary): ArchitectRig {
  const root = new THREE.Group();
  root.name = 'architect_enes_ozturk';

  const jacketMat = mats.architectJacket.clone();
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a78b, roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });

  // Boots & legs (grounded at Y = 0)
  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.2);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.42, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.42, 0);

  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28);
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  bootL.position.set(0, -0.35, 0.03);
  leftLeg.add(bootL);
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootR.position.set(0, -0.35, 0.03);
  rightLeg.add(bootR);
  root.add(leftLeg, rightLeg);

  // Protective engineer jacket torso + high-vis amber vest strips
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), jacketMat);
  torso.position.set(0, 1.08, 0);
  const vestStrip1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.49, 0.07, 0.29),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
  );
  vestStrip1.position.set(0, 0.06, 0);
  const vestStrip2 = vestStrip1.clone();
  vestStrip2.position.set(0, -0.1, 0);
  torso.add(vestStrip1, vestStrip2);

  // Leather tool belt + brass buckle + side pouch
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.31), mats.leatherBelt);
  belt.position.set(0, -0.26, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.04), mats.brassPlaque);
  buckle.position.set(0, 0, 0.15);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.14), mats.leatherBelt);
  pouch.position.set(0.26, -0.04, 0.02);
  belt.add(buckle, pouch);
  torso.add(belt);
  root.add(torso);

  // Head + White Safety Helmet stamped ENES ÖZTÜRK
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 16), skinMat);
  head.position.set(0, 1.54, 0);
  root.add(head);

  const helmet = new THREE.Group();
  helmet.position.set(0, 1.62, 0);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.helmetDecalMat
  );
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.195, 0.025, 18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  brim.position.set(0, 0.01, 0.02);
  helmet.add(dome, brim);
  root.add(helmet);

  // Articulated Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.31, 1.32, 0);
  const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), jacketMat);
  armMeshL.position.set(0, -0.22, 0);
  leftArm.add(armMeshL);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 1.32, 0);
  const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), jacketMat);
  armMeshR.position.set(0, -0.22, 0);
  rightArm.add(armMeshR);

  const toolGroup = new THREE.Group();
  toolGroup.position.set(0, -0.46, 0.12);
  rightArm.add(toolGroup);
  root.add(rightArm);

  const setTool = (tool: HandToolId) => {
    while (toolGroup.children.length > 0) {
      const c = toolGroup.children[0];
      toolGroup.remove(c);
    }
    if (tool === 'none') return;
    if (tool === 'welder') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 10), mats.steelDark);
      handle.rotation.x = Math.PI / 2.5;
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.18, 8), mats.copperPipe);
      nozzle.position.set(0, 0.06, 0.16);
      nozzle.rotation.x = Math.PI / 3;
      toolGroup.add(handle, nozzle);
    } else if (tool === 'sledgehammer') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), mats.timber);
      shaft.rotation.x = Math.PI / 2.4;
      const headM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.09), mats.steelDark);
      headM.position.set(0, 0.14, 0.28);
      toolGroup.add(shaft, headM);
    } else if (tool === 'laser') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.14), mats.machineryOrange);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.02, 0.08);
      toolGroup.add(box, lens);
    } else if (tool === 'chainsaw') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.24), mats.machineryOrange);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.42), mats.brushedSteel);
      bar.position.set(0, -0.02, 0.28);
      toolGroup.add(body, bar);
    } else {
      // Trowel / Chisel / Plumb bob
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), mats.timber);
      grip.rotation.x = Math.PI / 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.18), mats.brushedSteel);
      blade.position.set(0, 0, 0.16);
      toolGroup.add(grip, blade);
    }
    tagShadows(toolGroup, true, false);
  };

  const setWeathering = (dirtFactor: number) => {
    const base = new THREE.Color(0x1e293b);
    const mud = new THREE.Color(0x4a3b2c);
    jacketMat.color.copy(base).lerp(mud, THREE.MathUtils.clamp(dirtFactor, 0, 0.75));
  };

  tagShadows(root);
  return { root, rightArm, leftArm, leftLeg, rightLeg, helmet, jacketMat, toolGroup, setTool, setWeathering };
}

export interface TowerCraneRig {
  root: THREE.Group;
  slewingGroup: THREE.Group;
  trolleyGroup: THREE.Group;
  cableMesh: THREE.Mesh;
  hookGroup: THREE.Group;
  cabAnchor: THREE.Object3D;
  beaconLight: THREE.PointLight;
  carriedBeam: THREE.Group;
  updateKinematics: (slewDeg: number, trolleyDist: number, hoistHeight: number, pendulumAngleX: number, pendulumAngleZ: number) => void;
}

export function createTowerCrane(mats: MaterialLibrary): TowerCraneRig {
  const root = new THREE.Group();
  root.name = 'tower_crane';

  // Concrete ballast pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 4.4), mats.concreteCured);
  pad.position.y = 0.35;
  root.add(pad);

  // Lattice Mast (4 corner chords + diagonal braces)
  const mastHeight = 24;
  const mastGroup = new THREE.Group();
  const cornerOffsets = [
    [-0.65, -0.65],
    [0.65, -0.65],
    [-0.65, 0.65],
    [0.65, 0.65],
  ];
  for (const [cx, cz] of cornerOffsets) {
    const chord = new THREE.Mesh(new THREE.BoxGeometry(0.14, mastHeight, 0.14), mats.craneYellow);
    chord.position.set(cx, mastHeight / 2 + 0.7, cz);
    mastGroup.add(chord);
  }
  for (let y = 1.6; y < mastHeight; y += 2.2) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.42), mats.craneYellow);
    ring.position.y = y;
    mastGroup.add(ring);
  }
  root.add(mastGroup);

  // Slewing Ring & Upper Structure
  const slewingGroup = new THREE.Group();
  slewingGroup.position.y = mastHeight + 0.7;
  root.add(slewingGroup);

  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 16), mats.steelDark);
  slewingGroup.add(turntable);

  // Operator Cabin
  const cabGroup = new THREE.Group();
  cabGroup.position.set(1.25, 1.1, 0.8);
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 1.6), mats.craneYellow);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.2, 1.45), mats.curtainGlass);
  cabGlass.position.set(0.12, 0.15, 0);
  cabGroup.add(cabBody, cabGlass);
  const cabAnchor = new THREE.Object3D();
  cabAnchor.position.set(0.1, 0.25, 0.1);
  cabGroup.add(cabAnchor);
  slewingGroup.add(cabGroup);

  // Cathead Peak + Aviation Beacon
  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.2, 4), mats.craneYellow);
  peak.rotation.y = Math.PI / 4;
  peak.position.y = 3.2;
  slewingGroup.add(peak);

  const beaconMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff2200 })
  );
  beaconMesh.position.y = 5.4;
  slewingGroup.add(beaconMesh);
  const beaconLight = new THREE.PointLight(0xff3300, 1.5, 16);
  beaconLight.position.y = 5.5;
  slewingGroup.add(beaconLight);

  // Main Jib (+X direction, 28m long)
  const jib = new THREE.Mesh(new THREE.BoxGeometry(28, 1.1, 1.2), mats.craneYellow);
  jib.position.set(13.5, 1.5, 0);
  slewingGroup.add(jib);

  // Counter-jib (-X direction, 9m) + Concrete Counterweights
  const counterJib = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.9, 1.2), mats.craneYellow);
  counterJib.position.set(-4.8, 1.4, 0);
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 1.6), mats.concreteCured);
  counterweight.position.set(-7.8, 1.2, 0);
  slewingGroup.add(counterJib, counterweight);

  // Pendant stay cables
  const stayMat = mats.steelDark;
  const stayFront = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 21, 6), stayMat);
  stayFront.position.set(10, 3.6, 0);
  stayFront.rotation.z = Math.PI / 2 - 0.18;
  slewingGroup.add(stayFront);

  // Moving Trolley + Pendulum Cable + Hook
  const trolleyGroup = new THREE.Group();
  trolleyGroup.position.set(12, 0.9, 0);
  const trolleyCar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.3), mats.steelDark);
  trolleyGroup.add(trolleyCar);

  const cablePivot = new THREE.Group();
  cablePivot.position.y = -0.2;
  trolleyGroup.add(cablePivot);

  const cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), mats.steelDark);
  cableMesh.position.y = -0.5;
  cablePivot.add(cableMesh);

  const hookGroup = new THREE.Group();
  const pulleyBlock = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.4), mats.craneYellow);
  const hookMetal = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16, Math.PI * 1.4), mats.steelDark);
  hookMetal.position.y = -0.55;
  hookGroup.add(pulleyBlock, hookMetal);

  // Carried I-beam on hook (toggled visible when hoisting)
  const carriedBeam = new THREE.Group();
  const beamMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 0.38), mats.brushedSteel);
  carriedBeam.add(beamMesh);
  carriedBeam.position.y = -1.1;
  carriedBeam.visible = false;
  hookGroup.add(carriedBeam);

  cablePivot.add(hookGroup);
  slewingGroup.add(trolleyGroup);

  tagShadows(root);

  const updateKinematics = (
    slewDeg: number,
    trolleyDist: number,
    hoistHeight: number,
    pendulumAngleX: number,
    pendulumAngleZ: number
  ) => {
    slewingGroup.rotation.y = THREE.MathUtils.degToRad(slewDeg);
    trolleyGroup.position.x = THREE.MathUtils.clamp(trolleyDist, 5, 26);
    const cableLen = THREE.MathUtils.clamp(24.5 - hoistHeight, 2.0, 22.5);
    cableMesh.scale.y = cableLen;
    cableMesh.position.y = -cableLen / 2;
    hookGroup.position.y = -cableLen;
    cablePivot.rotation.x = pendulumAngleX;
    cablePivot.rotation.z = pendulumAngleZ;
  };

  return {
    root,
    slewingGroup,
    trolleyGroup,
    cableMesh,
    hookGroup,
    cabAnchor,
    beaconLight,
    carriedBeam,
    updateKinematics,
  };
}

export interface ExcavatorRig {
  root: THREE.Group;
  houseGroup: THREE.Group;
  boomPivot: THREE.Group;
  stickPivot: THREE.Group;
  bucketPivot: THREE.Group;
  cabAnchor: THREE.Object3D;
  updatePose: (x: number, z: number, groundY: number, yawDeg: number, boomDeg: number, stickDeg: number, bucketDeg: number) => void;
}

export function createExcavator(mats: MaterialLibrary): ExcavatorRig {
  const root = new THREE.Group();
  root.name = 'hydraulic_excavator';

  // Dual Tracks
  const trackGeo = new THREE.BoxGeometry(0.7, 0.72, 4.1);
  const leftTrack = new THREE.Mesh(trackGeo, mats.rubberTire);
  leftTrack.position.set(-1.15, 0.36, 0);
  const rightTrack = new THREE.Mesh(trackGeo, mats.rubberTire);
  rightTrack.position.set(1.15, 0.36, 0);
  const undercarriage = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.38, 2.6), mats.steelDark);
  undercarriage.position.y = 0.45;
  root.add(leftTrack, rightTrack, undercarriage);

  // Rotating House
  const houseGroup = new THREE.Group();
  houseGroup.position.y = 0.85;
  root.add(houseGroup);

  const engineBay = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 3.2), mats.machineryOrange);
  engineBay.position.set(0, 0.65, -0.35);
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.15, 0.9), mats.steelDark);
  counterweight.position.set(0, 0.65, -1.85);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 10), mats.steelDark);
  exhaust.position.set(-0.6, 1.6, -1.3);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 1.65), mats.steelDark);
  cab.position.set(-0.7, 1.1, 0.55);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 1.55), mats.curtainGlass);
  cabGlass.position.set(0, 0.18, 0.08);
  cab.add(cabGlass);

  const cabAnchor = new THREE.Object3D();
  cabAnchor.position.set(-0.7, 1.35, 0.65);
  houseGroup.add(engineBay, counterweight, exhaust, cab, cabAnchor);

  // Articulated Boom + Hydraulic Cylinder + Stick + Bucket
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.35, 0.9, 0.85);
  houseGroup.add(boomPivot);

  const boomArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 3.8), mats.machineryOrange);
  boomArm.position.set(0, 0.8, 1.65);
  boomArm.rotation.x = -0.45;
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.0, 10), mats.brushedSteel);
  piston.position.set(0, 0.1, 1.1);
  piston.rotation.x = Math.PI / 2 - 0.55;
  boomPivot.add(boomArm, piston);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 1.65, 3.25);
  boomPivot.add(stickPivot);

  const stickArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.6, 0.36), mats.machineryOrange);
  stickArm.position.set(0, -1.15, 0.2);
  stickArm.rotation.x = 0.2;
  stickPivot.add(stickArm);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -2.35, 0.42);
  stickPivot.add(bucketPivot);

  const bucketBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.9), mats.steelDark);
  bucketBody.position.set(0, -0.25, 0.25);
  bucketPivot.add(bucketBody);
  for (let t = -0.32; t <= 0.32; t += 0.16) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), mats.brushedSteel);
    tooth.rotation.x = Math.PI / 2;
    tooth.position.set(t, -0.52, 0.72);
    bucketPivot.add(tooth);
  }

  tagShadows(root);

  const updatePose = (
    x: number,
    z: number,
    groundY: number,
    yawDeg: number,
    boomDeg: number,
    stickDeg: number,
    bucketDeg: number
  ) => {
    root.position.set(x, groundY, z);
    houseGroup.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    boomPivot.rotation.x = THREE.MathUtils.degToRad(boomDeg);
    stickPivot.rotation.x = THREE.MathUtils.degToRad(stickDeg);
    bucketPivot.rotation.x = THREE.MathUtils.degToRad(bucketDeg);
  };

  return { root, houseGroup, boomPivot, stickPivot, bucketPivot, cabAnchor, updatePose };
}

export function createDumpTruck(mats: MaterialLibrary) {
  const root = new THREE.Group();
  root.name = 'dump_truck';

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 6.2), mats.steelDark);
  chassis.position.y = 0.75;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.75, 1.85), mats.machineryOrange);
  cab.position.set(0, 1.75, 2.05);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.75, 0.1), mats.curtainGlass);
  windshield.position.set(0, 2.1, 2.98);
  root.add(chassis, cab, windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.42, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-2.1, -0.7, 2.0]) {
    for (const wx of [-1.18, 1.18]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.rubberTire);
      wheel.position.set(wx, 0.54, wz);
      root.add(wheel);
    }
  }

  const bedPivot = new THREE.Group();
  bedPivot.position.set(0, 1.0, -2.6);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 3.8), mats.craneYellow);
  bed.position.set(0, 0.65, 1.75);
  const soilLoad = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 0.85, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 })
  );
  soilLoad.position.set(0, 1.25, 1.75);
  soilLoad.scale.set(1, 0.6, 1.5);
  bedPivot.add(bed, soilLoad);
  root.add(bedPivot);

  tagShadows(root);
  return { root, bedPivot, soilLoad };
}

export function createMixerTruck(mats: MaterialLibrary) {
  const root = new THREE.Group();
  root.name = 'concrete_mixer_truck';

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.45, 6.4), mats.steelDark);
  chassis.position.y = 0.75;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.8), mats.craneYellow);
  cab.position.set(0, 1.75, 2.2);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.75, 0.1), mats.curtainGlass);
  windshield.position.set(0, 2.1, 3.12);
  root.add(chassis, cab, windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.42, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-2.2, -0.8, 2.1]) {
    for (const wx of [-1.18, 1.18]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.rubberTire);
      wheel.position.set(wx, 0.54, wz);
      root.add(wheel);
    }
  }

  // Rotating drum (LatheGeometry profile)
  const drumPts = [
    new THREE.Vector2(0.01, -1.6),
    new THREE.Vector2(0.85, -1.5),
    new THREE.Vector2(1.15, -0.4),
    new THREE.Vector2(1.12, 0.8),
    new THREE.Vector2(0.58, 1.7),
    new THREE.Vector2(0.01, 1.75),
  ];
  const drumGeo = new THREE.LatheGeometry(drumPts, 20);
  const drum = new THREE.Mesh(drumGeo, mats.concreteCured);
  drum.position.set(0, 2.05, -0.65);
  drum.rotation.x = Math.PI / 2 - 0.25;
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(1.13, 0.07, 8, 24),
    mats.machineryOrange
  );
  stripe.rotation.x = Math.PI / 2;
  drum.add(stripe);
  root.add(drum);

  tagShadows(root);
  return { root, drum };
}

export function createSiteOfficeAndSign(mats: MaterialLibrary) {
  const group = new THREE.Group();
  group.name = 'site_office_and_sign';

  // Site Entrance Sign (Item 1)
  const signGroup = new THREE.Group();
  signGroup.position.set(-14, 0, 14);
  const postGeo = new THREE.CylinderGeometry(0.14, 0.14, 4.2, 10);
  const postL = new THREE.Mesh(postGeo, mats.steelDark);
  postL.position.set(-2.3, 2.1, 0);
  const postR = new THREE.Mesh(postGeo, mats.steelDark);
  postR.position.set(2.3, 2.1, 0);
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 0.18), mats.signBoard);
  board.position.set(0, 2.85, 0);
  signGroup.add(postL, postR, board);
  group.add(signGroup);

  // Enes Öztürk Architect Site Office Container + Open Diegetic Blueprint Deck (Item 25, 41)
  const officeGroup = new THREE.Group();
  officeGroup.position.set(-18, 0, 5);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 5.2), mats.concreteCured);
  slab.position.y = 0.175;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 4.6), mats.steelDark);
  cabin.position.set(-1.2, 1.75, 0);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.18, 5.0), mats.brushedSteel);
  cabinRoof.position.set(0, 3.2, 0);
  const roofSign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.12), mats.signBoard);
  roofSign.position.set(-1.2, 3.85, 0);
  roofSign.rotation.y = Math.PI / 2;

  // Covered Open-Air Diegetic Ozalit Plan Table
  const tableLegGeo = new THREE.BoxGeometry(0.12, 0.95, 0.12);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.6), mats.timber);
  tableTop.position.set(1.9, 1.1, 0);
  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(tableLegGeo, mats.timber);
      leg.position.set(1.9 + lx, 0.62, lz);
      officeGroup.add(leg);
    }
  }
  const blueprintSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.4), mats.blueprintTableMat);
  blueprintSheet.rotation.x = -Math.PI / 2;
  blueprintSheet.position.set(1.9, 1.16, 0);

  // Scale maquette on the table
  const maquette = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.32), mats.cutStone);
  maquette.position.set(2.35, 1.28, -0.25);

  const tableAnchor = new THREE.Object3D();
  tableAnchor.position.set(1.9, 1.16, 0);

  officeGroup.add(slab, cabin, cabinRoof, roofSign, tableTop, blueprintSheet, maquette, tableAnchor);
  group.add(officeGroup);

  tagShadows(group);
  return { group, tableAnchor, officeGroup };
}

export function createLaserLevel(mats: MaterialLibrary) {
  const root = new THREE.Group();
  root.name = 'tripod_laser_level';

  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 1.45, 8), mats.machineryOrange);
    const angle = (i * Math.PI * 2) / 3;
    leg.position.set(Math.cos(angle) * 0.28, 0.65, Math.sin(angle) * 0.28);
    leg.rotation.z = Math.cos(angle) * 0.32;
    leg.rotation.x = -Math.sin(angle) * 0.32;
    root.add(leg);
  }
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12), mats.craneYellow);
  head.position.y = 1.42;
  const laserEmitter = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  laserEmitter.position.y = 1.56;

  // Crosshair laser planes (subtle additive lines)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const beamX = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.04), beamMat);
  beamX.position.y = 1.56;
  const beamZ = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.04), beamMat);
  beamZ.rotation.y = Math.PI / 2;
  beamZ.position.y = 1.56;

  root.add(head, laserEmitter, beamX, beamZ);
  tagShadows(root, true, false);
  return root;
}

export function createFloodlightTower(mats: MaterialLibrary) {
  const root = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.5), mats.machineryOrange);
  base.position.y = 0.35;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10), mats.brushedSteel);
  mast.position.y = 3.4;
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.35), mats.steelDark);
  lampHead.position.set(0, 6.45, 0);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.32, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  bulb.position.set(0, 6.45, 0.18);
  const spot = new THREE.SpotLight(0xfffbeb, 0, 42, Math.PI / 3.2, 0.55, 1.4);
  spot.position.set(0, 6.4, 0.25);
  spot.target.position.set(0, 0, 12);
  root.add(base, mast, lampHead, bulb, spot, spot.target);
  tagShadows(root, true, false);
  return { root, spot, bulb };
}

export function createStructuralElementMesh(category: MaterialCategory, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();

  switch (category) {
    case 'foundation_concrete': {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.8, 3.0), mats.concreteWet.clone());
      slab.position.y = 0.4;
      const formN = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.82, 0.08), mats.timber);
      formN.position.set(0, 0.41, 1.52);
      const formS = formN.clone();
      formS.position.set(0, 0.41, -1.52);
      group.add(slab, formN, formS);
      group.userData = { width: 3.0, height: 0.8, depth: 3.0, mainMesh: slab };
      break;
    }
    case 'rebar_cage': {
      const cage = new THREE.Group();
      for (const rx of [-1.1, 0, 1.1]) {
        for (const rz of [-1.1, 0, 1.1]) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), mats.rebarSteel);
          bar.position.set(rx, 0.68, rz);
          cage.add(bar);
        }
      }
      for (const ry of [0.25, 0.65, 1.05]) {
        const stirrup = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.06, 2.35), mats.rebarSteel);
        stirrup.position.y = ry;
        cage.add(stirrup);
      }
      group.add(cage);
      group.userData = { width: 2.5, height: 1.2, depth: 2.5 };
      break;
    }
    case 'cut_stone': {
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 1.2), mats.cutStone.clone());
      block.position.y = 0.8;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 1.28), mats.keystone);
      cap.position.y = 1.62;
      group.add(block, cap);
      group.userData = { width: 2.4, height: 1.7, depth: 1.2, mainMesh: block };
      break;
    }
    case 'keystone_arch': {
      const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 1.2), mats.cutStone.clone());
      pierL.position.set(-1.6, 1.1, 0);
      const pierR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 1.2), mats.cutStone.clone());
      pierR.position.set(1.6, 1.1, 0);
      group.add(pierL, pierR);
      for (let i = -3; i <= 3; i++) {
        const a = (i / 4) * (Math.PI / 2.2);
        const isKey = i === 0;
        const voussoir = new THREE.Mesh(
          new THREE.BoxGeometry(isKey ? 0.56 : 0.48, isKey ? 0.72 : 0.58, 1.24),
          isKey ? mats.keystone : mats.cutStone
        );
        voussoir.position.set(Math.sin(a) * 1.6, 2.1 + Math.cos(a) * 1.15, 0);
        voussoir.rotation.z = -a;
        group.add(voussoir);
      }
      group.userData = { width: 4.0, height: 3.5, depth: 1.2, mainMesh: pierL };
      break;
    }
    case 'timber_beam': {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.46, 0.46), mats.timber.clone());
      beam.position.y = 0.23;
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.5), mats.steelDark);
      strapL.position.set(-1.5, 0.23, 0);
      const strapR = strapL.clone();
      strapR.position.set(1.5, 0.23, 0);
      group.add(beam, strapL, strapR);
      group.userData = { width: 3.8, height: 0.46, depth: 0.46, mainMesh: beam };
      break;
    }
    case 'steel_ibeam': {
      const web = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.36, 0.1), mats.brushedSteel.clone());
      web.position.y = 0.24;
      const topFlange = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.42), mats.brushedSteel);
      topFlange.position.y = 0.44;
      const botFlange = topFlange.clone();
      botFlange.position.y = 0.04;
      group.add(web, topFlange, botFlange);
      group.userData = { width: 4.2, height: 0.48, depth: 0.42, mainMesh: web };
      break;
    }
    case 'steel_column': {
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.9), mats.steelDark);
      basePlate.position.y = 0.05;
      const web = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.2, 0.1), mats.brushedSteel.clone());
      web.position.y = 1.65;
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.2, 0.08), mats.brushedSteel);
      f1.position.set(0, 1.65, 0.18);
      const f2 = f1.clone();
      f2.position.set(0, 1.65, -0.18);
      group.add(basePlate, web, f1, f2);
      group.userData = { width: 0.9, height: 3.25, depth: 0.9, mainMesh: web };
      break;
    }
    case 'glass_facade': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.14), mats.steelDark);
      frame.position.y = 1.4;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.6, 0.06), mats.curtainGlass.clone());
      glass.position.y = 1.4;
      group.add(frame, glass);
      group.userData = { width: 3.2, height: 2.8, depth: 0.2, mainMesh: frame };
      break;
    }
    case 'utility_pipe': {
      const waterPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.0, 12), mats.pvcPipe);
      waterPipe.rotation.z = Math.PI / 2;
      waterPipe.position.set(0, 0.35, -0.18);
      const copper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 10), mats.copperPipe);
      copper.rotation.z = Math.PI / 2;
      copper.position.set(0, 0.35, 0.18);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.5), mats.steelDark);
      box.position.y = 0.35;
      group.add(waterPipe, copper, box);
      group.userData = { width: 3.0, height: 0.6, depth: 0.6, mainMesh: box };
      break;
    }
    case 'scaffold_bay': {
      for (const sx of [-1.4, 1.4]) {
        for (const sz of [-0.6, 0.6]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), mats.scaffoldSteel);
          post.position.set(sx, 1.4, sz);
          group.add(post);
        }
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 1.25), mats.timber);
      deck.position.y = 2.0;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 0.06), mats.scaffoldSteel);
      rail.position.set(0, 2.75, 0.6);
      group.add(deck, rail);
      group.userData = { width: 2.9, height: 2.8, depth: 1.3, mainMesh: deck };
      break;
    }
    case 'dam_arch': {
      const mono = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 2.6), mats.concreteCured.clone());
      mono.position.y = 1.9;
      const crest = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.35, 1.8), mats.concreteCured);
      crest.position.y = 3.95;
      group.add(mono, crest);
      group.userData = { width: 4.2, height: 4.1, depth: 2.6, mainMesh: mono };
      break;
    }
    case 'cable_pylon': {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 8.5, 0.9), mats.brushedSteel.clone());
      legL.position.set(-1.3, 4.25, 0);
      const legR = legL.clone();
      legR.position.set(1.3, 4.25, 0);
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 0.7), mats.brushedSteel);
      cross1.position.y = 3.2;
      const cross2 = cross1.clone();
      cross2.position.y = 7.6;
      group.add(legL, legR, cross1, cross2);
      group.userData = { width: 3.4, height: 8.5, depth: 1.0, mainMesh: legL };
      break;
    }
    case 'tunnel_rib': {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.24, 8, 18, Math.PI),
        mats.brushedSteel.clone()
      );
      arch.position.y = 0.2;
      const footL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 1.8), mats.concreteCured);
      footL.position.set(-2.6, 0.3, 0);
      const footR = footL.clone();
      footR.position.set(2.6, 0.3, 0);
      group.add(arch, footL, footR);
      group.userData = { width: 5.8, height: 2.9, depth: 1.8, mainMesh: arch };
      break;
    }
    case 'paver_tile': {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 3.4), mats.paver);
      pad.position.y = 0.07;
      group.add(pad);
      group.userData = { width: 3.4, height: 0.14, depth: 3.4, mainMesh: pad };
      break;
    }
    case 'landscape_tree': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 10), mats.leatherBelt);
      trunk.position.y = 0.9;
      const c1 = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 2.2, 9),
        new THREE.MeshStandardMaterial({ color: 0x2f5e36, roughness: 0.88 })
      );
      c1.position.y = 2.4;
      const c2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 1.7, 9),
        new THREE.MeshStandardMaterial({ color: 0x3b7443, roughness: 0.88 })
      );
      c2.position.y = 3.5;
      group.add(trunk, c1, c2);
      group.userData = { width: 2.2, height: 4.3, depth: 2.2, mainMesh: trunk };
      break;
    }
    case 'plaque_monument': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.0), mats.cutStone);
      plinth.position.y = 0.6;
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.12), mats.brassPlaque);
      plaque.position.set(0, 1.38, 0.18);
      plaque.rotation.x = -0.35;
      group.add(plinth, plaque);
      group.userData = { width: 2.2, height: 1.8, depth: 1.0, mainMesh: plinth };
      break;
    }
  }

  tagShadows(group);
  return group;
}
