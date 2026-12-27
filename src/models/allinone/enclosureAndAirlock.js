import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  makePipe,
  tagModule,
  createStatusTower,
} from '../shared/geometryUtils.js';
import {
  createLabelTexture,
  createHMITexture,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();

/**
 * Module 1: `trinity-enclosure`
 * Project TRINITY-X1 (3-in-1 Modular All-in-One) / HYBRID-HTV (2-in-1 Handler+AVI)
 * Dual-Frame Decoupled Cleanroom Enclosure (`4.40m W × 2.25m H × 1.85m D`, floor y=0, front +Z).
 *
 * Key Architectural Craft:
 * - Left Thermal/Press Structural Frame: X ∈ [-2.20, +0.46]
 * - Visible Physical Decoupling Seismic Air-Gap: X ∈ [+0.46, +0.84] (Zone C Airlock sits inside)
 * - Right Independent Isolated Optical Canopy: X ∈ [+0.84, +2.20] (interior X ∈ [+0.86,+2.12],
 *   Y ∈ [0.00, 2.04], Z ∈ [-0.78, +0.78] left 100% open for `@avi-3d`'s granite base & optics!)
 * - Split hinged cutaway safety doors + dynamic TRINITY-X1 / HYBRID-HTV nameplate + central live HMI + 4-tier tower.
 */
export function buildTrinityEnclosure(materials) {
  const group = new THREE.Group();
  group.name = 'trinity-enclosure';

  const ownedTextures = [];
  const ownedMaterials = [];

  const H = 2.25;
  const D = 1.85;
  const halfD = D * 0.5; // 0.925

  const trinityVioletMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: new THREE.Color(0x4f46e5),
    emissiveIntensity: 0.45,
    metalness: 0.32,
    roughness: 0.28,
  });
  ownedMaterials.push(trinityVioletMat);

  // ---------------------------------------------------------------------------
  // 1. LEFT STRUCTURAL FRAME (Thermal Burn-In + 512P Press Chassis: X ∈ [-2.20, +0.46])
  // ---------------------------------------------------------------------------
  const leftBaseGroup = new THREE.Group();
  leftBaseGroup.name = 'trinity-left-frame';

  // Left heavy welded steel plinth (X: -2.18 .. +0.44, W = 2.62, cx = -0.87)
  const leftPlinth = makeRoundedBox(2.62, 0.095, D - 0.08, 0.012, 2, materials.frameDark, 'LeftThermalPlinth');
  leftPlinth.position.set(-0.87, 0.088, 0);
  leftBaseGroup.add(leftPlinth);

  // Stainless front kickplate on left frame
  const leftKick = makeBox(2.56, 0.042, 0.016, materials.brushedSteel);
  leftKick.position.set(-0.87, 0.072, halfD - 0.032);
  leftBaseGroup.add(leftKick);

  // 6 Heavy leveling feet on Left Frame resting flush at Y = 0.000
  const leftFeet = [
    [-2.08, 0.78], [-0.85, 0.78], [0.36, 0.78],
    [-2.08, -0.78], [-0.85, -0.78], [0.36, -0.78],
  ];
  for (const [fx, fz] of leftFeet) {
    const pad = makeCylinder(0.050, 0.056, 0.018, 16, materials.rubberDark);
    pad.position.set(fx, 0.009, fz);
    leftBaseGroup.add(pad);

    const collar = makeCylinder(0.040, 0.044, 0.014, 14, materials.brushedSteel);
    collar.position.set(fx, 0.025, fz);
    leftBaseGroup.add(collar);

    const stem = makeCylinder(0.015, 0.015, 0.022, 12, materials.anodizedSilver);
    stem.position.set(fx, 0.040, fz);
    leftBaseGroup.add(stem);
  }

  // Left frame structural corner columns (X = -2.16, -0.85, +0.42)
  const leftCols = [
    [-2.16, halfD - 0.042], [-2.16, -halfD + 0.042],
    [-0.85, halfD - 0.042], [-0.85, -halfD + 0.042],
    [0.42, halfD - 0.042], [0.42, -halfD + 0.042],
  ];
  for (const [cx, cz] of leftCols) {
    const col = makeRoundedBox(0.068, H - 0.16, 0.068, 0.008, 2, materials.frameDark);
    col.position.set(cx, 0.14 + (H - 0.16) * 0.5, cz);
    leftBaseGroup.add(col);
  }

  // Left upper crown canopy (X: -2.20 .. +0.46, W = 2.66, cx = -0.87, Y: 2.06 .. 2.25)
  const leftCrown = makeRoundedBox(2.66, 0.19, D - 0.02, 0.014, 3, materials.enamelWhite, 'LeftCrownCanopy');
  leftCrown.position.set(-0.87, H - 0.095, 0);
  leftCrown.userData.cutawayShell = true;
  leftCrown.userData.cutawayOpacity = 0.14;
  leftBaseGroup.add(leftCrown);

  // Signature Left Crown Accent Bands (Amber/Orange over Zone A, Electric Blue over Zone B)
  const zoneABand = makeBox(1.33, 0.028, 0.018, materials.accentCrimson);
  zoneABand.position.set(-1.535, H - 0.18, halfD - 0.002);
  zoneABand.userData.cutawayShell = true;
  zoneABand.userData.cutawayOpacity = 0.28;
  leftBaseGroup.add(zoneABand);

  const zoneBBand = makeBox(1.33, 0.028, 0.018, materials.accentNavy);
  zoneBBand.position.set(-0.205, H - 0.18, halfD - 0.002);
  zoneBBand.userData.cutawayShell = true;
  zoneBBand.userData.cutawayOpacity = 0.28;
  leftBaseGroup.add(zoneBBand);

  const topVioletAccent = makeBox(2.66, 0.018, 0.018, trinityVioletMat);
  topVioletAccent.position.set(-0.87, H - 0.016, halfD - 0.002);
  topVioletAccent.userData.cutawayShell = true;
  topVioletAccent.userData.cutawayOpacity = 0.30;
  leftBaseGroup.add(topVioletAccent);

  // Dual Nameplate Textures (swaps cleanly between TRINITY-X1 3-in-1 and HYBRID-HTV 2-in-1!)
  const trinityTex = createLabelTexture({
    brand: 'PROJECT TRINITY-X1',
    model: '3-IN-1 ALL-IN-ONE',
    subtitle: 'BURN-IN · 512P ATE FT · ISOLATED 6-SIDE AVI',
    accent: '#818cf8',
    bg: '#0c1528',
    width: 1024,
    height: 196,
  });
  const hybridTex = createLabelTexture({
    brand: 'PROJECT HYBRID-HTV',
    model: '2-IN-1 HANDLER + AVI',
    subtitle: 'OHT BI-FARM PORT · 512P FT · ISOLATED 6-SIDE AVI',
    accent: '#14b8a6',
    bg: '#0b1e2e',
    width: 1024,
    height: 196,
  });
  ownedTextures.push(trinityTex, hybridTex);

  const mainPlateMat = new THREE.MeshStandardMaterial({
    map: trinityTex,
    roughness: 0.26,
    metalness: 0.18,
  });
  ownedMaterials.push(mainPlateMat);

  const plateBack = makeRoundedBox(1.76, 0.145, 0.018, 0.005, 2, materials.frameDark);
  plateBack.position.set(-0.87, H - 0.098, halfD + 0.002);
  plateBack.userData.cutawayShell = true;
  plateBack.userData.cutawayOpacity = 0.30;
  leftBaseGroup.add(plateBack);

  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.132), mainPlateMat);
  plateFace.position.set(-0.87, H - 0.098, halfD + 0.013);
  plateFace.userData.cutawayShell = true;
  plateFace.userData.cutawayOpacity = 0.35;
  leftBaseGroup.add(plateFace);

  group.add(leftBaseGroup);

  // ---------------------------------------------------------------------------
  // 2. RIGHT DECOUPLED OPTICAL CANOPY FRAME (X ∈ [+0.84, +2.20], interior open for @avi-3d!)
  //    Physically separated from Left Frame across Zone C (X: +0.46 .. +0.84)
  // ---------------------------------------------------------------------------
  const rightFrameGroup = new THREE.Group();
  rightFrameGroup.name = 'trinity-right-optical-frame';

  // 4 Independent outer corner columns + outer perimeter feet (leaving X ∈ [+0.86, +2.12] open at floor!)
  const rightCols = [
    [0.86, halfD - 0.036], [0.86, -halfD + 0.036],
    [2.17, halfD - 0.036], [2.17, -halfD + 0.036],
  ];
  for (const [cx, cz] of rightCols) {
    // Independent leveling foot pad at Y = 0.000
    const pad = makeCylinder(0.038, 0.044, 0.016, 14, materials.rubberDark);
    pad.position.set(cx, 0.008, cz);
    rightFrameGroup.add(pad);

    const col = makeRoundedBox(0.056, H - 0.04, 0.056, 0.008, 2, materials.anodizedSilver);
    col.position.set(cx, 0.016 + (H - 0.04) * 0.5, cz);
    rightFrameGroup.add(col);
  }

  // Right independent cleanroom FFU canopy hood (X: +0.84 .. +2.20, W = 1.36, cx = +1.52, Y: 2.06 .. 2.25)
  const rightCrown = makeRoundedBox(1.36, 0.19, D - 0.02, 0.014, 3, materials.enamelWhite, 'RightOpticalCrown');
  rightCrown.position.set(1.52, H - 0.095, 0);
  rightCrown.userData.cutawayShell = true;
  rightCrown.userData.cutawayOpacity = 0.14;
  rightFrameGroup.add(rightCrown);

  // Cleanroom cyan optical-zone stripe on right crown
  const aviCyanBand = makeBox(1.36, 0.028, 0.018, materials.accentTeal);
  aviCyanBand.position.set(1.52, H - 0.18, halfD - 0.002);
  aviCyanBand.userData.cutawayShell = true;
  aviCyanBand.userData.cutawayOpacity = 0.28;
  rightFrameGroup.add(aviCyanBand);

  // Overhead ULPA FFU blower dome atop right optical hood
  const ffuHood = makeRoundedBox(0.92, 0.075, 1.05, 0.012, 2, materials.anodizedSilver, 'OpticalFFU');
  ffuHood.position.set(1.52, H + 0.036, 0);
  ffuHood.userData.cutawayShell = true;
  ffuHood.userData.cutawayOpacity = 0.16;
  rightFrameGroup.add(ffuHood);

  // Crisp Right Optical Bay Nameplate
  const aviBadgeTex = createLabelTexture({
    brand: 'ISOLATED AVI BAY',
    model: 'HEXA 6-SIDE · ≤1μm',
    subtitle: 'GRANITE AIR-SPRING BED',
    accent: '#22d3ee',
    bg: '#081b2c',
    width: 768,
    height: 168,
  });
  ownedTextures.push(aviBadgeTex);
  const aviBadgeMat = new THREE.MeshStandardMaterial({
    map: aviBadgeTex,
    roughness: 0.25,
    metalness: 0.18,
  });
  ownedMaterials.push(aviBadgeMat);

  const aviPlateBack = makeRoundedBox(1.12, 0.135, 0.018, 0.004, 2, materials.frameDark);
  aviPlateBack.position.set(1.52, H - 0.098, halfD + 0.002);
  aviPlateBack.userData.cutawayShell = true;
  aviPlateBack.userData.cutawayOpacity = 0.30;
  rightFrameGroup.add(aviPlateBack);

  const aviPlateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.122), aviBadgeMat);
  aviPlateFace.position.set(1.52, H - 0.098, halfD + 0.013);
  aviPlateFace.userData.cutawayShell = true;
  aviPlateFace.userData.cutawayOpacity = 0.35;
  rightFrameGroup.add(aviPlateFace);

  group.add(rightFrameGroup);

  // ---------------------------------------------------------------------------
  // 3. OUTER CLADDING PANELS (Cutaway Shell)
  // ---------------------------------------------------------------------------
  const shellGroup = new THREE.Group();
  shellGroup.name = 'trinity-shell-panels';

  // Left outer wall (X = -2.18)
  const leftSidePanel = makeRoundedBox(0.038, 1.88, D - 0.14, 0.008, 2, materials.enamelWhite);
  leftSidePanel.position.set(-2.18, 1.09, 0);
  shellGroup.add(leftSidePanel);

  // Rear cladding panels (Left Thermal/Test bay + Right Optical bay, leaving Zone C gap visible!)
  const rearLeftPanel = makeRoundedBox(2.56, 1.88, 0.034, 0.008, 2, materials.frameMid);
  rearLeftPanel.position.set(-0.87, 1.09, -halfD + 0.022);
  shellGroup.add(rearLeftPanel);

  const rearRightPanel = makeRoundedBox(1.26, 1.88, 0.034, 0.008, 2, materials.frameMid);
  rearRightPanel.position.set(1.52, 1.09, -halfD + 0.022);
  shellGroup.add(rearRightPanel);

  // Right outer panoramic tinted window wall (X = +2.18)
  const rightSideFrameBot = makeRoundedBox(0.034, 0.72, D - 0.14, 0.006, 2, materials.enamelWhite);
  rightSideFrameBot.position.set(2.18, 0.42, 0);
  shellGroup.add(rightSideFrameBot);

  const rightSideGlass = makeBox(0.014, 1.14, D - 0.22, materials.glassTinted, 'RightAviSideGlass');
  rightSideGlass.position.set(2.18, 1.42, 0);
  rightSideGlass.castShadow = false;
  shellGroup.add(rightSideGlass);

  shellGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData.cutawayShell = true;
      c.userData.cutawayOpacity = c.name.includes('Glass') ? 0.07 : 0.14;
    }
  });
  group.add(shellGroup);

  // ---------------------------------------------------------------------------
  // 4. SPLIT HINGED FRONT SAFETY DOORS (Zone A, Zone B, Zone D)
  // ---------------------------------------------------------------------------
  const doorPivots = [];

  function addFrontDoor({ name, hingeX, width, dir, side, yCenter, height, accentMat, zoneTag }) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(hingeX, yCenter, halfD - 0.026);

    const cx = dir * (width * 0.5);
    const thick = 0.042;
    const frameW = 0.068;

    const topBar = makeRoundedBox(width, 0.11, thick, 0.008, 2, materials.enamelWhite);
    topBar.position.set(cx, height * 0.5 - 0.055, 0);
    pivot.add(topBar);

    const botBar = makeRoundedBox(width, 0.20, thick, 0.008, 2, materials.enamelWhite);
    botBar.position.set(cx, -height * 0.5 + 0.10, 0);
    pivot.add(botBar);

    const sideH = height - 0.31;
    const midY = 0.045;
    const outBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    outBar.position.set(dir * (frameW * 0.5), midY, 0);
    pivot.add(outBar);

    const inBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    inBar.position.set(dir * (width - frameW * 0.5), midY, 0);
    pivot.add(inBar);

    const glass = makeBox(width - frameW * 2 - 0.008, sideH - 0.008, 0.014, materials.glassTinted, 'SafetyDoorGlass');
    glass.position.set(cx, midY, 0.004);
    glass.castShadow = false;
    pivot.add(glass);

    // Accent strip + stainless handle
    const strip = makeBox(width - 0.14, 0.020, 0.008, accentMat);
    strip.position.set(cx, height * 0.5 - 0.055, thick * 0.5 + 0.004);
    pivot.add(strip);

    const handle = makeRoundedBox(0.020, 0.22, 0.026, 0.004, 2, materials.brushedSteel);
    handle.position.set(dir * (width - 0.045), 0.0, thick * 0.5 + 0.026);
    pivot.add(handle);

    pivot.traverse((c) => {
      if (c.isMesh) {
        c.userData.cutawayShell = true;
        c.userData.cutawayOpacity = c.name === 'SafetyDoorGlass' ? 0.06 : 0.14;
      }
    });

    group.add(pivot);
    doorPivots.push({ pivot, side, zoneTag });
  }

  // Zone A Front Thermal Door (X: -2.12 .. -0.88, W = 1.24)
  addFrontDoor({
    name: 'trinity-door-zone-a',
    hingeX: -2.12,
    width: 1.24,
    dir: 1,
    side: -1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentCrimson,
    zoneTag: 'A',
  });

  // Zone B Front 512P Test Core Door (X: -0.81 .. +0.39, W = 1.20)
  addFrontDoor({
    name: 'trinity-door-zone-b',
    hingeX: -0.81,
    width: 1.20,
    dir: 1,
    side: -1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentNavy,
    zoneTag: 'B',
  });

  // Zone D Front Panoramic Isolated AVI Bay Door (X: +0.89 .. +2.14, W = 1.25)
  addFrontDoor({
    name: 'trinity-door-zone-d',
    hingeX: 2.14,
    width: 1.25,
    dir: -1,
    side: 1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentTeal,
    zoneTag: 'D',
  });

  // ---------------------------------------------------------------------------
  // 5. CENTRAL CLEANROOM HMI CONSOLE, EMO & 4-TIER SIGNAL TOWER
  // ---------------------------------------------------------------------------
  const hmiArm = makePipe(
    [
      [0.42, 1.44, halfD - 0.03],
      [0.42, 1.44, halfD + 0.14],
      [0.34, 1.44, halfD + 0.22],
    ],
    0.020,
    materials.anodizedSilver,
    12
  );
  group.add(hmiArm);

  const hmiPivot = new THREE.Group();
  hmiPivot.position.set(0.28, 1.44, halfD + 0.24);
  hmiPivot.rotation.y = 0.16;

  const hmiBezel = makeRoundedBox(0.46, 0.34, 0.040, 0.010, 2, materials.frameDark, 'TrinityHMIBezel');
  hmiPivot.add(hmiBezel);

  const hmiTex = createHMITexture({
    title: 'TRINITY-X1 STUDIO',
    subtitle: '3-IN-1 INTEGRATED FEASIBILITY MONITOR',
    accent: '#818cf8',
    mode: 'burnin',
    tempC: 125,
    slotsActive: 48,
    phase: '3-IN-1',
  });
  ownedTextures.push(hmiTex);
  const hmiMat = new THREE.MeshStandardMaterial({
    map: hmiTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hmiTex,
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });
  ownedMaterials.push(hmiMat);

  const hmiScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.28), hmiMat);
  hmiScreen.position.z = 0.022;
  hmiPivot.add(hmiScreen);

  // Lower EMO & Mode Control Bar
  const emoPod = makeRoundedBox(0.42, 0.075, 0.062, 0.008, 2, materials.frameMid);
  emoPod.position.set(0, -0.215, 0.010);
  hmiPivot.add(emoPod);

  const emoCollar = makeCylinder(0.024, 0.026, 0.014, 16, materials.safetyYellow);
  emoCollar.rotation.x = Math.PI / 2;
  emoCollar.position.set(0.14, -0.215, 0.048);
  hmiPivot.add(emoCollar);

  const emoCap = makeCylinder(0.020, 0.017, 0.020, 16, materials.accentCrimson);
  emoCap.rotation.x = Math.PI / 2;
  emoCap.position.set(0.14, -0.215, 0.062);
  hmiPivot.add(emoCap);

  group.add(hmiPivot);

  // 4-Tier Cleanroom Status Signal Tower on Left Crown Right Corner (Y = 2.25)
  const statusTower = createStatusTower(materials);
  statusTower.group.position.set(0.32, H, halfD - 0.16);
  group.add(statusTower.group);

  tagModule(group, 'trinity-enclosure', 'allinone', {
    explodedOffset: [0, 0.34, 0.52],
  });

  let doorBlend = 0;
  let elapsed = 0;
  let lastRedraw = -1;
  let lastArch = 'trinity';

  return {
    id: 'trinity-enclosure',
    equipmentId: 'allinone',
    object3D: group,
    explodedOffset: [0, 0.34, 0.52],
    cutawayShell: true,
    update(simState, dt, viewMode) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const aio = simState?.allinone || {};
      const archMode = aio.archMode || 'trinity';
      const isHybrid = archMode === 'hybrid' || archMode === 'linked';
      const isCutaway = viewMode === 'cutaway' || simState?.viewMode === 'cutaway';

      // Swap nameplate cleanly between TRINITY-X1 and HYBRID-HTV
      if (archMode !== lastArch) {
        lastArch = archMode;
        mainPlateMat.map = isHybrid ? hybridTex : trinityTex;
        mainPlateMat.needsUpdate = true;
      }

      // Smooth door swing in cutaway; also hide/open Zone A door in hybrid OHT port mode!
      const targetBlend = isCutaway ? 1.0 : 0.0;
      doorBlend = THREE.MathUtils.lerp(doorBlend, targetBlend, Math.min(1, safeDt * 5.0));

      for (const dp of doorPivots) {
        if (dp.zoneTag === 'A' && isHybrid) {
          dp.pivot.visible = false; // Open cleanroom OHT/AGV docking bay!
        } else {
          dp.pivot.visible = true;
          dp.pivot.rotation.y = dp.side * doorBlend * 0.86;
        }
      }

      // Signal tower reflects live feasibility / optical drift health
      const driftFail = (aio.opticalDriftUm ?? 0.8) > 2.0;
      if (driftFail) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.0);
        statusTower.setLights({ red: 1.3 + pulse * 0.8, amber: 0.9, green: 0.15, blue: 0.25 });
      } else {
        statusTower.update(simState, elapsed);
      }

      // Redraw central HMI canvas at ~2 Hz
      if (elapsed - lastRedraw >= 0.5 || lastRedraw < 0) {
        lastRedraw = elapsed;
        hmiTex.update({
          title: isHybrid ? 'HYBRID-HTV 2-IN-1' : 'TRINITY-X1 3-IN-1',
          subtitle: `OEE ${Math.round(aio.systemOeePct ?? 72)}% · DRIFT ${(aio.opticalDriftUm ?? 0.8).toFixed(1)}μm · SCORE ${Math.round(aio.feasibilityScore ?? 78)}`,
          accent: driftFail ? '#ef4444' : isHybrid ? '#14b8a6' : '#818cf8',
          tempC: simState?.burnIn?.currentTempC ?? 125,
          slotsActive: Math.round((aio.burnInCapacityDuts ?? 6144) / 128),
          phase: driftFail ? 'DRIFT ERR' : isHybrid ? 'HYBRID' : '3-IN-1',
          yieldPct: aio.systemOeePct ?? 78.4,
        });
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
      if (statusTower.tiers) {
        for (const m of Object.values(statusTower.tiers)) m.dispose?.();
      }
    },
  };
}

