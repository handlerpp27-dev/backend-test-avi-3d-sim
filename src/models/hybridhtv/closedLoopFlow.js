import * as THREE from 'three';
import {
  createSharedMaterials,
  createBGATexture,
  createLedMaterial,
} from '../shared/materials.js';
import * as defaultGeoUtils from '../shared/geometryUtils.js';

/**
 * HYBRID-HTV — Continuous Multi-Zone Carrier Flow, E-Fail Direct Reject Chute,
 * Bypass Diverter Path, Dual-Lane A/B Splitter & Overhead Closed-Loop Socket-to-AVI
 * Telemetry Feedback Pulse Arc (`htv-closed-loop-flow`).
 *
 * Synced Exact Coordinate Handoffs (`1 unit = 1m`, floor `y = 0`, front `+Z`):
 *   - Main Transfer Rail Datum: Y = 0.92, Z = 0.00 (X ∈ [-1.45, +0.61])
 *   - E-Fail (BIN 3-8) Reject Chute: X = -0.18, Z = 0.00 -> +0.52, Y = 0.92 -> 0.72 (Crimson)
 *   - Retest (BIN 2) Pocket Chute:   X = +0.02, Z = 0.00 -> +0.52, Y = 0.92 -> 0.72 (Amber)
 *   - BIN 1 Electrical Pass Flow:    Proceeds Emerald -> Airlock Cyan -> Dual-Lane 6-Side AVI
 *   - Bypass Unloader Diverter:      X = +0.41, Z = 0.00 -> +0.58, Y = 0.92 -> 0.78
 *   - 40mm Seismic Frame Break: X ∈ [+0.62, +0.66] (contactless transfer to Zone 4!)
 *   - Zone 4 Dual-Lane Optical Rails: Lane A (Z = -0.22) & Lane B (Z = +0.22), X ∈ [+0.70, +1.76]
 *   - 512P Handler Socket Matrix Target (8 rows × 16 cols = 128 tiles, tileIndex = r*16 + c):
 *       tileX(c) = -1.725 + c * 0.050,  tileY = 0.86,  tileZ(r) = -0.1925 + r * 0.055
 */

const EQUIPMENT_ID = 'hybridhtv';
const RAIL_Y = 0.92;
const BENCH_Y = 0.84;
const LANE_A_Z = -0.22;
const LANE_B_Z = 0.22;
const EFAIL_X = -0.18;
const RETEST_X = 0.02;
const BYPASS_X = 0.41;
const AVI_BEACON_POS = new THREE.Vector3(1.42, 1.54, 0.0);

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function getDefaultSocketTileWorldPos(tileIndex = 42, out = new THREE.Vector3()) {
  const idx = THREE.MathUtils.clamp(Math.floor(Number(tileIndex) || 0), 0, 127);
  const r = Math.floor(idx / 16);
  const c = idx % 16;
  return out.set(-1.725 + c * 0.05, 0.875, -0.1925 + r * 0.055);
}

/**
 * Builds a single open-bottom hybrid package carrier pod (with 2×2 BGA chips + stage LED).
 */
function createFlowCarrier(geo, m, pkgMats, registerMat, textures) {
  const unit = new THREE.Group();
  const W = 0.105;
  const H = 0.011;
  const D = 0.078;
  const bar = 0.014;

  const frontBar = geo.makeBox(W, H, bar, m.frameDark);
  frontBar.position.set(0, 0, D * 0.5 - bar * 0.5);
  unit.add(frontBar);

  const backBar = geo.makeBox(W, H, bar, m.frameDark);
  backBar.position.set(0, 0, -D * 0.5 + bar * 0.5);
  unit.add(backBar);

  const leftBar = geo.makeBox(bar, H, D - bar * 2, m.frameDark);
  leftBar.position.set(-W * 0.5 + bar * 0.5, 0, 0);
  unit.add(leftBar);

  const rightBar = geo.makeBox(bar, H, D - bar * 2, m.frameDark);
  rightBar.position.set(W * 0.5 - bar * 0.5, 0, 0);
  unit.add(rightBar);

  const ledMat = registerMat(textures.createLedMaterial(0x22d3ee, 1.5));
  const led = geo.makeBox(W * 0.65, 0.006, 0.008, ledMat);
  led.position.set(0, 0.002, D * 0.5 + 0.003);
  unit.add(led);

  const chipGeo = new THREE.BoxGeometry(0.026, 0.006, 0.022);
  for (const cx of [-0.018, 0.018]) {
    for (const cz of [-0.013, 0.013]) {
      const chip = new THREE.Mesh(chipGeo, pkgMats);
      chip.position.set(cx, 0.004, cz);
      chip.castShadow = true;
      unit.add(chip);
    }
  }

  return { group: unit, led };
}

