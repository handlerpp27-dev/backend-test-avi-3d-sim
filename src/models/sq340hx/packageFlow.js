import * as THREE from 'three';

/**
 * Intekplus iPIS-SQ340HX — High-Speed Multi-Picker X-Y-Z Linear Motor Gantry
 * (`sq340-picker-gantry`) & Synchronized 6-Side Package Flow Controller.
 *
 * Mechanical Choreography (Zero-Collision Precision Flow):
 * 1. Input Picker Carriage A (Dual Vacuum Nozzles) picks fresh package from Loader Shuttle (X=-0.57)
 *    and places it onto the Precision Inspection Rail Entry (X=-0.38, Y=0.96, Z=0.0).
 * 2. Precision Optical Transfer Shuttle glides package smoothly through:
 *    - Station A: Top 2D/3D Laser Moiré (X=-0.25) -> triggers Top 3D laser sweep
 *    - Station B: HEXA 4-Side Prism Turret (X=+0.02) -> triggers 4-way strobe flashes
 *    - Rail Exit Handoff (X=+0.15)
 * 3. Inspect/Sort Picker Carriage B (Dual Vacuum Nozzles) picks from Rail Exit (X=+0.15),
 *    hovers cleanly over Station C: Bottom 2D/3D Inverted Solder-Ball Optics (X=+0.29, Y=0.99)
 *    holding the package from above so all bottom solder balls face the upward cyan cone,
 *    then zips smoothly to drop into GOOD (Z=+0.28), REWORK (Z=0.0), or REJECT (Z=-0.28) at X=+0.74!
 */

const BENCH_Y = 0.84;
const DATUM_Y = 0.96;

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Creates a detailed 6-sided IC package mesh with BGA laser-marked top & gleaming solder-ball bottom.
 */
