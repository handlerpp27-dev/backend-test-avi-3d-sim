import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  EQUIPMENT_SPECS,
  LINE_CAMERA_PRESETS,
  getModuleMetadata,
} from '../data/equipmentSpecs.js';
import { createLabelTexture } from '../models/shared/materials.js';
import { makeBox, makeRoundedBox, makeCylinder } from '../models/shared/geometryUtils.js';

/**
 * 3-Stage Line Flow X positions (1 unit = 1m, floor y = 0, front +Z).
 * Matches docs/specs-and-architecture.md:
 *   Burn-In @ X = -3.8 | HandlerLink @ X = 0.0 | iPIS-SQ340HX @ X = +3.8
 */
export const LINE_X_POSITIONS = Object.freeze({
  burnIn: -3.8,
  handler: 0.0,
  avi: 3.8,
});

/**
 * SceneManager orchestrates the Three.js r170 WebGLRenderer, cleanroom PMREM studio
 * lighting, raised-floor grid, OrbitControls with smooth camera lerping, Raycaster
 * hover/click selection, Cutaway/Exploded transitions, and the 3-Stage Line Flow
 * stage layout with animated OHT overhead carrier + floor AGV/conveyor transfer.
 */
export class SceneManager {
  constructor({ canvas, materials, simState, onSelect = null, onHover = null, onFrame = null }) {
    if (!canvas) throw new Error('SceneManager requires a <canvas> element.');

    this.canvas = canvas;
    this.materials = materials;
    this.simState = simState;
    this.onSelect = onSelect;
    this.onHover = onHover;
    this.onFrame = onFrame;

    // Registered model instances keyed by equipmentId ('dm1600ch', 'dm1900n', 'sq340hx', 'handler')
    this.models = new Map();
    this.activeEquipment = 'dm1600ch'; // 'dm1600ch' | 'dm1900n' | 'sq340hx' | 'line'
    this.lineBurnInType = 'dm1600ch';
    this.viewMode = 'normal';

    // Hover/selection highlight registry
    this.hoveredKey = null;
    this.selectedKey = null;
    this.moduleHighlightCache = new Map(); // `${equipmentId}:${moduleId}` -> { emissiveRecords, color }
    this.claimedMaterials = new WeakSet();

    // Camera transition state
    this.cameraTransition = null;
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.disposed = false;

    // Raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    // Scratch math objects
    this._tmpBox = new THREE.Box3();
    this._tmpCenter = new THREE.Vector3();
    this._tmpSize = new THREE.Vector3();
    this._tmpColor = new THREE.Color();

    this._initRenderer();
    this._initSceneAndLighting();
    this._initCameraAndControls();
    this._initCleanroomFloor();
    this._initLineFlowInfrastructure();
    this._bindEvents();
  }

  _getViewportSize() {
    const parent = this.canvas.parentElement;
    return {
      width: Math.max(1, parent ? parent.clientWidth : window.innerWidth),
      height: Math.max(1, parent ? parent.clientHeight : window.innerHeight),
    };
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const { width, height } = this._getViewportSize();
    this.renderer.setSize(width, height, false);
  }

