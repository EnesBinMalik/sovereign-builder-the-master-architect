import * as THREE from 'three';
import { ProjectId, SoilAnalysisResult, WeatherSeason } from '../types/simulation';

export const TERRAIN_SIZE = 160;
export const TERRAIN_SEGMENTS = 96;

export class DynamicTerrain {
  public readonly mesh: THREE.Mesh;
  public readonly geometry: THREE.PlaneGeometry;
  public readonly material: THREE.MeshStandardMaterial;
  private baseHeights: Float32Array;
  private deltas: Float32Array;
  private rutMask: Float32Array;
  private projectId: ProjectId = 'stone_manor';
  private season: WeatherSeason = 'spring_clear';

  constructor() {
    this.geometry = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    this.geometry.rotateX(-Math.PI / 2);

    const count = this.geometry.attributes.position.count;
    this.baseHeights = new Float32Array(count);
    this.deltas = new Float32Array(count);
    this.rutMask = new Float32Array(count);

    const colors = new Float32Array(count * 3);
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.name = 'terrain';

    this.configureForProject('stone_manor');
  }

  public configureForProject(projectId: ProjectId) {
    this.projectId = projectId;
    this.deltas.fill(0);
    this.rutMask.fill(0);

    const pos = this.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.computeBaseHeight(x, z, projectId);
      this.baseHeights[i] = h;
      pos.setY(i, h);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.refreshColors();
  }

  private computeBaseHeight(x: number, z: number, projectId: ProjectId): number {
    const distFromCenter = Math.hypot(x, z);
    // Natural outer mountain ring starting beyond 38m so outdoor perimeter feels grounded
    const rim = Math.max(0, distFromCenter - 36);
    const outerHills =
      Math.pow(rim * 0.055, 1.45) *
      (1.0 + 0.35 * Math.sin(x * 0.08) * Math.cos(z * 0.07));
    const micro = 0.14 * Math.sin(x * 0.17) * Math.cos(z * 0.15) + 0.06 * Math.cos(x * 0.4 + z * 0.3);

    if (projectId === 'suspension_bridge') {
      // Deep canyon running along Z axis centered at X=0
      const gorge = -8.5 * Math.exp(-(x * x) / (2 * 9.5 * 9.5));
      return outerHills + gorge + micro * 0.7;
    }
    if (projectId === 'hydro_dam') {
      // Narrow rocky gorge along Z with rising upstream cliffs
      const gorge = -9.5 * Math.exp(-(x * x) / (2 * 10.5 * 10.5));
      const valleySlope = z < -12 ? Math.min(4, (-12 - z) * 0.08) : 0;
      return outerHills + gorge + valleySlope + micro * 0.8;
    }
    if (projectId === 'mountain_observatory') {
      // Elevated plateau & rocky ridge at Z = -14
      const plateau = 3.2 * Math.exp(-(distFromCenter * distFromCenter) / (2 * 22 * 22));
      const peak = z < -10 ? 7.5 * Math.exp(-((x * x) / 360 + ((z + 24) * (z + 24)) / 140)) : 0;
      return outerHills * 1.15 + plateau + peak + micro;
    }
    if (projectId === 'stone_manor') {
      // Gentle creek depression at X > 14
      const creek = -1.6 * Math.exp(-((x - 16) * (x - 16)) / 24);
      return outerHills * 0.8 + creek + micro * 0.6;
    }
    // Autonomous campus / Free architect: smooth graded valley
    return outerHills * 0.75 + micro * 0.4;
  }

  public setSeason(season: WeatherSeason) {
    this.season = season;
    this.material.roughness = season === 'autumn_rain' ? 0.48 : season === 'winter_frost' ? 0.65 : 0.92;
    this.refreshColors();
  }

  public getHeightAt(x: number, z: number): number {
    const half = TERRAIN_SIZE / 2;
    const gx = ((x + half) / TERRAIN_SIZE) * TERRAIN_SEGMENTS;
    const gz = ((z + half) / TERRAIN_SIZE) * TERRAIN_SEGMENTS;
    const ix = THREE.MathUtils.clamp(Math.floor(gx), 0, TERRAIN_SEGMENTS - 1);
    const iz = THREE.MathUtils.clamp(Math.floor(gz), 0, TERRAIN_SEGMENTS - 1);
    const fx = THREE.MathUtils.clamp(gx - ix, 0, 1);
    const fz = THREE.MathUtils.clamp(gz - iz, 0, 1);
    const stride = TERRAIN_SEGMENTS + 1;
    const pos = this.geometry.attributes.position;
    const h00 = pos.getY(iz * stride + ix);
    const h10 = pos.getY(iz * stride + ix + 1);
    const h01 = pos.getY((iz + 1) * stride + ix);
    const h11 = pos.getY((iz + 1) * stride + ix + 1);
    const h0 = h00 + (h10 - h00) * fx;
    const h1 = h01 + (h11 - h01) * fx;
    return h0 + (h1 - h0) * fz;
  }

  public getDeltaAt(x: number, z: number): number {
    const idx = this.nearestVertexIndex(x, z);
    return this.deltas[idx];
  }

  private nearestVertexIndex(x: number, z: number): number {
    const half = TERRAIN_SIZE / 2;
    const ix = THREE.MathUtils.clamp(Math.round(((x + half) / TERRAIN_SIZE) * TERRAIN_SEGMENTS), 0, TERRAIN_SEGMENTS);
    const iz = THREE.MathUtils.clamp(Math.round(((z + half) / TERRAIN_SIZE) * TERRAIN_SEGMENTS), 0, TERRAIN_SEGMENTS);
    return iz * (TERRAIN_SEGMENTS + 1) + ix;
  }

