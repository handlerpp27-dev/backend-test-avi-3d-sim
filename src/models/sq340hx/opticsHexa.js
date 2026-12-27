import * as THREE from 'three';

/**
 * Intekplus iPIS-SQ340HX — HEXA 6-Side Optical Inspection Subsystems:
 * 1. `sq340-top-3d-optics`: Top 2D/3D Vision & Laser Moiré Warpage Station (X = -0.25, Z = 0.0)
 * 2. `sq340-side-4-optics`: HEXA 4-Side Angled Prism & Multi-Camera Turret (X = +0.02, Z = 0.0)
 * 3. `sq340-bottom-3d-optics`: Under-Rail Inverted Bottom 2D/3D Solder Ball Station (X = +0.29, Z = 0.0)
 *
 * Package inspection datum plane: Y = 0.96m along Z = 0.0.
 * Granite optical bench surface: Y = 0.84m.
 */

const BENCH_Y = 0.84;
const DATUM_Y = 0.96;

/**
 * Creates a procedural Moiré / structured-light fringe pattern CanvasTexture.
 */
function createMoireGridTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // Outer reticle frame
  ctx.strokeStyle = 'rgba(6, 230, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 232, 232);

  // Fine phase-shifted Moiré interference stripes
  for (let i = 20; i < 236; i += 12) {
    const alpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(i * 0.14));
    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, i);
    ctx.lineTo(240, i);
    ctx.stroke();
  }

  // Precision crosshair
  ctx.strokeStyle = 'rgba(224, 248, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(128, 238);
  ctx.moveTo(18, 128);
  ctx.lineTo(238, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a shimmering 3D BGA Solder Ball Coplanarity Hologram CanvasTexture for Bottom 3D Optics.
 */
function createBallGridHoloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // Subtle radial scan ring
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(6, 230, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 32, 192, 192);

  // BGA solder-ball matrix dots
  const n = 8;
  const step = 168 / (n - 1);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (r >= 3 && r <= 4 && c >= 3 && c <= 4) continue;
      const x = 44 + c * step;
      const y = 44 + r * step;
      ctx.fillStyle = 'rgba(6, 230, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds `sq340-top-3d-optics`:
 * Top 2D/3D Telecentric Camera, Coaxial Dome LED Ring, and 3D Dual-Moiré / Laser Projector
 * with animated cyan scanning laser sheet (`simState.avi.showOptics`).
 */
export function buildTop3DOpticsModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-top-3d-optics';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  const stationX = -0.25;

  // --- 1. Precision Optical Bridge Column & Micrometer Z-Focus Stage (mounted to granite at Z = -0.30) ---
  const columnFoot = geo.makeRoundedBox(0.14, 0.026, 0.14, 0.005, 2, m.frameDark, 'sq340-top-opt-foot');
  columnFoot.position.set(stationX, BENCH_Y + 0.013, -0.28);
  group.add(columnFoot);

  const columnShaft = geo.makeRoundedBox(0.088, 0.52, 0.082, 0.008, 2, m.anodizedSilver, 'sq340-top-opt-column');
  columnShaft.position.set(stationX, BENCH_Y + 0.275, -0.28);
  group.add(columnShaft);

  // Dovetail Z-axis micrometer rail + fine adjustment knob
  const zRail = geo.makeBox(0.042, 0.34, 0.026, m.brushedSteel);
  zRail.position.set(stationX, BENCH_Y + 0.32, -0.232);
  group.add(zRail);

  const microKnob = geo.makeCylinder(0.016, 0.016, 0.032, 14, m.goldPad);
  microKnob.position.set(stationX, BENCH_Y + 0.545, -0.26);
  group.add(microKnob);

  // Cantilever optical head arm reaching forward to Z = 0.0 (stays below Y = 1.40 so gantry clears!)
  const cantileverArm = geo.makeRoundedBox(0.11, 0.048, 0.33, 0.006, 2, m.frameDark, 'sq340-top-opt-arm');
  cantileverArm.position.set(stationX, 1.32, -0.14);
  group.add(cantileverArm);

  // --- 2. High-Resolution Top Telecentric Camera & Stepped Lens Barrel ---
  const camBody = geo.makeRoundedBox(0.072, 0.078, 0.072, 0.008, 2, m.darkMetal, 'sq340-top-camera');
  camBody.position.set(stationX, 1.365, 0.0);
  group.add(camBody);

  // Cyan CoaXPress camera status ring
  const camLed = geo.makeBox(0.076, 0.008, 0.076, m.ledBlue);
  camLed.position.set(stationX, 1.392, 0.0);
  group.add(camLed);

  // Multi-stepped telecentric optical barrel descending to Y = 1.095
  const barrelUpper = geo.makeCylinder(0.031, 0.031, 0.11, 20, m.darkMetal, 'sq340-top-lens-upper');
  barrelUpper.position.set(stationX, 1.245, 0.0);
  group.add(barrelUpper);

  const focusRing = geo.makeCylinder(0.035, 0.035, 0.022, 20, m.anodizedSilver, 'sq340-top-lens-ring');
  focusRing.position.set(stationX, 1.205, 0.0);
  group.add(focusRing);

  const barrelLower = geo.makeCylinder(0.026, 0.022, 0.088, 20, m.darkMetal, 'sq340-top-lens-lower');
  barrelLower.position.set(stationX, 1.148, 0.0);
  group.add(barrelLower);

  // Coated objective front optical glass element
  const lensGlass = geo.makeCylinder(0.019, 0.019, 0.008, 20, m.glassClear);
  lensGlass.position.set(stationX, 1.102, 0.0);
  group.add(lensGlass);

  // --- 3. Coaxial Dome LED Illuminator Ring (Y = 1.07) ---
  const domeHousing = geo.makeCylinder(0.056, 0.068, 0.044, 24, m.anodizedSilver, 'sq340-top-dome-housing');
  domeHousing.position.set(stationX, 1.088, 0.0);
  group.add(domeHousing);

  const domeLedMat = registerMat(textures.createLedMaterial(0x7ceeff, 1.25));
  const domeLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.007, 10, 28), domeLedMat);
  domeLedRing.rotation.x = Math.PI / 2;
  domeLedRing.position.set(stationX, 1.066, 0.0);
  group.add(domeLedRing);

  // --- 4. Dual-Moiré / 3D Structured-Light Laser Projector (angled 30° at +X/-X off-axis) ---
  const projGroup = new THREE.Group();
  projGroup.name = 'sq340-top-laser-projector';
  projGroup.position.set(stationX - 0.085, 1.18, 0.045);
  projGroup.rotation.z = 0.56;
  projGroup.rotation.x = -0.24;

  const projBody = geo.makeRoundedBox(0.044, 0.086, 0.044, 0.006, 2, m.frameDark);
  projGroup.add(projBody);

  const projNozzle = geo.makeCylinder(0.016, 0.013, 0.032, 16, m.brushedSteel);
  projNozzle.position.y = -0.056;
  projGroup.add(projNozzle);

  const projTipLed = geo.makeCylinder(0.011, 0.011, 0.006, 16, m.ledBlue);
  projTipLed.position.y = -0.072;
  projGroup.add(projTipLed);
  group.add(projGroup);

  // --- 5. Animated Cyan Laser Scanning Sheet & Moiré Projection Grid (`simState.avi.showOptics`) ---
  const laserSheetGroup = new THREE.Group();
  laserSheetGroup.name = 'sq340-top-laser-sheet';

  // Crisp translucent fan-beam laser sheet descending from projector onto package at DATUM_Y
  const fanShape = new THREE.BufferGeometry();
  const fanVerts = new Float32Array([
    0.0, 0.0, 0.0, // emitter apex
    -0.042, -0.175, -0.045,
    -0.042, -0.175, 0.045,
  ]);
  fanShape.setAttribute('position', new THREE.BufferAttribute(fanVerts, 3));
  fanShape.computeVertexNormals();

  const laserSheetMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const laserFan = new THREE.Mesh(fanShape, laserSheetMat);
  laserFan.position.set(stationX - 0.042, 1.135, 0.0);
  laserFan.rotation.z = 0.46;
  laserSheetGroup.add(laserFan);

  // Bright cyan horizontal laser scan line sweeping smoothly across package top
  const scanLineMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x99f6ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.003, 0.068), scanLineMat);
  scanLine.position.set(stationX, DATUM_Y + 0.008, 0.0);
  laserSheetGroup.add(scanLine);

  // Projected 3D Moiré fringe reticle right on top of the inspection zone
  const moireTex = registerTex(createMoireGridTexture());
  const moireMat = registerMat(
    new THREE.MeshBasicMaterial({
      map: moireTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const moirePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.068), moireMat);
  moirePlane.rotation.x = -Math.PI / 2;
  moirePlane.position.set(stationX, DATUM_Y + 0.006, 0.0);
  laserSheetGroup.add(moirePlane);

  group.add(laserSheetGroup);

  // Precision Ceramic Inspection Nest Pedestal underneath Station A
  const nestPedestal = geo.makeCylinder(0.036, 0.044, 0.105, 18, m.frameDark, 'sq340-top-nest');
  nestPedestal.position.set(stationX, BENCH_Y + 0.0525, 0.0);
  group.add(nestPedestal);

  const nestTopPlate = geo.makeBox(0.064, 0.012, 0.064, m.enamelWhite);
  nestTopPlate.position.set(stationX, DATUM_Y - 0.009, 0.0);
  group.add(nestTopPlate);

  let animTime = 0;

  function update(simState, dt, scanActive = 1.0) {
    animTime += dt;
    const showOptics = simState?.avi?.showOptics !== false;
    laserSheetGroup.visible = showOptics;

    const intensity = THREE.MathUtils.clamp(scanActive, 0.2, 1.0);
    domeLedMat.emissiveIntensity = showOptics ? 0.75 + intensity * 1.15 : 0.22;

    if (showOptics) {
      const sweep = Math.sin(animTime * 9.5) * 0.026;
      scanLine.position.x = stationX + sweep;
      laserFan.position.x = stationX - 0.042 + sweep * 0.45;
      laserSheetMat.opacity = (0.26 + 0.34 * intensity) * (0.85 + 0.15 * Math.sin(animTime * 22));
      scanLineMat.opacity = 0.55 + 0.45 * intensity;
      moireMat.opacity = 0.25 + 0.52 * intensity;
    }
  }

  return { group, update };
}

