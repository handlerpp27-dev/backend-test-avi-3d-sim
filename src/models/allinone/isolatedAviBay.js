import * as THREE from 'three';
import {
  createSharedMaterials,
  createLabelTexture,
  createBGATexture,
  createLedMaterial,
} from '../shared/materials.js';
import * as defaultGeoUtils from '../shared/geometryUtils.js';

/**
 * Project TRINITY-X1 (All-in-One 3-Process Concept) — Zone D:
 * Independent Vibration-Isolated Granite Optical Base (`trinity-granite-base`),
 * Compact 6-Side HEXA Optical Head (`trinity-avi-optics`),
 * and 3-Bin GOOD/REWORK/REJECT Outfeed Stackers + Edge GPU AI Rack (`trinity-sorter-ai`).
 *
 * Coordinate Contract (`1 unit = 1m`, floor `y = 0`, operator front `+Z`):
 *   - Zone D Span: X ∈ [+0.88, +2.14] (30mm physical seismic isolation gap from Zone C at X = +0.85)
 *   - Carrier Rail Datum Plane: Y = 0.92m along Z = 0.0
 *   - 6-Side Optical Inspection Center: X = +1.45, Z = 0.0
 *   - 3-Bin JEDEC Outfeed Stackers: X = +1.92, Z = +0.30 (GOOD), 0.00 (REWORK), -0.30 (REJECT)
 *   - Strictly flush on floor (minY >= 0.000m).
 */

const EQUIPMENT_ID = 'allinone';
const BENCH_Y = 0.84;
const RAIL_Y = 0.92;
const OPTICS_X = 1.45;
const SORTER_X = 1.92;

function createMoireGridTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(6, 230, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 228);

  for (let i = 24; i < 232; i += 13) {
    const alpha = 0.28 + 0.5 * (0.5 + 0.5 * Math.sin(i * 0.16));
    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(18, i);
    ctx.lineTo(238, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.88)';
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

function createBallGridHoloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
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
      const x = 48 + c * step;
      const y = 48 + r * step;
      ctx.fillStyle = 'rgba(6, 230, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(x, y, 5.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJedecTrayMini(geo, m, pkgMat, rows = 3, cols = 4, fillRatio = 1.0) {
  const tray = new THREE.Group();
  const W = 0.21;
  const H = 0.011;
  const D = 0.138;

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
    const usableW = W - 0.032;
    const usableD = D - 0.03;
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

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Builds Zone D of Project TRINITY-X1:
 *   - `trinity-granite-base`
 *   - `trinity-avi-optics`
 *   - `trinity-sorter-ai`
 *
 * @param {object} [shared]
 * @returns {{ group: THREE.Group, modules: Array<object>, update: (simState: object, dt: number) => void, setViewMode: (mode: string) => void, dispose: () => void }}
 */
export function buildIsolatedAviBay(shared = {}) {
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
  root.name = 'TRINITY_ZoneD_IsolatedAviBay';
  root.userData.equipmentId = EQUIPMENT_ID;

  // ==========================================================================
  // MODULE 5: `trinity-granite-base` — Independent Vibration-Isolated Granite Bed
  // ==========================================================================
  const graniteGroup = new THREE.Group();
  graniteGroup.name = 'trinity-granite-base';

  // Inner floating sub-group so we can apply micro-shudder when airlock isolation is OFF
  const graniteCore = new THREE.Group();
  graniteGroup.add(graniteCore);

  // 1. 4 Heavy-Duty Pneumatic Air-Spring Vibration Isolator Feet (Y: 0.000..0.140 — flush on floor!)
  const isoCoords = [
    [1.00, 0.60],
    [2.00, 0.60],
    [1.00, -0.60],
    [2.00, -0.60],
  ];
  const dampingWaveRings = [];
  const isoLedMeshes = [];

  isoCoords.forEach(([ix, iz], idx) => {
    // Ground rubber pad strictly at Y = 0.000..0.020
    const footPad = geo.makeCylinder(0.068, 0.074, 0.02, 20, m.rubberDark, `trinity-iso-pad-${idx}`);
    footPad.position.set(ix, 0.01, iz);
    graniteGroup.add(footPad);

    // Lower stainless base flange
    const baseFlange = geo.makeCylinder(0.062, 0.066, 0.022, 20, m.brushedSteel);
    baseFlange.position.set(ix, 0.031, iz);
    graniteGroup.add(baseFlange);

    // Pneumatic elastomeric air-spring bellows
    const bellows = geo.makeCylinder(0.056, 0.058, 0.054, 20, m.frameDark, `trinity-air-spring-${idx}`);
    bellows.position.set(ix, 0.069, iz);
    graniteGroup.add(bellows);

    // Active pneumatic damping status collar LED
    const isoLedMat = registerMat(textures.createLedMaterial(0x10b981, 1.4));
    const isoCollar = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.006, 10, 24), isoLedMat);
    isoCollar.rotation.x = Math.PI / 2;
    isoCollar.position.set(ix, 0.069, iz);
    graniteGroup.add(isoCollar);
    isoLedMeshes.push(isoCollar);

    // Upper anodized leveling piston supporting granite frame
    const piston = geo.makeCylinder(0.048, 0.054, 0.046, 18, m.anodizedSilver);
    piston.position.set(ix, 0.119, iz);
    graniteCore.add(piston);

    // Expanding concentric vibration-damping wave rings (visible when showIsolationViz is ON)
    for (let w = 0; w < 2; w++) {
      const waveMat = registerMat(
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const waveRing = new THREE.Mesh(new THREE.RingGeometry(0.068, 0.080, 28), waveMat);
      waveRing.rotation.x = -Math.PI / 2;
      waveRing.position.set(ix, 0.012 + w * 0.004, iz);
      graniteGroup.add(waveRing);
      dampingWaveRings.push({ mesh: waveRing, phase: idx * 0.7 + w * 1.5 });
    }
  });

  // 2. Decoupled Lower Steel Sub-Frame Pedestal (Y: 0.14..0.72, X: +0.90..+2.10)
  // Open front center (X: +1.10..+1.82) exposes the Edge GPU Rack neatly!
  const lowerBaseDeck = geo.makeRoundedBox(1.18, 0.046, 1.38, 0.008, 2, m.frameDark, 'trinity-granite-subdeck');
  lowerBaseDeck.position.set(1.50, 0.163, 0);
  graniteCore.add(lowerBaseDeck);

  // 4 heavy vertical steel pedestal columns
  for (const [px, pz] of isoCoords) {
    const col = geo.makeRoundedBox(0.088, 0.54, 0.088, 0.008, 2, m.frameDark);
    col.position.set(px, 0.45, pz);
    graniteCore.add(col);
  }

  // Side lower cleanroom skirts (cutaway shells so lower optical head & GPU rack shine in cutaway)
  const rightLowerSkirt = geo.makeRoundedBox(0.028, 0.52, 1.24, 0.006, 2, m.enamelWhite);
  rightLowerSkirt.position.set(2.085, 0.45, 0);
  rightLowerSkirt.userData.cutawayShell = true;
  rightLowerSkirt.userData.cutawayOpacity = 0.14;
  graniteCore.add(rightLowerSkirt);

  const rearLowerSkirt = geo.makeRoundedBox(1.16, 0.52, 0.028, 0.006, 2, m.frameMid);
  rearLowerSkirt.position.set(1.50, 0.45, -0.68);
  rearLowerSkirt.userData.cutawayShell = true;
  rearLowerSkirt.userData.cutawayOpacity = 0.14;
  graniteCore.add(rearLowerSkirt);

  // 4 Upper Air-Spring Micro-Isolator Pucks directly beneath the Black Granite Surface Plate (Y: 0.71..0.75)
  isoCoords.forEach(([px, pz]) => {
    const puck = geo.makeCylinder(0.058, 0.062, 0.042, 18, m.anodizedSilver);
    puck.position.set(px, 0.73, pz);
    graniteCore.add(puck);

    const rubberRing = geo.makeCylinder(0.052, 0.052, 0.018, 18, m.rubberDark);
    rubberRing.position.set(px, 0.73, pz);
    graniteCore.add(rubberRing);
  });

  // 3. Precision Black Granite Optical Surface Plate (X: +0.89..+2.11, Z: -0.70..+0.70, Y: 0.75..0.84)
  // Built around a true machined optical aperture cutout at X = +1.45 (X ∈ [1.34, 1.56], Z ∈ [-0.11, +0.11])
  const gY = 0.795;
  const gH = 0.09;

  const granLeft = geo.makeRoundedBox(0.45, gH, 1.40, 0.006, 2, m.graniteDark, 'trinity-granite-left');
  granLeft.position.set(1.115, gY, 0);
  graniteCore.add(granLeft);

  const granRight = geo.makeRoundedBox(0.55, gH, 1.40, 0.006, 2, m.graniteDark, 'trinity-granite-right');
  granRight.position.set(1.835, gY, 0);
  graniteCore.add(granRight);

  const granMidFront = geo.makeRoundedBox(0.22, gH, 0.59, 0.005, 2, m.graniteDark, 'trinity-granite-front');
  granMidFront.position.set(OPTICS_X, gY, 0.405);
  graniteCore.add(granMidFront);

  const granMidRear = geo.makeRoundedBox(0.22, gH, 0.59, 0.005, 2, m.graniteDark, 'trinity-granite-rear');
  granMidRear.position.set(OPTICS_X, gY, -0.405);
  graniteCore.add(granMidRear);

  // Brushed stainless bevel trim & engraved isolation label on granite front face
  const graniteBevelFront = geo.makeBox(1.22, 0.018, 0.016, m.anodizedSilver);
  graniteBevelFront.position.set(1.50, 0.835, 0.706);
  graniteCore.add(graniteBevelFront);

  const graniteLabelTex = registerTex(
    textures.createLabelTexture({
      brand: 'ZONE D · DECOUPLED GRANITE BED',
      subtitle: 'ACTIVE AIR-SPRING · 1μm METROLOGY',
      bg: '#0c1628',
      accent: '#10b981',
      width: 512,
      height: 84,
    })
  );
  const graniteLabelMat = registerMat(new THREE.MeshStandardMaterial({ map: graniteLabelTex, roughness: 0.28 }));
  const graniteLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.085), graniteLabelMat);
  graniteLabel.position.set(1.50, 0.785, 0.708);
  graniteCore.add(graniteLabel);

  // 4. Visible Seismic Decoupling Gap Marker at X = +0.882 (between Zone C airlock & Zone D granite!)
  const seismicEdgeMat = registerMat(textures.createLedMaterial(0x10b981, 1.3));
  const seismicStripTop = geo.makeBox(0.012, 0.018, 1.38, seismicEdgeMat, 'trinity-seismic-gap-strip');
  seismicStripTop.position.set(0.886, 0.836, 0);
  graniteCore.add(seismicStripTop);

  // Vertical isolation shield plane right inside the 30mm gap (visible when showIsolationViz is ON)
  const seismicPlaneMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const seismicPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.78), seismicPlaneMat);
  seismicPlane.rotation.y = Math.PI / 2;
  seismicPlane.position.set(0.872, 0.44, 0);
  graniteGroup.add(seismicPlane);

  geo.tagModule(graniteGroup, 'trinity-granite-base', EQUIPMENT_ID, {
    explodedOffset: [0.35, -0.22, 0.24],
  });
  root.add(graniteGroup);

  // ==========================================================================
  // MODULE 6: `trinity-avi-optics` — Compact 6-Side HEXA Optical Head (X = +1.45)
  // ==========================================================================
  const opticsGroup = new THREE.Group();
  opticsGroup.name = 'trinity-avi-optics';

  // Inner optical core so micro-drift tremor can be demonstrated when airlock isolation is OFF
  const opticsCore = new THREE.Group();
  opticsGroup.add(opticsCore);

  // 1. Rigid Rear Granite-Mounted Optical Bridge Column (Z = -0.34)
  const optColFoot = geo.makeRoundedBox(0.24, 0.026, 0.16, 0.005, 2, m.frameDark);
  optColFoot.position.set(OPTICS_X, BENCH_Y + 0.013, -0.34);
  opticsCore.add(optColFoot);

  const optColumn = geo.makeRoundedBox(0.14, 0.66, 0.095, 0.008, 2, m.anodizedSilver, 'trinity-avi-opt-column');
  optColumn.position.set(OPTICS_X, BENCH_Y + 0.345, -0.34);
  opticsCore.add(optColumn);

  const zMicroRail = geo.makeBox(0.048, 0.46, 0.026, m.brushedSteel);
  zMicroRail.position.set(OPTICS_X, BENCH_Y + 0.38, -0.285);
  opticsCore.add(zMicroRail);

  const optArm = geo.makeRoundedBox(0.28, 0.052, 0.38, 0.008, 2, m.frameDark, 'trinity-avi-opt-arm');
  optArm.position.set(OPTICS_X, 1.44, -0.16);
  opticsCore.add(optArm);

  // Badge on optical head
  const optBadgeTex = registerTex(
    textures.createLabelTexture({
      brand: 'HEXA 6-SIDE AVI',
      subtitle: 'TOP 3D · 4-SIDE · BOT BALL',
      bg: '#0b1526',
      accent: '#06e6ff',
      width: 384,
      height: 76,
    })
  );
  const optBadgeMat = registerMat(new THREE.MeshStandardMaterial({ map: optBadgeTex, roughness: 0.25 }));
  const optBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.046), optBadgeMat);
  optBadge.position.set(OPTICS_X, 1.44, 0.032);
  opticsCore.add(optBadge);

  // 2. Top 2D/3D Telecentric Camera, Coaxial Dome LED & Dual-Moiré Laser Projector (X = +1.36)
  const topCamX = OPTICS_X - 0.08;
  const topCamBody = geo.makeRoundedBox(0.068, 0.072, 0.068, 0.007, 2, m.darkMetal, 'trinity-top-cam');
  topCamBody.position.set(topCamX, 1.38, 0.0);
  opticsCore.add(topCamBody);

  const topLensUpper = geo.makeCylinder(0.028, 0.028, 0.11, 20, m.darkMetal);
  topLensUpper.position.set(topCamX, 1.29, 0.0);
  opticsCore.add(topLensUpper);

  const topFocusRing = geo.makeCylinder(0.032, 0.032, 0.02, 20, m.anodizedSilver);
  topFocusRing.position.set(topCamX, 1.245, 0.0);
  opticsCore.add(topFocusRing);

  const topLensLower = geo.makeCylinder(0.024, 0.02, 0.08, 20, m.darkMetal);
  topLensLower.position.set(topCamX, 1.19, 0.0);
  opticsCore.add(topLensLower);

  // Coaxial Dome LED Ring
  const topDome = geo.makeCylinder(0.048, 0.058, 0.038, 24, m.anodizedSilver);
  topDome.position.set(topCamX, 1.135, 0.0);
  opticsCore.add(topDome);

  const topDomeLedMat = registerMat(textures.createLedMaterial(0x7ceeff, 1.3));
  const topDomeLed = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 10, 26), topDomeLedMat);
  topDomeLed.rotation.x = Math.PI / 2;
  topDomeLed.position.set(topCamX, 1.115, 0.0);
  opticsCore.add(topDomeLed);

  // Off-Axis 3D Moiré Laser Projector
  const laserProj = new THREE.Group();
  laserProj.position.set(topCamX - 0.08, 1.22, 0.042);
  laserProj.rotation.z = 0.52;
  laserProj.rotation.x = -0.22;
  laserProj.add(geo.makeRoundedBox(0.038, 0.076, 0.038, 0.005, 2, m.frameDark));
  const projTip = geo.makeCylinder(0.013, 0.011, 0.026, 14, m.brushedSteel);
  projTip.position.y = -0.048;
  laserProj.add(projTip);
  opticsCore.add(laserProj);

  // Animated Cyan Top 3D Laser Sheet & Projected Moiré Fringe Grid
  const topOpticsFx = new THREE.Group();
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, -0.04, -0.24, -0.042, -0.04, -0.24, 0.042]), 3)
  );
  fanGeo.computeVertexNormals();
  const laserFanMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x06e6ff,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const laserFan = new THREE.Mesh(fanGeo, laserFanMat);
  laserFan.position.set(topCamX - 0.04, 1.18, 0);
  laserFan.rotation.z = 0.36;
  topOpticsFx.add(laserFan);

  const scanLineMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.003, 0.064), scanLineMat);
  scanLine.position.set(topCamX, RAIL_Y + 0.016, 0);
  topOpticsFx.add(scanLine);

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
  moirePlane.position.set(topCamX, RAIL_Y + 0.014, 0);
  topOpticsFx.add(moirePlane);
  opticsCore.add(topOpticsFx);

  // 3. HEXA 4-Side Angled Prism Ring & 4-Camera Octagonal Turret (X = +1.50, Z = 0.0)
  const side4X = OPTICS_X + 0.05;
  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 10, 8), m.anodizedSilver);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.rotation.z = Math.PI / 8;
  turretRing.position.set(side4X, 1.24, 0.0);
  turretRing.castShadow = true;
  opticsCore.add(turretRing);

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
  const side4FxGroup = new THREE.Group();
  const quadAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  quadAngles.forEach((angle, idx) => {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // 45° Optical Prism Mirror around rail datum (Y = 0.96, wide clearance for carrier shuttle!)
    const pHolder = new THREE.Group();
    pHolder.position.set(side4X + cosA * 0.088, RAIL_Y + 0.032, sinA * 0.088);
    pHolder.rotation.y = -angle;

    const stem = geo.makeBox(0.012, 0.11, 0.018, m.frameDark);
    stem.position.set(0.016, -0.055, 0);
    pHolder.add(stem);

    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.032), prismMat);
    prism.rotation.z = Math.PI / 4;
    pHolder.add(prism);

    const sLedMat = registerMat(textures.createLedMaterial(0x38bdf8, 1.1));
    const sLed = geo.makeBox(0.01, 0.012, 0.032, sLedMat);
    sLed.position.set(0.008, 0.024, 0);
    pHolder.add(sLed);
    strobeLedMeshes.push(sLed);

    opticsCore.add(pHolder);

    // Angled Telecentric Side-Camera Barrel on Octagonal Turret
    const sCam = new THREE.Group();
    sCam.position.set(side4X + cosA * 0.105, 1.24, sinA * 0.105);
    sCam.rotation.y = -angle;
    sCam.rotation.z = 0.26;
    const head = geo.makeRoundedBox(0.04, 0.046, 0.04, 0.005, 2, m.darkMetal);
    head.position.y = 0.028;
    sCam.add(head);
    const lens = geo.makeCylinder(0.015, 0.013, 0.062, 14, m.frameDark);
    lens.position.y = -0.024;
    sCam.add(lens);
    opticsCore.add(sCam);

    // 4-Way Strobe Flash Cone converging on package
    const bMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x22d3ee : 0xbae6fd,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.062, 12, 1, true), bMat);
    cone.position.set(side4X + cosA * 0.048, RAIL_Y + 0.026, sinA * 0.048);
    cone.lookAt(side4X, RAIL_Y + 0.015, 0);
    cone.rotateX(Math.PI / 2);
    side4FxGroup.add(cone);
    strobeBeamMeshes.push(cone);
  });
  opticsCore.add(side4FxGroup);

  // 4. Under-Rail Inverted Bottom 2D/3D Solder-Ball Optical Head (X = +1.45, inside granite aperture)
  const botCollar = geo.makeRoundedBox(0.22, 0.016, 0.22, 0.004, 2, m.anodizedSilver);
  botCollar.position.set(OPTICS_X, BENCH_Y + 0.004, 0);
  opticsCore.add(botCollar);

  const botWindow = geo.makeCylinder(0.056, 0.056, 0.008, 22, m.glassClear);
  botWindow.position.set(OPTICS_X, BENCH_Y + 0.018, 0);
  opticsCore.add(botWindow);

  const botRingLedMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
  const botRingLed = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0065, 10, 28), botRingLedMat);
  botRingLed.rotation.x = Math.PI / 2;
  botRingLed.position.set(OPTICS_X, BENCH_Y + 0.024, 0);
  opticsCore.add(botRingLed);

  // Inverted hanging camera cradle beneath granite plate (Y: 0.56..0.82)
  for (const [rx, rz] of [
    [-0.072, -0.072],
    [0.072, -0.072],
    [-0.072, 0.072],
    [0.072, 0.072],
  ]) {
    const rod = geo.makeCylinder(0.007, 0.007, 0.24, 10, m.brushedSteel);
    rod.position.set(OPTICS_X + rx, 0.70, rz);
    opticsCore.add(rod);
  }
  const botCradleBase = geo.makeRoundedBox(0.17, 0.018, 0.17, 0.005, 2, m.anodizedSilver);
  botCradleBase.position.set(OPTICS_X, 0.585, 0);
  opticsCore.add(botCradleBase);

  const botLens = geo.makeCylinder(0.032, 0.036, 0.10, 20, m.darkMetal);
  botLens.position.set(OPTICS_X, 0.75, 0);
  opticsCore.add(botLens);

  const botCam = geo.makeRoundedBox(0.082, 0.082, 0.082, 0.007, 2, m.darkMetal, 'trinity-bottom-cam');
  botCam.position.set(OPTICS_X, 0.64, 0);
  opticsCore.add(botCam);

  // Upward Illumination Cone & Rotating 3D BGA Solder-Ball Hologram Grid
  const botFxGroup = new THREE.Group();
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
  const upCone = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.06, 0.09, 24, 1, true), upConeMat);
  upCone.position.set(OPTICS_X, BENCH_Y + 0.065, 0);
  botFxGroup.add(upCone);

  const holoTex = registerTex(createBallGridHoloTexture());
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
  const holoGrid = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.082), holoMat);
  holoGrid.rotation.x = -Math.PI / 2;
  holoGrid.position.set(OPTICS_X, RAIL_Y - 0.012, 0);
  botFxGroup.add(holoGrid);
  opticsCore.add(botFxGroup);

  geo.tagModule(opticsGroup, 'trinity-avi-optics', EQUIPMENT_ID, {
    explodedOffset: [0.36, 0.46, 0.30],
  });
  root.add(opticsGroup);

  // ==========================================================================
  // MODULE 8: `trinity-sorter-ai` — 3-Bin JEDEC Outfeed Stackers + Edge GPU Rack
  // ==========================================================================
  const sorterAiGroup = new THREE.Group();
  sorterAiGroup.name = 'trinity-sorter-ai';

  const bgaTopTex = registerTex(textures.createBGATexture({ variant: 'top' }));
  const bgaBotTex = registerTex(textures.createBGATexture({ variant: 'bottom', ballsPerSide: 10 }));
  const trayPkgMat = registerMat(
    new THREE.MeshStandardMaterial({ map: bgaTopTex, color: 0xffffff, roughness: 0.32, metalness: 0.25 })
  );

  // 1. 3-Bin Multi-Bin JEDEC Outfeed Stacker Base (X = +1.92)
  const sorterDeck = geo.makeRoundedBox(0.32, 0.02, 0.94, 0.006, 2, m.frameDark, 'trinity-sorter-deck');
  sorterDeck.position.set(SORTER_X, BENCH_Y + 0.01, 0);
  sorterAiGroup.add(sorterDeck);

  const binConfigs = [
    { id: 'good', label: 'GOOD · BIN 1', z: 0.30, hex: 0x22c55e, css: '#22c55e', trays: 7, fill: 0.92 },
    { id: 'rework', label: 'REWORK · BIN 2', z: 0.0, hex: 0xf59e0b, css: '#f59e0b', trays: 4, fill: 0.55 },
    { id: 'reject', label: 'REJECT · BIN 3', z: -0.30, hex: 0xef4444, css: '#ef4444', trays: 3, fill: 0.42 },
  ];

  const binState = {};
  binConfigs.forEach((cfg) => {
    const bay = new THREE.Group();
    bay.name = `trinity-outfeed-${cfg.id}`;
    bay.position.set(SORTER_X, BENCH_Y + 0.02, cfg.z);

    const postH = 0.28;
    for (const [gx, gz] of [
      [-0.12, -0.082],
      [0.12, -0.082],
      [-0.12, 0.082],
      [0.12, 0.082],
    ]) {
      const post = geo.makeBox(0.014, postH, 0.014, m.anodizedSilver);
      post.position.set(gx, postH * 0.5, gz);
      bay.add(post);
    }

    const stack = new THREE.Group();
    const liftPlate = geo.makeBox(0.22, 0.008, 0.145, m.brushedSteel);
    liftPlate.position.y = 0.004;
    stack.add(liftPlate);

    for (let t = 0; t < cfg.trays; t++) {
      const tray = createJedecTrayMini(geo, m, trayPkgMat, 3, 4, t === cfg.trays - 1 ? cfg.fill : 1.0);
      tray.position.y = 0.01 + t * 0.0135;
      stack.add(tray);
    }
    const topTrayLocalY = 0.01 + (cfg.trays - 1) * 0.0135;
    stack.position.y = Math.max(0.012, 0.10 - topTrayLocalY);
    bay.add(stack);

    // Color-coded Bay LED indicator strips
    const ledMat1 = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const sideLed = geo.makeBox(0.014, 0.016, 0.165, ledMat1);
    sideLed.position.set(0.132, postH - 0.014, 0);
    bay.add(sideLed);

    const ledMat2 = registerMat(textures.createLedMaterial(cfg.hex, 1.35));
    const frontLed = geo.makeBox(0.23, 0.01, 0.012, ledMat2);
    frontLed.position.set(0, 0.012, 0.088);
    bay.add(frontLed);

    // Bin identification nameplate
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
    const sideBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.04), bMat);
    sideBadge.rotation.y = Math.PI / 2;
    sideBadge.position.set(0.138, 0.055, 0);
    bay.add(sideBadge);

    if (cfg.id === 'good') {
      const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.048), bMat);
      frontBadge.position.set(0, 0.05, 0.095);
      bay.add(frontBadge);
    }

    sorterAiGroup.add(bay);
    binState[cfg.id] = { ledMeshes: [sideLed, frontLed], stack, baseY: stack.position.y, pulse: 0 };
  });

  // 2. Compact High-Speed Zone-D Sort Picker Mini-Gantry (X: +1.62 .. +1.94, Y = 1.46)
  // Picks inspected packages exiting 6-Side AVI (X = +1.62, Z = 0) and sorts into GOOD/REWORK/REJECT (X = +1.92)!
  for (const sz of [-0.44, 0.44]) {
    const post = geo.makeRoundedBox(0.044, 0.62, 0.044, 0.005, 2, m.frameDark);
    post.position.set(1.78, BENCH_Y + 0.31, sz);
    sorterAiGroup.add(post);
  }
  const sortYRail = geo.makeRoundedBox(0.054, 0.056, 0.92, 0.006, 2, m.anodizedSilver);
  sortYRail.position.set(1.78, 1.46, 0);
  sorterAiGroup.add(sortYRail);

  const sortBridge = new THREE.Group();
  sortBridge.position.set(1.78, 1.46, 0);
  const sortXBeam = geo.makeRoundedBox(0.42, 0.052, 0.062, 0.006, 2, m.anodizedSilver);
  sortXBeam.position.set(0, 0.036, 0);
  sortBridge.add(sortXBeam);
  const sortCopper = geo.makeBox(0.38, 0.018, 0.008, m.copperBus);
  sortCopper.position.set(0, 0.036, 0.033);
  sortBridge.add(sortCopper);

  const sortCarriage = new THREE.Group();
  sortCarriage.position.set(-0.14, 0.02, 0.045);
  sortCarriage.add(geo.makeRoundedBox(0.078, 0.092, 0.042, 0.006, 2, m.frameDark));
  const sortVacLedMat = registerMat(textures.createLedMaterial(0x22c55e, 1.5));
  const sortVacLed = geo.makeBox(0.048, 0.01, 0.01, sortVacLedMat);
  sortVacLed.position.set(0, -0.025, 0.024);
  sortCarriage.add(sortVacLed);

  const sortZHead = new THREE.Group();
  sortZHead.position.set(0, -0.05, 0);
  const sortShaft = geo.makeCylinder(0.009, 0.009, 0.16, 12, m.brushedSteel);
  sortShaft.position.y = -0.05;
  sortZHead.add(sortShaft);
  const sortCup = geo.makeCylinder(0.006, 0.009, 0.022, 12, m.rubberDark);
  sortCup.position.y = -0.138;
  sortZHead.add(sortCup);
  sortCarriage.add(sortZHead);
  sortBridge.add(sortCarriage);
  sorterAiGroup.add(sortBridge);

  // Live package carried by Sort Picker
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
  sorterAiGroup.add(sortedPkg);

  // 3. Integrated Deep Learning Edge GPU Inference Server Rack (Lower Zone D Bay: X = +1.48, Y = 0.43, Z = +0.34)
  const gpuRack = new THREE.Group();
  gpuRack.name = 'trinity-edge-gpu-rack';
  gpuRack.position.set(1.48, 0.44, 0.34);

  gpuRack.add(geo.makeRoundedBox(0.68, 0.48, 0.56, 0.01, 2, m.frameDark, 'trinity-gpu-chassis'));
  for (const rx of [-0.31, 0.31]) {
    const rail = geo.makeBox(0.02, 0.44, 0.016, m.anodizedSilver);
    rail.position.set(rx, 0, 0.282);
    gpuRack.add(rail);
  }

  const gpuLedMeshes = [];
  const gpuBlades = [
    { y: 0.13, label: 'TRINITY EDGE AI · DUAL GPU', accent: '#06e6ff' },
    { y: 0.0, label: 'HEXA 6-SIDE DEEP LEARNING', accent: '#22d3ee' },
    { y: -0.13, label: 'COAXPRESS 6-CH SYNC CTRL', accent: '#38bdf8' },
  ];
  gpuBlades.forEach((b, idx) => {
    const face = geo.makeRoundedBox(0.58, 0.11, 0.026, 0.004, 2, m.darkMetal);
    face.position.set(0, b.y, 0.284);
    gpuRack.add(face);

    const lblTex = registerTex(
      textures.createLabelTexture({
        brand: b.label,
        bg: '#0c1524',
        accent: b.accent,
        width: 384,
        height: 54,
      })
    );
    const lblMat = registerMat(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.3 }));
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.038), lblMat);
    lbl.position.set(-0.06, b.y + 0.018, 0.299);
    gpuRack.add(lbl);

    for (let l = 0; l < 4; l++) {
      const hex = l === 0 ? 0x22c55e : 0x06e6ff;
      const lm = registerMat(textures.createLedMaterial(hex, 1.3));
      const led = geo.makeBox(0.014, 0.012, 0.012, lm);
      led.position.set(0.16 + l * 0.026, b.y - 0.018, 0.298);
      gpuRack.add(led);
      gpuLedMeshes.push({ mesh: led, phase: idx * 1.9 + l * 1.1 });
    }
  });

  // Glowing Edge AI vertical strips
  const gpuStripMeshes = [];
  for (const sx of [-0.335, 0.335]) {
    const sm = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
    const strip = geo.makeBox(0.012, 0.44, 0.014, sm);
    strip.position.set(sx, 0, 0.288);
    gpuRack.add(strip);
    gpuStripMeshes.push(strip);
  }
  sorterAiGroup.add(gpuRack);

  geo.tagModule(sorterAiGroup, 'trinity-sorter-ai', EQUIPMENT_ID, {
    explodedOffset: [0.66, 0.14, 0.26],
  });
  root.add(sorterAiGroup);

  const modules = [
    { id: 'trinity-granite-base', equipmentId: EQUIPMENT_ID, group: graniteGroup, object3D: graniteGroup },
    { id: 'trinity-avi-optics', equipmentId: EQUIPMENT_ID, group: opticsGroup, object3D: opticsGroup },
    { id: 'trinity-sorter-ai', equipmentId: EQUIPMENT_ID, group: sorterAiGroup, object3D: sorterAiGroup },
  ];

  // ==========================================================================
  // LIVE ANIMATION & PHYSICS-COUPLED UPDATE
  // ==========================================================================
  let animTime = 0;
  let sortPhase = 0;
  let sortCount = 0;
  let activeBin = 'good';
  let droppedThisCycle = false;

  const SORT_TIP_BASE_Y = 1.46 + 0.02 - 0.05 - 0.149; // World Y of nozzle tip when sortZHead.position.y = -0.05

  function setViewMode(mode) {
    // View mode cutaway/exploded transitions are orchestrated by allinone/index.js via shared root
    void mode;
  }

  function update(simState, dt = 0.016) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const playing = simState?.playing !== false;
    const speed = THREE.MathUtils.clamp(simState?.speed ?? 1.0, 0.1, 20.0);
    const aio = simState?.allinone || {};

    const useIsolation = aio.useAirlockIsolation !== false;
    const showViz = aio.showIsolationViz !== false;
    const systemUph = aio.systemUph ?? 18000;
    // Pace optical/sort speed gently according to effective system throughput (never freezes completely so demo stays alive)
    const uphRate = THREE.MathUtils.clamp(systemUph / 18000, 0.22, 1.45);

    if (playing) {
      animTime += safeDt * Math.min(speed, 8.0);
      const prevSort = sortPhase;
      sortPhase = (sortPhase + safeDt * 0.42 * speed * uphRate) % 1.0;
      if (sortPhase < prevSort) {
        sortCount++;
        const h = (sortCount * 37 + 11) % 100;
        activeBin = h < 12 ? 'reject' : h < 24 ? 'rework' : 'good';
        droppedThisCycle = false;
      }
    }

    // 1. Vibration Isolation & Seismic Drift Physics Visualization
    const isoHex = useIsolation ? 0x10b981 : 0xef4444;
    const opticHex = useIsolation ? 0x06e6ff : 0xf59e0b;

    seismicPlane.visible = showViz;
    if (seismicPlane.material) {
      seismicPlane.material.color.setHex(isoHex);
      seismicPlane.material.opacity = useIsolation
        ? 0.16 + 0.08 * Math.sin(animTime * 3.5)
        : 0.24 + 0.22 * Math.abs(Math.sin(animTime * 11.0));
    }
    if (seismicStripTop.material) {
      seismicStripTop.material.color.setHex(isoHex);
      seismicStripTop.material.emissive?.setHex(isoHex);
      seismicStripTop.material.emissiveIntensity = useIsolation ? 1.25 : 1.8 + 0.9 * Math.sin(animTime * 12);
    }

    for (const col of isoLedMeshes) {
      if (col.material) {
        col.material.color.setHex(isoHex);
        col.material.emissive?.setHex(isoHex);
        col.material.emissiveIntensity = useIsolation ? 1.3 : 1.9;
      }
    }

    // Expanding pneumatic damping wave rings under air-springs (bounded cleanly inside Zone D footprint)
    for (const ring of dampingWaveRings) {
      ring.mesh.visible = showViz;
      if (showViz) {
        const u = (animTime * (useIsolation ? 0.65 : 1.9) + ring.phase) % 1.0;
        const sc = 0.85 + u * (useIsolation ? 0.52 : 0.68);
        ring.mesh.scale.set(sc, sc, 1);
        if (ring.mesh.material) {
          ring.mesh.material.color.setHex(isoHex);
          ring.mesh.material.opacity = (1 - u) * (useIsolation ? 0.42 : 0.72);
        }
      }
    }

    // Visual tremor when airlock isolation is DISABLED (demonstrates 9.4μm optical drift failure!)
    if (!useIsolation && playing) {
      const jitterX = Math.sin(animTime * 43.0) * 0.0022;
      const jitterZ = Math.cos(animTime * 37.0) * 0.0018;
      graniteCore.position.set(jitterX * 0.45, 0, jitterZ * 0.45);
      opticsCore.position.set(jitterX, Math.sin(animTime * 51.0) * 0.0012, jitterZ);
    } else {
      graniteCore.position.set(0, 0, 0);
      opticsCore.position.set(0, 0, 0);
    }

    // 2. 6-Side HEXA Optics Laser Sheet, 4-Side Strobes & Bottom 3D Hologram
    topOpticsFx.visible = showViz;
    side4FxGroup.visible = showViz;
    botFxGroup.visible = showViz;

    if (topDomeLed.material) {
      topDomeLed.material.emissiveIntensity = showViz ? 1.35 + 0.45 * Math.sin(animTime * 6.0) : 0.25;
    }
    if (botRingLed.material) {
      botRingLed.material.color.setHex(opticHex);
      botRingLed.material.emissive?.setHex(opticHex);
      botRingLed.material.emissiveIntensity = showViz ? 1.3 + 0.5 * Math.sin(animTime * 7.2) : 0.22;
    }

    if (showViz) {
      const sweep = Math.sin(animTime * 9.0) * 0.025;
      scanLine.position.x = topCamX + sweep;
      laserFan.position.x = topCamX - 0.04 + sweep * 0.45;
      if (laserFan.material) {
        laserFan.material.color.setHex(opticHex);
        laserFan.material.opacity = 0.36 + 0.2 * Math.sin(animTime * 16.0);
      }
      if (moirePlane.material) {
        moirePlane.material.color.setHex(opticHex);
        moirePlane.material.opacity = 0.45 + 0.28 * Math.sin(animTime * 7.5);
      }

      // 4-Way HEXA strobe sequence
      for (let i = 0; i < 4; i++) {
        const pulse = Math.pow(Math.max(0, Math.sin(animTime * 15.0 - i * 1.15)), 4);
        if (strobeLedMeshes[i].material) {
          strobeLedMeshes[i].material.color.setHex(opticHex);
          strobeLedMeshes[i].material.emissive?.setHex(opticHex);
          strobeLedMeshes[i].material.emissiveIntensity = 0.55 + pulse * 2.2;
        }
        if (strobeBeamMeshes[i].material) {
          strobeBeamMeshes[i].material.color.setHex(opticHex);
          strobeBeamMeshes[i].material.opacity = 0.1 + pulse * 0.55;
        }
      }

      // Bottom 3D solder-ball hologram rotation & cone glow
      holoGrid.rotation.z = animTime * 0.55;
      if (upCone.material) {
        upCone.material.color.setHex(opticHex);
        upCone.material.opacity = 0.22 + 0.14 * Math.sin(animTime * 8.0);
      }
      if (holoGrid.material) {
        holoGrid.material.color.setHex(opticHex);
        holoGrid.material.opacity = 0.48 + 0.32 * (0.5 + 0.5 * Math.sin(animTime * 6.5));
      }
    }

    // 3. Zone-D High-Speed Sort Picker (X = +1.62 AVI exit -> X = +1.92 GOOD/REWORK/REJECT)
    const p = sortPhase;
    const targetBinZ = activeBin === 'good' ? 0.30 : activeBin === 'rework' ? 0.0 : -0.30;

    let bridgeZ = 0;
    if (p >= 0.34 && p < 0.62) {
      bridgeZ = THREE.MathUtils.lerp(0, targetBinZ, smoothstep(0.34, 0.62, p));
    } else if (p >= 0.62 && p < 0.78) {
      bridgeZ = targetBinZ;
    } else if (p >= 0.78) {
      bridgeZ = THREE.MathUtils.lerp(targetBinZ, 0, smoothstep(0.78, 0.96, p));
    }
    sortBridge.position.z = bridgeZ - 0.045;

    let pickX = 1.62;
    let tipY = 1.09;
    let holding = false;

    if (p < 0.16) {
      // Descend & pick inspected package from AVI Rail Exit (X = 1.62, Y = 0.93)
      pickX = 1.62;
      tipY = THREE.MathUtils.lerp(1.09, RAIL_Y + 0.012, smoothstep(0, 0.14, p));
      holding = p > 0.11;
    } else if (p < 0.32) {
      pickX = 1.62;
      tipY = THREE.MathUtils.lerp(RAIL_Y + 0.012, 1.09, smoothstep(0.16, 0.32, p));
      holding = true;
    } else if (p < 0.62) {
      pickX = THREE.MathUtils.lerp(1.62, SORTER_X, smoothstep(0.32, 0.62, p));
      tipY = 1.09;
      holding = true;
    } else if (p < 0.78) {
      pickX = SORTER_X;
      tipY = THREE.MathUtils.lerp(1.09, 0.97, smoothstep(0.62, 0.72, p));
      holding = p < 0.71;
      if (!holding && !droppedThisCycle) {
        droppedThisCycle = true;
        if (binState[activeBin]) binState[activeBin].pulse = 1.0;
      }
    } else {
      pickX = THREE.MathUtils.lerp(SORTER_X, 1.62, smoothstep(0.78, 0.96, p));
      tipY = THREE.MathUtils.lerp(0.97, 1.09, smoothstep(0.78, 0.86, p));
      holding = false;
    }

    sortCarriage.position.x = pickX - 1.78;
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

    // 4. Multi-Bin Outfeed LED Pulses & Edge AI GPU Rack Telemetry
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
        const blink = 0.4 + 0.6 * Math.abs(Math.sin(animTime * 9.5 + gl.phase));
        gl.mesh.material.emissiveIntensity = playing ? 0.55 + blink * 1.4 : 0.35;
      }
    }
    for (const st of gpuStripMeshes) {
      if (st.material && 'emissiveIntensity' in st.material) {
        st.material.emissiveIntensity = 1.2 + 0.4 * Math.sin(animTime * 4.0);
      }
    }
  }

  function dispose() {
    for (const tex of disposables.textures) tex?.dispose?.();
    for (const mat of disposables.materials) mat?.dispose?.();
    root.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
      }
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