  public deformAt(x: number, z: number, radius: number, deltaAmount: number): number {
    const pos = this.geometry.attributes.position;
    let totalVolume = 0;
    const r2 = radius * radius;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const d2 = (vx - x) * (vx - x) + (vz - z) * (vz - z);
      if (d2 <= r2) {
        const falloff = 1 - Math.sqrt(d2) / radius;
        const change = deltaAmount * falloff;
        const nextDelta = THREE.MathUtils.clamp(this.deltas[i] + change, -4.5, 4.0);
        const applied = nextDelta - this.deltas[i];
        this.deltas[i] = nextDelta;
        pos.setY(i, this.baseHeights[i] + nextDelta);
        totalVolume += Math.abs(applied);
      }
    }
    if (totalVolume > 0) {
      pos.needsUpdate = true;
      this.geometry.computeVertexNormals();
      this.refreshColors();
    }
    return totalVolume;
  }

  public stampTireTrack(x: number, z: number, radius = 1.6) {
    if (this.season !== 'autumn_rain') return;
    const pos = this.geometry.attributes.position;
    let changed = false;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const d = Math.hypot(vx - x, vz - z);
      if (d < radius) {
        this.rutMask[i] = Math.min(1, this.rutMask[i] + (1 - d / radius) * 0.45);
        changed = true;
      }
    }
    if (changed) {
      this.refreshColors();
    }
  }

  public analyzeSoilAt(x: number, z: number): SoilAnalysisResult {
    const delta = this.getDeltaAt(x, z);
    const excavatedDepth = Math.max(0, -delta);
    const topsoilDepth = Math.max(0, 0.45 - excavatedDepth);
    const clayDepth = Math.max(0, 1.35 - Math.max(0, excavatedDepth - 0.45));
    const bedrockDepth = Math.max(0.2, 1.8 - excavatedDepth);
    const isRockyRegion =
      this.projectId === 'mountain_observatory' || this.projectId === 'hydro_dam' || this.projectId === 'suspension_bridge';
    const baseKpa = isRockyRegion ? 240 : 145;
    const bearingCapacityKpa = Math.round(
      baseKpa + excavatedDepth * 145 + (excavatedDepth >= 1.2 ? 110 : 0)
    );
    const moisturePct =
      this.season === 'autumn_rain' ? 74 : this.season === 'winter_frost' ? 28 : this.season === 'summer_sun' ? 16 : 38;

    let recommendation = 'Sağlam zemin katmanı — temel dökümüne uygun.';
    if (bearingCapacityKpa < 210) {
      recommendation = 'Üst toprak tabakası yumuşak — en az 0.8m daha kazı önerilir.';
    }
    return {
      x: Number(x.toFixed(1)),
      z: Number(z.toFixed(1)),
      topsoilDepth: Number(topsoilDepth.toFixed(2)),
      clayDepth: Number(clayDepth.toFixed(2)),
      bedrockDepth: Number(bedrockDepth.toFixed(2)),
      bearingCapacityKpa,
      moisturePct,
      recommendation,
    };
  }

  public refreshColors() {
    const pos = this.geometry.attributes.position;
    const col = this.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const d = this.deltas[i];
      const rut = this.rutMask[i];

      let r = 0.34;
      let g = 0.39;
      let b = 0.24;

      if (this.season === 'winter_frost') {
        r = 0.78;
        g = 0.82;
        b = 0.86;
      } else if (this.season === 'summer_sun') {
        r = 0.44;
        g = 0.41;
        b = 0.25;
      }

      // Exposed soil strata inside excavation
      if (d < -1.25) {
        // Bedrock slate
        r = 0.34;
        g = 0.36;
        b = 0.39;
      } else if (d < -0.35) {
        // Clay strata
        r = 0.46;
        g = 0.31;
        b = 0.21;
      } else if (d > 0.25) {
        // Fresh dumped fill soil
        r = 0.42;
        g = 0.33;
        b = 0.22;
      } else if (y > 4.0) {
        // Mountain rock
        r = 0.43;
        g = 0.42;
        b = 0.4;
      } else if (y < -2.2) {
        // Canyon / riverbed stone
        r = 0.28;
        g = 0.3;
        b = 0.31;
      }

      if (this.season === 'autumn_rain') {
        r *= 0.72;
        g *= 0.72;
        b *= 0.74;
        if (rut > 0.05) {
          r = r * (1 - rut * 0.55) + 0.14 * rut;
          g = g * (1 - rut * 0.55) + 0.1 * rut;
          b = b * (1 - rut * 0.55) + 0.07 * rut;
        }
      }

      col.setXYZ(i, r, g, b);
    }
    col.needsUpdate = true;
  }

  public exportDeltas(): Array<{ index: number; delta: number }> {
    const out: Array<{ index: number; delta: number }> = [];
    for (let i = 0; i < this.deltas.length; i++) {
      if (Math.abs(this.deltas[i]) > 0.02) {
        out.push({ index: i, delta: Number(this.deltas[i].toFixed(3)) });
      }
    }
    return out;
  }

  public importDeltas(entries: Array<{ index: number; delta: number }>) {
    this.deltas.fill(0);
    const pos = this.geometry.attributes.position;
    for (const item of entries) {
      if (item.index >= 0 && item.index < this.deltas.length) {
        this.deltas[item.index] = item.delta;
      }
    }
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, this.baseHeights[i] + this.deltas[i]);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.refreshColors();
  }

  public dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