/**
 * Module 4: `trinity-airlock`
 * Zone C Thermal Air-Curtain & Elastomer/Pneumatic Vibration-Isolation Airlock Bridge
 * Bounds: X ∈ [+0.45, +0.85] (center X = +0.65), Y ∈ [0.00, 2.22], Z ∈ [-0.82, +0.82]
 *
 * Keeps pass-through tunnel centered at Y = 0.92, Z = 0.00 (`Y ∈ [0.84, 1.06], Z ∈ [-0.26, +0.26]`)
 * 100% open for `@avi-3d`'s `unifiedCarrierFlow.js`!
 *
 * Interactive 3D Physics Visualization:
 * - `useAirlockIsolation === true`: Cyan laminar air-curtain veils + emerald vibration damping barrier rings (0.8 μm PASS)
 * - `useAirlockIsolation === false`: Air curtains shut off; amber/red thermal bleed & red press shock waves penetrate into Zone D (9.4 μm FAIL!)
 */
export function buildTrinityAirlock(materials) {
  const group = new THREE.Group();
  group.name = 'trinity-airlock';

  const ownedMaterials = [];
  const cx = 0.65;

  // ---------------------------------------------------------------------------
  // 1. Floor Seismic Decoupling Strip & Elastomer Pad Base (Flush at Y = 0.000!)
  // ---------------------------------------------------------------------------
  const floorStrip = makeBox(0.36, 0.012, 1.64, materials.rubberDark, 'SeismicGapPad');
  floorStrip.position.set(cx, 0.006, 0);
  group.add(floorStrip);

  for (const sx of [-0.16, 0.16]) {
    const hazardLine = makeBox(0.024, 0.014, 1.62, materials.safetyYellow);
    hazardLine.position.set(cx + sx, 0.007, 0);
    group.add(hazardLine);
  }

  // ---------------------------------------------------------------------------
  // 2. Twin Vertical Stainless Dry-Air / N2 Air-Curtain Knife Plenums
  //    Positioned outside the Z ∈ [-0.26, +0.26] tunnel or framing above/below Y ∈ [0.84, 1.06]
  // ---------------------------------------------------------------------------
  for (const sx of [-0.15, 0.15]) {
    const px = cx + sx;
    // Lower plenum box below carrier tunnel (Y: 0.02 .. 0.80)
    const lowerPlenum = makeRoundedBox(0.072, 0.78, 0.92, 0.008, 2, materials.brushedSteel, 'AirCurtainLowerPlenum');
    lowerPlenum.position.set(px, 0.41, 0);
    group.add(lowerPlenum);

    // Upper plenum box above carrier tunnel (Y: 1.12 .. 2.02)
    const upperPlenum = makeRoundedBox(0.072, 0.90, 0.92, 0.008, 2, materials.brushedSteel, 'AirCurtainUpperPlenum');
    upperPlenum.position.set(px, 1.57, 0);
    group.add(upperPlenum);

    // Front & Rear stainless side cheeks flanking the Z ∈ [-0.26, +0.26] carrier slot
    for (const sz of [-0.36, 0.36]) {
      const cheek = makeBox(0.068, 0.34, 0.18, materials.anodizedSilver);
      cheek.position.set(px, 0.96, sz);
      group.add(cheek);
    }

    // Air-knife brass nozzle slot bar just above carrier tunnel (Y = 1.10)
    const nozzleBar = makeBox(0.044, 0.024, 0.56, materials.goldPad);
    nozzleBar.position.set(px, 1.105, 0);
    group.add(nozzleBar);
  }

  // Overhead Heat-Dump Exhaust Manifold Duct & Differential Pressure Gauge (Y: 2.02 .. 2.22)
  const topDuct = makeRoundedBox(0.36, 0.14, 0.76, 0.012, 2, materials.frameDark, 'AirlockExhaustPlenum');
  topDuct.position.set(cx, 2.08, 0);
  group.add(topDuct);

  const exhaustPipe = makeCylinder(0.085, 0.095, 0.18, 18, materials.brushedSteel);
  exhaustPipe.position.set(cx, 2.18, -0.18);
  group.add(exhaustPipe);

  // Status LED indicator bar across front face of Airlock top duct
  const statusLedMat = createLedMaterial(0x22d3ee, 1.5);
  ownedMaterials.push(statusLedMat);
  const statusLedBar = makeBox(0.28, 0.024, 0.016, statusLedMat);
  statusLedBar.position.set(cx, 2.08, 0.388);
  group.add(statusLedBar);

  // ---------------------------------------------------------------------------
  // 3. Flexible Corrugated Elastomer Vibration-Isolation Bellows Tunnel
  //    Hollow rectangular frame around Y ∈ [0.83, 1.07], Z ∈ [-0.27, +0.27] -> ZERO collision!
  // ---------------------------------------------------------------------------
  const bellowsGroup = new THREE.Group();
  bellowsGroup.name = 'airlock-elastomer-bellows';

  const ribXs = [0.54, 0.595, 0.65, 0.705, 0.76];
  for (const rx of ribXs) {
    // Top & bottom elastomer ribs
    const topRib = makeRoundedBox(0.032, 0.032, 0.60, 0.008, 2, materials.rubberDark);
    topRib.position.set(rx, 1.09, 0);
    bellowsGroup.add(topRib);

    const botRib = makeRoundedBox(0.032, 0.032, 0.60, 0.008, 2, materials.rubberDark);
    botRib.position.set(rx, 0.81, 0);
    bellowsGroup.add(botRib);

    // Front & rear side ribs (outside Z = ±0.27)
    for (const sz of [-0.285, 0.285]) {
      const sideRib = makeRoundedBox(0.032, 0.28, 0.032, 0.008, 2, materials.rubberDark);
      sideRib.position.set(rx, 0.95, sz);
      bellowsGroup.add(sideRib);
    }
  }
  group.add(bellowsGroup);

  // 4 Pneumatic Viscous Isolation Dampers bridging upper/lower corners
  const damperCollarMat = createLedMaterial(0x22c55e, 1.35);
  ownedMaterials.push(damperCollarMat);

  for (const dy of [0.36, 1.66]) {
    for (const dz of [-0.52, 0.52]) {
      const cyl = makeCylinder(0.026, 0.026, 0.24, 14, materials.frameDark);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(cx, dy, dz);
      group.add(cyl);

      const rod = makeCylinder(0.012, 0.012, 0.38, 12, materials.brushedSteel);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, dy, dz);
      group.add(rod);

      const collar = makeCylinder(0.030, 0.030, 0.024, 14, damperCollarMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.set(cx, dy, dz);
      group.add(collar);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Interactive 3D Physics Visualization Layer (`showIsolationViz` & `useAirlockIsolation`)
  // ---------------------------------------------------------------------------
  // 4A. Active Isolation Mode: Cyan Laminar Air-Curtain Veils + Descending Dry-Air Stream
  const activeIsoGroup = new THREE.Group();
  activeIsoGroup.name = 'airlock-active-isolation-viz';

  const veilMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(veilMat);

  for (const vx of [0.54, 0.76]) {
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.80), veilMat);
    veil.rotation.y = Math.PI / 2;
    veil.position.set(vx, 1.02, 0);
    activeIsoGroup.add(veil);
  }

  // InstancedMesh descending laminar dry-air curtain droplets (initialized inside Y ∈ [0.14, 1.90]!)
  const dropCount = 48;
  const dropGeo = new THREE.CapsuleGeometry(0.006, 0.042, 4, 6);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(dropMat);

  const curtainDrops = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  curtainDrops.castShadow = false;
  const dropData = [];
  for (let i = 0; i < dropCount; i++) {
    const sideIdx = i % 2;
    const vx = sideIdx === 0 ? 0.54 : 0.76;
    const zPos = THREE.MathUtils.lerp(-0.26, 0.26, ((i * 37 + 11) % 47) / 47);
    const phase = (i / dropCount);
    const yPos = 1.90 - phase * 1.76;
    dropData.push({ vx, zPos, phase, speed: 0.65 + (i % 5) * 0.08 });

    _dummy.position.set(vx, yPos, zPos);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0.85, 0.85, 0.85);
    _dummy.updateMatrix();
    curtainDrops.setMatrixAt(i, _dummy.matrix);
  }
  curtainDrops.instanceMatrix.needsUpdate = true;
  curtainDrops.computeBoundingBox();
  curtainDrops.computeBoundingSphere();
  activeIsoGroup.add(curtainDrops);

  // Emerald Vibration-Damping Shield Rings around the airlock center
  const shieldRingMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(shieldRingMat);
  const shieldRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.31, 28), shieldRingMat);
  shieldRing.rotation.y = Math.PI / 2;
  shieldRing.position.set(cx, 0.95, 0);
  activeIsoGroup.add(shieldRing);

  group.add(activeIsoGroup);

  // 4B. Disabled Isolation Mode: Red/Orange Thermal Bleed + Mechanical Shock Waves Crossing to Zone D!
  const breachGroup = new THREE.Group();
  breachGroup.name = 'airlock-breach-warning-viz';
  breachGroup.visible = false;

  const breachMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(breachMat);

  const shockRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 24), breachMat);
    r.rotation.y = Math.PI / 2;
    r.position.set(0.48 + i * 0.16, 0.95, 0);
    breachGroup.add(r);
    shockRings.push({ mesh: r, phase: i / 3 });
  }
  group.add(breachGroup);

  tagModule(group, 'trinity-airlock', 'allinone', {
    explodedOffset: [0, 0.46, 0.12],
  });

  let elapsed = 0;

  return {
    id: 'trinity-airlock',
    equipmentId: 'allinone',
    object3D: group,
    explodedOffset: [0, 0.46, 0.12],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const aio = simState?.allinone || {};
      const isolated = aio.useAirlockIsolation !== false;
      const showViz = aio.showIsolationViz !== false;
      const playing = simState?.playing !== false;

      // Update hardware status colors
      statusLedMat.emissive.setHex(isolated ? 0x22d3ee : 0xef4444);
      statusLedMat.emissiveIntensity = isolated ? 1.45 : 1.0 + 0.9 * Math.abs(Math.sin(elapsed * 8.0));
      damperCollarMat.emissive.setHex(isolated ? 0x22c55e : 0xf97316);

      // Toggle active isolation vs thermal/vibration breach visualization
      activeIsoGroup.visible = showViz && isolated;
      breachGroup.visible = showViz && !isolated;

      if (activeIsoGroup.visible) {
        veilMat.opacity = 0.16 + 0.09 * Math.sin(elapsed * 3.8);
        shieldRingMat.opacity = 0.28 + 0.22 * Math.sin(elapsed * 4.5);
        const s = 0.96 + 0.07 * Math.sin(elapsed * 4.5);
        shieldRing.scale.set(s, s, 1);

        const speedScale = playing ? 1.0 : 0.15;
        for (let i = 0; i < dropCount; i++) {
          const d = dropData[i];
          d.phase = (d.phase + safeDt * d.speed * speedScale) % 1;
          const yPos = 1.90 - d.phase * 1.76;
          const edge = Math.sin(d.phase * Math.PI);
          _dummy.position.set(d.vx, yPos, d.zPos);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(0.65 + edge * 0.4, 0.55 + edge * 0.9, 0.65 + edge * 0.4);
          _dummy.updateMatrix();
          curtainDrops.setMatrixAt(i, _dummy.matrix);
        }
        curtainDrops.instanceMatrix.needsUpdate = true;
      }

      if (breachGroup.visible) {
        breachMat.opacity = 0.26 + 0.24 * Math.abs(Math.sin(elapsed * 7.0));
        for (const sr of shockRings) {
          sr.phase = (sr.phase + safeDt * (playing ? 0.95 : 0.15)) % 1;
          sr.mesh.position.x = THREE.MathUtils.lerp(0.45, 0.96, sr.phase);
          const sc = 0.75 + sr.phase * 0.85;
          sr.mesh.scale.set(sc, sc, 1);
        }
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
