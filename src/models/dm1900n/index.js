import * as THREE from 'three';
import {
  applyCutawayState,
  applyExplodedState,
} from '../shared/geometryUtils.js';
import { buildDM1900Enclosure } from './enclosure.js';
import {
  buildDM1900FlexSlots,
  buildDM1900CarrierShuttle,
} from './chamberAndBibs.js';
import {
  buildDM1900HighSpeedPE,
  buildDM1900ThermalManifold,
  buildDM1900PowerTelemetry,
  buildDM1900Hmi,
} from './electronicsThermal.js';

/**
 * Camera presets aligned with `EQUIPMENT_SPECS.dm1900n.cameraPresets`.
 */
const DM1900N_CAMERA_PRESETS = [
  { id: 'overview', labelKo: '전체', position: [2.95, 2.2, 3.35], target: [0.0, 1.0, 0.0] },
  { id: 'front', labelKo: '멀티존 전면', position: [0.0, 1.2, 3.6], target: [0.0, 1.0, 0.1] },
  { id: 'flex-slots', labelKo: '독립 플렉스 존', position: [0.95, 1.25, 2.0], target: [0.0, 1.05, 0.1] },
  { id: 'highspeed-pe', labelKo: '고속 PE / FPGA', position: [-2.2, 1.65, -2.95], target: [0.0, 1.0, -0.45] },
  { id: 'manifold', labelKo: '멀티존 냉각 매니폴드', position: [-2.4, 2.05, 1.65], target: [-0.3, 1.25, -0.2] },
];

/**
 * Factory for DI Corporation **DM1900N** (NAND Flash / eMCP Multi-Flexibility Tester, MFT).
 *
 * Scale: 1 unit = 1 meter, floor at y = 0, operator front faces +Z.
 * Footprint: 1.90m (W) × 2.00m (H) × 1.65m (D).
 *
 * @param {object} shared - `{ materials, geometryUtils, textures }`
 * @returns {{ id: string, group: THREE.Group, modules: Array, cameraPresets: Array, setViewMode: Function, update: Function, dispose: Function }}
 */
export function buildDM1900N(shared) {
  const materials = shared?.materials || shared;
  const group = new THREE.Group();
  group.name = 'DI_DM1900N_Root';

  const builtModules = [
    buildDM1900Enclosure(materials),        // 1. dm1900-enclosure
    buildDM1900FlexSlots(materials),        // 2. dm1900-flex-slots
    buildDM1900HighSpeedPE(materials),      // 3. dm1900-highspeed-pe
    buildDM1900ThermalManifold(materials),  // 4. dm1900-thermal-manifold
    buildDM1900CarrierShuttle(materials),   // 5. dm1900-carrier-shuttle
    buildDM1900PowerTelemetry(materials),   // 6. dm1900-power-telemetry
    buildDM1900Hmi(materials),              // 7. dm1900-hmi
  ];

  for (const mod of builtModules) {
    group.add(mod.object3D);
  }

  let currentViewMode = 'normal';
  let cutawayFactor = 0;
  let explodeFactor = 0;

  function setViewMode(mode) {
    currentViewMode = mode || 'normal';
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

    for (const mod of builtModules) {
      mod.update?.(simState, safeDt, activeMode);
    }
  }

  function dispose() {
    for (const mod of builtModules) {
      mod.dispose?.();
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
    id: 'dm1900n',
    group,
    modules: builtModules,
    cameraPresets: DM1900N_CAMERA_PRESETS,
    setViewMode,
    update,
    dispose,
  };
}
