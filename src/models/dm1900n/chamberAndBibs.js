import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  tagModule,
} from '../shared/geometryUtils.js';
import {
  createBIBTexture,
  getThermalColor,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _passColor = new THREE.Color(0x22c55e);
const _ioCyanColor = new THREE.Color(0x22d3ee);
const _failColor = new THREE.Color(0xef4444);

/**
 * Helper: resolves 4 independent zone temperatures from `simState.burnIn.zoneTempsC`
 * or creates realistic multi-recipe zone offsets around `currentTempC`.
 */
export function resolveZoneTemps(simState) {
  const b = simState?.burnIn || {};
  const base = b.currentTempC ?? 85;
  if (Array.isArray(b.zoneTempsC) && b.zoneTempsC.length >= 4) {
    return b.zoneTempsC.slice(0, 4);
  }
  return [base + 4.5, base - 2.0, base + 8.0, base - 6.5];
}

// =============================================================================
// Module 2: `dm1900-flex-slots`
// 4 Independent Multi-Zone High-Speed Flexible Test Mini-Chambers (24 BIB Slots)
// - 4 thermally partitioned mini-chambers (Z1..Z4 in 2×2 modular matrix)
// - Each zone has 6 high-speed NAND/eMCP/UFS BIB carriers (1:1 driver-to-BIB)
// - Per-zone live LED temperature indicator bars colored independently per zone!
//
// Bounds: X ∈ [-0.82, +0.49], Y ∈ [0.38, 1.72], Z ∈ [-0.26, +0.62]
// =============================================================================
export function buildDM1900FlexSlots(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-flex-slots';

  const ownedMaterials = [];
  const ownedTextures = [];

  const nandBibTex = createBIBTexture({ variant: 'nand', rows: 6, cols: 12 });
  ownedTextures.push(nandBibTex);
  const nandBibMat = new THREE.MeshStandardMaterial({
    map: nandBibTex,
    roughness: 0.32,
    metalness: 0.18,
  });
  ownedMaterials.push(nandBibMat);

  // Insulated stainless thermal partition walls dividing the 4 independent mini-chambers
  const horizBaffle = makeBox(1.30, 0.036, 0.90, materials.chamberInterior, 'HorizontalZoneBaffle');
  horizBaffle.position.set(-0.165, 1.055, 0.18);
  group.add(horizBaffle);

  const vertBaffle = makeBox(0.036, 1.34, 0.90, materials.chamberInterior, 'VerticalZoneBaffle');
  vertBaffle.position.set(-0.165, 1.055, 0.18);
  group.add(vertBaffle);

  const floorDeck = makeBox(1.30, 0.034, 0.90, materials.chamberInterior);
  floorDeck.position.set(-0.165, 0.385, 0.18);
  group.add(floorDeck);

  const ceilDeck = makeBox(1.30, 0.034, 0.90, materials.chamberInterior);
  ceilDeck.position.set(-0.165, 1.725, 0.18);
  group.add(ceilDeck);

  // 4 Independent Zone definitions (Z1 top-left, Z2 top-right, Z3 bottom-left, Z4 bottom-right)
  const zones = [
    { id: 0, cx: -0.50, cy: 1.395 },
    { id: 1, cx: 0.17, cy: 1.395 },
    { id: 2, cx: -0.50, cy: 0.715 },
    { id: 3, cx: 0.17, cy: 0.715 },
  ];

  const slotsPerZone = 6;
  const totalSlots = zones.length * slotsPerZone; // 24 flexible slots!
  const bibW = 0.50;
  const bibD = 0.66;
  const bibZ = 0.18;
  const slotPitchY = 0.082;

  const zoneTempBarMats = [];

  // Per-zone stainless slot cages & front live RGB temperature indicator bars
  for (const z of zones) {
    for (const sx of [-1, 1]) {
      const sideRailPost = makeBox(0.020, 0.56, 0.66, materials.anodizedSilver);
      sideRailPost.position.set(z.cx + sx * (bibW * 0.5 + 0.018), z.cy - 0.01, bibZ);
      group.add(sideRailPost);
    }

    // Per-Zone Temperature Indicator Bar mounted along upper front bezel of each mini-chamber
    const barBezel = makeRoundedBox(0.54, 0.032, 0.026, 0.004, 2, materials.frameDark);
    barBezel.position.set(z.cx, z.cy + 0.275, 0.62);
    group.add(barBezel);

    const barLedMat = createLedMaterial(0x14b8a6, 1.5);
    ownedMaterials.push(barLedMat);
    const barLed = makeBox(0.46, 0.015, 0.012, barLedMat, `ZoneTempBar_${z.id + 1}`);
    barLed.position.set(z.cx, z.cy + 0.275, 0.635);
    group.add(barLed);
    zoneTempBarMats.push(barLedMat);
  }

  // InstancedMesh for all 24 High-Speed NAND/eMCP/UFS Flex BIB Carriers & DUT arrays
  const dutCols = 6;
  const dutRows = 4;
  const dutsPerBib = dutCols * dutRows; // 24 visible high-speed BGA/UFS sockets per slot = 576 live DUTs
  const totalDuts = totalSlots * dutsPerBib;

  const bibGeo = new THREE.BoxGeometry(bibW, 0.010, bibD);
  const bibInst = new THREE.InstancedMesh(bibGeo, nandBibMat, totalSlots);
  bibInst.castShadow = true;
  bibInst.receiveShadow = true;

  // Front anodized-teal quick-lock lever bar on each Flex BIB
  const pullGeo = new THREE.BoxGeometry(bibW - 0.03, 0.018, 0.020);
  const pullInst = new THREE.InstancedMesh(pullGeo, materials.accentTeal, totalSlots);

  // Rear high-speed impedance-matched gold edge connector
  const goldGeo = new THREE.BoxGeometry(bibW - 0.04, 0.008, 0.032);
  const goldInst = new THREE.InstancedMesh(goldGeo, materials.goldPad, totalSlots);

  // NAND / eMCP / UFS BGA Packages on BIBs
  const chipW = (bibW - 0.08) / dutCols * 0.72;
  const chipD = (bibD - 0.12) / dutRows * 0.66;
  const chipGeo = new THREE.BoxGeometry(chipW, 0.011, chipD);
  const chipInst = new THREE.InstancedMesh(chipGeo, materials.siliconDark, totalDuts);
  chipInst.castShadow = false;

  // High-speed 144-I/O per-DUT telemetry LEDs
  const ledGeo = new THREE.BoxGeometry(chipW * 0.52, 0.004, chipD * 0.36);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.08,
  });
  ownedMaterials.push(ledMat);
  const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, totalDuts);
  ledInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalDuts * 3), 3);

  const dutMeta = [];
  let sIdx = 0;
  let dIdx = 0;

  for (const z of zones) {
    const zStartY = z.cy - ((slotsPerZone - 1) * slotPitchY) * 0.5 - 0.025;
    for (let s = 0; s < slotsPerZone; s++) {
      const sy = zStartY + s * slotPitchY;

      _dummy.position.set(z.cx, sy, bibZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      bibInst.setMatrixAt(sIdx, _dummy.matrix);

      _dummy.position.set(z.cx, sy, bibZ + bibD * 0.5 + 0.012);
      _dummy.updateMatrix();
      pullInst.setMatrixAt(sIdx, _dummy.matrix);

      _dummy.position.set(z.cx, sy, bibZ - bibD * 0.5 - 0.014);
      _dummy.updateMatrix();
      goldInst.setMatrixAt(sIdx, _dummy.matrix);

      const usableW = bibW - 0.08;
      const usableD = bibD - 0.14;
      const stepX = usableW / dutCols;
      const stepZ = usableD / dutRows;
      const x0 = z.cx - usableW * 0.5 + stepX * 0.5;
      const z0 = bibZ - usableD * 0.5 + stepZ * 0.5;

      for (let r = 0; r < dutRows; r++) {
        for (let c = 0; c < dutCols; c++) {
          const px = x0 + c * stepX;
          const pz = z0 + r * stepZ;
          const hash = (sIdx * 47 + r * 17 + c * 13) % 100;
          const isFail = hash < 2;

          _dummy.position.set(px, sy + 0.011, pz);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          chipInst.setMatrixAt(dIdx, _dummy.matrix);

          _dummy.position.set(px, sy + 0.018, pz);
          _dummy.updateMatrix();
          ledInst.setMatrixAt(dIdx, _dummy.matrix);

          ledInst.setColorAt(dIdx, isFail ? _failColor : _ioCyanColor);
          dutMeta.push({ zoneId: z.id, isFail, hash });
          dIdx++;
        }
      }
      sIdx++;
    }
  }

  bibInst.instanceMatrix.needsUpdate = true;
  pullInst.instanceMatrix.needsUpdate = true;
  goldInst.instanceMatrix.needsUpdate = true;
  chipInst.instanceMatrix.needsUpdate = true;
  ledInst.instanceMatrix.needsUpdate = true;
  ledInst.instanceColor.needsUpdate = true;

  group.add(bibInst, pullInst, goldInst, chipInst, ledInst);

  tagModule(group, 'dm1900-flex-slots', 'dm1900n', {
    explodedOffset: [0, 0, 0.18],
  });

  let elapsed = 0;
  let lastBucket = -1;

  return {
    id: 'dm1900-flex-slots',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0, 0, 0.18],
    update(simState, dt) {
      elapsed += dt || 0.016;
      const zoneTemps = resolveZoneTemps(simState);
      const phase = simState?.burnIn?.phase || 'STRESS';

      // Update each of the 4 per-zone LED temperature bars independently!
      for (let z = 0; z < 4; z++) {
        getThermalColor(zoneTemps[z], _tmpColor);
        zoneTempBarMats[z].color.copy(_tmpColor);
        zoneTempBarMats[z].emissive.copy(_tmpColor);
        zoneTempBarMats[z].emissiveIntensity = 1.2 + 0.35 * Math.sin(elapsed * 3.2 + z * 1.4);
      }

      // Animate high-speed 144-I/O NAND/UFS traffic LEDs across flex slots
      const bucket = Math.floor(elapsed * 8);
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        for (let i = 0; i < dutMeta.length; i++) {
          const d = dutMeta[i];
          if (d.isFail && (phase === 'STRESS' || phase === 'COOLDOWN' || phase === 'UNLOAD')) {
            ledInst.setColorAt(i, _failColor);
          } else {
            const burst = ((d.hash + bucket * 5 + d.zoneId * 7) % 12) < 4;
            ledInst.setColorAt(i, burst ? _ioCyanColor : _passColor);
          }
        }
        ledInst.instanceColor.needsUpdate = true;
      }
      ledMat.emissiveIntensity = 1.15 + 0.45 * Math.sin(elapsed * 7.0);
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 5: `dm1900-carrier-shuttle`
// Front Precision BIB / Socket Carrier Docking Tray & Linear Alignment Rails
// - Sleek cantilevered dark-navy & brushed-aluminum precision docking apron
// - Twin polished linear guide rails, ZIF cam-lever clamp, gold datum pins
// - Animated high-speed NAND/eMCP carrier docking cleanly into Zone 4!
//
// Bounds: X ∈ [-0.22, +0.56], Y ∈ [0.00, 0.82], Z ∈ [+0.84, +1.34]
// =============================================================================
export function buildDM1900CarrierShuttle(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-carrier-shuttle';

  const ownedMaterials = [];
  const ownedTextures = [];

  const cx = 0.17; // aligned directly with Zone 4 (bottom-right bay)
  const dockZ = 1.09;
  const deckY = 0.675;

  // 1. Sleek Twin-Column Precision Docking Pedestal (grounded at Y = 0.00)
  const basePlate = makeRoundedBox(0.68, 0.036, 0.46, 0.008, 2, materials.accentNavy, 'ShuttlePedestalBase');
  basePlate.position.set(cx, 0.032, dockZ);
  group.add(basePlate);

  // 4 Precision rubber leveling pads resting at Y = 0.00
  for (const sx of [-0.28, 0.28]) {
    for (const sz of [-0.18, 0.18]) {
      const pad = makeCylinder(0.028, 0.032, 0.014, 14, materials.rubberDark);
      pad.position.set(cx + sx, 0.007, dockZ + sz);
      group.add(pad);
    }
  }

  // Twin brushed-aluminum telescoping column legs (Y: 0.05 .. 0.65)
  for (const sx of [-0.24, 0.24]) {
    const outerCol = makeRoundedBox(0.068, 0.56, 0.088, 0.008, 2, materials.anodizedSilver);
    outerCol.position.set(cx + sx, 0.33, dockZ + 0.04);
    group.add(outerCol);

    const accentStrip = makeBox(0.012, 0.46, 0.012, materials.accentTeal);
    accentStrip.position.set(cx + sx, 0.33, dockZ + 0.086);
    group.add(accentStrip);
  }

  // Cross-brace shelf with teal status LED bar
  const crossBrace = makeRoundedBox(0.50, 0.048, 0.072, 0.006, 2, materials.frameDark);
  crossBrace.position.set(cx, 0.36, dockZ + 0.04);
  group.add(crossBrace);

  // 2. Precision Machined Carrier Alignment Table & Chrome Linear Guide Rails
  const tablePlate = makeRoundedBox(0.68, 0.032, 0.50, 0.008, 2, materials.anodizedSilver, 'PrecisionDockTable');
  tablePlate.position.set(cx, deckY - 0.026, dockZ - 0.01);
  group.add(tablePlate);

  // Twin polished linear guide rails & gold datum alignment pins
  for (const sx of [-0.265, 0.265]) {
    const rail = makeBox(0.020, 0.020, 0.52, materials.brushedSteel);
    rail.position.set(cx + sx, deckY, dockZ - 0.02);
    group.add(rail);

    const datumPin = makeCylinder(0.007, 0.014, 0.048, 12, materials.goldPad);
    datumPin.rotation.x = -Math.PI / 2;
    datumPin.position.set(cx + sx, deckY - 0.026, dockZ - 0.275);
    group.add(datumPin);
  }

  // ZIF Low-Insertion-Force Ergonomic Cam Lever on Right Edge
  const leverHub = makeCylinder(0.018, 0.018, 0.045, 14, materials.frameDark);
  leverHub.rotation.z = Math.PI / 2;
  leverHub.position.set(cx + 0.355, deckY, dockZ + 0.08);
  group.add(leverHub);

  const leverArm = makeCylinder(0.009, 0.009, 0.14, 12, materials.brushedSteel);
  leverArm.position.set(cx + 0.375, deckY + 0.06, dockZ + 0.10);
  leverArm.rotation.x = 0.35;
  group.add(leverArm);

  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 14), materials.accentTeal);
  leverKnob.position.set(cx + 0.375, deckY + 0.125, dockZ + 0.125);
  group.add(leverKnob);

  // 3. Sliding High-Speed NAND/UFS BIB Carrier on Docking Shuttle
  const carrierTex = createBIBTexture({ variant: 'nand', rows: 6, cols: 10 });
  ownedTextures.push(carrierTex);
  const carrierMat = new THREE.MeshStandardMaterial({
    map: carrierTex,
    roughness: 0.30,
    metalness: 0.20,
  });
  ownedMaterials.push(carrierMat);

  const carrierGroup = new THREE.Group();
  carrierGroup.name = 'dm1900-active-carrier';
  carrierGroup.position.set(cx, deckY + 0.006, dockZ);

  const carrierBoard = makeBox(0.49, 0.012, 0.44, carrierMat);
  carrierGroup.add(carrierBoard);

  const carrierGold = makeBox(0.45, 0.009, 0.028, materials.goldPad);
  carrierGold.position.set(0, 0, -0.232);
  carrierGroup.add(carrierGold);

  const carrierPull = makeRoundedBox(0.50, 0.022, 0.022, 0.004, 2, materials.accentTeal);
  carrierPull.position.set(0, 0.004, 0.228);
  carrierGroup.add(carrierPull);

  // Optical docking readiness LED strip
  const dockLedMat = createLedMaterial(0x14b8a6, 1.6);
  ownedMaterials.push(dockLedMat);
  const dockLed = makeBox(0.22, 0.010, 0.010, dockLedMat);
  dockLed.position.set(0, 0.018, 0.236);
  carrierGroup.add(dockLed);

  group.add(carrierGroup);

  tagModule(group, 'dm1900-carrier-shuttle', 'dm1900n', {
    explodedOffset: [0, 0, 0.78],
  });

  let animTime = 0;

  return {
    id: 'dm1900-carrier-shuttle',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0, 0, 0.78],
    update(simState, dt) {
      const playing = simState?.playing !== false;
      const speed = simState?.speed ?? 1.0;
      if (playing) animTime += (dt || 0.016) * Math.min(speed, 4.0);

      const burnIn = simState?.burnIn || {};
      const phase = burnIn.phase || 'STRESS';
      const loaderProg = typeof burnIn.loaderProgress === 'number' ? burnIn.loaderProgress : 0;

      let slideZ = 0;
      if (phase === 'LOAD') {
        slideZ = -0.42 * THREE.MathUtils.clamp(loaderProg, 0, 1);
      } else if (phase === 'UNLOAD') {
        slideZ = -0.42 * (1 - THREE.MathUtils.clamp(loaderProg, 0, 1));
      } else {
        slideZ = -0.05 * (0.5 + 0.5 * Math.sin(animTime * 1.1));
      }

      carrierGroup.position.z = dockZ + slideZ;
      dockLedMat.emissive.setHex(
        phase === 'LOAD' || phase === 'UNLOAD' ? 0x22d3ee : 0x14b8a6
      );
      dockLedMat.emissiveIntensity = 1.1 + 0.5 * Math.sin(animTime * 4.5);
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
