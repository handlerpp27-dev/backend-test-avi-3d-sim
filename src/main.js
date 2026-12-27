import { SceneManager } from './scene/SceneManager.js';
import * as materialModule from './models/shared/materials.js';
import * as geometryUtils from './models/shared/geometryUtils.js';
import {
  EQUIPMENT_SPECS,
  BURN_IN_PROFILES,
  AVI_PACKAGE_TYPES,
  AVI_DEFECT_CLASSES,
  LINE_STAGES,
  LINE_CAMERA_PRESETS,
  EQUIPMENT_COMPARISON_TABLE,
  INTEGRATION_FEASIBILITY_DATA,
  ALLINONE_ARCH_MODES,
  ALLINONE_BURNIN_PRESETS,
  ALLINONE_PRODUCT_VERDICTS,
  ALLINONE_RD_ROADMAP,
  HTV_TEST_TIME_PRESETS,
  HTV_ARCHITECTURE_PILLARS,
  HTV_PATENT_CLAIMS,
  HTV_ROI_MODEL,
  getModuleMetadata,
} from './data/equipmentSpecs.js';
import { buildDM1600CH } from './models/dm1600ch/index.js';
import { buildDM1900N } from './models/dm1900n/index.js';
import { buildSQ340HX } from './models/sq340hx/index.js';
import { buildHandlerLink } from './models/handlerLink/index.js';
import { buildAllInOne } from './models/allinone/index.js';
import { buildHybridHTV } from './models/hybridhtv/index.js';
import { UIManager } from './ui/UIManager.js';

const BURN_IN_PHASES = ['LOAD', 'RAMP', 'SOAK', 'STRESS', 'COOLDOWN', 'UNLOAD'];
const HTV_SOCKET_DEFECTS = [
  '솔더볼 눌림 (Ball Indent)',
  '패키지 코너 치핑 (Corner Chip)',
  '컨택 핀 스크래치 (Pin Scratch)',
  '측면 미세 크랙 (Side Micro-Crack)',
];

/**
 * Creates the shared reactive simulation state driving Burn-In physics,
 * 6-Side AVI inspection counters, and 3-Stage Line bottleneck analytics.
 */
function createInitialSimState() {
  return {
    activeEquipment: 'dm1600ch', // 'dm1600ch' | 'dm1900n' | 'sq340hx' | 'line'
    viewMode: 'normal', // 'normal' | 'cutaway' | 'exploded'
    playing: true,
    speed: 1.0, // 0.25 .. 20.0
    selectedModuleId: null,
    selectedEquipmentId: null,
    simTimeSec: 0,

    burnIn: {
      targetTempC: 125,
      currentTempC: 118.4,
      ambientTempC: 23.0,
      profileId: 'htol-125',
      phase: 'SOAK',
      phaseProgress: 0.35,
      cycleProgress: 0.42,
      showAirflow: true,
      activeSlots: 48,
      totalSlots: 48,
      dutPerBoard: 96,
      zoneTempsC: [118.2, 118.6, 118.1, 118.7],
      powerKw: 19.2,
      passCount: 4560,
      failCount: 48,
      totalTested: 4608,
      yieldPct: 99.0,
      loaderProgress: 0.0,
    },

    avi: {
      packageType: 'bga-lff',
      showOptics: true,
      deepLearningAi: true,
      defectRatePct: 1.2,
      uphTarget: 20500,
      liveUph: 20500,
      coverageLabel: '6-Side 100%',
      goodCount: 1240,
      reworkCount: 11,
      rejectCount: 9,
      totalInspected: 1260,
      yieldPct: 98.4,
      lastDefect: '정상 (6면 PASS)',
      lastDefectCode: 'PASS',
      lastDefectSide: 'ALL 6-SIDE',
      cyclePhase: 0.0,
    },

    line: {
      activeBurnInType: 'dm1600ch',
      transferProgress: 0.0,
      burnInBatchHr: 6.0,
      burnInEffectiveUph: 768,
      handlerUph: 29000,
      aviUph: 20500,
      bottleneckStage: 'burn-in',
      burnInUnitsNeeded: 38,
      wipBufferTrays: 28,
      stageProgress: [0.42, 0.65, 0.78],
    },

    allinone: {
      // Interactive controls
      archMode: 'trinity', // 'trinity' | 'hybrid' | 'linked'
      burnInMinutes: 30, // 15 .. 720
      burnInCapacityDuts: 6144, // 1024 .. 16384
      useUniversalCarrier: true,
      useAirlockIsolation: true,
      showIsolationViz: true,
      cyclePhase: 0.0,

      // Live computed engineering feasibility outputs
      biEffectiveUph: 12288,
      handlerCapUph: 32000,
      aviCapUph: 22000,
      systemUph: 12288,
      bottleneck: 'burnin', // 'burnin' | 'avi' | 'handler'
      handlerIdlePct: 61.6,
      aviIdlePct: 44.1,
      systemOeePct: 49.5,
      footprintM2: 10.4,
      footprintSavingPct: 35.8,
      opticalDriftUm: 1.2,
      opticalDriftPass: true,
      carrierSwaps: 1,
      cotIndex: 112,
      externalBiChambersNeeded: 2,
      feasibilityScore: 62,
      verdict: '조건부 가능 (단시간 BI 특화)',
      verdictTier: 'conditional', // 'go' | 'conditional' | 'nogo'
      verdictReason: '단시간 번인(30분)으로 실효 12,288 UPH 및 광학 절연(1.2μm) 달성. 표준 양산 DRAM은 HYBRID-HTV 권장.',
    },

    hybridhtv: {
      // Interactive controls
      handlerTempC: -40, // -40 | 25 | 85 | 125 (default -40°C cryo de-condensation showcase)
      testTimeSec: 54, // 15 | 54 | 90 (512P ATE Final Test Time in seconds)
      dualLaneAvi: true, // true -> 32,000 UPH | false -> Single-Lane 20,000 UPH
      closedLoopEnabled: true,
      aviBypassMode: false, // true -> AVI PM pause, Handler diverts to 12-Tray Smart Buffer & Bypass Unloader
      airlockDryCurtain: true,
      efailRatePct: 3.5,
      retestRatePct: 2.3,
      electricalYieldPct: 94.2,
      roiLineCount: 5, // 1 .. 20 lines

      // Live dynamic state & computed metrics
      cyclePhase: 0.0,
      indexTimeSec: 3.8,
      tactTimeSec: 57.8,
      testPhase: 'DC_AC_TEST', // 'INDEX' | 'CONTACT' | 'DC_AC_TEST' | 'BIN_SORT'
      testPhaseProgress: 0.35,
      bottleneckStage: 'balanced', // 'balanced' | 'ate-test-time' | 'avi-optics'
      effectiveUph: 31890,
      handlerCapUph: 31890,
      aviCapUph: 32000,
      systemOeePct: 93.8,
      dewPointMarginC: 38.0,
      condensationRisk: 'SAFE', // 'SAFE' | 'RISK'
      opticalDriftUm: 0.65,
      bufferTrayCount: 2,
      maskedSites: [], // Array<{ siteId, tileIndex, defectType, maskedAtSec, responseSec }>
      activeFeedbackPulse: null, // { active, progress, siteId, tileIndex, defectType } | null
      lastAlertText: '[CLOSED-LOOP 대기] 512P ATE 정상 가동 (54s 표준) · -40°C 제습 에어락 정상',
      savedChipsTotal: 0,
      eFailFilteredCount: 176,
      goodSortedCount: 4748,
      binCounts: {
        bin1Pass: 4748,
        bin2Retest: 116,
        bin3OpenShort: 54,
        bin4FuncFail: 78,
        bin5IddqSpeed: 44,
        totalTested: 5040,
      },
      waveformSamples: Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? 0.82 : 0.22)),
      roiMetrics: {
        capexStandaloneKrwB: 160.0,
        capexHtvKrwB: 132.5,
        capexSavingKrwB: 27.5,
        annualSavingsKrwB: 37.5,
        threeYearNetSavingsKrwB: 140.0,
        paybackMonths: 18.4,
        floorSavedM2: 33.2,
        annualScrapSavedChips: 330000,
        capexStandaloneUsdM: 11.85,
        capexHtvUsdM: 9.81,
        threeYearNetSavingsUsdM: 10.37,
      },
    },
  };
}

