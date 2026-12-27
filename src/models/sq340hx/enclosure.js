import * as THREE from 'three';

/**
 * Intekplus iPIS-SQ340HX — Enclosure, Granite Vibration-Isolated Base, Panoramic Doors,
 * Overhead FFU Cleanroom Hood (`sq340-enclosure`) & Integrated Deep Learning AI Vision Server,
 * Swing-Arm Operator HMI, and 4-Tier Signal Tower (`sq340-vision-hmi`).
 *
 * Coordinate convention: 1 unit = 1 meter, floor at y = 0, operator front faces +Z.
 * Envelope: 2.10m W (X: -1.05..+1.05) × 1.95m H (Y: 0.00..1.95) × 1.45m D (Z: -0.725..+0.725).
 */

/**
 * Builds `sq340-enclosure`: vibration-isolated granite/steel base bed, cleanroom white/dark-slate frame,
 * large panoramic tinted-glass hinged front doors, Intekplus iPIS-SQ340HX nameplate, and overhead FFU hood.
 */
export function buildEnclosureModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-enclosure';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  // --- 1. Active Pneumatic Vibration-Isolation Leveling Feet (Y: 0.00..0.065) ---
  const footCoords = [
    [-0.92, 0.58],
    [0.92, 0.58],
    [-0.92, -0.58],
    [0.92, -0.58],
    [0.0, 0.58],
    [0.0, -0.58],
  ];
  footCoords.forEach(([fx, fz], idx) => {
    const pad = geo.makeCylinder(0.046, 0.052, 0.018, 16, m.rubberDark, `sq340-foot-pad-${idx}`);
    pad.position.set(fx, 0.009, fz);
    group.add(pad);

    const isolator = geo.makeCylinder(0.032, 0.036, 0.034, 16, m.brushedSteel, `sq340-foot-iso-${idx}`);
    isolator.position.set(fx, 0.035, fz);
    group.add(isolator);

    const collar = geo.makeCylinder(0.038, 0.038, 0.012, 16, m.frameDark, `sq340-foot-collar-${idx}`);
    collar.position.set(fx, 0.058, fz);
    group.add(collar);
  });

  // --- 2. Heavy-Duty Welded Steel Lower Base Frame (Y: 0.06..0.72) ---
  // Recessed dark charcoal plinth skirt
  const lowerPlinth = geo.makeRoundedBox(2.04, 0.08, 1.38, 0.012, 2, m.frameDark, 'sq340-base-plinth');
  lowerPlinth.position.set(0, 0.10, 0);
  group.add(lowerPlinth);

  // Structural corner lower posts
  const lowerPosts = [
    [-1.00, 0.67],
    [1.00, 0.67],
    [-1.00, -0.67],
    [1.00, -0.67],
  ];
  lowerPosts.forEach(([px, pz], idx) => {
    const post = geo.makeRoundedBox(0.065, 0.62, 0.065, 0.008, 2, m.frameDark, `sq340-lower-post-${idx}`);
    post.position.set(px, 0.43, pz);
    group.add(post);
  });

  // Lower cabinet left & right cleanroom panels (with subtle cutouts / cutaway shell)
  const lowerLeftPanel = geo.makeRoundedBox(0.032, 0.58, 1.30, 0.008, 2, m.enamelWhite, 'sq340-lower-left');
  lowerLeftPanel.position.set(-1.025, 0.43, 0);
  lowerLeftPanel.userData.cutawayShell = true;
  lowerLeftPanel.userData.cutawayOpacity = 0.16;
  group.add(lowerLeftPanel);

  const lowerRightPanel = geo.makeRoundedBox(0.032, 0.58, 1.30, 0.008, 2, m.enamelWhite, 'sq340-lower-right');
  lowerRightPanel.position.set(1.025, 0.43, 0);
  lowerRightPanel.userData.cutawayShell = true;
  lowerRightPanel.userData.cutawayOpacity = 0.16;
  group.add(lowerRightPanel);

  const lowerRearPanel = geo.makeRoundedBox(2.02, 0.58, 0.032, 0.008, 2, m.frameMid, 'sq340-lower-rear');
  lowerRearPanel.position.set(0, 0.43, -0.70);
  lowerRearPanel.userData.cutawayShell = true;
  lowerRearPanel.userData.cutawayOpacity = 0.14;
  group.add(lowerRearPanel);

  // Front lower cabinet wings framing the center AI Vision Server Rack bay (X: -0.36..+0.36 open for GPU rack!)
  const frontLowerLeft = geo.makeRoundedBox(0.58, 0.58, 0.032, 0.008, 2, m.enamelWhite, 'sq340-lower-front-L');
  frontLowerLeft.position.set(-0.71, 0.43, 0.695);
  frontLowerLeft.userData.cutawayShell = true;
  frontLowerLeft.userData.cutawayOpacity = 0.14;
  group.add(frontLowerLeft);

  const frontLowerRight = geo.makeRoundedBox(0.58, 0.58, 0.032, 0.008, 2, m.enamelWhite, 'sq340-lower-front-R');
  frontLowerRight.position.set(0.71, 0.43, 0.695);
  frontLowerRight.userData.cutawayShell = true;
  frontLowerRight.userData.cutawayOpacity = 0.14;
  group.add(frontLowerRight);

  // Vent louvers & recessed service latches on lower front wings
  for (const sx of [-0.71, 0.71]) {
    const ventFrame = geo.makeBox(0.36, 0.16, 0.016, m.frameDark, `sq340-lower-vent-${sx}`);
    ventFrame.position.set(sx, 0.28, 0.71);
    ventFrame.userData.cutawayShell = true;
    ventFrame.userData.cutawayOpacity = 0.16;
    group.add(ventFrame);

    for (let i = 0; i < 4; i++) {
      const slat = geo.makeBox(0.32, 0.012, 0.02, m.anodizedSilver);
      slat.position.set(sx, 0.23 + i * 0.032, 0.714);
      slat.userData.cutawayShell = true;
      slat.userData.cutawayOpacity = 0.16;
      group.add(slat);
    }

    const latch = geo.makeBox(0.08, 0.024, 0.016, m.darkMetal);
    latch.position.set(sx, 0.62, 0.712);
    latch.userData.cutawayShell = true;
    latch.userData.cutawayOpacity = 0.16;
    group.add(latch);
  }

  // Cyan waist accent strip along lower front
  const lowerTrimL = geo.makeBox(0.56, 0.016, 0.014, m.accentTeal, 'sq340-trim-L');
  lowerTrimL.position.set(-0.71, 0.705, 0.714);
  group.add(lowerTrimL);
  const lowerTrimR = geo.makeBox(0.56, 0.016, 0.014, m.accentTeal, 'sq340-trim-R');
  lowerTrimR.position.set(0.71, 0.705, 0.714);
  group.add(lowerTrimR);

  // --- 3. Vibration-Isolated Precision Black Granite Optical Surface Plate (Y: 0.72..0.84) ---
  // 4 Pneumatic Air-Spring Isolator Mounts supporting the granite bed
  const airMounts = [
    [-0.84, 0.50],
    [0.84, 0.50],
    [-0.84, -0.50],
    [0.84, -0.50],
  ];
  airMounts.forEach(([ax, az], idx) => {
    const mount = geo.makeCylinder(0.062, 0.068, 0.048, 18, m.anodizedSilver, `sq340-air-iso-${idx}`);
    mount.position.set(ax, 0.722, az);
    group.add(mount);

    const bellows = geo.makeCylinder(0.056, 0.056, 0.024, 18, m.rubberDark);
    bellows.position.set(ax, 0.722, az);
    group.add(bellows);
  });

  // Machined Black Granite Optical Bench constructed with a true open aperture at X = +0.29, Z = 0.0
  // so the inverted Bottom 3D Optical Head looks directly up through the granite plate!
  // Plate bounds: X: -0.98..+0.98 (1.96m), Z: -0.64..+0.64 (1.28m), Y: 0.74..0.84 (0.10m thick)
  // Aperture cutout: X: +0.18..+0.40, Z: -0.11..+0.11
  const graniteY = 0.79;
  const graniteH = 0.10;

  const graniteLeft = geo.makeRoundedBox(1.16, graniteH, 1.28, 0.008, 2, m.graniteDark, 'sq340-granite-left');
  graniteLeft.position.set(-0.40, graniteY, 0);
  group.add(graniteLeft);

  const graniteRight = geo.makeRoundedBox(0.58, graniteH, 1.28, 0.008, 2, m.graniteDark, 'sq340-granite-right');
  graniteRight.position.set(0.69, graniteY, 0);
  group.add(graniteRight);

  const graniteMidFront = geo.makeRoundedBox(0.22, graniteH, 0.53, 0.006, 2, m.graniteDark, 'sq340-granite-front');
  graniteMidFront.position.set(0.29, graniteY, 0.375);
  group.add(graniteMidFront);

  const graniteMidRear = geo.makeRoundedBox(0.22, graniteH, 0.53, 0.006, 2, m.graniteDark, 'sq340-granite-rear');
  graniteMidRear.position.set(0.29, graniteY, -0.375);
  group.add(graniteMidRear);

  // Brushed steel perimeter trim & machined datum bevel around granite bed
  const graniteTrimFront = geo.makeBox(1.98, 0.022, 0.018, m.anodizedSilver, 'sq340-granite-trim-front');
  graniteTrimFront.position.set(0, 0.835, 0.648);
  group.add(graniteTrimFront);

  const graniteTrimLeft = geo.makeBox(0.018, 0.022, 1.30, m.anodizedSilver);
  graniteTrimLeft.position.set(-0.988, 0.835, 0);
  group.add(graniteTrimLeft);

  const graniteTrimRight = geo.makeBox(0.018, 0.022, 1.30, m.anodizedSilver);
  graniteTrimRight.position.set(0.988, 0.835, 0);
  group.add(graniteTrimRight);

  // Subtle stainless optical breadboard rail strips embedded on top of granite bench
  for (const rz of [-0.46, 0.46]) {
    const datumRail = geo.makeBox(1.88, 0.006, 0.032, m.brushedSteel);
    datumRail.position.set(0, 0.842, rz);
    group.add(datumRail);
  }

  // --- 4. Upper Cleanroom Structural Frame Pillars (Y: 0.72..1.74) ---
  const upperPillars = [
    [-1.02, 0.695],
    [1.02, 0.695],
    [-1.02, -0.695],
    [1.02, -0.695],
  ];
  upperPillars.forEach(([px, pz], idx) => {
    const pillar = geo.makeRoundedBox(0.052, 1.02, 0.052, 0.008, 2, m.frameDark, `sq340-upper-pillar-${idx}`);
    pillar.position.set(px, 1.23, pz);
    group.add(pillar);

    // Sleek vertical anodized silver reveal strip on outer edge
    const accent = geo.makeBox(0.012, 0.96, 0.014, m.anodizedSilver);
    accent.position.set(px + (px > 0 ? 0.024 : -0.024), 1.23, pz + (pz > 0 ? 0.024 : -0.024));
    group.add(accent);
  });

  // Lower horizontal window sill rail across front (Y = 0.75)
  const frontSill = geo.makeBox(2.02, 0.044, 0.044, m.frameDark, 'sq340-front-sill');
  frontSill.position.set(0, 0.75, 0.702);
  group.add(frontSill);

  // Rear upper cleanroom panel with wide smoked-glass inspection window
  const rearUpperLeft = geo.makeBox(0.32, 0.98, 0.028, m.enamelWhite, 'sq340-rear-upper-L');
  rearUpperLeft.position.set(-0.84, 1.23, -0.70);
  rearUpperLeft.userData.cutawayShell = true;
  rearUpperLeft.userData.cutawayOpacity = 0.14;
  group.add(rearUpperLeft);

  const rearUpperRight = geo.makeBox(0.32, 0.98, 0.028, m.enamelWhite, 'sq340-rear-upper-R');
  rearUpperRight.position.set(0.84, 1.23, -0.70);
  rearUpperRight.userData.cutawayShell = true;
  rearUpperRight.userData.cutawayOpacity = 0.14;
  group.add(rearUpperRight);

  const rearGlass = geo.makeBox(1.36, 0.88, 0.012, m.glassTinted, 'sq340-rear-glass');
  rearGlass.position.set(0, 1.23, -0.70);
  rearGlass.castShadow = false;
  rearGlass.userData.cutawayShell = true;
  rearGlass.userData.cutawayOpacity = 0.10;
  group.add(rearGlass);

  // Left & Right Panoramic Side Tinted-Glass Windows (so Loader & Sorter are crystal clear!)
  for (const [sx, tag] of [[-1.03, 'left'], [1.03, 'right']]) {
    const sideGlass = geo.makeBox(0.012, 0.88, 1.32, m.glassTinted, `sq340-side-glass-${tag}`);
    sideGlass.position.set(sx, 1.23, 0);
    sideGlass.castShadow = false;
    sideGlass.userData.cutawayShell = true;
    sideGlass.userData.cutawayOpacity = 0.10;
    group.add(sideGlass);

    // Top & bottom slim window trim bars
    for (const ty of [0.77, 1.69]) {
      const bar = geo.makeBox(0.028, 0.032, 1.36, m.frameDark);
      bar.position.set(sx, ty, 0);
      bar.userData.cutawayShell = true;
      bar.userData.cutawayOpacity = 0.16;
      group.add(bar);
    }
  }

  // --- 5. Large Panoramic Hinged Front Inspection Doors (`cutawayShell = true`) ---
  // Hinged at X = -0.99 and X = +0.99 so they swing outward gracefully in Cutaway mode!
  function buildPanoramicDoor(sideSign) {
    const pivot = new THREE.Group();
    pivot.name = sideSign < 0 ? 'sq340-front-door-left' : 'sq340-front-door-right';
    const hingeX = sideSign * 0.99;
    pivot.position.set(hingeX, 1.245, 0.708);

    const doorW = 0.985;
    const doorH = 0.94;
    const cx = -sideSign * (doorW * 0.5);
    const fT = 0.032;
    const fD = 0.024;

    // Slim architectural dark-slate aluminum door frame
    const topRail = geo.makeBox(doorW, fT, fD, m.frameDark);
    topRail.position.set(cx, doorH * 0.5 - fT * 0.5, 0);
    pivot.add(topRail);

    const botRail = geo.makeBox(doorW, fT, fD, m.frameDark);
    botRail.position.set(cx, -doorH * 0.5 + fT * 0.5, 0);
    pivot.add(botRail);

    const outerStile = geo.makeBox(fT, doorH - fT * 2, fD, m.frameDark);
    outerStile.position.set(-sideSign * (fT * 0.5), 0, 0);
    pivot.add(outerStile);

    const innerStile = geo.makeBox(fT * 0.75, doorH - fT * 2, fD, m.anodizedSilver);
    innerStile.position.set(-sideSign * (doorW - fT * 0.375), 0, 0);
    pivot.add(innerStile);

    // Wide panoramic lightly-tinted optical safety glass pane (clear enough in Normal mode to showcase optics!)
    const paneMat = registerMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x264463,
        metalness: 0.06,
        roughness: 0.08,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    const pane = new THREE.Mesh(new THREE.BoxGeometry(doorW - fT * 1.8, doorH - fT * 2, 0.01), paneMat);
    pane.position.set(cx, 0, 0);
    pane.castShadow = false;
    pane.receiveShadow = false;
    pivot.add(pane);

    // Brushed stainless ergonomic handle near center meeting edge
    const handleX = -sideSign * (doorW - 0.07);
    const handleBar = geo.makeCylinder(0.009, 0.009, 0.22, 12, m.brushedSteel);
    handleBar.position.set(handleX, -0.05, 0.032);
    pivot.add(handleBar);

    for (const sy of [-0.085, 0.085]) {
      const stand = geo.makeCylinder(0.007, 0.007, 0.024, 10, m.frameDark);
      stand.rotation.x = Math.PI / 2;
      stand.position.set(handleX, -0.05 + sy, 0.018);
      pivot.add(stand);
    }

    // Yellow cleanroom magnetic safety interlock sensor at top inner corner
    const interlock = geo.makeBox(0.044, 0.024, 0.028, m.safetyYellow);
    interlock.position.set(handleX, doorH * 0.5 - 0.014, 0.008);
    pivot.add(interlock);

    const interlockLed = geo.makeBox(0.014, 0.008, 0.01, m.ledGreen);
    interlockLed.position.set(handleX, doorH * 0.5 - 0.014, 0.024);
    pivot.add(interlockLed);

    // Door hinges on outer corner
    for (const hy of [-0.32, 0.32]) {
      const hinge = geo.makeCylinder(0.011, 0.011, 0.046, 10, m.brushedSteel);
      hinge.position.set(0, hy, 0.01);
      pivot.add(hinge);
    }

    pivot.traverse((c) => {
      if (c.isMesh) {
        c.userData.cutawayShell = true;
        c.userData.cutawayOpacity = 0.12;
      }
    });

    return pivot;
  }

  const leftDoorPivot = buildPanoramicDoor(-1);
  const rightDoorPivot = buildPanoramicDoor(1);
  group.add(leftDoorPivot);
  group.add(rightDoorPivot);

  // --- 6. Overhead FFU (Fan Filter Unit) Cleanroom Hood & Crown Fascia (Y: 1.72..1.95) ---
  // Grouped separately so it lifts smoothly upward in Cutaway mode!
  const ffuHoodGroup = new THREE.Group();
  ffuHoodGroup.name = 'sq340-ffu-hood';
  ffuHoodGroup.position.set(0, 0, 0);

  // Main upper crown housing (cleanroom white)
  const crownBody = geo.makeRoundedBox(2.10, 0.21, 1.45, 0.018, 3, m.enamelWhite, 'sq340-crown-body');
  crownBody.position.set(0, 1.835, 0);
  ffuHoodGroup.add(crownBody);

  // Dark slate top bezel frame
  const crownTopRim = geo.makeRoundedBox(2.04, 0.026, 1.39, 0.01, 2, m.frameDark, 'sq340-crown-rim');
  crownTopRim.position.set(0, 1.94, 0);
  ffuHoodGroup.add(crownTopRim);

  // ULPA FFU Fan Filter Unit Intake Plenum & Dual Fan Shrouds on top
  for (const fx of [-0.46, 0.46]) {
    const ffuPlenum = geo.makeRoundedBox(0.76, 0.046, 0.88, 0.01, 2, m.anodizedSilver, `sq340-ffu-plenum-${fx}`);
    ffuPlenum.position.set(fx, 1.958, -0.04);
    ffuHoodGroup.add(ffuPlenum);

    const fanShroud = geo.makeCylinder(0.24, 0.26, 0.036, 24, m.frameDark, `sq340-ffu-fan-${fx}`);
    fanShroud.position.set(fx, 1.985, -0.04);
    ffuHoodGroup.add(fanShroud);

    const fanHub = geo.makeCylinder(0.06, 0.06, 0.042, 16, m.brushedSteel);
    fanHub.position.set(fx, 1.986, -0.04);
    ffuHoodGroup.add(fanHub);

    // Subtle concentric ULPA grille rings
    for (const r of [0.12, 0.19]) {
      const ringGeo = new THREE.TorusGeometry(r, 0.005, 8, 28);
      const ring = new THREE.Mesh(ringGeo, m.anodizedSilver);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(fx, 2.002, -0.04);
      ffuHoodGroup.add(ring);
    }
  }

  // Interior ceiling cleanroom LED downlight panel (glows softly downward on the 6-side optics!)
  const downlightMat = registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f7ff,
      emissive: new THREE.Color(0xbceeff),
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.05,
    })
  );
  const ceilingLight = geo.makeBox(1.72, 0.014, 0.96, downlightMat, 'sq340-ceiling-led');
  ceilingLight.position.set(0, 1.728, 0);
  ceilingLight.castShadow = false;
  ffuHoodGroup.add(ceilingLight);

  // Full-width Intekplus Cyan LED Status Accent Bar across front crown
  const frontLedMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.35));
  const frontLedBar = geo.makeBox(1.98, 0.018, 0.02, frontLedMat, 'sq340-front-led-bar');
  frontLedBar.position.set(0, 1.738, 0.726);
  ffuHoodGroup.add(frontLedBar);

  // Crisp Intekplus iPIS-SQ340HX Front Nameplate
  const nameplateTex = registerTex(
    textures.createLabelTexture({
      brand: 'INTEKPLUS',
      model: 'iPIS-SQ340HX',
      subtitle: 'HEXA 6-SIDE 2D/3D AVI · DEEP LEARNING',
      bg: '#0e192b',
      accent: '#06e6ff',
      textColor: '#f8fafc',
      width: 1024,
      height: 200,
    })
  );
  const nameplateMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: nameplateTex,
      roughness: 0.26,
      metalness: 0.18,
    })
  );
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.17), nameplateMat);
  nameplate.name = 'sq340-nameplate';
  nameplate.position.set(0, 1.842, 0.728);
  ffuHoodGroup.add(nameplate);

  // Tag FFU hood as cutawayShell so it fades translucent & lifts in Cutaway mode
  ffuHoodGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData.cutawayShell = true;
      c.userData.cutawayOpacity = 0.14;
    }
  });
  group.add(ffuHoodGroup);

  let animTime = 0;

  function update(simState, dt, cutawayBlend = 0) {
    animTime += dt;
    const playing = simState?.playing !== false;
    const showOptics = simState?.avi?.showOptics !== false;

    // Smoothly swing panoramic doors slightly open and lift FFU hood in cutaway mode
    const doorAngle = cutawayBlend * 0.44; // ~25 deg outward swing
    leftDoorPivot.rotation.y = -doorAngle;
    rightDoorPivot.rotation.y = doorAngle;
    ffuHoodGroup.position.y = cutawayBlend * 0.15;

    // Subtle breathing pulse on front Intekplus cyan LED bar
    if (playing) {
      frontLedMat.color.setHex(showOptics ? 0x06e6ff : 0x38bdf8);
      frontLedMat.emissive.setHex(showOptics ? 0x06e6ff : 0x38bdf8);
      frontLedMat.emissiveIntensity = 1.2 + 0.32 * Math.sin(animTime * 3.2);
    } else {
      frontLedMat.color.setHex(0xf59e0b);
      frontLedMat.emissive.setHex(0xf59e0b);
      frontLedMat.emissiveIntensity = 0.85;
    }
  }

  return { group, update };
}

