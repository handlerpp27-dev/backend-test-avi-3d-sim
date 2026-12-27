import * as THREE from 'three';
import {
  createSharedMaterials,
  createLabelTexture,
  createBGATexture,
  createLedMaterial,
} from '../shared/materials.js';
import * as defaultGeoUtils from '../shared/geometryUtils.js';

/**
 * HYBRID-HTV (512P Handler + Dual-Lane 32k UPH 6-Side HEXA AVI) — Zone 4:
 *   - `htv-granite-isolator`: Decoupled Black Granite Optical Bed on 4× 1.5Hz pneumatic air-springs
 *     with visible 40mm seismic gap from Zone 3 (`X = +0.62..+0.66`) & active damping wave rings.
 *   - `htv-dual-lane-optics`: Dual-Lane A/B Parallel 6-Side HEXA Optical Stage (`X = +1.42, Z = ±0.22`,
 *     rail datum `Y = 0.92`) — live toggle between Dual-Lane 32k UPH & Single-Lane 20k UPH,
 *     PM Bypass standby visual, and Cryo condensation frost warning when Dry Curtain is OFF.
 *   - `htv-outfeed-sorter`: Dual-Lane 3-Bin GOOD/REWORK/REJECT JEDEC Outfeed Stackers (`X = +2.06`,
 *     `Z = +0.38 / 0.00 / -0.38`) + Dual-Nozzle Sort Gantry + Lower Closed-Loop Edge AI GPU Server Rack.
 *
 * Coordinate Contract (`1 unit = 1m`, floor `y = 0`, operator front `+Z`):
 *   - Zone 4 Span: X ∈ [+0.68, +2.34], Y ∈ [0.000, 2.02], Z ∈ [-0.82, +0.82]
 *   - Strictly flush on cleanroom floor (`minY = 0.000m`).
 */