/**
 * Recomputes HYBRID-HTV operating metrics (UPH, OEE, Dew-Point Condensation Margin,
 * Optical Drift) and 3-Year ROI Financial Model (KRW 억원 & USD $M) in real time.
 */
export function computeHybridHtvMetrics(htv) {
  const temp = Number(htv.handlerTempC ?? -40);
  const dualLane = Boolean(htv.dualLaneAvi);
  const closedLoop = Boolean(htv.closedLoopEnabled);
  const bypass = Boolean(htv.aviBypassMode);
  const dryCurtain = Boolean(htv.airlockDryCurtain);
  const lines = Math.min(20, Math.max(1, Math.round(Number(htv.roiLineCount) || 5)));

  // Active site ratio (each masked site out of 512 reduces parallel yield slightly, ~0.2% per site)
  const maskedCount = Array.isArray(htv.maskedSites) ? htv.maskedSites.length : 0;
  const activeSiteRatio = Math.max(0.85, (512 - maskedCount) / 512);

  // Dew-Point Margin & Condensation Risk (synced with docs/hybrid-htv-proposal-and-patents.md)
  // Dry -70°C N2 Airlock at -40°C -> +38.0°C SAFE; OFF -> -22.4°C RISK & 4.80 μm FAIL
  let dewPointMarginC = 38.0;
  if (temp < 10) {
    dewPointMarginC = dryCurtain ? 38.0 : -22.4;
  } else if (temp > 60) {
    dewPointMarginC = dryCurtain ? 36.0 : 12.0;
  } else {
    dewPointMarginC = dryCurtain ? 35.0 : 18.0;
  }
  const condensationRisk = dewPointMarginC < 5.0 ? 'RISK' : 'SAFE';

  // Optical Drift (μm, spec <= 2.0 μm)
  const opticalDriftUm = dryCurtain ? 0.65 : temp < 10 || temp > 60 ? 4.8 : 1.25;

  // Physics-based Final Test (Test Time + Index Time) -> 512P Handler Cap UPH
  const testTimeSec = Math.min(120, Math.max(10, Number(htv.testTimeSec) || 54));
  const indexTimeSec = 3.8;
  const tactTimeSec = Math.round((testTimeSec + indexTimeSec) * 10) / 10;
  const rawHandlerUph = Math.min(48000, Math.round((3600 * 512) / tactTimeSec));
  const handlerCapUph = Math.round(rawHandlerUph * activeSiteRatio);
  const aviCapUph = bypass ? 0 : dualLane ? 32000 : 20000;

  const efailRatePct = Number(htv.efailRatePct ?? 3.5);
  const retestRatePct = Number(htv.retestRatePct ?? 2.3);
  const electricalYieldPct = Math.round(Math.max(0, 100 - efailRatePct - retestRatePct) * 10) / 10;

  let effectiveUph;
  let bottleneckStage = 'balanced';
  if (bypass) {
    // Handler preserves 100% throughput via 12-Tray Smart Buffer & Bypass Unloader!
    effectiveUph = handlerCapUph;
    bottleneckStage = 'ate-test-time';
  } else {
    const condensationPenalty = condensationRisk === 'RISK' ? 0.68 : 1.0;
    effectiveUph = Math.round(Math.min(handlerCapUph, aviCapUph) * condensationPenalty);
    if (handlerCapUph > aviCapUph * 1.05) {
      bottleneckStage = 'avi-optics';
    } else if (aviCapUph > handlerCapUph * 1.05) {
      bottleneckStage = 'ate-test-time';
    } else {
      bottleneckStage = 'balanced';
    }
  }

  let baseOee = 93.8; // Smart buffer + Bypass recovers series OEE 90.2% -> 93.8%
  if (bypass) {
    baseOee = 90.2; // Handler protected during AVI PM
  } else {
    if (!dualLane && handlerCapUph > aviCapUph) {
      baseOee *= aviCapUph / Math.min(32000, handlerCapUph);
    } else if (bottleneckStage === 'ate-test-time') {
      // AVI is partially idle when long 90s ATE test time dominates
      baseOee *= 0.88 + 0.12 * (handlerCapUph / aviCapUph);
    }
    if (condensationRisk === 'RISK') baseOee *= 0.72;
    if (!closedLoop) baseOee -= 4.2;
  }
  const systemOeePct = Math.round(Math.max(25, Math.min(95, baseOee * activeSiteRatio)) * 10) / 10;

  // 3-Year ROI Financial Model (synced 100% with docs/hybrid-htv-proposal-and-patents.md, ₩13.5억 = $1.0M)
  const m = HTV_ROI_MODEL;
  const capexStandaloneKrwB = Math.round(m.standaloneCapexPerLineKrwB * lines * 10) / 10;
  const capexHtvKrwB = Math.round(m.htvCapexPerLineKrwB * lines * 10) / 10;
  const capexSavingKrwB = Math.round((capexStandaloneKrwB - capexHtvKrwB) * 10) / 10;

  const scrapMult = closedLoop ? 1.0 : 0.25;
  const annualSavePerLine =
    m.annualClosedLoopScrapSavePerLineKrwB * scrapMult +
    m.annualHandlingScrapSavePerLineKrwB +
    m.annualCleanroomSpaceSavePerLineKrwB +
    m.annualLaborOhtSavePerLineKrwB;

  const annualSavingsKrwB = Math.round(annualSavePerLine * lines * 10) / 10;
  const threeYearNetSavingsKrwB = Math.round((capexSavingKrwB + annualSavingsKrwB * 3) * 10) / 10;

  // Incremental integration module payback (18.4 mo @ 5L, scales with fleet volume discount: ~16.9 mo @ 10L, ~15.8 mo @ 20L)
  const volumeScale = lines <= 5 ? 1.0 : Math.max(0.858, 1.0 - ((lines - 5) / 15) * 0.142);
  const incrementalTotalKrwB = m.incrementalModuleCostPerLineKrwB * lines * volumeScale;
  const paybackMonths =
    annualSavingsKrwB > 0
      ? Math.round((incrementalTotalKrwB / annualSavingsKrwB) * 12 * 10) / 10
      : 99.9;

  const floorSavedM2 = Math.round(m.floorSavedPerLineM2 * lines * 10) / 10;
  const closedLoopChips = Math.round(48000 * scrapMult * lines);
  const annualScrapSavedChips = closedLoopChips + 18000 * lines;

  const krwBToUsdM = (krwB) => Math.round(((krwB * 100) / m.fxKrwPerUsd) * 100) / 100;

  htv.roiLineCount = lines;
  htv.testTimeSec = testTimeSec;
  htv.indexTimeSec = indexTimeSec;
  htv.tactTimeSec = tactTimeSec;
  htv.bottleneckStage = bottleneckStage;
  htv.retestRatePct = retestRatePct;
  htv.electricalYieldPct = electricalYieldPct;
  htv.handlerCapUph = handlerCapUph;
  htv.aviCapUph = aviCapUph;
  htv.effectiveUph = effectiveUph;
  htv.systemOeePct = systemOeePct;
  htv.dewPointMarginC = dewPointMarginC;
  htv.condensationRisk = condensationRisk;
  htv.opticalDriftUm = opticalDriftUm;
  htv.roiMetrics = {
    capexStandaloneKrwB,
    capexHtvKrwB,
    capexSavingKrwB,
    annualSavingsKrwB,
    threeYearNetSavingsKrwB,
    paybackMonths,
    floorSavedM2,
    annualScrapSavedChips,
    capexStandaloneUsdM: krwBToUsdM(capexStandaloneKrwB),
    capexHtvUsdM: krwBToUsdM(capexHtvKrwB),
    threeYearNetSavingsUsdM: krwBToUsdM(threeYearNetSavingsKrwB),
  };

  return htv;
}