function createPackageMesh(topMat, bottomMat, sideMat) {
  const geo = new THREE.BoxGeometry(0.036, 0.0065, 0.036);
  // BoxGeometry material order: [+X, -X, +Y (top), -Y (bottom), +Z, -Z]
  const mats = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds `sq340-picker-gantry` and synchronized animated package flow across all 6-side stations.
 */
export function buildPickerGantryModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-picker-gantry';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  // --- 1. Rigid Corner Gantry Risers & Twin Y-Axis Linear Motor Rails (X = ±0.92, Y = 1.48) ---
  for (const gx of [-0.92, 0.92]) {
    // Front & rear vertical riser columns bolted to the granite optical bench
    for (const gz of [-0.46, 0.46]) {
      const riser = geo.makeRoundedBox(0.056, 0.64, 0.056, 0.006, 2, m.frameDark, `sq340-gantry-riser-${gx}-${gz}`);
      riser.position.set(gx, BENCH_Y + 0.32, gz);
      group.add(riser);
    }

    // Horizontal Y-axis Linear Motor Side Beam (Z: -0.49..+0.49)
    const yBeam = geo.makeRoundedBox(0.068, 0.072, 0.98, 0.008, 2, m.anodizedSilver, `sq340-y-beam-${gx}`);
    yBeam.position.set(gx, 1.48, 0);
    group.add(yBeam);

    // Brushed steel linear profile rail on inner top face
    const yRail = geo.makeBox(0.018, 0.018, 0.92, m.brushedSteel);
    yRail.position.set(gx, 1.522, 0);
    group.add(yRail);

    // Copper linear motor stator magnetic track along inner side
    const yCoil = geo.makeBox(0.008, 0.024, 0.88, m.copperBus);
    yCoil.position.set(gx + (gx < 0 ? 0.036 : -0.036), 1.48, 0);
    group.add(yCoil);
  }

  // --- 2. Precision Center Inspection Transfer Rail (X: -0.42 .. +0.18, Z = 0.0, Y = 0.92) ---
  // Carries packages smoothly through Top 3D (X=-0.25) and 4-Side HEXA (X=+0.02)
  const railSpanGroup = new THREE.Group();
  railSpanGroup.name = 'sq340-inspection-transfer-rail';

  for (const rz of [-0.044, 0.044]) {
    const guideBar = geo.makeBox(0.62, 0.014, 0.012, m.brushedSteel);
    guideBar.position.set(-0.12, BENCH_Y + 0.095, rz);
    railSpanGroup.add(guideBar);
  }
  for (const sx of [-0.41, 0.17]) {
    const leg = geo.makeBox(0.022, 0.095, 0.11, m.frameDark);
    leg.position.set(sx, BENCH_Y + 0.0475, 0);
    railSpanGroup.add(leg);
  }

  // Sliding Precision Micro-Shuttle Vacuum Boat moving along the Inspection Rail
  const railBoat = new THREE.Group();
  railBoat.position.set(-0.25, DATUM_Y - 0.01, 0.0);
  const boatBody = geo.makeRoundedBox(0.056, 0.012, 0.072, 0.003, 2, m.anodizedSilver, 'sq340-rail-shuttle-boat');
  railBoat.add(boatBody);
  const boatPad = geo.makeBox(0.042, 0.004, 0.042, m.rubberDark);
  boatPad.position.y = 0.007;
  railBoat.add(boatPad);
  railSpanGroup.add(railBoat);
  group.add(railSpanGroup);

  // --- 3. Moving X-Axis Linear Motor Gantry Bridge Assembly (translates smoothly along Z) ---
  const xBridgeGroup = new THREE.Group();
  xBridgeGroup.name = 'sq340-x-linear-bridge';
  xBridgeGroup.position.set(0, 1.505, 0.0);

  // Twin side bearing trucks riding on the Y-rails
  for (const tx of [-0.92, 0.92]) {
    const truck = geo.makeRoundedBox(0.088, 0.052, 0.16, 0.008, 2, m.frameDark);
    truck.position.set(tx, 0.018, 0);
    xBridgeGroup.add(truck);
  }

  // Main Rigid Extruded Anodized-Silver X-Axis Bridge Beam (1.84m wide)
  const xBeam = geo.makeRoundedBox(1.86, 0.082, 0.092, 0.01, 2, m.anodizedSilver, 'sq340-x-beam');
  xBeam.position.set(0, 0.052, 0);
  xBridgeGroup.add(xBeam);

  // Front precision dual linear rails + copper linear motor track
  for (const ry of [0.024, 0.082]) {
    const xRail = geo.makeBox(1.76, 0.012, 0.014, m.brushedSteel);
    xRail.position.set(0, ry, 0.048);
    xBridgeGroup.add(xRail);
  }
  const xLinearStator = geo.makeBox(1.74, 0.026, 0.01, m.copperBus);
  xLinearStator.position.set(0, 0.053, 0.048);
  xBridgeGroup.add(xLinearStator);

  // Black articulated flexible energy cable drag chain along top of bridge
  const dragChain = geo.makeRoundedBox(1.56, 0.024, 0.036, 0.004, 2, m.rubberDark, 'sq340-cable-drag-chain');
  dragChain.position.set(0, 0.105, -0.012);
  xBridgeGroup.add(dragChain);

  // Intekplus accent stripe along top front of X-beam
  const bridgeAccent = geo.makeBox(1.66, 0.01, 0.008, m.accentTeal);
  bridgeAccent.position.set(0, 0.095, 0.048);
  xBridgeGroup.add(bridgeAccent);

  // --- 4. Dual Multi-Picker Vacuum Nozzle Head Carriages (Carriage A & Carriage B = 4 Nozzles total) ---
  function buildPickerCarriage(name, accentMat) {
    const carriage = new THREE.Group();
    carriage.name = name;

    // Linear motor carriage backplate riding X-beam rails
    const plate = geo.makeRoundedBox(0.115, 0.125, 0.056, 0.008, 2, m.frameDark);
    plate.position.set(0, 0.04, 0.068);
    carriage.add(plate);

    // Accent badge
    const stripe = geo.makeBox(0.095, 0.012, 0.012, accentMat);
    stripe.position.set(0, 0.092, 0.096);
    carriage.add(stripe);

    // Pneumatic vacuum manifold block
    const manifold = geo.makeRoundedBox(0.096, 0.046, 0.044, 0.006, 2, m.anodizedSilver);
    manifold.position.set(0, -0.025, 0.068);
    carriage.add(manifold);

    // Vacuum engage indicator LED
    const vacLedMat = registerMat(textures.createLedMaterial(0x06e6ff, 0.25));
    const vacLed = geo.makeBox(0.052, 0.01, 0.012, vacLedMat);
    vacLed.position.set(0, -0.025, 0.092);
    carriage.add(vacLed);

    // Movable Z-axis Dual Vacuum Nozzle Assembly (moves vertically along local Y!)
    const zHead = new THREE.Group();
    zHead.position.set(0, -0.05, 0.068);

    // Twin precision chrome Z-stroke shafts + spring bellows + vacuum nozzle cups
    for (const nx of [-0.024, 0.024]) {
      const servoTube = geo.makeCylinder(0.01, 0.01, 0.14, 12, m.brushedSteel);
      servoTube.position.set(nx, -0.04, 0);
      zHead.add(servoTube);

      const collar = geo.makeCylinder(0.013, 0.011, 0.022, 12, m.accentTeal);
      collar.position.set(nx, -0.105, 0);
      zHead.add(collar);

      const nozzleTip = geo.makeCylinder(0.0055, 0.0085, 0.024, 12, m.rubberDark);
      nozzleTip.position.set(nx, -0.128, 0);
      zHead.add(nozzleTip);
    }

    // Precision horizontal vacuum bar tying twin nozzles
    const tieBar = geo.makeBox(0.064, 0.014, 0.024, m.frameDark);
    tieBar.position.set(0, -0.075, 0);
    zHead.add(tieBar);

    carriage.add(zHead);

    return { carriage, zHead, vacLedMat };
  }

  const pickerA = buildPickerCarriage('sq340-picker-carriage-A', m.ledBlue);
  const pickerB = buildPickerCarriage('sq340-picker-carriage-B', m.ledGreen);
  // Note: Carriage Z offset relative to xBridgeGroup is +0.068, so when xBridgeGroup.position.z = targetZ - 0.068,
  // nozzles align directly over targetZ!
  xBridgeGroup.add(pickerA.carriage);
  xBridgeGroup.add(pickerB.carriage);
  group.add(xBridgeGroup);

  // --- 5. Live Animated 6-Sided Semiconductor Packages (with Top Laser Mark + Bottom BGA Balls!) ---
  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const bgaBotTex = registerTex(textures.createBGATexture({ variant: 'bottom', ballsPerSide: 10 }));

  const pkgTopMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: bgaTopTex,
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.25,
    })
  );
  const pkgBotMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: bgaBotTex,
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.65,
    })
  );
  const pkgSideMat = registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x263244,
      roughness: 0.42,
      metalness: 0.35,
    })
  );

  // 3 concurrent live packages in the pipeline so motion looks continuous, high-UPH & rich!
  const pkgA = createPackageMesh(pkgTopMat, pkgBotMat, pkgSideMat); // Carried by Picker A (Loader -> Rail Entry)
  const pkgRail = createPackageMesh(pkgTopMat, pkgBotMat, pkgSideMat); // Gliding through Top 3D & 4-Side HEXA
  const pkgB = createPackageMesh(pkgTopMat, pkgBotMat, pkgSideMat); // Carried by Picker B (Rail Exit -> Bottom 3D -> Unloader Bin)
  group.add(pkgA, pkgRail, pkgB);

  // --- 6. Deterministic Synchronized Cycle State ---
  let cyclePhase = 0; // 0..1 continuous loop
  let cycleIndex = 0;
  let activeSortBin = 'good'; // 'good' | 'rework' | 'reject'
  let droppedThisCycle = false;
  let pickedThisCycle = false;
  let lastPkgType = 'bga-lff';

  function chooseSortBin(defectRatePct, idx) {
    // Deterministic high-repeatability pseudo-random distribution matching defectRatePct (0.2% .. 5.0% scaled slightly so user sees occasional rework/reject!)
    const effectiveRate = THREE.MathUtils.clamp((defectRatePct ?? 1.2) / 100, 0.002, 0.25);
    // Boost visual variety gently when user raises defect slider so sorting into amber/red bays is clearly observable
    const visualDefectProb = Math.min(0.65, effectiveRate * 6.5);
    const h = ((idx * 37 + 13) % 100) / 100;
    if (h < visualDefectProb * 0.55) return 'reject';
    if (h < visualDefectProb) return 'rework';
    return 'good';
  }

  function applyPkgVisualType(pkgType) {
    if (pkgType === lastPkgType) return;
    lastPkgType = pkgType;
    let topHex = 0xffffff;
    let sideHex = 0x263244;
    let sx = 1.0;
    let sy = 1.0;
    let sz = 1.0;

    if (pkgType === 'qfn') {
      topHex = 0xd8e2ee;
      sideHex = 0xcbd5e1;
      sx = 0.86;
      sy = 0.82;
      sz = 0.86;
    } else if (pkgType === 'sip') {
      topHex = 0xb4d0eb;
      sideHex = 0x3b4d66;
      sx = 1.14;
      sy = 1.18;
      sz = 1.04;
    } else if (pkgType === 'cis') {
      topHex = 0x9ee7ff;
      sideHex = 0x1f364d;
      sx = 1.06;
      sy = 0.92;
      sz = 0.94;
    }

    for (const p of [pkgA, pkgRail, pkgB]) {
      p.scale.set(sx, sy, sz);
      if (Array.isArray(p.material)) {
        p.material[2]?.color?.setHex(topHex);
        p.material[0]?.color?.setHex(sideHex);
        p.material[1]?.color?.setHex(sideHex);
        p.material[4]?.color?.setHex(sideHex);
        p.material[5]?.color?.setHex(sideHex);
      }
    }
  }

  // Helper to convert desired nozzle tip world Y to carriage local zHead.position.y
  // World Y of nozzle tip = xBridgeGroup.position.y (1.505) + zHead.position.y + (-0.140)
  // => zHead.position.y = targetTipY - 1.365
  const NOZZLE_BASE_WORLD_Y = 1.505 - 0.14;

  function update(simState, dt, hooks = {}) {
    const playing = simState?.playing !== false;
    const speed = THREE.MathUtils.clamp(simState?.speed ?? 1.0, 0.1, 20.0);
    const avi = simState?.avi || {};
    applyPkgVisualType(avi.packageType || 'bga-lff');

    // Scale cycle rate smoothly by simState.speed and uphTarget (normalized around 20,000 UPH)
    const uphScale = THREE.MathUtils.clamp((avi.uphTarget ?? 20500) / 20000, 0.65, 1.55);
    if (playing) {
      const prevPhase = cyclePhase;
      cyclePhase = (cyclePhase + dt * 0.34 * speed * uphScale) % 1.0;
      if (cyclePhase < prevPhase) {
        cycleIndex++;
        activeSortBin = chooseSortBin(avi.defectRatePct ?? 1.2, cycleIndex);
        droppedThisCycle = false;
        pickedThisCycle = false;
      }
    }

    const p = cyclePhase;

    // Target bin Z coordinates (GOOD: +0.28, REWORK: 0.0, REJECT: -0.28)
    const binZ = activeSortBin === 'good' ? 0.28 : activeSortBin === 'rework' ? 0.0 : -0.28;

    // --- A. X-Bridge Y-axis (world Z) Position ---
    // Stays centered at Z = 0.0 during pick / bottom-scan (p: 0.0..0.52),
    // smoothly glides to binZ during sort drop (p: 0.52..0.84), and returns to Z = 0.0 (p: 0.84..1.0).
    let bridgeWorldZ = 0.0;
    if (p >= 0.52 && p < 0.72) {
      bridgeWorldZ = THREE.MathUtils.lerp(0.0, binZ, smoothstep(0.52, 0.72, p));
    } else if (p >= 0.72 && p < 0.84) {
      bridgeWorldZ = binZ;
    } else if (p >= 0.84) {
      bridgeWorldZ = THREE.MathUtils.lerp(binZ, 0.0, smoothstep(0.84, 0.98, p));
    }
    xBridgeGroup.position.z = bridgeWorldZ - 0.068;

    // --- B. Input Picker Carriage A: Loader (-0.57) <-> Rail Entry (-0.38) ---
    let aX = -0.57;
    let aTipY = 1.12;
    let aHolding = false;

    if (p < 0.14) {
      // Descend to pick from Loader Shuttle tray (Y = 0.90)
      const u = smoothstep(0.0, 0.12, p);
      aX = -0.57;
      aTipY = THREE.MathUtils.lerp(1.12, 0.905, u);
      aHolding = p > 0.10;
      if (aHolding && !pickedThisCycle) {
        pickedThisCycle = true;
        hooks.onLoaderPick?.();
      }
    } else if (p < 0.24) {
      // Lift package cleanly from loader
      const u = smoothstep(0.14, 0.24, p);
      aX = -0.57;
      aTipY = THREE.MathUtils.lerp(0.905, 1.12, u);
      aHolding = true;
    } else if (p < 0.42) {
      // High-speed linear X transfer to Inspection Rail Entry (X = -0.38)
      const u = smoothstep(0.24, 0.42, p);
      aX = THREE.MathUtils.lerp(-0.57, -0.38, u);
      aTipY = 1.12;
      aHolding = true;
    } else if (p < 0.54) {
      // Descend & place package onto Inspection Rail Entry (Y = 0.964)
      const u = smoothstep(0.42, 0.52, p);
      aX = -0.38;
      aTipY = THREE.MathUtils.lerp(1.12, DATUM_Y + 0.005, u);
      aHolding = p < 0.50;
    } else if (p < 0.64) {
      // Retract up clear of rail
      const u = smoothstep(0.54, 0.64, p);
      aX = -0.38;
      aTipY = THREE.MathUtils.lerp(DATUM_Y + 0.005, 1.12, u);
      aHolding = false;
    } else {
      // Return smoothly to Loader X = -0.57 while Bridge returns
      const u = smoothstep(0.64, 0.94, p);
      aX = THREE.MathUtils.lerp(-0.38, -0.57, u);
      aTipY = 1.12;
      aHolding = false;
    }

    pickerA.carriage.position.x = aX;
    pickerA.zHead.position.y = aTipY - NOZZLE_BASE_WORLD_Y;
    pickerA.vacLedMat.emissiveIntensity = aHolding ? 1.9 : 0.2;

    if (aHolding) {
      pkgA.visible = true;
      pkgA.position.set(aX, aTipY - 0.004, bridgeWorldZ);
    } else {
      // Resting ready on loader shuttle tray
      pkgA.visible = true;
      pkgA.position.set(-0.57, 0.896, Math.sin(p * Math.PI * 2) * 0.02);
    }

    // --- C. Precision Optical Inspection Rail Shuttle: Entry (-0.38) -> Top 3D (-0.25) -> 4-Side (+0.02) -> Exit (+0.15) ---
    let railX = -0.38;
    let topScanIntensity = 0.25;
    let side4FlashLevel = 0.2;

    if (p < 0.14) {
      // Move from Entry to Top 3D Station
      railX = THREE.MathUtils.lerp(-0.38, -0.25, smoothstep(0.0, 0.14, p));
    } else if (p < 0.40) {
      // Dwell under Top 2D/3D Laser Moiré Station (X = -0.25)
      railX = -0.25;
      topScanIntensity = 1.0;
    } else if (p < 0.54) {
      // Glide smoothly from Top 3D into HEXA 4-Side Prism Turret (X = +0.02)
      railX = THREE.MathUtils.lerp(-0.25, 0.02, smoothstep(0.40, 0.54, p));
      topScanIntensity = 0.45;
    } else if (p < 0.80) {
      // Dwell centered inside 4-Side Prism Turret (4-way strobe flashes!)
      railX = 0.02;
      side4FlashLevel = 1.0;
    } else if (p < 0.92) {
      // Glide out to Rail Exit Handoff (X = +0.15)
      railX = THREE.MathUtils.lerp(0.02, 0.15, smoothstep(0.80, 0.92, p));
      side4FlashLevel = 0.45;
    } else {
      // Quick return of empty boat to Entry (-0.38)
      railX = THREE.MathUtils.lerp(0.15, -0.38, smoothstep(0.92, 1.0, p));
    }

    railBoat.position.x = railX;
    pkgRail.visible = p < 0.92;
    pkgRail.position.set(railX, DATUM_Y + 0.002, 0.0);

    // --- D. Inspect & Sort Picker Carriage B: Rail Exit (+0.15) -> Bottom 3D Hover (+0.29) -> Unloader Bin (+0.74, binZ) ---
    let bX = 0.15;
    let bTipY = 1.12;
    let bHolding = false;
    let bottomScanActive = 0.25;

    if (p < 0.14) {
      // Descend & vacuum-pick from Rail Exit (X = +0.15, Y = 0.965)
      const u = smoothstep(0.0, 0.12, p);
      bX = 0.15;
      bTipY = THREE.MathUtils.lerp(1.12, DATUM_Y + 0.006, u);
      bHolding = p > 0.09;
    } else if (p < 0.26) {
      // Lift slightly and glide straight over Bottom 2D/3D Optical Window (X = +0.29)
      const u = smoothstep(0.14, 0.26, p);
      bX = THREE.MathUtils.lerp(0.15, 0.29, u);
      bTipY = THREE.MathUtils.lerp(DATUM_Y + 0.006, DATUM_Y + 0.036, u);
      bHolding = true;
    } else if (p < 0.50) {
      // Hover cleanly over Station C Inverted Bottom 3D Optics (bottom solder balls fully exposed to upward cone!)
      bX = 0.29;
      bTipY = DATUM_Y + 0.034;
      bHolding = true;
      bottomScanActive = 1.0;
    } else if (p < 0.72) {
      // High-speed travel to target Multi-Bin Unloader X = +0.74 (while Bridge shifts to binZ)
      const u = smoothstep(0.50, 0.72, p);
      bX = THREE.MathUtils.lerp(0.29, 0.74, u);
      bTipY = THREE.MathUtils.lerp(DATUM_Y + 0.034, 1.13, Math.sin(u * Math.PI * 0.5));
      bHolding = true;
    } else if (p < 0.83) {
      // Descend & place sorted package into GOOD / REWORK / REJECT JEDEC tray (Y = 0.985)
      const u = smoothstep(0.72, 0.80, p);
      bX = 0.74;
      bTipY = THREE.MathUtils.lerp(1.13, 0.988, u);
      bHolding = p < 0.79;
      if (!bHolding && !droppedThisCycle) {
        droppedThisCycle = true;
        hooks.onBinDrop?.(activeSortBin);
      }
    } else {
      // Lift & rapid return back to Rail Exit (X = +0.15)
      const u = smoothstep(0.83, 0.98, p);
      bX = THREE.MathUtils.lerp(0.74, 0.15, u);
      bTipY = THREE.MathUtils.lerp(0.988, 1.12, smoothstep(0.83, 0.89, p));
      bHolding = false;
    }

    pickerB.carriage.position.x = bX;
    pickerB.zHead.position.y = bTipY - NOZZLE_BASE_WORLD_Y;
    pickerB.vacLedMat.emissiveIntensity = bHolding ? 1.9 : 0.2;

    // Color-code Picker B LED gently during sort drop so user sees which bin it is sorting to!
    if (bHolding && p >= 0.52) {
      const sortHex = activeSortBin === 'good' ? 0x22c55e : activeSortBin === 'rework' ? 0xf59e0b : 0xef4444;
      pickerB.vacLedMat.color.setHex(sortHex);
      pickerB.vacLedMat.emissive.setHex(sortHex);
    } else {
      pickerB.vacLedMat.color.setHex(0x06e6ff);
      pickerB.vacLedMat.emissive.setHex(0x06e6ff);
    }

    if (bHolding) {
      pkgB.visible = true;
      pkgB.position.set(bX, bTipY - 0.004, bridgeWorldZ);
    } else {
      pkgB.visible = false;
    }

    return {
      cyclePhase: p,
      topScanIntensity,
      side4FlashLevel,
      bottomScanActive,
      activeSortBin,
    };
  }

  return { group, update };
}
