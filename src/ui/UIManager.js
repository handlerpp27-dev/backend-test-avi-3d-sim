/**
 * Cleanroom Dark-Glass HMI & HUD Manager
 * for Semiconductor Backend Test & 6-Side AVI 3D Simulator
 * (DI DM1600CH · DI DM1900N · iPIS-SQ340HX · 3-Stage Line · TRINITY-X1 · HYBRID-HTV)
 */

import {
  EQUIPMENT_SPECS as DEFAULT_EQUIPMENT_SPECS,
  BURN_IN_PROFILES,
  AVI_PACKAGE_TYPES,
  LINE_STAGES,
  LINE_CAMERA_PRESETS,
  EQUIPMENT_COMPARISON_TABLE,
  INTEGRATION_FEASIBILITY_DATA,
  ALLINONE_ARCH_MODES,
  ALLINONE_BURNIN_PRESETS,
  ALLINONE_PRODUCT_VERDICTS,
  ALLINONE_RD_ROADMAP,
  HTV_ARCHITECTURE_PILLARS,
  HTV_PATENT_CLAIMS,
  HTV_ROI_MODEL,
  HTV_TEST_TIME_PRESETS,
  getModuleMetadata,
} from '../data/equipmentSpecs.js';
import {
  buildComparisonModalHTML,
  buildIntegrationModalHTML,
  buildHtvProposalModalHTML,
  updateIntegrationStudioInPlace,
  updateHtvRoiModalInPlace,
  getBenchmarkScenario,
} from './modals.js';
import {
  buildInspectorDetailHTML,
  buildSubsystemListHTML,
  buildHoverTooltipHTML,
  updateHtvAteMonitorInPlace,
} from './detailPopup.js';

const SPEED_QUICK_PRESETS = [0.5, 1, 2, 5, 10, 20];
const HTV_TEMP_PRESETS = [
  { temp: -40, label: '-40°C', title: '극저온 -40°C 테스트 (결로 방지 제습 에어락 검증)' },
  { temp: 25, label: '25°C', title: '상온 테스트 (25°C RT)' },
  { temp: 85, label: '85°C', title: '고온 DRAM/NAND 테스트 (+85°C)' },
  { temp: 125, label: '125°C', title: '초고온 차량/서버 테스트 (+125°C)' },
];