/**
 * Rigorous real-time feasibility & physics calculator for Project TRINITY-X1 / HYBRID-HTV / Linked Baseline.
 * Evaluates all 4 physical walls:
 *   1. Tact-Time / Capacity balance (BI vs 32k Handler vs 22k AVI)
 *   2. Thermal (125°C) + 55kN Press Vibration vs ≤2.0μm 6-Side Optical Drift
 *   3. 3-Tier Carrier Conversion (BIB ↔ Test Tray ↔ JEDEC)
 *   4. Series OEE Coupling & Relative Cost-of-Test (CoT Index, 100 = baseline 3 separate machines)
 */
export function computeAllInOneFeasibility(aio) {
  const mode = aio.archMode || 'trinity';
  const biMin = Math.min(720, Math.max(15, Number(aio.burnInMinutes) || 30));
  const biCap = Math.min(16384, Math.max(1024, Number(aio.burnInCapacityDuts) || 6144));
  const univCarrier = Boolean(aio.useUniversalCarrier);
  const airlock = Boolean(aio.useAirlockIsolation);

  // Single-tower Burn-In throughput (DUTs / hr), accounting for carrier-swap overhead
  const singleTowerUph = Math.max(
    1,
    Math.round(((biCap * 60) / biMin) * (univCarrier ? 1.0 : 0.88))
  );

  // Effective BI feed rate into the integrated unit (external OHT farm decouples BI in hybrid/linked)
  const biEffectiveUph = mode === 'trinity' ? singleTowerUph : 24000;
  const externalBiChambersNeeded = Math.max(1, Math.ceil(22000 / singleTowerUph));

  // Optical Drift (μm, spec <= 2.0 μm) — synced with docs/all-in-one-feasibility-study.md
  let opticalDriftUm = 0.45;
  if (mode === 'linked') {
    opticalDriftUm = 0.45;
  } else if (mode === 'hybrid') {
    opticalDriftUm = airlock ? 0.65 : 6.7;
  } else {
    opticalDriftUm = airlock ? 0.8 : 9.4;
  }
  const opticalDriftPass = opticalDriftUm <= 2.0;

  // Handler & AVI effective capacities
  const handlerCapUph = 32000;
  const aviCapUph = 22000;
  const aviCapEff = Math.round(aviCapUph * (opticalDriftPass ? 1.0 : 0.75));

  const systemUph =
    mode === 'trinity'
      ? Math.min(biEffectiveUph, handlerCapUph, aviCapEff)
      : Math.min(handlerCapUph, aviCapEff);

  let bottleneck = 'avi';
  if (mode === 'trinity' && systemUph === biEffectiveUph && biEffectiveUph < aviCapEff) {
    bottleneck = 'burnin';
  } else if (systemUph === handlerCapUph && handlerCapUph < aviCapEff) {
    bottleneck = 'handler';
  }

  const handlerIdlePct = Math.round(Math.max(0, (1 - systemUph / handlerCapUph) * 100) * 10) / 10;
  const aviIdlePct = Math.round(Math.max(0, (1 - systemUph / aviCapUph) * 100) * 10) / 10;

  // Series OEE (Availability * Performance * Quality)
  const utilization = Math.min(1.0, systemUph / aviCapUph);
  let baseAvailability = 0.925; // linked independent buffers
  if (mode === 'hybrid') {
    baseAvailability = 0.91 * (univCarrier ? 1.0 : 0.95) * (airlock ? 1.0 : 0.82);
  } else if (mode === 'trinity') {
    baseAvailability = 0.875 * (univCarrier ? 1.0 : 0.92) * (airlock ? 1.0 : 0.76);
  }
  const qualityFactor = opticalDriftPass ? 0.985 : 0.84;
  const systemOeePct = Math.round(baseAvailability * utilization * qualityFactor * 1000) / 10;

  // Footprint (m²; linked baseline = 16.50 m², TRINITY-X1 single cell = 8.14 m² [-50.7%], HYBRID-HTV line-eq = 12.54 m² [-24%])
  const baselineFootprint = 16.5;
  let footprintM2 = baselineFootprint;
  if (mode === 'hybrid') {
    footprintM2 = univCarrier ? 12.54 : 13.4;
  } else if (mode === 'trinity') {
    footprintM2 = univCarrier ? 8.14 : 9.35;
  }
  const footprintSavingPct =
    Math.round(((baselineFootprint - footprintM2) / baselineFootprint) * 1000) / 10;

  // Carrier Swaps
  let carrierSwaps = 3;
  if (mode === 'hybrid') {
    carrierSwaps = univCarrier ? 1 : 2;
  } else if (mode === 'trinity') {
    carrierSwaps = univCarrier ? 1 : 3;
  }

  // Relative Cost-of-Test (CoT Index: 100 = baseline separate machines; lower is better)
  let cotIndex = 100;
  if (mode === 'linked') {
    cotIndex = 100;
  } else if (mode === 'hybrid') {
    const carrierBonus = univCarrier ? -10 : -3;
    const airlockPenalty = airlock ? 0 : 26;
    const footprintBonus = -4;
    cotIndex = Math.round(100 + carrierBonus + footprintBonus + airlockPenalty);
  } else {
    const capexIdlePenalty = Math.max(0, (22000 / Math.max(400, systemUph) - 1) * 44);
    const integrationSynergy = (univCarrier ? -16 : 6) + (airlock ? 0 : 30);
    cotIndex = Math.min(480, Math.round(100 + capexIdlePenalty + integrationSynergy));
  }

  // Composite Feasibility Score (0..100)
  const oeeScore = Math.min(42, (systemOeePct / 88) * 42);
  const opticalScore = opticalDriftPass ? 28 : 4;
  const cotScore = Math.max(0, Math.min(20, ((160 - cotIndex) / 80) * 20));
  const synergyScore = (univCarrier ? 6 : 2) + Math.max(0, Math.min(4, footprintSavingPct * 0.08));
  let feasibilityScore = Math.round(Math.min(96, Math.max(8, oeeScore + opticalScore + cotScore + synergyScore)));

  if (!opticalDriftPass) {
    feasibilityScore = Math.min(feasibilityScore, 36);
  }

  let verdict = '조건부 가능 (단시간 BI 특화)';
  let verdictTier = 'conditional';
  let verdictReason = '';

  if (!opticalDriftPass) {
    verdict = '비추천 (극심한 병목/간섭)';
    verdictTier = 'nogo';
    verdictReason = `열·진동 에어락 미적용으로 광학 드리프트 ${opticalDriftUm.toFixed(2)}μm 발생 (허용 기준 ≤2.0μm 초과 → 6면 3D 검사 불가).`;
  } else if (feasibilityScore >= 75) {
    verdict = '권장 (고효율 실현)';
    verdictTier = 'go';
    if (mode === 'hybrid') {
      verdictReason = `Handler+AVI 2-in-1 결합으로 OEE ${systemOeePct}% · CoT 지수 ${cotIndex} · 광학 드리프트 ${opticalDriftUm.toFixed(2)}μm(PASS) 달성. 외부 BI 팜(${externalBiChambersNeeded}대) OHT 연계 최적안.`;
    } else if (mode === 'linked') {
      verdictReason = `3설비 분리 + OHT 스마트 버퍼 연계(기준선 CoT 100). OEE ${systemOeePct}% · 광학 드리프트 ${opticalDriftUm.toFixed(2)}μm로 대량 양산 안정성 최상.`;
    } else {
      verdictReason = `초단시간 번인(${biMin}분, ${biCap.toLocaleString()} DUT)으로 BI 실효 ${biEffectiveUph.toLocaleString()} UPH 확보! 3-in-1 OEE ${systemOeePct}% · CoT ${cotIndex} 달성.`;
    }
  } else if (feasibilityScore >= 45) {
    verdict = '조건부 가능 (단시간 BI 특화)';
    verdictTier = 'conditional';
    verdictReason = `광학 절연(${opticalDriftUm.toFixed(2)}μm)은 충족하나 번인 병목(실효 ${biEffectiveUph.toLocaleString()} UPH, 핸들러 유휴 ${handlerIdlePct}%) 존재. HBM/전장 단시간·소로트 특화 조건부 적용.`;
  } else {
    verdict = '비추천 (극심한 병목/간섭)';
    verdictTier = 'nogo';
    verdictReason = `장시간 번인(${biMin}분 → 실효 ${biEffectiveUph.toLocaleString()} UPH) 병목으로 핸들러 유휴율 ${handlerIdlePct}% · CoT 지수 ${cotIndex} 폭증. HYBRID-HTV(2-in-1) 또는 분리 연계 필수.`;
  }

  aio.burnInMinutes = biMin;
  aio.burnInCapacityDuts = biCap;
  aio.biEffectiveUph = biEffectiveUph;
  aio.handlerCapUph = handlerCapUph;
  aio.aviCapUph = aviCapUph;
  aio.systemUph = systemUph;
  aio.bottleneck = bottleneck;
  aio.handlerIdlePct = handlerIdlePct;
  aio.aviIdlePct = aviIdlePct;
  aio.systemOeePct = systemOeePct;
  aio.footprintM2 = footprintM2;
  aio.footprintSavingPct = footprintSavingPct;
  aio.opticalDriftUm = opticalDriftUm;
  aio.opticalDriftPass = opticalDriftPass;
  aio.carrierSwaps = carrierSwaps;
  aio.cotIndex = cotIndex;
  aio.externalBiChambersNeeded = externalBiChambersNeeded;
  aio.feasibilityScore = feasibilityScore;
  aio.verdict = verdict;
  aio.verdictTier = verdictTier;
  aio.verdictReason = verdictReason;
  return aio;
}

