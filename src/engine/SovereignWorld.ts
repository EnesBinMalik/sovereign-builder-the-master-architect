import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BuildToolId,
  CameraMode,
  EnesBuildArchive,
  EnvironmentState,
  HandToolId,
  InspectionState,
  LogisticsState,
  MachineryState,
  MaterialCategory,
  ProjectId,
  SoilAnalysisResult,
  StructuralElement,
  WeatherSeason,
} from '../types/simulation';
import { FoleyAudioEngine } from './audioEngine';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import {
  ArchitectRig,
  createArchitectModel,
  createDumpTruck,
  createExcavator,
  createFloodlightTower,
  createLaserLevel,
  createMixerTruck,
  createSiteOfficeAndSign,
  createStructuralElementMesh,
  createTowerCrane,
  ExcavatorRig,
  TowerCraneRig,
} from './proceduralModels';
import { solveStructuralStatics } from './structuralPhysics';
import { DynamicTerrain } from './terrain';

// Reusable scratch math objects (Zero per-frame GC)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _mat4A = new THREE.Matrix4();
const _colorA = new THREE.Color();

export interface WorldCallbacks {
  onStateSync: (snapshot: WorldSnapshot) => void;
  onNotice: (messageKey: string, extra?: string) => void;
  onSoilSurvey: (result: SoilAnalysisResult) => void;
}

export interface WorldSnapshot {
  projectId: ProjectId;
  elements: StructuralElement[];
  machinery: MachineryState;
  logistics: LogisticsState;
  environment: EnvironmentState;
  inspection: InspectionState;
  cameraMode: CameraMode;
  activeTool: BuildToolId;
  activeMaterial: MaterialCategory;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'dust';
}

export class SovereignWorld {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly audio: FoleyAudioEngine;
  private mats: MaterialLibrary;
  private terrain: DynamicTerrain;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private weldLight: THREE.PointLight;
  private floodlights: Array<{ root: THREE.Group; spot: THREE.SpotLight; bulb: THREE.Mesh }> = [];

  private architect: ArchitectRig;
  private crane: TowerCraneRig;
  private excavator: ExcavatorRig;
  private dumpTruck: ReturnType<typeof createDumpTruck>;
  private mixerTruck: ReturnType<typeof createMixerTruck>;
  private siteOffice: ReturnType<typeof createSiteOfficeAndSign>;
  private laserGroup: THREE.Group;
  private reservoirMesh: THREE.Mesh;
  private pitWaterMesh: THREE.Mesh;
  private turbineWheels: THREE.Mesh[] = [];
  private ruinGroup: THREE.Group;
  private convoyTruck: ReturnType<typeof createDumpTruck>;
  private forestMesh: THREE.InstancedMesh | null = null;
  private placementGhost: THREE.Mesh;

  // Dynamic Particles
  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private sparkPoints: THREE.Points;
  private sparkPositions: Float32Array;
  private particles: Particle[] = [];

  // Simulation State
  private projectId: ProjectId = 'stone_manor';
  private elements: StructuralElement[] = [];
  private elementMeshes = new Map<string, THREE.Group>();
  private ruinsRemaining = 4;

  private activeTool: BuildToolId = 'soil_survey';
  private activeMaterial: MaterialCategory = 'foundation_concrete';
  private cameraMode: CameraMode = 'orbit';
  private floodlightsOn = true;
  private damGatesClosed = false;
  private convoyTestTimer = 0;

  private machinery: MachineryState = {
    craneSlewingDeg: 25,
    craneTrolleyDist: 14,
    craneHoistHeight: 11,
    craneHookLoad: null,
    excavatorYawDeg: -35,
    excavatorBoomDeg: 14,
    excavatorStickDeg: 8,
    excavatorBucketDeg: -10,
    excavatorPosX: -9,
    excavatorPosZ: -6,
    truckBedLoadPct: 20,
    truckDumping: false,
    mixerSpinning: true,
    pumpActive: false,
    fuelPct: 92,
    oilConditionPct: 94,
    hydraulicsHealthPct: 96,
  };

  private logistics: LogisticsState = {
    stoneStock: 80,
    timberStock: 65,
    rebarStock: 90,
    concreteStock: 100,
    budget: 850000,
    spent: 0,
    wastePct: 2.1,
    officeLevel: 1,
  };

  private environment: EnvironmentState = {
    season: 'spring_clear',
    timeOfDay: 10.5,
    timeScale: 1,
    windSpeedKmh: 18,
    waterPitLevel: 0,
    reservoirLevel: 1.5,
    turbineMw: 0,
    temperatureC: 19,
  };

  private inspection: InspectionState = {
    heatmapActive: false,
    seismicTesting: false,
    windTesting: false,
    certified: false,
    maxStressObserved: 0.2,
    riskCount: 0,
    plaquePlaced: false,
    lastNotice: null,
  };

  // Crane pendulum physics
  private cranePrevSlew = 25;
  private cranePrevTrolley = 14;
  private pendulumAngleX = 0;
  private pendulumVelX = 0;
  private pendulumAngleZ = 0;
  private pendulumVelZ = 0;

  // Architect locomotion
  private architectPos = new THREE.Vector3(-8, 0, 10);
  private architectYaw = 0;
  private walkPhase = 0;
  private dirtLevel = 0.05;
  private keys: Record<string, boolean> = {};