/**
 * Builds `sq340-side-4-optics`:
 * HEXA 4-Side Inspection Module — 4-directional angled optical prisms/mirrors,
 * 4 telecentric side-camera barrels arranged on a precision octagonal turret,
 * and animated 4-way strobe flashes detecting side cracks/chipping/delamination!
 */
export function buildSide4OpticsModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-side-4-optics';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };

  const stationX = 0.02;

  // --- 1. Central Precision Vacuum Inspection Chuck Pedestal ---
  const chuckBase = geo.makeCylinder(0.056, 0.068, 0.032, 24, m.frameDark, 'sq340-side4-base');
  chuckBase.position.set(stationX, BENCH_Y + 0.016, 0.0);
  group.add(chuckBase);

  const chuckStem = geo.makeCylinder(0.022, 0.026, 0.088, 18, m.brushedSteel, 'sq340-side4-stem');
  chuckStem.position.set(stationX, BENCH_Y + 0.072, 0.0);
  group.add(chuckStem);

  const chuckHead = geo.makeBox(0.044, 0.012, 0.044, m.darkMetal, 'sq340-side4-chuck');
  chuckHead.position.set(stationX, DATUM_Y - 0.008, 0.0);
  group.add(chuckHead);

  // --- 2. Rear Structural Turret Support Pillar & Octagonal Optical Ring ---
  const turretPost = geo.makeRoundedBox(0.074, 0.44, 0.068, 0.008, 2, m.anodizedSilver, 'sq340-side4-post');
  turretPost.position.set(stationX, BENCH_Y + 0.22, -0.28);
  group.add(turretPost);

  const turretArm = geo.makeBox(0.084, 0.036, 0.28, m.frameDark);
  turretArm.position.set(stationX, 1.24, -0.15);
  group.add(turretArm);

  // Precision Anodized-Silver Octagonal Camera Turret Ring centered above Station B (Y = 1.22)
  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 12, 8), m.anodizedSilver);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.rotation.z = Math.PI / 8;
  turretRing.position.set(stationX, 1.22, 0.0);
  turretRing.castShadow = true;
  group.add(turretRing);

  // --- 3. 4-Directional Angled Optical Prisms, Side Cameras & Strobe Flash Beams ---
  // Positioned at diagonal quadrants (45°, 135°, 225°, 315°) so front view sees straight into the prism ring
  // AND the linear inspection rail along X passes cleanly between them with zero obstruction!
  const quadrantAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const strobeLedMats = [];
  const strobeBeamMats = [];
  const strobeBeamGroup = new THREE.Group();
  strobeBeamGroup.name = 'sq340-side4-strobe-beams';

  const prismGlassMat = registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2f0ff,
      metalness: 0.12,
      roughness: 0.04,
      transparent: true,
      opacity: 0.68,
      ior: 1.52,
    })
  );

  quadrantAngles.forEach((angle, idx) => {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // A. Angled 45° Optical Prism Mirror Assembly surrounding package at radius 0.072m
    const prismMount = new THREE.Group();
    prismMount.position.set(stationX + cosA * 0.072, DATUM_Y + 0.012, sinA * 0.072);
    prismMount.rotation.y = -angle;

    // Machined dark-metal prism holder bracket rising from lower ring
    const holderStem = geo.makeBox(0.014, 0.105, 0.022, m.frameDark);
    holderStem.position.set(0.018, -0.056, 0);
    prismMount.add(holderStem);

    // 45° Precision Glass Prism Block
    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.036), prismGlassMat);
    prism.rotation.z = Math.PI / 4;
    prism.castShadow = false;
    prismMount.add(prism);

    // Reflective chrome mirror backing behind prism
    const backing = geo.makeBox(0.006, 0.032, 0.038, m.brushedSteel);
    backing.position.set(0.012, 0.002, 0);
    backing.rotation.z = Math.PI / 4;
    prismMount.add(backing);

    // Side Strobe LED Bar right next to each prism
    const sLedMat = registerMat(textures.createLedMaterial(0x38bdf8, 1.0));
    const strobeBar = geo.makeBox(0.012, 0.014, 0.036, sLedMat, `sq340-side4-strobe-led-${idx}`);
    strobeBar.position.set(0.01, 0.028, 0);
    prismMount.add(strobeBar);
    strobeLedMats.push(sLedMat);

    group.add(prismMount);

    // B. Telecentric Side-Inspection Camera Barrel mounted on octagonal turret aiming down-inward at prism
    const camGroup = new THREE.Group();
    camGroup.position.set(stationX + cosA * 0.115, 1.22, sinA * 0.115);
    camGroup.rotation.y = -angle;
    camGroup.rotation.z = 0.28; // tilted inward toward prism

    const camHead = geo.makeRoundedBox(0.044, 0.052, 0.044, 0.006, 2, m.darkMetal, `sq340-side4-cam-${idx}`);
    camHead.position.y = 0.032;
    camGroup.add(camHead);

    const sideLens = geo.makeCylinder(0.017, 0.015, 0.068, 16, m.frameDark);
    sideLens.position.y = -0.026;
    camGroup.add(sideLens);

    const sideRing = geo.makeCylinder(0.019, 0.019, 0.01, 16, m.anodizedSilver);
    sideRing.position.y = -0.018;
    camGroup.add(sideRing);

    group.add(camGroup);

    // C. Animated Strobe Flash Cone converging horizontally from prism onto the package sidewall
    const beamMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x22d3ee : 0xbae6fd,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beamGeo = new THREE.ConeGeometry(0.022, 0.058, 12, 1, true);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(stationX + cosA * 0.042, DATUM_Y + 0.01, sinA * 0.042);
    // Point cone tip toward package center
    beam.lookAt(stationX, DATUM_Y + 0.008, 0.0);
    beam.rotateX(Math.PI / 2);
    strobeBeamGroup.add(beam);
    strobeBeamMats.push(beamMat);
  });

  group.add(strobeBeamGroup);

  let animTime = 0;

  function update(simState, dt, flashLevel = 0.5) {
    animTime += dt;
    const showOptics = simState?.avi?.showOptics !== false;
    strobeBeamGroup.visible = showOptics;

    for (let i = 0; i < 4; i++) {
      // Rapid 4-way alternating + simultaneous strobe pattern characteristic of HEXA 4-side AVI
      const seqWave = Math.pow(Math.max(0, Math.sin(animTime * 16.0 - i * 1.15)), 4);
      const pulse = THREE.MathUtils.clamp(flashLevel * (0.35 + 0.65 * seqWave), 0.12, 1.0);

      strobeLedMats[i].emissiveIntensity = showOptics ? 0.5 + pulse * 2.4 : 0.15;
      strobeBeamMats[i].opacity = showOptics ? 0.08 + pulse * 0.58 : 0.0;
    }
  }

  return { group, update };
}