  _initSceneAndLighting() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1524);
    this.scene.fog = new THREE.FogExp2(0x0d1524, 0.018);

    // Procedural cleanroom industrial studio PMREM reflection environment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0f172a);

    const overheadPanelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const panelGeo = new THREE.PlaneGeometry(16, 2.4);
    for (const z of [-4.8, 0, 4.8]) {
      const p = new THREE.Mesh(panelGeo, overheadPanelMat);
      p.position.set(0, 8.8, z);
      p.rotation.x = Math.PI / 2;
      envScene.add(p);
    }
    const leftAccent = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    leftAccent.position.set(-12, 3.8, 0);
    leftAccent.rotation.y = Math.PI / 2;
    envScene.add(leftAccent);

    const rightAccent = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa })
    );
    rightAccent.position.set(12, 3.8, 0);
    rightAccent.rotation.y = -Math.PI / 2;
    envScene.add(rightAccent);

    const envFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    envFloor.position.y = -1;
    envFloor.rotation.x = -Math.PI / 2;
    envScene.add(envFloor);

    this.envRenderTarget = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    // Cleanroom 3-point + hemisphere studio rig
    this.hemiLight = new THREE.HemisphereLight(0xe6f0ff, 0x1e293b, 1.05);
    this.hemiLight.position.set(0, 14, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xf8fafc, 1.95);
    this.keyLight.position.set(6.5, 11.5, 7.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 32.0;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this._configureShadowBounds(false);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    this.fillLight.position.set(-8.0, 5.5, 5.0);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    this.rimLight.position.set(-1.5, 6.2, -8.5);
    this.scene.add(this.rimLight);

    this.frontBounce = new THREE.PointLight(0xe0f2fe, 0.58, 18, 1.4);
    this.frontBounce.position.set(0, 2.4, 4.8);
    this.scene.add(this.frontBounce);
  }

  _configureShadowBounds(layoutMode) {
    const cam = this.keyLight.shadow.camera;
    if (layoutMode === 'line' || layoutMode === true) {
      cam.left = -9.5;
      cam.right = 9.5;
      cam.top = 6.5;
      cam.bottom = -6.5;
    } else if (layoutMode === 'hybridhtv') {
      cam.left = -6.2;
      cam.right = 6.2;
      cam.top = 5.4;
      cam.bottom = -5.4;
    } else if (layoutMode === 'allinone') {
      cam.left = -5.5;
      cam.right = 5.5;
      cam.top = 4.6;
      cam.bottom = -4.6;
    } else {
      cam.left = -4.2;
      cam.right = 4.2;
      cam.top = 4.2;
      cam.bottom = -4.2;
    }
    cam.updateProjectionMatrix();
  }

  _initCameraAndControls() {
    const { width, height } = this._getViewportSize();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 140);
    this.camera.position.set(3.2, 2.35, 3.6);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.set(0, 1.05, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.92;
    this.controls.panSpeed = 0.78;
    this.controls.minDistance = 0.9;
    this.controls.maxDistance = 26.0;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraTransition = null;
    });
  }

  _createBayPerimeter(centerX, width, depth, colorHex = 0xfacc15, centerZ = 0) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const pts = [
      new THREE.Vector3(centerX - hw, 0.006, centerZ - hd),
      new THREE.Vector3(centerX + hw, 0.006, centerZ - hd),
      new THREE.Vector3(centerX + hw, 0.006, centerZ + hd),
      new THREE.Vector3(centerX - hw, 0.006, centerZ + hd),
      new THREE.Vector3(centerX - hw, 0.006, centerZ - hd),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.48 });
    return new THREE.Line(geo, mat);
  }

  _initCleanroomFloor() {
    const floorGroup = new THREE.Group();
    floorGroup.name = 'CleanroomFloor';

    // Procedural cleanroom raised perforated tile texture
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx = tileCanvas.getContext('2d');
    ctx.fillStyle = '#111a2b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.075)';
    for (let x = 20; x < 244; x += 24) {
      for (let y = 20; y < 244; y += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tileTex = new THREE.CanvasTexture(tileCanvas);
    tileTex.wrapS = THREE.RepeatWrapping;
    tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(52, 52);
    tileTex.colorSpace = THREE.SRGBColorSpace;
    tileTex.anisotropy = 8;

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.72, metalness: 0.18 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    const grid = new THREE.GridHelper(36, 72, 0x1e3a5f, 0x17253b);
    grid.position.y = 0.002;
    grid.material.transparent = true;
    grid.material.opacity = 0.4;
    floorGroup.add(grid);

    // Soft radial floor highlight
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const gctx = glowCanvas.getContext('2d');
    const grad = gctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    grad.addColorStop(0.6, 'rgba(14, 165, 233, 0.04)');
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 256, 256);

    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.singleBayGroup = new THREE.Group();
    this.singleBayGroup.add(this._createBayPerimeter(0, 3.3, 2.7, 0xfacc15));
    const singleGlow = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), glowMat);
    singleGlow.rotation.x = -Math.PI / 2;
    singleGlow.position.y = 0.004;
    this.singleBayGroup.add(singleGlow);
    floorGroup.add(this.singleBayGroup);

    this.allInOneBayGroup = new THREE.Group();
    this.allInOneBayGroup.visible = false;
    // Left thermal/press zone perimeter (amber/violet) & right vibration-isolated granite AVI bay (cyan)
    this.allInOneBayGroup.add(this._createBayPerimeter(-0.85, 2.85, 2.45, 0xfb923c));
    this.allInOneBayGroup.add(this._createBayPerimeter(1.52, 1.62, 2.45, 0x22d3ee));
    // Floor vibration-isolation trench marker at X = +0.65..+0.85
    const isoStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 2.45),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28 })
    );
    isoStrip.rotation.x = -Math.PI / 2;
    isoStrip.position.set(0.65, 0.005, 0);
    this.allInOneBayGroup.add(isoStrip);
    const aioGlow = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 5.2), glowMat);
    aioGlow.rotation.x = -Math.PI / 2;
    aioGlow.position.y = 0.004;
    this.allInOneBayGroup.add(aioGlow);
    floorGroup.add(this.allInOneBayGroup);

    this.hybridHtvBayGroup = new THREE.Group();
    this.hybridHtvBayGroup.visible = false;
    // Left Handler + Rear 512P ATE Mainframe (Z extends cleanly to -1.78) & Right Decoupled Dual-Lane AVI bay (cyan)
    this.hybridHtvBayGroup.add(this._createBayPerimeter(-0.98, 3.08, 3.06, 0xf43f5e, -0.25));
    this.hybridHtvBayGroup.add(this._createBayPerimeter(1.56, 1.88, 2.55, 0x22d3ee, 0.0));
    // Floor 40mm seismic & de-condensation break strip at X = +0.64
    const htvIsoStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 2.55),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.32 })
    );
    htvIsoStrip.rotation.x = -Math.PI / 2;
    htvIsoStrip.position.set(0.64, 0.005, 0);
    this.hybridHtvBayGroup.add(htvIsoStrip);
    const htvGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 6.2), glowMat);
    htvGlow.rotation.x = -Math.PI / 2;
    htvGlow.position.set(0, 0.004, -0.22);
    this.hybridHtvBayGroup.add(htvGlow);
    floorGroup.add(this.hybridHtvBayGroup);

    this.lineBayGroup = new THREE.Group();
    this.lineBayGroup.visible = false;
    this.lineBayGroup.add(this._createBayPerimeter(LINE_X_POSITIONS.burnIn, 2.8, 2.5, 0xfb923c));
    this.lineBayGroup.add(this._createBayPerimeter(LINE_X_POSITIONS.handler, 3.25, 2.5, 0x38bdf8));
    this.lineBayGroup.add(this._createBayPerimeter(LINE_X_POSITIONS.avi, 2.75, 2.5, 0x22d3ee));
    const lineGlow = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 5.6), glowMat);
    lineGlow.rotation.x = -Math.PI / 2;
    lineGlow.position.y = 0.004;
    this.lineBayGroup.add(lineGlow);
    floorGroup.add(this.lineBayGroup);

    this.scene.add(floorGroup);
  }

  /**
   * Builds the Overhead OHT Monorail + Animated Carrier Pod + Floor Transfer Lanes
   * visible only in `line` (3-Stage Line Flow) mode.
   */
  _initLineFlowInfrastructure() {
    const mats = this.materials;
    const g = new THREE.Group();
    g.name = 'LineFlowTransferSystem';
    g.visible = false;

    // Overhead OHT aluminum monorail beam spanning all 3 machines (Y = 2.76, Z = 0.55)
    const railSpan = 10.6;
    const railY = 2.78;
    const railZ = 0.58;
    const railMain = makeRoundedBox(railSpan, 0.11, 0.18, 0.015, mats.anodizedSilver, 'OHTRailBeam');
    railMain.position.set(0, railY, railZ);
    g.add(railMain);

    const railLedStrip = makeBox(railSpan - 0.1, 0.018, 0.02, mats.ledBlue);
    railLedStrip.position.set(0, railY - 0.04, railZ + 0.095);
    g.add(railLedStrip);

    // End support gantry columns
    for (const gx of [-5.2, 5.2]) {
      const col = makeRoundedBox(0.11, railY + 0.06, 0.12, 0.012, mats.frameMid);
      col.position.set(gx, (railY + 0.06) * 0.5, railZ);
      g.add(col);
      const basePlate = makeBox(0.28, 0.03, 0.28, mats.frameDark);
      basePlate.position.set(gx, 0.015, railZ);
      g.add(basePlate);
    }

    // Animated Overhead OHT Hoist Vehicle carrying JEDEC/FOUP transfer box
    this.ohtVehicle = new THREE.Group();
    this.ohtVehicle.position.set(-3.8, railY - 0.22, railZ);
    const ohtShell = makeRoundedBox(0.56, 0.26, 0.34, 0.025, mats.enamelWhite, 'OHTVehicle');
    this.ohtVehicle.add(ohtShell);
    const ohtAccent = makeBox(0.57, 0.05, 0.35, mats.accentTeal);
    ohtAccent.position.y = 0.06;
    this.ohtVehicle.add(ohtAccent);
    const ohtLight = makeBox(0.08, 0.04, 0.04, mats.ledGreen);
    ohtLight.position.set(0.28, 0.0, 0.14);
    this.ohtVehicle.add(ohtLight);

    // Suspended carrier cassette under OHT
    const hoistStrapL = makeBox(0.016, 0.18, 0.016, mats.darkMetal);
    hoistStrapL.position.set(-0.14, -0.18, 0);
    const hoistStrapR = makeBox(0.016, 0.18, 0.016, mats.darkMetal);
    hoistStrapR.position.set(0.14, -0.18, 0);
    const cassette = makeRoundedBox(0.34, 0.16, 0.24, 0.015, mats.trayBlack);
    cassette.position.set(0, -0.32, 0);
    const cassetteStripe = makeBox(0.35, 0.025, 0.25, mats.ledBlue);
    cassetteStripe.position.set(0, -0.32, 0);
    this.ohtVehicle.add(hoistStrapL, hoistStrapR, cassette, cassetteStripe);
    g.add(this.ohtVehicle);

    // Floor AGV / Conveyor transfer lane in front of the 3 machines (Z = 1.48)
    const laneZ = 1.46;
    const laneStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(10.2, 0.42),
      new THREE.MeshBasicMaterial({ color: 0x0f2540, transparent: true, opacity: 0.7 })
    );
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.set(0, 0.005, laneZ);
    g.add(laneStrip);

    // Glowing flow chevrons between Stage 1->2 and Stage 2->3
    this.flowChevrons = [];
    const arrowGeo = new THREE.ConeGeometry(0.09, 0.20, 3);
    arrowGeo.rotateZ(-Math.PI / 2);
    arrowGeo.rotateX(Math.PI / 2);

    const arrowXs = [-2.45, -2.1, -1.75, 1.75, 2.1, 2.45];
    arrowXs.forEach((ax, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: idx < 3 ? 0xfb923c : 0x22d3ee,
        transparent: true,
        opacity: 0.75,
      });
      const cone = new THREE.Mesh(arrowGeo, mat);
      cone.position.set(ax, 0.025, laneZ);
      g.add(cone);
      this.flowChevrons.push({ mesh: cone, mat, phase: idx * 0.5 });
    });

    // Two cleanroom AMR/AGV transfer carts moving along front lane
    const makeAgvCart = (accentMat, cargoColorMat) => {
      const agv = new THREE.Group();
      const chassis = makeRoundedBox(0.52, 0.16, 0.36, 0.02, mats.enamelWhite);
      chassis.position.y = 0.11;
      agv.add(chassis);
      const bumper = makeBox(0.54, 0.04, 0.38, accentMat);
      bumper.position.y = 0.08;
      agv.add(bumper);
      for (const wx of [-0.18, 0.18]) {
        for (const wz of [-0.16, 0.16]) {
          const wheel = makeCylinder(0.04, 0.04, 0.03, 12, mats.rubberDark);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, 0.04, wz);
          agv.add(wheel);
        }
      }
      // Carrier cargo stack (BIB box or JEDEC tray stack)
      for (let k = 0; k < 4; k++) {
        const tray = makeBox(0.36, 0.026, 0.24, mats.trayBlack);
        tray.position.y = 0.21 + k * 0.032;
        agv.add(tray);
      }
      const statusBeacon = makeCylinder(0.02, 0.02, 0.04, 12, cargoColorMat);
      statusBeacon.position.set(0.20, 0.21, 0.12);
      agv.add(statusBeacon);
      return agv;
    };

    this.agvBurnInToHandler = makeAgvCart(mats.safetyYellow, mats.ledAmber);
    this.agvBurnInToHandler.position.set(-2.0, 0, laneZ);
    g.add(this.agvBurnInToHandler);

    this.agvHandlerToAvi = makeAgvCart(mats.accentTeal, mats.ledBlue);
    this.agvHandlerToAvi.position.set(2.0, 0, laneZ);
    g.add(this.agvHandlerToAvi);

    // Stage floor title badges in front of each machine
    const stageBadges = [
      { x: LINE_X_POSITIONS.burnIn, title: 'STAGE 1 · BURN-IN', sub: 'DI DM1600CH / DM1900N', accent: '#fb923c' },
      { x: LINE_X_POSITIONS.handler, title: 'STAGE 2 · FINAL TEST HANDLER', sub: 'M6242P / STH-5800 (LINKED)', accent: '#38bdf8' },
      { x: LINE_X_POSITIONS.avi, title: 'STAGE 3 · 6-SIDE AVI', sub: 'Intekplus iPIS-SQ340HX', accent: '#22d3ee' },
    ];
    for (const sb of stageBadges) {
      const tex = createLabelTexture({
        brand: sb.title,
        subtitle: sb.sub,
        bg: '#0c1628',
        accent: sb.accent,
        width: 512,
        height: 128,
      });
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.42),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92 })
      );
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(sb.x, 0.008, 1.98);
      g.add(plate);
    }

    this.lineFlowGroup = g;
    this.scene.add(g);
  }

  /**
   * Registers a built 3D equipment model (`dm1600ch`, `dm1900n`, `sq340hx`, `handler`).
   */
  registerModel(id, model) {
    if (!id || !model || !model.group) return;
    if (this.models.has(id)) {
      const prev = this.models.get(id);
      this.scene.remove(prev.group);
    }

    model.group.userData.equipmentId = id;
    this.scene.add(model.group);
    this.models.set(id, model);

    // Prepare per-module unique highlight materials so hovering/selecting highlights cleanly
    this._indexModelHighlightRecords(id, model.group);
    model.setViewMode?.(this.viewMode);
    this._syncLayout(false);
  }

  _indexModelHighlightRecords(equipmentId, rootGroup) {
    const accentHex = EQUIPMENT_SPECS[equipmentId]?.accentColor || '#38bdf8';
    const highlightColor = new THREE.Color(accentHex);

    rootGroup.traverse((obj) => {
      if (!obj.isMesh) return;
      const modId = obj.userData.moduleId;
      if (!modId) return;

      const key = `${equipmentId}:${modId}`;
      let rec = this.moduleHighlightCache.get(key);
      if (!rec) {
        rec = { emissiveRecords: [], color: highlightColor };
        this.moduleHighlightCache.set(key, rec);
      }

      // Clone shared material per module mesh so highlight doesn't bleed across modules
      const ensureUnique = (mat) => {
        if (!mat) return mat;
        if (this.claimedMaterials.has(mat)) {
          const cloned = mat.clone();
          this.claimedMaterials.add(cloned);
          return cloned;
        }
        this.claimedMaterials.add(mat);
        return mat;
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(ensureUnique);
      } else if (obj.material) {
        obj.material = ensureUnique(obj.material);
      }
      obj.userData._cutawayMatPrepared = true;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || mat.isMeshBasicMaterial) continue;
        if ('emissive' in mat && mat.emissive) {
          const baseIntensity = typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 1.0;
          // Skip live-animated LEDs / emissive thermal glow / HMI screens so we never fight their color
          if (baseIntensity >= 1.0 && mat.emissive.getHex() !== 0x000000) continue;
          if (mat.emissiveMap) continue;
          rec.emissiveRecords.push({
            material: mat,
            baseEmissive: mat.emissive.clone(),
            baseIntensity,
          });
        }
      }
    });
  }

  /**
   * Switches active view: 'dm1600ch' | 'dm1900n' | 'sq340hx' | 'line' | 'allinone' | 'hybridhtv'
   */
  setActiveEquipment(equipmentId, { animateCamera = true } = {}) {
    if (!['dm1600ch', 'dm1900n', 'sq340hx', 'line', 'allinone', 'hybridhtv'].includes(equipmentId)) return;
    this.activeEquipment = equipmentId;
    this.clearSelection(true);
    this._syncLayout(animateCamera);
  }

  setLineBurnInType(burnInId) {
    if (burnInId !== 'dm1600ch' && burnInId !== 'dm1900n') return;
    this.lineBurnInType = burnInId;
    if (this.activeEquipment === 'line') {
      this._syncLayout(false);
    }
  }

  _syncLayout(animateCamera = true) {
    const isLine = this.activeEquipment === 'line';

    for (const [id, model] of this.models.entries()) {
      if (isLine) {
        if (id === this.lineBurnInType) {
          model.group.visible = true;
          model.group.position.set(LINE_X_POSITIONS.burnIn, 0, 0);
        } else if (id === 'handler') {
          model.group.visible = true;
          model.group.position.set(LINE_X_POSITIONS.handler, 0, 0);
        } else if (id === 'sq340hx') {
          model.group.visible = true;
          model.group.position.set(LINE_X_POSITIONS.avi, 0, 0);
        } else {
          model.group.visible = false;
        }
      } else {
        const visible = id === this.activeEquipment;
        model.group.visible = visible;
        model.group.position.set(0, 0, 0);
      }
      model.group.updateMatrixWorld(true);
    }

    const isAllInOne = this.activeEquipment === 'allinone';
    const isHybridHtv = this.activeEquipment === 'hybridhtv';
    this.singleBayGroup.visible = !isLine && !isAllInOne && !isHybridHtv;
    this.allInOneBayGroup.visible = isAllInOne;
    this.hybridHtvBayGroup.visible = isHybridHtv;
    this.lineBayGroup.visible = isLine;
    this.lineFlowGroup.visible = isLine;
    this._configureShadowBounds(
      isLine ? 'line' : isHybridHtv ? 'hybridhtv' : isAllInOne ? 'allinone' : 'single'
    );

    if (animateCamera) {
      this.resetCamera(0.85);
    }
  }

  setViewMode(mode) {
    if (!['normal', 'cutaway', 'exploded'].includes(mode)) return;
    this.viewMode = mode;
    for (const model of this.models.values()) {
      model.setViewMode?.(mode);
    }
  }

  /**
   * Returns active camera presets list (normalized to Array of { id, labelKo, position, target }).
   */
  getActiveCameraPresets() {
    if (this.activeEquipment === 'line') {
      return LINE_CAMERA_PRESETS;
    }
    const model = this.models.get(this.activeEquipment);
    const raw = model?.cameraPresets;
    const fallback = EQUIPMENT_SPECS[this.activeEquipment]?.cameraPresets || [];

    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((p, idx) => ({
        id: p.id || `preset-${idx}`,
        labelKo: p.labelKo || p.label || p.name || p.id || `뷰 ${idx + 1}`,
        position: p.position || p.pos || [3.2, 2.3, 3.6],
        target: p.target || [0, 1.0, 0],
      }));
    }
    if (raw && typeof raw === 'object') {
      const entries = Object.entries(raw);
      if (entries.length > 0) {
        return entries.map(([key, p]) => ({
          id: p.id || key,
          labelKo: p.labelKo || p.label || p.name || key,
          position: p.position || p.pos || [3.2, 2.3, 3.6],
          target: p.target || [0, 1.0, 0],
        }));
      }
    }
    return fallback;
  }

  focusOn(position, target, duration = 0.85) {
    const toPos = position.isVector3
      ? position.clone()
      : new THREE.Vector3(position[0], position[1], position[2]);
    const toTarget = target.isVector3
      ? target.clone()
      : new THREE.Vector3(target[0], target[1], target[2]);

    this.cameraTransition = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      elapsed: 0,
      duration: Math.max(0.05, duration),
    };
  }

  resetCamera(duration = 0.85) {
    const presets = this.getActiveCameraPresets();
    if (presets.length > 0) {
      this.focusOn(presets[0].position, presets[0].target, duration);
    } else {
      this.focusOn([3.2, 2.3, 3.6], [0, 1.0, 0], duration);
    }
  }

  setCameraPreset(presetId, duration = 0.85) {
    const presets = this.getActiveCameraPresets();
    const found = presets.find((p) => p.id === presetId);
    if (found) {
      this.focusOn(found.position, found.target, duration);
    }
  }

  focusOnModule(moduleId, equipmentId = null, duration = 0.85) {
    const eqId = equipmentId || (this.activeEquipment === 'line' ? this._findEquipmentForModule(moduleId) : this.activeEquipment);
    const model = this.models.get(eqId);
    const meta = getModuleMetadata(moduleId, eqId);
    const offsetX = model ? model.group.position.x : 0;

    if (meta?.cameraOffset && meta?.cameraTarget) {
      this.focusOn(
        [meta.cameraOffset[0] + offsetX, meta.cameraOffset[1], meta.cameraOffset[2]],
        [meta.cameraTarget[0] + offsetX, meta.cameraTarget[1], meta.cameraTarget[2]],
        duration
      );
      return;
    }

    if (!model) return;
    let targetObj = null;
    model.group.traverse((obj) => {
      if (!targetObj && obj.userData.moduleId === moduleId) {
        targetObj = obj;
      }
    });
    if (!targetObj) return;

    this._tmpBox.setFromObject(targetObj);
    if (this._tmpBox.isEmpty()) return;
    this._tmpBox.getCenter(this._tmpCenter);
    this._tmpBox.getSize(this._tmpSize);
    const maxDim = Math.max(this._tmpSize.x, this._tmpSize.y, this._tmpSize.z, 0.55);
    const dist = maxDim * 2.15;
    const pos = this._tmpCenter.clone().add(new THREE.Vector3(0.55, 0.48, 0.95).normalize().multiplyScalar(dist));
    pos.y = Math.max(pos.y, 0.55);
    this.focusOn(pos, this._tmpCenter, duration);
  }

  _findEquipmentForModule(moduleId) {
    for (const [eqId, spec] of Object.entries(EQUIPMENT_SPECS)) {
      if (spec.modules.some((m) => m.id === moduleId)) return eqId;
    }
    return this.activeEquipment;
  }

  selectModule(moduleId, equipmentId = null, { focus = true, silent = false } = {}) {
    const prevKey = this.selectedKey;
    if (!moduleId) {
      this.selectedKey = null;
      if (prevKey) this._applyHighlight(prevKey);
      if (!silent && this.onSelect) this.onSelect(null);
      return;
    }

    const eqId = equipmentId || this._findEquipmentForModule(moduleId);
    const nextKey = `${eqId}:${moduleId}`;
    this.selectedKey = nextKey;

    if (prevKey && prevKey !== nextKey) this._applyHighlight(prevKey);
    this._applyHighlight(nextKey);

    if (focus) {
      this.focusOnModule(moduleId, eqId);
    }

    if (!silent && this.onSelect) {
      const meta = getModuleMetadata(moduleId, eqId) || {
        id: moduleId,
        equipmentId: eqId,
        name: moduleId,
      };
      this.onSelect(meta);
    }
  }

  clearSelection(silent = false) {
    this.selectModule(null, null, { focus: false, silent });
  }

  _applyHighlight(key) {
    const rec = this.moduleHighlightCache.get(key);
    if (!rec) return;
    const isSelected = this.selectedKey === key;
    const isHovered = this.hoveredKey === key;

    for (const item of rec.emissiveRecords) {
      const { material, baseEmissive, baseIntensity } = item;
      if (isSelected) {
        this._tmpColor.copy(baseEmissive).lerp(rec.color, 0.65);
        material.emissive.copy(this._tmpColor);
        material.emissiveIntensity = Math.max(baseIntensity, 0.52);
      } else if (isHovered) {
        this._tmpColor.copy(baseEmissive).lerp(rec.color, 0.36);
        material.emissive.copy(this._tmpColor);
        material.emissiveIntensity = Math.max(baseIntensity, 0.28);
      } else {
        material.emissive.copy(baseEmissive);
        material.emissiveIntensity = baseIntensity;
      }
    }
  }

  _bindEvents() {
    this._onResize = () => this.resize();
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._onPointerUp = (e) => this._handlePointerUp(e);
    this._onPointerLeave = () => this._clearHover();

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  resize() {
    if (this.disposed) return;
    const { width, height } = this._getViewportSize();
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  _raycastPointer(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets = [];
    for (const model of this.models.values()) {
      if (model.group.visible) targets.push(model.group);
    }
    if (targets.length === 0) return null;

    const hits = this.raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      const obj = hit.object;
      if (!obj.visible) continue;
      // In cutaway mode, pass rayclicks right through faded outer shell panels!
      if (this.viewMode === 'cutaway' && (obj.userData.cutawayShell || obj.userData.isEnclosure)) {
        continue;
      }
      const modId = obj.userData.moduleId;
      const eqId = obj.userData.equipmentId;
      if (modId && eqId) {
        return { moduleId: modId, equipmentId: eqId };
      }
    }
    return null;
  }

  _handlePointerMove(e) {
    const hit = this._raycastPointer(e.clientX, e.clientY);
    const nextKey = hit ? `${hit.equipmentId}:${hit.moduleId}` : null;

    if (nextKey !== this.hoveredKey) {
      const prev = this.hoveredKey;
      this.hoveredKey = nextKey;
      if (prev) this._applyHighlight(prev);
      if (nextKey) this._applyHighlight(nextKey);
      this.canvas.style.cursor = nextKey ? 'pointer' : 'grab';
    }

    if (this.onHover) {
      if (hit) {
        const meta = getModuleMetadata(hit.moduleId, hit.equipmentId) || {
          id: hit.moduleId,
          equipmentId: hit.equipmentId,
          name: hit.moduleId,
        };
        this.onHover(meta, { x: e.clientX, y: e.clientY });
      } else {
        this.onHover(null, null);
      }
    }
  }

  _clearHover() {
    if (this.hoveredKey) {
      const prev = this.hoveredKey;
      this.hoveredKey = null;
      this._applyHighlight(prev);
    }
    this.canvas.style.cursor = 'grab';
    if (this.onHover) this.onHover(null, null);
  }

  _handlePointerUp(e) {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

    const hit = this._raycastPointer(e.clientX, e.clientY);
    if (hit) {
      this.selectModule(hit.moduleId, hit.equipmentId, { focus: true, silent: false });
    }
  }

  _updateLineFlowAnimations(simState, dt) {
    if (!this.lineFlowGroup.visible) return;
    const p = simState?.line?.transferProgress ?? 0;

    // Overhead OHT moves smoothly from Burn-In (-3.8) -> Handler (0) -> AVI (+3.8) and returns
    const ohtWave = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
    this.ohtVehicle.position.x = THREE.MathUtils.lerp(LINE_X_POSITIONS.burnIn, LINE_X_POSITIONS.avi, ohtWave);

    // AGV 1 shuttles between Burn-In (-2.85) and Handler (-1.35)
    const agv1Wave = 0.5 - 0.5 * Math.cos(p * Math.PI * 4);
    this.agvBurnInToHandler.position.x = THREE.MathUtils.lerp(-2.85, -1.45, agv1Wave);

    // AGV 2 shuttles between Handler (+1.45) and AVI (+2.85)
    const agv2Wave = 0.5 - 0.5 * Math.cos((p + 0.25) * Math.PI * 4);
    this.agvHandlerToAvi.position.x = THREE.MathUtils.lerp(1.45, 2.85, agv2Wave);

    // Animated flowing chevron pulses
    const t = simState?.simTimeSec ?? 0;
    for (const c of this.flowChevrons) {
      c.mat.opacity = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 5.0 - c.phase));
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.clock.start();

    const loop = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);

      // Update camera fly-to
      if (this.cameraTransition) {
        const tr = this.cameraTransition;
        tr.elapsed += dt;
        const u = Math.min(1, tr.elapsed / tr.duration);
        const ease = 1 - Math.pow(1 - u, 3);
        this.camera.position.lerpVectors(tr.fromPos, tr.toPos, ease);
        this.controls.target.lerpVectors(tr.fromTarget, tr.toTarget, ease);
        if (u >= 1) this.cameraTransition = null;
      }

      // Advance simulation engine
      if (this.onFrame) {
        this.onFrame(dt, this.simState);
      }

      // Update visible models
      for (const model of this.models.values()) {
        if (model.group.visible) {
          model.update?.(this.simState, dt);
        }
      }

      this._updateLineFlowAnimations(this.simState, dt);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };

    loop();
  }

  dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);

    for (const model of this.models.values()) {
      model.dispose?.();
    }
    this.controls?.dispose();
    this.envRenderTarget?.dispose();
    this.renderer?.dispose();
  }
}