/**
 * Advances Burn-In thermal/soak/DUT simulation, AVI UPH/defect counters,
 * and 3-Stage Line bottleneck metrics on every animation frame.
 */
function createSimulationEngine(simState) {
  let burnInBatchAccum = 0;
  let aviPkgAccum = 0;

  function recalcLineBottleneck() {
    const is1900 = simState.line.activeBurnInType === 'dm1900n';
    const chamberDuts = is1900 ? 1536 : 4608;
    const batchHr = is1900 ? 4.0 : 6.0;
    const burnInUph = Math.round(chamberDuts / batchHr);
    const handlerUph = 29000;
    const aviUph = simState.avi.uphTarget;

    simState.line.burnInBatchHr = batchHr;
    simState.line.burnInEffectiveUph = burnInUph;
    simState.line.handlerUph = handlerUph;
    simState.line.aviUph = aviUph;
    simState.line.burnInUnitsNeeded = Math.max(1, Math.ceil(Math.min(handlerUph, aviUph) / burnInUph));
    simState.line.bottleneckStage = 'burn-in';
  }

  recalcLineBottleneck();
  computeAllInOneFeasibility(simState.allinone);
  computeHybridHtvMetrics(simState.hybridhtv);

  let htvChipAccum = 0;

  return {
    recalcLineBottleneck,
    recalcAllInOne() {
      return computeAllInOneFeasibility(simState.allinone);
    },
    recalcHybridHtv() {
      return computeHybridHtvMetrics(simState.hybridhtv);
    },
    step(dt) {
      if (!simState.playing) return;
      const effDt = dt * simState.speed;
      simState.simTimeSec += effDt;

      // -----------------------------------------------------------------------
      // 1. Burn-In Thermal Physics & Phase Cycle Engine
      // -----------------------------------------------------------------------
      const bi = simState.burnIn;
      const activeIs1900 =
        simState.activeEquipment === 'dm1900n' ||
        (simState.activeEquipment === 'line' && simState.line.activeBurnInType === 'dm1900n');

      bi.totalSlots = activeIs1900 ? 24 : 48;
      bi.activeSlots = bi.totalSlots;
      bi.dutPerBoard = activeIs1900 ? 64 : 96;

      // Advance normalized cycle (1 visual burn-in cycle ~ 28s at 1.0x speed)
      const prevCycle = bi.cycleProgress;
      bi.cycleProgress = (bi.cycleProgress + effDt / 28.0) % 1.0;

      const phaseIdx = Math.min(BURN_IN_PHASES.length - 1, Math.floor(bi.cycleProgress * BURN_IN_PHASES.length));
      bi.phase = BURN_IN_PHASES[phaseIdx];
      bi.phaseProgress = (bi.cycleProgress * BURN_IN_PHASES.length) % 1.0;

      // Loader shuttle animation during LOAD & UNLOAD phases
      if (bi.phase === 'LOAD') {
        bi.loaderProgress = Math.sin(bi.phaseProgress * Math.PI);
      } else if (bi.phase === 'UNLOAD') {
        bi.loaderProgress = Math.sin(bi.phaseProgress * Math.PI);
      } else {
        bi.loaderProgress = 0;
      }

      // Thermal target depends on phase (COOLDOWN/LOAD/UNLOAD relax slightly toward safe handling temp,
      // while RAMP/SOAK/STRESS drive tightly to targetTempC)
      const phaseTarget =
        bi.phase === 'COOLDOWN'
          ? bi.ambientTempC + (bi.targetTempC - bi.ambientTempC) * (1 - bi.phaseProgress * 0.45)
          : bi.targetTempC;

      const thermalRate = 0.55; // smooth exponential convergence
      bi.currentTempC += (phaseTarget - bi.currentTempC) * Math.min(1, effDt * thermalRate);
      // Slight realistic PID ripple (±0.15°C)
      const pidRipple = Math.sin(simState.simTimeSec * 1.9) * 0.14;
      const displayTemp = Math.round((bi.currentTempC + pidRipple) * 10) / 10;

      // Multi-zone independent offsets for DM1900N
      const zoneOffsets = activeIs1900 ? [-0.6, 0.4, -0.3, 0.8] : [-0.2, 0.1, -0.1, 0.2];
      bi.zoneTempsC = zoneOffsets.map(
        (off, i) => Math.round((displayTemp + off + Math.sin(simState.simTimeSec * 1.3 + i) * 0.15) * 10) / 10
      );

      // Power estimate (kW) scales with thermal delta + active stressing
      const deltaT = Math.abs(bi.currentTempC - bi.ambientTempC);
      const stressBonus = bi.phase === 'STRESS' ? 6.4 : bi.phase === 'SOAK' ? 4.2 : 1.8;
      bi.powerKw = Math.round((4.5 + deltaT * 0.11 + stressBonus) * 10) / 10;

      // Increment DUT counters smoothly during STRESS and on cycle wrap
      if (bi.phase === 'STRESS') {
        burnInBatchAccum += effDt * (activeIs1900 ? 42 : 95);
        if (burnInBatchAccum >= 1) {
          const n = Math.floor(burnInBatchAccum);
          burnInBatchAccum -= n;
          const failProb = bi.targetTempC >= 145 ? 0.014 : bi.targetTempC <= 0 ? 0.011 : 0.008;
          const fails = Math.random() < failProb * n ? Math.max(1, Math.round(n * failProb)) : 0;
          const passes = Math.max(0, n - fails);
          bi.passCount += passes;
          bi.failCount += fails;
          bi.totalTested = bi.passCount + bi.failCount;
          bi.yieldPct = bi.totalTested > 0 ? Math.round((bi.passCount / bi.totalTested) * 1000) / 10 : 99.0;
        }
      } else if (bi.cycleProgress < prevCycle) {
        // Ensure a full batch bump on cycle completion
        const bonus = activeIs1900 ? 64 : 128;
        const fails = Math.max(1, Math.round(bonus * 0.009));
        bi.passCount += bonus - fails;
        bi.failCount += fails;
        bi.totalTested = bi.passCount + bi.failCount;
        bi.yieldPct = Math.round((bi.passCount / bi.totalTested) * 1000) / 10;
      }

      // -----------------------------------------------------------------------
      // 2. 6-Side AVI Inspection & Deep Learning Classification Engine
      // -----------------------------------------------------------------------
      const avi = simState.avi;
      const pkgSpec = AVI_PACKAGE_TYPES.find((p) => p.id === avi.packageType) || AVI_PACKAGE_TYPES[0];
      const aiSpeedBonus = avi.deepLearningAi ? 1.0 : 0.92;
      avi.uphTarget = Math.round(pkgSpec.uphBase * aiSpeedBonus);
      const jitterUph = Math.round(Math.sin(simState.simTimeSec * 2.4) * 180);
      avi.liveUph = Math.max(1000, avi.uphTarget + jitterUph);

      // Visual inspection cycle beat (matches UPH scaled cleanly for 3D motion)
      const pkgPerSec = avi.liveUph / 3600; // ~5.7 pkgs/sec at 20.5k UPH
      avi.cyclePhase = (avi.cyclePhase + effDt * (pkgPerSec * 0.22)) % 1.0;

      aviPkgAccum += effDt * pkgPerSec;
      if (aviPkgAccum >= 1) {
        const count = Math.floor(aviPkgAccum);
        aviPkgAccum -= count;

        // Deep Learning AI cuts overkill (false rework) by ~45%
        const effectiveDefectRate = (avi.defectRatePct / 100) * (avi.deepLearningAi ? 0.78 : 1.18);

        for (let i = 0; i < count; i++) {
          const r = Math.random();
          if (r < effectiveDefectRate) {
            const cls = AVI_DEFECT_CLASSES[Math.floor(Math.random() * AVI_DEFECT_CLASSES.length)];
            if (cls.bin === 'reject') {
              avi.rejectCount += 1;
            } else {
              avi.reworkCount += 1;
            }
            avi.lastDefect = cls.nameKo;
            avi.lastDefectCode = cls.code;
            avi.lastDefectSide = cls.side;
          } else {
            avi.goodCount += 1;
          }
        }
        avi.totalInspected = avi.goodCount + avi.reworkCount + avi.rejectCount;
        avi.yieldPct =
          avi.totalInspected > 0 ? Math.round((avi.goodCount / avi.totalInspected) * 1000) / 10 : 98.8;
      }

      // -----------------------------------------------------------------------
      // 3. 3-Stage Line Flow Progress & Transfer Animation
      // -----------------------------------------------------------------------
      const line = simState.line;
      line.transferProgress = (line.transferProgress + effDt * 0.085) % 1.0;
      line.stageProgress = [
        bi.cycleProgress,
        (simState.simTimeSec * 0.14) % 1.0,
        avi.cyclePhase,
      ];
      recalcLineBottleneck();

      // -----------------------------------------------------------------------
      // 4. Project TRINITY-X1 (All-in-One) Cycle Phase & Live Feasibility
      // -----------------------------------------------------------------------
      const aio = simState.allinone;
      const flowSpeedScale = Math.max(0.18, Math.min(1.35, aio.systemUph / 18000));
      aio.cyclePhase = (aio.cyclePhase + effDt * 0.24 * flowSpeedScale) % 1.0;

      // -----------------------------------------------------------------------
      // 5. HYBRID-HTV Continuous Flow, 512P ATE Test Phases, Multi-BIN & Closed-Loop Pulse
      // -----------------------------------------------------------------------
      const htv = simState.hybridhtv;
      const htvSpeed = Math.max(0.25, Math.min(1.65, htv.effectiveUph / 24000));
      htv.cyclePhase = (htv.cyclePhase + effDt * 0.28 * htvSpeed) % 1.0;

      // Map cyclePhase (0..1) into 4 distinct Final Test phases proportional to Test Time vs Index Time
      const testShare = Math.min(0.76, Math.max(0.42, htv.testTimeSec / Math.max(1, htv.tactTimeSec)));
      const indexEnd = (1 - testShare) * 0.36;
      const contactEnd = (1 - testShare) * 0.62;
      const testEnd = contactEnd + testShare;
      const p = htv.cyclePhase;
      if (p < indexEnd) {
        htv.testPhase = 'INDEX';
        htv.testPhaseProgress = p / Math.max(0.01, indexEnd);
      } else if (p < contactEnd) {
        htv.testPhase = 'CONTACT';
        htv.testPhaseProgress = (p - indexEnd) / Math.max(0.01, contactEnd - indexEnd);
      } else if (p < testEnd) {
        htv.testPhase = 'DC_AC_TEST';
        htv.testPhaseProgress = (p - contactEnd) / Math.max(0.01, testEnd - contactEnd);
      } else {
        htv.testPhase = 'BIN_SORT';
        htv.testPhaseProgress = (p - testEnd) / Math.max(0.01, 1 - testEnd);
      }

      // Generate live 24-point ATE oscilloscope waveform samples
      const tWave = simState.simTimeSec * 9.5;
      if (!Array.isArray(htv.waveformSamples) || htv.waveformSamples.length !== 24) {
        htv.waveformSamples = new Array(24).fill(0.5);
      }
      for (let i = 0; i < 24; i++) {
        if (htv.testPhase === 'DC_AC_TEST') {
          // High-speed DDR5/NAND square-burst + clock harmonic envelope
          const carrier = Math.sin(tWave + i * 0.85);
          const burst = Math.sin(tWave * 0.45 + i * 2.15) > -0.15 ? 1 : -1;
          const val = 0.5 + 0.34 * burst * (0.72 + 0.28 * Math.abs(carrier)) + 0.06 * Math.sin(tWave * 2.7 + i * 1.4);
          htv.waveformSamples[i] = Math.round(Math.min(0.96, Math.max(0.04, val)) * 100) / 100;
        } else if (htv.testPhase === 'CONTACT') {
          // DC contact-continuity step & clamp ramp
          const ramp = 0.22 + 0.58 * htv.testPhaseProgress + 0.05 * Math.sin(tWave + i * 0.6);
          htv.waveformSamples[i] = Math.round(Math.min(0.92, Math.max(0.08, ramp)) * 100) / 100;
        } else if (htv.testPhase === 'BIN_SORT') {
          // Discrete BIN strobe pulses
          const strobe = (i + Math.floor(tWave * 0.7)) % 4 === 0 ? 0.84 : 0.18;
          htv.waveformSamples[i] = strobe;
        } else {
          // INDEX idle baseline with tiny thermal floor noise
          htv.waveformSamples[i] = Math.round((0.14 + 0.03 * Math.sin(tWave * 0.6 + i)) * 100) / 100;
        }
      }

      // Smart Buffer tray occupancy rises smoothly in AVI Bypass mode and drains in normal mode
      if (htv.aviBypassMode) {
        htv.bufferTrayCount = Math.min(12, Math.round(htv.bufferTrayCount + effDt * 1.4));
      } else if (htv.bufferTrayCount > 2) {
        htv.bufferTrayCount = Math.max(2, Math.round(htv.bufferTrayCount - effDt * 1.2));
      }

      // Live Multi-BIN Electrical Test & E-Fail Pre-Filter counters
      htvChipAccum += effDt * (htv.effectiveUph / 3600);
      if (htvChipAccum >= 1) {
        const processed = Math.floor(htvChipAccum);
        htvChipAccum -= processed;

        const eFailRate = (htv.efailRatePct || 3.5) / 100;
        const retestRate = (htv.retestRatePct || 2.3) / 100;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;

        for (let k = 0; k < processed; k++) {
          const r = Math.random();
          if (r < eFailRate) {
            // Split E-Fail across BIN3 Open/Short (31%), BIN4 Functional (44%), BIN5 Iddq/Speed (25%)
            const sub = r / eFailRate;
            if (sub < 0.31) b3++;
            else if (sub < 0.75) b4++;
            else b5++;
          } else if (r < eFailRate + retestRate) {
            b2++;
          } else {
            b1++;
          }
        }

        const totalEFail = b3 + b4 + b5;
        htv.binCounts.bin1Pass += b1;
        htv.binCounts.bin2Retest += b2;
        htv.binCounts.bin3OpenShort += b3;
        htv.binCounts.bin4FuncFail += b4;
        htv.binCounts.bin5IddqSpeed += b5;
        htv.binCounts.totalTested += processed;

        htv.eFailFilteredCount += totalEFail;
        htv.goodSortedCount += b1;
      }

      // Advance active overhead Closed-Loop feedback pulse arc (0 -> 1 over ~1.4s)
      if (htv.activeFeedbackPulse && htv.activeFeedbackPulse.active) {
        htv.activeFeedbackPulse.progress += dt * Math.max(0.65, Math.min(2.5, simState.speed * 0.72));
        if (htv.activeFeedbackPulse.progress >= 1.0) {
          htv.activeFeedbackPulse.progress = 1.0;
          htv.activeFeedbackPulse.active = false;
        }
      }
    },
  };
}