/**
 * Builds `sq340-bottom-3d-optics`:
 * Under-Rail Inverted Bottom 2D/3D Solder Ball Inspection Station (X = +0.29, Z = 0.0).
 * Nestled inside the machined granite bench aperture with upward coaxial & low-angle ring LEDs,
 * inverted telecentric lens barrel, upward illumination cone, and shimmering 3D solder-ball grid hologram.
 */
export function buildBottom3DOpticsModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-bottom-3d-optics';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  const stationX = 0.29;

  // --- 1. Machined Granite Aperture Collar & Sapphire Optical Window (Y = 0.845) ---
  const collarPlate = geo.makeRoundedBox(0.22, 0.018, 0.22, 0.005, 2, m.anodizedSilver, 'sq340-bottom-collar');
  collarPlate.position.set(stationX, BENCH_Y + 0.005, 0.0);
  group.add(collarPlate);

  // Dark inner recess ring
  const apertureBezel = geo.makeCylinder(0.072, 0.076, 0.026, 24, m.frameDark, 'sq340-bottom-bezel');
  apertureBezel.position.set(stationX, BENCH_Y + 0.014, 0.0);
  group.add(apertureBezel);

  // Sapphire protective optical window
  const sapphireGlass = geo.makeCylinder(0.056, 0.056, 0.008, 24, m.glassClear, 'sq340-bottom-window');
  sapphireGlass.position.set(stationX, BENCH_Y + 0.024, 0.0);
  group.add(sapphireGlass);

  // --- 2. Dual-Tier Low-Angle & Coaxial Upward Ring LED Illuminators ---
  const lowAngleRingMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
  const lowAngleRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.007, 10, 28), lowAngleRingMat);
  lowAngleRing.rotation.x = Math.PI / 2;
  lowAngleRing.position.set(stationX, BENCH_Y + 0.032, 0.0);
  group.add(lowAngleRing);

  const highAngleRingMat = registerMat(textures.createLedMaterial(0x38bdf8, 1.3));
  const highAngleRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0055, 10, 24), highAngleRingMat);
  highAngleRing.rotation.x = Math.PI / 2;
  highAngleRing.position.set(stationX, BENCH_Y + 0.025, 0.0);
  group.add(highAngleRing);

  // --- 3. Under-Bench Inverted Telecentric 3D Optical Head & Cradle (Y: 0.56..0.82) ---
  // 4 stainless suspension rods hanging cleanly beneath the granite aperture
  for (const [rx, rz] of [
    [-0.075, -0.075],
    [0.075, -0.075],
    [-0.075, 0.075],
    [0.075, 0.075],
  ]) {
    const rod = geo.makeCylinder(0.008, 0.008, 0.26, 10, m.brushedSteel);
    rod.position.set(stationX + rx, 0.71, rz);
    group.add(rod);
  }

  const bottomPlate = geo.makeRoundedBox(0.18, 0.022, 0.18, 0.006, 2, m.anodizedSilver);
  bottomPlate.position.set(stationX, 0.585, 0.0);
  group.add(bottomPlate);

  // Inverted upward-pointing telecentric optical barrel
  const invLensUpper = geo.makeCylinder(0.034, 0.038, 0.09, 20, m.darkMetal, 'sq340-bottom-lens-upper');
  invLensUpper.position.set(stationX, 0.77, 0.0);
  group.add(invLensUpper);

  const invFocusRing = geo.makeCylinder(0.042, 0.042, 0.022, 20, m.anodizedSilver);
  invFocusRing.position.set(stationX, 0.725, 0.0);
  group.add(invFocusRing);

  const invCameraBody = geo.makeRoundedBox(0.088, 0.088, 0.088, 0.008, 2, m.darkMetal, 'sq340-bottom-camera');
  invCameraBody.position.set(stationX, 0.645, 0.0);
  group.add(invCameraBody);

  // Angled 3D Moiré bottom projector module tucked next to inverted camera
  const botProj = geo.makeRoundedBox(0.042, 0.068, 0.042, 0.006, 2, m.accentTeal);
  botProj.position.set(stationX + 0.056, 0.72, 0.035);
  botProj.rotation.z = 0.42;
  group.add(botProj);

  // --- 4. Upward Illumination Cone & Shimmering 3D BGA Solder-Ball Hologram Grid ---
  const opticsEffectGroup = new THREE.Group();
  opticsEffectGroup.name = 'sq340-bottom-upward-cone';

  // Inverted translucent cyan-blue illumination cone projecting UP from sapphire window to Y = 0.99
  const coneMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const upCone = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.062, 0.135, 24, 1, true), coneMat);
  upCone.position.set(stationX, BENCH_Y + 0.095, 0.0);
  opticsEffectGroup.add(upCone);

  // Floating 3D Solder-Ball Coplanarity Scan Hologram Grid right beneath the hovered package
  const holoTex = registerTex(createBallGridHoloTexture());
  const holoMat = registerMat(
    new THREE.MeshBasicMaterial({
      map: holoTex,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const holoGrid = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.084), holoMat);
  holoGrid.rotation.x = -Math.PI / 2;
  holoGrid.position.set(stationX, DATUM_Y - 0.006, 0.0);
  opticsEffectGroup.add(holoGrid);

  // Secondary subtle Z-height scan ring oscillating vertically inside the cone
  const zRingMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const zScanRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0025, 8, 28), zRingMat);
  zScanRing.rotation.x = Math.PI / 2;
  zScanRing.position.set(stationX, BENCH_Y + 0.09, 0.0);
  opticsEffectGroup.add(zScanRing);

  group.add(opticsEffectGroup);

  let animTime = 0;

  function update(simState, dt, bottomActive = 0.5) {
    animTime += dt;
    const showOptics = simState?.avi?.showOptics !== false;
    opticsEffectGroup.visible = showOptics;

    const lvl = THREE.MathUtils.clamp(bottomActive, 0.2, 1.0);
    lowAngleRingMat.emissiveIntensity = showOptics ? 0.8 + lvl * 1.6 : 0.2;
    highAngleRingMat.emissiveIntensity = showOptics ? 0.7 + lvl * 1.4 : 0.18;

    if (showOptics) {
      const osc = 0.5 + 0.5 * Math.sin(animTime * 8.5);
      coneMat.opacity = 0.14 + 0.24 * lvl * (0.8 + 0.2 * osc);
      holoMat.opacity = 0.28 + 0.58 * lvl;
      holoGrid.rotation.z = animTime * 0.45;
      zScanRing.position.y = BENCH_Y + 0.045 + osc * 0.105;
      zRingMat.opacity = 0.35 + 0.55 * lvl;
    }
  }

  return { group, update };
}
