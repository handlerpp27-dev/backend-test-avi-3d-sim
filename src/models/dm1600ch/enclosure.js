import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  tagModule,
} from '../shared/geometryUtils.js';
import { createLabelTexture } from '../shared/materials.js';

/**
 * Module 1: `dm1600-enclosure`
 * DI Corporation DM1600CH (DRAM Monitoring Burn-In Tester Chamber, MBT)
 * Cleanroom Twin-Bay Insulated Enclosure, Structural Frame, Leveling Feet,
 * Heavy Twin Chamber Doors (hinged for cutaway swing-open) & DI Nameplate.
 *
 * Envelope: 2.20m (W) × 2.10m (H) × 1.80m (D)
 * Bounds: X ∈ [-1.10, +1.10], Y ∈ [0.00, 2.10], Z ∈ [-0.90, +0.90]
 * Chamber Bay: X ∈ [-1.04, +0.60], Power Cabinet Bay: X ∈ [+0.60, +1.08]
 */
export function buildDM1600Enclosure(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-enclosure';

  const ownedTextures = [];
  const ownedMaterials = [];

  const W = 2.20;
  const H = 2.10;
  const D = 1.80;
  const halfW = W * 0.5; // 1.10
  const halfD = D * 0.5; // 0.90

  // Accent stripe material (DI MBT signature slate-blue + warm industrial orange trim)
  const diOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    metalness: 0.25,
    roughness: 0.30,
  });
  ownedMaterials.push(diOrangeMat);

  // ---------------------------------------------------------------------------
  // 1. Heavy Industrial Base Plinth & 6-Point Anti-Vibration Leveling Feet (Y = 0)
  // ---------------------------------------------------------------------------
  const baseGroup = new THREE.Group();
  baseGroup.name = 'dm1600-base-plinth';

  // Welded structural steel base plinth (Y: 0.04 .. 0.14)
  const plinth = makeRoundedBox(W - 0.04, 0.10, D - 0.06, 0.012, 2, materials.frameDark, 'Plinth');
  plinth.position.set(0, 0.09, 0);
  baseGroup.add(plinth);

  // Recessed kickplate stainless trim along front bottom
  const frontKick = makeBox(W - 0.10, 0.048, 0.018, materials.brushedSteel, 'FrontKickplate');
  frontKick.position.set(0, 0.072, halfD - 0.022);
  baseGroup.add(frontKick);

  // 6 Heavy-duty leveling feet resting squarely at Y = 0.00
  const footPositions = [
    [-0.98, 0.78],
    [0.08, 0.78],
    [0.98, 0.78],
    [-0.98, -0.78],
    [0.08, -0.78],
    [0.98, -0.78],
  ];
  for (const [fx, fz] of footPositions) {
    const rubberPad = makeCylinder(0.052, 0.058, 0.018, 16, materials.rubberDark);
    rubberPad.position.set(fx, 0.009, fz);
    baseGroup.add(rubberPad);

    const steelPlate = makeCylinder(0.044, 0.048, 0.012, 16, materials.brushedSteel);
    steelPlate.position.set(fx, 0.024, fz);
    baseGroup.add(steelPlate);

    const threadedStem = makeCylinder(0.016, 0.016, 0.026, 12, materials.anodizedSilver);
    threadedStem.position.set(fx, 0.038, fz);
    baseGroup.add(threadedStem);
  }

  // Cart docking bumper rails along lower front chamber edge
  const bumperBar = makeCylinder(0.014, 0.014, 1.56, 14, materials.brushedSteel);
  bumperBar.rotation.z = Math.PI / 2;
  bumperBar.position.set(-0.22, 0.115, halfD + 0.024);
  baseGroup.add(bumperBar);
  for (const bx of [-0.96, -0.22, 0.52]) {
    const brk = makeBox(0.028, 0.034, 0.036, materials.frameDark);
    brk.position.set(bx, 0.115, halfD + 0.004);
    baseGroup.add(brk);
  }
  group.add(baseGroup);

  // ---------------------------------------------------------------------------
  // 2. Structural Corner Columns, Mullions & Thermal Chamber Bulkhead Frame
  // ---------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  frameGroup.name = 'dm1600-structural-frame';

  const colCoords = [
    [-halfW + 0.042, halfD - 0.042],
    [halfW - 0.042, halfD - 0.042],
    [-halfW + 0.042, -halfD + 0.042],
    [halfW - 0.042, -halfD + 0.042],
    [0.60, halfD - 0.042],  // Divider column between Chamber Bay and Power Cabinet
    [0.60, -halfD + 0.042],
  ];
  for (const [cx, cz] of colCoords) {
    const col = makeRoundedBox(0.072, H - 0.16, 0.072, 0.008, 2, materials.frameDark);
    col.position.set(cx, 0.14 + (H - 0.16) * 0.5, cz);
    frameGroup.add(col);
  }

  // Inner stainless insulated chamber floor & right thermal divider wall (separates hot chamber from power bay)
  const chamberFloor = makeBox(1.58, 0.045, 1.24, materials.chamberInterior, 'ChamberFloor');
  chamberFloor.position.set(-0.22, 0.165, 0.18);
  frameGroup.add(chamberFloor);

  const dividerWall = makeBox(0.055, 1.72, 1.32, materials.chamberInterior, 'ThermalDividerWall');
  dividerWall.position.set(0.57, 1.02, 0.16);
  frameGroup.add(dividerWall);

  // Outer Perimeter Roof Frame & Crown Fascia
  const crownBox = makeRoundedBox(W - 0.02, 0.21, D - 0.02, 0.014, 3, materials.enamelWhite, 'CrownRoof');
  crownBox.position.set(0, H - 0.105, 0);
  crownBox.userData.cutawayShell = true;
  crownBox.userData.cutawayOpacity = 0.14;
  frameGroup.add(crownBox);

  // DI Industrial Accent Stripes along front/sides of crown
  const frontStripeNavy = makeBox(W + 0.006, 0.032, 0.016, materials.accentNavy);
  frontStripeNavy.position.set(0, H - 0.195, halfD - 0.002);
  frontStripeNavy.userData.cutawayShell = true;
  frontStripeNavy.userData.cutawayOpacity = 0.22;
  frameGroup.add(frontStripeNavy);

  const frontStripeOrange = makeBox(W + 0.006, 0.018, 0.018, diOrangeMat);
  frontStripeOrange.position.set(0, H - 0.022, halfD - 0.002);
  frontStripeOrange.userData.cutawayShell = true;
  frontStripeOrange.userData.cutawayOpacity = 0.24;
  frameGroup.add(frontStripeOrange);

  for (const sx of [-1, 1]) {
    const sideAccent = makeBox(0.016, 0.034, D - 0.04, materials.accentNavy);
    sideAccent.position.set(sx * (halfW - 0.002), H - 0.195, 0);
    sideAccent.userData.cutawayShell = true;
    sideAccent.userData.cutawayOpacity = 0.2;
    frameGroup.add(sideAccent);
  }

  // Crisp DI Corporation DM1600CH Front Nameplate
  const labelTex = createLabelTexture({
    brand: 'DI CORPORATION',
    model: 'DM1600CH',
    subtitle: 'DRAM MONITORING BURN-IN TESTER  ·  48-SLOT MBT  ·  -10~+150°C',
    accent: '#fb923c',
    bg: '#101a2d',
    width: 1024,
    height: 196,
  });
  ownedTextures.push(labelTex);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.28,
    metalness: 0.18,
  });
  ownedMaterials.push(labelMat);

  const plateBack = makeRoundedBox(1.36, 0.145, 0.018, 0.004, 2, materials.frameDark);
  plateBack.position.set(-0.20, H - 0.108, halfD + 0.002);
  plateBack.userData.cutawayShell = true;
  plateBack.userData.cutawayOpacity = 0.28;
  frameGroup.add(plateBack);

  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.132), labelMat);
  plateFace.position.set(-0.20, H - 0.108, halfD + 0.013);
  plateFace.userData.cutawayShell = true;
  plateFace.userData.cutawayOpacity = 0.32;
  frameGroup.add(plateFace);

  group.add(frameGroup);

  // ---------------------------------------------------------------------------
  // 3. Outer Cleanroom Cladding Panels (Cutaway Shell)
  // ---------------------------------------------------------------------------
  const shellGroup = new THREE.Group();
  shellGroup.name = 'dm1600-shell-panels';

  // Left outer insulated wall (split into cleanroom upper/lower panels with seam line)
  const leftUpper = makeRoundedBox(0.044, 0.90, D - 0.14, 0.008, 2, materials.enamelWhite, 'LeftUpperPanel');
  leftUpper.position.set(-halfW + 0.024, 1.43, 0);
  shellGroup.add(leftUpper);

  const leftLower = makeRoundedBox(0.044, 0.80, D - 0.14, 0.008, 2, materials.anodizedSilver, 'LeftLowerPanel');
  leftLower.position.set(-halfW + 0.024, 0.56, 0);
  shellGroup.add(leftLower);

  // Right outer power-cabinet cladding panel
  const rightUpper = makeRoundedBox(0.044, 0.90, D - 0.14, 0.008, 2, materials.enamelWhite, 'RightUpperPanel');
  rightUpper.position.set(halfW - 0.024, 1.43, 0);
  shellGroup.add(rightUpper);

  const rightLower = makeRoundedBox(0.044, 0.80, D - 0.14, 0.008, 2, materials.anodizedSilver, 'RightLowerPanel');
  rightLower.position.set(halfW - 0.024, 0.56, 0);
  shellGroup.add(rightLower);

  // Right-front power cabinet access door (X: +0.63..+1.06)
  const powerFrontDoor = makeRoundedBox(0.42, 1.72, 0.036, 0.008, 2, materials.enamelWhite, 'PowerFrontDoor');
  powerFrontDoor.position.set(0.845, 1.02, halfD - 0.022);
  shellGroup.add(powerFrontDoor);

  // Louver vents + handle on right-front power door
  for (let i = 0; i < 6; i++) {
    const slat = makeBox(0.28, 0.012, 0.012, materials.frameDark);
    slat.position.set(0.845, 0.34 + i * 0.036, halfD - 0.002);
    shellGroup.add(slat);
  }
  const pwrHandle = makeRoundedBox(0.018, 0.14, 0.024, 0.004, 2, materials.brushedSteel);
  pwrHandle.position.set(0.69, 1.08, halfD + 0.008);
  shellGroup.add(pwrHandle);

  // Rear perforated service doors (left/right over backplane & power cabinet)
  const rearLeftDoor = makeRoundedBox(1.54, 1.72, 0.034, 0.008, 2, materials.frameMid, 'RearBackplaneDoor');
  rearLeftDoor.position.set(-0.24, 1.02, -halfD + 0.022);
  shellGroup.add(rearLeftDoor);

  const rearRightDoor = makeRoundedBox(0.42, 1.72, 0.034, 0.008, 2, materials.frameMid, 'RearPowerDoor');
  rearRightDoor.position.set(0.845, 1.02, -halfD + 0.022);
  shellGroup.add(rearRightDoor);

  // Mark all outer cladding meshes as cutawayShell
  shellGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData.cutawayShell = true;
      c.userData.cutawayOpacity = 0.14;
    }
  });
  group.add(shellGroup);

  // ---------------------------------------------------------------------------
  // 4. Twin Heavy Insulated Thermal Chamber Doors (Hinged for Cutaway Swing!)
  //    Chamber opening: X ∈ [-1.02, +0.56], Y ∈ [0.20, 1.88], Z = +0.86
  // ---------------------------------------------------------------------------
  const doorH = 1.66;
  const doorW = 0.775;
  const doorY = 1.04;
  const doorZ = halfD - 0.032;

  const doorPivots = [];

  function buildChamberDoor(side) {
    // side = -1 (Left door hinged at X = -1.01), +1 (Right door hinged at X = +0.55)
    const hingeX = side === -1 ? -1.01 : 0.55;
    const dir = side === -1 ? 1 : -1; // direction from hinge toward door center

    const pivot = new THREE.Group();
    pivot.name = side === -1 ? 'dm1600-door-left-pivot' : 'dm1600-door-right-pivot';
    pivot.position.set(hingeX, doorY, doorZ);

    const cx = dir * (doorW * 0.5);

    // Insulated door perimeter frame (4 thick rails framing a large tempered viewing window!)
    const thick = 0.068;
    const stileW = 0.115;
    const topRailH = 0.16;
    const botRailH = 0.24;

    const topRail = makeRoundedBox(doorW, topRailH, thick, 0.01, 2, materials.enamelWhite);
    topRail.position.set(cx, doorH * 0.5 - topRailH * 0.5, 0);
    pivot.add(topRail);

    const botRail = makeRoundedBox(doorW, botRailH, thick, 0.01, 2, materials.enamelWhite);
    botRail.position.set(cx, -doorH * 0.5 + botRailH * 0.5, 0);
    pivot.add(botRail);

    const midH = doorH - topRailH - botRailH;
    const midY = (botRailH - topRailH) * 0.5;

    const outerStile = makeRoundedBox(stileW, midH, thick, 0.008, 2, materials.enamelWhite);
    outerStile.position.set(dir * (stileW * 0.5), midY, 0);
    pivot.add(outerStile);

    const innerStile = makeRoundedBox(stileW, midH, thick, 0.008, 2, materials.enamelWhite);
    innerStile.position.set(dir * (doorW - stileW * 0.5), midY, 0);
    pivot.add(innerStile);

    // Black silicone high-temp thermal perimeter gasket on back face of door
    const gasketTop = makeBox(doorW - 0.04, 0.022, 0.014, materials.rubberDark);
    gasketTop.position.set(cx, doorH * 0.5 - 0.022, -thick * 0.5 - 0.005);
    pivot.add(gasketTop);

    const gasketBot = makeBox(doorW - 0.04, 0.022, 0.014, materials.rubberDark);
    gasketBot.position.set(cx, -doorH * 0.5 + 0.022, -thick * 0.5 - 0.005);
    pivot.add(gasketBot);

    // Dark anodized bezel around multi-pane tempered thermal glass window
    const winW = doorW - stileW * 2;
    const winH = midH;
    const bezelT = 0.022;
    const bezTop = makeBox(winW + 0.016, bezelT, thick + 0.008, materials.frameDark);
    bezTop.position.set(cx, midY + winH * 0.5, 0);
    pivot.add(bezTop);

    const bezBot = makeBox(winW + 0.016, bezelT, thick + 0.008, materials.frameDark);
    bezBot.position.set(cx, midY - winH * 0.5, 0);
    pivot.add(bezBot);

    // Tempered multi-pane viewing glass (crystal clear enough to see glowing BIBs in normal view!)
    const glassPane = makeBox(winW - 0.01, winH - 0.01, 0.018, materials.glassTinted, 'TemperedDoorGlass');
    glassPane.position.set(cx, midY, 0.004);
    glassPane.castShadow = false;
    pivot.add(glassPane);

    // Heavy-duty stainless compression latch handle near center seam
    const latchX = dir * (doorW - 0.055);
    const latchBase = makeRoundedBox(0.052, 0.22, 0.028, 0.006, 2, materials.frameDark);
    latchBase.position.set(latchX, 0.02, thick * 0.5 + 0.014);
    pivot.add(latchBase);

    const latchLever = makeRoundedBox(0.024, 0.26, 0.026, 0.006, 2, materials.brushedSteel);
    latchLever.position.set(latchX, 0.02, thick * 0.5 + 0.046);
    pivot.add(latchLever);

    for (const sy of [-0.085, 0.085]) {
      const stand = makeBox(0.020, 0.022, 0.032, materials.anodizedSilver);
      stand.position.set(latchX, 0.02 + sy, thick * 0.5 + 0.028);
      pivot.add(stand);
    }

    // 3 Heavy machined stainless barrel hinges on outer edge
    for (const hy of [-0.60, 0.0, 0.60]) {
      const hinge = makeCylinder(0.016, 0.016, 0.078, 12, materials.brushedSteel);
      hinge.position.set(0, hy, thick * 0.5 + 0.006);
      pivot.add(hinge);
    }

    // High-temperature yellow caution badge on lower rail
    const warnBadge = makeBox(0.18, 0.038, 0.008, materials.safetyYellow);
    warnBadge.position.set(cx, -doorH * 0.5 + 0.12, thick * 0.5 + 0.004);
    pivot.add(warnBadge);

    // Thermal safety interlock sensor block on top inner corner
    const interlock = makeBox(0.048, 0.028, 0.030, materials.safetyYellow);
    interlock.position.set(latchX, doorH * 0.5 - 0.032, thick * 0.5 + 0.006);
    pivot.add(interlock);

    // Tag all door meshes as cutawayShell so they fade gracefully in cutaway mode
    pivot.traverse((c) => {
      if (c.isMesh) {
        c.userData.cutawayShell = true;
        c.userData.cutawayOpacity = c.name === 'TemperedDoorGlass' ? 0.08 : 0.14;
      }
    });

    group.add(pivot);
    doorPivots.push({ pivot, side });
  }

  buildChamberDoor(-1);
  buildChamberDoor(1);

  tagModule(group, 'dm1600-enclosure', 'dm1600ch', {
    explodedOffset: [0, 0.28, 0.48],
  });

  let doorOpenBlend = 0;

  return {
    id: 'dm1600-enclosure',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0, 0.28, 0.48],
    cutawayShell: true,
    update(simState, dt, viewMode) {
      const isCutaway = viewMode === 'cutaway' || simState?.viewMode === 'cutaway';
      const isLoading =
        simState?.burnIn?.phase === 'LOAD' || simState?.burnIn?.phase === 'UNLOAD';
      const targetOpen = isCutaway ? 1.0 : isLoading ? 0.52 : 0.0;
      const lerpAlpha = Math.min(1, (dt || 0.016) * 4.5);
      doorOpenBlend = THREE.MathUtils.lerp(doorOpenBlend, targetOpen, lerpAlpha);

      const maxAngle = 0.88; // ~50 deg outward swing
      for (const { pivot, side } of doorPivots) {
        // Left door (side=-1) swings outward via negative Y rotation; Right door via positive Y
        pivot.rotation.y = side * doorOpenBlend * maxAngle;
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
