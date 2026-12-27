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
  createHMITexture,
  createThermalMapTexture,
  getThermalColor,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

/**
 * Helper: Builds a realistic multi-blade centrifugal circulation blower impeller.
 */
function buildCentrifugalImpeller(materials, radius = 0.17, blades = 9) {
  const imp = new THREE.Group();
  const hub = makeCylinder(radius * 0.28, radius * 0.28, 0.055, 16, materials.brushedSteel);
  imp.add(hub);

  const ring = makeCylinder(radius, radius, 0.012, 22, materials.anodizedSilver);
  ring.position.y = -0.022;
  imp.add(ring);

  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const blade = makeBox(radius * 0.68, 0.048, 0.008, materials.brushedSteel);
    blade.position.set(Math.cos(a) * radius * 0.56, 0.002, Math.sin(a) * radius * 0.56);
    blade.rotation.y = -a + 0.38;
    imp.add(blade);
  }
  return imp;
}

// =============================================================================
// Module 4: `dm1600-backplane`
// Rear High-Pin-Count Edge-Connector Backplane & ALPG Driver/PE Card Cage
// Bounds: X ∈ [-0.98, +0.54], Y ∈ [0.22, 1.82], Z ∈ [-0.86, -0.32]
// =============================================================================
export function buildDM1600Backplane(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-backplane';

  const ownedMaterials = [];

  // 1. Insulated Thermal Feedthrough Bulkhead Wall separating hot chamber from rear electronics
  const bulkhead = makeBox(1.52, 1.56, 0.068, materials.chamberInterior, 'ThermalFeedthroughWall');
  bulkhead.position.set(-0.22, 1.02, -0.34);
  group.add(bulkhead);

  // Twin vertical edge-connector backplane PCB strips with gold sockets (2 bays × 14 slots)
  for (const bx of [-0.59, 0.15]) {
    const bpPcb = makeBox(0.62, 1.42, 0.022, materials.pcbGreen);
    bpPcb.position.set(bx, 1.00, -0.39);
    group.add(bpPcb);

    for (let s = 0; s < 14; s++) {
      const sy = 0.32 + s * 0.094;
      const conn = makeBox(0.52, 0.020, 0.036, materials.frameDark);
      conn.position.set(bx, sy, -0.31);
      group.add(conn);

      const goldBar = makeBox(0.48, 0.008, 0.010, materials.goldPad);
      goldBar.position.set(bx, sy, -0.292);
      group.add(goldBar);
    }
  }

  // 2. Rear ALPG Pattern Generator & Driver/PE Card Cage (Z: -0.82 .. -0.44)
  const cageTop = makeBox(1.48, 0.036, 0.38, materials.frameDark);
  cageTop.position.set(-0.22, 1.72, -0.60);
  group.add(cageTop);

  const cageBot = makeBox(1.48, 0.036, 0.38, materials.frameDark);
  cageBot.position.set(-0.22, 0.28, -0.60);
  group.add(cageBot);

  for (const sx of [-0.95, -0.22, 0.51]) {
    const wall = makeBox(0.026, 1.44, 0.38, materials.frameMid);
    wall.position.set(sx, 1.00, -0.60);
    group.add(wall);
  }

  // 16 Vertical Driver/PE & ALPG Cards (8 per bay) with heatsinks, extractors, and blinking LEDs
  const cardLedMats = [];
  const cardXs = [];
  for (let b = 0; b < 2; b++) {
    const startX = b === 0 ? -0.88 : -0.15;
    for (let c = 0; c < 8; c++) {
      cardXs.push(startX + c * 0.078);
    }
  }

  cardXs.forEach((cx, idx) => {
    const isAlpg = idx % 4 === 0;
    const cardPcb = makeBox(0.014, 1.34, 0.32, isAlpg ? materials.pcbBlue : materials.pcbGreen);
    cardPcb.position.set(cx, 1.00, -0.58);
    group.add(cardPcb);

    // Brushed aluminum faceplate on rear edge (-Z)
    const face = makeBox(0.056, 1.36, 0.014, isAlpg ? materials.accentNavy : materials.anodizedSilver);
    face.position.set(cx, 1.00, -0.75);
    group.add(face);

    // Top/bottom ejector latches
    for (const sy of [0.38, 1.62]) {
      const latch = makeBox(0.022, 0.044, 0.026, materials.frameDark);
      latch.position.set(cx, sy, -0.768);
      group.add(latch);
    }

    // Card activity LED
    const ledMat = createLedMaterial(isAlpg ? 0x38bdf8 : 0x22c55e, 1.4);
    ownedMaterials.push(ledMat);
    const led = makeBox(0.014, 0.026, 0.012, ledMat);
    led.position.set(cx, 1.50, -0.762);
    group.add(led);
    cardLedMats.push({ mat: ledMat, idx, isAlpg });
  });

  // 4 Rear Cooling Exhaust Fans along bottom of card cage
  const rearFans = [];
  for (const fx of [-0.76, -0.40, -0.04, 0.32]) {
    const shroud = makeCylinder(0.095, 0.095, 0.036, 18, materials.frameDark);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(fx, 0.24, -0.78);
    group.add(shroud);

    const bladeHub = buildCentrifugalImpeller(materials, 0.082, 7);
    bladeHub.rotation.x = Math.PI / 2;
    bladeHub.position.set(fx, 0.24, -0.78);
    group.add(bladeHub);
    rearFans.push(bladeHub);
  }

  tagModule(group, 'dm1600-backplane', 'dm1600ch', {
    explodedOffset: [0, 0, -0.72],
  });

  let t = 0;

  return {
    id: 'dm1600-backplane',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0, 0, -0.72],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      t += safeDt;
      const playing = simState?.playing !== false;

      for (const fan of rearFans) {
        fan.rotation.z += safeDt * (playing ? 10.5 : 2.0);
      }

      for (const item of cardLedMats) {
        const pulse = 0.65 + 0.85 * Math.abs(Math.sin(t * (item.isAlpg ? 7.5 : 4.2) + item.idx * 0.65));
        item.mat.emissiveIntensity = playing ? pulse : 0.35;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 5: `dm1600-thermal`
// High-Flow Centrifugal Thermal Blowers, Heater Banks, Finned Heat Exchanger
// & Animated Laminar Thermal Airflow Particles/Ribbons
// Bounds: Overhead Plenum Y ∈ [1.74, 2.02], Left Thermal Duct X ∈ [-1.04, -0.84],
//         Airflow Stream spanning BIB rack X ∈ [-0.90, +0.46]
// =============================================================================
export function buildDM1600Thermal(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-thermal';

  const ownedMaterials = [];

  // 1. Overhead Centrifugal Thermal Plenum Housing & Twin Impellers
  const plenumBox = makeRoundedBox(1.50, 0.22, 0.96, 0.012, 2, materials.frameMid, 'ThermalPlenum');
  plenumBox.position.set(-0.22, 1.88, 0.14);
  group.add(plenumBox);

  const blowers = [];
  for (const bx of [-0.59, 0.15]) {
    // Volute scroll housing + motor dome
    const volute = makeCylinder(0.22, 0.22, 0.12, 24, materials.darkMetal);
    volute.position.set(bx, 1.84, 0.14);
    group.add(volute);

    const motor = makeCylinder(0.09, 0.10, 0.10, 16, materials.accentNavy);
    motor.position.set(bx, 1.98, 0.14);
    group.add(motor);

    const imp = buildCentrifugalImpeller(materials, 0.19, 9);
    imp.position.set(bx, 1.77, 0.14);
    group.add(imp);
    blowers.push(imp);
  }

  // 2. Multi-Stage Sheathed Heater Bank & Finned Chiller/LN2 Heat Exchanger (Left Plenum Wall)
  const heaterMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.15,
    metalness: 0.55,
    roughness: 0.28,
  });
  ownedMaterials.push(heaterMat);

  const coilTubes = [];
  for (let i = 0; i < 8; i++) {
    const cy = 0.38 + i * 0.175;
    const tube = makeCylinder(0.015, 0.015, 0.78, 12, heaterMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-0.97, cy, 0.14);
    group.add(tube);
    coilTubes.push(tube);
  }

  // Vertical aluminum radiator cooling fins across heat exchanger
  for (let fz = -0.22; fz <= 0.50; fz += 0.08) {
    const fin = makeBox(0.068, 1.36, 0.006, materials.anodizedSilver);
    fin.position.set(-0.97, 1.00, fz);
    group.add(fin);
  }

  // Chiller / LN2 Insulated Supply & Return Cryo-Pipes on Rear-Left
  const supplyPipe = makePipe(
    [
      [-0.98, 0.24, -0.18],
      [-0.98, 0.24, -0.58],
      [-0.98, 1.65, -0.58],
      [-0.96, 1.65, -0.24],
    ],
    0.022,
    materials.brushedSteel,
    20,
    'ChillerSupplyPipe'
  );
  group.add(supplyPipe);

  const returnPipe = makePipe(
    [
      [-0.92, 1.88, -0.24],
      [-0.92, 1.88, -0.66],
      [-0.92, 0.34, -0.66],
    ],
    0.018,
    materials.copperBus,
    18,
    'ChillerReturnPipe'
  );
  group.add(returnPipe);

  // 3. Animated Thermal Airflow Particles (InstancedMesh capsules sweeping horizontally & downward!)
  const particleCount = 68;
  const partGeo = new THREE.CapsuleGeometry(0.010, 0.058, 4, 6);
  const partMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2b,
    emissive: new THREE.Color(0xff6b2b),
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  ownedMaterials.push(partMat);

  const airflowMesh = new THREE.InstancedMesh(partGeo, partMat, particleCount);
  airflowMesh.castShadow = false;
  airflowMesh.receiveShadow = false;
  airflowMesh.name = 'DM1600ThermalAirflow';

  const particles = [];
  for (let i = 0; i < particleCount; i++) {
    const h1 = ((i * 73 + 19) % 97) / 97;
    const h2 = ((i * 41 + 7) % 89) / 89;
    const h3 = ((i * 59 + 31) % 83) / 83;
    const p = {
      y: THREE.MathUtils.lerp(0.34, 1.66, h1),
      z: THREE.MathUtils.lerp(-0.20, 0.48, h2),
      phase: h3,
      speed: 0.55 + ((i * 17) % 10) * 0.045,
      waveOff: i * 0.63,
    };
    particles.push(p);

    // Initialize instance matrices inside chamber at construction so Box3.min.y >= 0.000
    const x = THREE.MathUtils.lerp(-0.92, 0.48, p.phase);
    _dummy.position.set(x, p.y, p.z);
    _dummy.rotation.set(0, 0, Math.PI / 2);
    _dummy.scale.set(0.85, 0.85, 0.85);
    _dummy.updateMatrix();
    airflowMesh.setMatrixAt(i, _dummy.matrix);
  }
  airflowMesh.instanceMatrix.needsUpdate = true;
  airflowMesh.computeBoundingBox();
  airflowMesh.computeBoundingSphere();
  group.add(airflowMesh);

  // Subtle horizontal laminar airflow ribbons across chamber
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xff6b2b,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(ribbonMat);

  const ribbons = [];
  for (let r = 0; r < 4; r++) {
    const ry = 0.48 + r * 0.36;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.92, ry + 0.04, 0.14),
      new THREE.Vector3(-0.45, ry - 0.02, 0.20),
      new THREE.Vector3(0.02, ry + 0.03, 0.12),
      new THREE.Vector3(0.46, ry - 0.02, 0.16),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 8, false), ribbonMat);
    tube.castShadow = false;
    group.add(tube);
    ribbons.push(tube);
  }

  tagModule(group, 'dm1600-thermal', 'dm1600ch', {
    explodedOffset: [-0.35, 0.62, -0.22],
  });

  let elapsed = 0;

  return {
    id: 'dm1600-thermal',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [-0.35, 0.62, -0.22],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const burnIn = simState?.burnIn || {};
      const tempC = burnIn.currentTempC ?? 125;
      const showAirflow = burnIn.showAirflow !== false;
      const playing = simState?.playing !== false;

      getThermalColor(tempC, _tmpColor);
      const intensity = THREE.MathUtils.clamp(Math.abs(tempC - 25) / 110, 0.18, 1.0);

      // Update heater coils & airflow tint
      heaterMat.color.copy(_tmpColor);
      heaterMat.emissive.copy(_tmpColor);
      heaterMat.emissiveIntensity = 0.35 + intensity * 1.35;

      // Spin twin centrifugal impellers
      const fanSpeed = playing ? 7.5 + intensity * 7.5 : 1.5;
      blowers[0].rotation.y += safeDt * fanSpeed;
      blowers[1].rotation.y -= safeDt * fanSpeed;

      // Update laminar airflow visibility & particles (left-to-right cross-flow over BIBs!)
      airflowMesh.visible = showAirflow;
      for (const rib of ribbons) rib.visible = showAirflow;

      if (showAirflow) {
        partMat.color.copy(_tmpColor);
        partMat.emissive.copy(_tmpColor);
        partMat.emissiveIntensity = 0.55 + intensity * 1.1;
        partMat.opacity = 0.32 + intensity * 0.45;

        ribbonMat.color.copy(_tmpColor);
        ribbonMat.opacity = 0.14 + intensity * 0.16 + 0.05 * Math.sin(elapsed * 4.0);

        const speedScale = playing ? 0.8 + intensity * 1.1 : 0.15;
        for (let i = 0; i < particleCount; i++) {
          const p = particles[i];
          p.phase = (p.phase + safeDt * p.speed * speedScale) % 1;
          const x = THREE.MathUtils.lerp(-0.92, 0.48, p.phase);
          const yWave = Math.sin(elapsed * 3.0 + p.waveOff) * 0.022;
          const zWave = Math.cos(elapsed * 2.4 + p.waveOff) * 0.024;
          const edgeFade = Math.sin(p.phase * Math.PI);

          _dummy.position.set(x, p.y + yWave, p.z + zWave);
          _dummy.rotation.set(0, 0, Math.PI / 2);
          _dummy.scale.set(0.65 + edgeFade * 0.45, 0.55 + edgeFade * 0.9, 0.65 + edgeFade * 0.45);
          _dummy.updateMatrix();
          airflowMesh.setMatrixAt(i, _dummy.matrix);
        }
        airflowMesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 6: `dm1600-power`
// Heavy-Duty Programmable DC Power Supply Cabinet, Copper Busbars & Breaker Box
// Bounds: X ∈ [+0.62, +1.05], Y ∈ [0.16, 1.84], Z ∈ [-0.76, +0.76]
// =============================================================================
export function buildDM1600Power(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-power';

  const ownedMaterials = [];

  // 1. Internal Steel Rack Frame for 6 Programmable DC Power Modules (DPS/PPS)
  const rackX = 0.835;
  for (const sx of [-0.175, 0.175]) {
    const rail = makeBox(0.022, 1.56, 0.036, materials.frameDark);
    rail.position.set(rackX + sx, 1.00, 0.48);
    group.add(rail);
  }

  const pwrLedMats = [];
  for (let i = 0; i < 6; i++) {
    const py = 0.34 + i * 0.21;
    const modBox = makeRoundedBox(0.34, 0.165, 0.72, 0.006, 2, materials.darkMetal, `DPS_Module_${i + 1}`);
    modBox.position.set(rackX, py, 0.06);
    group.add(modBox);

    // Anodized front faceplate + meter bar + green/blue power LED
    const frontFace = makeBox(0.32, 0.145, 0.014, materials.frameMid);
    frontFace.position.set(rackX, py, 0.425);
    group.add(frontFace);

    const ledMat = createLedMaterial(i % 2 === 0 ? 0x22c55e : 0x38bdf8, 1.3);
    ownedMaterials.push(ledMat);
    const led = makeBox(0.09, 0.016, 0.010, ledMat);
    led.position.set(rackX - 0.07, py + 0.036, 0.435);
    group.add(led);
    pwrLedMats.push({ mat: ledMat, i });

    // Front cooling vent strip
    const vent = makeBox(0.14, 0.055, 0.008, materials.frameDark);
    vent.position.set(rackX + 0.06, py - 0.015, 0.434);
    group.add(vent);
  }

  // 2. Heavy Laminated High-Current Copper Busbars feeding Chamber & Backplane
  for (let b = 0; b < 3; b++) {
    const bz = -0.34 - b * 0.095;
    const vBus = makeBox(0.028, 1.44, 0.044, materials.copperBus, `CopperBusbar_${b + 1}`);
    vBus.position.set(0.68, 1.00, bz);
    group.add(vBus);

    // Ceramic insulator standoffs along busbars
    for (const iy of [0.45, 1.00, 1.55]) {
      const ins = makeCylinder(0.016, 0.018, 0.036, 12, materials.enamelWhite);
      ins.rotation.z = Math.PI / 2;
      ins.position.set(0.645, iy, bz);
      group.add(ins);
    }
  }

  // Horizontal feeder copper bars from DPS modules to vertical busbars
  for (let i = 0; i < 6; i++) {
    const py = 0.34 + i * 0.21;
    const feeder = makeBox(0.18, 0.018, 0.028, materials.copperBus);
    feeder.position.set(0.76, py, -0.34);
    group.add(feeder);
  }

  // 3. Main Safety Interlock Circuit Breaker Box (Upper-Front Power Bay)
  const breakerBox = makeRoundedBox(0.32, 0.26, 0.24, 0.008, 2, materials.frameDark, 'MainBreakerBox');
  breakerBox.position.set(rackX, 1.66, 0.42);
  group.add(breakerBox);

  const breakerFace = makeBox(0.18, 0.14, 0.014, materials.safetyYellow);
  breakerFace.position.set(rackX, 1.66, 0.545);
  group.add(breakerFace);

  const breakerRotary = makeRoundedBox(0.085, 0.028, 0.038, 0.005, 2, materials.accentCrimson);
  breakerRotary.position.set(rackX, 1.66, 0.568);
  breakerRotary.rotation.z = 0.45;
  group.add(breakerRotary);

  tagModule(group, 'dm1600-power', 'dm1600ch', {
    explodedOffset: [0.78, 0, -0.08],
  });

  let t = 0;

  return {
    id: 'dm1600-power',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0.78, 0, -0.08],
    update(simState, dt) {
      t += dt || 0.016;
      const powerKw = simState?.burnIn?.powerKw ?? 14.2;
      const loadFactor = THREE.MathUtils.clamp(powerKw / 25.0, 0.25, 1.0);
      for (const item of pwrLedMats) {
        item.mat.emissiveIntensity = 0.7 + loadFactor * 0.9 + 0.25 * Math.sin(t * 3.8 + item.i);
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 7: `dm1600-hmi`
// Swing-Arm Cleanroom HMI Monitor (Live Canvas), Physical EMO & 4-Tier Status Tower
// Bounds: Swing-arm on Front-Right column X ≈ +1.08, Y ≈ 1.45, Z ≈ +0.76
//         Status Tower on Top-Right Roof Corner X = +0.94, Y = 2.10, Z = +0.74
// =============================================================================
export function buildDM1600Hmi(materials) {
  const group = new THREE.Group();
  group.name = 'dm1600-hmi';

  const ownedMaterials = [];
  const ownedTextures = [];

  // 1. Articulated Swing-Arm Mount on Front-Right Structural Column
  const wallBracket = makeRoundedBox(0.06, 0.16, 0.10, 0.008, 2, materials.frameDark);
  wallBracket.position.set(1.11, 1.48, 0.68);
  group.add(wallBracket);

  const armPipe = makePipe(
    [
      [1.12, 1.48, 0.68],
      [1.24, 1.48, 0.76],
      [1.22, 1.48, 0.90],
    ],
    0.022,
    materials.anodizedSilver,
    14,
    'HMISwingArm'
  );
  group.add(armPipe);

  // 2. Cleanroom 19" Touchscreen HMI Enclosure (angled slightly toward front-right operator)
  const monitorPivot = new THREE.Group();
  monitorPivot.position.set(1.18, 1.48, 0.94);
  monitorPivot.rotation.y = -0.26;

  const bezel = makeRoundedBox(0.46, 0.34, 0.044, 0.012, 2, materials.frameDark, 'HMIBezel');
  monitorPivot.add(bezel);

  const trim = makeRoundedBox(0.47, 0.35, 0.018, 0.010, 2, materials.anodizedSilver);
  trim.position.z = -0.016;
  monitorPivot.add(trim);

  // Live updating HMI CanvasTexture
  const hmiTex = createHMITexture({
    title: 'DI DM1600CH MBT',
    subtitle: '48-SLOT DRAM BURN-IN MONITORING SYSTEM',
    accent: '#fb923c',
    mode: 'burnin',
    tempC: 125,
    slotsActive: 48,
    phase: 'STRESS',
  });
  ownedTextures.push(hmiTex);

  const screenMat = new THREE.MeshStandardMaterial({
    map: hmiTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hmiTex,
    emissiveIntensity: 0.68,
    roughness: 0.18,
    metalness: 0.08,
  });
  ownedMaterials.push(screenMat);

  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.28), screenMat);
  screenPlane.position.z = 0.024;
  monitorPivot.add(screenPlane);

  // Operator Pushbutton & E-Stop Pod mounted right below HMI screen
  const podBox = makeRoundedBox(0.44, 0.088, 0.072, 0.008, 2, materials.frameMid, 'OperatorControlPod');
  podBox.position.set(0, -0.225, 0.014);
  monitorPivot.add(podBox);

  // Yellow safety shroud + Red Mushroom EMO Emergency Stop button
  const emoCollar = makeCylinder(0.028, 0.030, 0.016, 18, materials.safetyYellow);
  emoCollar.rotation.x = Math.PI / 2;
  emoCollar.position.set(0.14, -0.225, 0.056);
  monitorPivot.add(emoCollar);

  const emoCap = makeCylinder(0.024, 0.020, 0.022, 18, materials.accentCrimson);
  emoCap.rotation.x = Math.PI / 2;
  emoCap.position.set(0.14, -0.225, 0.072);
  monitorPivot.add(emoCap);

  // Illuminated Start (Green) / Pause (Amber) / Reset (Blue) Cleanroom Pushbuttons
  const btnSpecs = [
    { x: -0.14, mat: materials.ledGreen },
    { x: -0.07, mat: materials.ledAmber },
    { x: 0.0, mat: materials.ledBlue },
  ];
  for (const b of btnSpecs) {
    const btn = makeCylinder(0.014, 0.014, 0.014, 14, b.mat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(b.x, -0.225, 0.054);
    monitorPivot.add(btn);
  }

  group.add(monitorPivot);

  // 3. Recessed Thermal Zone Mini-Gauge on Front Crown above Power Bay
  const thermMapTex = createThermalMapTexture({ tempC: 125 });
  ownedTextures.push(thermMapTex);
  const thermMapMat = new THREE.MeshStandardMaterial({
    map: thermMapTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: thermMapTex,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  ownedMaterials.push(thermMapMat);

  const subBezel = makeRoundedBox(0.36, 0.14, 0.022, 0.005, 2, materials.frameDark);
  subBezel.position.set(0.84, 1.99, 0.895);
  group.add(subBezel);

  const subFace = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.115), thermMapMat);
  subFace.position.set(0.84, 1.99, 0.908);
  group.add(subFace);

  // 4. 4-Tier Cleanroom LED Signal Status Tower mounted on Top-Right Roof
  const statusTower = createStatusTower(materials);
  statusTower.group.position.set(0.94, 2.10, 0.74);
  group.add(statusTower.group);

  tagModule(group, 'dm1600-hmi', 'dm1600ch', {
    explodedOffset: [0.68, 0.25, 0.42],
  });

  let elapsed = 0;
  let lastRedraw = -1;

  return {
    id: 'dm1600-hmi',
    equipmentId: 'dm1600ch',
    object3D: group,
    explodedOffset: [0.68, 0.25, 0.42],
    update(simState, dt) {
      elapsed += dt || 0.016;
      statusTower.update(simState, elapsed);

      // Update live HMI & thermal map canvases at ~2 Hz for smooth telemetry & low CPU overhead
      if (elapsed - lastRedraw >= 0.5 || lastRedraw < 0) {
        lastRedraw = elapsed;
        const b = simState?.burnIn || {};
        hmiTex.update({
          tempC: b.currentTempC ?? 125,
          phase: b.phase || 'STRESS',
          slotsActive: b.activeSlots ?? 48,
          yieldPct: b.yieldPct ?? 98.7,
        });
        thermMapTex.update(b.currentTempC ?? 125, b.zoneTempsC);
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
