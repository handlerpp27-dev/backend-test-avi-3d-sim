import * as THREE from 'three';
import {
  createSharedMaterials,
  createBGATexture,
  createLedMaterial,
} from '../shared/materials.js';
import * as defaultGeoUtils from '../shared/geometryUtils.js';

/**
 * Project TRINITY-X1 (All-in-One 3-Process Concept) — Universal Open-Top Hybrid Carrier
 * & Continuous Cross-Zone Flow Shuttle (`trinity-carrier-flow`).
 *
 * Coordinate Contract (`1 unit = 1m`, floor `y = 0`, operator front `+Z`):
 *   - Carrier Rail Height: Y = 0.92m along Z = 0.0
 *   - Continuous Flow Path:
 *       Zone A (Burn-In Tower / OHT Dock): X = -1.50
 *       Zone B (512P ATE Final Test Core): X = -0.20
 *       Zone C (Thermal Airlock Bridge):   X = +0.65
 *       Vibration-Isolation Seismic Break: X = +0.85 .. +0.88 (contactless shuttle jump!)
 *       Zone D (6-Side HEXA AVI Optics):   X = +1.45 -> Hand-off to Sorter at X = +1.62
 *   - Strictly flush / elevated above floor (minY >= 0.000m).
 */

const EQUIPMENT_ID = 'allinone';
const RAIL_Y = 0.92;
const BENCH_Y = 0.84;

const FLOW_START_X = -1.52;
const FLOW_END_X = 1.62;

/**
 * Builds a single carrier shuttle unit supporting dynamic visual switching between:
 *   - Universal Open-Top/Open-Bottom Hybrid Carrier (gold-trimmed PEEK/titanium open frame -> 1 swap)
 *   - Legacy 3-Tier Carrier Mode (BIB -> Test Tray -> JEDEC visual conversion -> 3 swaps)
 */
function createCarrierShuttleUnit(geo, m, pkgTopMat, pkgBotMat, pkgSideMat, registerMat, textures) {
  const unit = new THREE.Group();

  // Outer perimeter frame with an open optical window in the center so Bottom 3D optics see BGA balls!
  const frameMat = registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.45,
      roughness: 0.34,
    })
  );
  const trimMat = registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2be5a,
      metalness: 0.88,
      roughness: 0.2,
    })
  );

  const W = 0.135;
  const H = 0.012;
  const D = 0.096;
  const bar = 0.018;

  const frontBar = geo.makeBox(W, H, bar, frameMat);
  frontBar.position.set(0, 0, D * 0.5 - bar * 0.5);
  unit.add(frontBar);

  const backBar = geo.makeBox(W, H, bar, frameMat);
  backBar.position.set(0, 0, -D * 0.5 + bar * 0.5);
  unit.add(backBar);

  const leftBar = geo.makeBox(bar, H, D - bar * 2, frameMat);
  leftBar.position.set(-W * 0.5 + bar * 0.5, 0, 0);
  unit.add(leftBar);

  const rightBar = geo.makeBox(bar, H, D - bar * 2, frameMat);
  rightBar.position.set(W * 0.5 - bar * 0.5, 0, 0);
  unit.add(rightBar);

  // Corner titanium/gold precision alignment latches (highlight Universal Hybrid Carrier design)
  const trimMeshes = [];
  for (const [cx, cz] of [
    [-W * 0.5 + 0.012, -D * 0.5 + 0.012],
    [W * 0.5 - 0.012, -D * 0.5 + 0.012],
    [-W * 0.5 + 0.012, D * 0.5 - 0.012],
    [W * 0.5 - 0.012, D * 0.5 - 0.012],
  ]) {
    const latch = geo.makeBox(0.016, H + 0.004, 0.016, trimMat);
    latch.position.set(cx, 0.001, cz);
    unit.add(latch);
    trimMeshes.push(latch);
  }

  // Side thermal / process stage telemetry LED bar along front edge of carrier
  const statusLedMat = registerMat(textures.createLedMaterial(0x22d3ee, 1.5));
  const statusLed = geo.makeBox(W * 0.62, 0.006, 0.008, statusLedMat);
  statusLed.position.set(0, 0.002, D * 0.5 + 0.003);
  unit.add(statusLed);

  // 2×2 BGA Semiconductor Package array suspended cleanly in open optical pockets
  const pkgGeo = new THREE.BoxGeometry(0.032, 0.0065, 0.026);
  const pkgMats = [pkgSideMat, pkgSideMat, pkgTopMat, pkgBotMat, pkgSideMat, pkgSideMat];
  for (const px of [-0.024, 0.024]) {
    for (const pz of [-0.017, 0.017]) {
      const chip = new THREE.Mesh(pkgGeo, pkgMats);
      chip.position.set(px, 0.004, pz);
      chip.castShadow = true;
      unit.add(chip);
    }
  }

  return {
    group: unit,
    frameMeshes: [frontBar, backBar, leftBar, rightBar],
    trimMeshes,
    statusLed,
  };
}

