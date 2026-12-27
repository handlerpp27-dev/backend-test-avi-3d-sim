import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  tagModule,
} from '../shared/geometryUtils.js';
import { createBIBTexture, getThermalColor } from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _passColor = new THREE.Color(0x22c55e);
const _failColor = new THREE.Color(0xef4444);
const _stressColor = new THREE.Color(0xf59e0b);
const _idleColor = new THREE.Color(0x38bdf8);

/**
 * Module 2: `dm1600-bib-rack`
 * High-Density Twin-Bay Vertical Burn-In Board (BIB) Rack
 * - 2 wide vertical rack bays × 14 visible horizontal BIB cards = 28 populated DRAM BIBs
 *   (representing the 48-slot / 4-rack MBT capacity cleanly without visual clutter).
 * - Each BIB uses `createBIBTexture({ variant: 'dram' })`, anodized aluminum stiffener rails,
 *   front ejector handle, rear gold edge-connector fingers, InstancedMesh DRAM socket/DUT
 *   packages, and real-time stressing/pass/fail emissive status LEDs!
 *
 * Bounds: X ∈ [-0.94, +0.50], Y ∈ [0.22, 1.78], Z ∈ [-0.38, +0.62]
 */
export function buildDM1600BibRack(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-bib-rack';

  const ownedMaterials = [];
  const ownedTextures = [];

  const bibTex = createBIBTexture({ variant: 'dram', rows: 8, cols: 16 });
  ownedTextures.push(bibTex);

  const bibPcbMat = new THREE.MeshStandardMaterial({
    map: bibTex,
    roughness: 0.36,
    metalness: 0.16,
  });
  ownedMaterials.push(bibPcbMat);

  // Twin vertical rack bays inside the thermal chamber (Left Bay X=-0.59, Right Bay X=+0.15)
  const bayCentersX = [-0.59, 0.15];
  const slotsPerBay = 14;
  const slotPitchY = 0.094;
  const startY = 0.32;
  const bibW = 0.60;
  const bibD = 0.72;
  const bibZ = 0.14;

  // Vertical stainless rack uprights & slotted aluminum card-guide rails
  for (const bx of bayCentersX) {
    for (const sx of [-1, 1]) {
      const uprightX = bx + sx * (bibW * 0.5 + 0.022);
      // Front & rear perforated rack stiles
      const fPost = makeBox(0.024, 1.50, 0.036, materials.brushedSteel);
      fPost.position.set(uprightX, 1.00, bibZ + bibD * 0.5 - 0.02);
      group.add(fPost);

      const rPost = makeBox(0.024, 1.50, 0.036, materials.brushedSteel);
      rPost.position.set(uprightX, 1.00, bibZ - bibD * 0.5 + 0.02);
      group.add(rPost);

      // Horizontal BIB guide channels for every slot
      for (let s = 0; s < slotsPerBay; s++) {
        const sy = startY + s * slotPitchY;
        const rail = makeBox(0.018, 0.012, bibD - 0.04, materials.anodizedSilver);
        rail.position.set(uprightX - sx * 0.012, sy - 0.008, bibZ);
        group.add(rail);
      }
    }

    // Top & bottom stainless rack cross-ties
    const topTie = makeBox(bibW + 0.08, 0.032, bibD, materials.frameMid);
    topTie.position.set(bx, startY + slotsPerBay * slotPitchY + 0.02, bibZ);
    group.add(topTie);

    const botTie = makeBox(bibW + 0.08, 0.032, bibD, materials.frameMid);
    botTie.position.set(bx, startY - 0.055, bibZ);
    group.add(botTie);
  }

  // InstancedMesh geometry for all 28 BIBs, front ejector handles, gold edge fingers,
  // DRAM DUT chips, and real-time DUT status LEDs!
  const totalBibs = bayCentersX.length * slotsPerBay; // 28 BIBs
  const dutCols = 8;
  const dutRows = 6;
  const dutsPerBib = dutCols * dutRows; // 48 visible DUTs per BIB = 1,344 live DUTs!
  const totalDuts = totalBibs * dutsPerBib;

  // Individual BIB PCB boards (top texture plane + substrate)
  const bibBoardGeo = new THREE.BoxGeometry(bibW, 0.010, bibD);
  const bibBoardInst = new THREE.InstancedMesh(bibBoardGeo, bibPcbMat, totalBibs);
  bibBoardInst.castShadow = true;
  bibBoardInst.receiveShadow = true;

  // Front anodized ejector bar per BIB
  const handleGeo = new THREE.BoxGeometry(bibW - 0.04, 0.016, 0.018);
  const handleInst = new THREE.InstancedMesh(handleGeo, materials.anodizedSilver, totalBibs);

  // Rear gold edge-connector strip plugging into backplane
  const edgeGeo = new THREE.BoxGeometry(bibW - 0.06, 0.008, 0.036);
  const edgeInst = new THREE.InstancedMesh(edgeGeo, materials.goldPad, totalBibs);

  // Front per-slot occupancy/stress status LED bar (28 slot LEDs)
  const slotLedGeo = new THREE.BoxGeometry(0.022, 0.012, 0.012);
  const slotLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x22c55e),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  ownedMaterials.push(slotLedMat);
  const slotLedInst = new THREE.InstancedMesh(slotLedGeo, slotLedMat, totalBibs);
  slotLedInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalBibs * 3), 3);

  // DRAM Burn-In Socket & Silicon IC Package array (InstancedMesh)
  const chipW = (bibW - 0.08) / dutCols * 0.72;
  const chipD = (bibD - 0.12) / dutRows * 0.68;
  const chipGeo = new THREE.BoxGeometry(chipW, 0.010, chipD);
  const chipInst = new THREE.InstancedMesh(chipGeo, materials.siliconDark, totalDuts);
  chipInst.castShadow = false;
  chipInst.receiveShadow = true;

  // Per-DUT Emissive Monitoring LED dots on top of sockets (real-time stress/pass/fail!)
  const dutLedGeo = new THREE.BoxGeometry(chipW * 0.56, 0.004, chipD * 0.44);
  const dutLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.08,
  });
  ownedMaterials.push(dutLedMat);
  const dutLedInst = new THREE.InstancedMesh(dutLedGeo, dutLedMat, totalDuts);
  dutLedInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalDuts * 3), 3);

  const bibMeta = [];
  const dutMeta = [];
  let bibIdx = 0;
  let dutIdx = 0;

  for (let b = 0; b < bayCentersX.length; b++) {
    const bx = bayCentersX[b];
    for (let s = 0; s < slotsPerBay; s++) {
      const sy = startY + s * slotPitchY;
      // Leave slot 4 in Right Bay slightly retracted/interactive for the loader shuttle demo!
      const isLoaderSlot = b === 1 && s === 4;
      bibMeta.push({ bibIdx, bx, sy, isLoaderSlot });

      _dummy.position.set(bx, sy, bibZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      bibBoardInst.setMatrixAt(bibIdx, _dummy.matrix);

      _dummy.position.set(bx, sy, bibZ + bibD * 0.5 + 0.010);
      _dummy.updateMatrix();
      handleInst.setMatrixAt(bibIdx, _dummy.matrix);

      _dummy.position.set(bx, sy, bibZ - bibD * 0.5 - 0.016);
      _dummy.updateMatrix();
      edgeInst.setMatrixAt(bibIdx, _dummy.matrix);

      _dummy.position.set(bx - bibW * 0.5 + 0.025, sy, bibZ + bibD * 0.5 + 0.018);
      _dummy.updateMatrix();
      slotLedInst.setMatrixAt(bibIdx, _dummy.matrix);
      slotLedInst.setColorAt(bibIdx, _passColor);

      // Populate DUT sockets on this BIB
      const usableW = bibW - 0.09;
      const usableD = bibD - 0.14;
      const stepX = usableW / dutCols;
      const stepZ = usableD / dutRows;
      const sx0 = bx - usableW * 0.5 + stepX * 0.5;
      const sz0 = bibZ - usableD * 0.5 + stepZ * 0.5;

      for (let r = 0; r < dutRows; r++) {
        for (let c = 0; c < dutCols; c++) {
          const px = sx0 + c * stepX;
          const pz = sz0 + r * stepZ;
          const hash = (bibIdx * 53 + r * 19 + c * 11) % 100;
          const isFail = hash < 2; // ~2% realistic DRAM infant-mortality fail rate

          _dummy.position.set(px, sy + 0.010, pz);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          chipInst.setMatrixAt(dutIdx, _dummy.matrix);

          _dummy.position.set(px, sy + 0.017, pz);
          _dummy.updateMatrix();
          dutLedInst.setMatrixAt(dutIdx, _dummy.matrix);

          dutLedInst.setColorAt(dutIdx, isFail ? _failColor : _passColor);
          dutMeta.push({ dutIdx, bibIdx, isFail, hash, isLoaderSlot });
          dutIdx++;
        }
      }
      bibIdx++;
    }
  }

  bibBoardInst.instanceMatrix.needsUpdate = true;
  handleInst.instanceMatrix.needsUpdate = true;
  edgeInst.instanceMatrix.needsUpdate = true;
  slotLedInst.instanceMatrix.needsUpdate = true;
  slotLedInst.instanceColor.needsUpdate = true;
  chipInst.instanceMatrix.needsUpdate = true;
  dutLedInst.instanceMatrix.needsUpdate = true;
  dutLedInst.instanceColor.needsUpdate = true;

  group.add(bibBoardInst, handleInst, edgeInst, slotLedInst, chipInst, dutLedInst);

  tagModule(group, 'dm1600-bib-rack', 'dm1600ch', {
    explodedOffset: [0, 0, 0.16],
  });

  let elapsed = 0;
  let lastLedBucket = -1;

  return {
    id: 'dm1600-bib-rack',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0, 0, 0.16],
    update(simState, dt) {
      elapsed += dt || 0.016;
      const burnIn = simState?.burnIn || {};
      const phase = burnIn.phase || 'STRESS';
      const tempC = burnIn.currentTempC ?? 125;

      // Refresh per-DUT & per-slot emissive LED colors smoothly (~8 Hz bucket to stay lightweight)
      const bucket = Math.floor(elapsed * 8);
      if (bucket !== lastLedBucket) {
        lastLedBucket = bucket;
        getThermalColor(tempC, _tmpColor);

        for (let i = 0; i < totalBibs; i++) {
          if (phase === 'STRESS' || phase === 'SOAK') {
            const wave = Math.sin(elapsed * 4.0 + i * 0.45) > 0;
            slotLedInst.setColorAt(i, wave ? _stressColor : _tmpColor);
          } else if (phase === 'LOAD' || phase === 'UNLOAD') {
            slotLedInst.setColorAt(i, _idleColor);
          } else {
            slotLedInst.setColorAt(i, _passColor);
          }
        }
        slotLedInst.instanceColor.needsUpdate = true;

        for (let i = 0; i < dutMeta.length; i++) {
          const d = dutMeta[i];
          if (phase === 'LOAD' || phase === 'UNLOAD') {
            dutLedInst.setColorAt(i, _idleColor);
          } else if (phase === 'RAMP') {
            dutLedInst.setColorAt(i, _tmpColor);
          } else if (phase === 'SOAK' || phase === 'STRESS') {
            if (d.isFail) {
              dutLedInst.setColorAt(i, _failColor);
            } else {
              // Subtle animated ALPG functional pattern scan wave across sockets
              const activePulse = ((d.hash + bucket * 3) % 16) < 4;
              dutLedInst.setColorAt(i, activePulse ? _stressColor : _passColor);
            }
          } else {
            dutLedInst.setColorAt(i, d.isFail ? _failColor : _passColor);
          }
        }
        dutLedInst.instanceColor.needsUpdate = true;
      }

      dutLedMat.emissiveIntensity =
        phase === 'STRESS' ? 1.2 + 0.55 * Math.sin(elapsed * 6.0) : 0.95;
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Module 3: `dm1600-bib-loader`
 * Front BIB Transfer Cart / Auto-Insertion Shuttle Mechanism
 * - Cleanroom stainless wheeled BIB docking cart grounded squarely at Y = 0
 * - Precision Z-axis linear rails, alignment rollers, clamping gripper arms,
 *   overhead barcode/RFID BIB scanner, and an animated BIB card sliding smoothly
 *   in and out of the chamber during LOAD/UNLOAD phases!
 *
 * Bounds: X ∈ [-0.30, +0.60], Y ∈ [0.00, 0.96], Z ∈ [+0.94, +1.52]
 */
export function buildDM1600BibLoader(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-bib-loader';

  const ownedMaterials = [];
  const ownedTextures = [];

  // Aligned directly in front of Right Chamber Bay (X = +0.15)
  const cx = 0.15;
  const cartW = 0.72;
  const cartD = 0.50;
  const cartZ = 1.18;

  // 1. Cleanroom Stainless Wheeled Cart Base & 4 Swivel Casters (Y = 0.00 .. 0.12)
  const wheelR = 0.036;
  const casterOffsets = [
    [-cartW * 0.42, -cartD * 0.40],
    [cartW * 0.42, -cartD * 0.40],
    [-cartW * 0.42, cartD * 0.40],
    [cartW * 0.42, cartD * 0.40],
  ];
  for (const [ox, oz] of casterOffsets) {
    const wheel = makeCylinder(wheelR, wheelR, 0.026, 16, materials.rubberDark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(cx + ox, wheelR, cartZ + oz);
    group.add(wheel);

    const hub = makeCylinder(0.016, 0.016, 0.030, 12, materials.anodizedSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(cx + ox, wheelR, cartZ + oz);
    group.add(hub);

    const fork = makeBox(0.038, 0.044, 0.038, materials.brushedSteel);
    fork.position.set(cx + ox, wheelR + 0.034, cartZ + oz);
    group.add(fork);
  }

  const cartBase = makeRoundedBox(cartW, 0.048, cartD, 0.008, 2, materials.frameDark, 'LoaderCartBase');
  cartBase.position.set(cx, 0.112, cartZ);
  group.add(cartBase);

  // 4 Vertical stainless tubular cart posts (Y: 0.13 .. 0.76)
  for (const [ox, oz] of casterOffsets) {
    const post = makeCylinder(0.016, 0.016, 0.62, 12, materials.brushedSteel);
    post.position.set(cx + ox, 0.44, cartZ + oz);
    group.add(post);
  }

  // Ergonomic Rear Push-Handle Bar on Cart (+Z operator side)
  const pushBar = makeCylinder(0.014, 0.014, cartW - 0.08, 12, materials.brushedSteel);
  pushBar.rotation.z = Math.PI / 2;
  pushBar.position.set(cx, 0.88, cartZ + cartD * 0.5 + 0.04);
  group.add(pushBar);

  for (const sx of [-1, 1]) {
    const arm = makeBox(0.022, 0.15, 0.024, materials.frameDark);
    arm.position.set(cx + sx * (cartW * 0.42), 0.81, cartZ + cartD * 0.45);
    arm.rotation.x = 0.25;
    group.add(arm);
  }

  // Lower spare BIB buffer magazine (3 staged BIBs resting neatly in the cart!)
  const cartBibTex = createBIBTexture({ variant: 'dram', rows: 6, cols: 12 });
  ownedTextures.push(cartBibTex);
  const cartBibMat = new THREE.MeshStandardMaterial({
    map: cartBibTex,
    roughness: 0.36,
    metalness: 0.16,
  });
  ownedMaterials.push(cartBibMat);

  for (let i = 0; i < 3; i++) {
    const stY = 0.24 + i * 0.11;
    const stagedBib = makeBox(0.58, 0.012, 0.46, cartBibMat);
    stagedBib.position.set(cx, stY, cartZ);
    group.add(stagedBib);

    const stagedHandle = makeBox(0.54, 0.016, 0.016, materials.anodizedSilver);
    stagedHandle.position.set(cx, stY, cartZ + 0.238);
    group.add(stagedHandle);
  }

  // 2. Top Precision Linear Auto-Insertion Shuttle Deck (Y = 0.70, aligned to Slot #4 at Y = 0.696)
  const deckY = 0.696;
  const deckPlate = makeRoundedBox(cartW, 0.036, cartD + 0.04, 0.008, 2, materials.anodizedSilver, 'ShuttleDeck');
  deckPlate.position.set(cx, deckY - 0.032, cartZ - 0.02);
  group.add(deckPlate);

  // Twin polished linear guide rails & docking alignment cones pointing toward chamber (-Z)
  for (const sx of [-1, 1]) {
    const guideRail = makeBox(0.024, 0.022, cartD + 0.08, materials.brushedSteel);
    guideRail.position.set(cx + sx * 0.315, deckY, cartZ - 0.04);
    group.add(guideRail);

    const dockCone = makeCylinder(0.008, 0.020, 0.055, 14, materials.goldPad);
    dockCone.rotation.x = -Math.PI / 2;
    dockCone.position.set(cx + sx * 0.315, deckY - 0.032, cartZ - cartD * 0.5 - 0.055);
    group.add(dockCone);
  }

  // Overhead BIB ID Barcode / RFID Scanner Bridge + Cyan Scan Beam
  const scannerArch = makeRoundedBox(cartW + 0.02, 0.044, 0.058, 0.006, 2, materials.frameDark);
  scannerArch.position.set(cx, deckY + 0.155, cartZ - 0.16);
  group.add(scannerArch);
  for (const sx of [-1, 1]) {
    const leg = makeBox(0.026, 0.16, 0.042, materials.frameDark);
    leg.position.set(cx + sx * (cartW * 0.48), deckY + 0.075, cartZ - 0.16);
    group.add(leg);
  }
  const scanHead = makeBox(0.085, 0.032, 0.042, materials.accentNavy);
  scanHead.position.set(cx, deckY + 0.125, cartZ - 0.16);
  group.add(scanHead);

  const scanBeamMat = new THREE.MeshBasicMaterial({
    color: 0x06e6ff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(scanBeamMat);
  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.11), scanBeamMat);
  scanBeam.position.set(cx, deckY + 0.062, cartZ - 0.16);
  group.add(scanBeam);

  // 3. Moving Insertion Shuttle Carriage + Active Burn-In Board
  const shuttleGroup = new THREE.Group();
  shuttleGroup.name = 'dm1600-active-bib-shuttle';
  shuttleGroup.position.set(cx, deckY, cartZ - 0.02);

  const activeBib = makeBox(0.58, 0.012, 0.54, cartBibMat, 'ActiveShuttleBIB');
  shuttleGroup.add(activeBib);

  const activeGoldEdge = makeBox(0.52, 0.010, 0.032, materials.goldPad);
  activeGoldEdge.position.set(0, 0, -0.282);
  shuttleGroup.add(activeGoldEdge);

  const activeHandle = makeBox(0.54, 0.018, 0.018, materials.anodizedSilver);
  activeHandle.position.set(0, 0.002, 0.278);
  shuttleGroup.add(activeHandle);

  // Soft-docking clamping pusher blocks behind the active BIB
  const pusherBar = makeRoundedBox(0.64, 0.028, 0.032, 0.005, 2, materials.accentNavy);
  pusherBar.position.set(0, 0.006, 0.305);
  shuttleGroup.add(pusherBar);

  // Status LED on pusher bar
  const shuttleLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  ownedMaterials.push(shuttleLedMat);
  const shuttleLed = makeBox(0.18, 0.010, 0.010, shuttleLedMat);
  shuttleLed.position.set(0, 0.022, 0.315);
  shuttleGroup.add(shuttleLed);

  group.add(shuttleGroup);

  tagModule(group, 'dm1600-bib-loader', 'dm1600ch', {
    explodedOffset: [0, 0, 0.82],
  });

  let animTime = 0;

  return {
    id: 'dm1600-bib-loader',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0, 0, 0.82],
    update(simState, dt) {
      const playing = simState?.playing !== false;
      const speed = simState?.speed ?? 1.0;
      if (playing) animTime += (dt || 0.016) * Math.min(speed, 4.0);

      const burnIn = simState?.burnIn || {};
      const phase = burnIn.phase || 'STRESS';
      const loaderProg = typeof burnIn.loaderProgress === 'number' ? burnIn.loaderProgress : 0;

      // Slide the active BIB smoothly along Z into the chamber during LOAD/UNLOAD,
      // or gently stage on the cart deck during active burn-in.
      let travelZ = 0;
      if (phase === 'LOAD') {
        travelZ = -0.54 * THREE.MathUtils.clamp(loaderProg, 0, 1);
      } else if (phase === 'UNLOAD') {
        travelZ = -0.54 * (1 - THREE.MathUtils.clamp(loaderProg, 0, 1));
      } else {
        // Subtle idle docking readiness breathing motion so mechanism looks alive
        travelZ = -0.06 * (0.5 + 0.5 * Math.sin(animTime * 0.9));
      }

      shuttleGroup.position.z = cartZ - 0.02 + travelZ;

      const scanning = phase === 'LOAD' || phase === 'UNLOAD';
      scanBeam.visible = scanning || Math.sin(animTime * 2.5) > 0.3;
      scanBeamMat.opacity = scanning ? 0.45 + 0.25 * Math.sin(animTime * 14) : 0.18;
      shuttleLedMat.emissive.setHex(scanning ? 0x22d3ee : 0x22c55e);
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
