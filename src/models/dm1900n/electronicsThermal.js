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
import { resolveZoneTemps } from './chamberAndBibs.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function buildCompactFan(materials, radius = 0.115) {
  const fan = new THREE.Group();
  const hub = makeCylinder(radius * 0.30, radius * 0.30, 0.036, 14, materials.brushedSteel);
  fan.add(hub);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const blade = makeBox(radius * 0.66, 0.026, 0.008, materials.anodizedSilver);
    blade.position.set(Math.cos(a) * radius * 0.56, 0, Math.sin(a) * radius * 0.56);
    blade.rotation.y = -a + 0.42;
    fan.add(blade);
  }
  return fan;
}

// =============================================================================
// Module 3: `dm1900-highspeed-pe`
// Rear 144-I/O High-Speed Pin Electronics & FPGA Controller Drawers
// with Visible Copper Heatpipes & Coaxial/High-Speed Harness Bundles
// Bounds: X ∈ [-0.82, +0.49], Y ∈ [0.36, 1.74], Z ∈ [-0.79, -0.26]
// =============================================================================
export function buildDM1900HighSpeedPE(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-highspeed-pe';

  const ownedMaterials = [];

  // Rear insulated thermal interface bulkhead behind the 4 flex zones
  const bulkhead = makeBox(1.30, 1.38, 0.048, materials.chamberInterior, 'MFTBackplaneBulkhead');
  bulkhead.position.set(-0.165, 1.055, -0.28);
  group.add(bulkhead);

  // 4 Modular Slide-Out High-Speed FPGA / Pin Electronics Drawers (aligned 1:1 with Z1..Z4!)
  const drawerZones = [
    { id: 0, cx: -0.50, cy: 1.395 },
    { id: 1, cx: 0.17, cy: 1.395 },
    { id: 2, cx: -0.50, cy: 0.715 },
    { id: 3, cx: 0.17, cy: 0.715 },
  ];

  const fpgaLedMats = [];

  for (const dz of drawerZones) {
    // Slide-out drawer chassis
    const trayBase = makeRoundedBox(0.60, 0.028, 0.44, 0.005, 2, materials.darkMetal);
    trayBase.position.set(dz.cx, dz.cy - 0.24, -0.54);
    group.add(trayBase);

    // High-speed impedance-controlled blue PCB motherboard inside drawer
    const peBoard = makeBox(0.56, 0.016, 0.40, materials.pcbBlue, `FPGA_PE_Board_Z${dz.id + 1}`);
    peBoard.position.set(dz.cx, dz.cy - 0.215, -0.53);
    group.add(peBoard);

    // 2 Large Dark-Silicon High-Speed FPGA Controller Dies + Finned Aluminum Heatsinks
    for (const dx of [-0.14, 0.14]) {
      const fpgaPkg = makeBox(0.11, 0.018, 0.11, materials.siliconDark);
      fpgaPkg.position.set(dz.cx + dx, dz.cy - 0.198, -0.52);
      group.add(fpgaPkg);

      // Finned heatsink fins over FPGA
      for (let f = -3; f <= 3; f++) {
        const fin = makeBox(0.006, 0.042, 0.105, materials.anodizedSilver);
        fin.position.set(dz.cx + dx + f * 0.014, dz.cy - 0.168, -0.52);
        group.add(fin);
      }

      // Curved Copper Heatpipes sweeping from FPGA heatsink to rear cold-plate radiator!
      const heatpipe = makePipe(
        [
          [dz.cx + dx, dz.cy - 0.175, -0.50],
          [dz.cx + dx * 0.85, dz.cy - 0.12, -0.62],
          [dz.cx + dx, dz.cy - 0.04, -0.71],
          [dz.cx + dx * 0.65, dz.cy + 0.12, -0.71],
        ],
        0.009,
        materials.copperBus,
        16,
        `CopperHeatpipe_Z${dz.id + 1}`
      );
      group.add(heatpipe);
    }

    // 3 High-Speed Coaxial / Twinax Harness Bundles routing 144-I/O signals into the Flex Zone backplane!
    for (let h = -1; h <= 1; h++) {
      const hx = dz.cx + h * 0.17;
      const harness = makePipe(
        [
          [hx, dz.cy - 0.19, -0.44],
          [hx, dz.cy - 0.08, -0.36],
          [hx, dz.cy + 0.06, -0.34],
          [hx, dz.cy + 0.14, -0.30],
        ],
        0.010,
        h === 0 ? materials.accentTeal : materials.rubberDark,
        14
      );
      group.add(harness);
    }

    // Rear drawer aluminum pull-faceplate (-Z) with Link Eye-Margin Status LEDs
    const rearFace = makeRoundedBox(0.58, 0.54, 0.018, 0.005, 2, materials.frameDark);
    rearFace.position.set(dz.cx, dz.cy, -0.76);
    group.add(rearFace);

    // Anodized pull handle + teal zone stripe on rear drawer
    const pullBar = makeBox(0.24, 0.022, 0.024, materials.anodizedSilver);
    pullBar.position.set(dz.cx, dz.cy + 0.19, -0.782);
    group.add(pullBar);

    const ledMat = createLedMaterial(0x22d3ee, 1.5);
    ownedMaterials.push(ledMat);
    const led = makeBox(0.085, 0.018, 0.010, ledMat);
    led.position.set(dz.cx - 0.19, dz.cy + 0.19, -0.774);
    group.add(led);
    fpgaLedMats.push({ mat: ledMat, id: dz.id });
  }

  tagModule(group, 'dm1900-highspeed-pe', 'dm1900n', {
    explodedOffset: [0, 0, -0.68],
  });

  let t = 0;

  return {
    id: 'dm1900-highspeed-pe',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0, 0, -0.68],
    update(simState, dt) {
      t += dt || 0.016;
      const playing = simState?.playing !== false;
      for (const item of fpgaLedMats) {
        item.mat.emissiveIntensity = playing
          ? 0.9 + 0.75 * Math.abs(Math.sin(t * 6.5 + item.id * 1.1))
          : 0.35;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 4: `dm1900-thermal-manifold`
// Independent Per-Zone Precision Air/Liquid Cooling Manifold & Compact Blower Array
// with Animated Per-Zone Thermal Airflow & Glow!
// Bounds: Left Liquid Manifold X ∈ [-0.92, -0.80], Overhead 4-Blower Plenum Y ∈ [1.74, 1.94]
// =============================================================================
export function buildDM1900ThermalManifold(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-thermal-manifold';

  const ownedMaterials = [];

  // 1. Left-Side Vertical Air/Liquid Cooling Manifold Column (Supply Blue + Return Copper)
  const supplyHeader = makeCylinder(0.022, 0.022, 1.52, 16, materials.accentTeal, 'CoolantSupplyHeader');
  supplyHeader.position.set(-0.875, 1.02, 0.06);
  group.add(supplyHeader);

  const returnHeader = makeCylinder(0.022, 0.022, 1.52, 16, materials.copperBus, 'CoolantReturnHeader');
  returnHeader.position.set(-0.875, 1.02, -0.08);
  group.add(returnHeader);

  // 4 Independent Branch Coolant Loops + Brass Flow-Control Valves into Z1..Z4
  const branchHeights = [1.56, 1.24, 0.88, 0.56];
  branchHeights.forEach((by, idx) => {
    const valve = makeCylinder(0.018, 0.018, 0.036, 12, materials.goldPad);
    valve.rotation.z = Math.PI / 2;
    valve.position.set(-0.85, by, 0.06);
    group.add(valve);

    const loopPipe = makePipe(
      [
        [-0.875, by, 0.06],
        [-0.81, by, 0.08],
        [-0.78, by, 0.16],
      ],
      0.011,
      idx % 2 === 0 ? materials.accentTeal : materials.brushedSteel,
      12
    );
    group.add(loopPipe);

    const retPipe = makePipe(
      [
        [-0.875, by - 0.04, -0.08],
        [-0.80, by - 0.04, -0.06],
        [-0.77, by - 0.04, 0.04],
      ],
      0.011,
      materials.copperBus,
      12
    );
    group.add(retPipe);
  });

  // 2. Overhead 4-Zone Compact Blower Plenum (Y: 1.75 .. 1.94)
  const plenumFrame = makeRoundedBox(1.30, 0.14, 0.82, 0.010, 2, materials.frameDark, 'MFTBlowerPlenum');
  plenumFrame.position.set(-0.165, 1.84, 0.14);
  group.add(plenumFrame);

  const zoneBlowers = [];
  const blowerCoords = [
    [-0.50, 0.34],
    [0.17, 0.34],
    [-0.50, -0.06],
    [0.17, -0.06],
  ];
  for (const [bx, bz] of blowerCoords) {
    const shroud = makeCylinder(0.135, 0.135, 0.065, 20, materials.accentNavy);
    shroud.position.set(bx, 1.83, bz);
    group.add(shroud);

    const fan = buildCompactFan(materials, 0.115);
    fan.position.set(bx, 1.79, bz);
    group.add(fan);
    zoneBlowers.push(fan);
  }

  // 3. Per-Zone Internal Thermal Glow Strips + Animated InstancedMesh Airflow Particles
  const zoneGlowMats = [];
  const zoneCenters = [
    { id: 0, cx: -0.50, cy: 1.395 },
    { id: 1, cx: 0.17, cy: 1.395 },
    { id: 2, cx: -0.50, cy: 0.715 },
    { id: 3, cx: 0.17, cy: 0.715 },
  ];

  for (const zc of zoneCenters) {
    const gMat = createLedMaterial(0x14b8a6, 1.15);
    ownedMaterials.push(gMat);
    const strip = makeBox(0.50, 0.016, 0.024, gMat);
    strip.position.set(zc.cx, zc.cy + 0.285, -0.22);
    group.add(strip);
    zoneGlowMats.push(gMat);
  }

  // Per-zone airflow particle stream (64 particles = 16 per zone, colored individually!)
  const totalParticles = 64;
  const pGeo = new THREE.CapsuleGeometry(0.008, 0.044, 4, 6);
  const pMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.1,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  ownedMaterials.push(pMat);

  const airflowInst = new THREE.InstancedMesh(pGeo, pMat, totalParticles);
  airflowInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalParticles * 3), 3);
  airflowInst.castShadow = false;
  airflowInst.name = 'DM1900ZoneAirflow';

  const particles = [];
  for (let i = 0; i < totalParticles; i++) {
    const zId = Math.floor(i / 16);
    const zc = zoneCenters[zId];
    const localIdx = i % 16;
    const h1 = ((localIdx * 43 + zId * 19) % 31) / 31;
    const h2 = ((localIdx * 29 + zId * 11) % 37) / 37;
    const p = {
      zId,
      cx: zc.cx,
      cy: zc.cy,
      xOff: THREE.MathUtils.lerp(-0.22, 0.22, h1),
      zOff: THREE.MathUtils.lerp(-0.14, 0.44, h2),
      phase: (localIdx / 16 + zId * 0.23) % 1,
      speed: 0.65 + (localIdx % 5) * 0.08,
    };
    particles.push(p);

    // Initialize instance matrices inside zone chambers at construction so Box3.min.y >= 0.000
    const y = p.cy + 0.24 - p.phase * 0.48;
    _dummy.position.set(p.cx + p.xOff, y, p.zOff);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0.85, 0.85, 0.85);
    _dummy.updateMatrix();
    airflowInst.setMatrixAt(i, _dummy.matrix);
    airflowInst.setColorAt(i, _tmpColor.setHex(0x14b8a6));
  }
  airflowInst.instanceMatrix.needsUpdate = true;
  airflowInst.instanceColor.needsUpdate = true;
  airflowInst.computeBoundingBox();
  airflowInst.computeBoundingSphere();
  group.add(airflowInst);

  tagModule(group, 'dm1900-thermal-manifold', 'dm1900n', {
    explodedOffset: [-0.36, 0.56, -0.18],
  });

  let elapsed = 0;

  return {
    id: 'dm1900-thermal-manifold',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [-0.36, 0.56, -0.18],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const playing = simState?.playing !== false;
      const showAirflow = simState?.burnIn?.showAirflow !== false;
      const zoneTemps = resolveZoneTemps(simState);

      for (let z = 0; z < 4; z++) {
        const intensity = THREE.MathUtils.clamp(Math.abs(zoneTemps[z] - 25) / 110, 0.2, 1.0);
        zoneBlowers[z].rotation.y += safeDt * (playing ? 8.5 + intensity * 7.0 : 1.5) * (z % 2 === 0 ? 1 : -1);

        getThermalColor(zoneTemps[z], _tmpColor);
        zoneGlowMats[z].color.copy(_tmpColor);
        zoneGlowMats[z].emissive.copy(_tmpColor);
        zoneGlowMats[z].emissiveIntensity = 0.45 + intensity * 1.1;
      }

      airflowInst.visible = showAirflow;
      if (showAirflow) {
        const speedScale = playing ? 1.0 : 0.16;
        for (let i = 0; i < totalParticles; i++) {
          const p = particles[i];
          p.phase = (p.phase + safeDt * p.speed * speedScale) % 1;
          const y = p.cy + 0.24 - p.phase * 0.48;
          const swayX = Math.sin(elapsed * 3.4 + i) * 0.016;
          const fade = Math.sin(p.phase * Math.PI);

          _dummy.position.set(p.cx + p.xOff + swayX, y, p.zOff);
          _dummy.rotation.set(0, 0, swayX * 4.0);
          _dummy.scale.set(0.65 + fade * 0.4, 0.5 + fade * 0.85, 0.65 + fade * 0.4);
          _dummy.updateMatrix();
          airflowInst.setMatrixAt(i, _dummy.matrix);

          getThermalColor(zoneTemps[p.zId], _tmpColor);
          airflowInst.setColorAt(i, _tmpColor);
        }
        airflowInst.instanceMatrix.needsUpdate = true;
        airflowInst.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 6: `dm1900-power-telemetry`
// High-Current Per-Slot Programmable Power Modules, Telemetry LED Bars & Rear Exhaust Duct
// Bounds: X ∈ [+0.55, +0.91], Y ∈ [0.16, 1.84] (+ Exhaust Duct Y: 1.98..2.22), Z ∈ [-0.72, +0.66]
// =============================================================================
export function buildDM1900PowerTelemetry(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-power-telemetry';

  const ownedMaterials = [];
  const rackX = 0.73;

  // 8 Slim Modular Hot-Swap Per-Slot Programmable Power Blades
  const telemBarMats = [];
  for (let i = 0; i < 8; i++) {
    const by = 0.30 + i * 0.185;
    const blade = makeRoundedBox(0.30, 0.148, 0.68, 0.005, 2, materials.darkMetal, `MFT_DPS_Blade_${i + 1}`);
    blade.position.set(rackX, by, 0.04);
    group.add(blade);

    // Anodized front face + handle tab
    const face = makeBox(0.28, 0.132, 0.012, materials.accentNavy);
    face.position.set(rackX, by, 0.386);
    group.add(face);

    const handle = makeBox(0.016, 0.088, 0.022, materials.anodizedSilver);
    handle.position.set(rackX + 0.115, by, 0.398);
    group.add(handle);

    // 4-Segment Telemetry Diagnostic LED Bar per power blade!
    const segColors = [0x22c55e, 0x22c55e, 0x14b8a6, 0x38bdf8];
    for (let s = 0; s < 4; s++) {
      const lMat = createLedMaterial(segColors[s], 1.2);
      ownedMaterials.push(lMat);
      const led = makeBox(0.028, 0.016, 0.010, lMat);
      led.position.set(rackX - 0.09 + s * 0.036, by + 0.022, 0.396);
      group.add(led);
      telemBarMats.push({ mat: lMat, blade: i, seg: s });
    }
  }

  // Vertical Copper High-Current Busbars on Rear Side of Power Rack
  for (let b = 0; b < 2; b++) {
    const bus = makeBox(0.022, 1.48, 0.036, materials.copperBus);
    bus.position.set(0.60, 0.98, -0.38 - b * 0.085);
    group.add(bus);
  }

  // Rear / Top Cleanroom Thermal Exhaust Duct Collar with Damper Louvres (Y: 1.98 .. 2.24)
  const exhaustBase = makeRoundedBox(0.44, 0.08, 0.44, 0.010, 2, materials.frameDark, 'ExhaustFlange');
  exhaustBase.position.set(-0.16, 2.02, -0.46);
  group.add(exhaustBase);

  const exhaustStack = makeCylinder(0.165, 0.185, 0.20, 22, materials.brushedSteel, 'CleanroomExhaustDuct');
  exhaustStack.position.set(-0.16, 2.15, -0.46);
  group.add(exhaustStack);

  const exhaustRim = makeCylinder(0.182, 0.182, 0.022, 22, materials.accentNavy);
  exhaustRim.position.set(-0.16, 2.25, -0.46);
  group.add(exhaustRim);

  tagModule(group, 'dm1900-power-telemetry', 'dm1900n', {
    explodedOffset: [0.70, 0, -0.06],
  });

  let t = 0;

  return {
    id: 'dm1900-power-telemetry',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0.70, 0, -0.06],
    update(simState, dt) {
      t += dt || 0.016;
      const powerKw = simState?.burnIn?.powerKw ?? 12.5;
      const loadRatio = THREE.MathUtils.clamp(powerKw / 20.0, 0.25, 1.0);
      for (const item of telemBarMats) {
        const wave = 0.5 + 0.5 * Math.sin(t * 5.0 + item.blade * 0.9 + item.seg * 0.5);
        const lit = item.seg / 4 < loadRatio + 0.15 * wave;
        item.mat.emissiveIntensity = lit ? 1.15 + wave * 0.55 : 0.12;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 7: `dm1900-hmi`
// Dual-Screen Cleanroom Operator HMI Console (Main Touch + Zone Thermal Sub-Display),
// E-Stop & 4-Tier LED Status Tower
// Bounds: Front-right swing console X ≈ +1.02, Y ≈ 1.38, Z ≈ +0.78
// =============================================================================
export function buildDM1900Hmi(materials) {
  const group = new THREE.Group();
  group.name = 'dm1900-hmi';

  const ownedMaterials = [];
  const ownedTextures = [];

  // Brushed aluminum articulated mount on front-right pilaster
  const mount = makeRoundedBox(0.055, 0.18, 0.09, 0.008, 2, materials.accentNavy);
  mount.position.set(0.96, 1.44, 0.62);
  group.add(mount);

  const arm = makePipe(
    [
      [0.97, 1.44, 0.62],
      [1.08, 1.44, 0.70],
      [1.06, 1.44, 0.84],
    ],
    0.020,
    materials.anodizedSilver,
    14
  );
  group.add(arm);

  // Dual-Screen Cleanroom Console Pivot
  const consolePivot = new THREE.Group();
  consolePivot.position.set(1.03, 1.44, 0.88);
  consolePivot.rotation.y = -0.28;

  // Main upper 17" Touchscreen HMI
  const mainBezel = makeRoundedBox(0.42, 0.30, 0.038, 0.010, 2, materials.accentNavy, 'MFTMainHMI');
  mainBezel.position.set(0, 0.06, 0);
  consolePivot.add(mainBezel);

  const hmiTex = createHMITexture({
    title: 'DI DM1900N MFT',
    subtitle: '4-ZONE INDEPENDENT NAND/eMCP 144-I/O',
    accent: '#14b8a6',
    mode: 'burnin',
    tempC: 85,
    slotsActive: 24,
    phase: 'STRESS',
  });
  ownedTextures.push(hmiTex);
  const hmiMat = new THREE.MeshStandardMaterial({
    map: hmiTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hmiTex,
    emissiveIntensity: 0.70,
    roughness: 0.18,
  });
  ownedMaterials.push(hmiMat);

  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.375, 0.25), hmiMat);
  mainScreen.position.set(0, 0.06, 0.021);
  consolePivot.add(mainScreen);

  // Lower Secondary Per-Zone Thermal Diagnostic Sub-Display (visually distinct Dual-Screen HMI!)
  const subBezel = makeRoundedBox(0.42, 0.155, 0.044, 0.008, 2, materials.frameDark, 'MFTZoneSubDisplay');
  subBezel.position.set(0, -0.185, 0.016);
  subBezel.rotation.x = -0.22;
  consolePivot.add(subBezel);

  const zoneMapTex = createThermalMapTexture({ tempC: 85 });
  ownedTextures.push(zoneMapTex);
  const zoneMapMat = new THREE.MeshStandardMaterial({
    map: zoneMapTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: zoneMapTex,
    emissiveIntensity: 0.64,
    roughness: 0.2,
  });
  ownedMaterials.push(zoneMapMat);

  const subScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.12), zoneMapMat);
  subScreen.position.set(-0.036, -0.183, 0.040);
  subScreen.rotation.x = -0.22;
  consolePivot.add(subScreen);

  // Physical Emergency Stop (EMO) Button beside lower diagnostic screen
  const emoCollar = makeCylinder(0.024, 0.026, 0.014, 16, materials.safetyYellow);
  emoCollar.rotation.x = Math.PI / 2 - 0.22;
  emoCollar.position.set(0.158, -0.182, 0.046);
  consolePivot.add(emoCollar);

  const emoCap = makeCylinder(0.020, 0.017, 0.020, 16, materials.accentCrimson);
  emoCap.rotation.x = Math.PI / 2 - 0.22;
  emoCap.position.set(0.158, -0.178, 0.060);
  consolePivot.add(emoCap);

  group.add(consolePivot);

  // 4-Tier Cleanroom LED Status Tower atop Front-Right Roof Corner (Y = 2.00)
  const statusTower = createStatusTower(materials);
  statusTower.group.position.set(0.80, 2.00, 0.66);
  group.add(statusTower.group);

  tagModule(group, 'dm1900-hmi', 'dm1900n', {
    explodedOffset: [0.66, 0.24, 0.36],
  });

  let elapsed = 0;
  let lastRedraw = -1;

  return {
    id: 'dm1900-hmi',
    equipmentId: 'dm1900n',
    object3D: group,
    explodedOffset: [0.66, 0.24, 0.36],
    update(simState, dt) {
      elapsed += dt || 0.016;
      statusTower.update(simState, elapsed);

      if (elapsed - lastRedraw >= 0.5 || lastRedraw < 0) {
        lastRedraw = elapsed;
        const b = simState?.burnIn || {};
        const zoneTemps = resolveZoneTemps(simState);
        hmiTex.update({
          tempC: b.currentTempC ?? 85,
          phase: b.phase || 'STRESS',
          slotsActive: Math.min(b.activeSlots ?? 24, 24),
          yieldPct: b.yieldPct ?? 99.1,
        });
        zoneMapTex.update(b.currentTempC ?? 85, zoneTemps);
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
