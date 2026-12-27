import * as THREE from 'three';
import {
  makeBox,
  makeRoundedBox,
  makeCylinder,
  makePipe,
  tagModule,
} from '../shared/geometryUtils.js';
import {
  createBIBTexture,
  createLabelTexture,
  getThermalColor,
  createLedMaterial,
} from '../shared/materials.js';

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _passColor = new THREE.Color(0x22c55e);
const _stressColor = new THREE.Color(0xf59e0b);
const _failColor = new THREE.Color(0xef4444);

function buildImpeller(materials, radius = 0.18, blades = 8) {
  const g = new THREE.Group();
  g.add(makeCylinder(radius * 0.28, radius * 0.28, 0.044, 14, materials.brushedSteel));
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const b = makeBox(radius * 0.68, 0.036, 0.008, materials.anodizedSilver);
    b.position.set(Math.cos(a) * radius * 0.56, 0, Math.sin(a) * radius * 0.56);
    b.rotation.y = -a + 0.4;
    g.add(b);
  }
  return g;
}

// =============================================================================
// Module 2: `trinity-bi-tower`
// Zone A (`X ∈ [-2.12, -0.88]`, `Y ∈ [0.00, 2.04]`, `Z ∈ [-0.76, +0.74]`)
// Dual-Mode Architecture toggled live by `simState.allinone.archMode`:
//   - `'trinity'`: Multi-Tier Rapid High-Density Burn-In Tower (12 BIB tiers + vertical
//                  rapid elevator + overhead blower + heater coils + thermal airflow)
//   - `'hybrid'` / `'linked'`: External Burn-In Farm SEMI E84 OHT / AGV Docking Buffer Port!
//
// Pass-through tunnel at Y = 0.92, Z = 0.00 (`Y ∈ [0.85, 1.05], Z ∈ [-0.24, +0.24]`) kept clear!
// =============================================================================
export function buildTrinityBiTower(materials) {
  const group = new THREE.Group();
  group.name = 'trinity-bi-tower';

  const ownedMaterials = [];
  const ownedTextures = [];
  const cx = -1.50;

  // ---------------------------------------------------------------------------
  // MODE A: RAPID MULTI-TIER BURN-IN TOWER (`archMode === 'trinity'`)
  // ---------------------------------------------------------------------------
  const towerGroup = new THREE.Group();
  towerGroup.name = 'trinity-bi-tower-mode';

  // Insulated inner stainless chamber walls (back wall + floor + split right bulkhead with Y=0.92 pass-through!)
  const chamberFloor = makeBox(1.16, 0.042, 1.38, materials.chamberInterior);
  chamberFloor.position.set(cx, 0.165, 0);
  towerGroup.add(chamberFloor);

  const backWall = makeBox(1.16, 1.76, 0.046, materials.chamberInterior);
  backWall.position.set(cx, 1.04, -0.68);
  towerGroup.add(backWall);

  // Right thermal divider bulkhead at X = -0.90 (split cleanly below Y=0.83 and above Y=1.07 for carrier pass-through!)
  const rightLow = makeBox(0.048, 0.65, 1.36, materials.chamberInterior);
  rightLow.position.set(-0.90, 0.50, 0);
  towerGroup.add(rightLow);

  const rightHigh = makeBox(0.048, 0.84, 1.36, materials.chamberInterior);
  rightHigh.position.set(-0.90, 1.50, 0);
  towerGroup.add(rightHigh);

  // 4 Vertical stainless BIB tower posts
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.44, 0.34]) {
      const post = makeBox(0.026, 1.66, 0.028, materials.brushedSteel);
      post.position.set(cx + sx, 1.02, sz);
      towerGroup.add(post);
    }
  }

  // 12 High-Density Rapid Burn-In Shelves (5 lower tiers below Y=0.80, 7 upper tiers above Y=1.10 -> Y=0.92 lane OPEN!)
  const shelfYs = [
    0.26, 0.37, 0.48, 0.59, 0.70,
    1.12, 1.23, 1.34, 1.45, 1.56, 1.67, 1.78,
  ];
  const bibW = 0.86;
  const bibD = 0.70;
  const bibZ = -0.05;

  const bibTex = createBIBTexture({ variant: 'dram', rows: 6, cols: 14 });
  ownedTextures.push(bibTex);
  const bibMat = new THREE.MeshStandardMaterial({
    map: bibTex,
    roughness: 0.34,
    metalness: 0.16,
  });
  ownedMaterials.push(bibMat);

  const totalBibs = shelfYs.length;
  const bibGeo = new THREE.BoxGeometry(bibW, 0.012, bibD);
  const bibInst = new THREE.InstancedMesh(bibGeo, bibMat, totalBibs);
  bibInst.castShadow = true;
  bibInst.receiveShadow = true;

  const frontBarGeo = new THREE.BoxGeometry(bibW - 0.04, 0.018, 0.020);
  const frontBarInst = new THREE.InstancedMesh(frontBarGeo, materials.anodizedSilver, totalBibs);

  // DUT LEDs across all 12 rapid burn-in shelves (12 × 32 = 384 visible live DUTs!)
  const dutCols = 8;
  const dutRows = 4;
  const totalDuts = totalBibs * dutCols * dutRows;
  const dutLedGeo = new THREE.BoxGeometry(0.052, 0.008, 0.072);
  const dutLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.35,
    roughness: 0.22,
  });
  ownedMaterials.push(dutLedMat);
  const dutLedInst = new THREE.InstancedMesh(dutLedGeo, dutLedMat, totalDuts);
  dutLedInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalDuts * 3), 3);

  const dutMeta = [];
  let dIdx = 0;
  for (let s = 0; s < totalBibs; s++) {
    const sy = shelfYs[s];
    _dummy.position.set(cx, sy, bibZ);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    bibInst.setMatrixAt(s, _dummy.matrix);

    _dummy.position.set(cx, sy, bibZ + bibD * 0.5 + 0.012);
    _dummy.updateMatrix();
    frontBarInst.setMatrixAt(s, _dummy.matrix);

    for (let r = 0; r < dutRows; r++) {
      for (let c = 0; c < dutCols; c++) {
        const px = cx - 0.34 + c * 0.097;
        const pz = bibZ - 0.24 + r * 0.16;
        const hash = (s * 43 + r * 19 + c * 11) % 100;
        const isFail = hash < 2;
        _dummy.position.set(px, sy + 0.012, pz);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        dutLedInst.setMatrixAt(dIdx, _dummy.matrix);
        dutLedInst.setColorAt(dIdx, isFail ? _failColor : _passColor);
        dutMeta.push({ isFail, hash });
        dIdx++;
      }
    }
  }
  bibInst.instanceMatrix.needsUpdate = true;
  frontBarInst.instanceMatrix.needsUpdate = true;
  dutLedInst.instanceMatrix.needsUpdate = true;
  dutLedInst.instanceColor.needsUpdate = true;
  bibInst.computeBoundingBox();
  frontBarInst.computeBoundingBox();
  dutLedInst.computeBoundingBox();
  towerGroup.add(bibInst, frontBarInst, dutLedInst);

  // Front Rapid Vertical Indexing Elevator (Z = +0.52) lifting carriers cleanly to Y = 0.92 handoff
  for (const sx of [-0.36, 0.36]) {
    const rail = makeCylinder(0.012, 0.012, 1.62, 12, materials.brushedSteel);
    rail.position.set(cx + sx, 1.00, 0.52);
    towerGroup.add(rail);
  }
  const elevCarriage = new THREE.Group();
  elevCarriage.position.set(cx, 0.92, 0.50);
  const elevPlat = makeRoundedBox(0.84, 0.026, 0.24, 0.006, 2, materials.accentNavy);
  elevCarriage.add(elevPlat);
  const elevLedMat = createLedMaterial(0x38bdf8, 1.5);
  ownedMaterials.push(elevLedMat);
  const elevLed = makeBox(0.32, 0.012, 0.014, elevLedMat);
  elevLed.position.set(0, 0.002, 0.125);
  elevCarriage.add(elevLed);
  towerGroup.add(elevCarriage);

  // Overhead High-Flow Thermal Circulation Blower + Heater Coils (Y = 1.92)
  const blowerVolute = makeCylinder(0.24, 0.24, 0.10, 22, materials.darkMetal);
  blowerVolute.position.set(cx, 1.94, -0.05);
  towerGroup.add(blowerVolute);

  const towerImpeller = buildImpeller(materials, 0.20, 8);
  towerImpeller.position.set(cx, 1.88, -0.05);
  towerGroup.add(towerImpeller);

  const heaterMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.2,
    metalness: 0.5,
    roughness: 0.28,
  });
  ownedMaterials.push(heaterMat);

  for (let i = 0; i < 6; i++) {
    const coil = makeCylinder(0.014, 0.014, 0.68, 12, heaterMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-2.04, 0.34 + i * 0.26, -0.05);
    towerGroup.add(coil);
  }

  // Animated Thermal Airflow Particles inside Burn-In Tower (initialized inside Y ∈ [0.24, 1.84]!)
  const airCount = 44;
  const airGeo = new THREE.CapsuleGeometry(0.009, 0.048, 4, 6);
  const airMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2b,
    emissive: new THREE.Color(0xff6b2b),
    emissiveIntensity: 1.2,
    roughness: 0.2,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  ownedMaterials.push(airMat);
  const towerAirflow = new THREE.InstancedMesh(airGeo, airMat, airCount);
  towerAirflow.castShadow = false;

  const airParts = [];
  for (let i = 0; i < airCount; i++) {
    const h1 = ((i * 71 + 13) % 89) / 89;
    const h2 = ((i * 37 + 7) % 83) / 83;
    const phase = (i / airCount);
    const p = {
      y: THREE.MathUtils.lerp(0.28, 1.80, h1),
      z: THREE.MathUtils.lerp(-0.42, 0.32, h2),
      phase,
      speed: 0.58 + (i % 6) * 0.06,
    };
    airParts.push(p);

    const x = THREE.MathUtils.lerp(-2.00, -0.98, p.phase);
    _dummy.position.set(x, p.y, p.z);
    _dummy.rotation.set(0, 0, Math.PI / 2);
    _dummy.scale.set(0.8, 0.8, 0.8);
    _dummy.updateMatrix();
    towerAirflow.setMatrixAt(i, _dummy.matrix);
  }
  towerAirflow.instanceMatrix.needsUpdate = true;
  towerAirflow.computeBoundingBox();
  towerAirflow.computeBoundingSphere();
  towerGroup.add(towerAirflow);

  group.add(towerGroup);

  // ---------------------------------------------------------------------------
  // MODE B: EXTERNAL BURN-IN FARM OHT / AGV DOCKING BUFFER PORT (`archMode === 'hybrid'`)
  // ---------------------------------------------------------------------------
  const hybridPortGroup = new THREE.Group();
  hybridPortGroup.name = 'trinity-hybrid-oht-buffer-port';
  hybridPortGroup.visible = false;

  // Cleanroom OHT Docking Platform Deck & AGV Floor Guidance Strip (flush at Y >= 0.000)
  const dockApron = makeRoundedBox(1.16, 0.040, 1.46, 0.008, 2, materials.accentNavy);
  dockApron.position.set(cx, 0.165, 0.06);
  hybridPortGroup.add(dockApron);

  const guideLedMat = createLedMaterial(0x14b8a6, 1.5);
  ownedMaterials.push(guideLedMat);
  for (const sx of [-0.42, 0.42]) {
    const strip = makeBox(0.022, 0.012, 1.32, guideLedMat);
    strip.position.set(cx + sx, 0.19, 0.10);
    hybridPortGroup.add(strip);
  }

  // SEMI E84 OHT Overhead Load-Port Receiver Table (Y = 1.18, Z = +0.32)
  const ohtStand = makeRoundedBox(0.68, 0.88, 0.56, 0.010, 2, materials.enamelWhite, 'OHTLoadPortPedestal');
  ohtStand.position.set(cx + 0.14, 0.62, 0.34);
  hybridPortGroup.add(ohtStand);

  const ohtLandingPad = makeRoundedBox(0.60, 0.036, 0.48, 0.008, 2, materials.anodizedSilver);
  ohtLandingPad.position.set(cx + 0.14, 1.08, 0.34);
  hybridPortGroup.add(ohtLandingPad);

  // 3 Kinematic Gold Alignment Pins + Docked Carrier Magazine FOUP on OHT Pad
  for (const [px, pz] of [[-0.22, -0.16], [0.22, -0.16], [0.0, 0.16]]) {
    const pin = makeCylinder(0.012, 0.016, 0.032, 12, materials.goldPad);
    pin.position.set(cx + 0.14 + px, 1.11, 0.34 + pz);
    hybridPortGroup.add(pin);
  }
  const foupBox = makeRoundedBox(0.44, 0.30, 0.36, 0.018, 2, materials.trayBlack, 'OHTCarrierCassette');
  foupBox.position.set(cx + 0.14, 1.26, 0.34);
  hybridPortGroup.add(foupBox);

  const foupFlange = makeRoundedBox(0.16, 0.044, 0.16, 0.008, 2, materials.accentTeal);
  foupFlange.position.set(cx + 0.14, 1.43, 0.34);
  hybridPortGroup.add(foupFlange);

  // 4-Slot Smart JEDEC/Carrier Buffer Stocker Rack (Left rear of Zone A: X = -1.86, Z = -0.26)
  const bufRackFrame = makeRoundedBox(0.42, 1.48, 0.58, 0.008, 2, materials.frameMid);
  bufRackFrame.position.set(-1.86, 0.94, -0.32);
  hybridPortGroup.add(bufRackFrame);

  for (let k = 0; k < 6; k++) {
    const tray = makeBox(0.36, 0.036, 0.44, materials.trayBlack);
    tray.position.set(-1.86, 0.34 + k * 0.21, -0.30);
    hybridPortGroup.add(tray);

    const trayLed = makeBox(0.08, 0.012, 0.012, guideLedMat);
    trayLed.position.set(-1.86, 0.34 + k * 0.21, -0.075);
    hybridPortGroup.add(trayLed);
  }

  // OHT Port Header Signboard
  const ohtSignTex = createLabelTexture({
    brand: 'OHT / BI-FARM PORT',
    subtitle: 'SEMI E84 BUFFER · 30+ CHAMBER FEED',
    accent: '#14b8a6',
    bg: '#082032',
    width: 640,
    height: 140,
  });
  ownedTextures.push(ohtSignTex);
  const ohtSignMat = new THREE.MeshStandardMaterial({
    map: ohtSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: ohtSignTex,
    emissiveIntensity: 0.45,
    roughness: 0.24,
  });
  ownedMaterials.push(ohtSignMat);
  const ohtSign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.20), ohtSignMat);
  ohtSign.position.set(cx, 1.82, 0.62);
  hybridPortGroup.add(ohtSign);

  // Overhead E84 Optical Guidance Ring
  const e84RingMat = new THREE.MeshBasicMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(e84RingMat);
  const e84Ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.27, 24), e84RingMat);
  e84Ring.rotation.x = -Math.PI / 2;
  e84Ring.position.set(cx + 0.14, 1.56, 0.34);
  hybridPortGroup.add(e84Ring);

  group.add(hybridPortGroup);

  tagModule(group, 'trinity-bi-tower', 'allinone', {
    explodedOffset: [-0.72, 0.0, 0.14],
  });

  let elapsed = 0;
  let lastBucket = -1;

  return {
    id: 'trinity-bi-tower',
    equipmentId: 'allinone',
    object3D: group,
    explodedOffset: [-0.72, 0.0, 0.14],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const aio = simState?.allinone || {};
      const archMode = aio.archMode || 'trinity';
      const isHybrid = archMode === 'hybrid' || archMode === 'linked';
      const playing = simState?.playing !== false;
      const showViz = aio.showIsolationViz !== false;

      towerGroup.visible = !isHybrid;
      hybridPortGroup.visible = isHybrid;

      if (!isHybrid) {
        const tempC = simState?.burnIn?.currentTempC ?? 125;
        getThermalColor(tempC, _tmpColor);
        const intensity = THREE.MathUtils.clamp(Math.abs(tempC - 25) / 110, 0.2, 1.0);

        heaterMat.color.copy(_tmpColor);
        heaterMat.emissive.copy(_tmpColor);
        heaterMat.emissiveIntensity = 0.45 + intensity * 1.25;

        towerImpeller.rotation.y += safeDt * (playing ? 9.0 + intensity * 6.0 : 1.5);

        // Smooth elevator indexing motion between shelves and Y = 0.92 transfer lane
        if (playing) {
          elevCarriage.position.y = 0.92 + Math.sin(elapsed * 1.15) * 0.56;
        }

        // Update DUT stressing/pass/fail LEDs at ~6 Hz
        const bucket = Math.floor(elapsed * 6);
        if (bucket !== lastBucket) {
          lastBucket = bucket;
          for (let i = 0; i < dutMeta.length; i++) {
            const d = dutMeta[i];
            if (d.isFail) {
              dutLedInst.setColorAt(i, _failColor);
            } else {
              const pulse = ((d.hash + bucket * 3) % 14) < 4;
              dutLedInst.setColorAt(i, pulse ? _stressColor : _passColor);
            }
          }
          dutLedInst.instanceColor.needsUpdate = true;
        }

        // Thermal airflow particles inside Burn-In tower
        towerAirflow.visible = showViz;
        if (showViz) {
          airMat.color.copy(_tmpColor);
          airMat.emissive.copy(_tmpColor);
          airMat.emissiveIntensity = 0.65 + intensity * 1.0;
          const speedScale = playing ? 0.9 + intensity * 0.9 : 0.15;
          for (let i = 0; i < airCount; i++) {
            const p = airParts[i];
            p.phase = (p.phase + safeDt * p.speed * speedScale) % 1;
            const x = THREE.MathUtils.lerp(-2.00, -0.98, p.phase);
            const fade = Math.sin(p.phase * Math.PI);
            _dummy.position.set(x, p.y + Math.sin(elapsed * 2.8 + i) * 0.018, p.z);
            _dummy.rotation.set(0, 0, Math.PI / 2);
            _dummy.scale.set(0.65 + fade * 0.4, 0.55 + fade * 0.85, 0.65 + fade * 0.4);
            _dummy.updateMatrix();
            towerAirflow.setMatrixAt(i, _dummy.matrix);
          }
          towerAirflow.instanceMatrix.needsUpdate = true;
        }
      } else {
        // Hybrid OHT docking bay subtle pulsing guidance ring
        e84RingMat.opacity = 0.25 + 0.30 * Math.abs(Math.sin(elapsed * 3.5));
        foupBox.position.y = 1.26 + (playing ? Math.sin(elapsed * 1.6) * 0.025 : 0);
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// Module 3: `trinity-test-core`
// Zone B (`X ∈ [-0.84, +0.44]`, `Y ∈ [0.00, 2.06]`, `Z ∈ [-0.76, +0.74]`)
// Direct 512P ATE Final Test Core + Hybrid ATC Thermal Chuck + Active Bypass Rail
//
// Keeps carrier lane at Y = 0.92, Z = 0.00 (`Y ∈ [0.85, 1.05], Z ∈ [-0.24, +0.24]`) clear!
// =============================================================================
export function buildTrinityTestCore(materials) {
  const group = new THREE.Group();
  group.name = 'trinity-test-core';

  const ownedMaterials = [];
  const cx = -0.20;

  // ---------------------------------------------------------------------------
  // 1. Lower Direct-Dock 512P ATE Test Head & Hard-Docking Manipulator (Y: 0.00 .. 0.82)
  // ---------------------------------------------------------------------------
  // Floor mounting base plate flush at Y = 0.000
  const ateBase = makeRoundedBox(0.92, 0.044, 0.84, 0.008, 2, materials.frameDark, 'ATEManipulatorBase');
  ateBase.position.set(cx, 0.022, 0);
  group.add(ateBase);

  // Twin pneumatic docking lift columns
  for (const sx of [-0.36, 0.36]) {
    const col = makeCylinder(0.048, 0.054, 0.34, 16, materials.frameMid);
    col.position.set(cx + sx, 0.21, 0);
    group.add(col);

    const rod = makeCylinder(0.024, 0.024, 0.24, 14, materials.brushedSteel);
    rod.position.set(cx + sx, 0.42, 0);
    group.add(rod);
  }

  // Heavy 512P Direct-Dock ATE Test Head Housing (Y: 0.36 .. 0.78)
  const ateBody = makeRoundedBox(0.96, 0.40, 0.78, 0.018, 3, materials.accentNavy, 'ATETestHead512P');
  ateBody.position.set(cx, 0.56, 0);
  group.add(ateBody);

  // Crimson & Silver ATE signature trim stripes
  const ateStripe = makeBox(0.98, 0.036, 0.80, materials.accentCrimson);
  ateStripe.position.set(cx, 0.70, 0);
  group.add(ateStripe);

  // High-speed Coaxial ATE Umbilical Cables curving to rear tester cabinet
  for (const sx of [-0.26, 0.0, 0.26]) {
    const umb = makePipe(
      [
        [cx + sx, 0.52, -0.38],
        [cx + sx, 0.42, -0.58],
        [cx + sx, 0.22, -0.72],
      ],
      0.024,
      materials.rubberDark,
      14
    );
    group.add(umb);
  }

  // ---------------------------------------------------------------------------
  // 2. 512P Hi-Fix Load Board & Gold Contact Socket Array (Y = 0.81 .. 0.86, just under Y=0.92 rail!)
  // ---------------------------------------------------------------------------
  const hiFixPlate = makeRoundedBox(0.84, 0.038, 0.58, 0.008, 2, materials.pcbGreen, 'HiFix512PLoadBoard');
  hiFixPlate.position.set(cx, 0.805, 0);
  group.add(hiFixPlate);

  // 16×8 = 128 visible gold socket blocks + live parallel test pulse matrix (InstancedMesh)
  const sCols = 16;
  const sRows = 8;
  const totalSockets = sCols * sRows;
  const sockGeo = new THREE.BoxGeometry(0.036, 0.018, 0.044);
  const sockInst = new THREE.InstancedMesh(sockGeo, materials.goldPad, totalSockets);

  const pulseGeo = new THREE.BoxGeometry(0.026, 0.006, 0.030);
  const pulseMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  ownedMaterials.push(pulseMat);
  const pulseInst = new THREE.InstancedMesh(pulseGeo, pulseMat, totalSockets);
  pulseInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalSockets * 3), 3);

  let idx = 0;
  for (let r = 0; r < sRows; r++) {
    for (let c = 0; c < sCols; c++) {
      const px = cx - 0.34 + c * 0.045;
      const pz = -0.20 + r * 0.057;
      _dummy.position.set(px, 0.832, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sockInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, 0.846, pz);
      _dummy.updateMatrix();
      pulseInst.setMatrixAt(idx, _dummy.matrix);
      pulseInst.setColorAt(idx, (idx * 29) % 100 < 3 ? _failColor : _passColor);
      idx++;
    }
  }
  sockInst.instanceMatrix.needsUpdate = true;
  pulseInst.instanceMatrix.needsUpdate = true;
  pulseInst.instanceColor.needsUpdate = true;
  sockInst.computeBoundingBox();
  pulseInst.computeBoundingBox();
  group.add(sockInst, pulseInst);

  // ---------------------------------------------------------------------------
  // 3. Upper Twin-Column 55kN Pusher Press & Hybrid ATC Thermal Chuck (Y: 1.12 .. 2.02)
  // ---------------------------------------------------------------------------
  const topYoke = makeRoundedBox(1.10, 0.095, 0.82, 0.014, 3, materials.frameDark, 'PusherPressYoke');
  topYoke.position.set(cx, 1.94, 0);
  group.add(topYoke);

  // Twin high-force servo-pneumatic cylinders
  for (const sx of [-0.30, 0.30]) {
    const cyl = makeCylinder(0.105, 0.105, 0.24, 20, materials.darkMetal);
    cyl.position.set(cx + sx, 1.78, 0);
    group.add(cyl);

    const collar = makeCylinder(0.112, 0.112, 0.032, 20, materials.accentCrimson);
    collar.position.set(cx + sx, 1.85, 0);
    group.add(collar);

    const rod = makeCylinder(0.036, 0.036, 0.42, 16, materials.brushedSteel);
    rod.position.set(cx + sx, 1.50, 0);
    group.add(rod);
  }

  // 4 Polished Chrome Guide Shafts positioned outside Z ∈ [-0.24, +0.24] carrier pass-through!
  for (const sx of [-0.48, 0.48]) {
    for (const sz of [-0.34, 0.34]) {
      const guide = makeCylinder(0.018, 0.018, 1.06, 14, materials.brushedSteel);
      guide.position.set(cx + sx, 1.42, sz);
      group.add(guide);
    }
  }

  // Moving Hybrid ATC (Active Thermal Control) Pusher Chuck Platen
  const pusherGroup = new THREE.Group();
  pusherGroup.name = 'trinity-hybrid-atc-chuck';
  pusherGroup.position.set(cx, 1.24, 0);

  const platen = makeRoundedBox(0.88, 0.068, 0.56, 0.008, 2, materials.anodizedSilver);
  pusherGroup.add(platen);

  // Copper micro-channel ATC thermal cold-plate under platen
  const copperPlate = makeRoundedBox(0.78, 0.032, 0.46, 0.006, 2, materials.copperBus);
  copperPlate.position.y = -0.048;
  pusherGroup.add(copperPlate);

  // ATC glowing thermal control manifold bar on front of platen
  const atcLedMat = createLedMaterial(0x38bdf8, 1.45);
  ownedMaterials.push(atcLedMat);
  const atcBar = makeBox(0.68, 0.022, 0.018, atcLedMat);
  atcBar.position.set(0, 0, 0.286);
  pusherGroup.add(atcBar);

  group.add(pusherGroup);

  // Rear Active Bypass Shuttle Shelf behind main test zone (Z = -0.54, Y = 0.92)
  const bypassDeck = makeRoundedBox(1.12, 0.032, 0.24, 0.006, 2, materials.frameMid, 'ActiveBypassRail');
  bypassDeck.position.set(cx, 0.90, -0.54);
  group.add(bypassDeck);

  // 4. Mechanical 55kN Press Vibration Wave Rings (visible when `showIsolationViz === true`)
  const vibMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(vibMat);
  const vibRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.52, 32), vibMat);
  vibRing.rotation.x = -Math.PI / 2;
  vibRing.position.set(cx, 0.86, 0);
  group.add(vibRing);

  tagModule(group, 'trinity-test-core', 'allinone', {
    explodedOffset: [0, 0.52, -0.26],
  });

  let elapsed = 0;

  return {
    id: 'trinity-test-core',
    equipmentId: 'allinone',
    object3D: group,
    explodedOffset: [0, 0.52, -0.26],
    update(simState, dt) {
      const safeDt = dt || 0.016;
      elapsed += safeDt;

      const playing = simState?.playing !== false;
      const speed = simState?.speed ?? 1.0;
      const aio = simState?.allinone || {};
      const showViz = aio.showIsolationViz !== false;

      // Cyclic 512P contact plunge (smooth dwell in contact -> retract -> index)
      const cycle = ((elapsed * (playing ? 0.45 * Math.min(speed, 4.0) : 0.0)) % 1.0);
      const plunge = cycle < 0.35
        ? Math.sin((cycle / 0.35) * Math.PI * 0.5)
        : cycle < 0.72
          ? 1.0
          : Math.max(0, 1 - (cycle - 0.72) / 0.28);

      // Plunge cleanly from Y = 1.24 down to Y = 1.02 (just contacting top of carrier at Y=0.92..0.97!)
      pusherGroup.position.y = THREE.MathUtils.lerp(1.24, 1.02, plunge);

      // Parallel 512P electrical test pulse glow while pressed
      const isTesting = plunge > 0.85;
      pulseInst.visible = isTesting;
      pulseMat.emissiveIntensity = isTesting ? 1.2 + 0.7 * Math.abs(Math.sin(elapsed * 16.0)) : 0;

      // ATC thermal bar color tracks temperature
      const tempC = simState?.burnIn?.currentTempC ?? 125;
      getThermalColor(tempC, _tmpColor);
      atcLedMat.color.copy(_tmpColor);
      atcLedMat.emissive.copy(_tmpColor);
      atcLedMat.emissiveIntensity = 1.15 + 0.35 * Math.sin(elapsed * 4.0);

      // Show pulsing 55kN mechanical shock wave ring on contact impact!
      vibRing.visible = showViz && isTesting;
      if (vibRing.visible) {
        const w = (elapsed * 2.2) % 1.0;
        const sc = 0.85 + w * 0.95;
        vibRing.scale.set(sc, sc, 1);
        vibMat.opacity = (1 - w) * 0.45;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
