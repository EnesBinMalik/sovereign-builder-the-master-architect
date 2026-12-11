import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export interface MaterialLibrary {
  concreteWet: THREE.MeshStandardMaterial;
  concreteCured: THREE.MeshStandardMaterial;
  rebarSteel: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  steelDark: THREE.MeshStandardMaterial;
  cutStone: THREE.MeshStandardMaterial;
  keystone: THREE.MeshStandardMaterial;
  timber: THREE.MeshStandardMaterial;
  curtainGlass: THREE.MeshPhysicalMaterial;
  copperPipe: THREE.MeshStandardMaterial;
  pvcPipe: THREE.MeshStandardMaterial;
  scaffoldSteel: THREE.MeshStandardMaterial;
  craneYellow: THREE.MeshStandardMaterial;
  machineryOrange: THREE.MeshStandardMaterial;
  rubberTire: THREE.MeshStandardMaterial;
  paver: THREE.MeshStandardMaterial;
  brassPlaque: THREE.MeshPhysicalMaterial;
  signBoard: THREE.MeshStandardMaterial;
  blueprintTableMat: THREE.MeshStandardMaterial;
  helmetDecalMat: THREE.MeshStandardMaterial;
  architectJacket: THREE.MeshStandardMaterial;
  leatherBelt: THREE.MeshStandardMaterial;
  waterSurface: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean): MaterialLibrary {
  const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  // 1. Concrete texture (albedo + bump)
  const [concCanvas, concCtx] = createCanvas(256, 256);
  concCtx.fillStyle = '#9ca3af';
  concCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 132 + ((i * 29) % 44);
    concCtx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
    concCtx.fillRect(x, y, 2, 2);
  }
  // Formwork tie lines
  concCtx.strokeStyle = 'rgba(70,75,80,0.25)';
  concCtx.lineWidth = 1;
  for (let y = 32; y < 256; y += 64) {
    concCtx.beginPath();
    concCtx.moveTo(0, y);
    concCtx.lineTo(256, y);
    concCtx.stroke();
  }
  const concMap = finalizeColorTex(concCanvas, 2, 2, maxAniso);
  const concBump = finalizeDataTex(concCanvas, 2, 2, maxAniso);
  textures.push(concMap, concBump);

  // 2. Cut Limestone texture
  const [stoneCanvas, stoneCtx] = createCanvas(256, 256);
  stoneCtx.fillStyle = '#cfc5b4';
  stoneCtx.fillRect(0, 0, 256, 256);
  const rows = 4;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 64;
    for (let c = -1; c < 3; c++) {
      const bx = c * 128 + offset;
      const by = r * rowH;
      const tone = 192 + ((r * 7 + c * 13) % 22);
      stoneCtx.fillStyle = `rgb(${tone}, ${tone - 10}, ${tone - 24})`;
      stoneCtx.fillRect(bx + 2, by + 2, 124, rowH - 4);
      stoneCtx.strokeStyle = '#78716c';
      stoneCtx.lineWidth = 2;
      stoneCtx.strokeRect(bx + 1, by + 1, 126, rowH - 2);
    }
  }
  const stoneMap = finalizeColorTex(stoneCanvas, 1, 1, maxAniso);
  const stoneBump = finalizeDataTex(stoneCanvas, 1, 1, maxAniso);
  textures.push(stoneMap, stoneBump);

  // 3. Timber grain texture
  const [woodCanvas, woodCtx] = createCanvas(256, 256);
  woodCtx.fillStyle = '#8b5a2b';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = 115 + Math.floor(Math.sin(y * 0.22) * 18);
    woodCtx.fillStyle = `rgb(${shade + 25}, ${shade - 15}, ${Math.max(20, shade - 60)})`;
    woodCtx.fillRect(0, y, 256, 2);
  }
  const woodMap = finalizeColorTex(woodCanvas, 1, 1, maxAniso);
  textures.push(woodMap);

  // 4. Brushed steel texture
  const [steelCanvas, steelCtx] = createCanvas(256, 256);
  steelCtx.fillStyle = '#64748b';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const s = 92 + ((y * 17) % 24);
    steelCtx.fillStyle = `rgb(${s}, ${s + 8}, ${s + 16})`;
    steelCtx.fillRect(0, y, 256, 1);
  }
  const steelMap = finalizeColorTex(steelCanvas, 1, 1, maxAniso);
  textures.push(steelMap);

  // 5. Enes Öztürk Site Sign Board Texture (Item 1)
  const [signCanvas, signCtx] = createCanvas(1024, 512);
  signCtx.fillStyle = '#14171d';
  signCtx.fillRect(0, 0, 1024, 512);
  signCtx.strokeStyle = '#d97706';
  signCtx.lineWidth = 14;
  signCtx.strokeRect(20, 20, 984, 472);
  signCtx.fillStyle = '#d97706';
  signCtx.fillRect(48, 56, 928, 8);
  signCtx.fillStyle = '#f8fafc';
  signCtx.font = 'bold 54px Outfit, sans-serif';
  signCtx.textAlign = 'center';
  signCtx.fillText('ENES ÖZTÜRK', 512, 155);
  signCtx.fillStyle = '#f59e0b';
  signCtx.font = 'bold 42px Outfit, sans-serif';
  signCtx.fillText('SOVEREIGN BUILDER v1.0', 512, 230);
  signCtx.fillStyle = '#cbd5e1';
  signCtx.font = '500 28px Plus Jakarta Sans, sans-serif';
  signCtx.fillText('E-STUDIOS · THE MASTER ARCHITECT', 512, 305);
  signCtx.fillStyle = '#94a3b8';
  signCtx.font = '500 22px IBM Plex Mono, monospace';
  signCtx.fillText('BAŞ MİMAR & PROJE SAHİBİ: ENES ÖZTÜRK · ŞANTİYE SAHASI 01', 512, 390);
  signCtx.fillStyle = '#d97706';
  signCtx.fillRect(48, 444, 928, 6);
  const signTex = finalizeColorTex(signCanvas, 1, 1, maxAniso);
  textures.push(signTex);

  // 6. Brass & Marble Dedication Plaque Texture (Item 50)
  const [plaqueCanvas, plaqueCtx] = createCanvas(1024, 512);
  const grad = plaqueCtx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#926c22');
  grad.addColorStop(0.5, '#e2b659');
  grad.addColorStop(1, '#785517');
  plaqueCtx.fillStyle = grad;
  plaqueCtx.fillRect(0, 0, 1024, 512);
  plaqueCtx.strokeStyle = '#3f2c0b';
  plaqueCtx.lineWidth = 18;
  plaqueCtx.strokeRect(24, 24, 976, 464);
  plaqueCtx.strokeStyle = '#fef3c7';
  plaqueCtx.lineWidth = 3;
  plaqueCtx.strokeRect(42, 42, 940, 428);
  plaqueCtx.fillStyle = '#291c05';
  plaqueCtx.textAlign = 'center';
  plaqueCtx.font = 'bold 34px Outfit, sans-serif';
  plaqueCtx.fillText('SOVEREIGN BUILDER · NİHAİ ESER MÜHRÜ', 512, 130);
  plaqueCtx.font = 'bold 64px Outfit, sans-serif';
  plaqueCtx.fillText('Baş Mimar: Enes Öztürk', 512, 260);
  plaqueCtx.font = '600 28px IBM Plex Mono, monospace';
  plaqueCtx.fillText('E-STUDIOS · ONAYLI STATİK VE MİMARİ ESER', 512, 355);
  plaqueCtx.font = '500 22px IBM Plex Mono, monospace';
  plaqueCtx.fillText('ENES ÖZTÜRK — SOVEREIGN BUILDER v1.0', 512, 420);
  const plaqueTex = finalizeColorTex(plaqueCanvas, 1, 1, maxAniso);
  textures.push(plaqueTex);

  // 7. Diegetic Ozalit Blueprint Table Texture (Item 25)
  const [bpCanvas, bpCtx] = createCanvas(1024, 768);
  bpCtx.fillStyle = '#0c2d57';
  bpCtx.fillRect(0, 0, 1024, 768);
  bpCtx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
  bpCtx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    bpCtx.beginPath();
    bpCtx.moveTo(x, 0);
    bpCtx.lineTo(x, 768);
    bpCtx.stroke();
  }
  for (let y = 0; y <= 768; y += 32) {
    bpCtx.beginPath();
    bpCtx.moveTo(0, y);
    bpCtx.lineTo(1024, y);
    bpCtx.stroke();
  }
  bpCtx.strokeStyle = '#e0f2fe';
  bpCtx.lineWidth = 3;
  bpCtx.strokeRect(32, 32, 960, 704);
  // Technical elevation drawing
  bpCtx.strokeRect(110, 140, 420, 320);
  bpCtx.beginPath();
  bpCtx.arc(320, 300, 96, Math.PI, 0);
  bpCtx.stroke();
  bpCtx.beginPath();
  bpCtx.moveTo(600, 460);
  bpCtx.lineTo(750, 170);
  bpCtx.lineTo(900, 460);
  bpCtx.closePath();
  bpCtx.stroke();
  // Title block
  bpCtx.fillStyle = '#0f3b70';
  bpCtx.fillRect(580, 560, 392, 156);
  bpCtx.strokeRect(580, 560, 392, 156);
  bpCtx.fillStyle = '#f0f9ff';
  bpCtx.font = 'bold 24px IBM Plex Mono, monospace';
  bpCtx.fillText('ENES ÖZTÜRK — SOVEREIGN BUILDER v1.0', 598, 608);
  bpCtx.font = '18px IBM Plex Mono, monospace';
  bpCtx.fillStyle = '#bae6fd';
  bpCtx.fillText('E-STUDIOS ARCHITECTURAL OZALIT', 598, 646);
  bpCtx.fillText('SCALE 1:100 · FEM STATICS APPROVED', 598, 682);
  const bpTex = finalizeColorTex(bpCanvas, 1, 1, maxAniso);
  textures.push(bpTex);

  // 8. Helmet Decal Texture
  const [helmCanvas, helmCtx] = createCanvas(512, 256);
  helmCtx.fillStyle = '#f8fafc';
  helmCtx.fillRect(0, 0, 512, 256);
  helmCtx.fillStyle = '#d97706';
  helmCtx.fillRect(0, 0, 512, 36);
  helmCtx.fillStyle = '#0f172a';
  helmCtx.font = 'bold 34px Outfit, sans-serif';
  helmCtx.textAlign = 'center';
  helmCtx.fillText('ENES ÖZTÜRK', 256, 128);
  helmCtx.font = '600 20px IBM Plex Mono, monospace';
  helmCtx.fillText('SOVEREIGN BUILDER v1.0', 256, 172);
  const helmTex = finalizeColorTex(helmCanvas, 1, 1, maxAniso);
  textures.push(helmTex);

  // 9. Interlocking Paver Texture
  const [pavCanvas, pavCtx] = createCanvas(256, 256);
  pavCtx.fillStyle = '#64748b';
  pavCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const off = ((y / 32) % 2) * 32;
      pavCtx.fillStyle = (x + y) % 64 === 0 ? '#78716c' : '#57534e';
      pavCtx.fillRect((x + off) % 256 + 2, y + 2, 60, 28);
    }
  }
  const pavTex = finalizeColorTex(pavCanvas, 3, 3, maxAniso);
  textures.push(pavTex);

  const track = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const concreteWet = track(
    new THREE.MeshStandardMaterial({
      color: 0x525861,
      map: concMap,
      bumpMap: concBump,
      bumpScale: 0.04,
      roughness: 0.25, // Wet sheen
      metalness: 0.05,
    })
  );

  const concreteCured = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: concMap,
      bumpMap: concBump,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const rebarSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a32,
      roughness: 0.62,
      metalness: 0.85,
    })
  );

  const brushedSteel = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      map: steelMap,
      roughness: 0.24,
      metalness: 0.92,
      anisotropy: isSoftwareGl ? 0 : 0.75,
      clearcoat: 0.15,
    })
  );

  const steelDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x292d34,
      roughness: 0.42,
      metalness: 0.88,
    })
  );

  const cutStone = track(
    new THREE.MeshStandardMaterial({
      color: 0xe7dfd1,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.08,
      roughness: 0.86,
      metalness: 0.03,
    })
  );

  const keystone = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6b88d,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.09,
      roughness: 0.78,
      metalness: 0.05,
    })
  );

  const timber = track(
    new THREE.MeshStandardMaterial({
      color: 0xb07d4f,
      map: woodMap,
      roughness: 0.76,
      metalness: 0.02,
    })
  );

  const curtainGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.08,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.82,
      transparent: true,
      opacity: isSoftwareGl ? 0.45 : 0.92,
      ior: 1.52,
      thickness: 0.4,
      clearcoat: 1.0,
    })
  );

  const copperPipe = track(
    new THREE.MeshStandardMaterial({
      color: 0xc87533,
      roughness: 0.28,
      metalness: 0.92,
    })
  );

  const pvcPipe = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.08,
    })
  );

  const scaffoldSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.45,
      metalness: 0.75,
    })
  );

  const craneYellow = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.36,
      metalness: 0.42,
    })
  );

  const machineryOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.38,
      metalness: 0.38,
    })
  );

  const rubberTire = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  const paver = track(
    new THREE.MeshStandardMaterial({
      color: 0xa8a29e,
      map: pavTex,
      roughness: 0.85,
      metalness: 0.04,
    })
  );

  const brassPlaque = track(
    new THREE.MeshPhysicalMaterial({
      map: plaqueTex,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.8,
      anisotropy: isSoftwareGl ? 0 : 0.6,
    })
  );

  const signBoard = track(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.4,
      metalness: 0.25,
    })
  );

  const blueprintTableMat = track(
    new THREE.MeshStandardMaterial({
      map: bpTex,
      roughness: 0.55,
      metalness: 0.05,
    })
  );

  const helmetDecalMat = track(
    new THREE.MeshStandardMaterial({
      map: helmTex,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  const architectJacket = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.05,
    })
  );

  const leatherBelt = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c3317,
      roughness: 0.62,
      metalness: 0.12,
    })
  );

  const waterSurface = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e7490,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.68 : 0.88,
      ior: 1.33,
      clearcoat: 1.0,
    })
  );

  return {
    concreteWet,
    concreteCured,
    rebarSteel,
    brushedSteel,
    steelDark,
    cutStone,
    keystone,
    timber,
    curtainGlass,
    copperPipe,
    pvcPipe,
    scaffoldSteel,
    craneYellow,
    machineryOrange,
    rubberTire,
    paver,
    brassPlaque,
    signBoard,
    blueprintTableMat,
    helmetDecalMat,
    architectJacket,
    leatherBelt,
    waterSurface,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
