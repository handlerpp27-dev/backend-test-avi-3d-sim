import * as THREE from 'three';

/**
 * Intekplus iPIS-SQ340HX — JEDEC Tray Loader Stackers & Shuttle (`sq340-loader-stackers`)
 * and Multi-Bin Sorter Unloader Stackers: GOOD / REWORK / REJECT (`sq340-sorter-unloader`).
 *
 * Mounted on the Granite Optical Bench (Y = 0.84m).
 * Left Loader Zone:  X ∈ [-0.94, -0.46]
 * Right Sorter Zone: X ∈ [+0.46, +0.94]
 */

/**
 * Builds a single realistic matte-black ESD JEDEC Tray populated with semiconductor packages.
 * Dimensions: 0.24m (X) × 0.011m (Y) × 0.145m (Z) — crisp scale matching 1u = 1m bench layout.
 */
function createJedecTray(geo, m, pkgMat, rows = 3, cols = 5, fillRatio = 1.0) {
  const tray = new THREE.Group();
  const W = 0.23;
  const H = 0.011;
  const D = 0.142;

  // Outer perimeter ESD matte-black frame
  const base = geo.makeBox(W, H * 0.55, D, m.trayBlack);
  base.position.y = H * 0.275;
  tray.add(base);

  const rimT = 0.008;
  const rimH = H * 0.45;
  const frontRim = geo.makeBox(W, rimH, rimT, m.trayBlack);
  frontRim.position.set(0, H * 0.775, D * 0.5 - rimT * 0.5);
  tray.add(frontRim);

  const backRim = geo.makeBox(W, rimH, rimT, m.trayBlack);
  backRim.position.set(0, H * 0.775, -D * 0.5 + rimT * 0.5);
  tray.add(backRim);

  const leftRim = geo.makeBox(rimT, rimH, D - rimT * 2, m.trayBlack);
  leftRim.position.set(-W * 0.5 + rimT * 0.5, H * 0.775, 0);
  tray.add(leftRim);

  const rightRim = geo.makeBox(rimT, rimH, D - rimT * 2, m.trayBlack);
  rightRim.position.set(W * 0.5 - rimT * 0.5, H * 0.775, 0);
  tray.add(rightRim);

  // Pin-1 orientation chamfer marker (subtle silver stripe on corner)
  const orientMark = geo.makeBox(0.018, 0.003, 0.008, m.anodizedSilver);
  orientMark.position.set(-W * 0.5 + 0.016, H + 0.001, D * 0.5 - 0.008);
  tray.add(orientMark);

  // Populated IC Packages in pocket matrix
  const totalPockets = rows * cols;
  const populated = Math.max(0, Math.round(totalPockets * fillRatio));
  const pkgMeshes = [];

  if (populated > 0) {
    const usableW = W - 0.036;
    const usableD = D - 0.032;
    const stepX = usableW / cols;
    const stepZ = usableD / rows;
    const pkgW = stepX * 0.72;
    const pkgD = stepZ * 0.72;

    const pkgGeo = new THREE.BoxGeometry(pkgW, 0.0055, pkgD);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx >= populated) break;
        const px = -usableW * 0.5 + (c + 0.5) * stepX;
        const pz = -usableD * 0.5 + (r + 0.5) * stepZ;
        const chip = new THREE.Mesh(pkgGeo, pkgMat);
        chip.position.set(px, H * 0.85, pz);
        chip.castShadow = true;
        chip.receiveShadow = true;
        tray.add(chip);
        pkgMeshes.push(chip);
        idx++;
      }
    }
  }

  tray.userData.pkgMeshes = pkgMeshes;
  return tray;
}

/**
 * Builds `sq340-loader-stackers`:
 * Left-side Dual JEDEC Tray Elevator Stackers (Active Feed + Standby Buffer)
 * + Horizontal Precision Tray Shuttle Stage presenting packages at X = -0.57, Z = 0.0.
 */
