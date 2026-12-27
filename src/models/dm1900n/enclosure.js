import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  tagModule,
} from '../shared/geometryUtils.js';
import { createLabelTexture, createLedMaterial } from '../shared/materials.js';

/**
 * Module 1: `dm1900-enclosure`
 * DI Corporation DM1900N (NAND Flash / eMCP Multi-Flexibility Tester, MFT)
 * Sleek Modular Multi-Zone Cleanroom Cabinet with Deep Navy / Teal + Brushed Aluminum trim,
 * 4 Independent Mini-Chamber Bay Doors (2×2 segmented, swinging open in cutaway),
 * and Crisp DI DM1900N Nameplate.
 *
 * Envelope: 1.90m (W) × 2.00m (H) × 1.65m (D)
 * Bounds: X ∈ [-0.95, +0.95], Y ∈ [0.00, 2.00], Z ∈ [-0.825, +0.825]
 * Multi-Zone Bay: X ∈ [-0.84, +0.50], Power/Telemetry Bay: X ∈ [+0.52, +0.93]
 */
export function buildDM1900Enclosure(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-enclosure';

  const ownedTextures = [];
  const ownedMaterials = [];

  const W = 1.90;
  const H = 2.00;
  const D = 1.65;
  const halfW = W * 0.5; // 0.95
  const halfD = D * 0.5; // 0.825

  // Glowing electric-teal MFT signature accent LED strip material
  const tealGlowMat = createLedMaterial(0x14b8a6, 1.15);
  ownedMaterials.push(tealGlowMat);

  // ---------------------------------------------------------------------------
  // 1. Sleek Deep-Navy Modular Base Plinth & 6 Machined Leveling Feet (Y = 0)
  // ---------------------------------------------------------------------------
  const baseGroup = new THREE.Group();
  baseGroup.name = 'dm1900-base-plinth';

  const plinth = makeRoundedBox(W - 0.04, 0.095, D - 0.06, 0.012, 2, materials.accentNavy, 'MFTPlinth');
  plinth.position.set(0, 0.088, 0);
  baseGroup.add(plinth);

  // Brushed aluminum horizontal trim reveal along base front & sides
  const baseReveal = makeBox(W - 0.02, 0.018, D - 0.04, materials.anodizedSilver);
  baseReveal.position.set(0, 0.135, 0);
  baseGroup.add(baseReveal);

  // Lower front storage/utility apron below the 4 multi-zone bays (Y: 0.15 .. 0.36)
  const lowerApron = makeRoundedBox(1.36, 0.21, 0.042, 0.008, 2, materials.accentNavy, 'LowerUtilityApron');
  lowerApron.position.set(-0.17, 0.255, halfD - 0.024);
  lowerApron.userData.cutawayShell = true;
  lowerApron.userData.cutawayOpacity = 0.18;
  baseGroup.add(lowerApron);

  // Teal accent bar separating lower apron from modular zones
  const lowerTealStrip = makeBox(1.34, 0.014, 0.014, tealGlowMat);
  lowerTealStrip.position.set(-0.17, 0.362, halfD - 0.004);
  baseGroup.add(lowerTealStrip);

  // 6 Stainless Anti-Vibration Leveling Feet resting squarely at Y = 0.00
  const footPositions = [
    [-0.84, 0.70],
    [0.08, 0.70],
    [0.84, 0.70],
    [-0.84, -0.70],
    [0.08, -0.70],
    [0.84, -0.70],
  ];
  for (const [fx, fz] of footPositions) {
    const pad = makeCylinder(0.046, 0.052, 0.016, 16, materials.rubberDark);
    pad.position.set(fx, 0.008, fz);
    baseGroup.add(pad);

    const collar = makeCylinder(0.036, 0.042, 0.014, 16, materials.brushedSteel);
    collar.position.set(fx, 0.023, fz);
    baseGroup.add(collar);

    const stem = makeCylinder(0.014, 0.014, 0.022, 12, materials.anodizedSilver);
    stem.position.set(fx, 0.036, fz);
    baseGroup.add(stem);
  }
  group.add(baseGroup);

  // ---------------------------------------------------------------------------
  // 2. Chamfered Brushed-Aluminum Corner Pilasters & Deep-Navy Crown Fascia
  // ---------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  frameGroup.name = 'dm1900-structural-frame';

  // Signature brushed-aluminum chamfered corner extrusions (visually distinct from DM1600CH's dark steel!)
  const pilasterCoords = [
    [-halfW + 0.038, halfD - 0.038],
    [halfW - 0.038, halfD - 0.038],
    [-halfW + 0.038, -halfD + 0.038],
    [halfW - 0.038, -halfD + 0.038],
  ];
  for (const [px, pz] of pilasterCoords) {
    const pil = makeRoundedBox(0.072, H - 0.14, 0.072, 0.014, 3, materials.anodizedSilver);
    pil.position.set(px, 0.14 + (H - 0.14) * 0.5, pz);
    frameGroup.add(pil);
  }

  // Subtle vertical glowing teal strips inlaid in the two front aluminum corner pilasters!
  for (const sx of [-1, 1]) {
    const vertLed = makeBox(0.010, H - 0.38, 0.010, tealGlowMat);
    vertLed.position.set(sx * (halfW - 0.014), 1.04, halfD - 0.002);
    frameGroup.add(vertLed);
  }

  // Internal divider column between Multi-Zone Bay and Right Power/Telemetry Bay (X = +0.52)
  const divCol = makeRoundedBox(0.052, H - 0.16, 0.064, 0.008, 2, materials.accentNavy);
  divCol.position.set(0.52, 1.02, halfD - 0.034);
  frameGroup.add(divCol);

  const divWall = makeBox(0.042, 1.62, 1.24, materials.frameMid, 'ZonePowerDivider');
  divWall.position.set(0.52, 1.02, 0.08);
  frameGroup.add(divWall);

  // Sleek Deep-Navy Upper Crown Canopy (Y: 1.78 .. 2.00)
  const crown = makeRoundedBox(W - 0.02, 0.22, D - 0.02, 0.016, 3, materials.accentNavy, 'MFTCrown');
  crown.position.set(0, H - 0.11, 0);
  crown.userData.cutawayShell = true;
  crown.userData.cutawayOpacity = 0.14;
  frameGroup.add(crown);

  // Crisp Electric-Teal Crown Accent Band wrapping front & sides
  const frontTealBand = makeBox(W + 0.006, 0.022, 0.016, materials.accentTeal);
  frontTealBand.position.set(0, H - 0.205, halfD - 0.002);
  frontTealBand.userData.cutawayShell = true;
  frontTealBand.userData.cutawayOpacity = 0.26;
  frameGroup.add(frontTealBand);

  for (const sx of [-1, 1]) {
    const sideTealBand = makeBox(0.016, 0.024, D - 0.04, materials.accentTeal);
    sideTealBand.position.set(sx * (halfW - 0.002), H - 0.205, 0);
    sideTealBand.userData.cutawayShell = true;
    sideTealBand.userData.cutawayOpacity = 0.24;
    frameGroup.add(sideTealBand);
  }

  // Crisp DI DM1900N Nameplate centered on front crown
  const labelTex = createLabelTexture({
    brand: 'DI CORPORATION',
    model: 'DM1900N',
    subtitle: 'NAND / eMCP MULTI-FLEXIBILITY TESTER  ·  4-ZONE 144-I/O MFT',
    accent: '#14b8a6',
    bg: '#0b1e36',
    width: 1024,
    height: 196,
  });
  ownedTextures.push(labelTex);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.24,
    metalness: 0.20,
  });
  ownedMaterials.push(labelMat);

  const plateBack = makeRoundedBox(1.22, 0.142, 0.018, 0.005, 2, materials.frameDark);
  plateBack.position.set(-0.14, H - 0.108, halfD + 0.002);
  plateBack.userData.cutawayShell = true;
  plateBack.userData.cutawayOpacity = 0.28;
  frameGroup.add(plateBack);

  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.128), labelMat);
  plateFace.position.set(-0.14, H - 0.108, halfD + 0.013);
  plateFace.userData.cutawayShell = true;
  plateFace.userData.cutawayOpacity = 0.34;
  frameGroup.add(plateFace);

  group.add(frameGroup);

  // ---------------------------------------------------------------------------
  // 3. Outer Modular Cladding Panels (Cutaway Shell)
  // ---------------------------------------------------------------------------
  const shellGroup = new THREE.Group();
  shellGroup.name = 'dm1900-shell-panels';

  // Left side cleanroom white + teal stripe modular panels
  const leftPanel = makeRoundedBox(0.038, 1.62, D - 0.14, 0.008, 2, materials.enamelWhite, 'LeftSidePanel');
  leftPanel.position.set(-halfW + 0.022, 0.96, 0);
  shellGroup.add(leftPanel);

  // Right side cleanroom white panel
  const rightPanel = makeRoundedBox(0.038, 1.62, D - 0.14, 0.008, 2, materials.enamelWhite, 'RightSidePanel');
  rightPanel.position.set(halfW - 0.022, 0.96, 0);
  shellGroup.add(rightPanel);

  // Right-front Power/Telemetry tinted inspection door (X: +0.55..+0.91)
  const pwrDoorFrame = makeRoundedBox(0.35, 1.60, 0.028, 0.006, 2, materials.accentNavy, 'PowerTelemetryDoor');
  pwrDoorFrame.position.set(0.735, 0.96, halfD - 0.018);
  shellGroup.add(pwrDoorFrame);

  const pwrDoorGlass = makeBox(0.24, 1.36, 0.012, materials.glassTinted, 'PowerTelemetryGlass');
  pwrDoorGlass.position.set(0.735, 0.96, halfD - 0.004);
  pwrDoorGlass.castShadow = false;
  shellGroup.add(pwrDoorGlass);

  // Rear perforated service doors over FPGA PE drawers & power bay
  const rearLeft = makeRoundedBox(1.34, 1.62, 0.032, 0.008, 2, materials.frameMid, 'RearPEDoor');
  rearLeft.position.set(-0.18, 0.96, -halfD + 0.020);
  shellGroup.add(rearLeft);

  const rearRight = makeRoundedBox(0.36, 1.62, 0.032, 0.008, 2, materials.frameMid, 'RearPowerDoor');
  rearRight.position.set(0.735, 0.96, -halfD + 0.020);
  shellGroup.add(rearRight);

  shellGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData.cutawayShell = true;
      c.userData.cutawayOpacity = c.name === 'PowerTelemetryGlass' ? 0.08 : 0.14;
    }
  });
  group.add(shellGroup);

  // ---------------------------------------------------------------------------
  // 4. Four Independent Modular Mini-Chamber Bay Doors (2×2 Segmented Grid!)
  //    Zones: Col 0 (X: -0.82..-0.18, cx=-0.50), Col 1 (X: -0.14..+0.48, cx=+0.17)
  //           Row 0 (Y: 0.39..1.03, cy=0.71),    Row 1 (Y: 1.07..1.71, cy=1.39)
  // ---------------------------------------------------------------------------
  const zoneDoors = [];
  const bayW = 0.62;
  const bayH = 0.625;
  const doorZ = halfD - 0.022;

  const zoneConfigs = [
    { id: 0, label: 'ZONE 1', hingeX: -0.81, dir: 1, cy: 1.395, side: -1 },
    { id: 1, label: 'ZONE 2', hingeX: 0.48, dir: -1, cy: 1.395, side: 1 },
    { id: 2, label: 'ZONE 3', hingeX: -0.81, dir: 1, cy: 0.715, side: -1 },
    { id: 3, label: 'ZONE 4', hingeX: 0.48, dir: -1, cy: 0.715, side: 1 },
  ];

  for (const zc of zoneConfigs) {
    const pivot = new THREE.Group();
    pivot.name = `dm1900-mini-door-z${zc.id + 1}`;
    pivot.position.set(zc.hingeX, zc.cy, doorZ);

    const cx = zc.dir * (bayW * 0.5);
    const thick = 0.044;
    const frameW = 0.055;

    // Slim cleanroom-white & anodized-aluminum perimeter frame around large tinted glass
    const topBar = makeRoundedBox(bayW, 0.068, thick, 0.008, 2, materials.enamelWhite);
    topBar.position.set(cx, bayH * 0.5 - 0.034, 0);
    pivot.add(topBar);

    const botBar = makeRoundedBox(bayW, 0.056, thick, 0.008, 2, materials.enamelWhite);
    botBar.position.set(cx, -bayH * 0.5 + 0.028, 0);
    pivot.add(botBar);

    const sideH = bayH - 0.124;
    const midY = -0.006;

    const outBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    outBar.position.set(zc.dir * (frameW * 0.5), midY, 0);
    pivot.add(outBar);

    const inBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    inBar.position.set(zc.dir * (bayW - frameW * 0.5), midY, 0);
    pivot.add(inBar);

    // Slim anodized aluminum inner window trim
    const trimTop = makeBox(bayW - frameW * 2 + 0.01, 0.014, thick + 0.006, materials.anodizedSilver);
    trimTop.position.set(cx, midY + sideH * 0.5, 0);
    pivot.add(trimTop);

    // Clear-tinted modular bay door glass pane
    const pane = makeBox(bayW - frameW * 2 - 0.006, sideH - 0.008, 0.014, materials.glassTinted, 'ZoneDoorGlass');
    pane.position.set(cx, midY, 0.004);
    pane.castShadow = false;
    pivot.add(pane);

    // Sleek brushed-aluminum ergonomic push-latch handle
    const handleX = zc.dir * (bayW - 0.032);
    const handle = makeRoundedBox(0.018, 0.155, 0.024, 0.004, 2, materials.brushedSteel);
    handle.position.set(handleX, midY, thick * 0.5 + 0.022);
    pivot.add(handle);

    // Teal accent badge tab on each mini-door
    const badge = makeBox(0.095, 0.016, 0.008, materials.accentTeal);
    badge.position.set(zc.dir * 0.095, bayH * 0.5 - 0.034, thick * 0.5 + 0.004);
    pivot.add(badge);

    // Compact stainless hinges
    for (const hy of [-0.21, 0.21]) {
      const hinge = makeCylinder(0.011, 0.011, 0.048, 10, materials.brushedSteel);
      hinge.position.set(0, hy, thick * 0.5 + 0.004);
      pivot.add(hinge);
    }

    pivot.traverse((c) => {
      if (c.isMesh) {
        c.userData.cutawayShell = true;
        c.userData.cutawayOpacity = c.name === 'ZoneDoorGlass' ? 0.07 : 0.14;
      }
    });

    group.add(pivot);
    zoneDoors.push({ pivot, side: zc.side, id: zc.id });
  }

  tagModule(group, 'dm1900-enclosure', 'dm1900n', {
    explodedOffset: [0, 0.30, 0.46],
  });

  let doorBlend = 0;

  return {
    id: 'dm1900-enclosure',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0, 0.30, 0.46],
    cutawayShell: true,
    update(simState, dt, viewMode) {
      const isCutaway = viewMode === 'cutaway' || simState?.viewMode === 'cutaway';
      const isLoading =
        simState?.burnIn?.phase === 'LOAD' || simState?.burnIn?.phase === 'UNLOAD';
      const target = isCutaway ? 1.0 : isLoading ? 0.55 : 0.0;
      doorBlend = THREE.MathUtils.lerp(doorBlend, target, Math.min(1, (dt || 0.016) * 4.8));

      for (const zd of zoneDoors) {
        // In loading phase, open only Zone 4 (bottom-right, aligned with front docking shuttle);
        // in cutaway, open all 4 modular zone doors smoothly!
        const zFactor = isCutaway ? doorBlend : zd.id === 3 ? doorBlend : 0;
        zd.pivot.rotation.y = zd.side * zFactor * 0.92;
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