/**
 * Application bootstrap
 */
function bootstrap() {
  const canvas = document.getElementById('scene-canvas');
  if (!canvas) {
    console.error('[App] Missing #scene-canvas element.');
    return;
  }

  const materials = materialModule.createSharedMaterials();
  const shared = {
    materials,
    geometryUtils,
    textures: {
      createLabelTexture: materialModule.createLabelTexture,
      createHMITexture: materialModule.createHMITexture,
      createBIBTexture: materialModule.createBIBTexture,
      createBGATexture: materialModule.createBGATexture,
      createThermalMapTexture: materialModule.createThermalMapTexture,
      getThermalColor: materialModule.getThermalColor,
      createLedMaterial: materialModule.createLedMaterial,
    },
  };

  const simState = createInitialSimState();
  const engine = createSimulationEngine(simState);

  const equipmentSpecsBundle = {
    EQUIPMENT_SPECS,
    BURN_IN_PROFILES,
    AVI_PACKAGE_TYPES,
    AVI_DEFECT_CLASSES,
    LINE_STAGES,
    LINE_CAMERA_PRESETS,
    EQUIPMENT_COMPARISON_TABLE,
    INTEGRATION_FEASIBILITY_DATA,
    ALLINONE_ARCH_MODES,
    ALLINONE_BURNIN_PRESETS,
    ALLINONE_PRODUCT_VERDICTS,
    ALLINONE_RD_ROADMAP,
    HTV_TEST_TIME_PRESETS,
    HTV_ARCHITECTURE_PILLARS,
    HTV_PATENT_CLAIMS,
    HTV_ROI_MODEL,
    getModuleMetadata,
    // Also expose top-level equipment entries for convenient direct key access (`equipmentSpecs.dm1600ch`)
    ...EQUIPMENT_SPECS,
  };

  let uiManager = null;
  let lastUiSyncTime = 0;

  const sceneManager = new SceneManager({
    canvas,
    materials,
    simState,
    onSelect(moduleInfo) {
      simState.selectedModuleId = moduleInfo ? moduleInfo.id : null;
      simState.selectedEquipmentId = moduleInfo ? moduleInfo.equipmentId : null;
      uiManager?.selectModule?.(moduleInfo);
      uiManager?.sync?.(simState);
    },
    onHover(moduleInfo, screenPos) {
      uiManager?.setHoverInfo?.(moduleInfo, screenPos);
    },
    onFrame(dt) {
      engine.step(dt);
      const now = performance.now();
      if (now - lastUiSyncTime >= 100) {
        lastUiSyncTime = now;
        uiManager?.sync?.(simState);
      }
    },
  });

  // Build & register all 6 equipment models
  const models = [
    buildDM1600CH(shared),
    buildDM1900N(shared),
    buildSQ340HX(shared),
    buildHandlerLink(shared),
    buildAllInOne(shared),
    buildHybridHTV(shared),
  ];

  for (const model of models) {
    if (model && model.id) {
      sceneManager.registerModel(model.id, model);
    }
  }

  // Callbacks contract passed to UIManager
  const callbacks = {
    setEquipment(id) {
      if (!['dm1600ch', 'dm1900n', 'sq340hx', 'line', 'allinone', 'hybridhtv'].includes(id)) return;
      simState.activeEquipment = id;
      simState.selectedModuleId = null;
      simState.selectedEquipmentId = null;
      if (id === 'dm1600ch' || id === 'dm1900n') {
        simState.line.activeBurnInType = id;
        sceneManager.setLineBurnInType(id);
      }
      sceneManager.setActiveEquipment(id, { animateCamera: true });
      uiManager?.selectModule?.(null);
      uiManager?.sync?.(simState);
    },
    setViewMode(mode) {
      if (!['normal', 'cutaway', 'exploded'].includes(mode)) return;
      simState.viewMode = mode;
      sceneManager.setViewMode(mode);
      uiManager?.sync?.(simState);
    },
    togglePlay() {
      simState.playing = !simState.playing;
      uiManager?.sync?.(simState);
    },
    setSpeed(value) {
      const num = Number(value);
      if (Number.isFinite(num)) {
        simState.speed = Math.min(20.0, Math.max(0.25, Math.round(num * 100) / 100));
        uiManager?.sync?.(simState);
      }
    },
    setCameraPreset(presetId) {
      sceneManager.setCameraPreset(presetId);
    },
    resetCamera() {
      sceneManager.resetCamera();
    },
    selectModule(moduleId, equipmentId = null) {
      if (!moduleId) {
        sceneManager.clearSelection(false);
        return;
      }
      sceneManager.selectModule(moduleId, equipmentId, { focus: true, silent: false });
    },
    getCameraPresets() {
      return sceneManager.getActiveCameraPresets();
    },
    setBurnInProfile(profileId) {
      const profile = BURN_IN_PROFILES.find((p) => p.id === profileId);
      if (!profile) return;
      simState.burnIn.profileId = profile.id;
      simState.burnIn.targetTempC = profile.targetTempC;
      uiManager?.sync?.(simState);
    },
    setBurnInTemp(tempC) {
      const num = Number(tempC);
      if (!Number.isFinite(num)) return;
      simState.burnIn.targetTempC = Math.min(150, Math.max(-20, Math.round(num)));
      const matched = BURN_IN_PROFILES.find((p) => p.targetTempC === simState.burnIn.targetTempC);
      simState.burnIn.profileId = matched ? matched.id : 'custom';
      uiManager?.sync?.(simState);
    },
    toggleBurnInAirflow() {
      simState.burnIn.showAirflow = !simState.burnIn.showAirflow;
      uiManager?.sync?.(simState);
    },
    setAviPackageType(typeId) {
      if (!AVI_PACKAGE_TYPES.some((p) => p.id === typeId)) return;
      simState.avi.packageType = typeId;
      uiManager?.sync?.(simState);
    },
    toggleAviOptics() {
      simState.avi.showOptics = !simState.avi.showOptics;
      uiManager?.sync?.(simState);
    },
    toggleAviAi() {
      simState.avi.deepLearningAi = !simState.avi.deepLearningAi;
      uiManager?.sync?.(simState);
    },
    setAviDefectRate(pct) {
      const num = Number(pct);
      if (!Number.isFinite(num)) return;
      simState.avi.defectRatePct = Math.min(5.0, Math.max(0.2, Math.round(num * 10) / 10));
      uiManager?.sync?.(simState);
    },
    setLineBurnInType(id) {
      if (id !== 'dm1600ch' && id !== 'dm1900n') return;
      simState.line.activeBurnInType = id;
      sceneManager.setLineBurnInType(id);
      engine.recalcLineBottleneck();
      uiManager?.sync?.(simState);
    },
    setAllInOneArch(archMode) {
      if (!['trinity', 'hybrid', 'linked'].includes(archMode)) return;
      simState.allinone.archMode = archMode;
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    setAllInOneBurnInMin(minutes) {
      const num = Number(minutes);
      if (!Number.isFinite(num)) return;
      simState.allinone.burnInMinutes = Math.min(720, Math.max(15, Math.round(num)));
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    setAllInOneCapacity(duts) {
      const num = Number(duts);
      if (!Number.isFinite(num)) return;
      simState.allinone.burnInCapacityDuts = Math.min(16384, Math.max(1024, Math.round(num)));
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    toggleAllInOneCarrier(forcedVal) {
      simState.allinone.useUniversalCarrier =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.allinone.useUniversalCarrier;
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    toggleAllInOneAirlock(forcedVal) {
      simState.allinone.useAirlockIsolation =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.allinone.useAirlockIsolation;
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    toggleAllInOneViz(forcedVal) {
      simState.allinone.showIsolationViz =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.allinone.showIsolationViz;
      uiManager?.sync?.(simState);
    },
    applyAllInOnePreset(presetId) {
      const preset = ALLINONE_BURNIN_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      simState.allinone.burnInMinutes = preset.burnInMinutes;
      simState.allinone.burnInCapacityDuts = preset.burnInCapacityDuts;
      engine.recalcAllInOne();
      uiManager?.sync?.(simState);
    },
    // Phase 3 & 4: HYBRID-HTV Flagship Callbacks
    setHtvTemp(tempC) {
      const num = Number(tempC);
      if (!Number.isFinite(num)) return;
      simState.hybridhtv.handlerTempC = Math.min(125, Math.max(-40, Math.round(num)));
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    setHtvTestTime(sec) {
      const num = Number(sec);
      if (!Number.isFinite(num)) return;
      simState.hybridhtv.testTimeSec = Math.min(120, Math.max(10, Math.round(num)));
      engine.recalcHybridHtv();
      const htv = simState.hybridhtv;
      const bnLabel =
        htv.bottleneckStage === 'avi-optics'
          ? '6면 AVI 광학 병목 (핸들러 여유)'
          : htv.bottleneckStage === 'ate-test-time'
            ? '512P ATE 테스트 타임 병목'
            : '핸들러 ↔ 듀얼 AVI 1:1 최적 정합';
      htv.lastAlertText = `[512P ATE 설정] Test Time ${htv.testTimeSec}s (Tact ${htv.tactTimeSec}s) → 실효 ${htv.effectiveUph.toLocaleString()} UPH · ${bnLabel}`;
      uiManager?.sync?.(simState);
    },
    toggleHtvDualLane(forcedVal) {
      simState.hybridhtv.dualLaneAvi =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.hybridhtv.dualLaneAvi;
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    toggleHtvClosedLoop(forcedVal) {
      simState.hybridhtv.closedLoopEnabled =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.hybridhtv.closedLoopEnabled;
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    toggleHtvBypass(forcedVal) {
      simState.hybridhtv.aviBypassMode =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.hybridhtv.aviBypassMode;
      if (simState.hybridhtv.aviBypassMode) {
        simState.hybridhtv.lastAlertText =
          '[AVI 바이패스 활성] AVI PM 점검 중 — 12-Tray 스마트 버퍼 & 전면 바이패스로 핸들러 무정지 가동';
      } else {
        simState.hybridhtv.lastAlertText =
          '[인라인 복귀] 듀얼 레인 6면 HEXA AVI 정상 복귀 · 32k UPH 동기화';
      }
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    toggleHtvDryCurtain(forcedVal) {
      simState.hybridhtv.airlockDryCurtain =
        typeof forcedVal === 'boolean' ? forcedVal : !simState.hybridhtv.airlockDryCurtain;
      engine.recalcHybridHtv();
      if (simState.hybridhtv.condensationRisk === 'RISK') {
        simState.hybridhtv.lastAlertText =
          `[결로 경고] ${simState.hybridhtv.handlerTempC}°C 저온 구간 제습 에어커튼 OFF — 결로 마진 ${simState.hybridhtv.dewPointMarginC}°C (광학 결로 위험!)`;
      } else {
        simState.hybridhtv.lastAlertText =
          `[제습 에어락 정상] -70°C 노점 N₂ 커튼 가동 — 결로 마진 +${simState.hybridhtv.dewPointMarginC}°C (SAFE)`;
      }
      uiManager?.sync?.(simState);
    },
    injectHtvSocketDefect() {
      const htv = simState.hybridhtv;
      const usedTiles = new Set(htv.maskedSites.map((s) => s.tileIndex));
      let tileIndex = Math.floor(Math.random() * 128);
      for (let tries = 0; tries < 128 && usedTiles.has(tileIndex); tries++) {
        tileIndex = (tileIndex + 11) % 128;
      }
      const siteId = tileIndex * 4 + 1 + (Math.floor(Math.random() * 4));
      const defectType = HTV_SOCKET_DEFECTS[htv.maskedSites.length % HTV_SOCKET_DEFECTS.length];
      const responseSec = Math.round((3.4 + Math.random() * 1.3) * 10) / 10;

      htv.activeFeedbackPulse = {
        active: true,
        progress: 0.0,
        siteId,
        tileIndex,
        defectType,
      };

      if (htv.closedLoopEnabled) {
        if (htv.maskedSites.length < 12) {
          htv.maskedSites = [
            ...htv.maskedSites,
            {
              siteId,
              tileIndex,
              defectType,
              maskedAtSec: Math.round(simState.simTimeSec * 10) / 10,
              responseSec,
            },
          ];
        }
        const defended = 240;
        htv.savedChipsTotal += defended;
        htv.lastAlertText = `[CLOSED-LOOP] Site #${siteId} ${defectType} 3연속 검출 → ${responseSec}초 만에 자동 차단 · ${defended}칩 방어`;
      } else {
        htv.lastAlertText = `[OPEN-LOOP 경고] Site #${siteId} ${defectType} 연속 검출! (Closed-Loop OFF 상태 — 수동 정지 전까지 불량 유출)`;
      }

      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    resetHtvSockets() {
      const htv = simState.hybridhtv;
      htv.maskedSites = [];
      htv.activeFeedbackPulse = null;
      htv.lastAlertText = '[소켓 세정 완료] 512P 전체 소켓 자동 세정 및 마스킹 해제 — 정상 가동 복귀';
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
    setHtvRoiLines(n) {
      const num = Number(n);
      if (!Number.isFinite(num)) return;
      simState.hybridhtv.roiLineCount = Math.min(20, Math.max(1, Math.round(num)));
      engine.recalcHybridHtv();
      uiManager?.sync?.(simState);
    },
  };

  uiManager = new UIManager({
    simState,
    equipmentSpecs: equipmentSpecsBundle,
    callbacks,
  });

  // Initialize default view & start render loop
  sceneManager.setActiveEquipment(simState.activeEquipment, { animateCamera: false });
  sceneManager.resetCamera(0.05);
  uiManager.sync(simState);
  sceneManager.start();

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      callbacks.togglePlay();
    } else if (e.key === '1') {
      callbacks.setEquipment('dm1600ch');
    } else if (e.key === '2') {
      callbacks.setEquipment('dm1900n');
    } else if (e.key === '3') {
      callbacks.setEquipment('sq340hx');
    } else if (e.key === '4') {
      callbacks.setEquipment('line');
    } else if (e.key === '5') {
      callbacks.setEquipment('allinone');
    } else if (e.key === '6') {
      callbacks.setEquipment('hybridhtv');
    } else if (e.key === 'r' || e.key === 'R') {
      callbacks.resetCamera();
    } else if (e.key === 'v' || e.key === 'V') {
      const order = ['normal', 'cutaway', 'exploded'];
      const next = order[(order.indexOf(simState.viewMode) + 1) % order.length];
      callbacks.setViewMode(next);
    }
  });

  // Expose debug handle for automated QA verification
  window.__simDebug = {
    simState,
    sceneManager,
    uiManager,
    callbacks,
    equipmentSpecs: equipmentSpecsBundle,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
