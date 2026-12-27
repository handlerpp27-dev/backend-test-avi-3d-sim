import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Shared Procedural Geometry, Module Tagging, Cutaway/Exploded State,
 * and Industrial Status Tower Helpers.
 *
 * Coordinate convention: 1 unit = 1 meter, floor y = 0, operator front faces +Z.
 */

/**
 * Creates a shadow-casting BoxGeometry mesh.
 */
export function makeBox(w, h, d, material = null, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a shadow-casting RoundedBoxGeometry mesh.
 * Supports both:
 *  - makeRoundedBox(w, h, d, radius, material, name)
 *  - makeRoundedBox(w, h, d, radius, segments, material, name)
 */
export function makeRoundedBox(w, h, d, radius = 0.018, segsOrMat = 3, maybeMat = null, maybeName = '') {
  let segments = 3;
  let material = null;
  let name = '';

  if (typeof segsOrMat === 'number') {
    segments = segsOrMat;
    material = maybeMat;
    name = maybeName || '';
  } else {
    material = segsOrMat;
    name = typeof maybeMat === 'string' ? maybeMat : '';
  }

  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const geo = new RoundedBoxGeometry(w, h, d, segments, Math.max(0.001, r));
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a shadow-casting CylinderGeometry mesh.
 * Supports both:
 *  - makeCylinder(rt, rb, h, radialSegments, material, name)
 *  - makeCylinder(rt, rb, h, material, name)
 */
export function makeCylinder(rt, rb, h, segsOrMat = 20, maybeMat = null, maybeName = '') {
  let radialSegments = 20;
  let material = null;
  let name = '';

  if (typeof segsOrMat === 'number') {
    radialSegments = segsOrMat;
    material = maybeMat;
    name = maybeName || '';
  } else {
    material = segsOrMat;
    name = typeof maybeMat === 'string' ? maybeMat : '';
  }

  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, radialSegments), material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a smooth curved pneumatic / cooling / harness tube along 3D control points.
 */
export function makePipe(points, radius = 0.012, material = null, tubularSegs = 20, name = '') {
  const vecs = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, 10, false);
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Tags an Object3D and its descendants with `userData.moduleId` and `userData.equipmentId`
 * for Raycaster hover/click selection, plus optional `explodedOffset` and `cutawayShell`.
 *
 * @param {THREE.Object3D} obj
 * @param {string} moduleId
 * @param {string} equipmentId
 * @param {{ explodedOffset?: [number,number,number]|THREE.Vector3, cutawayShell?: boolean, cutawayOpacity?: number }} [options]
 */
export function tagModule(obj, moduleId, equipmentId, options = {}) {
  if (!obj) return obj;
  obj.userData.moduleId = moduleId;
  obj.userData.equipmentId = equipmentId;

  if (options.explodedOffset) {
    obj.userData.explodedOffset = options.explodedOffset.isVector3
      ? options.explodedOffset.clone()
      : new THREE.Vector3(
          options.explodedOffset[0] || 0,
          options.explodedOffset[1] || 0,
          options.explodedOffset[2] || 0
        );
  }

  if (options.cutawayShell !== undefined) {
    obj.userData.cutawayShell = Boolean(options.cutawayShell);
  }
  if (typeof options.cutawayOpacity === 'number') {
    obj.userData.cutawayOpacity = options.cutawayOpacity;
  }

  obj.traverse((child) => {
    if (!child.userData.moduleId) {
      child.userData.moduleId = moduleId;
    }
    if (!child.userData.equipmentId) {
      child.userData.equipmentId = equipmentId;
    }
    if (options.cutawayShell && child.isMesh && child.userData.cutawayShell === undefined) {
      child.userData.cutawayShell = true;
    }
    if (
      typeof options.cutawayOpacity === 'number' &&
      child.isMesh &&
      child.userData.cutawayOpacity === undefined
    ) {
      child.userData.cutawayOpacity = options.cutawayOpacity;
    }
  });

  return obj;
}

/**
 * Smoothly positions all descendants with `userData.explodedOffset` according to `factor` (0..1).
 * Caches each object's rest position in `userData._basePosition` on first call.
 */
export function applyExplodedState(root, factor = 0) {
  if (!root) return;
  const f = THREE.MathUtils.clamp(Number(factor) || 0, 0, 1.5);

  root.traverse((obj) => {
    const raw = obj.userData.explodedOffset || obj.userData.explodeOffset;
    if (!raw) return;

    if (!obj.userData._basePosition) {
      obj.userData._basePosition = obj.position.clone();
    }
    const base = obj.userData._basePosition;
    const ox = raw.isVector3 ? raw.x : raw[0] || 0;
    const oy = raw.isVector3 ? raw.y : raw[1] || 0;
    const oz = raw.isVector3 ? raw.z : raw[2] || 0;

    obj.position.set(base.x + ox * f, base.y + oy * f, base.z + oz * f);
  });
}

/**
 * Toggles or interpolates cutaway transparency on all meshes marked `userData.cutawayShell === true`.
 * Safely clones shared materials once per cutaway mesh so non-shell meshes remain opaque.
 *
 * @param {THREE.Object3D} root
 * @param {boolean} enabled
 * @param {number} [factor] Optional 0..1 blend factor (defaults to 1 when enabled, 0 when disabled)
 */
export function applyCutawayState(root, enabled, factor = undefined) {
  if (!root) return;
  const blend =
    typeof factor === 'number'
      ? THREE.MathUtils.clamp(factor, 0, 1)
      : enabled
        ? 1.0
        : 0.0;

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const isShell = Boolean(obj.userData.cutawayShell || obj.userData.isEnclosure);
    if (!isShell) return;

    // Clone material once so shared materials used by internal parts stay untouched
    if (!obj.userData._cutawayMatPrepared) {
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => (m ? m.clone() : m));
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
      obj.userData._cutawayMatPrepared = true;
    }

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const targetOpacity =
      typeof obj.userData.cutawayOpacity === 'number' ? obj.userData.cutawayOpacity : 0.14;

    for (const mat of mats) {
      if (!mat) continue;
      if (mat.userData._origOpacity === undefined) {
        mat.userData._origOpacity = typeof mat.opacity === 'number' ? mat.opacity : 1.0;
        mat.userData._origTransparent = Boolean(mat.transparent);
        mat.userData._origDepthWrite = mat.depthWrite !== false;
      }

      if (blend > 0.01) {
        const op = THREE.MathUtils.lerp(mat.userData._origOpacity, targetOpacity, blend);
        mat.opacity = op;
        mat.transparent = true;
        mat.depthWrite = blend < 0.25 ? mat.userData._origDepthWrite : false;
      } else {
        mat.opacity = mat.userData._origOpacity;
        mat.transparent = mat.userData._origTransparent;
        mat.depthWrite = mat.userData._origDepthWrite;
      }
      mat.needsUpdate = true;
    }
  });
}