/**
 * Builds `htv-closed-loop-flow`:
 *   1. Continuous transfer rail across Zones 1-3 (`X=-1.45..+0.61`) + E-Fail drop chute (`X=-0.18`)
 *      + Bypass diverter (`X=+0.41`) + 40mm seismic break + Dual-Lane A/B optical rails (`X=+0.70..+1.76`).
 *   2. Live animated E-Good carriers, E-Fail red reject drops, and Bypass diverted carriers.
 *   3. Glowing Overhead Closed-Loop Telemetry Pulse Arc shooting from AVI (`X=+1.42`) straight into
 *      the exact offending 512P Handler Socket Tile (`tileIndex 0..127`) with target-lock ring!
 *
 * @param {object} [shared]
 * @param {object} [options] - Optional `{ getSocketTilePosition(tileIndex) }`
 */
export function buildClosedLoopFlow(shared = {}, options = {}) {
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
  group.name = 'htv-closed-loop-flow';

  // --- 1. Left Main Feed Rail: Zone 1 (Handler Unload) -> Zone 2 (E-Fail) -> Zone 3 (Airlock) ---
  // Spans X ∈ [-1.46, +0.61] along Z = 0.00, Y = 0.905 (stops cleanly before 40mm seismic break!)
  const leftSpan = 2.07;
  const leftCx = -0.425;
  for (const rz of [-0.048, 0.048]) {
    const body = geo.makeBox(leftSpan, 0.015, 0.012, m.frameDark);
    body.position.set(leftCx, RAIL_Y - 0.014, rz);
    group.add(body);

    const rod = geo.makeBox(leftSpan, 0.005, 0.008, m.brushedSteel);
    rod.position.set(leftCx, RAIL_Y - 0.004, rz);
    group.add(rod);
  }
  for (const sx of [-1.35, -0.75, -0.18, 0.22, 0.56]) {
    const tie = geo.makeBox(0.02, 0.012, 0.11, m.anodizedSilver);
    tie.position.set(sx, RAIL_Y - 0.022, 0);
    group.add(tie);
  }

  // --- 2. Zone 4 Decoupled Dual-Lane Splitter & Parallel Optical Rails (X ∈ [+0.70, +1.78]) ---
  // High-speed Y-splitter entry deck (X = +0.70..+0.98) fanning Z = 0.0 into Lane A (-0.22) & Lane B (+0.22)
  const splitterDeck = geo.makeRoundedBox(0.28, 0.014, 0.56, 0.004, 2, m.anodizedSilver, 'htv-dual-splitter-deck');
  splitterDeck.position.set(0.84, RAIL_Y - 0.016, 0);
  group.add(splitterDeck);

  for (const [lx, lz] of [
    [0.74, -0.22],
    [0.74, 0.22],
    [0.94, -0.22],
    [0.94, 0.22],
  ]) {
    const post = geo.makeBox(0.018, RAIL_Y - BENCH_Y - 0.02, 0.018, m.frameDark);
    post.position.set(lx, BENCH_Y + (RAIL_Y - BENCH_Y - 0.02) * 0.5, lz);
    group.add(post);
  }

  // Parallel optical guide rails for Lane A (Z=-0.22) & Lane B (Z=+0.22), open under X=+1.42!
  const laneRailSpan = 0.80;
  const laneRailCx = 1.38;
  for (const laneZ of [LANE_A_Z, LANE_B_Z]) {
    for (const dz of [-0.044, 0.044]) {
      const bar = geo.makeBox(laneRailSpan, 0.014, 0.011, m.frameDark);
      bar.position.set(laneRailCx, RAIL_Y - 0.014, laneZ + dz);
      group.add(bar);

      const top = geo.makeBox(laneRailSpan, 0.005, 0.008, m.brushedSteel);
      top.position.set(laneRailCx, RAIL_Y - 0.004, laneZ + dz);
      group.add(top);
    }

    // Stanchions clear of the Bottom 3D optical aperture (X ∈ [1.33, 1.51])
    for (const sx of [1.04, 1.24, 1.62, 1.76]) {
      for (const dz of [-0.044, 0.044]) {
        const leg = geo.makeBox(0.014, RAIL_Y - BENCH_Y - 0.02, 0.014, m.anodizedSilver);
        leg.position.set(sx, BENCH_Y + (RAIL_Y - BENCH_Y - 0.02) * 0.5, laneZ + dz);
        group.add(leg);
      }
    }
  }

  // --- 3. Animated Flow Packages & Carriers ---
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
  const pkgMats = [pkgSideMat, pkgSideMat, pkgTopMat, pkgBotMat, pkgSideMat, pkgSideMat];

  // A. 6 Main E-Good Carriers flowing from Handler (-1.42) -> Airlock (+0.41) -> Dual-Lane AVI (+1.74)
  const mainCarriers = [];
  for (let i = 0; i < 6; i++) {
    const c = createFlowCarrier(geo, m, pkgMats, registerMat, textures);
    c.offset = i / 6;
    c.laneIndex = i % 2; // 0 = Lane A (-0.22), 1 = Lane B (+0.22)
    group.add(c.group);
    mainCarriers.push(c);
  }

  // B. Animated Multi-BIN Reject/Retest Drops in Zone 2
  //    - BIN 3-8 E-Fail (Crimson) drops at X = -0.18 -> (Z = +0.52, Y = 0.72)
  //    - BIN 2 Retest (Amber) drops at X = +0.02 -> (Z = +0.52, Y = 0.72)
  const efailChipMat = registerMat(textures.createLedMaterial(0xef4444, 1.75));
  const efailChips = [];
  for (let i = 0; i < 2; i++) {
    const chip = geo.makeBox(0.036, 0.008, 0.036, efailChipMat, `htv-bin38-efail-drop-${i}`);
    chip.position.set(EFAIL_X, RAIL_Y, 0.08);
    group.add(chip);
    efailChips.push({ mesh: chip, offset: i * 0.5 });
  }

  const retestChipMat = registerMat(textures.createLedMaterial(0xf59e0b, 1.75));
  const retestChips = [];
  for (let i = 0; i < 2; i++) {
    const chip = geo.makeBox(0.036, 0.008, 0.036, retestChipMat, `htv-bin2-retest-drop-${i}`);
    chip.position.set(RETEST_X, RAIL_Y, 0.08);
    group.add(chip);
    retestChips.push({ mesh: chip, offset: 0.25 + i * 0.5 });
  }

  // Compact Rail-Side Diverter Indicator LEDs at BIN 3-8 (X=-0.18) and BIN 2 (X=+0.02)
  const efailGateLedMat = registerMat(textures.createLedMaterial(0xef4444, 1.4));
  const efailGateLed = geo.makeBox(0.056, 0.012, 0.014, efailGateLedMat, 'htv-efail-gate-led');
  efailGateLed.position.set(EFAIL_X, RAIL_Y - 0.01, 0.062);
  group.add(efailGateLed);

  const retestGateLedMat = registerMat(textures.createLedMaterial(0xf59e0b, 1.4));
  const retestGateLed = geo.makeBox(0.056, 0.012, 0.014, retestGateLedMat, 'htv-retest-gate-led');
  retestGateLed.position.set(RETEST_X, RAIL_Y - 0.01, 0.062);
  group.add(retestGateLed);

  // C. Animated Bypass Diverted Carriers (visible ONLY when aviBypassMode === true, diverting at X=+0.41 -> Z=+0.58)
  const bypassCarriers = [];
  for (let i = 0; i < 2; i++) {
    const bc = createFlowCarrier(geo, m, pkgMats, registerMat, textures);
    bc.offset = i * 0.5;
    bc.group.visible = false;
    group.add(bc.group);
    bypassCarriers.push(bc);
  }

  // --- 4. SHOWPIECE: Overhead Closed-Loop Socket-to-AVI Telemetry Pulse Arc ---
  // Connects AVI Edge AI / Optics Beacon (X=+1.42, Y=1.54, Z=0.0) cleanly over the top arch (Y~2.12)
  // down to the EXACT offending 512P Handler Socket Tile (r*16 + c) in Zone 1!
  const closedLoopArcGroup = new THREE.Group();
  closedLoopArcGroup.name = 'htv-closed-loop-arc';

  // Transmitter Halo Beacon above Dual-Lane AVI Bridge
  const txBeaconMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.5));
  const txBeacon = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 10, 24), txBeaconMat);
  txBeacon.rotation.x = Math.PI / 2;
  txBeacon.position.copy(AVI_BEACON_POS);
  closedLoopArcGroup.add(txBeacon);

  // Dynamic Curve Tube Mesh (rebuilt only when target tileIndex changes!)
  const ARC_SEGMENTS = 48;
  const arcBaseMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const defaultTarget = getDefaultSocketTileWorldPos(42);
  let activeCurve = new THREE.CatmullRomCurve3([
    AVI_BEACON_POS.clone(),
    new THREE.Vector3(0.45, 2.12, 0.0),
    new THREE.Vector3(-0.65, 2.02, defaultTarget.z * 0.5),
    defaultTarget.clone(),
  ]);
  const arcTubeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(activeCurve, ARC_SEGMENTS, 0.011, 8, false),
    arcBaseMat
  );
  arcTubeMesh.name = 'htv-feedback-arc-tube';
  closedLoopArcGroup.add(arcTubeMesh);

  // Blazing Telemetry Energy Packet + Trailing Orbs streaking along the arc during activeFeedbackPulse!
  const packetGroup = new THREE.Group();
  const packetCoreMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const packetCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), packetCoreMat);
  packetGroup.add(packetCore);

  const packetHaloMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const packetHalo = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 16), packetHaloMat);
  packetGroup.add(packetHalo);
  packetGroup.visible = false;
  closedLoopArcGroup.add(packetGroup);

  const trailOrbs = [];
  for (let t = 0; t < 5; t++) {
    const tMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: t % 2 === 0 ? 0xf43f5e : 0x38bdf8,
        transparent: true,
        opacity: 0.7 - t * 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028 - t * 0.0035, 12, 12), tMat);
    orb.visible = false;
    closedLoopArcGroup.add(orb);
    trailOrbs.push(orb);
  }

  // Target Lock Reticle Ring that flashes right over the auto-masked Handler Socket Tile!
  const targetRingMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.042, 24), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.copy(defaultTarget).add(new THREE.Vector3(0, 0.018, 0));
  targetRing.visible = false;
  closedLoopArcGroup.add(targetRing);

  group.add(closedLoopArcGroup);

  geo.tagModule(group, 'htv-closed-loop-flow', EQUIPMENT_ID, {
    explodedOffset: [0.0, 0.24, 0.56],
  });

  const modules = [{ id: 'htv-closed-loop-flow', equipmentId: EQUIPMENT_ID, group, object3D: group }];

  // ==========================================================================
  // LIVE ANIMATION & CLOSED-LOOP FEEDBACK ARC CONTROLLER
  // ==========================================================================
  let animTime = 0;
  let flowPhase = 0;
  let efailPhase = 0;
  let retestPhase = 0;
  let lastTargetTileIndex = 42;
  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  function resolveTilePos(tileIndex) {
    if (typeof options.getSocketTilePosition === 'function') {
      const p = options.getSocketTilePosition(tileIndex);
      if (p) return tmpTarget.set(p.x, (p.y ?? 0.86) + 0.015, p.z);
    }
    return getDefaultSocketTileWorldPos(tileIndex, tmpTarget);
  }

  function rebuildArcToTile(tileIndex) {
    lastTargetTileIndex = tileIndex;
    const dst = resolveTilePos(tileIndex);
    activeCurve = new THREE.CatmullRomCurve3([
      AVI_BEACON_POS.clone(),
      new THREE.Vector3(0.45, 2.14, dst.z * 0.2),
      new THREE.Vector3(-0.62, 2.04, dst.z * 0.65),
      dst.clone(),
    ]);
    const nextGeo = new THREE.TubeGeometry(activeCurve, ARC_SEGMENTS, 0.011, 8, false);
    arcTubeMesh.geometry?.dispose?.();
    arcTubeMesh.geometry = nextGeo;
    targetRing.position.set(dst.x, dst.y + 0.018, dst.z);
  }

  function setViewMode(mode) {
    void mode;
  }

  function update(simState, dt = 0.016) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const playing = simState?.playing !== false;
    const speed = THREE.MathUtils.clamp(simState?.speed ?? 1.0, 0.1, 20.0);
    const htv = simState?.hybridhtv || {};

    const tempC = htv.handlerTempC ?? -40;
    const dualLane = htv.dualLaneAvi !== false;
    const closedLoop = htv.closedLoopEnabled !== false;
    const isBypass = Boolean(htv.aviBypassMode);
    const dryCurtain = htv.airlockDryCurtain !== false;
    const pulse = htv.activeFeedbackPulse || null;
    const pulseActive = Boolean(pulse && pulse.active);
    const testPhase = htv.testPhase || 'DC_AC_TEST';
    const effectiveUph = htv.effectiveUph ?? (dualLane ? 32000 : 20000);

    // Couple carrier flow pace directly to live effectiveUph (reflects Test Time 15s/54s/90s & Dual/Single-Lane!)
    const uphScale = THREE.MathUtils.clamp(effectiveUph / 28000, 0.55, 1.35);
    const flowRate = isBypass ? 0.95 : uphScale;
    const isSortingPhase = testPhase === 'BIN_SORT';
    const sortBoost = isSortingPhase ? 1.45 : 1.0;

    if (playing) {
      animTime += safeDt * Math.min(speed, 8.0);
      flowPhase = (flowPhase + safeDt * 0.16 * speed * flowRate) % 1.0;
      efailPhase = (efailPhase + safeDt * 0.42 * speed * sortBoost) % 1.0;
      retestPhase = (retestPhase + safeDt * 0.36 * speed * sortBoost) % 1.0;
    }

    // 1. Main BIN 1 Electrical-Pass Carriers (Emerald BIN1 in Zones 1-2 -> Airlock De-Condensation -> Dual-Lane AVI)
    const bin1PassHex = 0x22c55e; // Unmistakable Emerald BIN 1 Electrical Pass in Zones 1-2
    const airlockEntryHex = tempC <= 0 ? 0x38bdf8 : tempC >= 80 ? 0xfb923c : bin1PassHex;
    const stabilizedHex = dryCurtain ? 0x22d3ee : tempC <= 0 ? 0x93c5fd : 0xf59e0b;

    for (const c of mainCarriers) {
      const u = (flowPhase + c.offset) % 1.0;

      if (isBypass) {
        // In AVI Bypass Mode, BIN 1 carriers feed up to Zone 3 diverter (X = +0.41)
        const x = THREE.MathUtils.lerp(-1.42, BYPASS_X, u);
        c.group.visible = true;
        c.group.position.set(x, RAIL_Y + 0.006, 0);
        if (c.led.material) {
          const hex = x > 0.18 ? 0xf59e0b : bin1PassHex;
          c.led.material.color.setHex(hex);
          c.led.material.emissive?.setHex(hex);
          c.led.material.emissiveIntensity = 1.55;
        }
      } else {
        // Full path X: -1.42 -> +1.74 (length 3.16m)
        const x = THREE.MathUtils.lerp(-1.42, 1.74, u);
        const targetLaneZ = dualLane ? (c.laneIndex === 0 ? LANE_A_Z : LANE_B_Z) : LANE_A_Z;

        // Smooth S-curve lane fan-out inside Zone 4 splitter (X: +0.68..+1.00)
        let z = 0;
        if (x > 0.68) {
          z = THREE.MathUtils.lerp(0, targetLaneZ, smoothstep(0.68, 0.98, x));
        }

        // Contactless 2mm air-bearing lift while crossing 40mm seismic break (X: +0.60..+0.70)
        const inGap = x > 0.59 && x < 0.70;
        c.group.visible = true;
        c.group.position.set(x, RAIL_Y + 0.006 + (inGap ? 0.003 : 0), z);

        // Multi-BIN + Thermal color progression:
        //   Zones 1-2 (X < +0.18): Emerald BIN 1 Electrical Pass
        //   Zone 3 Airlock (+0.18..+0.62): Thermal Cryo/Hot -> Stabilized Room-Temp Cyan
        //   Zone 4 AVI (X >= +0.62): Razor-sharp 6-Side Optical Cyan
        let ledHex = stabilizedHex;
        if (x < 0.18) {
          ledHex = bin1PassHex;
        } else if (x < 0.62) {
          const coolT = smoothstep(0.18, 0.62, x);
          tmpColor.setHex(airlockEntryHex).lerp(new THREE.Color(stabilizedHex), coolT);
          ledHex = tmpColor.getHex();
        } else {
          ledHex = 0x06e6ff;
        }
        if (c.led.material) {
          c.led.material.color.setHex(ledHex);
          c.led.material.emissive?.setHex(ledHex);
          c.led.material.emissiveIntensity = testPhase === 'DC_AC_TEST' && x < -0.5 ? 2.1 : 1.55;
        }
      }
    }

    // 2A. BIN 3-8 E-Fail Direct Reject Drops (Crimson) at X = -0.18 (Z: 0.04 -> +0.52, Y: 0.92 -> 0.72)
    for (const ef of efailChips) {
      const p = (efailPhase + ef.offset) % 1.0;
      ef.mesh.visible = true;
      const z = THREE.MathUtils.lerp(0.04, 0.52, p);
      const y = RAIL_Y - p * p * 0.20;
      ef.mesh.position.set(EFAIL_X, y, z);
      ef.mesh.rotation.x = p * 0.85;
    }

    // 2B. BIN 2 Retest Pocket Drops (Amber) at X = +0.02 (Z: 0.04 -> +0.52, Y: 0.92 -> 0.72)
    for (const rt of retestChips) {
      const p = (retestPhase + rt.offset) % 1.0;
      rt.mesh.visible = true;
      const z = THREE.MathUtils.lerp(0.04, 0.52, p);
      const y = RAIL_Y - p * p * 0.20;
      rt.mesh.position.set(RETEST_X, y, z);
      rt.mesh.rotation.x = p * 0.85;
    }

    // Diverter gate LEDs pulse brightly during BIN_SORT phase
    if (efailGateLed.material && 'emissiveIntensity' in efailGateLed.material) {
      efailGateLed.material.emissiveIntensity = isSortingPhase
        ? 1.9 + 0.8 * Math.abs(Math.sin(animTime * 12.0))
        : 1.15 + 0.35 * Math.sin(animTime * 5.0);
    }
    if (retestGateLed.material && 'emissiveIntensity' in retestGateLed.material) {
      retestGateLed.material.emissiveIntensity = isSortingPhase
        ? 1.9 + 0.8 * Math.abs(Math.sin(animTime * 12.0 + 1.5))
        : 1.15 + 0.35 * Math.sin(animTime * 5.0 + 1.5);
    }

    // 3. Bypass Unloader Diverted Carriers at X = +0.41 (Z: 0.00 -> +0.58, Y: 0.92 -> 0.78)
    for (const bc of bypassCarriers) {
      bc.group.visible = isBypass;
      if (isBypass) {
        const bp = (flowPhase * 1.4 + bc.offset) % 1.0;
        const z = THREE.MathUtils.lerp(0.04, 0.58, bp);
        const y = THREE.MathUtils.lerp(RAIL_Y + 0.004, 0.785, smoothstep(0.15, 0.95, bp));
        bc.group.position.set(BYPASS_X, y, z);
        if (bc.led.material) {
          bc.led.material.color.setHex(0xf59e0b);
          bc.led.material.emissive?.setHex(0xf59e0b);
          bc.led.material.emissiveIntensity = 1.8;
        }
      }
    }

    // 4. Overhead Closed-Loop Socket-to-AVI Telemetry Pulse Arc
    closedLoopArcGroup.visible = closedLoop;
    if (closedLoop) {
      if (pulseActive && typeof pulse.tileIndex === 'number' && pulse.tileIndex !== lastTargetTileIndex) {
        rebuildArcToTile(pulse.tileIndex);
      }

      if (pulseActive) {
        const prog = THREE.MathUtils.clamp(pulse.progress ?? 0, 0, 1);

        // Brighten the arc tube to blazing rose-red during active closed-loop feedback burst
        if (arcTubeMesh.material) {
          arcTubeMesh.material.color.setHex(0xf43f5e);
          arcTubeMesh.material.opacity = 0.65 + 0.25 * Math.sin(animTime * 18.0);
        }
        if (txBeacon.material) {
          txBeacon.material.color.setHex(0xf43f5e);
          txBeacon.material.emissive?.setHex(0xf43f5e);
          txBeacon.material.emissiveIntensity = 2.6;
        }

        // Streak energy packet & trail orbs along the Bezier/CatmullRom arc from AVI (0) -> Socket (1)
        activeCurve.getPoint(prog, tmpPos);
        packetGroup.visible = true;
        packetGroup.position.copy(tmpPos);
        const pulseScale = 1.0 + 0.35 * Math.sin(animTime * 28.0);
        packetHalo.scale.setScalar(pulseScale);

        for (let i = 0; i < trailOrbs.length; i++) {
          const tp = prog - (i + 1) * 0.042;
          if (tp > 0 && tp <= 1) {
            activeCurve.getPoint(tp, tmpPos);
            trailOrbs[i].visible = true;
            trailOrbs[i].position.copy(tmpPos);
          } else {
            trailOrbs[i].visible = false;
          }
        }

        // Flash expanding target-lock ring right over the offending Handler Socket Tile!
        targetRing.visible = prog > 0.2;
        const lockScale = 0.85 + 0.65 * Math.abs(Math.sin(animTime * 14.0));
        targetRing.scale.set(lockScale, lockScale, 1);
      } else {
        // Dormant standby telemetry bridge (subtle breathing cyan link showing Closed-Loop armed)
        if (arcTubeMesh.material) {
          arcTubeMesh.material.color.setHex(0x06e6ff);
          arcTubeMesh.material.opacity = 0.18 + 0.08 * Math.sin(animTime * 2.8);
        }
        if (txBeacon.material) {
          txBeacon.material.color.setHex(0x06e6ff);
          txBeacon.material.emissive?.setHex(0x06e6ff);
          txBeacon.material.emissiveIntensity = 1.2 + 0.3 * Math.sin(animTime * 3.5);
        }
        packetGroup.visible = false;
        for (const orb of trailOrbs) orb.visible = false;
        targetRing.visible = false;
      }
    }
  }

  function dispose() {
    for (const tex of disposables.textures) tex?.dispose?.();
    for (const mat of disposables.materials) mat?.dispose?.();
    group.traverse((child) => {
      if (child.isMesh) child.geometry?.dispose?.();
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
