import * as THREE from 'three';
import {
  applyCutawayState,
  applyExplodedState,
} from '../shared/geometryUtils.js';
import {
  buildTrinityEnclosure,
  buildTrinityAirlock,
} from './enclosureAndAirlock.js';
import {
  buildTrinityBiTower,
  buildTrinityTestCore,
} from './burninAndTestCore.js';
import { buildIsolatedAviBay } from './isolatedAviBay.js';
import { buildUnifiedCarrierFlow } from './unifiedCarrierFlow.js';

/**
 * Camera presets synced 1:1 with `EQUIPMENT_SPECS.allinone.cameraPresets`.
 */
const ALLINONE_CAMERA_PRESETS = [
  { id: 'overview', labelKo: '전체', position: [1.55, 2.85, 6.25], target: [0.55, 1.05, 0.0] },
  { id: 'airlock', labelKo: '열·진동 에어락', position: [0.75, 1.75, 2.65], target: [0.65, 1.05, 0.0] },
  { id: 'bi-test', labelKo: '번인·512P 코어', position: [-1.45, 2.05, 3.65], target: [-0.85, 1.08, 0.0] },
  { id: 'avi-bay', labelKo: '제진 6면 AVI', position: [2.15, 1.85, 2.85], target: [1.48, 1.02, 0.0] },
  { id: 'top', labelKo: '상단 레이아웃', position: [0.55, 6.65, 1.45], target: [0.55, 0.95, 0.0] },
];

/**
 * Factory for Project **TRINITY-X1** (3-in-1 Modular All-in-One: Burn-In + 512P FT + Isolated 6-Side AVI)
 * with live 3D toggle to **HYBRID-HTV** (2-in-1 Handler + 6-Side AVI with OHT Burn-In Farm Docking Port).
 *
 * Coordinate convention: `1 unit = 1 meter`, floor `y = 0`, operator front faces `+Z`.
 * Overall envelope: `4.40m W × 2.25m H × 1.85m D` (centered at X = 0):
 *  - Zone A (`X ∈ [-2.15, -0.85]`): Multi-Tier Rapid Burn-In Tower / OHT BI-Farm Buffer Port (`trinity-bi-tower`)
 *  - Zone B (`X ∈ [-0.85, +0.45]`): 512P ATE Direct Final Test Core + Hybrid ATC (`trinity-test-core`)
 *  - Zone C (`X ∈ [+0.45, +0.85]`): Thermal Air-Curtain & Vibration-Isolation Airlock (`trinity-airlock`)
 *  - Zone D (`X ∈ [+0.85, +2.15]`): Decoupled Granite 6-Side HEXA AVI & 3-Bin Sorter (`trinity-granite-base`, `trinity-avi-optics`, `trinity-sorter-ai`)
 *  - Continuous Universal Hybrid Carrier Flow (`trinity-carrier-flow`) at rail height `Y = 0.92, Z = 0.00`.
 *
 * @param {object} shared - `{ materials, geometryUtils, textures }`
 */
export function buildAllInOne(shared) {
  const materials = shared?.materials || shared;
  const group = new THREE.Group();
  group.name = 'TRINITY_X1_AllInOne_Root';

  // Zone A-C + Dual-Frame Enclosure (owned by @burnin-3d)
  const encMod = buildTrinityEnclosure(materials);
  const biMod = buildTrinityBiTower(materials);
  const testMod = buildTrinityTestCore(materials);
  const airlockMod = buildTrinityAirlock(materials);

  // Zone D Isolated Granite AVI Bay + Continuous Unified Carrier Flow (owned by @avi-3d)
  const aviBay = buildIsolatedAviBay(shared);
  const carrierFlow = buildUnifiedCarrierFlow(shared);

  const localModules = [encMod, biMod, testMod, airlockMod];
  const subAssemblies = [aviBay, carrierFlow];

  for (const mod of localModules) {
    if (mod?.object3D) group.add(mod.object3D);
  }
  for (const sub of subAssemblies) {
    if (sub?.group) group.add(sub.group);
  }

  // Collect unified flat module list across all 8 clickable subsystems
  const modules = [...localModules];
  for (const sub of subAssemblies) {
    if (Array.isArray(sub?.modules)) {
      modules.push(...sub.modules);
    }
  }

  let currentViewMode = 'normal';
  let cutawayFactor = 0;
  let explodeFactor = 0;

  function setViewMode(mode) {
    currentViewMode = mode || 'normal';
    for (const sub of subAssemblies) {
      sub?.setViewMode?.(currentViewMode);
    }
  }

  function update(simState, dt) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    const activeMode = simState?.viewMode || currentViewMode;
    const lerpAlpha = Math.min(1, safeDt * 6.0);

    const targetCutaway = activeMode === 'cutaway' ? 1 : 0;
    const targetExplode = activeMode === 'exploded' ? 1 : 0;

    if (Math.abs(cutawayFactor - targetCutaway) > 0.002) {
      cutawayFactor = THREE.MathUtils.lerp(cutawayFactor, targetCutaway, lerpAlpha);
      if (Math.abs(cutawayFactor - targetCutaway) <= 0.002) cutawayFactor = targetCutaway;
      applyCutawayState(group, cutawayFactor > 0.01, cutawayFactor);
    }

    if (Math.abs(explodeFactor - targetExplode) > 0.002) {
      explodeFactor = THREE.MathUtils.lerp(explodeFactor, targetExplode, lerpAlpha);
      if (Math.abs(explodeFactor - targetExplode) <= 0.002) explodeFactor = targetExplode;
      applyExplodedState(group, explodeFactor);
    }

    for (const mod of localModules) {
      mod.update?.(simState, safeDt, activeMode);
    }
    for (const sub of subAssemblies) {
      sub?.update?.(simState, safeDt);
    }
  }

  function dispose() {
    for (const mod of localModules) {
      mod.dispose?.();
    }
    for (const sub of subAssemblies) {
      sub?.dispose?.();
    }
    const disposedGeos = new Set();
    group.traverse((child) => {
      if (child.isMesh && child.geometry && !disposedGeos.has(child.geometry)) {
        disposedGeos.add(child.geometry);
        child.geometry.dispose();
      }
    });
  }

  return {
    id: 'allinone',
    group,
    modules,
    cameraPresets: ALLINONE_CAMERA_PRESETS,
    setViewMode,
    update,
    dispose,
  };
}