const EQUIPMENT_ID = 'hybridhtv';
const BENCH_Y = 0.84;
const RAIL_Y = 0.92;
const OPTICS_X = 1.42;
const LANE_A_Z = -0.22;
const LANE_B_Z = 0.22;
const SORTER_X = 2.06;

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function createMoireTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(6, 230, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 228);

  for (let i = 24; i < 232; i += 14) {
    const a = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(i * 0.16));
    ctx.strokeStyle = `rgba(34, 211, 238, ${a.toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(18, i);
    ctx.lineTo(238, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.9)';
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

function createBallHoloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(6, 230, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, 184, 184);

  const n = 8;
  const step = 160 / (n - 1);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (r >= 3 && r <= 4 && c >= 3 && c <= 4) continue;
      ctx.fillStyle = 'rgba(6, 230, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(48 + c * step, 48 + r * step, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJedecTrayStackUnit(geo, m, pkgMat, rows = 3, cols = 4, fillRatio = 1.0) {
  const tray = new THREE.Group();
  const W = 0.22;
  const H = 0.011;
  const D = 0.145;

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

  const populated = Math.max(0, Math.round(rows * cols * fillRatio));
  if (populated > 0) {
    const usableW = W - 0.034;
    const usableD = D - 0.032;
    const stepX = usableW / cols;
    const stepZ = usableD / rows;
    const pkgGeo = new THREE.BoxGeometry(stepX * 0.7, 0.0055, stepZ * 0.7);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx >= populated) break;
        const chip = new THREE.Mesh(pkgGeo, pkgMat);
        chip.position.set(
          -usableW * 0.5 + (c + 0.5) * stepX,
          H * 0.86,
          -usableD * 0.5 + (r + 0.5) * stepZ
        );
        chip.castShadow = true;
        chip.receiveShadow = true;
        tray.add(chip);
        idx++;
      }
    }
  }

  return tray;
}

/**
 * Helper to construct one complete compact 6-Side HEXA Optical Lane head
 * (Top 2D/3D Laser Moiré + 4-Side Prism Turret + Inverted Under-Rail Bottom 3D Solder Ball Optics)
 * at `(OPTICS_X, RAIL_Y, laneZ)`.
 */
function buildSingleOpticsLane(laneTag, laneZ, geo, m, textures, registerMat, moireTex, holoTex) {
  const laneGroup = new THREE.Group();
  laneGroup.name = `htv-optics-lane-${laneTag}`;

  // --- A. Top 2D/3D Telecentric Camera, Coaxial Dome LED & Laser Projector ---
  const topCamX = OPTICS_X - 0.075;

  const topCamBody = geo.makeRoundedBox(0.062, 0.068, 0.062, 0.006, 2, m.darkMetal);
  topCamBody.position.set(topCamX, 1.37, laneZ);
  laneGroup.add(topCamBody);

  const laneStatusLedMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.5));
  const laneStatusLed = geo.makeBox(0.066, 0.008, 0.066, laneStatusLedMat);
  laneStatusLed.position.set(topCamX, 1.402, laneZ);
  laneGroup.add(laneStatusLed);

  const topLensUpper = geo.makeCylinder(0.025, 0.025, 0.10, 18, m.darkMetal);
  topLensUpper.position.set(topCamX, 1.285, laneZ);
  laneGroup.add(topLensUpper);

  const topFocusRing = geo.makeCylinder(0.029, 0.029, 0.018, 18, m.anodizedSilver);
  topFocusRing.position.set(topCamX, 1.245, laneZ);
  laneGroup.add(topFocusRing);

  const topLensLower = geo.makeCylinder(0.021, 0.018, 0.074, 18, m.darkMetal);
  topLensLower.position.set(topCamX, 1.192, laneZ);
  laneGroup.add(topLensLower);

  // Coaxial Dome LED
  const dome = geo.makeCylinder(0.044, 0.052, 0.036, 22, m.anodizedSilver);
  dome.position.set(topCamX, 1.138, laneZ);
  laneGroup.add(dome);

  const domeLedMat = registerMat(textures.createLedMaterial(0x7ceeff, 1.35));
  const domeLed = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0055, 10, 24), domeLedMat);
  domeLed.rotation.x = Math.PI / 2;
  domeLed.position.set(topCamX, 1.118, laneZ);
  laneGroup.add(domeLed);

  // Angled Dual-Moiré Laser Projector
  const proj = new THREE.Group();
  proj.position.set(topCamX - 0.072, 1.21, laneZ + 0.034);
  proj.rotation.z = 0.48;
  proj.rotation.x = -0.2;
  proj.add(geo.makeRoundedBox(0.034, 0.068, 0.034, 0.004, 2, m.frameDark));
  const tip = geo.makeCylinder(0.011, 0.009, 0.024, 12, m.brushedSteel);
  tip.position.y = -0.042;
  proj.add(tip);
  laneGroup.add(proj);

  // Animated Top 3D Cyan Laser Sheet & Moiré Fringe Plane
  const topFx = new THREE.Group();
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, -0.036, -0.23, -0.036, -0.036, -0.23, 0.036]), 3)
  );
  fanGeo.computeVertexNormals();
  const fanMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const laserFan = new THREE.Mesh(fanGeo, fanMat);
  laserFan.position.set(topCamX - 0.034, 1.175, laneZ);
  laserFan.rotation.z = 0.34;
  topFx.add(laserFan);

  const scanLineMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.056), scanLineMat);
  scanLine.position.set(topCamX, RAIL_Y + 0.015, laneZ);
  topFx.add(scanLine);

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
  const moirePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), moireMat);
  moirePlane.rotation.x = -Math.PI / 2;
  moirePlane.position.set(topCamX, RAIL_Y + 0.013, laneZ);
  topFx.add(moirePlane);
  laneGroup.add(topFx);

  // --- B. HEXA 4-Side Angled Prism Ring & 4-Camera Octagonal Turret (X = OPTICS_X + 0.055) ---
  const side4X = OPTICS_X + 0.055;
  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 10, 8), m.anodizedSilver);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.rotation.z = Math.PI / 8;
  turretRing.position.set(side4X, 1.24, laneZ);
  turretRing.castShadow = true;
  laneGroup.add(turretRing);

  const prismMat = registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2f0ff,
      metalness: 0.12,
      roughness: 0.05,
      transparent: true,
      opacity: 0.68,
      ior: 1.52,
    })
  );

  const strobeLedMeshes = [];
  const strobeBeamMeshes = [];
  const side4Fx = new THREE.Group();
  const quadAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  quadAngles.forEach((angle, idx) => {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    const pHolder = new THREE.Group();
    pHolder.position.set(side4X + cosA * 0.076, RAIL_Y + 0.028, laneZ + sinA * 0.076);
    pHolder.rotation.y = -angle;

    const stem = geo.makeBox(0.011, 0.098, 0.016, m.frameDark);
    stem.position.set(0.014, -0.052, 0);
    pHolder.add(stem);

    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.028), prismMat);
    prism.rotation.z = Math.PI / 4;
    pHolder.add(prism);

    const sLedMat = registerMat(textures.createLedMaterial(0x38bdf8, 1.1));
    const sLed = geo.makeBox(0.009, 0.011, 0.028, sLedMat);
    sLed.position.set(0.007, 0.022, 0);
    pHolder.add(sLed);
    strobeLedMeshes.push(sLed);
    laneGroup.add(pHolder);

    const sCam = new THREE.Group();
    sCam.position.set(side4X + cosA * 0.092, 1.24, laneZ + sinA * 0.092);
    sCam.rotation.y = -angle;
    sCam.rotation.z = 0.24;
    const head = geo.makeRoundedBox(0.036, 0.042, 0.036, 0.004, 2, m.darkMetal);
    head.position.y = 0.024;
    sCam.add(head);
    const lens = geo.makeCylinder(0.013, 0.011, 0.056, 12, m.frameDark);
    lens.position.y = -0.022;
    sCam.add(lens);
    laneGroup.add(sCam);

    const bMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x22d3ee : 0xbae6fd,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.054, 12, 1, true), bMat);
    cone.position.set(side4X + cosA * 0.042, RAIL_Y + 0.024, laneZ + sinA * 0.042);
    cone.lookAt(side4X, RAIL_Y + 0.014, laneZ);
    cone.rotateX(Math.PI / 2);
    side4Fx.add(cone);
    strobeBeamMeshes.push(cone);
  });
  laneGroup.add(side4Fx);

  // --- C. Under-Rail Inverted Bottom 2D/3D Solder-Ball Optical Head (inside Granite Aperture) ---
  const botCollar = geo.makeRoundedBox(0.18, 0.016, 0.18, 0.004, 2, m.anodizedSilver);
  botCollar.position.set(OPTICS_X, BENCH_Y + 0.004, laneZ);
  laneGroup.add(botCollar);

  const botWindow = geo.makeCylinder(0.048, 0.048, 0.008, 20, m.glassClear);
  botWindow.position.set(OPTICS_X, BENCH_Y + 0.017, laneZ);
  laneGroup.add(botWindow);

  const botRingMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
  const botRingLed = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0055, 10, 24), botRingMat);
  botRingLed.rotation.x = Math.PI / 2;
  botRingLed.position.set(OPTICS_X, BENCH_Y + 0.022, laneZ);
  laneGroup.add(botRingLed);

  // Frost/Condensation fog disc (visible ONLY when condensationRisk === 'RISK'!)
  const frostMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const frostDisc = new THREE.Mesh(new THREE.CircleGeometry(0.052, 20), frostMat);
  frostDisc.rotation.x = -Math.PI / 2;
  frostDisc.position.set(OPTICS_X, BENCH_Y + 0.024, laneZ);
  frostDisc.visible = false;
  laneGroup.add(frostDisc);

  // Inverted hanging camera cradle beneath granite plate (Y: 0.58..0.82)
  for (const [rx, rz] of [
    [-0.06, -0.06],
    [0.06, -0.06],
    [-0.06, 0.06],
    [0.06, 0.06],
  ]) {
    const rod = geo.makeCylinder(0.006, 0.006, 0.22, 8, m.brushedSteel);
    rod.position.set(OPTICS_X + rx, 0.71, laneZ + rz);
    laneGroup.add(rod);
  }
  const botBase = geo.makeRoundedBox(0.145, 0.016, 0.145, 0.004, 2, m.anodizedSilver);
  botBase.position.set(OPTICS_X, 0.60, laneZ);
  laneGroup.add(botBase);

  const botLens = geo.makeCylinder(0.028, 0.032, 0.09, 18, m.darkMetal);
  botLens.position.set(OPTICS_X, 0.755, laneZ);
  laneGroup.add(botLens);

  const botCam = geo.makeRoundedBox(0.072, 0.072, 0.072, 0.006, 2, m.darkMetal);
  botCam.position.set(OPTICS_X, 0.655, laneZ);
  laneGroup.add(botCam);

  // Upward Illumination Cone & Rotating 3D BGA Solder-Ball Hologram
  const botFx = new THREE.Group();
  const upConeMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const upCone = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.052, 0.088, 22, 1, true), upConeMat);
  upCone.position.set(OPTICS_X, BENCH_Y + 0.062, laneZ);
  botFx.add(upCone);

  const holoMat = registerMat(
    new THREE.MeshBasicMaterial({
      map: holoTex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const holoGrid = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.074), holoMat);
  holoGrid.rotation.x = -Math.PI / 2;
  holoGrid.position.set(OPTICS_X, RAIL_Y - 0.01, laneZ);
  botFx.add(holoGrid);
  laneGroup.add(botFx);

  return {
    laneGroup,
    topCamX,
    laneStatusLed,
    domeLed,
    topFx,
    laserFan,
    scanLine,
    moirePlane,
    side4Fx,
    strobeLedMeshes,
    strobeBeamMeshes,
    botRingLed,
    frostDisc,
    botFx,
    upCone,
    holoGrid,
  };
}

/**
 * Builds Zone 4 of HYBRID-HTV (`htv-granite-isolator`, `htv-dual-lane-optics`, `htv-outfeed-sorter`).
 *
 * @param {object} [shared]
 * @returns {{ group: THREE.Group, modules: Array<object>, update: (simState: object, dt: number) => void, setViewMode: (mode: string) => void, dispose: () => void }}
 */
export function buildDualLaneAvi(shared = {}) {
  const ownsMaterials = !shared?.materials;
  const m = shared?.materials || createSharedMaterials();
  const geo = shared?.geometryUtils || defaultGeoUtils;
  const textures = {
    createLabelTexture: shared?.textures?.createLabelTexture || createLabelTexture,
    createBGATexture: shared?.textures?.createBGATexture || createBGATexture,
    createLedMaterial: shared?.textures?.createLedMaterial || createLedMaterial,
  };

  const disposables = { materials: [], textures: [] };
  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  const root = new THREE.Group();
  root.name = 'HYBRID_HTV_Zone4_DualLaneAvi';
  root.userData.equipmentId = EQUIPMENT_ID;

  // ==========================================================================
  // MODULE 5: `htv-granite-isolator` — Decoupled Black Granite Bed (4× 1.5Hz Air-Springs)
  // ==========================================================================
  const graniteGroup = new THREE.Group();
  graniteGroup.name = 'htv-granite-isolator';

  // 1. 4× 1.5Hz Active Pneumatic Air-Spring Vibration Isolator Feet (flush on floor Y = 0.000!)
  const isoCoords = [
    [0.82, 0.66],
    [2.18, 0.66],
    [0.82, -0.66],
    [2.18, -0.66],
  ];
  const dampingWaves = [];
  const isoCollarMeshes = [];

  isoCoords.forEach(([ix, iz], idx) => {
    // Ground rubber pad Y: 0.000..0.020
    const pad = geo.makeCylinder(0.072, 0.078, 0.02, 20, m.rubberDark, `htv-iso-pad-${idx}`);
    pad.position.set(ix, 0.01, iz);
    graniteGroup.add(pad);

    const flange = geo.makeCylinder(0.066, 0.07, 0.022, 20, m.brushedSteel);
    flange.position.set(ix, 0.031, iz);
    graniteGroup.add(flange);

    // 1.5Hz dual-chamber air-spring bellows
    const bellows = geo.makeCylinder(0.06, 0.062, 0.062, 20, m.frameDark, `htv-air-spring-${idx}`);
    bellows.position.set(ix, 0.073, iz);
    graniteGroup.add(bellows);

    const collarMat = registerMat(textures.createLedMaterial(0x10b981, 1.45));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.006, 10, 24), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(ix, 0.073, iz);
    graniteGroup.add(collar);
    isoCollarMeshes.push(collar);

    const piston = geo.makeCylinder(0.05, 0.056, 0.042, 18, m.anodizedSilver);
    piston.position.set(ix, 0.125, iz);
    graniteGroup.add(piston);

    // Concentric active vibration-damping wave rings on cleanroom floor
    for (let w = 0; w < 2; w++) {
      const wMat = registerMat(
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.072, 0.084, 28), wMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(ix, 0.012 + w * 0.003, iz);
      graniteGroup.add(ring);
      dampingWaves.push({ mesh: ring, phase: idx * 0.65 + w * 1.45 });
    }
  });

  // 2. Independent Welded Sub-Frame Pedestal (X ∈ [+0.72, +2.30], Y: 0.146..0.74)
  const subDeck = geo.makeRoundedBox(1.54, 0.048, 1.48, 0.008, 2, m.frameDark, 'htv-granite-subdeck');
  subDeck.position.set(1.51, 0.17, 0);
  graniteGroup.add(subDeck);

  for (const [px, pz] of isoCoords) {
    const col = geo.makeRoundedBox(0.092, 0.54, 0.092, 0.008, 2, m.frameDark);
    col.position.set(px, 0.46, pz);
    graniteGroup.add(col);
  }

  // Side & rear cleanroom lower panels (cutaway shells so inverted Dual-Lane optics & GPU rack shine)
  const rightSkirt = geo.makeRoundedBox(0.028, 0.52, 1.38, 0.006, 2, m.enamelWhite);
  rightSkirt.position.set(2.29, 0.46, 0);
  rightSkirt.userData.cutawayShell = true;
  rightSkirt.userData.cutawayOpacity = 0.14;
  graniteGroup.add(rightSkirt);

  const rearSkirt = geo.makeRoundedBox(1.54, 0.52, 0.028, 0.006, 2, m.frameMid);
  rearSkirt.position.set(1.50, 0.46, -0.73);
  rearSkirt.userData.cutawayShell = true;
  rearSkirt.userData.cutawayOpacity = 0.14;
  graniteGroup.add(rearSkirt);

  // Upper micro-isolator pucks under granite slab
  for (const [px, pz] of isoCoords) {
    const puck = geo.makeCylinder(0.06, 0.064, 0.04, 18, m.anodizedSilver);
    puck.position.set(px, 0.73, pz);
    graniteGroup.add(puck);
  }

  // 3. Precision Black Granite Surface Plate (X: +0.69..+2.31, Z: -0.76..+0.76, Y: 0.75..0.84)
  // Built around TWO machined optical apertures at X = +1.42, Z = -0.22 (Lane A) and Z = +0.22 (Lane B)!
  // Aperture X bounds: [1.33, 1.51] (width 0.18m).
  // Z strips along X ∈ [1.33, 1.51]:
  //   Rear solid:   Z ∈ [-0.76, -0.31] (depth 0.45, center -0.535)
  //   Center solid: Z ∈ [-0.13, +0.13] (depth 0.26, center 0.000)
  //   Front solid:  Z ∈ [+0.31, +0.76] (depth 0.45, center +0.535)
  const gY = 0.795;
  const gH = 0.09;

  const granLeft = geo.makeRoundedBox(0.625, gH, 1.52, 0.006, 2, m.graniteDark, 'htv-granite-left');
  granLeft.position.set(1.0175, gY, 0);
  graniteGroup.add(granLeft);

  const granRight = geo.makeRoundedBox(0.80, gH, 1.52, 0.006, 2, m.graniteDark, 'htv-granite-right');
  granRight.position.set(1.91, gY, 0);
  graniteGroup.add(granRight);

  const granMidRear = geo.makeRoundedBox(0.18, gH, 0.45, 0.004, 2, m.graniteDark);
  granMidRear.position.set(OPTICS_X, gY, -0.535);
  graniteGroup.add(granMidRear);

  const granMidCenter = geo.makeRoundedBox(0.18, gH, 0.26, 0.004, 2, m.graniteDark);
  granMidCenter.position.set(OPTICS_X, gY, 0.0);
  graniteGroup.add(granMidCenter);

  const granMidFront = geo.makeRoundedBox(0.18, gH, 0.45, 0.004, 2, m.graniteDark);
  granMidFront.position.set(OPTICS_X, gY, 0.535);
  graniteGroup.add(granMidFront);

  // Front anodized granite bevel + engraved isolation nameplate
  const granTrimFront = geo.makeBox(1.62, 0.018, 0.016, m.anodizedSilver);
  granTrimFront.position.set(1.50, 0.835, 0.766);
  graniteGroup.add(granTrimFront);

  const granBadgeTex = registerTex(
    textures.createLabelTexture({
      brand: 'ZONE 4 · 1.5Hz ACTIVE GRANITE BED',
      subtitle: '40mm SEISMIC BREAK · 0.65μm STABILITY',
      bg: '#0b1526',
      accent: '#10b981',
      width: 512,
      height: 84,
    })
  );
  const granBadgeMat = registerMat(new THREE.MeshStandardMaterial({ map: granBadgeTex, roughness: 0.28 }));
  const granBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.088), granBadgeMat);
  granBadge.position.set(1.50, 0.785, 0.768);
  graniteGroup.add(granBadge);

  // 4. Visible 40mm Seismic Isolation Gap Indicator at X = +0.66..+0.70 (between Zone 3 & Zone 4!)
  const seismicBarMat = registerMat(textures.createLedMaterial(0x10b981, 1.35));
  const seismicBar = geo.makeBox(0.012, 0.018, 1.50, seismicBarMat, 'htv-seismic-gap-led');
  seismicBar.position.set(0.704, 0.836, 0);
  graniteGroup.add(seismicBar);

  const seismicPlaneMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const seismicPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.80), seismicPlaneMat);
  seismicPlane.rotation.y = Math.PI / 2;
  seismicPlane.position.set(0.665, 0.44, 0);
  graniteGroup.add(seismicPlane);

  geo.tagModule(graniteGroup, 'htv-granite-isolator', EQUIPMENT_ID, {
    explodedOffset: [0.36, -0.24, 0.24],
  });
  root.add(graniteGroup);

  // ==========================================================================
  // MODULE 6: `htv-dual-lane-optics` — Dual-Lane A/B Parallel 6-Side HEXA Optics
  // ==========================================================================
  const opticsGroup = new THREE.Group();
  opticsGroup.name = 'htv-dual-lane-optics';

  // Rigid Twin-Pillar Granite Optical Gantry Arch spanning Z = -0.56 .. +0.56 at X = +1.42
  for (const pz of [-0.56, 0.56]) {
    const foot = geo.makeRoundedBox(0.24, 0.026, 0.14, 0.005, 2, m.frameDark);
    foot.position.set(OPTICS_X, BENCH_Y + 0.013, pz);
    opticsGroup.add(foot);

    const pillar = geo.makeRoundedBox(0.14, 0.64, 0.09, 0.008, 2, m.anodizedSilver, `htv-opt-pillar-${pz}`);
    pillar.position.set(OPTICS_X, BENCH_Y + 0.34, pz);
    opticsGroup.add(pillar);
  }

  // Overhead precision optical cross-bridge spanning both Lane A (Z=-0.22) and Lane B (Z=+0.22)
  const optBridge = geo.makeRoundedBox(0.28, 0.064, 1.24, 0.008, 2, m.frameDark, 'htv-dual-lane-bridge');
  optBridge.position.set(OPTICS_X, 1.47, 0);
  opticsGroup.add(optBridge);

  // Dual-Lane / Single-Lane Overhead Status LED Bar along front of bridge
  const dualBadgeTex = registerTex(
    textures.createLabelTexture({
      brand: 'DUAL-LANE HEXA 6-SIDE AVI',
      subtitle: 'LANE A + LANE B · 32,000 UPH',
      bg: '#0b1526',
      accent: '#06e6ff',
      width: 512,
      height: 80,
    })
  );
  const dualBadgeMat = registerMat(new THREE.MeshStandardMaterial({ map: dualBadgeTex, roughness: 0.25 }));
  const dualBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.052), dualBadgeMat);
  dualBadge.position.set(OPTICS_X, 1.47, 0.625);
  opticsGroup.add(dualBadge);

  const dualStatusLedMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.45));
  const dualStatusLed = geo.makeBox(0.26, 0.012, 1.18, dualStatusLedMat);
  dualStatusLed.position.set(OPTICS_X, 1.508, 0);
  opticsGroup.add(dualStatusLed);

  const moireTex = registerTex(createMoireTexture());
  const holoTex = registerTex(createBallHoloTexture());

  const laneA = buildSingleOpticsLane('A', LANE_A_Z, geo, m, textures, registerMat, moireTex, holoTex);
  const laneB = buildSingleOpticsLane('B', LANE_B_Z, geo, m, textures, registerMat, moireTex, holoTex);
  opticsGroup.add(laneA.laneGroup, laneB.laneGroup);

  // Lane A / Lane B mini identification plates on granite bench edge
  for (const [lz, text, acc] of [
    [LANE_A_Z, 'LANE A · PRIMARY', '#06e6ff'],
    [LANE_B_Z, 'LANE B · PARALLEL', '#22d3ee'],
  ]) {
    const lt = registerTex(
      textures.createLabelTexture({ brand: text, bg: '#0c1628', accent: acc, width: 256, height: 52 })
    );
    const lm = registerMat(new THREE.MeshStandardMaterial({ map: lt, roughness: 0.3 }));
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.032), lm);
    lp.rotation.x = -Math.PI / 2;
    lp.position.set(OPTICS_X - 0.19, BENCH_Y + 0.004, lz);
    opticsGroup.add(lp);
  }

  geo.tagModule(opticsGroup, 'htv-dual-lane-optics', EQUIPMENT_ID, {
    explodedOffset: [0.38, 0.50, 0.28],
  });
  root.add(opticsGroup);

  // ==========================================================================
  // MODULE 8: `htv-outfeed-sorter` — Dual-Lane 3-Bin Outfeed + Edge AI Server
  // ==========================================================================
  const sorterGroup = new THREE.Group();
  sorterGroup.name = 'htv-outfeed-sorter';

  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const bgaBotTex = registerTex(textures.createBGATexture({ variant: 'bottom', ballsPerSide: 10 }));
  const trayPkgMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaTopTex, color: 0xffffff, roughness: 0.32, metalness: 0.25 })
  );

  // 1. 3-Bin Multi-Bin JEDEC Outfeed Stacker Base (X = +2.06, Z = +0.38 / 0.00 / -0.38)
  const sorterDeck = geo.makeRoundedBox(0.36, 0.022, 1.12, 0.006, 2, m.frameDark, 'htv-sorter-deck');
  sorterDeck.position.set(SORTER_X, BENCH_Y + 0.011, 0);
  sorterGroup.add(sorterDeck);

  const binConfigs = [
    { id: 'good', label: 'GOOD · BIN 1', z: 0.38, hex: 0x22c55e, css: '#22c55e', trays: 8, fill: 0.94 },
    { id: 'rework', label: 'REWORK · BIN 2', z: 0.0, hex: 0xf59e0b, css: '#f59e0b', trays: 4, fill: 0.55 },
    { id: 'reject', label: 'REJECT · BIN 3', z: -0.38, hex: 0xef4444, css: '#ef4444', trays: 3, fill: 0.42 },
  ];

  const binState = {};
  binConfigs.forEach((cfg) => {
    const bay = new THREE.Group();
    bay.name = `htv-outfeed-${cfg.id}`;
    bay.position.set(SORTER_X, BENCH_Y + 0.022, cfg.z);

    const postH = 0.30;
    for (const [gx, gz] of [
      [-0.125, -0.088],
      [0.125, -0.088],
      [-0.125, 0.088],
      [0.125, 0.088],
    ]) {
      const post = geo.makeBox(0.014, postH, 0.014, m.anodizedSilver);
      post.position.set(gx, postH * 0.5, gz);
      bay.add(post);
    }

    const stack = new THREE.Group();
    const plate = geo.makeBox(0.23, 0.008, 0.152, m.brushedSteel);
    plate.position.y = 0.004;
    stack.add(plate);

    for (let t = 0; t < cfg.trays; t++) {
      const tray = createJedecTrayStackUnit(geo, m, trayPkgMat, 3, 4, t === cfg.trays - 1 ? cfg.fill : 1.0);
      tray.position.y = 0.01 + t * 0.0135;
      stack.add(tray);
    }
    const topTrayLocalY = 0.01 + (cfg.trays - 1) * 0.0135;
    stack.position.y = Math.max(0.012, 0.105 - topTrayLocalY);
    bay.add(stack);

    const sideLedMat = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const sideLed = geo.makeBox(0.014, 0.018, 0.175, sideLedMat);
    sideLed.position.set(0.142, postH - 0.014, 0);
    bay.add(sideLed);

    const frontLedMat = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const frontLed = geo.makeBox(0.24, 0.01, 0.012, frontLedMat);
    frontLed.position.set(0, 0.014, 0.094);
    bay.add(frontLed);

    const bTex = registerTex(
      textures.createLabelTexture({
        brand: cfg.label,
        bg: '#0c1524',
        accent: cfg.css,
        width: 256,
        height: 64,
      })
    );
    const bMat = registerMat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.3 }));
    const sideBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.042), bMat);
    sideBadge.rotation.y = Math.PI / 2;
    sideBadge.position.set(0.148, 0.06, 0);
    bay.add(sideBadge);

    if (cfg.id === 'good') {
      const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.05), bMat);
      frontBadge.position.set(0, 0.055, 0.102);
      bay.add(frontBadge);
    }

    sorterGroup.add(bay);
    binState[cfg.id] = { ledMeshes: [sideLed, frontLed], stack, baseY: stack.position.y, pulse: 0 };
  });

  // 2. Dual-Lane High-Speed Outfeed Sort Gantry (X: +1.74 .. +2.06, Y = 1.48)
  for (const sz of [-0.56, 0.56]) {
    const post = geo.makeRoundedBox(0.044, 0.64, 0.044, 0.005, 2, m.frameDark);
    post.position.set(1.88, BENCH_Y + 0.32, sz);
    sorterGroup.add(post);
  }
  const sortYRail = geo.makeRoundedBox(0.054, 0.056, 1.16, 0.006, 2, m.anodizedSilver);
  sortYRail.position.set(1.88, 1.48, 0);
  sorterGroup.add(sortYRail);

  const sortBridge = new THREE.Group();
  sortBridge.position.set(1.88, 1.48, 0);
  const sortXBeam = geo.makeRoundedBox(0.46, 0.052, 0.064, 0.006, 2, m.anodizedSilver);
  sortXBeam.position.set(0, 0.036, 0);
  sortBridge.add(sortXBeam);
  const sortCopper = geo.makeBox(0.42, 0.018, 0.008, m.copperBus);
  sortCopper.position.set(0, 0.036, 0.034);
  sortBridge.add(sortCopper);

  const sortCarriage = new THREE.Group();
  sortCarriage.position.set(-0.14, 0.02, 0.046);
  sortCarriage.add(geo.makeRoundedBox(0.088, 0.094, 0.046, 0.006, 2, m.frameDark));
  const sortVacLedMat = registerMat(textures.createLedMaterial(0x22c55e, 1.5));
  const sortVacLed = geo.makeBox(0.056, 0.01, 0.01, sortVacLedMat);
  sortVacLed.position.set(0, -0.026, 0.025);
  sortCarriage.add(sortVacLed);

  const sortZHead = new THREE.Group();
  sortZHead.position.set(0, -0.05, 0);
  for (const nx of [-0.018, 0.018]) {
    const shaft = geo.makeCylinder(0.008, 0.008, 0.165, 10, m.brushedSteel);
    shaft.position.set(nx, -0.055, 0);
    sortZHead.add(shaft);
    const cup = geo.makeCylinder(0.0055, 0.0085, 0.022, 10, m.rubberDark);
    cup.position.set(nx, -0.144, 0);
    sortZHead.add(cup);
  }
  sortCarriage.add(sortZHead);
  sortBridge.add(sortCarriage);
  sorterGroup.add(sortBridge);

  const sortPkgTopMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaTopTex, color: 0xffffff, roughness: 0.3, metalness: 0.25 })
  );
  const sortPkgBotMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaBotTex, color: 0xffffff, roughness: 0.22, metalness: 0.65 })
  );
  const sortPkgSideMat = registerMat(
    new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.4, metalness: 0.35 })
  );
  const sortedPkg = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.0065, 0.034),
    [sortPkgSideMat, sortPkgSideMat, sortPkgTopMat, sortPkgBotMat, sortPkgSideMat, sortPkgSideMat]
  );
  sortedPkg.visible = false;
  sorterGroup.add(sortedPkg);

  // 3. Lower Closed-Loop Edge AI GPU & Site Traceability Server Rack (X = +1.48, Y = 0.45, Z = +0.44)
  const gpuRack = new THREE.Group();
  gpuRack.name = 'htv-edge-ai-server';
  gpuRack.position.set(1.48, 0.45, 0.44);

  gpuRack.add(geo.makeRoundedBox(0.84, 0.48, 0.52, 0.01, 2, m.frameDark, 'htv-gpu-chassis'));
  for (const rx of [-0.39, 0.39]) {
    const rail = geo.makeBox(0.02, 0.44, 0.016, m.anodizedSilver);
    rail.position.set(rx, 0, 0.262);
    gpuRack.add(rail);
  }

  const gpuLedMeshes = [];
  const gpuBlades = [
    { y: 0.13, label: 'CLOSED-LOOP SITE TRACEABILITY AI', accent: '#f43f5e' },
    { y: 0.0, label: 'DUAL-LANE HEXA GPU CLUSTER · 32K', accent: '#06e6ff' },
    { y: -0.13, label: '12-CH COAXPRESS & E-FAIL SYNC', accent: '#38bdf8' },
  ];
  gpuBlades.forEach((b, idx) => {
    const face = geo.makeRoundedBox(0.74, 0.11, 0.026, 0.004, 2, m.darkMetal);
    face.position.set(0, b.y, 0.264);
    gpuRack.add(face);

    const lblTex = registerTex(
      textures.createLabelTexture({
        brand: b.label,
        bg: '#0c1524',
        accent: b.accent,
        width: 448,
        height: 54,
      })
    );
    const lblMat = registerMat(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.3 }));
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.038), lblMat);
    lbl.position.set(-0.07, b.y + 0.018, 0.279);
    gpuRack.add(lbl);

    for (let l = 0; l < 4; l++) {
      const hex = idx === 0 && l === 3 ? 0xf43f5e : l === 0 ? 0x22c55e : 0x06e6ff;
      const lm = registerMat(textures.createLedMaterial(hex, 1.3));
      const led = geo.makeBox(0.014, 0.012, 0.012, lm);
      led.position.set(0.22 + l * 0.028, b.y - 0.018, 0.278);
      gpuRack.add(led);
      gpuLedMeshes.push({ mesh: led, phase: idx * 2.1 + l * 1.15, isFeedbackRow: idx === 0 });
    }
  });

  // Glowing vertical Edge AI Closed-Loop status beacons
  const gpuStripMeshes = [];
  for (const sx of [-0.415, 0.415]) {
    const sm = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
    const strip = geo.makeBox(0.014, 0.44, 0.014, sm);
    strip.position.set(sx, 0, 0.268);
    gpuRack.add(strip);
    gpuStripMeshes.push(strip);
  }
  sorterGroup.add(gpuRack);

  geo.tagModule(sorterGroup, 'htv-outfeed-sorter', EQUIPMENT_ID, {
    explodedOffset: [0.68, 0.14, 0.26],
  });
  root.add(sorterGroup);

  const modules = [
    { id: 'htv-granite-isolator', equipmentId: EQUIPMENT_ID, group: graniteGroup, object3D: graniteGroup },
    { id: 'htv-dual-lane-optics', equipmentId: EQUIPMENT_ID, group: opticsGroup, object3D: opticsGroup },
    { id: 'htv-outfeed-sorter', equipmentId: EQUIPMENT_ID, group: sorterGroup, object3D: sorterGroup },
  ];

  // ==========================================================================
  // LIVE ANIMATION UPDATE
  // ==========================================================================
  let animTime = 0;
  let sortPhase = 0;
  let sortIndex = 0;
  let activeBin = 'good';
  let activePickLaneZ = LANE_A_Z;
  let droppedThisCycle = false;

  const SORT_TIP_BASE_Y = 1.48 + 0.02 - 0.05 - 0.155;

  function updateLaneOptics(lane, active, isBypass, hasFrost, pulseActive, timeOffset) {
    const fxVisible = active && !isBypass;
    lane.topFx.visible = fxVisible;
    lane.side4Fx.visible = fxVisible;
    lane.botFx.visible = fxVisible;
    lane.frostDisc.visible = hasFrost;

    const statusHex = isBypass ? 0xf59e0b : !active ? 0x64748b : hasFrost ? 0xef4444 : pulseActive ? 0xf43f5e : 0x06e6ff;
    if (lane.laneStatusLed.material) {
      lane.laneStatusLed.material.color.setHex(statusHex);
      lane.laneStatusLed.material.emissive?.setHex(statusHex);
      lane.laneStatusLed.material.emissiveIntensity = isBypass ? 1.1 : active ? 1.7 : 0.35;
    }

    if (lane.domeLed.material) {
      lane.domeLed.material.color.setHex(fxVisible ? (hasFrost ? 0x93c5fd : 0x7ceeff) : 0x334155);
      lane.domeLed.material.emissive?.setHex(fxVisible ? (hasFrost ? 0x93c5fd : 0x7ceeff) : 0x334155);
      lane.domeLed.material.emissiveIntensity = fxVisible ? 1.3 + 0.45 * Math.sin(animTime * 6.0 + timeOffset) : 0.15;
    }

    if (lane.botRingLed.material) {
      const botHex = hasFrost ? 0xef4444 : fxVisible ? 0x06e6ff : 0x334155;
      lane.botRingLed.material.color.setHex(botHex);
      lane.botRingLed.material.emissive?.setHex(botHex);
      lane.botRingLed.material.emissiveIntensity = hasFrost
        ? 1.8 + 0.8 * Math.sin(animTime * 11.0)
        : fxVisible
          ? 1.35 + 0.45 * Math.sin(animTime * 7.0 + timeOffset)
          : 0.15;
    }

    if (hasFrost && lane.frostDisc.material) {
      lane.frostDisc.material.opacity = 0.38 + 0.22 * Math.sin(animTime * 5.0 + timeOffset);
    }

    if (fxVisible) {
      const beamHex = hasFrost ? 0x93c5fd : pulseActive ? 0xf43f5e : 0x06e6ff;
      const sweep = Math.sin(animTime * 9.5 + timeOffset) * 0.022;
      lane.scanLine.position.x = lane.topCamX + sweep;
      lane.laserFan.position.x = lane.topCamX - 0.034 + sweep * 0.45;
      if (lane.laserFan.material) {
        lane.laserFan.material.color.setHex(beamHex);
        lane.laserFan.material.opacity = 0.36 + 0.2 * Math.sin(animTime * 16.0 + timeOffset);
      }
      if (lane.moirePlane.material) {
        lane.moirePlane.material.color.setHex(beamHex);
        lane.moirePlane.material.opacity = 0.44 + 0.3 * Math.sin(animTime * 7.5 + timeOffset);
      }

      for (let i = 0; i < 4; i++) {
        const pulse = Math.pow(Math.max(0, Math.sin(animTime * 15.5 + timeOffset - i * 1.15)), 4);
        if (lane.strobeLedMeshes[i].material) {
          lane.strobeLedMeshes[i].material.color.setHex(beamHex);
          lane.strobeLedMeshes[i].material.emissive?.setHex(beamHex);
          lane.strobeLedMeshes[i].material.emissiveIntensity = 0.55 + pulse * 2.2;
        }
        if (lane.strobeBeamMeshes[i].material) {
          lane.strobeBeamMeshes[i].material.color.setHex(beamHex);
          lane.strobeBeamMeshes[i].material.opacity = 0.1 + pulse * 0.55;
        }
      }

      lane.holoGrid.rotation.z = animTime * 0.6 + timeOffset;
      if (lane.upCone.material) {
        lane.upCone.material.color.setHex(beamHex);
        lane.upCone.material.opacity = 0.22 + 0.14 * Math.sin(animTime * 8.0 + timeOffset);
      }
      if (lane.holoGrid.material) {
        lane.holoGrid.material.color.setHex(beamHex);
        lane.holoGrid.material.opacity = 0.48 + 0.32 * (0.5 + 0.5 * Math.sin(animTime * 6.5 + timeOffset));
      }
    }
  }

  function setViewMode(mode) {
    void mode;
  }

  function update(simState, dt = 0.016) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const playing = simState?.playing !== false;
    const speed = THREE.MathUtils.clamp(simState?.speed ?? 1.0, 0.1, 20.0);
    const htv = simState?.hybridhtv || {};

    const dualLane = htv.dualLaneAvi !== false;
    const isBypass = Boolean(htv.aviBypassMode);
    const dryOn = htv.airlockDryCurtain !== false;
    const tempC = htv.handlerTempC ?? -40;
    const hasFrost = htv.condensationRisk === 'RISK' || (!dryOn && tempC < 10);
    const pulseActive = Boolean(htv.activeFeedbackPulse?.active);

    const rateScale = isBypass ? 0.0 : dualLane ? 1.25 : 0.78;
    if (playing) {
      animTime += safeDt * Math.min(speed, 8.0);
      if (!isBypass) {
        const prevSort = sortPhase;
        sortPhase = (sortPhase + safeDt * 0.46 * speed * rateScale) % 1.0;
        if (sortPhase < prevSort) {
          sortIndex++;
          const h = (sortIndex * 41 + 7) % 100;
          activeBin = pulseActive || h < 10 ? 'reject' : h < 20 ? 'rework' : 'good';
          activePickLaneZ = dualLane ? (sortIndex % 2 === 0 ? LANE_A_Z : LANE_B_Z) : LANE_A_Z;
          droppedThisCycle = false;
        }
      }
    }

    // 1. 1.5Hz Active Pneumatic Air-Spring Isolator Waves & Seismic Break Glow
    for (const w of dampingWaves) {
      const u = (animTime * 0.65 + w.phase) % 1.0;
      const sc = 0.85 + u * 0.54;
      w.mesh.scale.set(sc, sc, 1);
      if (w.mesh.material) {
        w.mesh.material.opacity = (1 - u) * 0.44;
      }
    }
    if (seismicPlane.material) {
      seismicPlane.material.opacity = 0.16 + 0.08 * Math.sin(animTime * 3.2);
    }
    for (const col of isoCollarMeshes) {
      if (col.material && 'emissiveIntensity' in col.material) {
        col.material.emissiveIntensity = 1.25 + 0.3 * Math.sin(animTime * 4.0);
      }
    }

    // 2. Dual-Lane A/B 6-Side HEXA Optics Bridge & Lanes
    if (dualStatusLed.material) {
      const bridgeHex = isBypass ? 0xf59e0b : pulseActive ? 0xf43f5e : dualLane ? 0x06e6ff : 0x38bdf8;
      dualStatusLed.material.color.setHex(bridgeHex);
      dualStatusLed.material.emissive?.setHex(bridgeHex);
      dualStatusLed.material.emissiveIntensity = isBypass
        ? 0.9 + 0.4 * Math.sin(animTime * 5.0)
        : pulseActive
          ? 2.2
          : 1.35 + 0.3 * Math.sin(animTime * 4.0);
    }

    updateLaneOptics(laneA, true, isBypass, hasFrost, pulseActive, 0.0);
    updateLaneOptics(laneB, dualLane, isBypass, hasFrost, pulseActive, 1.8);

    // 3. Dual-Lane High-Speed Outfeed Sort Gantry (Picks from Lane A/B exit X=+1.74 -> Drops into 3-Bin X=+2.06)
    if (isBypass) {
      // Park sort picker cleanly during PM Bypass
      sortBridge.position.z = THREE.MathUtils.lerp(sortBridge.position.z, -0.046, safeDt * 4.0);
      sortCarriage.position.x = THREE.MathUtils.lerp(sortCarriage.position.x, 0, safeDt * 4.0);
      sortZHead.position.y = THREE.MathUtils.lerp(sortZHead.position.y, -0.05, safeDt * 4.0);
      sortedPkg.visible = false;
      if (sortVacLed.material) {
        sortVacLed.material.color.setHex(0xf59e0b);
        sortVacLed.material.emissive?.setHex(0xf59e0b);
        sortVacLed.material.emissiveIntensity = 0.7;
      }
    } else {
      const p = sortPhase;
      const targetBinZ = activeBin === 'good' ? 0.38 : activeBin === 'rework' ? 0.0 : -0.38;

      let bridgeZ = activePickLaneZ;
      if (p >= 0.32 && p < 0.62) {
        bridgeZ = THREE.MathUtils.lerp(activePickLaneZ, targetBinZ, smoothstep(0.32, 0.62, p));
      } else if (p >= 0.62 && p < 0.78) {
        bridgeZ = targetBinZ;
      } else if (p >= 0.78) {
        const nextLaneZ = dualLane ? ((sortIndex + 1) % 2 === 0 ? LANE_A_Z : LANE_B_Z) : LANE_A_Z;
        bridgeZ = THREE.MathUtils.lerp(targetBinZ, nextLaneZ, smoothstep(0.78, 0.96, p));
      }
      sortBridge.position.z = bridgeZ - 0.046;

      let pickX = 1.74;
      let tipY = 1.11;
      let holding = false;

      if (p < 0.16) {
        pickX = 1.74;
        tipY = THREE.MathUtils.lerp(1.11, RAIL_Y + 0.012, smoothstep(0, 0.14, p));
        holding = p > 0.11;
      } else if (p < 0.32) {
        pickX = 1.74;
        tipY = THREE.MathUtils.lerp(RAIL_Y + 0.012, 1.11, smoothstep(0.16, 0.32, p));
        holding = true;
      } else if (p < 0.62) {
        pickX = THREE.MathUtils.lerp(1.74, SORTER_X, smoothstep(0.32, 0.62, p));
        tipY = 1.11;
        holding = true;
      } else if (p < 0.78) {
        pickX = SORTER_X;
        tipY = THREE.MathUtils.lerp(1.11, 0.98, smoothstep(0.62, 0.72, p));
        holding = p < 0.71;
        if (!holding && !droppedThisCycle) {
          droppedThisCycle = true;
          if (binState[activeBin]) binState[activeBin].pulse = 1.0;
        }
      } else {
        pickX = THREE.MathUtils.lerp(SORTER_X, 1.74, smoothstep(0.78, 0.96, p));
        tipY = THREE.MathUtils.lerp(0.98, 1.11, smoothstep(0.78, 0.86, p));
        holding = false;
      }

      sortCarriage.position.x = pickX - 1.88;
      sortZHead.position.y = -0.05 + (tipY - SORT_TIP_BASE_Y);

      if (sortVacLed.material) {
        const sortHex = activeBin === 'good' ? 0x22c55e : activeBin === 'rework' ? 0xf59e0b : 0xef4444;
        sortVacLed.material.color.setHex(holding ? sortHex : 0x06e6ff);
        sortVacLed.material.emissive?.setHex(holding ? sortHex : 0x06e6ff);
        sortVacLed.material.emissiveIntensity = holding ? 1.9 : 0.3;
      }

      sortedPkg.visible = holding;
      if (holding) {
        sortedPkg.position.set(pickX, tipY - 0.004, bridgeZ);
      }
    }

    // 4. Multi-Bin Outfeed LED Pulses & Edge AI Closed-Loop Server Telemetry
    for (const bs of Object.values(binState)) {
      if (bs.pulse > 0) bs.pulse = Math.max(0, bs.pulse - safeDt * 2.6);
      const inten = 1.1 + bs.pulse * 2.4;
      for (const lm of bs.ledMeshes) {
        if (lm.material && 'emissiveIntensity' in lm.material) lm.material.emissiveIntensity = inten;
      }
      bs.stack.position.y = bs.baseY - bs.pulse * 0.004;
    }

    for (const gl of gpuLedMeshes) {
      if (gl.mesh.material && 'emissiveIntensity' in gl.mesh.material) {
        if (pulseActive && gl.isFeedbackRow) {
          gl.mesh.material.emissiveIntensity = 2.6;
        } else {
          const blink = 0.4 + 0.6 * Math.abs(Math.sin(animTime * 9.5 + gl.phase));
          gl.mesh.material.emissiveIntensity = playing ? 0.55 + blink * 1.4 : 0.35;
        }
      }
    }

    const stripHex = pulseActive ? 0xf43f5e : isBypass ? 0xf59e0b : 0x06e6ff;
    for (const st of gpuStripMeshes) {
      if (st.material) {
        st.material.color.setHex(stripHex);
        st.material.emissive?.setHex(stripHex);
        st.material.emissiveIntensity = pulseActive ? 2.4 : 1.2 + 0.4 * Math.sin(animTime * 4.0);
      }
    }
  }

  function dispose() {
    for (const tex of disposables.textures) tex?.dispose?.();
    for (const mat of disposables.materials) mat?.dispose?.();
    root.traverse((child) => {
      if (child.isMesh) child.geometry?.dispose?.();
    });
    if (ownsMaterials && typeof m.dispose === 'function') m.dispose();
  }

  return {
    group: root,
    modules,
    update,
    setViewMode,
    dispose,
  };
}