/**
 * Builds a cleanroom 4-tier LED Signal Tower (Red / Amber / Green / Blue)
 * mounted on a brushed chrome stanchion pole.
 *
 * @param {object} materials - Shared materials from createSharedMaterials()
 * @returns {{ group: THREE.Group, setLights: (cfg: {red?:number, amber?:number, green?:number, blue?:number}) => void, update: (simState: object, t: number) => void }}
 */
export function createStatusTower(materials = {}) {
  const group = new THREE.Group();
  group.name = 'SignalStatusTower';

  const baseMat = materials.frameDark || new THREE.MeshStandardMaterial({ color: 0x1e2633, metalness: 0.5, roughness: 0.4 });
  const poleMat = materials.brushedSteel || new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.18 });

  // Base flange
  const flange = makeCylinder(0.036, 0.042, 0.022, 16, baseMat, 'TowerFlange');
  flange.position.y = 0.011;
  group.add(flange);

  // Chrome mast pole
  const pole = makeCylinder(0.011, 0.011, 0.22, 14, poleMat, 'TowerPole');
  pole.position.y = 0.12;
  group.add(pole);

  // Lower collar
  const collar = makeCylinder(0.028, 0.024, 0.03, 16, baseMat, 'TowerCollar');
  collar.position.y = 0.24;
  group.add(collar);

  // Individual lamp lens materials (cloned so each tower lights independently)
  const makeTierMat = (hex) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 0.25,
      metalness: 0.08,
      roughness: 0.2,
    });

  const tiers = {
    blue: makeTierMat(0x38bdf8),
    green: makeTierMat(0x22c55e),
    amber: makeTierMat(0xf59e0b),
    red: makeTierMat(0xef4444),
  };

  const tierOrder = ['blue', 'green', 'amber', 'red'];
  tierOrder.forEach((key, idx) => {
    const seg = makeCylinder(0.027, 0.027, 0.044, 18, tiers[key], `TowerLens_${key}`);
    seg.position.y = 0.278 + idx * 0.048;
    group.add(seg);

    // Thin dark separator ring
    const ring = makeCylinder(0.0285, 0.0285, 0.004, 18, baseMat);
    ring.position.y = 0.255 + idx * 0.048;
    group.add(ring);
  });

  // Top cap
  const cap = makeCylinder(0.024, 0.028, 0.018, 16, baseMat, 'TowerCap');
  cap.position.y = 0.278 + tierOrder.length * 0.048 - 0.014;
  group.add(cap);

  function setLights({ red = 0.12, amber = 0.12, green = 1.6, blue = 0.2 } = {}) {
    tiers.red.emissiveIntensity = red;
    tiers.amber.emissiveIntensity = amber;
    tiers.green.emissiveIntensity = green;
    tiers.blue.emissiveIntensity = blue;
  }

  function update(simState, t = 0) {
    const playing = simState?.playing !== false;
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.0);
    if (!playing) {
      setLights({ red: 0.12, amber: 1.4 + pulse * 0.6, green: 0.15, blue: 0.15 });
    } else {
      const highTemp = (simState?.burnIn?.currentTempC ?? 25) >= 120;
      setLights({
        red: highTemp ? 0.35 + pulse * 0.35 : 0.1,
        amber: highTemp ? 0.9 : 0.15,
        green: 1.55 + pulse * 0.35,
        blue: 0.75,
      });
    }
  }

  return { group, setLights, update, tiers };
}