const PHASE_LABELS_KO = {
  LOAD: 'BIB 투입',
  RAMP: '승온 램핑',
  SOAK: '열 안정화',
  STRESS: '번인 스트레스',
  COOLDOWN: '냉각 램프',
  UNLOAD: 'BIB 반출',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTempC(tempC) {
  const n = Math.round(Number(tempC) || 0);
  return `${n > 0 ? '+' : ''}${n}°C`;
}

function formatTempExact(tempC) {
  const n = Number(tempC);
  if (!Number.isFinite(n)) return '+25.0°C';
  return `${n > 0 ? '+' : ''}${n.toFixed(1)}°C`;
}

function getTempClass(tempC) {
  const t = Number(tempC) || 0;
  if (t <= 10) return 'temp-cold';
  if (t <= 55) return 'temp-ambient';
  if (t <= 110) return 'temp-warm';
  return 'temp-hot';
}

function formatSpeed(v) {
  const n = Number(v) || 1;
  const needsTwo = Math.abs((n * 4) % 2) > 0.01;
  return `${n.toFixed(needsTwo ? 2 : 1)}x`;
}

function formatInt(n) {
  return Math.max(0, Math.round(Number(n) || 0)).toLocaleString('ko-KR');
}

function normalizeSpecsBundle(raw) {
  if (!raw) {
    return {
      specs: DEFAULT_EQUIPMENT_SPECS,
      burnInProfiles: BURN_IN_PROFILES,
      aviPackageTypes: AVI_PACKAGE_TYPES,
      lineStages: LINE_STAGES,
      lineCameraPresets: LINE_CAMERA_PRESETS,
      comparisonTable: EQUIPMENT_COMPARISON_TABLE,
      integrationData: INTEGRATION_FEASIBILITY_DATA,
      allInOneArchModes: ALLINONE_ARCH_MODES,
      allInOneBurnInPresets: ALLINONE_BURNIN_PRESETS,
      allInOneProductVerdicts: ALLINONE_PRODUCT_VERDICTS,
      allInOneRdRoadmap: ALLINONE_RD_ROADMAP,
      htvPillars: HTV_ARCHITECTURE_PILLARS,
      htvPatents: HTV_PATENT_CLAIMS,
      htvRoiModel: HTV_ROI_MODEL,
      htvTestTimePresets: HTV_TEST_TIME_PRESETS,
    };
  }
  const specs = raw.EQUIPMENT_SPECS || (raw.dm1600ch ? raw : DEFAULT_EQUIPMENT_SPECS);
  return {
    specs,
    burnInProfiles: raw.BURN_IN_PROFILES || BURN_IN_PROFILES,
    aviPackageTypes: raw.AVI_PACKAGE_TYPES || AVI_PACKAGE_TYPES,
    lineStages: raw.LINE_STAGES || LINE_STAGES,
    lineCameraPresets: raw.LINE_CAMERA_PRESETS || LINE_CAMERA_PRESETS,
    comparisonTable: raw.EQUIPMENT_COMPARISON_TABLE || EQUIPMENT_COMPARISON_TABLE,
    integrationData: raw.INTEGRATION_FEASIBILITY_DATA || INTEGRATION_FEASIBILITY_DATA,
    allInOneArchModes: raw.ALLINONE_ARCH_MODES || ALLINONE_ARCH_MODES,
    allInOneBurnInPresets: raw.ALLINONE_BURNIN_PRESETS || ALLINONE_BURNIN_PRESETS,
    allInOneProductVerdicts: raw.ALLINONE_PRODUCT_VERDICTS || ALLINONE_PRODUCT_VERDICTS,
    allInOneRdRoadmap: raw.ALLINONE_RD_ROADMAP || ALLINONE_RD_ROADMAP,
    htvPillars: raw.HTV_ARCHITECTURE_PILLARS || HTV_ARCHITECTURE_PILLARS,
    htvPatents: raw.HTV_PATENT_CLAIMS || HTV_PATENT_CLAIMS,
    htvRoiModel: raw.HTV_ROI_MODEL || HTV_ROI_MODEL,
    htvTestTimePresets: raw.HTV_TEST_TIME_PRESETS || HTV_TEST_TIME_PRESETS,
  };
}

export class UIManager {
  constructor({ container, simState, equipmentSpecs, callbacks } = {}) {
    this.container = container || document.getElementById('ui-root');
    this.callbacks = callbacks || {};

    const bundle = normalizeSpecsBundle(equipmentSpecs);
    this.equipmentSpecs = bundle.specs;
    this.burnInProfiles = bundle.burnInProfiles;
    this.aviPackageTypes = bundle.aviPackageTypes;
    this.lineStages = bundle.lineStages;
    this.lineCameraPresets = bundle.lineCameraPresets;
    this.comparisonTable = bundle.comparisonTable;
    this.integrationData = bundle.integrationData;
    this.allInOneArchModes = bundle.allInOneArchModes;
    this.allInOneBurnInPresets = bundle.allInOneBurnInPresets;
    this.allInOneProductVerdicts = bundle.allInOneProductVerdicts;
    this.allInOneRdRoadmap = bundle.allInOneRdRoadmap;
    this.htvPillars = bundle.htvPillars;
    this.htvPatents = bundle.htvPatents;
    this.htvRoiModel = bundle.htvRoiModel;
    this.htvTestTimePresets = bundle.htvTestTimePresets;

    this._state = simState || null;
    this._selectedModule = null;
    this._inspectorOpen = true;
    this._activeModal = null; // null | 'compare' | 'integration' | 'htv-proposal'
    this._studioTab = 'simulator'; // 'simulator' | 'verdicts' | 'roadmap'
    this._htvTab = 'architecture'; // 'architecture' | 'patents' | 'roi'
    this._activeCamPresetId = 'overview';
    this._lastCameraEquipKey = '';
    this._lastInspectorSig = '';
    this._lastHoverId = null;
    this._lastToastText = '';

    this._els = {};
    this._boundKeyDown = this._onKeyDown.bind(this);

    this._mountShell();
    this._bindEvents();

    if (simState) {
      this.sync(simState);
    }
  }

  _mountShell() {
    if (!this.container) return;

    this.container.innerHTML = `
      <div class="hud-shell">
        <!-- 1. TOP NAVIGATION BAR (6 Equipment Tabs + View Mode + 4 Actions) -->
        <header class="hud-topbar" role="banner">
          <div class="topbar-left">
            <div class="brand-chip" title="반도체 후공정 번인·6면 AVI·HYBRID-HTV 3D 시뮬레이터">
              <span class="brand-glyph" aria-hidden="true"></span>
              <span class="brand-text">BACKEND 3D</span>
            </div>

            <nav class="equip-tabs" role="tablist" aria-label="설비 선택">
              <button type="button" class="eq-tab eq-dm1600" data-equipment="dm1600ch" role="tab" title="DI DM1600CH DRAM 번인 (단축키 1)">
                <span class="eq-dot dot-dm1600"></span>
                <span class="eq-label">DM1600CH <small>(DRAM)</small></span>
              </button>
              <button type="button" class="eq-tab eq-dm1900" data-equipment="dm1900n" role="tab" title="DI DM1900N NAND MFT (단축키 2)">
                <span class="eq-dot dot-dm1900"></span>
                <span class="eq-label">DM1900N <small>(NAND)</small></span>
              </button>
              <button type="button" class="eq-tab eq-sq340" data-equipment="sq340hx" role="tab" title="Intekplus iPIS-SQ340HX 6면 AVI (단축키 3)">
                <span class="eq-dot dot-sq340"></span>
                <span class="eq-label">iPIS-SQ340HX <small>(AVI)</small></span>
              </button>
              <button type="button" class="eq-tab eq-line" data-equipment="line" role="tab" title="3공정 라인 연계 (단축키 4)">
                <span class="eq-tri-dots" aria-hidden="true"><i class="dot-dm1600"></i><i class="dot-handler"></i><i class="dot-sq340"></i></span>
                <span class="eq-label">3공정 라인</span>
              </button>
              <button type="button" class="eq-tab eq-allinone" data-equipment="allinone" role="tab" title="Project TRINITY-X1: 3공정 1대 통합 3D 컨셉 (단축키 5)">
                <span class="eq-label">⚡ 3공정 통합</span>
              </button>
              <button type="button" class="eq-tab eq-hybridhtv" data-equipment="hybridhtv" role="tab" title="HYBRID-HTV: 512P Handler + 32k Dual-Lane 6면 AVI 2-in-1 (단축키 6)">
                <span class="eq-label">🔥 HYBRID-HTV</span>
              </button>
            </nav>
          </div>

          <div class="topbar-right">
            <div class="segmented-ctrl" role="group" aria-label="뷰 모드">
              <button type="button" class="seg-btn" data-view-mode="normal" title="외관 모드 (단축키 V 순환)">외관</button>
              <button type="button" class="seg-btn" data-view-mode="cutaway" title="내부 투시 모드 (단축키 V 순환)">내부 투시</button>
              <button type="button" class="seg-btn" data-view-mode="exploded" title="분해도 모드 (단축키 V 순환)">분해도</button>
            </div>

            <div class="topbar-actions">
              <button type="button" class="action-btn action-compare" data-open-modal="compare" title="후공정 3설비(+핸들러) 사양 비교표">
                설비 비교표
              </button>
              <button type="button" class="action-btn action-integration" data-open-modal="integration" title="3공정 통합(All-in-One) 심층 타당성 검토 스튜디오">
                3공정 심층 검토
              </button>
              <button type="button" class="action-btn action-htv-proposal" data-open-modal="htv-proposal" title="HYBRID-HTV 2-in-1 기획서 · 5대 특허 · 3년 ROI 시뮬레이터">
                HYBRID-HTV 기획·특허·ROI
              </button>
              <button type="button" class="action-btn action-reset" data-action="reset-camera" title="카메라 시점 초기화 (단축키 R)">
                카메라 리셋
              </button>
            </div>
          </div>
        </header>

        <!-- FLOATING CLOSED-LOOP ALERT TOAST (HYBRID-HTV mode) -->
        <div class="hud-htv-toast" id="hud-htv-toast" hidden role="status" aria-live="polite">
          <span class="htv-toast-dot" aria-hidden="true"></span>
          <span class="htv-toast-text" id="hud-htv-toast-text"></span>
        </div>

        <!-- 2. RIGHT-SIDE COLLAPSIBLE SUBSYSTEM INSPECTOR -->
        <aside class="hud-inspector" id="hud-inspector" aria-label="서브시스템 인스펙터">
          <button type="button" class="inspector-edge-toggle" id="btn-toggle-inspector" title="모듈 인스펙터 접기/펼치기">
            <span class="edge-arrow" aria-hidden="true">›</span>
            <span class="edge-label">모듈 정보</span>
          </button>

          <div class="inspector-inner">
            <div class="inspector-header">
              <div class="inspector-head-text">
                <div class="inspector-kicker">SUBSYSTEM INSPECTOR</div>
                <h2 class="inspector-title" id="insp-header-title">설비 모듈 탐색기</h2>
              </div>
              <button type="button" class="icon-close-btn" data-action="collapse-inspector" title="패널 접기">✕</button>
            </div>

            <div class="inspector-scroll">
              <div class="inspector-detail" id="inspector-detail"></div>
              <div class="inspector-subsystems" id="inspector-subsystems"></div>
            </div>
          </div>
        </aside>

        <!-- 3. BOTTOM COMPACT CONTROL DOCK -->
        <footer class="hud-bottom-dock" id="hud-bottom-dock">
          <!-- Row 1: Context-Sensitive Equipment Controls & KPIs -->
          <div class="dock-context-row">
            <!-- Context A: Burn-In Controls (DM1600CH / DM1900N) -->
            <div class="ctx-panel ctx-burnin" id="ctx-burnin">
              <div class="ctx-controls">
                <div class="ctrl-group">
                  <span class="ctrl-label">온도 프로파일</span>
                  <div class="pill-group" id="bi-profile-pills" role="group" aria-label="번인 온도 프로파일">
                    ${this.burnInProfiles
                      .map(
                        (p) => `
                      <button
                        type="button"
                        class="pill-btn"
                        data-bi-profile="${escapeHtml(p.id)}"
                        title="${escapeHtml(p.descKo)}"
                      >${escapeHtml(p.labelKo)}</button>
                    `
                      )
                      .join('')}
                  </div>
                </div>

                <div class="ctrl-group ctrl-slider-group">
                  <span class="ctrl-label">목표</span>
                  <input
                    type="range"
                    class="hud-slider temp-slider"
                    id="bi-temp-slider"
                    min="-10"
                    max="150"
                    step="1"
                    value="125"
                    aria-label="번인 목표 온도"
                  />
                  <strong class="slider-val" id="bi-target-temp">+125°C</strong>
                </div>

                <button type="button" class="toggle-chip active" id="btn-bi-airflow" data-action="toggle-airflow" title="챔버 열기류 입자 표시 전환">
                  <span class="chip-led"></span>열기류
                </button>
              </div>

              <div class="kpi-strip">
                <div class="kpi-badge">
                  <span class="kpi-label">현재 온도</span>
                  <strong class="kpi-val temp-hot" id="kpi-bi-temp">+125.0°C</strong>
                </div>
                <div class="kpi-badge kpi-phase-badge">
                  <span class="kpi-label">공정 단계</span>
                  <strong class="kpi-val" id="kpi-bi-phase">번인 스트레스</strong>
                  <div class="mini-bar"><i id="kpi-bi-phase-bar" style="width:50%"></i></div>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">활성 슬롯</span>
                  <strong class="kpi-val" id="kpi-bi-slots">48 / 48</strong>
                </div>
                <div class="kpi-badge kpi-passfail">
                  <span class="kpi-label">누적 Pass / Fail</span>
                  <strong class="kpi-val">
                    <span class="val-good" id="kpi-bi-pass">0</span>
                    <span class="val-sep">/</span>
                    <span class="val-bad" id="kpi-bi-fail">0</span>
                  </strong>
                </div>
              </div>
            </div>

            <!-- Context B: 6-Side AVI Controls (iPIS-SQ340HX) -->
            <div class="ctx-panel ctx-avi" id="ctx-avi" hidden>
              <div class="ctx-controls">
                <div class="ctrl-group">
                  <span class="ctrl-label">패키지</span>
                  <div class="pill-group" id="avi-pkg-pills" role="group" aria-label="검사 패키지 타입">
                    ${this.aviPackageTypes
                      .map(
                        (pkg) => `
                      <button
                        type="button"
                        class="pill-btn"
                        data-avi-pkg="${escapeHtml(pkg.id)}"
                        title="${escapeHtml(pkg.descKo)}"
                      >${escapeHtml(pkg.labelKo)}</button>
                    `
                      )
                      .join('')}
                  </div>
                </div>

                <div class="ctrl-group">
                  <button type="button" class="toggle-chip active" id="btn-avi-optics" data-action="toggle-optics" title="6면 레이저·스트로브 광학 빔 표시 전환">
                    <span class="chip-led"></span>광학 빔
                  </button>
                  <button type="button" class="toggle-chip active" id="btn-avi-ai" data-action="toggle-ai" title="딥러닝 AI 결함 분류 엔진 전환">
                    <span class="chip-led"></span>딥러닝 AI
                  </button>
                </div>

                <div class="ctrl-group ctrl-slider-group">
                  <span class="ctrl-label">불량률</span>
                  <input
                    type="range"
                    class="hud-slider defect-slider"
                    id="avi-defect-slider"
                    min="0.2"
                    max="5.0"
                    step="0.1"
                    value="1.2"
                    aria-label="AVI 불량 발생률"
                  />
                  <strong class="slider-val" id="avi-defect-val">1.2%</strong>
                </div>
              </div>

              <div class="kpi-strip">
                <div class="kpi-badge">
                  <span class="kpi-label">실시간 UPH</span>
                  <strong class="kpi-val val-cyan" id="kpi-avi-uph">20,500</strong>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">검사 커버리지</span>
                  <strong class="kpi-val val-teal" id="kpi-avi-cov">6면 100%</strong>
                </div>
                <div class="kpi-badge kpi-bins">
                  <span class="kpi-label">Good / Rework / Reject</span>
                  <strong class="kpi-val">
                    <span class="val-good" id="kpi-avi-good">0</span>
                    <span class="val-sep">/</span>
                    <span class="val-warn" id="kpi-avi-rework">0</span>
                    <span class="val-sep">/</span>
                    <span class="val-bad" id="kpi-avi-reject">0</span>
                  </strong>
                </div>
                <div class="kpi-badge kpi-last-defect">
                  <span class="kpi-label">최근 검출 항목</span>
                  <strong class="kpi-val" id="kpi-avi-last">양품 통과 중</strong>
                </div>
              </div>
            </div>

            <!-- Context C: 3-Stage Line Flow Controls -->
            <div class="ctx-panel ctx-line" id="ctx-line" hidden>
              <div class="line-progress-strip">
                <button type="button" class="line-stage-pill stage-bi" data-camera-preset="line-burnin" title="① Burn-In 존으로 카메라 이동">
                  <div class="lsp-top">
                    <span class="lsp-step">① Burn-In</span>
                    <strong class="lsp-uph" id="line-uph-bi">512 UPH/대</strong>
                  </div>
                  <div class="lsp-bar"><i id="line-bar-0" style="width:40%"></i></div>
                </button>
                <span class="line-arrow" aria-hidden="true">→</span>
                <button type="button" class="line-stage-pill stage-hd" data-camera-preset="line-handler" title="② Final Test Handler 존으로 카메라 이동">
                  <div class="lsp-top">
                    <span class="lsp-step">② Handler <small>[기존 연계]</small></span>
                    <strong class="lsp-uph" id="line-uph-hd">35,000 UPH</strong>
                  </div>
                  <div class="lsp-bar"><i id="line-bar-1" style="width:65%"></i></div>
                </button>
                <span class="line-arrow" aria-hidden="true">→</span>
                <button type="button" class="line-stage-pill stage-avi" data-camera-preset="line-avi" title="③ 6-Side AVI 존으로 카메라 이동">
                  <div class="lsp-top">
                    <span class="lsp-step">③ 6-Side AVI</span>
                    <strong class="lsp-uph" id="line-uph-avi">20,500 UPH</strong>
                  </div>
                  <div class="lsp-bar"><i id="line-bar-2" style="width:55%"></i></div>
                </button>
              </div>

              <div class="kpi-strip line-kpi-strip">
                <div class="kpi-badge kpi-bottleneck">
                  <span class="kpi-label">라인 병목 구간</span>
                  <strong class="kpi-val val-warn" id="kpi-line-bottleneck">① Burn-In 택타임</strong>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">밸런싱 필요 수량</span>
                  <strong class="kpi-val val-cyan" id="kpi-line-ratio">BI 30대 : HD 1 : AVI 2</strong>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">WIP 버퍼</span>
                  <strong class="kpi-val" id="kpi-line-wip">12 Trays</strong>
                </div>
              </div>
            </div>

            <!-- Context D: Project TRINITY-X1 All-in-One 3D Controls -->
            <div class="ctx-panel ctx-allinone" id="ctx-allinone" hidden>
              <div class="ctx-controls">
                <div class="ctrl-group">
                  <div class="pill-group aio-arch-pills" role="group" aria-label="통합 아키텍처 전환">
                    <button type="button" class="pill-btn aio-pill-trinity" data-aio-arch="trinity" title="Zone A 다단 번인 타워 + 512P 코어 + 에어락 + 6면 AVI (3-in-1)">
                      TRINITY-X1 3-in-1
                    </button>
                    <button type="button" class="pill-btn aio-pill-hybrid" data-aio-arch="hybrid" title="외부 번인 팜 OHT 도킹 + [512P Handler + 6면 AVI] (2-in-1)">
                      HYBRID-HTV 2-in-1
                    </button>
                  </div>
                </div>

                <div class="ctrl-group">
                  <span class="ctrl-label">번인</span>
                  <div class="pill-group" role="group" aria-label="번인 시간 프리셋">
                    ${this.allInOneBurnInPresets
                      .map(
                        (p) => `
                      <button
                        type="button"
                        class="pill-btn"
                        data-aio-preset="${escapeHtml(p.id)}"
                        data-aio-min="${p.burnInMinutes}"
                        title="${escapeHtml(p.descKo)}"
                      >${escapeHtml(p.shortKo)}</button>
                    `
                      )
                      .join('')}
                  </div>
                </div>

                <div class="ctrl-group">
                  <button type="button" class="toggle-chip active" id="btn-aio-airlock" data-action="toggle-aio-airlock" title="Zone C 열 에어커튼 및 4점 에어스프링 진동 절연 전환">
                    <span class="chip-led"></span>에어락 절연
                  </button>
                  <button type="button" class="toggle-chip active" id="btn-aio-carrier" data-action="toggle-aio-carrier" title="Open-Top 유니버설 하이브리드 캐리어 전환 (3회→1회)">
                    <span class="chip-led"></span>공통 캐리어
                  </button>
                  <button type="button" class="toggle-chip active" id="btn-aio-viz" data-action="toggle-aio-viz" title="3D 열커튼 · 진동감쇠파 · 광학 레이저 가시화 전환">
                    <span class="chip-led"></span>절연 가시화
                  </button>
                </div>
              </div>

              <div class="kpi-strip">
                <div class="kpi-badge">
                  <span class="kpi-label">실효 UPH</span>
                  <strong class="kpi-val val-cyan" id="kpi-aio-uph">12,288</strong>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">시스템 OEE</span>
                  <strong class="kpi-val" id="kpi-aio-oee">54.8%</strong>
                </div>
                <div class="kpi-badge" id="kpi-aio-drift-box">
                  <span class="kpi-label">광학 드리프트</span>
                  <strong class="kpi-val val-good" id="kpi-aio-drift">0.80μm</strong>
                </div>
                <button
                  type="button"
                  class="kpi-badge kpi-verdict-btn tier-conditional"
                  id="kpi-aio-verdict-btn"
                  data-open-modal="integration"
                  title="클릭하여 타당성 심층 검토 스튜디오 열기"
                >
                  <span class="kpi-label">종합 판정 <em id="kpi-aio-score">66점</em></span>
                  <strong class="kpi-val" id="kpi-aio-verdict">조건부 가능</strong>
                </button>
              </div>
            </div>

            <!-- Context E: HYBRID-HTV Flagship 2-in-1 Controls -->
            <div class="ctx-panel ctx-hybridhtv" id="ctx-hybridhtv" hidden>
              <div class="ctx-controls">
                <div class="ctrl-group">
                  <div class="pill-group" role="group" aria-label="핸들러 테스트 온도">
                    ${HTV_TEMP_PRESETS.map(
                      (p) => `
                      <button
                        type="button"
                        class="pill-btn"
                        data-htv-temp="${p.temp}"
                        title="${escapeHtml(p.title)}"
                      >${escapeHtml(p.label)}</button>
                    `
                    ).join('')}
                  </div>
                </div>

                <div class="ctrl-group">
                  <span class="ctrl-label htv-tt-lbl">Test</span>
                  <div class="pill-group" role="group" aria-label="512P ATE 테스트 시간">
                    ${(this.htvTestTimePresets || [
                      { sec: 15, shortKo: '15s', descKo: '고속 DRAM (15s)' },
                      { sec: 54, shortKo: '54s', descKo: '표준 512P (54s)' },
                      { sec: 90, shortKo: '90s', descKo: '장시간 NAND (90s)' },
                    ])
                      .map(
                        (p) => `
                      <button
                        type="button"
                        class="pill-btn"
                        data-htv-testtime="${p.sec}"
                        title="${escapeHtml(p.descKo || p.labelKo || `${p.sec}s`)}"
                      >${escapeHtml(p.shortKo || `${p.sec}s`)}</button>
                    `
                      )
                      .join('')}
                  </div>
                </div>

                <div class="ctrl-group">
                  <button type="button" class="toggle-chip active" id="btn-htv-duallane" data-action="toggle-htv-duallane" title="Dual-Lane 32,000 UPH (1:1 정합) vs Single-Lane 20,000 UPH 전환">
                    <span class="chip-led"></span>Dual-32k
                  </button>
                  <button type="button" class="toggle-chip active" id="btn-htv-closedloop" data-action="toggle-htv-closedloop" title="AVI-소켓 Closed-Loop 4.2초 자동 마스킹 전환">
                    <span class="chip-led"></span>Closed-Loop
                  </button>
                  <button type="button" class="toggle-chip" id="btn-htv-bypass" data-action="toggle-htv-bypass" title="AVI PM 시 12-Tray 스마트 버퍼 & 전면 바이패스 언로더 가동">
                    <span class="chip-led"></span>바이패스
                  </button>
                  <button type="button" class="toggle-chip active" id="btn-htv-curtain" data-action="toggle-htv-curtain" title="-70°C 노점 초건조 N₂ 제습 에어커튼 ON/OFF">
                    <span class="chip-led"></span>제습
                  </button>
                </div>

                <div class="ctrl-group">
                  <button type="button" class="htv-inject-btn" id="btn-htv-inject" data-action="inject-htv-defect" title="512P 핸들러 특정 소켓에 물리적 볼 눌림/치핑 불량 주입 → Closed-Loop 역추적 실증">
                    ⚡ 소켓 불량 주입
                  </button>
                  <button type="button" class="htv-reset-btn" id="btn-htv-reset" data-action="reset-htv-sockets" title="차단된 소켓 자동 세정 및 마스킹 초기화">
                    🔄 세정
                  </button>
                </div>
              </div>

              <div class="kpi-strip">
                <div class="kpi-badge kpi-htv-phase-badge">
                  <span class="kpi-label">ATE 단계</span>
                  <strong class="kpi-val val-cyan" id="kpi-htv-phase">512P TEST</strong>
                </div>
                <div class="kpi-badge">
                  <span class="kpi-label">실효 UPH · OEE</span>
                  <strong class="kpi-val">
                    <span class="val-cyan" id="kpi-htv-uph">32,000</span>
                    <span class="val-sep">·</span>
                    <span class="val-good" id="kpi-htv-oee">93.8%</span>
                  </strong>
                </div>
                <div class="kpi-badge" id="kpi-htv-dew-box">
                  <span class="kpi-label">결로 마진</span>
                  <strong class="kpi-val val-good" id="kpi-htv-dew">+38.0°C SAFE</strong>
                </div>
                <div class="kpi-badge kpi-htv-defense">
                  <span class="kpi-label">차단 / 방어</span>
                  <strong class="kpi-val">
                    <span class="val-warn" id="kpi-htv-masked">0개</span>
                    <span class="val-sep">/</span>
                    <span class="val-good" id="kpi-htv-saved">0칩</span>
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Row 2: Shared Transport & Dynamic Camera Angle Presets -->
          <div class="dock-transport-row">
            <div class="transport-left">
              <button type="button" class="play-btn is-playing" id="btn-play-pause" data-action="toggle-play" title="시뮬레이션 재생 / 일시정지 (Space)">
                <span class="play-icon" id="play-icon">⏸</span>
                <span class="play-label" id="play-label">가동 중</span>
              </button>

              <div class="speed-control">
                <span class="ctrl-label">배속</span>
                <input
                  type="range"
                  class="hud-slider speed-slider"
                  id="dock-speed-slider"
                  min="0.25"
                  max="20"
                  step="0.25"
                  value="1"
                  aria-label="시뮬레이션 속도 배율"
                />
                <strong class="speed-readout" id="dock-speed-val">1.0x</strong>
                <div class="speed-quick-pills" role="group" aria-label="빠른 배속 선택">
                  ${SPEED_QUICK_PRESETS.map(
                    (sp) => `<button type="button" class="sq-btn" data-speed="${sp}">${sp}x</button>`
                  ).join('')}
                </div>
              </div>
            </div>

            <div class="transport-right">
              <span class="ctrl-label cam-label">시점</span>
              <div class="cam-preset-pills" id="dock-cam-presets" role="group" aria-label="카메라 프리셋"></div>
              <span class="shortcut-hint" title="단축키: Space 재생/정지 · 1~6 설비 전환 · V 뷰모드 순환 · R 카메라 리셋 · Esc 닫기">Space · 1-6 · V · R</span>
            </div>
          </div>
        </footer>

        <!-- 4. FLOATING HOVER TOOLTIP -->
        <div class="hud-hover-tooltip" id="hud-hover-tooltip" hidden role="status" aria-live="polite"></div>

        <!-- 5. ENGINEERING MODALS BACKDROP -->
        <div class="hud-modal-backdrop" id="hud-modal-backdrop" hidden role="dialog" aria-modal="true">
          <div class="hud-modal-dialog" id="hud-modal-dialog"></div>
        </div>
      </div>
    `;

    const q = (sel) => this.container.querySelector(sel);
    this._els = {
      htvToast: q('#hud-htv-toast'),
      htvToastText: q('#hud-htv-toast-text'),
      inspector: q('#hud-inspector'),
      inspHeaderTitle: q('#insp-header-title'),
      inspDetail: q('#inspector-detail'),
      inspSubsystems: q('#inspector-subsystems'),
      ctxBurnIn: q('#ctx-burnin'),
      ctxAvi: q('#ctx-avi'),
      ctxLine: q('#ctx-line'),
      ctxAllInOne: q('#ctx-allinone'),
      ctxHybridHtv: q('#ctx-hybridhtv'),
      biTempSlider: q('#bi-temp-slider'),
      biTargetTemp: q('#bi-target-temp'),
      btnBiAirflow: q('#btn-bi-airflow'),
      kpiBiTemp: q('#kpi-bi-temp'),
      kpiBiPhase: q('#kpi-bi-phase'),
      kpiBiPhaseBar: q('#kpi-bi-phase-bar'),
      kpiBiSlots: q('#kpi-bi-slots'),
      kpiBiPass: q('#kpi-bi-pass'),
      kpiBiFail: q('#kpi-bi-fail'),
      btnAviOptics: q('#btn-avi-optics'),
      btnAviAi: q('#btn-avi-ai'),
      aviDefectSlider: q('#avi-defect-slider'),
      aviDefectVal: q('#avi-defect-val'),
      kpiAviUph: q('#kpi-avi-uph'),
      kpiAviCov: q('#kpi-avi-cov'),
      kpiAviGood: q('#kpi-avi-good'),
      kpiAviRework: q('#kpi-avi-rework'),
      kpiAviReject: q('#kpi-avi-reject'),
      kpiAviLast: q('#kpi-avi-last'),
      lineUphBi: q('#line-uph-bi'),
      lineUphHd: q('#line-uph-hd'),
      lineUphAvi: q('#line-uph-avi'),
      lineBar0: q('#line-bar-0'),
      lineBar1: q('#line-bar-1'),
      lineBar2: q('#line-bar-2'),
      kpiLineBottleneck: q('#kpi-line-bottleneck'),
      kpiLineRatio: q('#kpi-line-ratio'),
      kpiLineWip: q('#kpi-line-wip'),
      btnAioAirlock: q('#btn-aio-airlock'),
      btnAioCarrier: q('#btn-aio-carrier'),
      btnAioViz: q('#btn-aio-viz'),
      kpiAioUph: q('#kpi-aio-uph'),
      kpiAioOee: q('#kpi-aio-oee'),
      kpiAioDriftBox: q('#kpi-aio-drift-box'),
      kpiAioDrift: q('#kpi-aio-drift'),
      kpiAioVerdictBtn: q('#kpi-aio-verdict-btn'),
      kpiAioScore: q('#kpi-aio-score'),
      kpiAioVerdict: q('#kpi-aio-verdict'),
      btnHtvDualLane: q('#btn-htv-duallane'),
      btnHtvClosedLoop: q('#btn-htv-closedloop'),
      btnHtvBypass: q('#btn-htv-bypass'),
      btnHtvCurtain: q('#btn-htv-curtain'),
      kpiHtvPhase: q('#kpi-htv-phase'),
      kpiHtvUph: q('#kpi-htv-uph'),
      kpiHtvOee: q('#kpi-htv-oee'),
      kpiHtvDewBox: q('#kpi-htv-dew-box'),
      kpiHtvDew: q('#kpi-htv-dew'),
      kpiHtvMasked: q('#kpi-htv-masked'),
      kpiHtvSaved: q('#kpi-htv-saved'),
      btnPlayPause: q('#btn-play-pause'),
      playIcon: q('#play-icon'),
      playLabel: q('#play-label'),
      speedSlider: q('#dock-speed-slider'),
      speedVal: q('#dock-speed-val'),
      camPresetsWrap: q('#dock-cam-presets'),
      hoverTooltip: q('#hud-hover-tooltip'),
      modalBackdrop: q('#hud-modal-backdrop'),
      modalDialog: q('#hud-modal-dialog'),
    };
  }

  _bindEvents() {
    if (!this.container) return;

    this.container.addEventListener('click', (e) => {
      const target = e.target;

      // Equipment switch tabs
      const eqBtn = target.closest('[data-equipment]');
      if (eqBtn) {
        const eqId = eqBtn.dataset.equipment;
        this._activeCamPresetId = eqId === 'line' ? 'line-overview' : 'overview';
        this.callbacks.setEquipment?.(eqId);
        return;
      }

      // View mode segmented buttons
      const viewBtn = target.closest('[data-view-mode]');
      if (viewBtn) {
        this.callbacks.setViewMode?.(viewBtn.dataset.viewMode);
        return;
      }

      // Open modals
      const modalTrigger = target.closest('[data-open-modal]');
      if (modalTrigger) {
        this._openModal(modalTrigger.dataset.openModal);
        return;
      }

      // Modal actions
      const modalAct = target.closest('[data-modal-action]');
      if (modalAct) {
        const act = modalAct.dataset.modalAction;
        if (act === 'close') this._closeModal();
        if (act === 'goto-line') {
          this._closeModal();
          this._activeCamPresetId = 'line-overview';
          this.callbacks.setEquipment?.('line');
        }
        if (act === 'goto-allinone') {
          this._closeModal();
          this._activeCamPresetId = 'overview';
          this.callbacks.setEquipment?.('allinone');
        }
        if (act === 'goto-hybridhtv') {
          this._closeModal();
          this._activeCamPresetId = 'overview';
          this.callbacks.setEquipment?.('hybridhtv');
        }
        return;
      }

      // Feasibility Studio sub-tabs
      const studioTabBtn = target.closest('[data-studio-tab]');
      if (studioTabBtn) {
        this._studioTab = studioTabBtn.dataset.studioTab || 'simulator';
        this._renderIntegrationModal();
        return;
      }

      // HYBRID-HTV Proposal modal sub-tabs
      const htvTabBtn = target.closest('[data-htv-tab]');
      if (htvTabBtn) {
        this._htvTab = htvTabBtn.dataset.htvTab || 'architecture';
        this._renderHtvProposalModal();
        return;
      }

      // HYBRID-HTV ROI quick line buttons
      const htvRoiBtn = target.closest('[data-htv-roi-lines]');
      if (htvRoiBtn) {
        this.callbacks.setHtvRoiLines?.(Number(htvRoiBtn.dataset.htvRoiLines));
        return;
      }

      // Studio interactive controls
      const studioArch = target.closest('[data-studio-arch]');
      if (studioArch) {
        this.callbacks.setAllInOneArch?.(studioArch.dataset.studioArch);
        return;
      }

      const studioPreset = target.closest('[data-studio-preset]');
      if (studioPreset) {
        this.callbacks.applyAllInOnePreset?.(studioPreset.dataset.studioPreset);
        return;
      }

      const studioToggle = target.closest('[data-studio-toggle]');
      if (studioToggle) {
        const key = studioToggle.dataset.studioToggle;
        if (key === 'airlock') this.callbacks.toggleAllInOneAirlock?.();
        if (key === 'carrier') this.callbacks.toggleAllInOneCarrier?.();
        return;
      }

      // Benchmark scenario one-click apply
      const benchBtn = target.closest('[data-bench-idx]');
      if (benchBtn) {
        const scenario = getBenchmarkScenario(Number(benchBtn.dataset.benchIdx));
        if (scenario?.apply) {
          const a = scenario.apply;
          if (a.archMode) this.callbacks.setAllInOneArch?.(a.archMode);
          if (a.presetId) {
            this.callbacks.applyAllInOnePreset?.(a.presetId);
          } else {
            if (typeof a.burnInMinutes === 'number') this.callbacks.setAllInOneBurnInMin?.(a.burnInMinutes);
            if (typeof a.capacity === 'number') this.callbacks.setAllInOneCapacity?.(a.capacity);
          }
          if (typeof a.airlock === 'boolean') this.callbacks.toggleAllInOneAirlock?.(a.airlock);
          if (typeof a.carrier === 'boolean') this.callbacks.toggleAllInOneCarrier?.(a.carrier);
          this._studioTab = 'simulator';
          this._renderIntegrationModal();
        }
        return;
      }

      // Modal equipment quick jump
      const modalEq = target.closest('[data-modal-equipment]');
      if (modalEq) {
        const eqId = modalEq.dataset.modalEquipment;
        this._closeModal();
        this._activeCamPresetId = 'overview';
        this.callbacks.setEquipment?.(eqId);
        return;
      }

      // Modal backdrop outside click
      if (target === this._els.modalBackdrop) {
        this._closeModal();
        return;
      }

      // Inspector toggle
      if (target.closest('#btn-toggle-inspector')) {
        this._setInspectorOpen(!this._inspectorOpen);
        return;
      }

      // Subsystem chip click -> focus camera on module
      const subBtn = target.closest('[data-module-id]');
      if (subBtn) {
        const modId = subBtn.dataset.moduleId;
        const eqId = subBtn.dataset.equipmentId;
        this.callbacks.selectModule?.(modId, eqId);
        return;
      }

      // Burn-in profile preset
      const biProfileBtn = target.closest('[data-bi-profile]');
      if (biProfileBtn) {
        this.callbacks.setBurnInProfile?.(biProfileBtn.dataset.biProfile);
        return;
      }

      // AVI package type pill
      const aviPkgBtn = target.closest('[data-avi-pkg]');
      if (aviPkgBtn) {
        this.callbacks.setAviPackageType?.(aviPkgBtn.dataset.aviPkg);
        return;
      }

      // Line Burn-In type toggle
      const lineBiBtn = target.closest('[data-line-burnin]');
      if (lineBiBtn) {
        this.callbacks.setLineBurnInType?.(lineBiBtn.dataset.lineBurnin);
        return;
      }

      // All-in-One bottom dock architecture toggle & burn-in presets
      const aioArchBtn = target.closest('[data-aio-arch]');
      if (aioArchBtn) {
        this.callbacks.setAllInOneArch?.(aioArchBtn.dataset.aioArch);
        return;
      }

      const aioPresetBtn = target.closest('[data-aio-preset]');
      if (aioPresetBtn) {
        this.callbacks.applyAllInOnePreset?.(aioPresetBtn.dataset.aioPreset);
        return;
      }

      // HYBRID-HTV temperature presets
      const htvTempBtn = target.closest('[data-htv-temp]');
      if (htvTempBtn) {
        this.callbacks.setHtvTemp?.(Number(htvTempBtn.dataset.htvTemp));
        return;
      }

      // HYBRID-HTV 512P ATE Test Time presets
      const htvTestBtn = target.closest('[data-htv-testtime]');
      if (htvTestBtn) {
        this.callbacks.setHtvTestTime?.(Number(htvTestBtn.dataset.htvTesttime));
        return;
      }

      // Camera presets
      const camBtn = target.closest('[data-camera-preset]');
      if (camBtn) {
        const presetId = camBtn.dataset.cameraPreset;
        this._activeCamPresetId = presetId;
        this._updateActiveCamPresetHighlight();
        this.callbacks.setCameraPreset?.(presetId);
        return;
      }

      // Quick speed buttons
      const spBtn = target.closest('[data-speed]');
      if (spBtn) {
        this.callbacks.setSpeed?.(Number(spBtn.dataset.speed));
        return;
      }

      // Named generic actions
      const actBtn = target.closest('[data-action]');
      if (actBtn) {
        const action = actBtn.dataset.action;
        if (action === 'reset-camera') {
          this._activeCamPresetId =
            this._state?.activeEquipment === 'line' ? 'line-overview' : 'overview';
          this._updateActiveCamPresetHighlight();
          this.callbacks.resetCamera?.();
        } else if (action === 'collapse-inspector') {
          this._setInspectorOpen(false);
        } else if (action === 'clear-selection') {
          this.selectModule(null);
          this.callbacks.selectModule?.(null, null);
        } else if (action === 'toggle-play') {
          this.callbacks.togglePlay?.();
        } else if (action === 'toggle-airflow') {
          this.callbacks.toggleBurnInAirflow?.();
        } else if (action === 'toggle-optics') {
          this.callbacks.toggleAviOptics?.();
        } else if (action === 'toggle-ai') {
          this.callbacks.toggleAviAi?.();
        } else if (action === 'toggle-aio-airlock') {
          this.callbacks.toggleAllInOneAirlock?.();
        } else if (action === 'toggle-aio-carrier') {
          this.callbacks.toggleAllInOneCarrier?.();
        } else if (action === 'toggle-aio-viz') {
          this.callbacks.toggleAllInOneViz?.();
        } else if (action === 'toggle-htv-duallane') {
          this.callbacks.toggleHtvDualLane?.();
        } else if (action === 'toggle-htv-closedloop') {
          this.callbacks.toggleHtvClosedLoop?.();
        } else if (action === 'toggle-htv-bypass') {
          this.callbacks.toggleHtvBypass?.();
        } else if (action === 'toggle-htv-curtain') {
          this.callbacks.toggleHtvDryCurtain?.();
        } else if (action === 'inject-htv-defect') {
          this.callbacks.injectHtvSocketDefect?.();
        } else if (action === 'reset-htv-sockets') {
          this.callbacks.resetHtvSockets?.();
        }
      }
    });

    // Delegated range inputs inside modals (Feasibility Studio & HYBRID-HTV ROI)
    this._els.modalDialog?.addEventListener('input', (e) => {
      const id = e.target?.id;
      if (id === 'st-slider-bimin') {
        this.callbacks.setAllInOneBurnInMin?.(Number(e.target.value));
      } else if (id === 'st-slider-bicap') {
        this.callbacks.setAllInOneCapacity?.(Number(e.target.value));
      } else if (id === 'htv-roi-slider') {
        this.callbacks.setHtvRoiLines?.(Number(e.target.value));
      }
    });

    // Bottom Dock Range Sliders
    this._els.biTempSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (this._els.biTargetTemp) this._els.biTargetTemp.textContent = formatTempC(val);
      this.callbacks.setBurnInTemp?.(val);
    });

    this._els.aviDefectSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (this._els.aviDefectVal) this._els.aviDefectVal.textContent = `${val.toFixed(1)}%`;
      this.callbacks.setAviDefectRate?.(val);
    });

    this._els.speedSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (this._els.speedVal) this._els.speedVal.textContent = formatSpeed(val);
      this.callbacks.setSpeed?.(val);
    });

    window.addEventListener('keydown', this._boundKeyDown);
  }

  _onKeyDown(e) {
    if (e.key === 'Escape') {
      if (this._activeModal) {
        this._closeModal();
      } else if (this._selectedModule) {
        this.selectModule(null);
        this.callbacks.selectModule?.(null, null);
      }
    }
  }

  _setInspectorOpen(open) {
    this._inspectorOpen = Boolean(open);
    this._els.inspector?.classList.toggle('is-collapsed', !this._inspectorOpen);
  }

  _renderIntegrationModal() {
    if (!this._els.modalDialog) return;
    const aio = this._state?.allinone || {};
    this._els.modalDialog.innerHTML = buildIntegrationModalHTML({
      aio,
      studioTab: this._studioTab,
      archModes: this.allInOneArchModes,
      burnInPresets: this.allInOneBurnInPresets,
      productVerdicts: this.allInOneProductVerdicts,
      rdRoadmap: this.allInOneRdRoadmap,
      feasibilityData: this.integrationData,
    });
    if (this._studioTab === 'simulator') {
      updateIntegrationStudioInPlace(this._els.modalDialog, aio);
    }
  }

  _renderHtvProposalModal() {
    if (!this._els.modalDialog) return;
    const htv = this._state?.hybridhtv || {};
    this._els.modalDialog.innerHTML = buildHtvProposalModalHTML({
      htv,
      htvTab: this._htvTab,
      pillars: this.htvPillars,
      patents: this.htvPatents,
      roiModel: this.htvRoiModel,
    });
    if (this._htvTab === 'roi') {
      updateHtvRoiModalInPlace(this._els.modalDialog, htv, this.htvRoiModel);
    }
  }

  _openModal(type) {
    this._activeModal = type;
    if (!this._els.modalBackdrop || !this._els.modalDialog) return;

    if (type === 'compare') {
      this._els.modalDialog.innerHTML = buildComparisonModalHTML(this.comparisonTable);
    } else if (type === 'integration') {
      this._renderIntegrationModal();
    } else if (type === 'htv-proposal') {
      this._renderHtvProposalModal();
    }
    this._els.modalBackdrop.hidden = false;
  }

  _closeModal() {
    this._activeModal = null;
    if (this._els.modalBackdrop) {
      this._els.modalBackdrop.hidden = true;
    }
  }

  _resolveModuleInfo(moduleInfo) {
    if (!moduleInfo) return null;
    if (typeof moduleInfo === 'string') {
      return getModuleMetadata(moduleInfo) || { id: moduleInfo, name: moduleInfo };
    }
    const id = moduleInfo.id || moduleInfo.moduleId;
    const eqId = moduleInfo.equipmentId || null;
    const catalogMeta = id ? getModuleMetadata(id, eqId) : null;
    if (catalogMeta) {
      return { ...catalogMeta, ...moduleInfo, id: catalogMeta.id, equipmentId: catalogMeta.equipmentId };
    }
    return {
      ...moduleInfo,
      id: id || 'unknown',
      name: moduleInfo.name || id || '서브시스템',
    };
  }

  /**
   * Public contract: selects a 3D module, opens the right inspector, and highlights its chip.
   */
  selectModule(moduleInfo) {
    const resolved = this._resolveModuleInfo(moduleInfo);
    this._selectedModule = resolved;
    if (resolved) {
      this._setInspectorOpen(true);
    }
    this._lastInspectorSig = '';
    if (this._state) {
      this._syncInspector(this._state);
    } else {
      this._syncInspector({
        activeEquipment: resolved?.equipmentId || 'dm1600ch',
        selectedModuleId: resolved?.id || null,
        line: { activeBurnInType: 'dm1600ch' },
      });
    }
  }

  /**
   * Public contract: shows or hides lightweight cursor-anchored hover tooltip.
   */
  setHoverInfo(moduleInfo, screenPos) {
    const tip = this._els.hoverTooltip;
    if (!tip) return;

    if (!moduleInfo || !screenPos) {
      if (!tip.hidden) tip.hidden = true;
      this._lastHoverId = null;
      return;
    }

    const resolved = this._resolveModuleInfo(moduleInfo);
    if (!resolved) {
      tip.hidden = true;
      return;
    }

    const hoverKey = `${resolved.equipmentId || ''}:${resolved.id}`;
    if (hoverKey !== this._lastHoverId) {
      tip.innerHTML = buildHoverTooltipHTML(resolved, this.equipmentSpecs);
      this._lastHoverId = hoverKey;
    }

    tip.hidden = false;

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const offsetX = 16;
    const offsetY = 14;
    const tipW = tip.offsetWidth || 200;
    const tipH = tip.offsetHeight || 30;

    let x = (Number(screenPos.x) || 0) + offsetX;
    let y = (Number(screenPos.y) || 0) - tipH - 8;

    if (x + tipW > vw - 12) {
      x = Math.max(12, (Number(screenPos.x) || 0) - tipW - offsetX);
    }
    if (y < 64) {
      y = Math.min(vh - tipH - 12, (Number(screenPos.y) || 0) + offsetY);
    }

    tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  /**
   * Public contract: synchronizes all HUD controls, KPIs, camera presets, inspector, and open modals.
   */
  sync(simState) {
    if (!simState || !this.container) return;
    this._state = simState;

    const activeEq = simState.activeEquipment || 'dm1600ch';
    const viewMode = simState.viewMode || 'normal';

    if (simState.selectedModuleId !== undefined) {
      const currId = this._selectedModule?.id || null;
      if (simState.selectedModuleId !== currId) {
        this._selectedModule = simState.selectedModuleId
          ? this._resolveModuleInfo({
              id: simState.selectedModuleId,
              equipmentId: simState.selectedEquipmentId || (activeEq !== 'line' ? activeEq : null),
            })
          : null;
      }
    }

    // 1. Topbar tabs & view mode
    this.container.querySelectorAll('[data-equipment]').forEach((btn) => {
      const isAct = btn.dataset.equipment === activeEq;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    this.container.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.viewMode === viewMode);
    });

    // 2. Context-sensitive bottom dock panel visibility
    const isBurnIn = activeEq === 'dm1600ch' || activeEq === 'dm1900n';
    const isAvi = activeEq === 'sq340hx';
    const isLine = activeEq === 'line';
    const isAllInOne = activeEq === 'allinone';
    const isHybridHtv = activeEq === 'hybridhtv';

    if (this._els.ctxBurnIn) this._els.ctxBurnIn.hidden = !isBurnIn;
    if (this._els.ctxAvi) this._els.ctxAvi.hidden = !isAvi;
    if (this._els.ctxLine) this._els.ctxLine.hidden = !isLine;
    if (this._els.ctxAllInOne) this._els.ctxAllInOne.hidden = !isAllInOne;
    if (this._els.ctxHybridHtv) this._els.ctxHybridHtv.hidden = !isHybridHtv;

    if (isBurnIn) this._syncBurnIn(simState);
    if (isAvi) this._syncAvi(simState);
    if (isLine) this._syncLine(simState);
    if (isAllInOne) this._syncAllInOne(simState);
    if (isHybridHtv) {
      this._syncHybridHtv(simState);
    } else if (this._els.htvToast && !this._els.htvToast.hidden) {
      this._els.htvToast.hidden = true;
    }

    // 3. Transport controls & dynamic camera presets
    this._syncTransport(simState);
    this._syncCameraPresets(simState);

    // 4. Right-side subsystem inspector (only re-renders on structural change)
    this._syncInspector(simState);

    // 5. Live in-place sync for open interactive studio modals & ATE oscilloscope
    if (isHybridHtv && simState.hybridhtv) {
      updateHtvAteMonitorInPlace(this._els.inspDetail, simState.hybridhtv);
    }
    if (this._activeModal === 'integration' && this._studioTab === 'simulator' && simState.allinone) {
      updateIntegrationStudioInPlace(this._els.modalDialog, simState.allinone);
    }
    if (this._activeModal === 'htv-proposal' && this._htvTab === 'roi' && simState.hybridhtv) {
      updateHtvRoiModalInPlace(this._els.modalDialog, simState.hybridhtv, this.htvRoiModel);
    }
  }

  _syncBurnIn(simState) {
    const bi = simState.burnIn || {};
    const targetTemp = Number(bi.targetTempC ?? 125);
    const currentTemp = Number(bi.currentTempC ?? targetTemp);
    const profileId = bi.profileId || '';

    this.container.querySelectorAll('[data-bi-profile]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.biProfile === profileId);
    });

    if (this._els.biTempSlider && document.activeElement !== this._els.biTempSlider) {
      this._els.biTempSlider.value = String(Math.round(targetTemp));
    }
    if (this._els.biTargetTemp) {
      this._els.biTargetTemp.textContent = formatTempC(targetTemp);
    }

    if (this._els.btnBiAirflow) {
      const on = bi.showAirflow !== false;
      this._els.btnBiAirflow.classList.toggle('active', on);
      this._els.btnBiAirflow.setAttribute('aria-pressed', String(on));
    }

    if (this._els.kpiBiTemp) {
      this._els.kpiBiTemp.textContent = formatTempExact(currentTemp);
      this._els.kpiBiTemp.className = `kpi-val ${getTempClass(currentTemp)}`;
    }

    if (this._els.kpiBiPhase) {
      const phaseKey = String(bi.phase || 'STRESS').toUpperCase();
      this._els.kpiBiPhase.textContent = PHASE_LABELS_KO[phaseKey] || phaseKey;
    }

    if (this._els.kpiBiPhaseBar) {
      const pct = Math.max(0, Math.min(100, Math.round((Number(bi.phaseProgress) || 0) * 100)));
      this._els.kpiBiPhaseBar.style.width = `${pct}%`;
    }

    if (this._els.kpiBiSlots) {
      const total = bi.totalSlots ?? (simState.activeEquipment === 'dm1900n' ? 24 : 48);
      const active = bi.activeSlots ?? total;
      this._els.kpiBiSlots.textContent = `${active} / ${total}`;
    }

    if (this._els.kpiBiPass) this._els.kpiBiPass.textContent = formatInt(bi.passCount);
    if (this._els.kpiBiFail) this._els.kpiBiFail.textContent = formatInt(bi.failCount);
  }

  _syncAvi(simState) {
    const avi = simState.avi || {};
    const pkgType = avi.packageType || 'bga-lff';
    const defectRate = Number(avi.defectRatePct ?? 1.2);

    this.container.querySelectorAll('[data-avi-pkg]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.aviPkg === pkgType);
    });

    if (this._els.btnAviOptics) {
      const on = avi.showOptics !== false;
      this._els.btnAviOptics.classList.toggle('active', on);
      this._els.btnAviOptics.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnAviAi) {
      const on = avi.deepLearningAi !== false;
      this._els.btnAviAi.classList.toggle('active', on);
      this._els.btnAviAi.setAttribute('aria-pressed', String(on));
    }

    if (this._els.aviDefectSlider && document.activeElement !== this._els.aviDefectSlider) {
      this._els.aviDefectSlider.value = String(defectRate.toFixed(1));
    }
    if (this._els.aviDefectVal) {
      this._els.aviDefectVal.textContent = `${defectRate.toFixed(1)}%`;
    }

    if (this._els.kpiAviUph) this._els.kpiAviUph.textContent = formatInt(avi.liveUph ?? avi.uphTarget ?? 20500);
    if (this._els.kpiAviCov) this._els.kpiAviCov.textContent = avi.coverageLabel || '6면 100%';
    if (this._els.kpiAviGood) this._els.kpiAviGood.textContent = formatInt(avi.goodCount);
    if (this._els.kpiAviRework) this._els.kpiAviRework.textContent = formatInt(avi.reworkCount);
    if (this._els.kpiAviReject) this._els.kpiAviReject.textContent = formatInt(avi.rejectCount);
    if (this._els.kpiAviLast) {
      const side = avi.lastDefectSide ? `[${avi.lastDefectSide}] ` : '';
      const txt = avi.lastDefect ? `${side}${avi.lastDefect}` : '양품 정상 통과 중';
      this._els.kpiAviLast.textContent = txt;
      this._els.kpiAviLast.title = txt;
    }
  }

  _syncLine(simState) {
    const line = simState.line || {};
    const biUph = Number(line.burnInEffectiveUph ?? 512);
    const hdUph = Number(line.handlerUph ?? 35000);
    const aviUph = Number(line.aviUph ?? 20500);
    const prog = Array.isArray(line.stageProgress) ? line.stageProgress : [0.35, 0.65, 0.55];

    if (this._els.lineUphBi) this._els.lineUphBi.textContent = `${formatInt(biUph)} UPH/대`;
    if (this._els.lineUphHd) this._els.lineUphHd.textContent = `${formatInt(hdUph)} UPH`;
    if (this._els.lineUphAvi) this._els.lineUphAvi.textContent = `${formatInt(aviUph)} UPH`;

    const bars = [this._els.lineBar0, this._els.lineBar1, this._els.lineBar2];
    bars.forEach((bar, i) => {
      if (bar) {
        const pct = Math.max(4, Math.min(100, Math.round((Number(prog[i]) || 0) * 100)));
        bar.style.width = `${pct}%`;
      }
    });

    if (this._els.kpiLineBottleneck) {
      const rawBn = String(line.bottleneckStage || 'burn-in');
      const bnMap = {
        'burn-in': '① Burn-In (배치 택타임)',
        handler: '② Handler (512P)',
        avi: '③ 6-Side AVI',
      };
      this._els.kpiLineBottleneck.textContent = bnMap[rawBn.toLowerCase()] || rawBn;
    }

    if (this._els.kpiLineRatio) {
      const biUnits = Math.max(1, Math.round(Number(line.burnInUnitsNeeded ?? 30)));
      const aviUnits = Math.max(1, Math.round((hdUph / Math.max(1, aviUph)) * 10) / 10);
      this._els.kpiLineRatio.textContent = `BI ${biUnits}대 : HD 1 : AVI ${aviUnits}`;
    }

    if (this._els.kpiLineWip) {
      this._els.kpiLineWip.textContent = `${formatInt(line.wipBufferTrays ?? 12)} Trays`;
    }
  }

  _syncAllInOne(simState) {
    const aio = simState.allinone || {};
    const mode = aio.archMode || 'trinity';
    const biMin = Number(aio.burnInMinutes ?? 30);

    this.container.querySelectorAll('[data-aio-arch]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.aioArch === mode);
    });

    this.container.querySelectorAll('[data-aio-preset]').forEach((btn) => {
      const pMin = Number(btn.dataset.aioMin);
      btn.classList.toggle('active', pMin === biMin);
    });

    if (this._els.btnAioAirlock) {
      const on = aio.useAirlockIsolation !== false;
      this._els.btnAioAirlock.classList.toggle('active', on);
      this._els.btnAioAirlock.classList.toggle('is-warn-off', !on);
      this._els.btnAioAirlock.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnAioCarrier) {
      const on = aio.useUniversalCarrier !== false;
      this._els.btnAioCarrier.classList.toggle('active', on);
      this._els.btnAioCarrier.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnAioViz) {
      const on = aio.showIsolationViz !== false;
      this._els.btnAioViz.classList.toggle('active', on);
      this._els.btnAioViz.setAttribute('aria-pressed', String(on));
    }

    if (this._els.kpiAioUph) this._els.kpiAioUph.textContent = formatInt(aio.systemUph);

    if (this._els.kpiAioOee) {
      const oee = Number(aio.systemOeePct ?? 0);
      this._els.kpiAioOee.textContent = `${oee.toFixed(1)}%`;
      this._els.kpiAioOee.className = `kpi-val ${oee >= 75 ? 'val-good' : oee >= 45 ? 'val-warn' : 'val-bad'}`;
    }

    const drift = Number(aio.opticalDriftUm ?? 0.8);
    const driftPass = aio.opticalDriftPass !== false;
    if (this._els.kpiAioDrift) {
      this._els.kpiAioDrift.textContent = `${drift.toFixed(2)}μm ${driftPass ? 'OK' : 'FAIL'}`;
      this._els.kpiAioDrift.className = `kpi-val ${driftPass ? 'val-good' : 'val-bad'}`;
    }
    if (this._els.kpiAioDriftBox) {
      this._els.kpiAioDriftBox.classList.toggle('kpi-fail-alert', !driftPass);
    }

    const tier = aio.verdictTier || 'conditional';
    if (this._els.kpiAioVerdictBtn) {
      this._els.kpiAioVerdictBtn.className = `kpi-badge kpi-verdict-btn tier-${tier}`;
    }
    if (this._els.kpiAioScore) {
      this._els.kpiAioScore.textContent = `${Math.round(aio.feasibilityScore ?? 0)}점`;
    }
    if (this._els.kpiAioVerdict) {
      const shortV =
        tier === 'go' ? '권장 (고효율)' : tier === 'conditional' ? '조건부 가능' : '비추천 (병목/간섭)';
      this._els.kpiAioVerdict.textContent = shortV;
      this._els.kpiAioVerdict.title = aio.verdictReason || aio.verdict || '';
    }
  }

  _syncHybridHtv(simState) {
    const htv = simState.hybridhtv || {};
    const tempC = Math.round(Number(htv.handlerTempC ?? -40));
    const testSec = Math.round(Number(htv.testTimeSec ?? 54));

    this.container.querySelectorAll('[data-htv-temp]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.htvTemp) === tempC);
    });

    this.container.querySelectorAll('[data-htv-testtime]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.htvTesttime) === testSec);
    });

    if (this._els.kpiHtvPhase) {
      const phMap = {
        INDEX: { txt: 'INDEX', cls: 'val-cyan' },
        CONTACT: { txt: '512P 가압', cls: 'val-warn' },
        DC_AC_TEST: { txt: '512P TEST', cls: 'val-good' },
        BIN_SORT: { txt: 'BIN SORT', cls: 'val-violet' },
      };
      const meta = phMap[String(htv.testPhase || 'DC_AC_TEST').toUpperCase()] || phMap.DC_AC_TEST;
      this._els.kpiHtvPhase.textContent = meta.txt;
      this._els.kpiHtvPhase.className = `kpi-val ${meta.cls}`;
    }

    if (this._els.btnHtvDualLane) {
      const on = htv.dualLaneAvi !== false;
      this._els.btnHtvDualLane.classList.toggle('active', on);
      this._els.btnHtvDualLane.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnHtvClosedLoop) {
      const on = htv.closedLoopEnabled !== false;
      this._els.btnHtvClosedLoop.classList.toggle('active', on);
      this._els.btnHtvClosedLoop.classList.toggle('is-warn-off', !on);
      this._els.btnHtvClosedLoop.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnHtvBypass) {
      const on = Boolean(htv.aviBypassMode);
      this._els.btnHtvBypass.classList.toggle('active', on);
      this._els.btnHtvBypass.classList.toggle('is-bypass-on', on);
      this._els.btnHtvBypass.setAttribute('aria-pressed', String(on));
    }

    if (this._els.btnHtvCurtain) {
      const on = htv.airlockDryCurtain !== false;
      this._els.btnHtvCurtain.classList.toggle('active', on);
      this._els.btnHtvCurtain.classList.toggle('is-warn-off', !on);
      this._els.btnHtvCurtain.setAttribute('aria-pressed', String(on));
    }

    if (this._els.kpiHtvUph) {
      this._els.kpiHtvUph.textContent = formatInt(htv.effectiveUph ?? 32000);
    }

    if (this._els.kpiHtvOee) {
      const oee = Number(htv.systemOeePct ?? 93.8);
      this._els.kpiHtvOee.textContent = `${oee.toFixed(1)}%`;
      this._els.kpiHtvOee.className = `kpi-val ${oee >= 88 ? 'val-good' : oee >= 72 ? 'val-warn' : 'val-bad'}`;
    }

    const dewMargin = Number(htv.dewPointMarginC ?? 38.0);
    const isRisk = String(htv.condensationRisk || 'SAFE').toUpperCase() === 'RISK';
    if (this._els.kpiHtvDew) {
      this._els.kpiHtvDew.textContent = `${dewMargin >= 0 ? '+' : ''}${dewMargin.toFixed(1)}°C ${isRisk ? 'RISK' : 'SAFE'}`;
      this._els.kpiHtvDew.className = `kpi-val ${isRisk ? 'val-bad' : 'val-good'}`;
    }
    if (this._els.kpiHtvDewBox) {
      this._els.kpiHtvDewBox.classList.toggle('kpi-fail-alert', isRisk);
    }

    const maskedCount = Array.isArray(htv.maskedSites) ? htv.maskedSites.length : 0;
    if (this._els.kpiHtvMasked) this._els.kpiHtvMasked.textContent = `${maskedCount}개`;
    if (this._els.kpiHtvSaved) this._els.kpiHtvSaved.textContent = `${formatInt(htv.savedChipsTotal)}칩`;

    // Floating Closed-Loop / Bypass / Condensation Alert Toast
    const alertTxt = String(htv.lastAlertText || '').trim();
    const toast = this._els.htvToast;
    if (toast) {
      if (!alertTxt) {
        toast.hidden = true;
      } else {
        toast.hidden = false;
        if (alertTxt !== this._lastToastText) {
          this._lastToastText = alertTxt;
          if (this._els.htvToastText) this._els.htvToastText.textContent = alertTxt;
          let tone = 'toast-info';
          if (alertTxt.includes('CLOSED-LOOP')) tone = 'toast-closedloop';
          else if (alertTxt.includes('경고') || alertTxt.includes('RISK') || alertTxt.includes('OPEN-LOOP')) tone = 'toast-danger';
          else if (alertTxt.includes('바이패스')) tone = 'toast-bypass';
          toast.className = `hud-htv-toast ${tone}`;
        }
      }
    }
  }

  _syncTransport(simState) {
    const playing = simState.playing !== false;
    const speed = Number(simState.speed ?? 1);

    if (this._els.btnPlayPause) this._els.btnPlayPause.classList.toggle('is-playing', playing);
    if (this._els.playIcon) this._els.playIcon.textContent = playing ? '⏸' : '▶';
    if (this._els.playLabel) this._els.playLabel.textContent = playing ? '가동 중' : '일시정지';

    if (this._els.speedSlider && document.activeElement !== this._els.speedSlider) {
      this._els.speedSlider.value = String(speed);
    }
    if (this._els.speedVal) {
      this._els.speedVal.textContent = formatSpeed(speed);
      this._els.speedVal.classList.toggle('is-turbo', speed >= 10);
    }

    this.container.querySelectorAll('[data-speed]').forEach((btn) => {
      const s = Number(btn.dataset.speed);
      btn.classList.toggle('active', Math.abs(s - speed) < 0.05);
    });
  }

  _syncCameraPresets(simState) {
    const activeEq = simState.activeEquipment || 'dm1600ch';
    const rawFromCb = this.callbacks.getCameraPresets?.();
    const fallbackPresets =
      activeEq === 'line'
        ? this.lineCameraPresets
        : this.equipmentSpecs[activeEq]?.cameraPresets || [];

    const source =
      Array.isArray(rawFromCb) && rawFromCb.length > 0
        ? rawFromCb
        : rawFromCb && typeof rawFromCb === 'object' && !Array.isArray(rawFromCb)
          ? Object.entries(rawFromCb).map(([id, val]) => ({ id, ...(val || {}) }))
          : Array.isArray(simState.cameraPresets) && simState.cameraPresets.length > 0
            ? simState.cameraPresets
            : fallbackPresets;

    const key = `${activeEq}:${source.map((p) => p.id).join(',')}`;
    if (key === this._lastCameraEquipKey) return;
    this._lastCameraEquipKey = key;

    if (!this._els.camPresetsWrap) return;

    const firstId = source[0]?.id || 'overview';
    if (!source.some((p) => p.id === this._activeCamPresetId)) {
      this._activeCamPresetId = firstId;
    }

    this._els.camPresetsWrap.innerHTML = source
      .map(
        (p) => `
        <button
          type="button"
          class="cam-pill ${p.id === this._activeCamPresetId ? 'active' : ''}"
          data-camera-preset="${escapeHtml(p.id)}"
        >${escapeHtml(p.labelKo || p.label || p.id)}</button>
      `
      )
      .join('');
  }

  _updateActiveCamPresetHighlight() {
    this._els.camPresetsWrap?.querySelectorAll('[data-camera-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cameraPreset === this._activeCamPresetId);
    });
  }

  _syncInspector(simState) {
    const activeEq = simState.activeEquipment || 'dm1600ch';
    const lineBi = simState.line?.activeBurnInType || 'dm1600ch';
    const selectedId = this._selectedModule?.id || simState.selectedModuleId || '';
    const aioKey =
      activeEq === 'allinone'
        ? `${simState.allinone?.archMode || ''}:${simState.allinone?.verdictTier || ''}:${Math.round(simState.allinone?.feasibilityScore ?? 0)}`
        : '';
    const htvKey =
      activeEq === 'hybridhtv'
        ? `${simState.hybridhtv?.dualLaneAvi ? 1 : 0}:${simState.hybridhtv?.aviBypassMode ? 1 : 0}:${simState.hybridhtv?.maskedSites?.length || 0}:${simState.hybridhtv?.savedChipsTotal || 0}:${Math.round((simState.hybridhtv?.systemOeePct ?? 0) * 10)}`
        : '';
    const sig = `${activeEq}|${selectedId}|${lineBi}|${aioKey}|${htvKey}`;

    if (sig === this._lastInspectorSig) return;
    this._lastInspectorSig = sig;

    if (this._els.inspHeaderTitle) {
      if (activeEq === 'line') {
        this._els.inspHeaderTitle.textContent = '3공정 라인 모듈 탐색기';
      } else if (activeEq === 'allinone') {
        this._els.inspHeaderTitle.textContent = 'TRINITY-X1 3공정 통합 모듈';
      } else if (activeEq === 'hybridhtv') {
        this._els.inspHeaderTitle.textContent = 'HYBRID-HTV 2-in-1 모듈';
      } else {
        const eq = this.equipmentSpecs[activeEq];
        this._els.inspHeaderTitle.textContent = eq ? `${eq.shortName} 모듈 탐색기` : '설비 모듈 탐색기';
      }
    }

    if (this._els.inspDetail) {
      this._els.inspDetail.innerHTML = buildInspectorDetailHTML({
        activeEquipment: activeEq,
        selectedModule: this._selectedModule,
        equipmentSpecs: this.equipmentSpecs,
        lineBurnInType: lineBi,
        allinoneState: simState.allinone || null,
        hybridHtvState: simState.hybridhtv || null,
      });
    }

    if (this._els.inspSubsystems) {
      this._els.inspSubsystems.innerHTML = buildSubsystemListHTML({
        activeEquipment: activeEq,
        selectedModuleId: selectedId,
        equipmentSpecs: this.equipmentSpecs,
        lineBurnInType: lineBi,
      });
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._boundKeyDown);
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}
