import * as THREE from 'three';
import {
  applyCutawayState,
  applyExplodedState,
} from '../shared/geometryUtils.js';
import {
  HTV_SOCKET_GRID,
  buildHtvEnclosure,
  buildHtvHandlerCore,
  buildHtvAteTester,
} from './handlerSection.js';
import {
  buildHtvEfailEjector,
  buildHtvAirlockBypass,
} from './airlockBypass.js';
import { buildDualLaneAvi } from './dualLaneAvi.js';
import { buildClosedLoopFlow } from './closedLoopFlow.js';

/**
 * Camera presets synced 1:1 with `EQUIPMENT_SPECS.hybridhtv.cameraPresets`.
 */
const HYBRID_HTV_CAMERA_PRESETS = [
  { id: 'overview', labelKo: '전체', position: [1.65, 3.05, 6.75], target: [0.55, 1.05, 0.0] },
  { id: 'ate-dock', labelKo: '512P ATE 도킹', position: [-3.35, 2.15, -2.55], target: [-1.35, 0.95, -0.45] },
  { id: 'airlock', labelKo: '결로방지·에어락', position: [0.52, 1.80, 2.75], target: [0.42, 1.02, 0.0] },
  { id: 'handler-sites', labelKo: '512P 소켓 매트릭스', position: [-1.45, 2.05, 3.35], target: [-1.35, 1.05, 0.0] },
  { id: 'dual-avi', labelKo: '듀얼레인 6면 AVI', position: [1.95, 1.95, 2.95], target: [1.42, 1.02, 0.0] },
  { id: 'closed-loop', labelKo: 'Closed-Loop 피드백', position: [0.25, 2.45, 4.85], target: [0.05, 1.25, 0.0] },
];

/**
 * Returns the exact 3D world-space position of any 512P Socket Matrix tile (`tileIndex ∈ [0..127]`)
 * so the overhead Closed-Loop Telemetry Pulse Arc lands cleanly on the exact offending socket!
 *
 * @param {number} tileIndex
 * @returns {THREE.Vector3}
 */
export function getHtvSocketTilePosition(tileIndex) {
  const safeIdx = Math.max(0, Math.min(127, Math.floor(Number(tileIndex) || 0)));
  const r = Math.floor(safeIdx / HTV_SOCKET_GRID.cols);
  const c = safeIdx % HTV_SOCKET_GRID.cols;
  return new THREE.Vector3(
    HTV_SOCKET_GRID.startX + c * HTV_SOCKET_GRID.stepX,
    HTV_SOCKET_GRID.y + 0.02,
    HTV_SOCKET_GRID.startZ + r * HTV_SOCKET_GRID.stepZ
  );
}

/**
 * Factory for Flagship **HYBRID-HTV** (512P Final Test Handler + E-Fail Pre-Filter +
 * -70°C Dew-Point De-Condensation Airlock & 12-Tray Bypass Buffer + Decoupled Dual-Lane 32k UPH 6-Side HEXA AVI
 * + Live Closed-Loop Socket-to-AVI Auto-Masking).
 *
 * Scale: `1 unit = 1 meter`, floor `y = 0`, operator front faces `+Z`.
 * Footprint: `4.80m (W) × 2.25m (H) × 1.95m (D)`.
 *
 * @param {object} shared - `{ materials, geometryUtils, textures }`
 */
export function buildHybridHTV(shared) {
  const materials = shared?.materials || shared;
  const group = new THREE.Group();
  group.name = 'HYBRID_HTV_Root';

  // Zones 1–3 + Dual-Frame Decoupled Enclosure + Rear 512P ATE Mainframe (owned by @burnin-3d)
  const encMod = buildHtvEnclosure(materials);
  const handlerMod = buildHtvHandlerCore(materials);
  const ateMod = buildHtvAteTester(materials);
  const efailMod = buildHtvEfailEjector(materials);
  const airlockMod = buildHtvAirlockBypass(materials);

  // Zone 4 Decoupled Dual-Lane 6-Side AVI + Continuous Flow & Closed-Loop Telemetry Arc (owned by @avi-3d)
  const dualAvi = buildDualLaneAvi(shared);
  const closedLoop = buildClosedLoopFlow(shared, {
    getSocketTilePosition: getHtvSocketTilePosition,
  });

  const localModules = [encMod, handlerMod, ateMod, efailMod, airlockMod];
  const subAssemblies = [dualAvi, closedLoop];

  for (const mod of localModules) {
    if (mod?.object3D) group.add(mod.object3D);
  }
  for (const sub of subAssemblies) {
    if (sub?.group) group.add(sub.group);
  }

  // Flat unified module registry across all 8 clickable subsystems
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
    id: 'hybridhtv',
    group,
    modules,
    cameraPresets: HYBRID_HTV_CAMERA_PRESETS,
    setViewMode,
    update,
    dispose,
  };
}
