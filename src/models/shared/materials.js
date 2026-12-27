import * as THREE from 'three';

/**
 * Shared Cleanroom PBR Material Library & Procedural Canvas Texture Generators
 * for the Semiconductor Backend Test & 6-Side AVI 3D Simulator
 * (DI DM1600CH, DI DM1900N, Intekplus iPIS-SQ340HX, Linked Final Test Handler).
 */

export const PALETTE = Object.freeze({
  enamelWhite: 0xeef2f7,
  frameDark: 0x1e2633,
  frameMid: 0x3b4759,
  anodizedSilver: 0xc2ccd8,
  brushedSteel: 0xb6c2cf,
  darkMetal: 0x262e3a,
  copperBus: 0xc8743a,
  pcbGreen: 0x115e3b,
  pcbBlue: 0x13477c,
  siliconDark: 0x161a22,
  solderSilver: 0xdce4ee,
  glassClear: 0xd9ecff,
  glassTinted: 0x1d3147,
  thermalGlowHot: 0xff5a1f,
  thermalGlowCold: 0x22d3ee,
  laserCyan: 0x06e6ff,
  ledGreen: 0x22c55e,
  ledAmber: 0xf59e0b,
  ledRed: 0xef4444,
  ledBlue: 0x38bdf8,
  rubberDark: 0x181c22,
  trayBlack: 0x1c2129,
  safetyYellow: 0xfacc15,

  // Extra industrial accents
  accentNavy: 0x0f3b6e,
  accentTeal: 0x0d9488,
  accentCrimson: 0xb91c1c,
  graniteDark: 0x252932,
  goldPad: 0xe2be5a,
  chamberInterior: 0x8d99a8,
  ledOff: 0x334155,
});

const _cCryo = new THREE.Color(0x0ea5e9);
const _cCold = new THREE.Color(0x38bdf8);
const _cAmbient = new THREE.Color(0xcbd5e1);
const _cWarm = new THREE.Color(0xf59e0b);
const _cHot = new THREE.Color(0xef4444);

/**
 * Maps temperature (-40°C .. +160°C) to a crisp engineering thermal color.
 */
export function getThermalColor(tempC, outColor = new THREE.Color()) {
  const t = THREE.MathUtils.clamp(Number(tempC) || 25, -40, 160);
  if (t <= 0) {
    return outColor.copy(_cCryo).lerp(_cCold, (t + 40) / 40);
  }
  if (t <= 25) {
    return outColor.copy(_cCold).lerp(_cAmbient, t / 25);
  }
  if (t <= 95) {
    return outColor.copy(_cAmbient).lerp(_cWarm, (t - 25) / 70);
  }
  return outColor.copy(_cWarm).lerp(_cHot, (t - 95) / 65);
}

/**
 * Creates a standalone emissive LED MeshStandardMaterial.
 */
export function createLedMaterial(hexColor, emissiveIntensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color: hexColor,
    emissive: new THREE.Color(hexColor),
    emissiveIntensity,
    metalness: 0.1,
    roughness: 0.22,
  });
}

/**
 * Generates an industrial equipment nameplate / badge CanvasTexture.
 * Supports either an options object `{ brand, model, subtitle, bg, accent, textColor, width, height }`
 * or positional `(title, subtitle, accentHex)`.
 * @returns {THREE.CanvasTexture}
 */