export function buildLoaderStackersModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-loader-stackers';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  // Shared top-surface textured package material for trays
  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const pkgTrayMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: bgaTopTex,
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.24,
    })
  );

  const benchY = 0.84;

  // --- 1. Dual JEDEC Tray Elevator Stacker Towers (X = -0.82, Z = +0.20 & Z = -0.20) ---
  const stackerFrameBase = geo.makeRoundedBox(0.30, 0.022, 0.72, 0.006, 2, m.frameDark, 'sq340-loader-base');
  stackerFrameBase.position.set(-0.82, benchY + 0.011, 0);
  group.add(stackerFrameBase);

  const stackZPositions = [
    { z: 0.20, name: 'active-feed', trayCount: 7 },
    { z: -0.20, name: 'buffer-stack', trayCount: 9 },
  ];

  const elevatorCarriages = [];
  const allTrayPkgMeshes = [];

  stackZPositions.forEach((cfg) => {
    const stacker = new THREE.Group();
    stacker.name = `sq340-loader-${cfg.name}`;
    stacker.position.set(-0.82, benchY + 0.022, cfg.z);

    // 4 Corner Anodized-Silver Vertical Guide Columns
    const guideH = 0.44;
    for (const [gx, gz] of [
      [-0.125, -0.082],
      [0.125, -0.082],
      [-0.125, 0.082],
      [0.125, 0.082],
    ]) {
      const post = geo.makeBox(0.016, guideH, 0.016, m.anodizedSilver);
      post.position.set(gx, guideH * 0.5, gz);
      stacker.add(post);
    }

    // Precision Brushed Steel Lead-Screw & Rubber Timing Elevator Belts on outer edges
    for (const bx of [-0.138, 0.138]) {
      const belt = geo.makeBox(0.008, guideH - 0.03, 0.018, m.rubberDark);
      belt.position.set(bx, guideH * 0.5, 0);
      stacker.add(belt);

      // Top & bottom timing pulleys
      for (const py of [0.025, guideH - 0.025]) {
        const pulley = geo.makeCylinder(0.014, 0.014, 0.022, 12, m.brushedSteel);
        pulley.rotation.x = Math.PI / 2;
        pulley.position.set(bx, py, 0);
        stacker.add(pulley);
      }
    }

    // Top cross-header frame with bay status LED
    const topCap = geo.makeBox(0.28, 0.018, 0.185, m.frameDark);
    topCap.position.set(0, guideH + 0.009, 0);
    stacker.add(topCap);

    // Elevator Tray Stack Carriage
    const carriage = new THREE.Group();
    const plate = geo.makeBox(0.245, 0.01, 0.155, m.brushedSteel);
    plate.position.y = 0.005;
    carriage.add(plate);

    for (let t = 0; t < cfg.trayCount; t++) {
      const tray = createJedecTray(geo, m, pkgTrayMat, 3, 5, t === cfg.trayCount - 1 ? 0.85 : 1.0);
      tray.position.y = 0.012 + t * 0.0145;
      carriage.add(tray);
      allTrayPkgMeshes.push(...tray.userData.pkgMeshes);
    }
    carriage.position.y = 0.035;
    stacker.add(carriage);
    elevatorCarriages.push({ carriage, baseY: 0.035, isPrimary: cfg.z > 0 });

    group.add(stacker);
  });

  // Loader Bay Status LED Strip & Label
  const loaderLedMat = registerMat(textures.createLedMaterial(0x38bdf8, 1.4));
  const loaderLedBar = geo.makeBox(0.24, 0.012, 0.014, loaderLedMat, 'sq340-loader-led');
  loaderLedBar.position.set(-0.82, benchY + 0.475, 0.305);
  group.add(loaderLedBar);

  const loaderLabelTex = registerTex(
    textures.createLabelTexture({
      brand: 'JEDEC LOADER',
      subtitle: 'DUAL STACKER',
      bg: '#0c1829',
      accent: '#38bdf8',
      width: 256,
      height: 80,
    })
  );
  const loaderLabelMat = registerMat(new THREE.MeshStandardMaterial({ map: loaderLabelTex, roughness: 0.3 }));
  const loaderLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.064), loaderLabelMat);
  loaderLabel.position.set(-0.82, benchY + 0.06, 0.365);
  group.add(loaderLabel);

  // --- 2. Horizontal Tray Shuttle Transfer Stage (X = -0.57, Z = 0.0) ---
  const shuttleRailsGroup = new THREE.Group();
  shuttleRailsGroup.name = 'sq340-loader-shuttle';

  // Twin brushed steel precision linear guide rails along Z
  for (const rx of [-0.66, -0.48]) {
    const railBase = geo.makeBox(0.022, 0.022, 0.62, m.frameDark);
    railBase.position.set(rx, benchY + 0.011, 0);
    shuttleRailsGroup.add(railBase);

    const railRod = geo.makeBox(0.012, 0.012, 0.60, m.brushedSteel);
    railRod.position.set(rx, benchY + 0.026, 0);
    shuttleRailsGroup.add(railRod);
  }

  // Active Shuttle Tray Carrier Table (slides smoothly along Z to index rows for Picker A!)
  const shuttleTable = new THREE.Group();
  shuttleTable.position.set(-0.57, benchY + 0.036, 0.0);

  const tableBed = geo.makeRoundedBox(0.25, 0.016, 0.168, 0.004, 2, m.anodizedSilver, 'sq340-shuttle-bed');
  shuttleTable.add(tableBed);

  // Pneumatic tray corner clamps
  for (const [cx, cz] of [
    [-0.122, -0.078],
    [0.122, -0.078],
    [-0.122, 0.078],
    [0.122, 0.078],
  ]) {
    const clamp = geo.makeBox(0.016, 0.024, 0.016, m.accentTeal);
    clamp.position.set(cx, 0.012, cz);
    shuttleTable.add(clamp);
  }

  // Active JEDEC Tray loaded on shuttle stage
  const activeTray = createJedecTray(geo, m, pkgTrayMat, 3, 5, 1.0);
  activeTray.position.y = 0.009;
  shuttleTable.add(activeTray);
  allTrayPkgMeshes.push(...activeTray.userData.pkgMeshes);

  // Subtle tray-alignment sensor bracket
  const sensorBar = geo.makeBox(0.018, 0.052, 0.024, m.frameDark);
  sensorBar.position.set(-0.135, 0.028, 0);
  shuttleTable.add(sensorBar);

  const sensorLed = geo.makeBox(0.008, 0.008, 0.012, m.ledGreen);
  sensorLed.position.set(-0.135, 0.052, 0.012);
  shuttleTable.add(sensorLed);

  shuttleRailsGroup.add(shuttleTable);
  group.add(shuttleRailsGroup);

  let lastPackageType = 'bga-lff';
  let pulseTimer = 0;

  function applyPackageStyle(pkgType) {
    if (pkgType === lastPackageType) return;
    lastPackageType = pkgType;
    let hex = 0xffffff;
    let metal = 0.24;
    if (pkgType === 'qfn') {
      hex = 0xcbd5e1;
      metal = 0.45;
    } else if (pkgType === 'sip') {
      hex = 0xa7c7e7;
      metal = 0.35;
    } else if (pkgType === 'cis') {
      hex = 0x93e2ff;
      metal = 0.65;
    }
    for (const chip of allTrayPkgMeshes) {
      if (chip.material) {
        chip.material.color.setHex(hex);
        chip.material.metalness = metal;
      }
    }
  }

  function triggerPickPulse() {
    pulseTimer = 0.25;
  }

  function update(simState, dt, cyclePhase = 0) {
    const pkgType = simState?.avi?.packageType || 'bga-lff';
    applyPackageStyle(pkgType);

    if (pulseTimer > 0) {
      pulseTimer = Math.max(0, pulseTimer - dt);
    }

    // Subtle synchronized Z-index micro-motion of active shuttle table & elevator lift
    const indexStep = Math.sin(cyclePhase * Math.PI * 2) * 0.032;
    shuttleTable.position.z = indexStep;

    elevatorCarriages.forEach((ec) => {
      if (ec.isPrimary) {
        ec.carriage.position.y = ec.baseY + (0.5 + 0.5 * Math.sin(cyclePhase * Math.PI * 2)) * 0.035;
      }
    });

    loaderLedMat.emissiveIntensity = 1.15 + (pulseTimer > 0 ? 1.3 : 0.2 * Math.sin(cyclePhase * Math.PI * 4));
  }

  return { group, update, triggerPickPulse };
}