/**
 * Builds `trinity-carrier-flow`:
 * Continuous cross-zone transfer rail (split cleanly at X=+0.85..+0.88 seismic gap)
 * + 4 animated Universal Hybrid Carriers flowing from Burn-In -> Final Test -> Airlock -> 6-Side AVI.
 *
 * @param {object} [shared]
 * @returns {{ group: THREE.Group, modules: Array<object>, update: (simState: object, dt: number) => void, setViewMode: (mode: string) => void, dispose: () => void }}
 */
export function buildUnifiedCarrierFlow(shared = {}) {
  const ownsMaterials = !shared?.materials;
  const m = shared?.materials || createSharedMaterials();
  const geo = shared?.geometryUtils || defaultGeoUtils;
  const textures = {
    createBGATexture: shared?.textures?.createBGATexture || createBGATexture,
    createLedMaterial: shared?.textures?.createLedMaterial || createLedMaterial,
  };

  const disposables = { materials: [], textures: [] };
  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  const group = new THREE.Group();
  group.name = 'trinity-carrier-flow';

  // --- 1. Left Rail Segment: Zone A (Burn-In) -> Zone B (Final Test) -> Zone C (Airlock) ---
  // Spans X ∈ [-1.64, +0.84] at Y = 0.905 (stops cleanly before the 30mm vibration-isolation gap!)
  const leftSpan = 2.48;
  const leftCenterX = -0.40;
  for (const rz of [-0.056, 0.056]) {
    const railBody = geo.makeBox(leftSpan, 0.016, 0.014, m.frameDark, `trinity-rail-left-${rz}`);
    railBody.position.set(leftCenterX, RAIL_Y - 0.015, rz);
    group.add(railBody);

    const railTop = geo.makeBox(leftSpan, 0.006, 0.01, m.brushedSteel);
    railTop.position.set(leftCenterX, RAIL_Y - 0.004, rz);
    group.add(railTop);
  }

  // Structural rail cross-ties & vertical stanchions along left segment
  for (const sx of [-1.52, -0.86, -0.20, 0.42, 0.80]) {
    const tie = geo.makeBox(0.022, 0.014, 0.13, m.anodizedSilver);
    tie.position.set(sx, RAIL_Y - 0.024, 0);
    group.add(tie);
  }

  // --- 2. Right Decoupled AVI Optical Rail Segment (Zone D Granite Bed: X ∈ [+0.89, +1.68]) ---
  // Mechanically isolated from Left Rail by 50mm air gap (X = +0.84..+0.89) and open beneath X = +1.45!
  const rightSpan = 0.79;
  const rightCenterX = 1.285;
  for (const rz of [-0.056, 0.056]) {
    const railBody = geo.makeBox(rightSpan, 0.016, 0.014, m.frameDark, `trinity-rail-right-${rz}`);
    railBody.position.set(rightCenterX, RAIL_Y - 0.015, rz);
    group.add(railBody);

    const railTop = geo.makeBox(rightSpan, 0.006, 0.01, m.brushedSteel);
    railTop.position.set(rightCenterX, RAIL_Y - 0.004, rz);
    group.add(railTop);
  }

  // Stanchions bolting right rail onto Zone D granite bench (clear of the X=+1.45 bottom optical window!)
  for (const rx of [0.92, 1.24, 1.64]) {
    for (const rz of [-0.056, 0.056]) {
      const leg = geo.makeBox(0.018, RAIL_Y - BENCH_Y - 0.02, 0.018, m.anodizedSilver);
      leg.position.set(rx, BENCH_Y + (RAIL_Y - BENCH_Y - 0.02) * 0.5, rz);
      group.add(leg);
    }
  }

  // --- 3. Legacy Carrier-Swap Penalty Nodes (Visible when useUniversalCarrier === false) ---
  // Shows extra BIB <-> Test Tray (X=-0.86) and Test Tray <-> JEDEC (X=+0.86) conversion overhead!
  const swapGateGroup = new THREE.Group();
  swapGateGroup.name = 'trinity-legacy-swap-gates';
  const swapLedMeshes = [];

  for (const sx of [-0.86, 0.86]) {
    const arch = new THREE.Group();
    arch.position.set(sx, RAIL_Y, 0);
    for (const sz of [-0.088, 0.088]) {
      const post = geo.makeBox(0.022, 0.115, 0.018, m.frameDark);
      post.position.set(0, 0.044, sz);
      arch.add(post);
    }
    const bar = geo.makeBox(0.026, 0.018, 0.195, m.safetyYellow);
    bar.position.set(0, 0.102, 0);
    arch.add(bar);

    const ledMat = registerMat(textures.createLedMaterial(0xf59e0b, 1.8));
    const led = geo.makeBox(0.03, 0.01, 0.155, ledMat);
    led.position.set(0, 0.116, 0);
    arch.add(led);
    swapLedMeshes.push(led);

    swapGateGroup.add(arch);
  }
  swapGateGroup.visible = false;
  group.add(swapGateGroup);

  // --- 4. Animated Flow-Direction Chevrons along Rail Front Apron (toggled by showIsolationViz) ---
  const chevronGroup = new THREE.Group();
  const chevrons = [];
  const chevGeo = new THREE.ConeGeometry(0.016, 0.036, 3);
  chevGeo.rotateZ(-Math.PI / 2);
  const chevXs = [-1.35, -1.05, -0.55, 0.12, 0.65, 1.12, 1.45];

  chevXs.forEach((cx, idx) => {
    const cMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: cx < -0.85 ? 0xfb923c : cx < 0.45 ? 0x38bdf8 : cx < 0.85 ? 0x10b981 : 0x06e6ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const cone = new THREE.Mesh(chevGeo, cMat);
    cone.position.set(cx, RAIL_Y - 0.015, 0.078);
    chevronGroup.add(cone);
    chevrons.push({ mesh: cone, phase: idx * 0.55, x: cx });
  });
  group.add(chevronGroup);

  // --- 5. 4 Concurrent Animated Carrier Shuttles flowing continuously across all 4 zones ---
  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const bgaBotTex = registerTex(textures.createBGATexture({ variant: 'bottom', ballsPerSide: 10 }));
  const pkgTopMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaTopTex, color: 0xffffff, roughness: 0.3, metalness: 0.25 })
  );
  const pkgBotMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaBotTex, color: 0xffffff, roughness: 0.22, metalness: 0.65 })
  );
  const pkgSideMat = registerMat(
    new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.42, metalness: 0.35 })
  );

  const NUM_CARRIERS = 4;
  const carriers = [];
  for (let i = 0; i < NUM_CARRIERS; i++) {
    const c = createCarrierShuttleUnit(geo, m, pkgTopMat, pkgBotMat, pkgSideMat, registerMat, textures);
    c.offset = i / NUM_CARRIERS;
    c.group.position.set(FLOW_START_X + c.offset * (FLOW_END_X - FLOW_START_X), RAIL_Y + 0.006, 0);
    group.add(c.group);
    carriers.push(c);
  }

  geo.tagModule(group, 'trinity-carrier-flow', EQUIPMENT_ID, {
    explodedOffset: [0.0, 0.22, 0.56],
  });

  const modules = [{ id: 'trinity-carrier-flow', equipmentId: EQUIPMENT_ID, group, object3D: group }];

  // --- Animation & Physics State ---
  let flowPhase = 0;
  let animTime = 0;
  const tmpColor = new THREE.Color();

  function setViewMode(mode) {
    void mode;
  }

  function update(simState, dt = 0.016) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const playing = simState?.playing !== false;
    const speed = THREE.MathUtils.clamp(simState?.speed ?? 1.0, 0.1, 20.0);
    const aio = simState?.allinone || {};

    const archMode = aio.archMode || 'trinity';
    const useUniversal = aio.useUniversalCarrier !== false;
    const showViz = aio.showIsolationViz !== false;
    const systemUph = aio.systemUph ?? 18000;

    // Reflect real throughput bottleneck directly in carrier conveyor speed!
    // Long Burn-In (e.g. 720m -> ~500 UPH) visibly crawls vs Short-BI / Hybrid (~18k-22k UPH) zips cleanly!
    const bottleneckScale = THREE.MathUtils.clamp(systemUph / 18000, 0.14, 1.45);
    if (playing) {
      animTime += safeDt * Math.min(speed, 8.0);
      flowPhase = (flowPhase + safeDt * 0.14 * speed * bottleneckScale) % 1.0;
    }

    // Legacy 3-swap conversion overhead arches
    swapGateGroup.visible = !useUniversal;
    if (!useUniversal) {
      const pulse = 1.1 + 1.1 * Math.abs(Math.sin(animTime * 6.5));
      for (const led of swapLedMeshes) {
        if (led.material && 'emissiveIntensity' in led.material) {
          led.material.emissiveIntensity = pulse;
        }
      }
    }

    // Flow direction chevrons
    chevronGroup.visible = showViz;
    if (showViz) {
      for (const ch of chevrons) {
        if (ch.mesh.material) {
          const wave = 0.5 + 0.5 * Math.sin(animTime * 6.0 * Math.max(0.4, bottleneckScale) - ch.phase);
          ch.mesh.material.opacity = 0.22 + wave * 0.68;
          // In hybrid/linked mode Zone A is OHT/AGV cool transfer instead of hot Burn-In
          if (ch.x < -0.85) {
            ch.mesh.material.color.setHex(archMode !== 'trinity' ? 0x38bdf8 : 0xfb923c);
          }
        }
      }
    }

    // Advance all 4 carriers cleanly across Zone A -> Zone B -> Zone C -> Zone D
    for (const c of carriers) {
      const u = (flowPhase + c.offset) % 1.0;
      // Add subtle dwell pauses at Final Test (u ~ 0.42) & 6-Side AVI (u ~ 0.92) for realistic indexing look
      const x = THREE.MathUtils.lerp(FLOW_START_X, FLOW_END_X, u);
      c.group.position.x = x;

      // Subtle contactless air-bearing lift (2mm) while crossing seismic break X ∈ [0.82, 0.91]
      const inGap = x > 0.80 && x < 0.92;
      c.group.position.y = RAIL_Y + 0.006 + (inGap ? 0.003 : 0);

      // Process-stage status LED color on carrier front edge
      let ledHex = 0x06e6ff;
      if (x < -0.85) {
        ledHex = archMode !== 'trinity' ? 0x38bdf8 : 0xfb923c; // Zone A: Hot Burn-In or OHT Dock
      } else if (x < 0.45) {
        ledHex = 0x38bdf8; // Zone B: 512P ATE Final Test
      } else if (x < 0.86) {
        // Zone C: Thermal Airlock rapid cool-down transition (amber -> emerald/cyan)
        const coolT = THREE.MathUtils.clamp((x - 0.45) / 0.41, 0, 1);
        tmpColor.setHex(0xf59e0b).lerp(new THREE.Color(0x10b981), coolT);
        ledHex = tmpColor.getHex();
      } else {
        ledHex = 0x06e6ff; // Zone D: 6-Side HEXA Optical Inspection
      }

      if (c.statusLed.material) {
        c.statusLed.material.color.setHex(ledHex);
        c.statusLed.material.emissive?.setHex(ledHex);
        c.statusLed.material.emissiveIntensity = 1.45;
      }

      // Carrier body appearance: Universal Gold-Trim Hybrid vs Legacy 3-Carrier Swaps
      let bodyHex = 0x1e293b;
      let trimHex = 0xe2be5a;
      if (!useUniversal) {
        if (x < -0.85) {
          bodyHex = 0x115e3b; // Legacy Green BIB PCB
          trimHex = 0x94a3b8;
        } else if (x < 0.86) {
          bodyHex = 0x475569; // Legacy Aluminum Test Carrier Tray
          trimHex = 0xcbd5e1;
        } else {
          bodyHex = 0x181c22; // Legacy Matte-Black JEDEC Tray
          trimHex = 0x475569;
        }
      }

      for (const fm of c.frameMeshes) {
        if (fm.material && fm.material.color) fm.material.color.setHex(bodyHex);
      }
      for (const tm of c.trimMeshes) {
        if (tm.material && tm.material.color) tm.material.color.setHex(trimHex);
      }
    }
  }

  function dispose() {
    for (const tex of disposables.textures) tex?.dispose?.();
    for (const mat of disposables.materials) mat?.dispose?.();
    group.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
      }
    });
    if (ownsMaterials && typeof m.dispose === 'function') m.dispose();
  }

  return {
    group,
    modules,
    update,
    setViewMode,
    dispose,
  };
}