export function createLabelTexture(optionsOrTitle = {}, subtitleArg = '', accentArg = '#38bdf8') {
  const opts =
    typeof optionsOrTitle === 'string'
      ? { brand: optionsOrTitle, model: '', subtitle: subtitleArg, accent: accentArg }
      : optionsOrTitle || {};

  const width = opts.width || 1024;
  const height = opts.height || 220;
  const brand = opts.brand || opts.title || 'SEMICONDUCTOR SYSTEM';
  const model = opts.model || '';
  const subtitle = opts.subtitle || '';
  const accent = opts.accent || '#38bdf8';
  const bg = opts.bg || '#111a2b';
  const textColor = opts.textColor || '#f8fafc';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Metallic panel gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#09101d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle industrial border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  const padL = Math.round(width * 0.042);
  const padR = Math.round(width * 0.032);
  const usableW = Math.max(80, width - padL - padR);

  // Accent bar bottom + left stripe
  const barH = Math.max(10, Math.round(height * 0.08));
  const stripeW = Math.max(10, Math.round(width * 0.016));
  ctx.fillStyle = accent;
  ctx.fillRect(0, height - barH, width, barH);
  ctx.fillRect(0, 0, stripeW, height);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  if (model) {
    // Two-column industrial nameplate layout: Left (brand + model) | Divider | Right (subtitle)
    const brandFontPx = Math.round(height * 0.175);
    const modelFontPx = Math.round(height * 0.32);
    const subFontPx = Math.round(height * 0.145);

    const leftMaxW = subtitle ? Math.round(usableW * 0.46) : usableW;

    ctx.font = `800 ${brandFontPx}px "Segoe UI", Arial, sans-serif`;
    const brandW = Math.min(leftMaxW, ctx.measureText(brand).width);
    ctx.fillStyle = accent;
    ctx.fillText(brand, padL, height * 0.27, leftMaxW);

    ctx.font = `800 ${modelFontPx}px "Segoe UI", Arial, sans-serif`;
    const modelW = Math.min(leftMaxW, ctx.measureText(model).width);
    ctx.fillStyle = textColor;
    ctx.fillText(model, padL, height * 0.64, leftMaxW);

    if (subtitle) {
      const divX = Math.min(padL + leftMaxW + 18, padL + Math.max(brandW, modelW) + 26);
      const subX = divX + 22;
      const subMaxW = Math.max(120, width - padR - subX);

      // Subtle vertical separator
      ctx.fillStyle = 'rgba(148, 163, 184, 0.38)';
      ctx.fillRect(divX, Math.round(height * 0.16), 3, Math.round(height * 0.64));

      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 ${subFontPx}px "Consolas", "Malgun Gothic", monospace`;

      // Wrap long subtitles neatly across 2 lines on middot / pipe separators
      const rawW = ctx.measureText(subtitle).width;
      if (rawW > subMaxW && (subtitle.includes('·') || subtitle.includes('|'))) {
        const sep = subtitle.includes('·') ? '·' : '|';
        const parts = subtitle.split(sep).map((s) => s.trim()).filter(Boolean);
        const mid = Math.ceil(parts.length / 2);
        const line1 = parts.slice(0, mid).join(` ${sep} `);
        const line2 = parts.slice(mid).join(` ${sep} `);
        ctx.fillText(line1, subX, height * 0.36, subMaxW);
        if (line2) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(line2, subX, height * 0.62, subMaxW);
        }
      } else {
        ctx.fillText(subtitle, subX, height * 0.48, subMaxW);
      }
    }
  } else {
    // Single-header plaque (e.g. stage floor plaques) — strictly clamped to usableW
    const titleFontPx = Math.round(height * (subtitle ? 0.25 : 0.30));
    const subFontPx = Math.round(height * 0.165);

    ctx.fillStyle = textColor;
    ctx.font = `800 ${titleFontPx}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(brand, padL, subtitle ? height * 0.34 : height * 0.47, usableW);

    if (subtitle) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 ${subFontPx}px "Consolas", "Malgun Gothic", monospace`;
      ctx.fillText(subtitle, padL, height * 0.69, usableW);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates an industrial Cleanroom HMI Monitor CanvasTexture with a live `.update(data)` method.
 * Works directly as a `THREE.CanvasTexture` for `MeshStandardMaterial({ map })`.
 * @returns {THREE.CanvasTexture}
 */
export function createHMITexture(options = {}) {
  const width = options.width || 640;
  const height = options.height || 420;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const baseConfig = {
    title: options.title || 'CLEANROOM HMI',
    subtitle: options.subtitle || 'SYSTEM ONLINE',
    accent: options.accent || '#38bdf8',
    mode: options.mode || 'burnin', // 'burnin' | 'avi' | 'handler'
    tempC: options.tempC ?? 125,
    uph: options.uph ?? 20000,
    phase: options.phase || 'RUN',
    yieldPct: options.yieldPct ?? 99.1,
    slotsActive: options.slotsActive ?? 32,
  };

  function draw(patch = {}) {
    const cfg = { ...baseConfig, ...patch };
    ctx.fillStyle = '#07101f';
    ctx.fillRect(0, 0, width, height);

    // Header bar
    ctx.fillStyle = cfg.accent;
    ctx.fillRect(0, 0, width, 54);
    ctx.fillStyle = '#04101d';
    ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.title, 20, 28);

    ctx.fillStyle = 'rgba(4, 16, 29, 0.85)';
    ctx.beginPath();
    ctx.roundRect(width - 154, 11, 136, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.font = '800 15px "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(cfg.phase).slice(0, 10), width - 86, 28);
    ctx.textAlign = 'left';

    // Subtitle strip
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px "Consolas", monospace';
    ctx.fillText(cfg.subtitle, 20, 74);

    // KPI Cards
    const drawCard = (x, y, w, h, label, value, color) => {
      ctx.fillStyle = '#0f1c31';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px "Consolas", monospace';
      ctx.fillText(label, x + 12, y + 22);
      ctx.fillStyle = color;
      ctx.font = '800 28px "Consolas", monospace';
      ctx.fillText(value, x + 12, y + 58);
    };

    if (cfg.mode === 'avi') {
      drawCard(18, 92, 194, 80, 'LIVE UPH', `${Math.round(cfg.uph).toLocaleString()}`, '#22d3ee');
      drawCard(224, 92, 194, 80, '6-SIDE COVERAGE', '100% HEXA', '#38bdf8');
      drawCard(430, 92, 192, 80, 'YIELD', `${Number(cfg.yieldPct).toFixed(1)}%`, '#22c55e');

      // 6-side inspection camera tiles
      const sides = ['TOP 3D', 'BOTTOM BALL', 'SIDE-N', 'SIDE-S', 'SIDE-E', 'SIDE-W'];
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const bx = 18 + col * 206;
        const by = 188 + row * 108;
        ctx.fillStyle = '#0b1628';
        ctx.fillRect(bx, by, 194, 98);
        ctx.strokeStyle = i === 0 || i === 1 ? '#22d3ee' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, 194, 98);

        // Simulated BGA/package inspection reticle
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.strokeRect(bx + 54, by + 26, 86, 52);
        ctx.fillStyle = i === 1 ? '#e2e8f0' : '#1e293b';
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 5; c++) {
            ctx.beginPath();
            ctx.arc(bx + 66 + c * 15, by + 36 + r * 15, i === 1 ? 3.2 : 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 12px "Consolas", monospace';
        ctx.fillText(sides[i], bx + 8, by + 16);
        ctx.fillStyle = '#22c55e';
        ctx.fillText('OK', bx + 166, by + 16);
      }
    } else {
      const tempColor = cfg.tempC < 10 ? '#38bdf8' : cfg.tempC > 60 ? '#fb923c' : '#e2e8f0';
      drawCard(18, 92, 194, 80, 'CHAMBER TEMP', `${cfg.tempC > 0 ? '+' : ''}${Number(cfg.tempC).toFixed(1)}°C`, tempColor);
      drawCard(224, 92, 194, 80, 'ACTIVE SLOTS', `${cfg.slotsActive} BIB`, cfg.accent);
      drawCard(430, 92, 192, 80, 'PASS YIELD', `${Number(cfg.yieldPct).toFixed(1)}%`, '#22c55e');

      // BIB Slot Status Matrix
      ctx.fillStyle = '#0c182c';
      ctx.fillRect(18, 188, 604, 212);
      ctx.strokeStyle = '#1e3a5f';
      ctx.strokeRect(18, 188, 604, 212);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 13px "Consolas", monospace';
      ctx.fillText('REAL-TIME DUT SOCKET BURN-IN MATRIX (PASS / STRESS / FAIL)', 30, 210);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 24; c++) {
          const hash = (r * 29 + c * 17 + Math.round(cfg.tempC)) % 100;
          ctx.fillStyle = hash < 2 ? '#ef4444' : hash < 6 ? '#f59e0b' : '#22c55e';
          ctx.fillRect(30 + c * 24, 228 + r * 20, 18, 14);
        }
      }
    }

    tex.needsUpdate = true;
  }

  draw();
  tex.update = draw;
  tex.userData.update = draw;
  return tex;
}

/**
 * Generates a high-detail Burn-In Board (BIB) PCB + Socket Array CanvasTexture.
 * @returns {THREE.CanvasTexture}
 */
export function createBIBTexture(options = {}) {
  const rows = options.rows || 8;
  const cols = options.cols || 16;
  const variant = options.variant || 'dram'; // 'dram' | 'nand'
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // High-Tg polyimide / green or blue PCB substrate
  ctx.fillStyle = variant === 'nand' ? '#0e3c6b' : '#0c4f31';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle copper routing traces
  ctx.strokeStyle = variant === 'nand' ? 'rgba(56, 189, 248, 0.22)' : 'rgba(230, 194, 90, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 20; i < 492; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 16);
    ctx.lineTo(i, 468);
    ctx.stroke();
  }

  // Gold edge-connector fingers along rear edge
  ctx.fillStyle = '#e6c25a';
  for (let x = 24; x < 488; x += 8) {
    ctx.fillRect(x, 474, 5, 32);
  }

  // Socket & DUT array
  const padX = 28;
  const padY = 26;
  const usableW = 512 - padX * 2;
  const usableH = 430 - padY;
  const cellW = usableW / cols;
  const cellH = usableH / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx = padX + c * cellW + 2;
      const sy = padY + r * cellH + 3;
      const sw = Math.max(6, cellW - 4);
      const sh = Math.max(8, cellH - 6);

      // Black high-temp PPS burn-in socket body
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, sy, sw, sh);

      // Silicon IC package center
      ctx.fillStyle = '#0f131a';
      ctx.fillRect(sx + sw * 0.18, sy + sh * 0.2, sw * 0.64, sh * 0.6);

      // Pin-1 fiducial dot
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx + sw * 0.22, sy + sh * 0.24, 2.5, 2.5);
    }
  }

  // Silkscreen ID
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.font = '700 13px "Consolas", monospace';
  ctx.fillText(variant === 'nand' ? 'DI-MFT HIGH-SPEED NAND/UFS BIB REV.4' : 'DI-MBT HIGH-DENSITY DRAM BIB 128-DUT', 28, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a bottom/top BGA Semiconductor Package + Solder Ball Grid CanvasTexture.
 * @returns {THREE.CanvasTexture}
 */
export function createBGATexture(options = {}) {
  const ballsPerSide = options.ballsPerSide || 12;
  const variant = options.variant || 'bottom'; // 'bottom' | 'top'
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (variant === 'top') {
    ctx.fillStyle = '#151921';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 244);

    // Pin-1 laser mark
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(36, 36, 9, 0, Math.PI * 2);
    ctx.fill();

    // Laser marking text
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '700 22px "Consolas", monospace';
    ctx.fillText('LPDDR5X', 52, 118);
    ctx.font = '600 16px "Consolas", monospace';
    ctx.fillText('2448  K3KL', 52, 152);
    ctx.fillText('6S-AVI OK', 52, 182);
  } else {
    // Green BGA substrate with bright metallic solder ball matrix
    ctx.fillStyle = '#0d4c31';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#1e7a52';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 248);

    const margin = 20;
    const step = (256 - margin * 2) / (ballsPerSide - 1);
    const radius = Math.max(3, step * 0.34);

    for (let r = 0; r < ballsPerSide; r++) {
      for (let c = 0; c < ballsPerSide; c++) {
        // Leave subtle central thermal/routing gap like real DRAM BGA
        if (r > 3 && r < ballsPerSide - 4 && c > 3 && c < ballsPerSide - 4 && (r + c) % 2 === 0) {
          continue;
        }
        const cx = margin + c * step;
        const cy = margin + r * step;
        const g = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, 0.5, cx, cy, radius);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#cbd5e1');
        g.addColorStop(1, '#64748b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates an interactive Thermal Distribution Map CanvasTexture with `.update(tempC, zones)`.
 * @returns {THREE.CanvasTexture}
 */
export function createThermalMapTexture(options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw(tempC = options.tempC ?? 125, zones = options.zones || null) {
    const zoneList = Array.isArray(zones) && zones.length > 0 ? zones : [tempC, tempC + 0.3, tempC - 0.2, tempC + 0.1];
    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, 512, 256);

    const w = 512 / zoneList.length;
    const tmp = new THREE.Color();
    zoneList.forEach((zt, idx) => {
      getThermalColor(zt, tmp);
      const hex = `#${tmp.getHexString()}`;
      const g = ctx.createLinearGradient(idx * w, 0, idx * w, 256);
      g.addColorStop(0, hex);
      g.addColorStop(0.5, hex);
      g.addColorStop(1, '#0b1426');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(idx * w + 4, 16, w - 8, 224);
      ctx.globalAlpha = 1.0;

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(idx * w + 4, 16, w - 8, 224);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Z${idx + 1}`, idx * w + w * 0.5, 92);
      ctx.font = '800 26px "Consolas", monospace';
      ctx.fillText(`${zt > 0 ? '+' : ''}${Number(zt).toFixed(1)}°C`, idx * w + w * 0.5, 148);
    });
    ctx.textAlign = 'left';
    tex.needsUpdate = true;
  }

  draw();
  tex.update = draw;
  tex.userData.update = draw;
  return tex;
}

/**
 * Instantiates the full cleanroom PBR material catalog shared across all 3D models.
 */
export function createSharedMaterials(overrides = {}) {
  const c = { ...PALETTE, ...overrides };

  const materials = {
    enamelWhite: new THREE.MeshStandardMaterial({
      color: c.enamelWhite,
      metalness: 0.14,
      roughness: 0.30,
    }),
    frameDark: new THREE.MeshStandardMaterial({
      color: c.frameDark,
      metalness: 0.45,
      roughness: 0.42,
    }),
    frameMid: new THREE.MeshStandardMaterial({
      color: c.frameMid,
      metalness: 0.38,
      roughness: 0.40,
    }),
    anodizedSilver: new THREE.MeshStandardMaterial({
      color: c.anodizedSilver,
      metalness: 0.78,
      roughness: 0.28,
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      color: c.brushedSteel,
      metalness: 0.86,
      roughness: 0.24,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: c.darkMetal,
      metalness: 0.68,
      roughness: 0.36,
    }),
    copperBus: new THREE.MeshStandardMaterial({
      color: c.copperBus,
      metalness: 0.90,
      roughness: 0.22,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: c.pcbGreen,
      metalness: 0.18,
      roughness: 0.42,
    }),
    pcbBlue: new THREE.MeshStandardMaterial({
      color: c.pcbBlue,
      metalness: 0.20,
      roughness: 0.40,
    }),
    siliconDark: new THREE.MeshStandardMaterial({
      color: c.siliconDark,
      metalness: 0.26,
      roughness: 0.34,
    }),
    solderSilver: new THREE.MeshStandardMaterial({
      color: c.solderSilver,
      metalness: 0.92,
      roughness: 0.16,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: c.glassClear,
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.72,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      ior: 1.48,
    }),
    glassTinted: new THREE.MeshPhysicalMaterial({
      color: c.glassTinted,
      metalness: 0.08,
      roughness: 0.10,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    thermalGlowHot: new THREE.MeshStandardMaterial({
      color: c.thermalGlowHot,
      emissive: new THREE.Color(c.thermalGlowHot),
      emissiveIntensity: 1.35,
      metalness: 0.12,
      roughness: 0.30,
    }),
    thermalGlowCold: new THREE.MeshStandardMaterial({
      color: c.thermalGlowCold,
      emissive: new THREE.Color(c.thermalGlowCold),
      emissiveIntensity: 1.25,
      metalness: 0.12,
      roughness: 0.28,
    }),
    laserCyan: new THREE.MeshBasicMaterial({
      color: c.laserCyan,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    ledGreen: createLedMaterial(c.ledGreen, 1.5),
    ledAmber: createLedMaterial(c.ledAmber, 1.5),
    ledRed: createLedMaterial(c.ledRed, 1.5),
    ledBlue: createLedMaterial(c.ledBlue, 1.5),
    rubberDark: new THREE.MeshStandardMaterial({
      color: c.rubberDark,
      metalness: 0.05,
      roughness: 0.85,
    }),
    trayBlack: new THREE.MeshStandardMaterial({
      color: c.trayBlack,
      metalness: 0.14,
      roughness: 0.62,
    }),
    safetyYellow: new THREE.MeshStandardMaterial({
      color: c.safetyYellow,
      metalness: 0.16,
      roughness: 0.36,
    }),

    // Extra cleanroom industrial materials
    accentNavy: new THREE.MeshStandardMaterial({
      color: c.accentNavy,
      metalness: 0.28,
      roughness: 0.30,
    }),
    accentTeal: new THREE.MeshStandardMaterial({
      color: c.accentTeal,
      metalness: 0.30,
      roughness: 0.28,
    }),
    accentCrimson: new THREE.MeshStandardMaterial({
      color: c.accentCrimson,
      metalness: 0.24,
      roughness: 0.28,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      color: c.graniteDark,
      metalness: 0.18,
      roughness: 0.54,
    }),
    goldPad: new THREE.MeshStandardMaterial({
      color: c.goldPad,
      metalness: 0.92,
      roughness: 0.18,
    }),
    chamberInterior: new THREE.MeshStandardMaterial({
      color: c.chamberInterior,
      metalness: 0.62,
      roughness: 0.34,
    }),
    ledOff: new THREE.MeshStandardMaterial({
      color: c.ledOff,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      metalness: 0.15,
      roughness: 0.45,
    }),
  };

  materials.dispose = () => {
    for (const val of Object.values(materials)) {
      if (val && typeof val.dispose === 'function' && val !== materials.dispose) {
        val.dispose();
      }
    }
  };

  return materials;
}