/**
 * Builds `sq340-sorter-unloader`:
 * Right-side Multi-Bin Unloader Stackers — dedicated GOOD (Green), REWORK (Amber),
 * and REJECT (Red) JEDEC tray bays with color-coded bay LEDs and animated sort feedback.
 */
export function buildSorterUnloaderModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-sorter-unloader';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const pkgTrayMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: bgaTopTex,
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.24,
    })
  );

  const benchY = 0.84;

  // Common right-side sorter base manifold plate
  const sorterBase = geo.makeRoundedBox(0.38, 0.022, 0.92, 0.008, 2, m.frameDark, 'sq340-sorter-base');
  sorterBase.position.set(0.74, benchY + 0.011, 0);
  group.add(sorterBase);

  // Three dedicated Multi-Bin Unloader Stacker Bays: GOOD (+Z front), REWORK (center), REJECT (-Z rear)
  const binConfigs = [
    {
      id: 'good',
      label: 'GOOD · PASS',
      sub: 'BIN 1',
      z: 0.28,
      hex: 0x22c55e,
      accentCss: '#22c55e',
      trayCount: 8,
      fillRatio: 0.9,
    },
    {
      id: 'rework',
      label: 'REWORK',
      sub: 'BIN 2',
      z: 0.0,
      hex: 0xf59e0b,
      accentCss: '#f59e0b',
      trayCount: 4,
      fillRatio: 0.55,
    },
    {
      id: 'reject',
      label: 'REJECT · NG',
      sub: 'BIN 3',
      z: -0.28,
      hex: 0xef4444,
      accentCss: '#ef4444',
      trayCount: 3,
      fillRatio: 0.4,
    },
  ];

  const binControllers = {};
  const allSorterPkgMeshes = [];

  binConfigs.forEach((cfg) => {
    const bay = new THREE.Group();
    bay.name = `sq340-unloader-${cfg.id}`;
    bay.position.set(0.74, benchY + 0.022, cfg.z);

    // 4 vertical elevator guide posts
    const postH = 0.32;
    for (const [gx, gz] of [
      [-0.135, -0.088],
      [0.135, -0.088],
      [-0.135, 0.088],
      [0.135, 0.088],
    ]) {
      const post = geo.makeBox(0.015, postH, 0.015, m.anodizedSilver);
      post.position.set(gx, postH * 0.5, gz);
      bay.add(post);
    }

    // Side elevator lead rail
    const sideRail = geo.makeBox(0.012, postH, 0.022, m.frameMid);
    sideRail.position.set(0.148, postH * 0.5, 0);
    bay.add(sideRail);

    // Stacked JEDEC Trays inside this bin
    const stack = new THREE.Group();
    const liftPlate = geo.makeBox(0.242, 0.008, 0.152, m.brushedSteel);
    liftPlate.position.y = 0.004;
    stack.add(liftPlate);

    for (let t = 0; t < cfg.trayCount; t++) {
      const isTop = t === cfg.trayCount - 1;
      const tray = createJedecTray(geo, m, pkgTrayMat, 3, 5, isTop ? cfg.fillRatio : 1.0);
      tray.position.y = 0.01 + t * 0.014;
      stack.add(tray);
      allSorterPkgMeshes.push(...tray.userData.pkgMeshes);
    }
    // Raise carriage so top receiving tray sits consistently around Y = 0.96 (world Y) for crisp picker drops
    const topTrayLocalY = 0.01 + (cfg.trayCount - 1) * 0.014;
    const targetTopLocalY = 0.115;
    stack.position.y = Math.max(0.015, targetTopLocalY - topTrayLocalY);
    bay.add(stack);

    // Color-coded Bay LED Indicator Strip along outer (+X) & front/top edge
    const sideLedMat = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const sideLed = geo.makeBox(0.014, 0.018, 0.175, sideLedMat, `sq340-bin-led-${cfg.id}`);
    sideLed.position.set(0.152, postH - 0.015, 0);
    bay.add(sideLed);

    const innerLedMat = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const innerLed = geo.makeBox(0.26, 0.012, 0.012, innerLedMat);
    innerLed.position.set(0, 0.014, 0.092);
    bay.add(innerLed);

    // Bin identification nameplate facing +X / +Z
    const badgeTex = registerTex(
      textures.createLabelTexture({
        brand: cfg.label,
        subtitle: cfg.sub,
        bg: '#0c1524',
        accent: cfg.accentCss,
        width: 256,
        height: 76,
      })
    );
    const badgeMat = registerMat(new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.3 }));
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.048), badgeMat);
    badge.rotation.y = Math.PI / 2;
    badge.position.set(0.16, 0.06, 0);
    bay.add(badge);

    // Front-facing mini color badge on GOOD bay for direct front-view legibility
    if (cfg.id === 'good') {
      const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.058), badgeMat);
      frontBadge.position.set(0, 0.055, 0.102);
      bay.add(frontBadge);
    }

    group.add(bay);
    binControllers[cfg.id] = {
      ledMeshes: [sideLed, innerLed],
      stack,
      baseY: stack.position.y,
      pulse: 0,
      worldDropPos: new THREE.Vector3(0.74, benchY + 0.022 + stack.position.y + topTrayLocalY + 0.016, cfg.z),
    };
  });

  function triggerBinPulse(binId) {
    const ctrl = binControllers[binId] || binControllers.good;
    if (ctrl) {
      ctrl.pulse = 1.0;
    }
  }

  function getBinDropPosition(binId) {
    return (binControllers[binId] || binControllers.good).worldDropPos;
  }

  let lastPkg = 'bga-lff';

  function update(simState, dt) {
    const pkgType = simState?.avi?.packageType || 'bga-lff';
    if (pkgType !== lastPkg) {
      lastPkg = pkgType;
      const hex = pkgType === 'qfn' ? 0xcbd5e1 : pkgType === 'sip' ? 0xa7c7e7 : pkgType === 'cis' ? 0x93e2ff : 0xffffff;
      for (const chip of allSorterPkgMeshes) {
        if (chip.material) chip.material.color.setHex(hex);
      }
    }

    for (const ctrl of Object.values(binControllers)) {
      if (ctrl.pulse > 0) {
        ctrl.pulse = Math.max(0, ctrl.pulse - dt * 2.8);
      }
      const intensity = 1.1 + ctrl.pulse * 2.4;
      for (const lm of ctrl.ledMeshes) {
        if (lm.material && 'emissiveIntensity' in lm.material) {
          lm.material.emissiveIntensity = intensity;
        }
      }
      ctrl.stack.position.y = ctrl.baseY - ctrl.pulse * 0.004;
    }
  }

  return { group, update, triggerBinPulse, getBinDropPosition };
}
