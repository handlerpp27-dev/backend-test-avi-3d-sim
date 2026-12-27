import * as THREE from 'three';
import {
  applyCutawayState,
  applyExplodedState,
} from '../shared/geometryUtils.js';
import { buildDM1600Enclosure } from './enclosure.js';
import { buildDM1600BibRack, buildDM1600BibLoader } from './chamberAndBibs.js';
import {
  buildDM1600Backplane,
  buildDM1600Thermal,
  buildDM1600Power,
  buildDM1600Hmi,
} from './electronicsThermal.js';

/**
 * Camera presets aligned with `EQUIPMENT_SPECS.dm1600ch.cameraPresets`.
 */
const DM1600CH_CAMERA_PRESETS = [
  { id: 'overview', labelKo: '전체', position: [3.2, 2.35, 3.6], target: [0.0, 1.05, 0.0] },
  { id: 'front', labelKo: '전면 도어', position: [0.0, 1.25, 3.9], target: [0.0, 1.05, 0.1] },
  { id: 'bib-rack', labelKo: 'BIB 랙 내부', position: [0.9, 1.35, 2.1], target: [0.0, 1.1, 0.05] },
  { id: 'rear-pe', labelKo: '후면 백플레인', position: [-2.4, 1.85, -3.2], target: [0.0, 1.05, -0.45] },
  { id: 'thermal', labelKo: '열순환 블로워', position: [-2.7, 2.25, 2.0], target: [-0.25, 1.45, -0.25] },
];

/**
 * Factory for DI Corporation **DM1600CH** (DRAM Monitoring Burn-In Tester Chamber, MBT).
 *
 * Scale: 1 unit = 1 meter, floor at y = 0, operator front faces +Z.
 * Footprint: 2.20m (W) × 2.10m (H) × 1.80m (D).
 *
 * @param {object} shared - `{ materials, geometryUtils, textures }`
 * @returns {{ id: string, group: THREE.Group, modules: Array, cameraPresets: Array, setViewMode: Function, update: Function, dispose: Function }}
 */
export function buildDM1600CH(shared) {
  const materials = shared?.materials || shared;
  const group = new THREE.Group();
  group.name = 'DI_DM1600CH_Root';

  const builtModules = [
    buildDM1600Enclosure(materials),   // 1. dm1600-enclosure
    buildDM1600BibRack(materials),     // 2. dm1600-bib-rack
    buildDM1600BibLoader(materials),   // 3. dm1600-bib-loader
    buildDM1600Backplane(materials),   // 4. dm1600-backplane
    buildDM1600Thermal(materials),     // 5. dm1600-thermal
    buildDM1600Power(materials),       // 6. dm1600-power
    buildDM1600Hmi(materials),         // 7. dm1600-hmi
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
    id: 'dm1600ch',
    group,
    modules: builtModules,
    cameraPresets: DM1600CH_CAMERA_PRESETS,
    setViewMode,
    update,
    dispose,
  };
}