/**
 * Builds `sq340-vision-hmi`:
 * 1. Integrated Deep Learning AI Vision GPU Server Rack tucked cleanly beneath the granite bench.
 * 2. Articulated Swing-Arm Operator Vision HMI with live 6-side camera overlay CanvasTexture + EMO console.
 * 3. 4-Tier Cleanroom Status Signal Tower mounted atop the front-right crown corner.
 */
export function buildVisionHMIModule(ctx) {
  const { materials: m, geo, textures, disposables } = ctx;
  const group = new THREE.Group();
  group.name = 'sq340-vision-hmi';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };
  const registerTex = (tex) => {
    disposables.textures.push(tex);
    return tex;
  };

  // --- 1. Integrated Deep Learning AI Vision GPU Server Rack (Y: 0.14..0.68, X: -0.36..+0.36) ---
  const rackGroup = new THREE.Group();
  rackGroup.name = 'sq340-ai-gpu-rack';
  rackGroup.position.set(0.0, 0.41, 0.34);

  // Outer 19-inch rack enclosure
  const rackFrame = geo.makeRoundedBox(0.72, 0.56, 0.68, 0.012, 2, m.frameDark, 'sq340-rack-housing');
  rackGroup.add(rackFrame);

  // Brushed aluminum vertical rack rails on front face
  for (const rx of [-0.33, 0.33]) {
    const rail = geo.makeBox(0.022, 0.52, 0.018, m.anodizedSilver);
    rail.position.set(rx, 0, 0.342);
    rackGroup.add(rail);
  }

  // 3 Stacked High-Performance Vision Compute Blades (GPU Node 1, GPU Node 2, CoaXPress Frame Grabber)
  const bladeConfigs = [
    { y: 0.16, h: 0.15, label: 'INTEKPLUS AI-DL GPU NODE 01 · RTX CLUSTER', accent: '#06e6ff' },
    { y: -0.01, h: 0.15, label: 'INTEKPLUS AI-DL GPU NODE 02 · HEXA INFERENCE', accent: '#22d3ee' },
    { y: -0.17, h: 0.13, label: 'COAXPRESS 6-CH GRABBER & STROBE SYNC', accent: '#38bdf8' },
  ];

  const aiLedMats = [];
  bladeConfigs.forEach((cfg, idx) => {
    const blade = geo.makeRoundedBox(0.62, cfg.h, 0.032, 0.005, 2, m.darkMetal, `sq340-gpu-blade-${idx}`);
    blade.position.set(0, cfg.y, 0.345);
    rackGroup.add(blade);

    // Label strip
    const bTex = registerTex(
      textures.createLabelTexture({
        brand: cfg.label,
        bg: '#0c1524',
        accent: cfg.accent,
        width: 512,
        height: 64,
      })
    );
    const bMat = registerMat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.3, metalness: 0.2 }));
    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.044), bMat);
    labelPlane.position.set(-0.04, cfg.y + cfg.h * 0.22, 0.363);
    rackGroup.add(labelPlane);

    // Front cooling intake mesh bars
    for (let v = 0; v < 8; v++) {
      const fin = geo.makeBox(0.012, cfg.h * 0.38, 0.01, m.frameMid);
      fin.position.set(-0.24 + v * 0.045, cfg.y - cfg.h * 0.2, 0.36);
      rackGroup.add(fin);
    }

    // Rack pull handles
    for (const hx of [-0.295, 0.295]) {
      const pull = geo.makeCylinder(0.005, 0.005, cfg.h * 0.62, 8, m.brushedSteel);
      pull.position.set(hx, cfg.y, 0.372);
      rackGroup.add(pull);
    }

    // Animated neural compute activity LEDs on right side of each blade
    for (let l = 0; l < 4; l++) {
      const hex = l === 0 ? 0x22c55e : l === 1 ? 0x06e6ff : l === 2 ? 0x38bdf8 : 0x22d3ee;
      const lMat = registerMat(textures.createLedMaterial(hex, 1.3));
      const led = geo.makeBox(0.014, 0.012, 0.012, lMat);
      led.position.set(0.16 + l * 0.028, cfg.y - cfg.h * 0.2, 0.363);
      rackGroup.add(led);
      aiLedMats.push({ mat: lMat, phase: idx * 2.1 + l * 1.3 });
    }
  });

  // Glowing AI-Deep Learning vertical edge accent bars flanking the server bay
  const aiAccentMeshes = [];
  for (const ax of [-0.355, 0.355]) {
    const stripMat = registerMat(textures.createLedMaterial(0x06e6ff, 1.4));
    const strip = geo.makeBox(0.012, 0.50, 0.014, stripMat);
    strip.position.set(ax, 0, 0.352);
    rackGroup.add(strip);
    aiAccentMeshes.push(strip);
  }

  // High-speed CoaXPress optical fiber bundle routing from rear of GPU rack up to granite bench
  const cpxTube1 = geo.makePipe(
    [
      [-0.22, 0.22, -0.30],
      [-0.26, 0.32, -0.44],
      [-0.25, 0.44, -0.46],
    ],
    0.013,
    m.accentTeal,
    16,
    'sq340-coaxpress-bundle-1'
  );
  rackGroup.add(cpxTube1);

  const cpxTube2 = geo.makePipe(
    [
      [0.18, 0.22, -0.30],
      [0.24, 0.32, -0.44],
      [0.24, 0.44, -0.46],
    ],
    0.013,
    m.pcbBlue,
    16,
    'sq340-coaxpress-bundle-2'
  );
  rackGroup.add(cpxTube2);

  group.add(rackGroup);

  // --- 2. Articulated Swing-Arm Operator Vision HMI (Right Front Column) ---
  const hmiArmRoot = new THREE.Group();
  hmiArmRoot.name = 'sq340-swing-arm-hmi';
  hmiArmRoot.position.set(1.04, 1.34, 0.69);

  // Column mounting bracket
  const mountBracket = geo.makeRoundedBox(0.055, 0.14, 0.075, 0.008, 2, m.frameDark);
  hmiArmRoot.add(mountBracket);

  // Primary swing arm tube extending outward +X and slightly +Z
  const armJoint1 = geo.makePipe(
    [
      [0.02, 0.0, 0.0],
      [0.14, 0.0, 0.06],
      [0.22, -0.02, 0.14],
    ],
    0.018,
    m.anodizedSilver,
    16,
    'sq340-hmi-arm'
  );
  hmiArmRoot.add(armJoint1);

  // Monitor & operator keyboard head angled naturally toward front-right operator
  const hmiHead = new THREE.Group();
  hmiHead.position.set(0.24, -0.02, 0.16);
  hmiHead.rotation.y = -0.34;
  hmiArmRoot.add(hmiHead);

  // Slim industrial widescreen monitor housing (21.5" cleanroom touch HMI)
  const bezel = geo.makeRoundedBox(0.48, 0.33, 0.032, 0.012, 2, m.frameDark, 'sq340-hmi-bezel');
  hmiHead.add(bezel);

  // Cyan top edge indicator bar on HMI
  const hmiTopLed = geo.makeBox(0.42, 0.009, 0.012, m.ledBlue);
  hmiTopLed.position.set(0, 0.165, 0.012);
  hmiHead.add(hmiTopLed);

  // Live updating 6-side AVI Vision HMI CanvasTexture
  const hmiTex = registerTex(
    textures.createHMITexture({
      title: 'iPIS-SQ340HX VISION HMI',
      subtitle: 'HEXA 6-SIDE · AI DEEP LEARNING ACTIVE',
      accent: '#22d3ee',
      mode: 'avi',
      uph: 20500,
      yieldPct: 98.8,
      phase: 'AUTO RUN',
    })
  );
  const screenMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: hmiTex,
      emissiveMap: hmiTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.06,
    })
  );
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.29), screenMat);
  screenPlane.name = 'sq340-hmi-screen';
  screenPlane.position.set(0, 0, 0.018);
  hmiHead.add(screenPlane);

  // Compact stainless keyboard / operator push-button shelf below HMI
  const kbBracket = geo.makeBox(0.04, 0.12, 0.024, m.anodizedSilver);
  kbBracket.position.set(0, -0.20, -0.01);
  hmiHead.add(kbBracket);

  const kbShelf = geo.makeRoundedBox(0.44, 0.024, 0.17, 0.006, 2, m.enamelWhite, 'sq340-hmi-keyboard-shelf');
  kbShelf.position.set(0, -0.25, 0.065);
  kbShelf.rotation.x = 0.18;
  hmiHead.add(kbShelf);

  // Cleanroom sealed membrane keyboard pad
  const kbPad = geo.makeBox(0.28, 0.008, 0.11, m.frameDark);
  kbPad.position.set(-0.05, -0.236, 0.065);
  kbPad.rotation.x = 0.18;
  hmiHead.add(kbPad);

  // Physical E-Stop Mushroom Button (yellow collar + red cap) & Start/Reset buttons on right side of shelf
  const emoCollar = geo.makeCylinder(0.022, 0.024, 0.014, 14, m.safetyYellow, 'sq340-emo-collar');
  emoCollar.position.set(0.16, -0.232, 0.068);
  hmiHead.add(emoCollar);

  const emoCap = geo.makeCylinder(0.018, 0.014, 0.018, 16, m.accentCrimson, 'sq340-emo-button');
  emoCap.position.set(0.16, -0.218, 0.068);
  hmiHead.add(emoCap);

  // Start / Stop illuminated buttons
  const startBtn = geo.makeCylinder(0.009, 0.009, 0.012, 12, m.ledGreen);
  startBtn.position.set(0.115, -0.232, 0.095);
  hmiHead.add(startBtn);

  const pauseBtn = geo.makeCylinder(0.009, 0.009, 0.012, 12, m.ledAmber);
  pauseBtn.position.set(0.115, -0.232, 0.052);
  hmiHead.add(pauseBtn);

  group.add(hmiArmRoot);

  // --- 3. 4-Tier Cleanroom Status Signal Tower (Top Right Roof Corner) ---
  const statusTower = geo.createStatusTower(m);
  statusTower.group.position.set(0.92, 1.95, 0.56);
  group.add(statusTower.group);

  let animTime = 0;
  let lastHmiRefresh = -1;

  function update(simState, dt) {
    animTime += dt;
    const playing = simState?.playing !== false;
    const avi = simState?.avi || {};
    const aiOn = avi.deepLearningAi !== false;

    // Update GPU server LEDs to reflect real-time AI inference activity
    const aiSpeed = playing ? (aiOn ? 10.0 : 2.0) : 1.0;
    const accentIntensity = aiOn ? 1.2 + 0.45 * Math.sin(animTime * 4.0) : 0.18;
    for (const strip of aiAccentMeshes) {
      if (strip.material && 'emissiveIntensity' in strip.material) {
        strip.material.emissiveIntensity = accentIntensity;
      }
    }
    for (let i = 0; i < aiLedMats.length; i++) {
      const item = aiLedMats[i];
      if (!aiOn) {
        item.mat.emissiveIntensity = 0.15;
      } else {
        const blink = 0.4 + 0.6 * Math.abs(Math.sin(animTime * aiSpeed + item.phase));
        item.mat.emissiveIntensity = playing ? 0.5 + blink * 1.4 : 0.4;
      }
    }

    // Update 4-tier status tower
    if (!playing) {
      statusTower.setLights({
        red: 0.1,
        amber: 1.5 + 0.5 * Math.sin(animTime * 6.0),
        green: 0.15,
        blue: 0.2,
      });
    } else {
      const highDefect = (avi.defectRatePct ?? 1.2) >= 3.5;
      statusTower.setLights({
        red: highDefect ? 0.65 + 0.5 * Math.sin(animTime * 8.0) : 0.1,
        amber: highDefect ? 0.85 : 0.15,
        green: 1.65 + 0.3 * Math.sin(animTime * 3.5),
        blue: aiOn ? 1.35 : 0.25,
      });
    }

    // Refresh HMI live canvas at ~4Hz to stay crisp and lightweight
    if (animTime - lastHmiRefresh >= 0.25) {
      lastHmiRefresh = animTime;
      const pkgLabel = String(avi.packageType || 'bga-lff').toUpperCase();
      hmiTex.update({
        title: 'iPIS-SQ340HX VISION HMI',
        subtitle: `PKG: ${pkgLabel} · AI-DL: ${aiOn ? 'ON' : 'OFF'} · DEFECT: ${(avi.defectRatePct ?? 1.2).toFixed(1)}%`,
        uph: avi.liveUph ?? avi.uphTarget ?? 20500,
        yieldPct: avi.yieldPct ?? 98.8,
        phase: playing ? 'AUTO RUN' : 'PAUSED',
      });
    }
  }

  return { group, update };
}
