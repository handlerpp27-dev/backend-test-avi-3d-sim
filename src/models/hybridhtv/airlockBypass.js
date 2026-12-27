import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  tagModule,
} from '../shared/geometryUtils.js';
import {
  createLabelTexture,
  getThermalColor,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _roomColor = new THREE.Color(0x10b981);

// =============================================================================
// Module 3: `htv-efail-ejector`
// Zone 2 (`X ∈ [-0.54, +0.18]`, `Y ∈ [0.00, 1.84]`, `Z ∈ [-0.52, +0.78]`)
// Unload Picker + Electrical-Fail Pre-Filter + Sloped Reject Chute + Front E-Fail Reject Bin
//
// Keeps carrier pass-through across Y ∈ [0.85, 1.07], Z ∈ [-0.34, +0.34] 100% open!
// =============================================================================
export function buildHtvEfailEjector(materials) {
  const group = new THREE.Group();
  group.name = 'htv-efail-ejector';

  const ownedMaterials = [];
  const ownedTextures = [];
  const cx = -0.18;

  // 1. Overhead Unload Pre-Filter Vacuum Picker Bridge (Y: 1.24 .. 1.72, spans Z: -0.38 .. +0.62)
  for (const sx of [-0.30, 0.30]) {
    const beam = makeRoundedBox(0.036, 0.056, 1.04, 0.006, 2, materials.anodizedSilver);
    beam.position.set(cx + sx, 1.56, 0.12);
    group.add(beam);

    // Support columns positioned outside Z ∈ [-0.34, +0.34]
    const rearPost = makeBox(0.038, 1.44, 0.042, materials.frameDark);
    rearPost.position.set(cx + sx, 0.86, -0.42);
    group.add(rearPost);
  }

  // Animated Z-Shuttle Picker Head picking E-Fail chips at Z=0.0 and ejecting forward to Z=+0.48!
  const pickerCarriage = new THREE.Group();
  pickerCarriage.name = 'htv-efail-picker-carriage';
  pickerCarriage.position.set(cx, 1.52, 0.0);

  const crossBar = makeRoundedBox(0.64, 0.052, 0.078, 0.008, 2, materials.accentNavy);
  pickerCarriage.add(crossBar);

  const zShaft = makeCylinder(0.016, 0.016, 0.42, 14, materials.brushedSteel);
  zShaft.position.y = -0.22;
  pickerCarriage.add(zShaft);

  const nozzleTip = makeCylinder(0.010, 0.016, 0.044, 12, materials.goldPad);
  nozzleTip.position.y = -0.44;
  pickerCarriage.add(nozzleTip);

  const pickerLedMat = createLedMaterial(0xef4444, 1.6);
  ownedMaterials.push(pickerLedMat);
  const pickerLed = makeBox(0.16, 0.018, 0.018, pickerLedMat);
  pickerLed.position.set(0, 0.0, 0.046);
  pickerCarriage.add(pickerLed);

  // Held red E-Fail chip under vacuum nozzle during ejection stroke
  const heldFailChipMat = createLedMaterial(0xef4444, 1.4);
  ownedMaterials.push(heldFailChipMat);
  const heldFailChip = makeBox(0.038, 0.012, 0.038, heldFailChipMat);
  heldFailChip.position.y = -0.468;
  pickerCarriage.add(heldFailChip);

  group.add(pickerCarriage);

  // 2. Sloped Stainless E-Fail Direct Reject Chute (Z = +0.35 -> +0.52, Y = 0.88 -> 0.72)
  const chute = makeRoundedBox(0.24, 0.018, 0.24, 0.004, 2, materials.brushedSteel, 'EFailChute');
  chute.position.set(cx, 0.79, 0.44);
  chute.rotation.x = 0.56;
  group.add(chute);

  for (const sx of [-0.115, 0.115]) {
    const lip = makeBox(0.012, 0.042, 0.24, materials.accentCrimson);
    lip.position.set(cx + sx, 0.81, 0.44);
    lip.rotation.x = 0.56;
    group.add(lip);
  }

  // 3. Dedicated Front BIN 3-8 E-FAIL Reject Bin (X = -0.18, Z = +0.52)
  //    + Adjacent BIN 2 RETEST Pocket/Magazine (X = +0.02, Z = +0.52), BOTH flush at Y = 0.000!
  const binW = 0.22;
  const binH = 0.62;
  const binD = 0.34;
  const binZ = 0.52;

  // 4 rubber leveling pads flush at Y = 0.000 under E-Fail Bin
  for (const sx of [-0.08, 0.08]) {
    for (const sz of [-0.12, 0.12]) {
      const pad = makeCylinder(0.018, 0.022, 0.016, 12, materials.rubberDark);
      pad.position.set(cx + sx, 0.008, binZ + sz);
      group.add(pad);
    }
  }

  const binBase = makeRoundedBox(binW, 0.056, binD, 0.008, 2, materials.frameDark);
  binBase.position.set(cx, 0.044, binZ);
  group.add(binBase);

  const binBack = makeBox(binW, binH, 0.020, materials.frameMid);
  binBack.position.set(cx, 0.38, binZ - binD * 0.5 + 0.010);
  group.add(binBack);

  for (const sx of [-1, 1]) {
    const side = makeBox(0.020, binH, binD, materials.frameMid);
    side.position.set(cx + sx * (binW * 0.5 - 0.010), 0.38, binZ);
    group.add(side);
  }

  // Smoked translucent front bin window revealing accumulated BIN 3-8 E-Fail red chips!
  const binWindow = makeBox(binW - 0.045, binH - 0.16, 0.012, materials.glassTinted);
  binWindow.position.set(cx, 0.34, binZ + binD * 0.5 - 0.008);
  binWindow.castShadow = false;
  group.add(binWindow);

  // Header badge on BIN 3-8 E-Fail Reject Bin
  const binLabelTex = createLabelTexture({
    brand: 'BIN 3-8 E-FAIL',
    subtitle: 'REJECT BIN',
    accent: '#ef4444',
    bg: '#1c0f16',
    width: 384,
    height: 120,
  });
  ownedTextures.push(binLabelTex);
  const binLabelMat = new THREE.MeshStandardMaterial({
    map: binLabelTex,
    roughness: 0.3,
  });
  ownedMaterials.push(binLabelMat);
  const binBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.075), binLabelMat);
  binBadge.position.set(cx, 0.65, binZ + binD * 0.5 + 0.004);
  group.add(binBadge);

  // Pile of rejected E-Fail chips resting inside the bin (InstancedMesh initialized inside Y ∈ [0.10, 0.24]!)
  const pileCount = 18;
  const pileGeo = new THREE.BoxGeometry(0.036, 0.012, 0.036);
  const pileInst = new THREE.InstancedMesh(pileGeo, heldFailChipMat, pileCount);
  for (let i = 0; i < pileCount; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3) % 3;
    const layer = Math.floor(i / 9);
    _dummy.position.set(
      cx - 0.055 + col * 0.055,
      0.095 + layer * 0.022 + (i % 3) * 0.005,
      binZ - 0.07 + row * 0.07
    );
    _dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pileInst.setMatrixAt(i, _dummy.matrix);
  }
  pileInst.instanceMatrix.needsUpdate = true;
  pileInst.computeBoundingBox();
  group.add(pileInst);

  // 3B. Adjacent BIN 2 RETEST Pocket / Magazine at X = +0.02, Y = 0.00..0.72, Z = +0.52 (Flush at Y = 0.000!)
  const rtX = 0.02;
  const rtW = 0.14;
  for (const sx of [-0.048, 0.048]) {
    for (const sz of [-0.12, 0.12]) {
      const pad = makeCylinder(0.016, 0.020, 0.016, 12, materials.rubberDark);
      pad.position.set(rtX + sx, 0.008, binZ + sz);
      group.add(pad);
    }
  }
  const rtBase = makeRoundedBox(rtW, 0.056, binD, 0.006, 2, materials.frameDark, 'Bin2RetestBase');
  rtBase.position.set(rtX, 0.044, binZ);
  group.add(rtBase);

  const rtBack = makeBox(rtW, binH, 0.018, materials.accentNavy);
  rtBack.position.set(rtX, 0.38, binZ - binD * 0.5 + 0.009);
  group.add(rtBack);

  for (const sx of [-1, 1]) {
    const side = makeBox(0.016, binH, binD, materials.accentNavy);
    side.position.set(rtX + sx * (rtW * 0.5 - 0.008), 0.38, binZ);
    group.add(side);
  }

  const rtWindow = makeBox(rtW - 0.036, binH - 0.16, 0.012, materials.glassTinted);
  rtWindow.position.set(rtX, 0.34, binZ + binD * 0.5 - 0.008);
  rtWindow.castShadow = false;
  group.add(rtWindow);

  // Amber Retest Pocket Header Badge & Status LED
  const rtLabelTex = createLabelTexture({
    brand: 'BIN 2',
    subtitle: 'RETEST',
    accent: '#f59e0b',
    bg: '#1c170b',
    width: 256,
    height: 120,
  });
  ownedTextures.push(rtLabelTex);
  const rtLabelMat = new THREE.MeshStandardMaterial({
    map: rtLabelTex,
    roughness: 0.3,
  });
  ownedMaterials.push(rtLabelMat);
  const rtBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.075), rtLabelMat);
  rtBadge.position.set(rtX, 0.65, binZ + binD * 0.5 + 0.004);
  group.add(rtBadge);

  const rtChipMat = createLedMaterial(0xf59e0b, 1.35);
  ownedMaterials.push(rtChipMat);
  const rtPileGeo = new THREE.BoxGeometry(0.032, 0.012, 0.032);
  const rtPileInst = new THREE.InstancedMesh(rtPileGeo, rtChipMat, 10);
  for (let i = 0; i < 10; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2) % 3;
    const layer = Math.floor(i / 6);
    _dummy.position.set(
      rtX - 0.022 + col * 0.044,
      0.095 + layer * 0.024,
      binZ - 0.06 + row * 0.06
    );
    _dummy.rotation.set(0, i * 0.5, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    rtPileInst.setMatrixAt(i, _dummy.matrix);
  }
  rtPileInst.instanceMatrix.needsUpdate = true;
  rtPileInst.computeBoundingBox();
  group.add(rtPileInst);

  // Amber Retest chute funnel guide at top of BIN 2 Pocket (Y = 0.72)
  const rtCollar = makeBox(rtW - 0.02, 0.018, 0.16, rtChipMat);
  rtCollar.position.set(rtX, 0.715, binZ);
  group.add(rtCollar);

  // E-Good Pass Gate LED arch at Zone 2 -> Zone 3 exit (X = +0.16, Y = 1.12)
  const goodGateLedMat = createLedMaterial(0x22c55e, 1.45);
  ownedMaterials.push(goodGateLedMat);
  const goodGateBar = makeBox(0.028, 0.022, 0.68, goodGateLedMat);
  goodGateBar.position.set(0.16, 1.12, 0);
  group.add(goodGateBar);

  tagModule(group, 'htv-efail-ejector', 'hybridhtv', {
    explodedOffset: [-0.24, 0.14, 0.56],
  });

  let elapsed = 0;

  return {
    id: 'htv-efail-ejector',
    equipmentId: 'hybridhtv',
    object3D: group,
    explodedOffset: [-0.24, 0.14, 0.56],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const playing = simState?.playing !== false;
      const speed = simState?.speed ?? 1.0;

      // Animate Unload Pre-Filter Picker scooping E-Fail chip at Z=0 -> dropping over chute Z=+0.42!
      const p = (elapsed * (playing ? 0.68 * Math.min(speed, 4.0) : 0.0)) % 1.0;
      let pz = 0.0;
      let py = 1.52;
      let holding = false;

      if (p < 0.25) {
        // Plunge down to pick E-Fail chip at Z=0.0, Y=0.92
        const u = Math.sin((p / 0.25) * Math.PI);
        pz = 0.0;
        py = 1.52 - u * 0.13;
        holding = p > 0.12;
      } else if (p < 0.55) {
        // Swing forward to E-Fail chute at Z=+0.44
        const u = (p - 0.25) / 0.30;
        pz = THREE.MathUtils.lerp(0.0, 0.44, u * u * (3 - 2 * u));
        py = 1.52;
        holding = true;
      } else if (p < 0.72) {
        // Drop chip into reject chute
        pz = 0.44;
        py = 1.52 - Math.sin(((p - 0.55) / 0.17) * Math.PI) * 0.08;
        holding = p < 0.62;
      } else {
        // Return to Z=0.0
        const u = (p - 0.72) / 0.28;
        pz = THREE.MathUtils.lerp(0.44, 0.0, u * u * (3 - 2 * u));
        py = 1.52;
        holding = false;
      }

      pickerCarriage.position.set(cx, py, pz);
      heldFailChip.visible = holding;
      pickerLedMat.emissiveIntensity = holding ? 2.0 : 0.8;
      goodGateLedMat.emissiveIntensity = 1.15 + 0.4 * Math.sin(elapsed * 4.5);
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 4: `htv-airlock-bypass`
// Zone 3 (`X ∈ [+0.20, +0.62]`, `Y ∈ [0.00, 2.20]`, `Z ∈ [-0.84, +0.84]`)
// - `-70°C` Dew-Point Dry-N₂ De-Condensation Airlock (warming -40°C chips to 23°C!)
// - Corrugated Elastomer Vibration-Isolation Bellows framing dual-lane tunnel
//   (`Y ∈ [0.85, 1.07], Z ∈ [-0.34, +0.34]` 100% open!)
// - 40mm Seismic Frame Gap indicator right at X = +0.62..+0.66
// - 12-Tray Vertical Smart Buffer Tower (Rear Z = -0.60)
// - Front Bypass JEDEC Unloader Bay (Front Z = +0.58, activates during `aviBypassMode = true`!)
// =============================================================================
export function buildHtvAirlockBypass(materials) {
  const group = new THREE.Group();
  group.name = 'htv-airlock-bypass';

  const ownedMaterials = [];
  const ownedTextures = [];
  const cx = 0.41;

  // 1. Seismic Floor Base Pad & Yellow Hazard Boundary at X = +0.62 (Flush at Y = 0.000!)
  const gapPad = makeBox(0.42, 0.012, 1.72, materials.rubberDark, 'HtvSeismicFloorPad');
  gapPad.position.set(cx, 0.006, 0);
  group.add(gapPad);

  const seismicLine = makeBox(0.026, 0.014, 1.70, materials.safetyYellow);
  seismicLine.position.set(0.61, 0.007, 0);
  group.add(seismicLine);

  // 2. Twin Vertical Dry-N₂ De-Condensation Air-Curtain Plenums (X = +0.24 & X = +0.58)
  for (const px of [0.24, 0.58]) {
    const lowPlen = makeRoundedBox(0.064, 0.78, 0.88, 0.008, 2, materials.brushedSteel);
    lowPlen.position.set(px, 0.41, 0);
    group.add(lowPlen);

    const hiPlen = makeRoundedBox(0.064, 0.88, 0.88, 0.008, 2, materials.brushedSteel);
    hiPlen.position.set(px, 1.56, 0);
    group.add(hiPlen);

    // Side cheeks strictly outside Z ∈ [-0.34, +0.34]
    for (const sz of [-0.40, 0.40]) {
      const cheek = makeBox(0.060, 0.34, 0.09, materials.anodizedSilver);
      cheek.position.set(px, 0.96, sz);
      group.add(cheek);
    }

    const nozzle = makeBox(0.040, 0.022, 0.68, materials.goldPad);
    nozzle.position.set(px, 1.105, 0);
    group.add(nozzle);
  }

  // Overhead Dry-N₂ Exhaust & Dew-Point Sensor Manifold (Y = 2.08)
  const topManifold = makeRoundedBox(0.40, 0.14, 0.80, 0.012, 2, materials.frameDark);
  topManifold.position.set(cx, 2.08, 0);
  group.add(topManifold);

  const dewLedMat = createLedMaterial(0x22d3ee, 1.5);
  ownedMaterials.push(dewLedMat);
  const dewLed = makeBox(0.32, 0.026, 0.016, dewLedMat);
  dewLed.position.set(cx, 2.08, 0.408);
  group.add(dewLed);

  // 3. Corrugated Elastomer Vibration-Isolation Bellows framing Dual-Lane Tunnel (Z = ±0.37)
  for (const rx of [0.30, 0.355, 0.41, 0.465, 0.52]) {
    const topRib = makeRoundedBox(0.028, 0.030, 0.76, 0.006, 2, materials.rubberDark);
    topRib.position.set(rx, 1.10, 0);
    group.add(topRib);

    const botRib = makeRoundedBox(0.028, 0.030, 0.76, 0.006, 2, materials.rubberDark);
    botRib.position.set(rx, 0.81, 0);
    group.add(botRib);

    for (const sz of [-0.37, 0.37]) {
      const sRib = makeRoundedBox(0.028, 0.28, 0.028, 0.006, 2, materials.rubberDark);
      sRib.position.set(rx, 0.955, sz);
      group.add(sRib);
    }
  }

  // 4. Live Cryo `-40°C` -> Room-Temp `23°C` Dry-N₂ Air-Curtain FX + Frost Risk Warning!
  const dryCurtainGroup = new THREE.Group();
  dryCurtainGroup.name = 'htv-dry-n2-curtain-fx';

  const coldVeilMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const warmVeilMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(coldVeilMat, warmVeilMat);

  const coldVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.76), coldVeilMat);
  coldVeil.rotation.y = Math.PI / 2;
  coldVeil.position.set(0.28, 1.02, 0);
  dryCurtainGroup.add(coldVeil);

  const warmVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.76), warmVeilMat);
  warmVeil.rotation.y = Math.PI / 2;
  warmVeil.position.set(0.54, 1.02, 0);
  dryCurtainGroup.add(warmVeil);

  // InstancedMesh descending dry-N2 laminar flow capsules (initialized inside Y ∈ [0.16, 1.88]!)
  const n2Count = 44;
  const n2Geo = new THREE.CapsuleGeometry(0.006, 0.040, 4, 6);
  const n2Mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(n2Mat);

  const n2Inst = new THREE.InstancedMesh(n2Geo, n2Mat, n2Count);
  n2Inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n2Count * 3), 3);
  n2Inst.castShadow = false;
  const n2Parts = [];
  for (let i = 0; i < n2Count; i++) {
    const isExit = i % 2 === 1;
    const vx = isExit ? 0.54 : 0.28;
    const vz = THREE.MathUtils.lerp(-0.30, 0.30, ((i * 37 + 13) % 43) / 43);
    const phase = i / n2Count;
    const vy = 1.88 - phase * 1.70;
    n2Parts.push({ vx, vz, phase, isExit, speed: 0.70 + (i % 4) * 0.08 });

    _dummy.position.set(vx, vy, vz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0.85, 0.85, 0.85);
    _dummy.updateMatrix();
    n2Inst.setMatrixAt(i, _dummy.matrix);
    n2Inst.setColorAt(i, isExit ? _roomColor : _tmpColor.setHex(0x38bdf8));
  }
  n2Inst.instanceMatrix.needsUpdate = true;
  n2Inst.instanceColor.needsUpdate = true;
  n2Inst.computeBoundingBox();
  n2Inst.computeBoundingSphere();
  dryCurtainGroup.add(n2Inst);
  group.add(dryCurtainGroup);

  // Frost / Condensation Risk Warning Hologram (visible when `condensationRisk === 'RISK'`)
  const frostWarnMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(frostWarnMat);
  const frostWarnRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.32, 24), frostWarnMat);
  frostWarnRing.rotation.y = Math.PI / 2;
  frostWarnRing.position.set(cx, 0.96, 0);
  frostWarnRing.visible = false;
  group.add(frostWarnRing);

  // 5. 12-Tray Vertical Smart Buffer Tower (Rear of Zone 3: X = +0.41, Z = -0.64, Y: 0.14..1.90)
  const bufFrame = makeRoundedBox(0.36, 1.74, 0.34, 0.008, 2, materials.frameMid, 'SmartBuffer12Tray');
  bufFrame.position.set(cx, 1.02, -0.64);
  group.add(bufFrame);

  const bufTrayGeo = new THREE.BoxGeometry(0.28, 0.016, 0.24);
  const bufTrayInst = new THREE.InstancedMesh(bufTrayGeo, materials.trayBlack, 12);
  for (let i = 0; i < 12; i++) {
    _dummy.position.set(cx, 0.28 + i * 0.125, -0.62);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    bufTrayInst.setMatrixAt(i, _dummy.matrix);
  }
  bufTrayInst.instanceMatrix.needsUpdate = true;
  bufTrayInst.computeBoundingBox();
  group.add(bufTrayInst);

  const bufElevBar = makeBox(0.32, 0.024, 0.024, materials.accentTeal);
  bufElevBar.position.set(cx, 0.92, -0.46);
  group.add(bufElevBar);

  // 6. Front Bypass JEDEC Unloader Bay (X = +0.41, Y: 0.00..0.82, Z = +0.62, flush at Y = 0.000!)
  const bypassW = 0.38;
  const bypassD = 0.34;
  const bypassZ = 0.62;

  for (const sx of [-0.14, 0.14]) {
    for (const sz of [-0.12, 0.12]) {
      const pad = makeCylinder(0.020, 0.024, 0.014, 12, materials.rubberDark);
      pad.position.set(cx + sx, 0.007, bypassZ + sz);
      group.add(pad);
    }
  }

  const bypassBase = makeRoundedBox(bypassW, 0.72, bypassD, 0.008, 2, materials.accentNavy, 'BypassUnloaderBay');
  bypassBase.position.set(cx, 0.375, bypassZ);
  group.add(bypassBase);

  // Bypass Unloader Tray Stack + Moving Diverter Arm (activates during `aviBypassMode === true`!)
  const bypassStackGroup = new THREE.Group();
  bypassStackGroup.position.set(cx, 0.75, bypassZ);
  for (let k = 0; k < 4; k++) {
    const bt = makeBox(0.28, 0.014, 0.22, materials.trayBlack);
    bt.position.y = k * 0.022;
    bypassStackGroup.add(bt);
  }
  group.add(bypassStackGroup);

  // Animated Swing Diverter Gate at Y = 0.92 directing trays forward to Bypass Unloader when `aviBypassMode` is ON!
  const bypassGateMat = createLedMaterial(0xf59e0b, 1.5);
  ownedMaterials.push(bypassGateMat);
  const bypassGate = makeRoundedBox(0.024, 0.044, 0.44, 0.006, 2, bypassGateMat, 'AviBypassDiverterGate');
  bypassGate.position.set(cx, 0.95, 0.42);
  bypassGate.visible = false;
  group.add(bypassGate);

  const bypassLabelTex = createLabelTexture({
    brand: 'BYPASS UNLOADER',
    subtitle: 'AVI PM NON-STOP BUFFER',
    accent: '#f59e0b',
    bg: '#141a29',
    width: 512,
    height: 120,
  });
  ownedTextures.push(bypassLabelTex);
  const bypassLabelMat = new THREE.MeshStandardMaterial({
    map: bypassLabelTex,
    roughness: 0.28,
  });
  ownedMaterials.push(bypassLabelMat);
  const bypassBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.085), bypassLabelMat);
  bypassBadge.position.set(cx, 0.62, bypassZ + bypassD * 0.5 + 0.004);
  group.add(bypassBadge);

  const bypassStatusLedMat = createLedMaterial(0x14b8a6, 1.2);
  ownedMaterials.push(bypassStatusLedMat);
  const bypassStatusLed = makeBox(0.30, 0.018, 0.014, bypassStatusLedMat);
  bypassStatusLed.position.set(cx, 0.71, bypassZ + bypassD * 0.5 + 0.006);
  group.add(bypassStatusLed);

  tagModule(group, 'htv-airlock-bypass', 'hybridhtv', {
    explodedOffset: [0.06, 0.46, 0.16],
  });

  let elapsed = 0;

  return {
    id: 'htv-airlock-bypass',
    equipmentId: 'hybridhtv',
    object3D: group,
    explodedOffset: [0.06, 0.46, 0.16],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const playing = simState?.playing !== false;
      const htv = simState?.hybridhtv || {};
      const tempC = htv.handlerTempC ?? -40;
      const dryOn = htv.airlockDryCurtain !== false;
      const bypassOn = Boolean(htv.aviBypassMode);
      const isRisk = htv.condensationRisk === 'RISK';

      // Dew-point header status LED
      dewLedMat.emissive.setHex(isRisk ? 0xef4444 : bypassOn ? 0xf59e0b : 0x22d3ee);
      dewLedMat.emissiveIntensity = isRisk ? 1.2 + 1.0 * Math.abs(Math.sin(elapsed * 9.0)) : 1.5;

      // Dry-N2 Air Curtain FX vs Frost Condensation Warning
      dryCurtainGroup.visible = dryOn;
      frostWarnRing.visible = isRisk;

      if (dryOn) {
        getThermalColor(tempC, _tmpColor);
        coldVeilMat.color.copy(_tmpColor);
        coldVeilMat.opacity = 0.18 + 0.08 * Math.sin(elapsed * 4.0);
        warmVeilMat.opacity = 0.16 + 0.08 * Math.cos(elapsed * 4.0);

        const speedScale = playing ? 1.0 : 0.15;
        for (let i = 0; i < n2Count; i++) {
          const p = n2Parts[i];
          p.phase = (p.phase + safeDt * p.speed * speedScale) % 1;
          const vy = 1.88 - p.phase * 1.70;
          const edge = Math.sin(p.phase * Math.PI);
          _dummy.position.set(p.vx, vy, p.vz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(0.65 + edge * 0.4, 0.55 + edge * 0.85, 0.65 + edge * 0.4);
          _dummy.updateMatrix();
          n2Inst.setMatrixAt(i, _dummy.matrix);
          n2Inst.setColorAt(i, p.isExit ? _roomColor : _tmpColor);
        }
        n2Inst.instanceMatrix.needsUpdate = true;
        n2Inst.instanceColor.needsUpdate = true;
      }

      if (isRisk) {
        frostWarnMat.opacity = 0.25 + 0.35 * Math.abs(Math.sin(elapsed * 8.0));
        const sc = 0.92 + 0.16 * Math.sin(elapsed * 8.0);
        frostWarnRing.scale.set(sc, sc, 1);
      }

      // Smart Buffer Elevator & Front Bypass Unloader activation during `aviBypassMode`!
      if (playing) {
        const elevFreq = bypassOn ? 2.6 : 0.8;
        const elevAmp = bypassOn ? 0.65 : 0.22;
        bufElevBar.position.y = 0.96 + Math.sin(elapsed * elevFreq) * elevAmp;
      }

      bypassGate.visible = bypassOn;
      if (bypassOn) {
        bypassGate.rotation.y = 0.52;
        bypassGateMat.emissiveIntensity = 1.2 + 0.7 * Math.abs(Math.sin(elapsed * 6.0));
        bypassStackGroup.position.y = 0.75 + (playing ? Math.abs(Math.sin(elapsed * 2.2)) * 0.045 : 0);
      } else {
        bypassStackGroup.position.y = 0.75;
      }

      bypassStatusLedMat.emissive.setHex(bypassOn ? 0xf59e0b : 0x14b8a6);
      bypassStatusLedMat.emissiveIntensity = bypassOn
        ? 1.4 + 0.7 * Math.abs(Math.sin(elapsed * 6.5))
        : 0.75;
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
