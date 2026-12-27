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
  getThermalColor,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _healthyColor = new THREE.Color(0x22c55e);
const _testPulseColor = new THREE.Color(0x38bdf8);
const _warnColor = new THREE.Color(0xf59e0b);
const _maskedColor = new THREE.Color(0xef4444);

/**
 * Canonical 512P Socket Matrix Grid Coordinates (visual 8 rows × 16 cols = 128 tiles)
 * Shared with `@avi-3d`'s Closed-Loop Telemetry Pulse Arc so every arc lands on the exact offending tile!
 */
export const HTV_SOCKET_GRID = Object.freeze({
  centerX: -1.35,
  y: 0.86,
  centerZ: 0.0,
  cols: 16,
  rows: 8,
  startX: -1.725,
  stepX: 0.050,
  startZ: -0.1925,
  stepZ: 0.055,
});

/**
 * Creates a live-updating 8×16 512P Site Health Map CanvasTexture for the
 * HYBRID-HTV Dual-Screen Closed-Loop HMI Console.
 */
function createSiteHealthMapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function draw(htvState = {}) {
    const maskedList = Array.isArray(htvState.maskedSites) ? htvState.maskedSites : [];
    const maskedSet = new Set(maskedList.map((m) => m.tileIndex));
    const pulseTile = htvState.activeFeedbackPulse?.active ? htvState.activeFeedbackPulse.tileIndex : -1;
    const saved = htvState.savedChipsTotal ?? 0;

    ctx.fillStyle = '#071120';
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = maskedSet.size > 0 ? '#991b1b' : '#0f3b6e';
    ctx.fillRect(0, 0, 512, 36);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 15px "Consolas", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`CLOSED-LOOP 512P SITE MAP · MASKED: ${maskedSet.size} · SAVED: ${saved}`, 12, 18);

    const padX = 16;
    const padY = 48;
    const cellW = (512 - padX * 2) / 16;
    const cellH = (256 - padY - 14) / 8;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 16; c++) {
        const idx = r * 16 + c;
        let fill = '#22c55e';
        if (idx === pulseTile) fill = '#f59e0b';
        else if (maskedSet.has(idx)) fill = '#ef4444';

        ctx.fillStyle = fill;
        ctx.fillRect(padX + c * cellW + 2, padY + r * cellH + 2, cellW - 4, cellH - 4);
      }
    }

    tex.needsUpdate = true;
  }

  draw();
  tex.update = draw;
  return tex;
}

