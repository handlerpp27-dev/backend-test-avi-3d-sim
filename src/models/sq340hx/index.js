import * as THREE from 'three';
import {
  createSharedMaterials,
  createLabelTexture,
  createHMITexture,
  createBGATexture,
  createLedMaterial,
} from '../shared/materials.js';
import * as defaultGeoUtils from '../shared/geometryUtils.js';
import { buildEnclosureModule, buildVisionHMIModule } from './enclosure.js';
import { buildLoaderStackersModule, buildSorterUnloaderModule } from './trayHandling.js';
import {
  buildTop3DOpticsModule,
  buildSide4OpticsModule,
  buildBottom3DOpticsModule,
} from './opticsHexa.js';
import { buildPickerGantryModule } from './packageFlow.js';

/**
 * Builds the complete interactive 3D model for the
 * **Intekplus iPIS-SQ340HX** (HEXA 6-Side Semiconductor Package Inspection System / AVI).
 *
 * Coordinate convention:
 *   1 unit = 1 meter, cleanroom floor at Y = 0, operator front faces +Z, centered at X = 0, Z = 0.
 *   Footprint: 2.10m (W) × 1.95m (H) × 1.45m (D).
 *
 * Clickable module IDs (`equipmentId = 'sq340hx'`):
 *   1. `sq340-enclosure`
 *   2. `sq340-loader-stackers`
 *   3. `sq340-picker-gantry`
 *   4. `sq340-top-3d-optics`
 *   5. `sq340-side-4-optics`
 *   6. `sq340-bottom-3d-optics`
 *   7. `sq340-sorter-unloader`
 *   8. `sq340-vision-hmi`
 *
 * @param {object} [shared] - `{ materials, geometryUtils, textures }` provided by SceneManager/main.js
 * @returns {{ id: string, group: THREE.Group, modules: Array<object>, cameraPresets: Array<object>, setViewMode: (mode: string) => void, update: (simState: object, dt: number) => void, dispose: () => void }}
 */
