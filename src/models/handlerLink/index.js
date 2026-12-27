import * as THREE from 'three';
import {
  createLabelTexture,
  createHMITexture,
  getThermalColor,
} from '../shared/materials.js';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  makePipe,
  tagModule,
  applyExplodedState,
  applyCutawayState,
  createStatusTower,
} from '../shared/geometryUtils.js';

/**
 * Builds a cleanroom-grade 3D Final Test Handler silhouette/unit representing the
 * existing sibling simulator (`Advantest M6242P / SEMES STH-5800` in `../memory-handler-3d-sim`)
 * for the 3-Stage Line Flow view (`activeEquipment === 'line'`).
 *
 * Dimensions: ~2.75m W x 2.02m H x 1.62m D, floor y = 0, operator front faces +Z.
 * Contract: returns { id, group, modules, cameraPresets, setViewMode(mode), update(simState, dt), dispose() }
 */
export function buildHandlerLink(shared) {
  const mats = shared.materials;
  const equipmentId = 'handler';
  const group = new THREE.Group();
  group.name = 'LinkedFinalTestHandler';

  const disposableTextures = [];
  const disposableMaterials = [];

  // ---------------------------------------------------------------------------
  // 1. Main Body & Thermal Chamber Enclosure (`handler-main-body`)
  // ---------------------------------------------------------------------------
  const mainBody = new THREE.Group();
  mainBody.name = 'HandlerMainBody';

  // Heavy structural leveling plinth (y = 0 .. 0.14)
  const plinth = makeRoundedBox(2.74, 0.14, 1.56, 0.015, mats.frameDark, 'HandlerPlinth');
  plinth.position.set(0, 0.07, 0);
  mainBody.add(plinth);

  // Leveling feet pads
  for (const fx of [-1.22, 0, 1.22]) {
    for (const fz of [-0.66, 0.66]) {
      const foot = makeCylinder(0.045, 0.052, 0.04, 12, mats.rubberDark);
      foot.position.set(fx, 0.02, fz);
      mainBody.add(foot);
    }
  }

  // Lower utility / electronics base cabinet (y = 0.14 .. 0.96)
  const lowerBody = makeRoundedBox(2.70, 0.82, 1.48, 0.02, mats.enamelWhite, 'HandlerLowerChassis');
  lowerBody.position.set(0, 0.55, -0.02);
  mainBody.add(lowerBody);

  // Cobalt blue & crimson dual-brand accent stripe (M6242P + STH-5800 heritage)
  const stripeBlue = makeBox(1.36, 0.045, 0.016, mats.accentNavy);
  stripeBlue.position.set(-0.67, 0.955, 0.728);
  mainBody.add(stripeBlue);
  const stripeCrimson = makeBox(1.36, 0.045, 0.016, mats.accentCrimson);
  stripeCrimson.position.set(0.67, 0.955, 0.728);
  mainBody.add(stripeCrimson);

  // Upper structural frame pillars
  const pillarPositions = [
    [-1.31, 1.46, 0.68],
    [1.31, 1.46, 0.68],
    [-1.31, 1.46, -0.72],
    [1.31, 1.46, -0.72],
  ];
  for (const [px, py, pz] of pillarPositions) {
    const pillar = makeRoundedBox(0.08, 1.0, 0.08, 0.01, mats.frameMid);
    pillar.position.set(px, py, pz);
    mainBody.add(pillar);
  }

  // Top header fascia & roof (cutawayShell)
  const roof = makeRoundedBox(2.74, 0.18, 1.54, 0.02, mats.enamelWhite, 'HandlerRoof');
  roof.position.set(0, 1.96, -0.02);
  roof.userData.cutawayShell = true;
  mainBody.add(roof);

  // Side cleanroom panels (cutawayShell)
  const leftPanel = makeBox(0.04, 0.92, 1.44, mats.enamelWhite);
  leftPanel.position.set(-1.33, 1.42, -0.02);
  leftPanel.userData.cutawayShell = true;
  mainBody.add(leftPanel);

  const rightPanel = makeBox(0.04, 0.92, 1.44, mats.enamelWhite);
  rightPanel.position.set(1.33, 1.42, -0.02);
  rightPanel.userData.cutawayShell = true;
  mainBody.add(rightPanel);

  // Panoramic front safety glass door (cutawayShell)
  const frontGlass = makeBox(2.52, 0.84, 0.02, mats.glassTinted, 'HandlerFrontGlass');
  frontGlass.position.set(0, 1.42, 0.71);
  frontGlass.userData.cutawayShell = true;
  frontGlass.userData.cutawayOpacity = 0.10;
  mainBody.add(frontGlass);

  // Nameplate banner on top fascia
  const nameplateTex = createLabelTexture({
    brand: 'FINAL TEST HANDLER · LINKED SIM',
    model: 'M6242P / STH-5800',
    subtitle: '512P ATE · 29k~42.2k UPH · ../memory-handler-3d-sim',
    bg: '#132036',
    accent: '#38bdf8',
  });
  disposableTextures.push(nameplateTex);
  const nameplateMat = new THREE.MeshStandardMaterial({
    map: nameplateTex,
    roughness: 0.3,
    metalness: 0.15,
  });
  disposableMaterials.push(nameplateMat);
  const nameplate = makeBox(2.15, 0.16, 0.015, nameplateMat, 'HandlerNameplate');
  nameplate.position.set(0, 1.96, 0.755);
  mainBody.add(nameplate);

  // Internal 3-chamber thermal core (Soak | Test Site | Desoak) visible through front glass
  const chamberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.3,
  });
  disposableMaterials.push(chamberGlowMat);

  const chamberBlock = makeRoundedBox(2.26, 0.76, 0.62, 0.02, mats.chamberInterior, 'HandlerThermalChambers');
  chamberBlock.position.set(0, 1.38, -0.34);
  mainBody.add(chamberBlock);

  // 3 chamber bay doors with thermal status strips
  const chamberLabels = [-0.74, 0, 0.74];
  chamberLabels.forEach((cx, idx) => {
    const windowPanel = makeBox(0.62, 0.44, 0.03, mats.frameDark);
    windowPanel.position.set(cx, 1.40, -0.02);
    mainBody.add(windowPanel);

    const glowStrip = makeBox(0.54, 0.05, 0.036, idx === 2 ? mats.thermalGlowCold : chamberGlowMat);
    glowStrip.position.set(cx, 1.66, -0.02);
    mainBody.add(glowStrip);
  });

  // Internal high-speed P&P gantry bar (animated horizontally)
  const gantryRail = makeBox(2.44, 0.06, 0.08, mats.anodizedSilver);
  gantryRail.position.set(0, 1.72, 0.34);
  mainBody.add(gantryRail);

  const pickerHead = new THREE.Group();
  pickerHead.position.set(0, 1.56, 0.34);
  const pickerCarriage = makeRoundedBox(0.32, 0.16, 0.22, 0.015, mats.accentNavy);
  pickerHead.add(pickerCarriage);
  for (let i = -2; i <= 2; i++) {
    const nozzle = makeCylinder(0.008, 0.006, 0.14, 10, mats.brushedSteel);
    nozzle.position.set(i * 0.048, -0.12, 0);
    pickerHead.add(nozzle);
  }
  mainBody.add(pickerHead);

  // Swing-arm HMI screen on right front
  const hmiArm = makeBox(0.24, 0.04, 0.04, mats.darkMetal);
  hmiArm.position.set(1.42, 1.42, 0.56);
  mainBody.add(hmiArm);

  const hmiTex = createHMITexture({
    title: 'HANDLER 512P LINK',
    subtitle: 'ADVANTEST M6242P / SEMES STH-5800',
    accent: '#38bdf8',
    mode: 'burnin',
    tempC: 85,
    slotsActive: 512,
    phase: '512P TEST',
    yieldPct: 97.4,
  });
  disposableTextures.push(hmiTex);
  const hmiScreenMat = new THREE.MeshStandardMaterial({
    map: hmiTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hmiTex,
    emissiveIntensity: 0.42,
    roughness: 0.2,
  });
  disposableMaterials.push(hmiScreenMat);

  const hmiBezel = makeRoundedBox(0.42, 0.30, 0.036, 0.012, mats.frameDark);
  hmiBezel.position.set(1.56, 1.44, 0.62);
  hmiBezel.rotation.y = -0.35;
  const hmiFace = makeBox(0.37, 0.25, 0.01, hmiScreenMat);
  hmiFace.position.set(0, 0, 0.018);
  hmiBezel.add(hmiFace);
  mainBody.add(hmiBezel);

  // 4-tier Signal Tower
  const tower = createStatusTower(mats);
  tower.group.position.set(1.22, 2.05, 0.56);
  mainBody.add(tower.group);

  tagModule(mainBody, 'handler-main-body', equipmentId, {
    explodedOffset: [0, 0.25, 0],
  });
  group.add(mainBody);

  // ---------------------------------------------------------------------------
  // 2. Front 7-Bay JEDEC Stocker & Shuttle (`handler-stocker-io`)
  // ---------------------------------------------------------------------------
  const stockerGroup = new THREE.Group();
  stockerGroup.name = 'HandlerStockerIO';

  const bayColors = [
    mats.ledBlue,
    mats.ledBlue,
    mats.anodizedSilver,
    mats.ledGreen,
    mats.ledGreen,
    mats.ledAmber,
    mats.ledRed,
  ];
  const bayWidth = 0.32;
  const startX = -((bayColors.length - 1) * (bayWidth + 0.035)) * 0.5;

  bayColors.forEach((ledMat, idx) => {
    const bx = startX + idx * (bayWidth + 0.035);
    const bayFrame = makeRoundedBox(bayWidth, 0.72, 0.32, 0.012, mats.frameDark);
    bayFrame.position.set(bx, 0.52, 0.64);
    stockerGroup.add(bayFrame);

    // Stacked JEDEC trays inside recessed bay window
    const trayCount = idx === 2 ? 4 : 7;
    for (let t = 0; t < trayCount; t++) {
      const tray = makeBox(bayWidth - 0.06, 0.022, 0.24, mats.trayBlack);
      tray.position.set(bx, 0.25 + t * 0.036, 0.69);
      stockerGroup.add(tray);
    }

    // Top role LED bar
    const ledStrip = makeBox(bayWidth - 0.04, 0.022, 0.02, ledMat);
    ledStrip.position.set(bx, 0.85, 0.805);
    stockerGroup.add(ledStrip);
  });

  // Animated carrier shuttle deck above stockers
  const shuttleDeck = makeBox(2.42, 0.04, 0.34, mats.brushedSteel);
  shuttleDeck.position.set(0, 1.02, 0.36);
  stockerGroup.add(shuttleDeck);

  const testTray = makeRoundedBox(0.56, 0.026, 0.28, 0.006, mats.anodizedSilver);
  testTray.position.set(0, 1.055, 0.36);
  // Mini IC array on test tray
  for (let r = -1; r <= 1; r++) {
    for (let c = -3; c <= 3; c++) {
      const dut = makeBox(0.05, 0.01, 0.05, mats.siliconDark);
      dut.position.set(c * 0.072, 0.016, r * 0.075);
      testTray.add(dut);
    }
  }
  stockerGroup.add(testTray);

  tagModule(stockerGroup, 'handler-stocker-io', equipmentId, {
    explodedOffset: [0, -0.05, 0.55],
  });
  group.add(stockerGroup);

  // ---------------------------------------------------------------------------
  // 3. Rear 512P ATE Tester Head Docking (`handler-ate-dock`)
  // ---------------------------------------------------------------------------
  const ateGroup = new THREE.Group();
  ateGroup.name = 'HandlerATEDock';

  // Manipulator base sled
  const sled = makeRoundedBox(1.55, 0.14, 0.82, 0.018, mats.darkMetal);
  sled.position.set(0, 0.07, -1.16);
  ateGroup.add(sled);

  // Upright twin manipulator columns
  for (const cx of [-0.62, 0.62]) {
    const col = makeRoundedBox(0.12, 1.38, 0.14, 0.015, mats.frameMid);
    col.position.set(cx, 0.82, -1.26);
    ateGroup.add(col);
  }

  // Docked 512P ATE Test Head housing
  const testHead = makeRoundedBox(1.18, 0.96, 0.56, 0.025, mats.frameDark, 'ATETestHead');
  testHead.position.set(0, 1.18, -1.04);
  ateGroup.add(testHead);

  // Accent plates + Hi-Fix docking collar
  const ateStripe = makeBox(1.14, 0.08, 0.02, mats.accentCrimson);
  ateStripe.position.set(0, 1.56, -1.325);
  ateGroup.add(ateStripe);

  const hiFixCollar = makeRoundedBox(1.02, 0.72, 0.14, 0.015, mats.copperBus);
  hiFixCollar.position.set(0, 1.18, -0.74);
  ateGroup.add(hiFixCollar);

  // Umbilical high-speed cable bundles
  const umbilicalLeft = makePipe(
    [
      [-0.36, 0.72, -1.14],
      [-0.44, 0.42, -1.48],
      [-0.25, 0.12, -1.56],
    ],
    0.038,
    mats.rubberDark,
    18
  );
  const umbilicalRight = makePipe(
    [
      [0.36, 0.72, -1.14],
      [0.44, 0.42, -1.48],
      [0.25, 0.12, -1.56],
    ],
    0.038,
    mats.rubberDark,
    18
  );
  ateGroup.add(umbilicalLeft, umbilicalRight);

  tagModule(ateGroup, 'handler-ate-dock', equipmentId, {
    explodedOffset: [0, 0.0, -0.68],
  });
  group.add(ateGroup);

  // ---------------------------------------------------------------------------
  // Model API
  // ---------------------------------------------------------------------------
  const modules = [
    { id: 'handler-main-body', object: mainBody },
    { id: 'handler-stocker-io', object: stockerGroup },
    { id: 'handler-ate-dock', object: ateGroup },
  ];

  const cameraPresets = [
    { id: 'overview', labelKo: '핸들러 전체', position: [0.8, 2.5, 4.8], target: [0.0, 1.05, 0.0] },
  ];

  let viewMode = 'normal';
  let cutawayFactor = 0;
  let explodeFactor = 0;
  let animTime = 0;

  function setViewMode(mode) {
    viewMode = mode;
  }

  function update(simState, dt) {
    const playing = simState?.playing !== false;
    const speed = simState?.speed ?? 1.0;
    if (playing) {
      animTime += dt * Math.min(speed, 8.0);
    }

    // Smooth cutaway & exploded transitions
    const targetCut = viewMode === 'cutaway' ? 1.0 : 0.0;
    const targetExp = viewMode === 'exploded' ? 1.0 : 0.0;
    const lerpRate = Math.min(1, dt * 7.5);
    if (Math.abs(cutawayFactor - targetCut) > 0.002) {
      cutawayFactor += (targetCut - cutawayFactor) * lerpRate;
      if (Math.abs(cutawayFactor - targetCut) <= 0.002) cutawayFactor = targetCut;
      applyCutawayState(group, cutawayFactor > 0.01, cutawayFactor);
    }
    if (Math.abs(explodeFactor - targetExp) > 0.002) {
      explodeFactor += (targetExp - explodeFactor) * lerpRate;
      if (Math.abs(explodeFactor - targetExp) <= 0.002) explodeFactor = targetExp;
      applyExplodedState(group, explodeFactor);
    }

    // Smoothly oscillate P&P gantry head & carrier shuttle
    pickerHead.position.x = Math.sin(animTime * 2.1) * 0.92;
    pickerHead.position.y = 1.56 - Math.abs(Math.sin(animTime * 4.2)) * 0.16;
    testTray.position.x = Math.sin(animTime * 1.15) * 0.78;

    // Pulse thermal chamber indicator
    const pulse = 0.45 + 0.3 * Math.sin(animTime * 3.0);
    getThermalColor(85, chamberGlowMat.emissive);
    chamberGlowMat.emissiveIntensity = pulse;

    tower.update(simState, animTime);
  }

  function dispose() {
    for (const tex of disposableTextures) tex.dispose();
    for (const mat of disposableMaterials) mat.dispose();
    group.traverse((obj) => {
      if (obj.isMesh && obj.geometry) obj.geometry.dispose();
    });
  }

  return {
    id: equipmentId,
    group,
    modules,
    cameraPresets,
    setViewMode,
    update,
    dispose,
  };
}
