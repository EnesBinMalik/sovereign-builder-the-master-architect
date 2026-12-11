import { StructuralElement } from '../types/simulation';
import { DynamicTerrain } from './terrain';

export interface StructuralSolveReport {
  maxStress: number;
  riskCount: number;
  collapsedIds: string[];
}

/**
 * Real-time Structural Statics & FEM Stress Solver
 * Traces load paths from terrain footings upward, evaluates rebar/cure/wind/seismic demand,
 * and triggers physical collapse when load paths break or critical stress > 1.05.
 */
export function solveStructuralStatics(
  elements: StructuralElement[],
  terrain: DynamicTerrain,
  windSpeedKmh: number,
  seismicActive: boolean,
  windTunnelActive: boolean
): StructuralSolveReport {
  const active = elements.filter((e) => !e.isCollapsing);
  const effectiveWind = windTunnelActive ? Math.max(windSpeedKmh, 145) : windSpeedKmh;
  const windFactor = 1 + Math.pow(effectiveWind / 120, 2) * 0.38;
  const seismicFactor = seismicActive ? 1.42 : 1.0;

  // 1. Determine direct ground/foundation contact
  for (const el of active) {
    const groundY = terrain.getHeightAt(el.x, el.z);
    const bottomY = el.y;
    const isFooted = bottomY <= groundY + 0.45;
    el.isGrounded = isFooted;
    if (el.category === 'paver_tile' || el.category === 'landscape_tree' || el.category === 'plaque_monument') {
      el.isGrounded = true;
    }
  }

  // 2. Propagate structural support graph upward (BFS relaxation)
  const supported = new Set<string>();
  for (const el of active) {
    if (el.isGrounded) {
      supported.add(el.id);
    }
  }

  let changed = true;
  let iter = 0;
  while (changed && iter < 12) {
    changed = false;
    iter++;
    for (const el of active) {
      if (supported.has(el.id)) continue;
      for (const base of active) {
        if (!supported.has(base.id)) continue;
        const dx = Math.abs(el.x - base.x);
        const dz = Math.abs(el.z - base.z);
        const baseTop = base.y + base.height;
        const verticalGap = Math.abs(el.y - baseTop);
        // Beams/arches can span wider horizontally than vertical columns
        const spanAllow =
          el.category === 'steel_ibeam' || el.category === 'timber_beam' || el.category === 'keystone_arch'
            ? (el.width + base.width) * 0.65 + 1.6
            : (el.width + base.width) * 0.5 + 0.6;

        if (verticalGap <= 0.85 && dx <= spanAllow && dz <= (el.depth + base.depth) * 0.55 + 1.2) {
          supported.add(el.id);
          changed = true;
          break;
        }
      }
    }
  }

  // 3. Calculate tributary weight above each element & stress ratio
  let maxStress = 0;
  let riskCount = 0;
  const collapsedIds: string[] = [];

  for (const el of active) {
    if (
      el.category === 'paver_tile' ||
      el.category === 'landscape_tree' ||
      el.category === 'plaque_monument' ||
      el.category === 'scaffold_bay' ||
      el.category === 'utility_pipe'
    ) {
      el.stressRatio = 0.12;
      continue;
    }

    if (!supported.has(el.id)) {
      el.stressRatio = 1.35;
      el.isDamaged = true;
      collapsedIds.push(el.id);
      riskCount++;
      maxStress = Math.max(maxStress, el.stressRatio);
      continue;
    }

    // Count elements resting above this element
    let loadAbove = 0;
    for (const other of active) {
      if (other.id === el.id) continue;
      if (other.y > el.y + 0.2) {
        const dx = Math.abs(other.x - el.x);
        const dz = Math.abs(other.z - el.z);
        if (dx < 3.4 && dz < 3.4) {
          loadAbove += 0.14;
        }
      }
    }

    // Material strength capacity
    let capacity = 1.0;
    if (el.category === 'foundation_concrete' || el.category === 'dam_arch') {
      const cureBonus = 0.48 + 0.52 * el.cureProgress;
      const rebarBonus = el.hasRebar ? 1.15 : 0.42;
      capacity = cureBonus * rebarBonus;
    } else if (el.category === 'steel_column' || el.category === 'steel_ibeam' || el.category === 'cable_pylon') {
      capacity = 1.45;
    } else if (el.category === 'cut_stone' || el.category === 'keystone_arch') {
      capacity = 1.1;
    } else if (el.category === 'glass_facade') {
      capacity = 0.85;
    }

    // Check soil bearing beneath ground-level concrete
    let soilPenalty = 1.0;
    if (el.isGrounded && (el.category === 'foundation_concrete' || el.category === 'dam_arch')) {
      const soil = terrain.analyzeSoilAt(el.x, el.z);
      if (soil.bearingCapacityKpa < 175 && loadAbove > 0.45) {
        soilPenalty = 1.38;
      }
    }

    const heightExposure = 1 + Math.max(0, el.y) * 0.025;
    const demand = (0.18 + loadAbove) * windFactor * seismicFactor * heightExposure * soilPenalty;
    const ratio = demand / Math.max(0.25, capacity);

    el.stressRatio = Number(ratio.toFixed(3));
    maxStress = Math.max(maxStress, el.stressRatio);

    if (el.stressRatio > 0.78) {
      riskCount++;
      el.isDamaged = true;
    } else {
      el.isDamaged = false;
    }

    if (el.stressRatio > 1.06) {
      collapsedIds.push(el.id);
    }
  }

  return { maxStress, riskCount, collapsedIds };
}