export function buildSQ340HX(shared = {}) {
  const ownsMaterials = !shared?.materials;
  const materials = shared?.materials || createSharedMaterials();
  const geo = shared?.geometryUtils || defaultGeoUtils;
  const textures = {
    createLabelTexture: shared?.textures?.createLabelTexture || createLabelTexture,
    createHMITexture: shared?.textures?.createHMITexture || createHMITexture,
    createBGATexture: shared?.textures?.createBGATexture || createBGATexture,
    createLedMaterial: shared?.textures?.createLedMaterial || createLedMaterial,
  };

  const disposables = {
    materials: [],
    textures: [],
  };

  const ctx = { materials, geo, textures, disposables };
  const EQUIPMENT_ID = 'sq340hx';

  const root = new THREE.Group();
  root.name = 'Intekplus_iPIS_SQ340HX_Root';
  root.userData.equipmentId = EQUIPMENT_ID;

  // Build all 8 modular subsystems
  const enclosureMod = buildEnclosureModule(ctx);
  const loaderMod = buildLoaderStackersModule(ctx);
  const gantryMod = buildPickerGantryModule(ctx);
  const top3dMod = buildTop3DOpticsModule(ctx);
  const side4Mod = buildSide4OpticsModule(ctx);
  const bottom3dMod = buildBottom3DOpticsModule(ctx);
  const sorterMod = buildSorterUnloaderModule(ctx);
  const hmiMod = buildVisionHMIModule(ctx);

  // Register & tag every module with exact moduleId, equipmentId, and smooth explodedOffset
  const moduleDefs = [
    { id: 'sq340-enclosure', mod: enclosureMod, explodedOffset: [0.0, 0.36, 0.42] },
    { id: 'sq340-loader-stackers', mod: loaderMod, explodedOffset: [-0.62, 0.0, 0.22] },
    { id: 'sq340-picker-gantry', mod: gantryMod, explodedOffset: [0.0, 0.52, 0.0] },
    { id: 'sq340-top-3d-optics', mod: top3dMod, explodedOffset: [-0.26, 0.42, 0.18] },
    { id: 'sq340-side-4-optics', mod: side4Mod, explodedOffset: [0.0, 0.34, 0.36] },
    { id: 'sq340-bottom-3d-optics', mod: bottom3dMod, explodedOffset: [0.24, -0.32, 0.22] },
    { id: 'sq340-sorter-unloader', mod: sorterMod, explodedOffset: [0.62, 0.0, 0.22] },
    { id: 'sq340-vision-hmi', mod: hmiMod, explodedOffset: [0.48, 0.16, 0.46] },
  ];

  const modules = [];
  for (const def of moduleDefs) {
    geo.tagModule(def.mod.group, def.id, EQUIPMENT_ID, {
      explodedOffset: def.explodedOffset,
    });
    root.add(def.mod.group);
    modules.push({
      id: def.id,
      equipmentId: EQUIPMENT_ID,
      group: def.mod.group,
      object3D: def.mod.group,
      explodedOffset: def.explodedOffset,
    });
  }

  const cameraPresets = [
    { id: 'overview', labelKo: '전체', position: [3.05, 2.15, 3.25], target: [0.0, 0.98, 0.0] },
    { id: 'front', labelKo: '파노라마 전면', position: [0.0, 1.18, 3.45], target: [0.0, 0.98, 0.05] },
    { id: 'optics', labelKo: '6면 광학 헤드', position: [0.45, 1.52, 1.85], target: [0.0, 1.05, 0.0] },
    { id: 'gantry', labelKo: '멀티 피커 갠트리', position: [-1.4, 1.75, 2.05], target: [-0.2, 1.15, 0.0] },
    { id: 'sorter', labelKo: '멀티빈 소터', position: [2.25, 1.45, 2.15], target: [0.75, 0.95, 0.0] },
  ];

  // Smooth view-mode transition state (normal | cutaway | exploded)
  let targetCutaway = 0;
  let currentCutaway = 0;
  let targetExploded = 0;
  let currentExploded = 0;

  function setViewMode(mode) {
    targetCutaway = mode === 'cutaway' ? 1 : 0;
    targetExploded = mode === 'exploded' ? 1 : 0;
  }

  function update(simState, dt = 0.016) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);

    // Sync viewMode if simState specifies it directly
    if (simState?.viewMode) {
      setViewMode(simState.viewMode);
    }

    // Smoothly interpolate Cutaway & Exploded states
    const lerpRate = Math.min(1, safeDt * 6.5);
    const prevCutaway = currentCutaway;
    const prevExploded = currentExploded;

    currentCutaway = THREE.MathUtils.lerp(currentCutaway, targetCutaway, lerpRate);
    if (Math.abs(currentCutaway - targetCutaway) < 0.002) currentCutaway = targetCutaway;

    currentExploded = THREE.MathUtils.lerp(currentExploded, targetExploded, lerpRate);
    if (Math.abs(currentExploded - targetExploded) < 0.002) currentExploded = targetExploded;

    if (currentCutaway !== prevCutaway) {
      geo.applyCutawayState(root, currentCutaway > 0.01, currentCutaway);
    }
    if (currentExploded !== prevExploded) {
      geo.applyExplodedState(root, currentExploded);
    }

    // 1. Update synchronized package flow & linear motor picker gantry
    const flowTelemetry = gantryMod.update(simState, safeDt, {
      onLoaderPick: () => loaderMod.triggerPickPulse(),
      onBinDrop: (binId) => sorterMod.triggerBinPulse(binId),
    });

    // 2. Update 6-Side HEXA Optical Modules synchronized to package positions
    top3dMod.update(simState, safeDt, flowTelemetry.topScanIntensity);
    side4Mod.update(simState, safeDt, flowTelemetry.side4FlashLevel);
    bottom3dMod.update(simState, safeDt, flowTelemetry.bottomScanActive);

    // 3. Update JEDEC Loader & Multi-Bin Unloader Stackers
    loaderMod.update(simState, safeDt, flowTelemetry.cyclePhase);
    sorterMod.update(simState, safeDt);

    // 4. Update Enclosure (panoramic doors, FFU lift, front cyan LED bar) & AI GPU Vision HMI
    enclosureMod.update(simState, safeDt, currentCutaway);
    hmiMod.update(simState, safeDt);
  }

  function dispose() {
    for (const tex of disposables.textures) {
      tex?.dispose?.();
    }
    for (const mat of disposables.materials) {
      mat?.dispose?.();
    }
    root.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
        if (child.userData._cutawayMatPrepared) {
          if (Array.isArray(child.material)) {
            child.material.forEach((mat) => mat?.dispose?.());
          } else {
            child.material?.dispose?.();
          }
        }
      }
    });
    if (ownsMaterials && typeof materials.dispose === 'function') {
      materials.dispose();
    }
  }

  return {
    id: EQUIPMENT_ID,
    group: root,
    modules,
    cameraPresets,
    setViewMode,
    update,
    dispose,
  };
}