  // Raycasting & loop
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private syncTimer = 0;
  private staticsTimer = 0;
  private photoSunAzimuth = 45;
  private photoSunElevation = 38;
  private photoFov = 48;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = new FoleyAudioEngine();

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcbd5e1);
    this.scene.fog = new THREE.FogExp2(0xcbd5e1, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.computeCalibratedFov(w, h), w / h, 0.15, 360);
    this.camera.position.set(22, 16, 26);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 85;
    this.controls.target.set(0, 1.5, 0);

    // 3-point warm/cool outdoor studio lighting
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x57534e, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 2.0);
    this.sunLight.position.set(35, 48, 25);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 140;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.weldLight = new THREE.PointLight(0x60a5fa, 0, 14);
    this.scene.add(this.weldLight);

    // Materials & Terrain
    this.mats = createMaterialLibrary(this.renderer, this.isSoftwareGl);
    this.terrain = new DynamicTerrain();
    this.scene.add(this.terrain.mesh);

    // Reservoir & Pit Water Planes
    this.reservoirMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 45), this.mats.waterSurface);
    this.reservoirMesh.rotation.x = -Math.PI / 2;
    this.reservoirMesh.position.set(0, -10, -24);
    this.reservoirMesh.visible = false;
    this.scene.add(this.reservoirMesh);

    this.pitWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), this.mats.waterSurface);
    this.pitWaterMesh.rotation.x = -Math.PI / 2;
    this.pitWaterMesh.position.set(0, -5, 0);
    this.pitWaterMesh.visible = false;
    this.scene.add(this.pitWaterMesh);

    // Hero Models
    this.architect = createArchitectModel(this.mats);
    this.scene.add(this.architect.root);

    this.crane = createTowerCrane(this.mats);
    this.crane.root.position.set(-14, 0, -12);
    this.scene.add(this.crane.root);

    this.excavator = createExcavator(this.mats);
    this.scene.add(this.excavator.root);

    this.dumpTruck = createDumpTruck(this.mats);
    this.dumpTruck.root.position.set(13, 0, 12);
    this.dumpTruck.root.rotation.y = -Math.PI / 3;
    this.scene.add(this.dumpTruck.root);

    this.mixerTruck = createMixerTruck(this.mats);
    this.mixerTruck.root.position.set(-12, 0, -2);
    this.mixerTruck.root.rotation.y = Math.PI / 3;
    this.scene.add(this.mixerTruck.root);

    this.convoyTruck = createDumpTruck(this.mats);
    this.convoyTruck.root.position.set(-34, 0, 26);
    this.convoyTruck.root.rotation.y = Math.PI / 2;
    this.scene.add(this.convoyTruck.root);

    this.siteOffice = createSiteOfficeAndSign(this.mats);
    this.scene.add(this.siteOffice.group);

    this.laserGroup = createLaserLevel(this.mats);
    this.laserGroup.visible = false;
    this.scene.add(this.laserGroup);

    // Site Floodlight Towers
    for (const [fx, fz, ry] of [
      [-15, 16, Math.PI * 0.75],
      [16, -14, -Math.PI * 0.25],
    ]) {
      const tower = createFloodlightTower(this.mats);
      tower.root.position.set(fx, this.terrain.getHeightAt(fx, fz), fz);
      tower.root.rotation.y = ry;
      this.scene.add(tower.root);
      this.floodlights.push(tower);
    }

    // Derelict Ruin & Quarry/Forest Surroundings
    this.ruinGroup = new THREE.Group();
    this.scene.add(this.ruinGroup);
    this.buildLandmarksAndForest();

    // Placement Ghost Preview
    this.placementGhost = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.0, 2.8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true, transparent: true, opacity: 0.7 })
    );
    this.placementGhost.visible = false;
    this.scene.add(this.placementGhost);

    // Weather Points (Rain / Snow)
    const wCount = 900;
    this.weatherPositions = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 70;
      this.weatherPositions[i * 3 + 1] = Math.random() * 28;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherPoints = new THREE.Points(
      wGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.22, transparent: true, opacity: 0.65 })
    );
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Sparks & Dust Points
    const sCount = 160;
    this.sparkPositions = new Float32Array(sCount * 3);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkPoints = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.28, transparent: true, opacity: 0.9 })
    );
    this.scene.add(this.sparkPoints);

    this.loadProject('stone_manor');
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private computeCalibratedFov(w: number, h: number): number {
    const aspect = w / Math.max(1, h);
    // Ultrawide FOV calibration (16:9 -> 50, 21:9 -> 56, 32:9 -> 62)
    return aspect > 2.2 ? 60 : aspect > 1.9 ? 55 : 48;
  }

  private buildLandmarksAndForest() {
    // Hydro Powerhouse + Spinning Turbines at Dam downstream
    const powerhouse = new THREE.Group();
    powerhouse.position.set(11, -3, 12);
    const houseBody = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, 6), this.mats.concreteCured);
    houseBody.position.y = 1.6;
    powerhouse.add(houseBody);
    for (const tz of [-1.4, 1.4]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 12), this.mats.brushedSteel);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(-2.7, 1.2, tz);
      powerhouse.add(wheel);
      this.turbineWheels.push(wheel);
    }
    this.scene.add(powerhouse);

    // Distant Quarry Rock Face & Sawmill
    const quarry = new THREE.Group();
    quarry.position.set(-34, 2, -26);
    for (let i = 0; i < 4; i++) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(4 - i * 0.6, 2.5, 5), this.mats.cutStone);
      block.position.set(i * 1.4, i * 1.8, 0);
      quarry.add(block);
    }
    this.scene.add(quarry);

    // InstancedMesh Forest Perimeter (120 pine trees with ±15% variation & color tint)
    const treeCount = 120;
    const coneGeo = new THREE.ConeGeometry(1.4, 4.6, 8);
    coneGeo.translate(0, 2.3, 0);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    this.forestMesh = new THREE.InstancedMesh(coneGeo, treeMat, treeCount);
    this.forestMesh.castShadow = !this.isSoftwareGl;
    this.forestMesh.receiveShadow = true;

    let idx = 0;
    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 5) * 0.12;
      const dist = 34 + (i % 7) * 5.2;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      const ty = this.terrain.getHeightAt(tx, tz);
      const scale = 0.85 + ((i * 19) % 30) * 0.01;
      _vec3A.set(tx, ty - 0.1, tz);
      _quatA.setFromAxisAngle(_vec3B.set(0, 1, 0), angle);
      _vec3C.set(scale, scale * (0.9 + (i % 3) * 0.1), scale);
      _mat4A.compose(_vec3A, _quatA, _vec3C);
      this.forestMesh.setMatrixAt(idx, _mat4A);
      _colorA.setHSL(0.32 + (i % 4) * 0.02, 0.38, 0.22 + (i % 5) * 0.02);
      this.forestMesh.setColorAt(idx, _colorA);
      idx++;
    }
    this.forestMesh.instanceMatrix.needsUpdate = true;
    if (this.forestMesh.instanceColor) this.forestMesh.instanceColor.needsUpdate = true;
    this.forestMesh.computeBoundingSphere();
    this.scene.add(this.forestMesh);
  }

  private spawnDerelictRuin() {
    while (this.ruinGroup.children.length > 0) {
      this.ruinGroup.remove(this.ruinGroup.children[0]);
    }
    this.ruinsRemaining = 4;
    const offsets = [
      [5, 0, -4],
      [7.2, 0, -4],
      [5, 0, -1.8],
      [6.1, 1.5, -3],
    ];
    for (const [rx, ry, rz] of offsets) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.5, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 })
      );
      b.position.set(rx, this.terrain.getHeightAt(rx, rz) + ry + 0.75, rz);
      b.castShadow = !this.isSoftwareGl;
      b.receiveShadow = true;
      b.userData.isRuin = true;
      this.ruinGroup.add(b);
    }
  }

  public loadProject(projectId: ProjectId) {
    this.projectId = projectId;
    // Clear existing elements
    for (const mesh of this.elementMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.elementMeshes.clear();
    this.elements = [];
    this.inspection.certified = false;
    this.inspection.plaquePlaced = false;
    this.inspection.seismicTesting = false;
    this.inspection.windTesting = false;
    this.damGatesClosed = false;
    this.environment.reservoirLevel = projectId === 'hydro_dam' ? 1.8 : 0;
    this.environment.turbineMw = 0;

    this.terrain.configureForProject(projectId);
    this.groundMachineryAndOffice();

    const budgetMap: Record<ProjectId, number> = {
      stone_manor: 850000,
      suspension_bridge: 2400000,
      mountain_observatory: 1950000,
      hydro_dam: 3800000,
      autonomous_campus: 3200000,
      free_architect: 9900000,
    };
    this.logistics.budget = budgetMap[projectId];
    this.logistics.spent = 0;

    if (projectId === 'stone_manor' || projectId === 'free_architect') {
      this.spawnDerelictRuin();
    } else {
      while (this.ruinGroup.children.length > 0) {
        this.ruinGroup.remove(this.ruinGroup.children[0]);
      }
      this.ruinsRemaining = 0;
    }

    // Seed starter context blocks for bridge cliffs or mountain tunnel if relevant
    this.reservoirMesh.visible = projectId === 'hydro_dam' || projectId === 'stone_manor';
    this.cameraMode = 'orbit';
    this.controls.target.set(0, 1.5, 0);
    this.camera.position.set(22, 16, 26);
    this.emitSync();
  }

  private groundMachineryAndOffice() {
    this.crane.root.position.y = this.terrain.getHeightAt(-14, -12);
    this.dumpTruck.root.position.y = this.terrain.getHeightAt(13, 12);
    this.mixerTruck.root.position.y = this.terrain.getHeightAt(-12, -2);
    this.siteOffice.group.position.y = 0;
    this.siteOffice.group.children.forEach((c) => {
      if (c === this.siteOffice.officeGroup) {
        c.position.y = this.terrain.getHeightAt(-18, 5);
      } else {
        c.position.y = this.terrain.getHeightAt(-14, 14);
      }
    });
    this.architectPos.set(-8, this.terrain.getHeightAt(-8, 10), 10);
    this.architect.root.position.copy(this.architectPos);
    this.floodlights.forEach((f) => {
      f.root.position.y = this.terrain.getHeightAt(f.root.position.x, f.root.position.z);
    });
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    if (this.cameraMode !== 'photo') {
      this.camera.fov = this.computeCalibratedFov(w, h);
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'KeyV') {
      this.setCameraMode(this.cameraMode === 'fps' ? 'tps' : this.cameraMode === 'tps' ? 'orbit' : 'fps');
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.init();
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.updateGhostPreview();
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6 || e.button !== 0) return; // Was dragging OrbitControls
    if (this.cameraMode === 'photo' || this.cameraMode === 'blueprint_table') return;
    this.handleSiteInteraction();
  };

  private raycastSite(): { point: THREE.Vector3; hitMesh?: THREE.Object3D; hitElementId?: string } | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets: THREE.Object3D[] = [this.terrain.mesh, this.ruinGroup];
    this.elementMeshes.forEach((g) => targets.push(g));
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return null;
    const hit = hits[0];
    let cur: THREE.Object3D | null = hit.object;
    let hitElementId: string | undefined;
    while (cur) {
      if (cur.userData?.elementId) {
        hitElementId = cur.userData.elementId;
        break;
      }
      if (cur.userData?.isRuin) {
        return { point: hit.point, hitMesh: cur };
      }
      cur = cur.parent;
    }
    return { point: hit.point, hitMesh: hit.object, hitElementId };
  }

  private updateGhostPreview() {
    if (this.cameraMode === 'photo' || this.cameraMode === 'blueprint_table') {
      this.placementGhost.visible = false;
      return;
    }
    const hit = this.raycastSite();
    if (!hit) {
      this.placementGhost.visible = false;
      return;
    }
    const sx = Math.round(hit.point.x * 2) / 2;
    const sz = Math.round(hit.point.z * 2) / 2;
    const sy = hit.hitElementId ? hit.point.y : this.terrain.getHeightAt(sx, sz);
    this.placementGhost.position.set(sx, sy + 0.45, sz);
    this.placementGhost.visible = true;
  }

  private handleSiteInteraction() {
    const hit = this.raycastSite();
    if (!hit) return;
    const { point, hitMesh, hitElementId } = hit;
    const sx = Math.round(point.x * 2) / 2;
    const sz = Math.round(point.z * 2) / 2;

    if (this.activeTool === 'soil_survey') {
      const result = this.terrain.analyzeSoilAt(sx, sz);
      this.audio.playLaserBeep();
      this.callbacks.onSoilSurvey(result);
      return;
    }

    if (this.activeTool === 'excavate') {
      const vol = this.terrain.deformAt(sx, sz, 3.2, -0.45);
      this.audio.playImpact('earth');
      this.audio.setDieselIdle(true, 1.4);
      this.machinery.excavatorPosX = THREE.MathUtils.lerp(this.machinery.excavatorPosX, sx - 3.5, 0.35);
      this.machinery.excavatorPosZ = THREE.MathUtils.lerp(this.machinery.excavatorPosZ, sz - 2.5, 0.35);
      this.machinery.excavatorBoomDeg = 28;
      this.machinery.truckBedLoadPct = Math.min(100, this.machinery.truckBedLoadPct + Math.round(vol * 1.4));
      this.machinery.fuelPct = Math.max(5, this.machinery.fuelPct - 1.2);
      this.machinery.oilConditionPct = Math.max(10, this.machinery.oilConditionPct - 0.6);
      this.dirtLevel = Math.min(1, this.dirtLevel + 0.08);
      this.architect.setWeathering(this.dirtLevel);
      this.spawnParticles(sx, point.y + 0.3, sz, 'dust', 16);
      this.emitSync();
      return;
    }

    if (this.activeTool === 'demolition') {
      if (hitMesh && hitMesh.userData?.isRuin) {
        this.ruinGroup.remove(hitMesh);
        this.ruinsRemaining = Math.max(0, this.ruinsRemaining - 1);
        this.logistics.stoneStock += 8;
        this.audio.playImpact('stone');
        this.spawnParticles(point.x, point.y + 0.5, point.z, 'dust', 24);
        this.emitSync();
        return;
      }
      if (hitElementId) {
        const el = this.elements.find((e) => e.id === hitElementId);
        if (el) {
          el.isCollapsing = true;
          el.velY = 2.0;
          el.rotVelX = 1.5;
          this.audio.playCollapseRumble();
          this.spawnParticles(el.x, el.y + 0.6, el.z, 'dust', 26);
          this.emitSync();
        }
      }
      return;
    }

    if (this.activeTool === 'laser_level') {
      this.laserGroup.visible = true;
      this.laserGroup.position.set(sx, this.terrain.getHeightAt(sx, sz), sz);
      this.audio.playLaserBeep();
      return;
    }

    if (this.activeTool === 'utilities') {
      if (hitElementId) {
        const el = this.elements.find((e) => e.id === hitElementId);
        if (el) {
          el.hasUtilities = true;
          this.audio.playImpact('steel');
          this.emitSync();
          return;
        }
      }
      this.placeElement('utility_pipe', sx, point.y, sz, Boolean(hitElementId));
      return;
    }

    // Determine category to place based on tool + activeMaterial
    let cat: MaterialCategory = this.activeMaterial;
    if (this.activeTool === 'rebar') cat = 'rebar_cage';
    else if (this.activeTool === 'concrete') {
      cat = this.activeMaterial === 'dam_arch' ? 'dam_arch' : 'foundation_concrete';
    } else if (this.activeTool === 'scaffold') cat = 'scaffold_bay';

    // Rule 7: Rebar mandatory before concrete pouring!
    if (cat === 'foundation_concrete' || cat === 'dam_arch') {
      const hasNearbyRebar = this.elements.some(
        (e) => !e.isCollapsing && e.category === 'rebar_cage' && Math.hypot(e.x - sx, e.z - sz) < 2.4
      );
      if (!hasNearbyRebar) {
        this.callbacks.onNotice('noticeRebarRequired');
        this.audio.playLaserBeep();
        return;
      }
      // Check soil bearing warning
      const soil = this.terrain.analyzeSoilAt(sx, sz);
      if (soil.bearingCapacityKpa < 175) {
        this.callbacks.onNotice('noticeSoilBearingLow');
      }
      if (this.environment.season === 'winter_frost') {
        this.callbacks.onNotice('noticeFrostConcrete');
      }
      // Consume rebar cage into the poured concrete foundation
      const rebarIdx = this.elements.findIndex(
        (e) => !e.isCollapsing && e.category === 'rebar_cage' && Math.hypot(e.x - sx, e.z - sz) < 2.4
      );
      if (rebarIdx >= 0) {
        const rb = this.elements[rebarIdx];
        const m = this.elementMeshes.get(rb.id);
        if (m) this.scene.remove(m);
        this.elementMeshes.delete(rb.id);
        this.elements.splice(rebarIdx, 1);
      }
    }

    this.placeElement(cat, sx, point.y, sz, Boolean(hitElementId));
  }

  private placeElement(
    category: MaterialCategory,
    x: number,
    hitY: number,
    z: number,
    stackingOnElement: boolean
  ) {
    const id = `el_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const mesh = createStructuralElementMesh(category, this.mats);
    mesh.userData.elementId = id;
    const baseY = stackingOnElement ? hitY : this.terrain.getHeightAt(x, z);
    mesh.position.set(x, baseY, z);
    this.scene.add(mesh);
    this.elementMeshes.set(id, mesh);

    const w = mesh.userData.width ?? 2.5;
    const h = mesh.userData.height ?? 1.5;
    const d = mesh.userData.depth ?? 2.5;

    const el: StructuralElement = {
      id,
      category,
      x,
      y: baseY,
      z,
      rotY: 0,
      width: w,
      height: h,
      depth: d,
      hasRebar: category === 'foundation_concrete' || category === 'dam_arch' || category === 'rebar_cage',
      cureProgress: category === 'foundation_concrete' || category === 'dam_arch' ? 0.15 : 1.0,
      stressRatio: 0.2,
      isGrounded: !stackingOnElement,
      hasUtilities: category === 'utility_pipe',
      isDamaged: false,
      isCollapsing: false,
      velY: 0,
      velX: 0,
      velZ: 0,
      rotVelX: 0,
      rotVelZ: 0,
      createdAt: performance.now(),
    };
    this.elements.push(el);

    // Budget & Material logistics update
    const costMap: Partial<Record<MaterialCategory, number>> = {
      foundation_concrete: 14500,
      rebar_cage: 8200,
      cut_stone: 9500,
      keystone_arch: 16000,
      timber_beam: 6400,
      steel_ibeam: 18500,
      steel_column: 21000,
      glass_facade: 15000,
      dam_arch: 45000,
      cable_pylon: 85000,
      tunnel_rib: 28000,
      plaque_monument: 5000,
    };
    const cost = costMap[category] ?? 4500;
    this.logistics.spent += cost;
    this.logistics.budget = Math.max(0, this.logistics.budget - cost);

    if (category === 'steel_ibeam' || category === 'steel_column' || category === 'cable_pylon') {
      this.audio.playWeldingArc();
      this.weldLight.position.set(x, baseY + h * 0.6, z);
      this.weldLight.intensity = 12;
      this.spawnParticles(x, baseY + h * 0.6, z, 'spark', 28);
      // Point tower crane toward placement
      const targetSlew = THREE.MathUtils.radToDeg(Math.atan2(-(z - -12), x - -14));
      this.machinery.craneSlewingDeg = targetSlew;
      this.logistics.rebarStock = Math.max(0, this.logistics.rebarStock - 3);
    } else if (category === 'cut_stone' || category === 'keystone_arch') {
      this.audio.playImpact('stone');
      this.logistics.stoneStock = Math.max(0, this.logistics.stoneStock - 4);
    } else if (category === 'timber_beam') {
      this.audio.playImpact('wood');
      this.logistics.timberStock = Math.max(0, this.logistics.timberStock - 3);
    } else if (category === 'foundation_concrete' || category === 'dam_arch') {
      this.audio.playImpact('concrete');
      this.logistics.concreteStock = Math.max(0, this.logistics.concreteStock - 5);
    } else if (category === 'plaque_monument') {
      this.inspection.plaquePlaced = true;
      this.audio.playLaserBeep();
      this.callbacks.onNotice('noticePlaque');
    } else {
      this.audio.playImpact('steel');
    }

    this.architectPos.set(x - 2.6, this.terrain.getHeightAt(x - 2.6, z), z + 1.5);
    this.architect.root.position.copy(this.architectPos);
    this.architect.root.lookAt(x, this.architectPos.y, z);

    this.runStaticsCheck();
    this.emitSync();
  }

  private runStaticsCheck() {
    const report = solveStructuralStatics(
      this.elements,
      this.terrain,
      this.environment.windSpeedKmh,
      this.inspection.seismicTesting,
      this.inspection.windTesting
    );
    this.inspection.maxStressObserved = report.maxStress;
    this.inspection.riskCount = report.riskCount;

    if (report.collapsedIds.length > 0) {
      let triggered = false;
      for (const id of report.collapsedIds) {
        const el = this.elements.find((e) => e.id === id);
        if (el && !el.isCollapsing) {
          el.isCollapsing = true;
          el.velY = -0.5;
          el.velX = (Math.random() - 0.5) * 2.5;
          el.velZ = (Math.random() - 0.5) * 2.5;
          el.rotVelX = (Math.random() - 0.5) * 2.0;
          el.rotVelZ = (Math.random() - 0.5) * 2.0;
          this.spawnParticles(el.x, el.y + 0.5, el.z, 'dust', 22);
          triggered = true;
        }
      }
      if (triggered) {
        this.audio.playCollapseRumble();
        this.callbacks.onNotice('noticeCollapse');
      }
    }

    // Update element materials for curing & FEM heatmap
    for (const el of this.elements) {
      const group = this.elementMeshes.get(el.id);
      if (!group) continue;
      group.traverse((c) => {
        const m = (c as THREE.Mesh).material;
        if (m instanceof THREE.MeshStandardMaterial) {
          if (this.inspection.heatmapActive) {
            if (el.stressRatio > 0.8) m.emissive.setHex(0x991b1b);
            else if (el.stressRatio > 0.5) m.emissive.setHex(0xb45309);
            else m.emissive.setHex(0x166534);
            m.emissiveIntensity = 0.65;
          } else {
            m.emissive.setHex(el.isDamaged ? 0x450a0a : 0x000000);
            m.emissiveIntensity = el.isDamaged ? 0.3 : 0;
          }
          if (el.category === 'foundation_concrete' || el.category === 'dam_arch') {
            _colorA.setHex(0x525861).lerp(new THREE.Color(0xcbd5e1), el.cureProgress);
            m.color.copy(_colorA);
            m.roughness = THREE.MathUtils.lerp(0.25, 0.88, el.cureProgress);
          }
        }
      });
    }
  }

  private spawnParticles(x: number, y: number, z: number, kind: 'spark' | 'dust', count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * (kind === 'spark' ? 7 : 3.5),
        vy: Math.random() * (kind === 'spark' ? 5.5 : 2.8) + 0.5,
        vz: (Math.random() - 0.5) * (kind === 'spark' ? 7 : 3.5),
        life: 0,
        maxLife: kind === 'spark' ? 0.45 : 1.1,
        kind,
      });
    }
    if (this.particles.length > 160) {
      this.particles.splice(0, this.particles.length - 160);
    }
  }

  // Public Controls for HUD
  public setTool(tool: BuildToolId) {
    this.activeTool = tool;
    const handMap: Record<BuildToolId, HandToolId> = {
      soil_survey: 'plumb_bob',
      excavate: 'none',
      rebar: 'chisel',
      concrete: 'trowel',
      stone_timber: 'chisel',
      steel_weld: 'welder',
      utilities: 'chisel',
      scaffold: 'plumb_bob',
      laser_level: 'laser',
      demolition: 'sledgehammer',
      landscape_plaque: 'trowel',
    };
    this.architect.setTool(handMap[tool]);
    this.emitSync();
  }

  public setMaterial(mat: MaterialCategory) {
    this.activeMaterial = mat;
    this.emitSync();
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.controls.enabled = mode === 'orbit' || mode === 'photo';
    if (mode === 'blueprint_table') {
      this.siteOffice.tableAnchor.getWorldPosition(_vec3A);
      this.camera.position.set(_vec3A.x + 0.4, _vec3A.y + 1.85, _vec3A.z + 1.1);
      this.controls.target.copy(_vec3A);
    } else if (mode === 'orbit') {
      this.controls.target.set(0, 1.5, 0);
    }
    this.emitSync();
  }

  public updateMachinery(patch: Partial<MachineryState>) {
    Object.assign(this.machinery, patch);
    if (patch.craneHookLoad !== undefined) {
      this.crane.carriedBeam.visible = Boolean(patch.craneHookLoad);
    }
    this.emitSync();
  }

  public triggerExcavatorDig() {
    this.audio.playImpact('earth');
    this.audio.setDieselIdle(true, 1.5);
    const rad = THREE.MathUtils.degToRad(this.machinery.excavatorYawDeg);
    const digX = this.machinery.excavatorPosX + Math.sin(rad) * 4.5;
    const digZ = this.machinery.excavatorPosZ + Math.cos(rad) * 4.5;
    this.terrain.deformAt(digX, digZ, 3.0, -0.5);
    this.machinery.truckBedLoadPct = Math.min(100, this.machinery.truckBedLoadPct + 20);
    this.spawnParticles(digX, this.terrain.getHeightAt(digX, digZ) + 0.4, digZ, 'dust', 18);
    this.emitSync();
  }

  public triggerTruckDump() {
    this.machinery.truckDumping = true;
    this.audio.playImpact('earth');
    const tx = this.dumpTruck.root.position.x - 2.5;
    const tz = this.dumpTruck.root.position.z - 2.5;
    if (this.machinery.truckBedLoadPct > 0) {
      this.terrain.deformAt(tx, tz, 3.2, 0.45);
      this.machinery.truckBedLoadPct = 0;
    }
    setTimeout(() => {
      this.machinery.truckDumping = false;
      this.emitSync();
    }, 1100);
    this.emitSync();
  }

  public performMaintenance() {
    this.machinery.fuelPct = 100;
    this.machinery.oilConditionPct = 100;
    this.machinery.hydraulicsHealthPct = 100;
    this.audio.playImpact('steel');
    this.callbacks.onNotice('noticeMaintenance');
    this.emitSync();
  }

  public deliverQuarryConvoy() {
    this.logistics.stoneStock += 40;
    this.logistics.timberStock += 30;
    this.logistics.rebarStock += 35;
    this.logistics.concreteStock += 45;
    this.convoyTruck.root.position.set(-30, this.terrain.getHeightAt(-30, 18), 18);
    this.audio.playImpact('steel');
    this.callbacks.onNotice('noticeQuarrySupply');
    this.emitSync();
  }

  public upgradeSiteOffice() {
    if (this.logistics.budget >= 75000) {
      this.logistics.budget -= 75000;
      this.logistics.spent += 75000;
      this.logistics.officeLevel += 1;
      this.logistics.wastePct = Math.max(0.4, Number((this.logistics.wastePct - 0.5).toFixed(1)));
      this.audio.playLaserBeep();
      this.emitSync();
    }
  }

  public setSeason(season: WeatherSeason) {
    this.environment.season = season;
    this.terrain.setSeason(season);
    this.weatherPoints.visible = season === 'autumn_rain' || season === 'winter_frost';
    (this.weatherPoints.material as THREE.PointsMaterial).color.setHex(
      season === 'winter_frost' ? 0xf8fafc : 0x93c5fd
    );
    this.environment.temperatureC =
      season === 'winter_frost' ? -4 : season === 'summer_sun' ? 33 : season === 'autumn_rain' ? 12 : 19;
    this.environment.windSpeedKmh = season === 'autumn_rain' ? 42 : season === 'winter_frost' ? 35 : 18;
    if (season === 'autumn_rain' && this.environment.waterPitLevel < 0.8) {
      this.callbacks.onNotice('noticeWaterPit');
    }
    this.emitSync();
  }

  public setTimeOfDay(hour: number) {
    this.environment.timeOfDay = hour;
    this.emitSync();
  }

  public setTimeScale(scale: number) {
    this.environment.timeScale = scale;
    this.emitSync();
  }

  public setFloodlights(on: boolean) {
    this.floodlightsOn = on;
    this.emitSync();
  }

  public toggleHeatmap() {
    this.inspection.heatmapActive = !this.inspection.heatmapActive;
    this.runStaticsCheck();
    this.emitSync();
  }

  public runSeismicInspection() {
    this.inspection.seismicTesting = !this.inspection.seismicTesting;
    this.runStaticsCheck();
    if (this.inspection.seismicTesting && this.inspection.riskCount === 0 && this.elements.length >= 4) {
      this.inspection.certified = true;
      this.callbacks.onNotice('noticeCertified');
    }
    this.emitSync();
  }

  public runWindTunnelInspection() {
    this.inspection.windTesting = !this.inspection.windTesting;
    this.runStaticsCheck();
    if (this.inspection.windTesting && this.inspection.riskCount === 0 && this.elements.length >= 4) {
      this.inspection.certified = true;
      this.callbacks.onNotice('noticeCertified');
    }
    this.emitSync();
  }

  public triggerConvoyLoadTest() {
    this.convoyTestTimer = 5.5;
    this.audio.setDieselIdle(true, 1.3);
    this.runStaticsCheck();
  }

  public toggleDamGates() {
    this.damGatesClosed = !this.damGatesClosed;
    this.audio.playImpact('steel');
    this.emitSync();
  }

  public triggerTunnelBore() {
    this.terrain.deformAt(0, -18, 4.2, -1.1);
    this.placeElement('tunnel_rib', 0, this.terrain.getHeightAt(0, -18), -18, false);
    this.audio.playCollapseRumble();
    this.spawnParticles(0, 2, -18, 'dust', 28);
  }

  public recycleRubble() {
    const collapsed = this.elements.filter((e) => e.isCollapsing);
    for (const el of collapsed) {
      const m = this.elementMeshes.get(el.id);
      if (m) this.scene.remove(m);
      this.elementMeshes.delete(el.id);
    }
    this.elements = this.elements.filter((e) => !e.isCollapsing);
    this.logistics.stoneStock += collapsed.length * 4;
    this.emitSync();
  }

  public setPhotoParams(azimuth: number, elevation: number, fov: number) {
    this.photoSunAzimuth = azimuth;
    this.photoSunElevation = elevation;
    this.photoFov = fov;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  public capturePortfolioPhoto(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public exportArchive(): EnesBuildArchive {
    return {
      format: 'ENESBUILD_V1',
      signature: 'ENES OZTURK — SOVEREIGN BUILDER v1.0',
      studio: 'E-Studios',
      savedAt: new Date().toISOString(),
      projectId: this.projectId,
      terrainDeltas: this.terrain.exportDeltas(),
      elements: this.elements.map((e) => ({ ...e })),
      machinery: { ...this.machinery },
      logistics: { ...this.logistics },
      environment: { ...this.environment },
      certified: this.inspection.certified,
      plaquePlaced: this.inspection.plaquePlaced,
    };
  }

  public importArchive(archive: EnesBuildArchive) {
    if (archive.format !== 'ENESBUILD_V1') return;
    this.loadProject(archive.projectId);
    this.terrain.importDeltas(archive.terrainDeltas);
    this.machinery = { ...archive.machinery };
    this.logistics = { ...archive.logistics };
    this.environment = { ...archive.environment };
    this.inspection.certified = archive.certified;
    this.inspection.plaquePlaced = archive.plaquePlaced;
    for (const el of archive.elements) {
      if (el.isCollapsing) continue;
      const mesh = createStructuralElementMesh(el.category, this.mats);
      mesh.userData.elementId = el.id;
      mesh.position.set(el.x, el.y, el.z);
      mesh.rotation.y = el.rotY;
      this.scene.add(mesh);
      this.elementMeshes.set(el.id, mesh);
      this.elements.push({ ...el });
    }
    this.runStaticsCheck();
    this.emitSync();
  }

  private pollGamepad(dt: number) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[0];
    if (!gp) return;
    const lx = Math.abs(gp.axes[0]) > 0.15 ? gp.axes[0] : 0;
    const ly = Math.abs(gp.axes[1]) > 0.15 ? gp.axes[1] : 0;
    const rx = Math.abs(gp.axes[2]) > 0.15 ? gp.axes[2] : 0;
    const ry = Math.abs(gp.axes[3]) > 0.15 ? gp.axes[3] : 0;

    if (this.cameraMode === 'crane_cab') {
      this.machinery.craneSlewingDeg += lx * 40 * dt;
      this.machinery.craneTrolleyDist = THREE.MathUtils.clamp(this.machinery.craneTrolleyDist - ly * 8 * dt, 6, 26);
      this.machinery.craneHoistHeight = THREE.MathUtils.clamp(this.machinery.craneHoistHeight - ry * 8 * dt, 2, 20);
    } else if (this.cameraMode === 'fps' || this.cameraMode === 'tps') {
      this.architectPos.x += lx * 6 * dt;
      this.architectPos.z += ly * 6 * dt;
      this.architectYaw -= rx * 2.2 * dt;
    }
  }

  private updateSunAndSky(dt: number) {
    if (this.environment.timeScale > 1) {
      this.environment.timeOfDay = (this.environment.timeOfDay + (dt * this.environment.timeScale) / 60) % 24;
    }

    const hour = this.cameraMode === 'photo' ? 12 : this.environment.timeOfDay;
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    const isDay = hour >= 5.5 && hour <= 19.2;

    if (this.cameraMode === 'photo') {
      const az = THREE.MathUtils.degToRad(this.photoSunAzimuth);
      const el = THREE.MathUtils.degToRad(this.photoSunElevation);
      this.sunLight.position.set(
        Math.cos(el) * Math.sin(az) * 55,
        Math.sin(el) * 55,
        Math.cos(el) * Math.cos(az) * 55
      );
    } else {
      this.sunLight.position.set(Math.cos(sunAngle) * 52, Math.max(4, Math.sin(sunAngle) * 56), 24);
    }

    const dayFactor = isDay ? Math.max(0.15, Math.sin(THREE.MathUtils.clamp(sunAngle, 0.1, Math.PI - 0.1))) : 0.06;
    this.sunLight.intensity = dayFactor * (this.environment.season === 'autumn_rain' ? 1.15 : 2.1);
    this.hemiLight.intensity = 0.25 + dayFactor * 0.55;

    const skyDay = new THREE.Color(
      this.environment.season === 'autumn_rain'
        ? 0x64748b
        : this.environment.season === 'winter_frost'
        ? 0xdbeafe
        : 0xcbd5e1
    );
    const skyDusk = new THREE.Color(0xfdba74);
    const skyNight = new THREE.Color(0x0f172a);

    if (!isDay) {
      _colorA.copy(skyNight);
    } else if (dayFactor < 0.4) {
      _colorA.copy(skyDusk).lerp(skyDay, dayFactor / 0.4);
    } else {
      _colorA.copy(skyDay);
    }
    (this.scene.background as THREE.Color).copy(_colorA);
    if (this.scene.fog) {
      (this.scene.fog as THREE.FogExp2).color.copy(_colorA);
    }

    // Floodlights & Crane Aviation Beacon at dusk/night
    const nightBoost = !isDay || dayFactor < 0.35 ? 1 : 0;
    for (const tower of this.floodlights) {
      tower.spot.intensity = this.floodlightsOn ? nightBoost * 55 : 0;
    }
    this.crane.beaconLight.intensity = 1.5 + Math.sin(performance.now() * 0.006) * 1.2;
  }

  private updateSimulation(dt: number, elapsed: number) {
    // 1. Concrete Curing Hydration over time
    const cureSpeed =
      this.environment.season === 'summer_sun' ? 0.045 : this.environment.season === 'winter_frost' ? 0.015 : 0.028;
    for (const el of this.elements) {
      if ((el.category === 'foundation_concrete' || el.category === 'dam_arch') && el.cureProgress < 1) {
        el.cureProgress = Math.min(1, el.cureProgress + dt * cureSpeed * this.environment.timeScale);
      }
      // Collapsing rigid-body simulation
      if (el.isCollapsing) {
        el.velY -= 16 * dt;
        el.x += el.velX * dt;
        el.y += el.velY * dt;
        el.z += el.velZ * dt;
        const m = this.elementMeshes.get(el.id);
        if (m) {
          const groundY = this.terrain.getHeightAt(el.x, el.z);
          if (el.y < groundY) {
            el.y = groundY;
            el.velY = 0;
            el.velX *= 0.6;
            el.velZ *= 0.6;
            el.rotVelX = 0;
            el.rotVelZ = 0;
          }
          m.position.set(el.x, el.y, el.z);
          m.rotation.x += el.rotVelX * dt;
          m.rotation.z += el.rotVelZ * dt;
        }
      }
    }

    // 2. Crane Pendulum Cable Physics
    const dSlew = this.machinery.craneSlewingDeg - this.cranePrevSlew;
    const dTrolley = this.machinery.craneTrolleyDist - this.cranePrevTrolley;
    this.cranePrevSlew = this.machinery.craneSlewingDeg;
    this.cranePrevTrolley = this.machinery.craneTrolleyDist;

    this.pendulumVelX += (-dSlew * 0.08 - 9.5 * this.pendulumAngleX - 2.4 * this.pendulumVelX) * dt;
    this.pendulumAngleX = THREE.MathUtils.clamp(this.pendulumAngleX + this.pendulumVelX * dt, -0.38, 0.38);
    this.pendulumVelZ += (-dTrolley * 0.14 - 9.5 * this.pendulumAngleZ - 2.4 * this.pendulumVelZ) * dt;
    this.pendulumAngleZ = THREE.MathUtils.clamp(this.pendulumAngleZ + this.pendulumVelZ * dt, -0.38, 0.38);

    this.crane.updateKinematics(
      this.machinery.craneSlewingDeg,
      this.machinery.craneTrolleyDist,
      this.machinery.craneHoistHeight,
      this.pendulumAngleX,
      this.pendulumAngleZ
    );

    // 3. Excavator & Trucks Kinematics
    this.excavator.updatePose(
      this.machinery.excavatorPosX,
      this.machinery.excavatorPosZ,
      this.terrain.getHeightAt(this.machinery.excavatorPosX, this.machinery.excavatorPosZ),
      this.machinery.excavatorYawDeg,
      this.machinery.excavatorBoomDeg,
      this.machinery.excavatorStickDeg,
      this.machinery.excavatorBucketDeg
    );

    if (this.machinery.mixerSpinning) {
      this.mixerTruck.drum.rotation.y += dt * 1.4;
    }
    const targetDumpAngle = this.machinery.truckDumping ? -0.65 : 0;
    this.dumpTruck.bedPivot.rotation.x = THREE.MathUtils.damp(
      this.dumpTruck.bedPivot.rotation.x,
      targetDumpAngle,
      5,
      dt
    );
    this.dumpTruck.soilLoad.visible = this.machinery.truckBedLoadPct > 5;
    this.dumpTruck.soilLoad.scale.y = Math.max(0.15, (this.machinery.truckBedLoadPct / 100) * 0.65);

    // 4. Rain / Pit Water / Hydro Dam Reservoir & Turbines
    if (this.environment.season === 'autumn_rain') {
      if (!this.machinery.pumpActive) {
        this.environment.waterPitLevel = Math.min(2.0, this.environment.waterPitLevel + dt * 0.08);
      }
      for (let i = 0; i < this.weatherPositions.length; i += 3) {
        this.weatherPositions[i + 1] -= 18 * dt;
        this.weatherPositions[i] += 2.5 * dt;
        if (this.weatherPositions[i + 1] < -2) {
          this.weatherPositions[i + 1] = 26;
          this.weatherPositions[i] = (Math.random() - 0.5) * 70;
        }
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    } else if (this.environment.season === 'winter_frost') {
      for (let i = 0; i < this.weatherPositions.length; i += 3) {
        this.weatherPositions[i + 1] -= 3.2 * dt;
        this.weatherPositions[i] += Math.sin(elapsed + i) * 0.4 * dt;
        if (this.weatherPositions[i + 1] < -2) {
          this.weatherPositions[i + 1] = 26;
        }
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.machinery.pumpActive && this.environment.waterPitLevel > 0) {
      this.environment.waterPitLevel = Math.max(0, this.environment.waterPitLevel - dt * 0.35);
    }

    const pitSurfaceY = this.terrain.getHeightAt(0, 0) - 0.1 + this.environment.waterPitLevel;
    this.pitWaterMesh.visible = this.environment.waterPitLevel > 0.15;
    this.pitWaterMesh.position.y = pitSurfaceY;

    if (this.projectId === 'hydro_dam') {
      const targetRes = this.damGatesClosed ? 11.5 : 2.2;
      this.environment.reservoirLevel = THREE.MathUtils.damp(this.environment.reservoirLevel, targetRes, 0.8, dt);
      this.reservoirMesh.position.y = -8.5 + this.environment.reservoirLevel;
      this.environment.turbineMw = this.damGatesClosed
        ? Math.round(this.environment.reservoirLevel * 28.5)
        : 12;
      const spinRate = this.environment.turbineMw * 0.025;
      for (const w of this.turbineWheels) {
        w.rotation.x += spinRate * dt;
      }
    }

    // 5. Heavy Convoy Load Test Animation
    if (this.convoyTestTimer > 0) {
      this.convoyTestTimer -= dt;
      const t = 1 - this.convoyTestTimer / 5.5;
      const cx = THREE.MathUtils.lerp(-22, 22, t);
      const cz = 0;
      this.convoyTruck.root.position.set(cx, this.terrain.getHeightAt(cx, cz) + 0.15, cz);
      this.terrain.stampTireTrack(cx, cz);
    }

    // 6. Welding Arc Flash & Sparks/Dust
    if (this.weldLight.intensity > 0.1) {
      this.weldLight.intensity = THREE.MathUtils.damp(this.weldLight.intensity, 0, 14, dt);
    }
    this.sparkPositions.fill(9999);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (i < 160) {
        this.sparkPositions[i * 3] = p.x;
        this.sparkPositions[i * 3 + 1] = p.y;
        this.sparkPositions[i * 3 + 2] = p.z;
      }
    }
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;

    // 7. Architect FPS / TPS Locomotion & Camera Modes
    this.updateCameraAndArchitect(dt, elapsed);

    // 8. Periodic Statics & UI Sync
    this.staticsTimer += dt;
    if (this.staticsTimer > 0.8) {
      this.staticsTimer = 0;
      if (this.inspection.seismicTesting || this.inspection.windTesting) {
        this.runStaticsCheck();
      }
    }

    this.syncTimer += dt;
    if (this.syncTimer > 0.25) {
      this.syncTimer = 0;
      this.emitSync();
    }
  }

  private updateCameraAndArchitect(dt: number, elapsed: number) {
    if (this.cameraMode === 'fps' || this.cameraMode === 'tps') {
      const forward = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
      const strafe = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
      const speed = 7.5;
      if (forward !== 0 || strafe !== 0) {
        const moveX = (Math.sin(this.architectYaw) * forward + Math.cos(this.architectYaw) * strafe) * speed * dt;
        const moveZ = (Math.cos(this.architectYaw) * forward - Math.sin(this.architectYaw) * strafe) * speed * dt;
        this.architectPos.x = THREE.MathUtils.clamp(this.architectPos.x + moveX, -45, 45);
        this.architectPos.z = THREE.MathUtils.clamp(this.architectPos.z + moveZ, -45, 45);
        this.walkPhase += dt * 9;
        this.terrain.stampTireTrack(this.architectPos.x, this.architectPos.z, 0.7);
      }
      if (this.keys['KeyQ']) this.architectYaw += 1.9 * dt;
      if (this.keys['KeyE']) this.architectYaw -= 1.9 * dt;

      this.architectPos.y = this.terrain.getHeightAt(this.architectPos.x, this.architectPos.z);
      this.architect.root.position.copy(this.architectPos);
      this.architect.root.rotation.y = this.architectYaw;

      const swing = forward !== 0 || strafe !== 0 ? Math.sin(this.walkPhase) * 0.45 : 0;
      this.architect.leftLeg.rotation.x = swing;
      this.architect.rightLeg.rotation.x = -swing;
      this.architect.leftArm.rotation.x = -swing * 0.6;
      this.architect.rightArm.rotation.x = swing * 0.6;

      if (this.cameraMode === 'fps') {
        this.architect.root.visible = false;
        this.camera.position.set(this.architectPos.x, this.architectPos.y + 1.65, this.architectPos.z);
        this.camera.lookAt(
          this.architectPos.x + Math.sin(this.architectYaw) * 10,
          this.architectPos.y + 1.5,
          this.architectPos.z + Math.cos(this.architectYaw) * 10
        );
      } else {
        this.architect.root.visible = true;
        _vec3A.set(
          this.architectPos.x - Math.sin(this.architectYaw) * 5.2,
          this.architectPos.y + 3.1,
          this.architectPos.z - Math.cos(this.architectYaw) * 5.2
        );
        this.camera.position.lerp(_vec3A, 1 - Math.exp(-8 * dt));
        this.camera.lookAt(this.architectPos.x, this.architectPos.y + 1.4, this.architectPos.z);
      }
    } else {
      this.architect.root.visible = true;
      if (this.cameraMode === 'crane_cab') {
        this.crane.cabAnchor.getWorldPosition(_vec3A);
        this.crane.hookGroup.getWorldPosition(_vec3B);
        this.camera.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
        this.camera.lookAt(_vec3B);
      } else if (this.cameraMode === 'excavator_cab') {
        this.excavator.cabAnchor.getWorldPosition(_vec3A);
        this.excavator.bucketPivot.getWorldPosition(_vec3B);
        this.camera.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
        this.camera.lookAt(_vec3B);
      } else {
        if (this.inspection.seismicTesting) {
          const shake = Math.sin(elapsed * 42) * 0.14;
          this.camera.position.x += shake * dt * 8;
        }
        this.controls.update();
      }
    }
  }

  private emitSync() {
    this.callbacks.onStateSync({
      projectId: this.projectId,
      elements: this.elements.slice(),
      machinery: { ...this.machinery },
      logistics: { ...this.logistics },
      environment: { ...this.environment },
      inspection: { ...this.inspection },
      cameraMode: this.cameraMode,
      activeTool: this.activeTool,
      activeMaterial: this.activeMaterial,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    this.pollGamepad(dt);
    this.updateSunAndSky(dt);
    this.updateSimulation(dt, elapsed);

    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();
    this.terrain.dispose();
    this.mats.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