// =============================================================================
// Module 1: `htv-enclosure`
// Flagship HYBRID-HTV Dual-Frame Decoupled Cleanroom Enclosure
// Envelope: 4.80m (W) × 2.25m (H) × 1.95m (D), floor y = 0, operator front +Z
//   - Left Handler + E-Fail + Airlock Frame: X ∈ [-2.40, +0.62]
//   - Visible 40mm Physical Seismic Gap:     X ∈ [+0.62, +0.66]
//   - Right Isolated Dual-Lane AVI Canopy:   X ∈ [+0.66, +2.40]
//     (interior X ∈ [+0.70, +2.32], Y ∈ [0.00, 2.04], Z ∈ [-0.84, +0.84] 100% open for @avi-3d!)
// =============================================================================
export function buildHtvEnclosure(materials) {
  const group = new THREE.Group();
  group.name = 'htv-enclosure';

  const ownedTextures = [];
  const ownedMaterials = [];

  const H = 2.25;
  const D = 1.95;
  const halfD = D * 0.5; // 0.975

  // ---------------------------------------------------------------------------
  // 1. LEFT STRUCTURAL FRAME (512P Handler + E-Fail + Airlock: X ∈ [-2.40, +0.62])
  // ---------------------------------------------------------------------------
  const leftFrame = new THREE.Group();
  leftFrame.name = 'htv-left-handler-frame';

  // Heavy welded steel plinth (X: -2.38 .. +0.60, W = 2.98, cx = -0.89)
  const leftPlinth = makeRoundedBox(2.98, 0.095, D - 0.08, 0.012, 2, materials.frameDark, 'HtvLeftPlinth');
  leftPlinth.position.set(-0.89, 0.088, 0);
  leftFrame.add(leftPlinth);

  const leftKick = makeBox(2.90, 0.042, 0.016, materials.brushedSteel);
  leftKick.position.set(-0.89, 0.072, halfD - 0.032);
  leftFrame.add(leftKick);

  // 8 Heavy anti-vibration leveling feet resting flush at Y = 0.000
  const leftFeetXs = [-2.28, -1.35, -0.45, 0.50];
  for (const fx of leftFeetXs) {
    for (const fz of [-0.82, 0.82]) {
      const pad = makeCylinder(0.048, 0.054, 0.018, 16, materials.rubberDark);
      pad.position.set(fx, 0.009, fz);
      leftFrame.add(pad);

      const collar = makeCylinder(0.038, 0.042, 0.014, 14, materials.brushedSteel);
      collar.position.set(fx, 0.025, fz);
      leftFrame.add(collar);

      const stem = makeCylinder(0.014, 0.014, 0.022, 12, materials.anodizedSilver);
      stem.position.set(fx, 0.040, fz);
      leftFrame.add(stem);
    }
  }

  // Structural corner & bay divider columns on Left Frame
  const leftCols = [
    [-2.36, halfD - 0.042], [-2.36, -halfD + 0.042],
    [-0.56, halfD - 0.042], [-0.56, -halfD + 0.042],
    [0.18, halfD - 0.042], [0.18, -halfD + 0.042],
    [0.59, halfD - 0.042], [0.59, -halfD + 0.042],
  ];
  for (const [cx, cz] of leftCols) {
    const col = makeRoundedBox(0.064, H - 0.16, 0.064, 0.008, 2, materials.frameDark);
    col.position.set(cx, 0.14 + (H - 0.16) * 0.5, cz);
    leftFrame.add(col);
  }

  // Left Crown Canopy (X: -2.40 .. +0.62, W = 3.02, cx = -0.89, Y: 2.06 .. 2.25)
  const leftCrown = makeRoundedBox(3.02, 0.19, D - 0.02, 0.014, 3, materials.enamelWhite, 'HtvLeftCrown');
  leftCrown.position.set(-0.89, H - 0.095, 0);
  leftCrown.userData.cutawayShell = true;
  leftCrown.userData.cutawayOpacity = 0.14;
  leftFrame.add(leftCrown);

  // Signature HYBRID-HTV Accent Trim Stripes (Deep Navy + Electric Teal + Crimson)
  const handlerStripe = makeBox(1.84, 0.028, 0.018, materials.accentCrimson);
  handlerStripe.position.set(-1.48, H - 0.18, halfD - 0.002);
  handlerStripe.userData.cutawayShell = true;
  handlerStripe.userData.cutawayOpacity = 0.28;
  leftFrame.add(handlerStripe);

  const airlockStripe = makeBox(1.18, 0.028, 0.018, materials.accentTeal);
  airlockStripe.position.set(0.03, H - 0.18, halfD - 0.002);
  airlockStripe.userData.cutawayShell = true;
  airlockStripe.userData.cutawayOpacity = 0.28;
  leftFrame.add(airlockStripe);

  // Flagship HYBRID-HTV Two-Column Nameplate
  const htvPlateTex = createLabelTexture({
    brand: 'HYBRID-HTV',
    model: '512P FT + DUAL-LANE AVI',
    subtitle: '32,000 UPH · -70°C AIRLOCK · CLOSED-LOOP AI',
    accent: '#14b8a6',
    bg: '#091829',
    width: 1024,
    height: 196,
  });
  ownedTextures.push(htvPlateTex);
  const htvPlateMat = new THREE.MeshStandardMaterial({
    map: htvPlateTex,
    roughness: 0.25,
    metalness: 0.18,
  });
  ownedMaterials.push(htvPlateMat);

  const plateBack = makeRoundedBox(2.04, 0.145, 0.018, 0.005, 2, materials.frameDark);
  plateBack.position.set(-0.92, H - 0.098, halfD + 0.002);
  plateBack.userData.cutawayShell = true;
  plateBack.userData.cutawayOpacity = 0.30;
  leftFrame.add(plateBack);

  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(2.00, 0.132), htvPlateMat);
  plateFace.position.set(-0.92, H - 0.098, halfD + 0.013);
  plateFace.userData.cutawayShell = true;
  plateFace.userData.cutawayOpacity = 0.35;
  leftFrame.add(plateFace);

  group.add(leftFrame);

  // ---------------------------------------------------------------------------
  // 2. RIGHT DECOUPLED DUAL-LANE AVI CANOPY FRAME (X ∈ [+0.66, +2.40])
  //    Physically separated across the 40mm seismic gap at X = +0.62..+0.66!
  //    Leaves interior X ∈ [+0.70, +2.32], Y ∈ [0.00, 2.04], Z ∈ [-0.84, +0.84] 100% clear!
  // ---------------------------------------------------------------------------
  const rightFrame = new THREE.Group();
  rightFrame.name = 'htv-right-avi-frame';

  const rightCols = [
    [0.68, halfD - 0.042], [0.68, -halfD + 0.042],
    [2.37, halfD - 0.042], [2.37, -halfD + 0.042],
  ];
  for (const [cx, cz] of rightCols) {
    const pad = makeCylinder(0.036, 0.042, 0.016, 14, materials.rubberDark);
    pad.position.set(cx, 0.008, cz);
    rightFrame.add(pad);

    const col = makeRoundedBox(0.054, H - 0.04, 0.054, 0.008, 2, materials.anodizedSilver);
    col.position.set(cx, 0.016 + (H - 0.04) * 0.5, cz);
    rightFrame.add(col);
  }

  // Right Crown Canopy (X: +0.66 .. +2.40, W = 1.74, cx = +1.53, Y: 2.06 .. 2.25)
  const rightCrown = makeRoundedBox(1.74, 0.19, D - 0.02, 0.014, 3, materials.enamelWhite, 'HtvRightAviCrown');
  rightCrown.position.set(1.53, H - 0.095, 0);
  rightCrown.userData.cutawayShell = true;
  rightCrown.userData.cutawayOpacity = 0.14;
  rightFrame.add(rightCrown);

  const aviCyanBand = makeBox(1.74, 0.028, 0.018, materials.accentTeal);
  aviCyanBand.position.set(1.53, H - 0.18, halfD - 0.002);
  aviCyanBand.userData.cutawayShell = true;
  aviCyanBand.userData.cutawayOpacity = 0.28;
  rightFrame.add(aviCyanBand);

  // Dual-Lane Overhead ULPA FFU Cleanroom Hood atop Zone 4
  const ffuHood = makeRoundedBox(1.24, 0.072, 1.18, 0.012, 2, materials.anodizedSilver, 'DualLaneFFU');
  ffuHood.position.set(1.53, H + 0.036, 0);
  ffuHood.userData.cutawayShell = true;
  ffuHood.userData.cutawayOpacity = 0.16;
  rightFrame.add(ffuHood);

  // Crisp Right Dual-Lane AVI Nameplate
  const aviBadgeTex = createLabelTexture({
    brand: 'DUAL-LANE HEXA AVI',
    model: '32,000 UPH · 6-SIDE',
    subtitle: '1.5Hz AIR-SPRING GRANITE · ≤1μm',
    accent: '#22d3ee',
    bg: '#081b2c',
    width: 820,
    height: 170,
  });
  ownedTextures.push(aviBadgeTex);
  const aviBadgeMat = new THREE.MeshStandardMaterial({
    map: aviBadgeTex,
    roughness: 0.24,
    metalness: 0.18,
  });
  ownedMaterials.push(aviBadgeMat);

  const aviBack = makeRoundedBox(1.42, 0.138, 0.018, 0.005, 2, materials.frameDark);
  aviBack.position.set(1.53, H - 0.098, halfD + 0.002);
  aviBack.userData.cutawayShell = true;
  aviBack.userData.cutawayOpacity = 0.30;
  rightFrame.add(aviBack);

  const aviFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.124), aviBadgeMat);
  aviFace.position.set(1.53, H - 0.098, halfD + 0.013);
  aviFace.userData.cutawayShell = true;
  aviFace.userData.cutawayOpacity = 0.35;
  rightFrame.add(aviFace);

  group.add(rightFrame);

  // ---------------------------------------------------------------------------
  // 3. OUTER CLADDING PANELS (Cutaway Shell)
  // ---------------------------------------------------------------------------
  const shellGroup = new THREE.Group();
  shellGroup.name = 'htv-shell-panels';

  const leftWall = makeRoundedBox(0.038, 1.88, D - 0.14, 0.008, 2, materials.enamelWhite);
  leftWall.position.set(-2.38, 1.09, 0);
  shellGroup.add(leftWall);

  const rearLeft = makeRoundedBox(2.90, 1.88, 0.034, 0.008, 2, materials.frameMid);
  rearLeft.position.set(-0.89, 1.09, -halfD + 0.022);
  shellGroup.add(rearLeft);

  const rearRight = makeRoundedBox(1.62, 1.88, 0.034, 0.008, 2, materials.frameMid);
  rearRight.position.set(1.53, 1.09, -halfD + 0.022);
  shellGroup.add(rearRight);

  // Right outer wall with panoramic tinted window
  const rightLow = makeRoundedBox(0.034, 0.72, D - 0.14, 0.006, 2, materials.enamelWhite);
  rightLow.position.set(2.38, 0.42, 0);
  shellGroup.add(rightLow);

  const rightGlass = makeBox(0.014, 1.14, D - 0.22, materials.glassTinted, 'HtvRightSideGlass');
  rightGlass.position.set(2.38, 1.42, 0);
  rightGlass.castShadow = false;
  shellGroup.add(rightGlass);

  shellGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData.cutawayShell = true;
      c.userData.cutawayOpacity = c.name.includes('Glass') ? 0.07 : 0.14;
    }
  });
  group.add(shellGroup);

  // ---------------------------------------------------------------------------
  // 4. SPLIT HINGED FRONT SAFETY DOORS (Zone 1 Handler, Zone 2 Upper, Zone 4 Dual-Lane AVI)
  // ---------------------------------------------------------------------------
  const doorPivots = [];

  function addSafetyDoor({ name, hingeX, width, dir, side, yCenter, height, accentMat }) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(hingeX, yCenter, halfD - 0.026);

    const cx = dir * (width * 0.5);
    const thick = 0.040;
    const frameW = 0.062;

    const topBar = makeRoundedBox(width, 0.10, thick, 0.008, 2, materials.enamelWhite);
    topBar.position.set(cx, height * 0.5 - 0.05, 0);
    pivot.add(topBar);

    const botBar = makeRoundedBox(width, 0.16, thick, 0.008, 2, materials.enamelWhite);
    botBar.position.set(cx, -height * 0.5 + 0.08, 0);
    pivot.add(botBar);

    const sideH = height - 0.26;
    const midY = 0.03;
    const outBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    outBar.position.set(dir * (frameW * 0.5), midY, 0);
    pivot.add(outBar);

    const inBar = makeRoundedBox(frameW, sideH, thick, 0.006, 2, materials.enamelWhite);
    inBar.position.set(dir * (width - frameW * 0.5), midY, 0);
    pivot.add(inBar);

    const glass = makeBox(width - frameW * 2 - 0.008, sideH - 0.008, 0.014, materials.glassTinted, 'HtvDoorGlass');
    glass.position.set(cx, midY, 0.004);
    glass.castShadow = false;
    pivot.add(glass);

    const strip = makeBox(width - 0.12, 0.018, 0.008, accentMat);
    strip.position.set(cx, height * 0.5 - 0.05, thick * 0.5 + 0.004);
    pivot.add(strip);

    const handle = makeRoundedBox(0.018, 0.20, 0.024, 0.004, 2, materials.brushedSteel);
    handle.position.set(dir * (width - 0.042), 0.0, thick * 0.5 + 0.024);
    pivot.add(handle);

    pivot.traverse((c) => {
      if (c.isMesh) {
        c.userData.cutawayShell = true;
        c.userData.cutawayOpacity = c.name === 'HtvDoorGlass' ? 0.06 : 0.14;
      }
    });

    group.add(pivot);
    doorPivots.push({ pivot, side });
  }

  // Zone 1 512P Handler Panoramic Doors (left + right pair spanning X: -2.32 .. -0.60)
  addSafetyDoor({
    name: 'htv-door-handler-left',
    hingeX: -2.32,
    width: 0.85,
    dir: 1,
    side: -1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentCrimson,
  });
  addSafetyDoor({
    name: 'htv-door-handler-right',
    hingeX: -0.60,
    width: 0.85,
    dir: -1,
    side: 1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentCrimson,
  });

  // Zone 2 Upper Pre-Filter Viewing Door (Y: 0.88 .. 2.02 -> leaves front E-Fail Reject Bin open!)
  addSafetyDoor({
    name: 'htv-door-efail-upper',
    hingeX: -0.52,
    width: 0.66,
    dir: 1,
    side: -1,
    yCenter: 1.46,
    height: 1.12,
    accentMat: materials.accentNavy,
  });

  // Zone 4 Dual-Lane AVI Panoramic Twin Doors (X: +0.72 .. +2.33)
  addSafetyDoor({
    name: 'htv-door-avi-left',
    hingeX: 0.72,
    width: 0.79,
    dir: 1,
    side: -1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentTeal,
  });
  addSafetyDoor({
    name: 'htv-door-avi-right',
    hingeX: 2.33,
    width: 0.79,
    dir: -1,
    side: 1,
    yCenter: 1.10,
    height: 1.84,
    accentMat: materials.accentTeal,
  });

  // ---------------------------------------------------------------------------
  // 5. DUAL-SCREEN CLOSED-LOOP HMI CONSOLE (Main + Live 8×16 Site Health Map) + EMO + 4-Tier Tower
  // ---------------------------------------------------------------------------
  const hmiArm = makePipe(
    [
      [0.18, 1.48, halfD - 0.03],
      [0.18, 1.48, halfD + 0.14],
      [0.12, 1.48, halfD + 0.22],
    ],
    0.020,
    materials.anodizedSilver,
    12
  );
  group.add(hmiArm);

  const hmiPivot = new THREE.Group();
  hmiPivot.position.set(0.08, 1.48, halfD + 0.24);
  hmiPivot.rotation.y = 0.14;

  // Upper Main Touchscreen
  const mainBezel = makeRoundedBox(0.46, 0.31, 0.038, 0.010, 2, materials.frameDark, 'HtvMainHMI');
  mainBezel.position.y = 0.06;
  hmiPivot.add(mainBezel);

  const hmiTex = createHMITexture({
    title: 'HYBRID-HTV OS',
    subtitle: '512P FT + DUAL-LANE 32K AVI CLOSED-LOOP',
    accent: '#14b8a6',
    mode: 'avi',
    uph: 32000,
    phase: 'CLOSED-LP',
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

  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.415, 0.26), hmiMat);
  mainScreen.position.set(0, 0.06, 0.021);
  hmiPivot.add(mainScreen);

  // Lower Secondary Live 8×16 512P Site Health Map Display + EMO
  const subBezel = makeRoundedBox(0.46, 0.175, 0.046, 0.008, 2, materials.accentNavy, 'HtvSiteMapDisplay');
  subBezel.position.set(0, -0.19, 0.018);
  subBezel.rotation.x = -0.22;
  hmiPivot.add(subBezel);

  const siteMapTex = createSiteHealthMapTexture();
  ownedTextures.push(siteMapTex);
  const siteMapMat = new THREE.MeshStandardMaterial({
    map: siteMapTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: siteMapTex,
    emissiveIntensity: 0.68,
    roughness: 0.2,
  });
  ownedMaterials.push(siteMapMat);

  const siteMapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.145), siteMapMat);
  siteMapScreen.position.set(-0.042, -0.188, 0.043);
  siteMapScreen.rotation.x = -0.22;
  hmiPivot.add(siteMapScreen);

  // Physical EMO Mushroom Switch on right edge of lower console
  const emoCollar = makeCylinder(0.024, 0.026, 0.014, 16, materials.safetyYellow);
  emoCollar.rotation.x = Math.PI / 2 - 0.22;
  emoCollar.position.set(0.178, -0.186, 0.048);
  hmiPivot.add(emoCollar);

  const emoCap = makeCylinder(0.020, 0.017, 0.020, 16, materials.accentCrimson);
  emoCap.rotation.x = Math.PI / 2 - 0.22;
  emoCap.position.set(0.178, -0.182, 0.062);
  hmiPivot.add(emoCap);

  group.add(hmiPivot);

  // 4-Tier Cleanroom Signal Status Tower atop Left Crown Right Edge (Y = 2.25)
  const statusTower = createStatusTower(materials);
  statusTower.group.position.set(0.46, H, halfD - 0.16);
  group.add(statusTower.group);

  tagModule(group, 'htv-enclosure', 'hybridhtv', {
    explodedOffset: [0, 0.34, 0.54],
  });

  let doorBlend = 0;
  let elapsed = 0;
  let lastRedraw = -1;

  return {
    id: 'htv-enclosure',
    equipmentId: 'hybridhtv',
    object3D: group,
    explodedOffset: [0, 0.34, 0.54],
    cutawayShell: true,
    update(simState, dt, viewMode) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const htv = simState?.hybridhtv || {};
      const isCutaway = viewMode === 'cutaway' || simState?.viewMode === 'cutaway';

      const targetBlend = isCutaway ? 1.0 : 0.0;
      doorBlend = THREE.MathUtils.lerp(doorBlend, targetBlend, Math.min(1, safeDt * 5.0));
      for (const dp of doorPivots) {
        dp.pivot.rotation.y = dp.side * doorBlend * 0.86;
      }

      // Signal tower reflects Condensation Risk / Active Closed-Loop Pulse / Bypass / Normal Run
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.5);
      if (htv.condensationRisk === 'RISK') {
        statusTower.setLights({ red: 1.4 + pulse * 0.8, amber: 1.0, green: 0.1, blue: 0.3 });
      } else if (htv.activeFeedbackPulse?.active) {
        statusTower.setLights({ red: 1.2 + pulse * 0.8, amber: 1.4, green: 0.8, blue: 1.5 });
      } else if (htv.aviBypassMode) {
        statusTower.setLights({ red: 0.12, amber: 1.5 + pulse * 0.5, green: 1.2, blue: 0.8 });
      } else {
        statusTower.setLights({ red: 0.1, amber: 0.15, green: 1.65, blue: 1.1 });
      }

      // Redraw Dual-Screen HMI canvases at ~2.5 Hz (or immediately while pulse active)
      const interval = htv.activeFeedbackPulse?.active ? 0.15 : 0.45;
      if (elapsed - lastRedraw >= interval || lastRedraw < 0) {
        lastRedraw = elapsed;
        const maskedCount = Array.isArray(htv.maskedSites) ? htv.maskedSites.length : 0;
        const phaseLabel = htv.condensationRisk === 'RISK'
          ? 'FROST RISK'
          : htv.aviBypassMode
            ? 'BYPASS PM'
            : htv.activeFeedbackPulse?.active
              ? 'AUTO-MASK'
              : htv.dualLaneAvi !== false
                ? '32K DUAL'
                : '20K SINGLE';

        hmiTex.update({
          title: 'HYBRID-HTV OS',
          subtitle: `${htv.handlerTempC ?? -40}°C · OEE ${(htv.systemOeePct ?? 90).toFixed(1)}% · MASKED ${maskedCount}`,
          accent: htv.condensationRisk === 'RISK' ? '#ef4444' : htv.aviBypassMode ? '#f59e0b' : '#14b8a6',
          mode: 'avi',
          uph: htv.effectiveUph ?? 32000,
          yieldPct: htv.systemOeePct ?? 90.2,
          phase: phaseLabel,
        });
        siteMapTex.update(htv);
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

// =============================================================================
// Module 2: `htv-handler-core`
// Zone 1 (`X ∈ [-2.34, -0.56]`, `Y ∈ [0.00, 2.04]`, `Z ∈ [-0.86, +0.82]`)
// - Front-Left Input JEDEC Stackers
// - Rear-Left Cryo/Hot Soak & Desoak Thermal Chamber (reacts to `handlerTempC`: -40..+125°C)
// - Bottom Direct-Dock 512P ATE Test Head + Twin Docking Columns (flush at Y = 0.000)
// - Live 512P Socket Matrix Grid (8×16 = 128 individually colored tiles at X=-1.35, Y=0.86, Z=0.0!)
// - Upper Twin-Column 55kN Contact Press & Hybrid ATC Thermal Platen
// =============================================================================
export function buildHtvHandlerCore(materials) {
  const group = new THREE.Group();
  group.name = 'htv-handler-core';

  const ownedMaterials = [];
  const cx = HTV_SOCKET_GRID.centerX; // -1.35

  // ---------------------------------------------------------------------------
  // 1. Left-Front Dual JEDEC Input Elevator Stackers (X = -2.14, Z = +0.40)
  // ---------------------------------------------------------------------------
  const stockerGroup = new THREE.Group();
  stockerGroup.name = 'htv-input-jedec-stackers';

  const stBase = makeRoundedBox(0.36, 0.88, 0.56, 0.008, 2, materials.frameMid);
  stBase.position.set(-2.14, 0.58, 0.40);
  stockerGroup.add(stBase);

  // Stacked black ESD JEDEC input trays visible inside front slot
  const inTrayGeo = new THREE.BoxGeometry(0.28, 0.016, 0.24);
  const inTrayInst = new THREE.InstancedMesh(inTrayGeo, materials.trayBlack, 14);
  for (let i = 0; i < 14; i++) {
    _dummy.position.set(-2.14, 0.24 + i * 0.044, 0.44);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    inTrayInst.setMatrixAt(i, _dummy.matrix);
  }
  inTrayInst.instanceMatrix.needsUpdate = true;
  inTrayInst.computeBoundingBox();
  stockerGroup.add(inTrayInst);

  const inLedMat = createLedMaterial(0x38bdf8, 1.4);
  ownedMaterials.push(inLedMat);
  const inLed = makeBox(0.28, 0.018, 0.014, inLedMat);
  inLed.position.set(-2.14, 0.99, 0.688);
  stockerGroup.add(inLed);
  group.add(stockerGroup);

  // ---------------------------------------------------------------------------
  // 2. Left-Rear Thermal Soak / Cryo-Hot Chamber (-40°C ~ +125°C) (X = -2.06, Z = -0.36)
  // ---------------------------------------------------------------------------
  const soakGroup = new THREE.Group();
  soakGroup.name = 'htv-thermal-soak-chamber';

  const soakShell = makeRoundedBox(0.50, 1.56, 0.66, 0.012, 2, materials.chamberInterior);
  soakShell.position.set(-2.06, 0.96, -0.36);
  soakGroup.add(soakShell);

  const soakCoilMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.35,
    metalness: 0.45,
    roughness: 0.26,
  });
  ownedMaterials.push(soakCoilMat);

  for (let i = 0; i < 6; i++) {
    const coil = makeCylinder(0.014, 0.014, 0.42, 12, soakCoilMat);
    coil.rotation.z = Math.PI / 2;
    coil.position.set(-2.06, 0.36 + i * 0.23, -0.02);
    soakGroup.add(coil);
  }

  // Animated Thermal Convection Stream inside Soak Chamber (initialized inside Y ∈ [0.28, 1.70]!)
  const soakPartCount = 28;
  const soakPartGeo = new THREE.CapsuleGeometry(0.008, 0.040, 4, 6);
  const soakPartMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(soakPartMat);

  const soakAirInst = new THREE.InstancedMesh(soakPartGeo, soakPartMat, soakPartCount);
  soakAirInst.castShadow = false;
  const soakParticles = [];
  for (let i = 0; i < soakPartCount; i++) {
    const px = -2.24 + ((i * 29) % 100) / 100 * 0.36;
    const pz = -0.60 + ((i * 47) % 100) / 100 * 0.48;
    const phase = i / soakPartCount;
    const py = 1.66 - phase * 1.32;
    soakParticles.push({ px, pz, phase, speed: 0.62 + (i % 4) * 0.09 });
    _dummy.position.set(px, py, pz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0.85, 0.85, 0.85);
    _dummy.updateMatrix();
    soakAirInst.setMatrixAt(i, _dummy.matrix);
  }
  soakAirInst.instanceMatrix.needsUpdate = true;
  soakAirInst.computeBoundingBox();
  soakAirInst.computeBoundingSphere();
  soakGroup.add(soakAirInst);
  group.add(soakGroup);

  // ---------------------------------------------------------------------------
  // 3. Direct-Dock 512P Bottom ATE Test Head (X = -1.35, Y: 0.00 .. 0.80, Z = 0.0)
  // ---------------------------------------------------------------------------
  const ateBase = makeRoundedBox(0.94, 0.044, 0.86, 0.008, 2, materials.frameDark, 'HtvAteBase');
  ateBase.position.set(cx, 0.022, 0);
  group.add(ateBase);

  for (const sx of [-0.36, 0.36]) {
    const col = makeCylinder(0.046, 0.052, 0.34, 16, materials.frameMid);
    col.position.set(cx + sx, 0.21, 0);
    group.add(col);

    const rod = makeCylinder(0.022, 0.022, 0.22, 14, materials.brushedSteel);
    rod.position.set(cx + sx, 0.42, 0);
    group.add(rod);
  }

  const ateBody = makeRoundedBox(0.98, 0.38, 0.78, 0.018, 3, materials.accentNavy, 'HtvAteTestHead512P');
  ateBody.position.set(cx, 0.56, 0);
  group.add(ateBody);

  const ateStripe = makeBox(1.00, 0.036, 0.80, materials.accentCrimson);
  ateStripe.position.set(cx, 0.69, 0);
  group.add(ateStripe);

  for (const sx of [-0.26, 0.0, 0.26]) {
    const umb = makePipe(
      [
        [cx + sx, 0.52, -0.38],
        [cx + sx, 0.40, -0.60],
        [cx + sx, 0.20, -0.78],
      ],
      0.024,
      materials.rubberDark,
      14
    );
    group.add(umb);
  }

  // ---------------------------------------------------------------------------
  // 4. LIVE 512P SOCKET MATRIX GRID (Visual 8×16 = 128 Tiles at X=-1.35, Y=0.86, Z=0.0!)
  //    Each tile dynamically shows Green (Healthy) / Amber (Feedback Target) / RED (Auto-Masked)
  // ---------------------------------------------------------------------------
  const hiFixBoard = makeRoundedBox(0.92, 0.036, 0.54, 0.008, 2, materials.pcbGreen, 'HtvHiFix512P');
  hiFixBoard.position.set(cx, 0.812, 0);
  group.add(hiFixBoard);

  // Gold perimeter datum frame around 512P socket grid
  const datumFrame = makeBox(0.84, 0.010, 0.47, materials.goldPad);
  datumFrame.position.set(cx, 0.834, 0);
  group.add(datumFrame);

  const totalTiles = HTV_SOCKET_GRID.cols * HTV_SOCKET_GRID.rows; // 128 tiles representing 512P sites
  const tileGeo = new THREE.BoxGeometry(0.042, 0.018, 0.045);
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.15,
  });
  ownedMaterials.push(tileMat);

  const tileInst = new THREE.InstancedMesh(tileGeo, tileMat, totalTiles);
  tileInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalTiles * 3), 3);
  tileInst.name = 'Htv512PSocketMatrixGrid';

  // Red Lock-Out Beacon Pillars that rise cleanly above Auto-Masked sockets (up to 12)
  const beaconGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.048, 12);
  const beaconMat = createLedMaterial(0xef4444, 2.2);
  ownedMaterials.push(beaconMat);
  const maskedBeacons = [];
  for (let b = 0; b < 12; b++) {
    const bm = new THREE.Mesh(beaconGeo, beaconMat);
    bm.position.set(cx, HTV_SOCKET_GRID.y + 0.025, 0);
    bm.visible = false;
    group.add(bm);
    maskedBeacons.push(bm);
  }

  const tileCoords = [];
  for (let r = 0; r < HTV_SOCKET_GRID.rows; r++) {
    for (let c = 0; c < HTV_SOCKET_GRID.cols; c++) {
      const idx = r * HTV_SOCKET_GRID.cols + c;
      const tx = HTV_SOCKET_GRID.startX + c * HTV_SOCKET_GRID.stepX;
      const tz = HTV_SOCKET_GRID.startZ + r * HTV_SOCKET_GRID.stepZ;
      tileCoords.push({ tx, tz });

      _dummy.position.set(tx, HTV_SOCKET_GRID.y - 0.008, tz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      tileInst.setMatrixAt(idx, _dummy.matrix);
      tileInst.setColorAt(idx, _healthyColor);
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  tileInst.instanceColor.needsUpdate = true;
  tileInst.computeBoundingBox();
  tileInst.computeBoundingSphere();
  group.add(tileInst);

  // ---------------------------------------------------------------------------
  // 5. Upper Twin-Column 55kN Contact Press & Hybrid ATC Thermal Chuck (Y: 1.12 .. 2.02)
  //    Guide shafts placed at Z = ±0.38 so dual-lane Z ∈ [-0.34, +0.34] stays 100% open!
  // ---------------------------------------------------------------------------
  const pressYoke = makeRoundedBox(1.12, 0.092, 0.88, 0.014, 3, materials.frameDark, 'HtvPressYoke');
  pressYoke.position.set(cx, 1.94, 0);
  group.add(pressYoke);

  for (const sx of [-0.32, 0.32]) {
    const cyl = makeCylinder(0.105, 0.105, 0.24, 20, materials.darkMetal);
    cyl.position.set(cx + sx, 1.78, 0);
    group.add(cyl);

    const collar = makeCylinder(0.112, 0.112, 0.030, 20, materials.accentCrimson);
    collar.position.set(cx + sx, 1.85, 0);
    group.add(collar);

    const rod = makeCylinder(0.034, 0.034, 0.42, 16, materials.brushedSteel);
    rod.position.set(cx + sx, 1.50, 0);
    group.add(rod);
  }

  for (const sx of [-0.50, 0.50]) {
    for (const sz of [-0.39, 0.39]) {
      const guide = makeCylinder(0.018, 0.018, 1.06, 14, materials.brushedSteel);
      guide.position.set(cx + sx, 1.42, sz);
      group.add(guide);
    }
  }

  // Moving Hybrid ATC Plunger Chuck
  const chuckGroup = new THREE.Group();
  chuckGroup.name = 'htv-hybrid-atc-chuck';
  chuckGroup.position.set(cx, 1.26, 0);

  const platen = makeRoundedBox(0.92, 0.068, 0.58, 0.008, 2, materials.anodizedSilver);
  chuckGroup.add(platen);

  const copperBlock = makeRoundedBox(0.84, 0.030, 0.48, 0.006, 2, materials.copperBus);
  copperBlock.position.y = -0.048;
  chuckGroup.add(copperBlock);

  const atcBarMat = createLedMaterial(0x38bdf8, 1.45);
  ownedMaterials.push(atcBarMat);
  const atcBar = makeBox(0.72, 0.022, 0.018, atcBarMat);
  atcBar.position.set(0, 0, 0.296);
  chuckGroup.add(atcBar);
  group.add(chuckGroup);

  tagModule(group, 'htv-handler-core', 'hybridhtv', {
    explodedOffset: [-0.68, 0.18, -0.18],
  });

  let elapsed = 0;
  let lastGridBucket = -1;
  let lastMaskedKey = '';

  return {
    id: 'htv-handler-core',
    equipmentId: 'hybridhtv',
    object3D: group,
    explodedOffset: [-0.68, 0.18, -0.18],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const playing = simState?.playing !== false;
      const speed = simState?.speed ?? 1.0;
      const htv = simState?.hybridhtv || {};
      const tempC = htv.handlerTempC ?? -40;

      // Update thermal coils, ATC bar & soak convection color (-40°C cryo cyan .. +125°C hot amber/red)
      getThermalColor(tempC, _tmpColor);
      const tIntensity = THREE.MathUtils.clamp(Math.abs(tempC - 25) / 110, 0.25, 1.0);
      soakCoilMat.color.copy(_tmpColor);
      soakCoilMat.emissive.copy(_tmpColor);
      soakCoilMat.emissiveIntensity = 0.55 + tIntensity * 1.25;
      atcBarMat.color.copy(_tmpColor);
      atcBarMat.emissive.copy(_tmpColor);
      soakPartMat.color.copy(_tmpColor);

      const airSpeed = playing ? 0.9 + tIntensity * 0.7 : 0.15;
      for (let i = 0; i < soakPartCount; i++) {
        const p = soakParticles[i];
        p.phase = (p.phase + safeDt * p.speed * airSpeed) % 1;
        const py = 1.66 - p.phase * 1.32;
        const fade = Math.sin(p.phase * Math.PI);
        _dummy.position.set(p.px, py, p.pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.7 + fade * 0.35, 0.6 + fade * 0.75, 0.7 + fade * 0.35);
        _dummy.updateMatrix();
        soakAirInst.setMatrixAt(i, _dummy.matrix);
      }
      soakAirInst.instanceMatrix.needsUpdate = true;

      // Cyclic 55kN Contact Press Plunge (leaves 512P Socket Matrix clearly visible when retracted!)
      const cycle = (elapsed * (playing ? 0.42 * Math.min(speed, 4.0) : 0.0)) % 1.0;
      const plunge = cycle < 0.28
        ? Math.sin((cycle / 0.28) * Math.PI * 0.5)
        : cycle < 0.58
          ? 1.0
          : Math.max(0, 1 - (cycle - 0.58) / 0.30);
      // Keep chuck slightly higher (1.30 -> 1.04) so the glowing 512P socket grid is ALWAYS legible!
      chuckGroup.position.y = THREE.MathUtils.lerp(1.30, 1.04, plunge);

      // Update Live 512P Socket Matrix Grid colors (Healthy Green / Active Pulse Amber / Auto-Masked RED!)
      const maskedList = Array.isArray(htv.maskedSites) ? htv.maskedSites : [];
      const pulseTile = htv.activeFeedbackPulse?.active ? htv.activeFeedbackPulse.tileIndex : -1;
      const maskedKey = `${maskedList.map((m) => m.tileIndex).join(',')}|${pulseTile}`;
      const bucket = Math.floor(elapsed * 8);

      if (bucket !== lastGridBucket || maskedKey !== lastMaskedKey) {
        lastGridBucket = bucket;
        lastMaskedKey = maskedKey;
        const maskedSet = new Set(maskedList.map((m) => m.tileIndex));

        for (let i = 0; i < totalTiles; i++) {
          if (i === pulseTile) {
            tileInst.setColorAt(i, bucket % 2 === 0 ? _warnColor : _maskedColor);
          } else if (maskedSet.has(i)) {
            tileInst.setColorAt(i, _maskedColor);
          } else {
            const scanHit = plunge > 0.75 && ((i + bucket * 5) % 16) < 3;
            tileInst.setColorAt(i, scanHit ? _testPulseColor : _healthyColor);
          }
        }
        tileInst.instanceColor.needsUpdate = true;

        // Place raised pulsing red lock-out beacons directly over every Auto-Masked site!
        for (let b = 0; b < maskedBeacons.length; b++) {
          const item = maskedList[b];
          if (item && tileCoords[item.tileIndex]) {
            const tc = tileCoords[item.tileIndex];
            maskedBeacons[b].position.set(tc.tx, HTV_SOCKET_GRID.y + 0.024, tc.tz);
            maskedBeacons[b].visible = true;
          } else {
            maskedBeacons[b].visible = false;
          }
        }
      }

      beaconMat.emissiveIntensity = 1.4 + 1.1 * Math.abs(Math.sin(elapsed * 8.0));
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
