/**
 * Engineering Reference Modals & Interactive Feasibility Studio
 * for the Semiconductor Backend Test & AVI 3D Simulator:
 *  1) 후공정 3설비(+핸들러) 사양 비교표 모달 (compare)
 *  2) 3공정 통합 심층 검토 — Engineering Feasibility Studio (integration)
 */

import {
  EQUIPMENT_COMPARISON_TABLE,
  INTEGRATION_FEASIBILITY_DATA,
  ALLINONE_ARCH_MODES,
  ALLINONE_BURNIN_PRESETS,
  ALLINONE_PRODUCT_VERDICTS,
  ALLINONE_RD_ROADMAP,
} from '../data/equipmentSpecs.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInt(n) {
  return Math.max(0, Math.round(Number(n) || 0)).toLocaleString('ko-KR');
}

const FOUR_PHYSICAL_WALLS = [
  {
    num: 'WALL 01',
    titleKo: '택타임 · 처리량 30~60× 불균형',
    severity: 'CRITICAL',
    formula: 'U_BI = (N_DUT × 60) / T_BI',
    detailKo:
      '6,144 DUT 기준 240분 DRAM 번인 시 실효 1,536 UPH에 불과해 32k 핸들러(95% 유휴)와 22k AVI(93% 유휴)가 극심한 유휴 병목에 빠집니다. 단시간 번인(≤30~60분)에서만 3-in-1 밸런스가 성립합니다.',
  },
  {
    num: 'WALL 02',
    titleKo: '125°C 열풍 · 55kN 프레스 진동 vs ≤2.0μm 광학',
    severity: 'HIGH',
    formula: 'ΔL = α·L·ΔT  |  T_v = 1 / |1 - (f/f_n)²|',
    detailKo:
      '일체 프레임 결합 시 열팽창 + 55kN 512P 압착 충격으로 광학 드리프트가 9.4μm(허용치 4.7배)까지 치솟습니다. 에어락(노점 -70°C) + 4점 1.8Hz 에어스프링 분리 석정반(-45.7dB) 적용 시 0.8μm로 충족됩니다.',
  },
  {
    num: 'WALL 03',
    titleKo: '캐리어 3단 변환 병목 (BIB ↔ Test Tray ↔ JEDEC)',
    severity: 'MED-HIGH',
    formula: 'Swaps: 3회 (Legacy) → 1회 (Open-Top Boat)',
    detailKo:
      '기존 BIB·테스트 트레이·JEDEC 트레이 간 3회 P&P 이송은 칩 에지 치핑·볼 휨 리스크와 부가 설비를 유발합니다. 상·하면 광학 개구형 Open-Top 하이브리드 캐리어로 1회 출하 적재로 단축합니다.',
  },
  {
    num: 'WALL 04',
    titleKo: '직렬 가동률 결합 (Series OEE) & CoT',
    severity: 'HIGH',
    formula: 'A_series = 0.98 × 0.94 × 0.96 = 88.4%',
    detailKo:
      '3개 공정을 무버퍼 직렬 결합하면 어느 한 곳의 잼·소켓 세정이 전체 라인을 멈추게 합니다. 양산 메모리에서는 Burn-In을 외부 OHT 팜으로 분리한 HYBRID-HTV(2-in-1)가 OEE ~89%·CoT 86으로 최우위입니다.',
  },
];

const BENCHMARK_SCENARIOS = [
  {
    name: '15분 고속 HBM/KGD',
    arch: 'TRINITY-X1 3-in-1',
    bi: '15분 / 6,144',
    uph: '22,000',
    oee: '~86%',
    drift: '0.80μm PASS',
    cot: '84',
    verdict: '권장',
    tier: 'go',
    apply: { archMode: 'trinity', presetId: 'hbm-15m', airlock: true, carrier: true },
  },
  {
    name: '30분 단시간 BI (기본)',
    arch: 'TRINITY-X1 3-in-1',
    bi: '30분 / 6,144',
    uph: '12,288',
    oee: '~48%',
    drift: '0.80μm PASS',
    cot: '119',
    verdict: '조건부 가능',
    tier: 'conditional',
    apply: { archMode: 'trinity', burnInMinutes: 30, capacity: 6144, airlock: true, carrier: true },
  },
  {
    name: '240분 표준 DRAM',
    arch: 'TRINITY-X1 3-in-1',
    bi: '240분 / 6,144',
    uph: '1,536',
    oee: '~6%',
    drift: '0.80μm PASS',
    cot: '480',
    verdict: '비추천',
    tier: 'nogo',
    apply: { archMode: 'trinity', presetId: 'dram-240m', airlock: true, carrier: true },
  },
  {
    name: '절연 에어락 OFF (간섭)',
    arch: 'TRINITY-X1 3-in-1',
    bi: '30분 / 6,144',
    uph: '12,288',
    oee: '~31%',
    drift: '9.40μm FAIL',
    cot: '149',
    verdict: '비추천',
    tier: 'nogo',
    apply: { archMode: 'trinity', burnInMinutes: 30, capacity: 6144, airlock: false, carrier: true },
  },
  {
    name: 'HYBRID-HTV (양산 최적)',
    arch: 'HYBRID-HTV 2-in-1',
    bi: '외부 BI 팜 OHT',
    uph: '22,000',
    oee: '~90%',
    drift: '0.65μm PASS',
    cot: '86',
    verdict: '권장 (최적)',
    tier: 'go',
    apply: { archMode: 'hybrid', presetId: 'dram-240m', airlock: true, carrier: true },
  },
];

/**
 * Builds the HTML for the "후공정 3설비(+핸들러) 사양 비교표" modal.
 */
export function buildComparisonModalHTML(comparisonData = EQUIPMENT_COMPARISON_TABLE) {
  const table = comparisonData?.columns ? comparisonData : EQUIPMENT_COMPARISON_TABLE;

  const summaryCards = [
    {
      key: 'dm1600ch',
      name: 'DI DM1600CH',
      tag: 'DRAM 번인 (MBT)',
      accent: '#fb923c',
      desc: '48 BIB 슬롯(4랙×12) 대용량 DRAM 모니터링 번인 챔버. RT~150°C(옵션 -10°C) 강제 대류로 3,000~6,000 DUT 초기 불량을 가속 스크리닝.',
      actionLabel: 'DM1600CH 3D 보기',
    },
    {
      key: 'dm1900n',
      name: 'DI DM1900N',
      tag: 'NAND / eMCP MFT',
      accent: '#14b8a6',
      desc: '독립 멀티존(4~6존) · 24 플렉스 슬롯(1:1 드라이버, 144 I/O/슬롯). 다품종 NAND/UFS 고속 신뢰성·기능 테스트 동시 운용.',
      actionLabel: 'DM1900N 3D 보기',
    },
    {
      key: 'handler',
      name: 'M6242P / STH-5800',
      tag: '기존 핸들러 연계',
      accent: '#38bdf8',
      desc: '512P 초고병렬 파이널 테스트 핸들러(29k~42.2k UPH, -60~+160°C). 별도 구축된 상세 3D 시뮬레이터와 공정 라인 연계.',
      href: '../memory-handler-3d-sim/index.html',
      actionLabel: '핸들러 시뮬레이터 ↗',
    },
    {
      key: 'sq340hx',
      name: 'iPIS-SQ340HX',
      tag: '6면 AVI (HEXA)',
      accent: '#22d3ee',
      desc: 'Top 2D/3D 무아레 + 4-Side 프리즘 + Bottom 3D 솔더볼 6면 전수 검사(15k~25k UPH BGA). 석정반 제진 + 딥러닝 AI 과검 저감.',
      actionLabel: 'SQ340HX 3D 보기',
    },
  ];

  return `
    <div class="modal-header">
      <div class="modal-title-group">
        <span class="modal-kicker">BACKEND EQUIPMENT SPECIFICATION MATRIX</span>
        <h2>후공정 3설비(+파이널 핸들러) 사양 비교표</h2>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="modal-violet-btn" data-modal-action="goto-allinone">
          ⚡ TRINITY-X1 3D 통합 컨셉
        </button>
        <button type="button" class="modal-accent-btn" data-modal-action="goto-line">
          3공정 라인 연계
        </button>
        <button type="button" class="modal-close-btn" data-modal-action="close" aria-label="닫기">✕</button>
      </div>
    </div>

    <div class="modal-body">
      <div class="cmp-cards-grid">
        ${summaryCards
          .map(
            (c) => `
          <div class="cmp-card" style="--card-accent:${c.accent}">
            <div class="cmp-card-top">
              <span class="cmp-dot" style="background:${c.accent}"></span>
              <strong>${escapeHtml(c.name)}</strong>
              <span class="cmp-tag">${escapeHtml(c.tag)}</span>
            </div>
            <p class="cmp-card-desc">${escapeHtml(c.desc)}</p>
            <div class="cmp-card-foot">
              ${
                c.href
                  ? `<a class="cmp-jump-link" href="${escapeHtml(c.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.actionLabel)}</a>`
                  : `<button type="button" class="cmp-jump-btn" data-modal-equipment="${escapeHtml(c.key)}">${escapeHtml(c.actionLabel)}</button>`
              }
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="modal-table-wrap">
        <table class="eng-table">
          <thead>
            <tr>
              <th style="width:14%">비교 항목</th>
              ${table.columns
                .map(
                  (col) => `
                <th style="width:21.5%; border-bottom: 2px solid ${col.accent}">
                  <div class="th-col-title">
                    <span class="cmp-dot" style="background:${col.accent}"></span>
                    <span>${escapeHtml(col.title)}</span>
                  </div>
                  <div class="th-col-sub">${escapeHtml(col.subtitle)}</div>
                </th>
              `
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${table.rows
              .map(
                (row) => `
              <tr>
                <td class="cell-cat">${escapeHtml(row.label)}</td>
                ${table.columns
                  .map(
                    (col) => `
                  <td>${escapeHtml(row[col.key] || '-')}</td>
                `
                  )
                  .join('')}
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="cmp-diff-strip">
        <div class="cmp-diff-title">DI DM1600CH (MBT) vs DM1900N (MFT) 핵심 차별점</div>
        <div class="cmp-diff-items">
          <span><strong>DM1600CH:</strong> 대량 DRAM 단일 로트 극대화 (48슬롯 · 트윈 공유 챔버 · ~6,000 DUT)</span>
          <span><strong>DM1900N:</strong> 다품종 고속 NAND/eMCP 유연성 (24슬롯 · 1:1 드라이버 · 144 I/O/슬롯 · 독립 4~6열존)</span>
        </div>
      </div>
    </div>

    <div class="modal-footer">
      <span>※ 치수 및 3D 모델 스케일: 1 unit = 1m 기준 (제조사 공개 사양 + 클린룸 동급 공학 추정치 병기)</span>
      <span>연계 핸들러 상세 시뮬레이터: <code>../memory-handler-3d-sim</code></span>
    </div>
  `;
}

/**
 * Builds the interactive "3공정 통합 심층 검토 — Engineering Feasibility Studio" modal.
 * Live sliders/toggles sync 2-way with simState.allinone via UIManager.syncIntegrationStudioModal().
 */
export function buildIntegrationModalHTML({
  aio = {},
  studioTab = 'simulator',
  archModes = ALLINONE_ARCH_MODES,
  burnInPresets = ALLINONE_BURNIN_PRESETS,
  productVerdicts = ALLINONE_PRODUCT_VERDICTS,
  rdRoadmap = ALLINONE_RD_ROADMAP,
  feasibilityData = INTEGRATION_FEASIBILITY_DATA,
} = {}) {
  const mode = aio.archMode || 'trinity';
  const biMin = Number(aio.burnInMinutes ?? 30);
  const biCap = Number(aio.burnInCapacityDuts ?? 6144);
  const useCarrier = aio.useUniversalCarrier !== false;
  const useAirlock = aio.useAirlockIsolation !== false;
  const tier = aio.verdictTier || 'conditional';

  const simulatorTabHtml = `
    <!-- Interactive Parameter Control Deck (Synced 2-way with 3D TRINITY-X1) -->
    <section class="studio-ctrl-deck" aria-label="통합 설비 실시간 파라미터 조정">
      <div class="studio-ctrl-top">
        <div class="studio-arch-switch" role="group" aria-label="통합 아키텍처 선택">
          ${archModes
            .map(
              (m) => `
            <button
              type="button"
              class="studio-arch-btn ${mode === m.id ? 'active' : ''}"
              data-studio-arch="${escapeHtml(m.id)}"
              style="--arch-accent:${m.accent}"
              title="${escapeHtml(m.descKo)}"
            >
              <span class="cmp-dot" style="background:${m.accent}"></span>
              <span>${escapeHtml(m.shortKo)}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <div class="studio-preset-pills" role="group" aria-label="번인 시나리오 프리셋">
          ${burnInPresets
            .map(
              (p) => `
            <button
              type="button"
              class="studio-preset-btn ${biMin === p.burnInMinutes && biCap === p.burnInCapacityDuts ? 'active' : ''}"
              data-studio-preset="${escapeHtml(p.id)}"
              title="${escapeHtml(p.descKo)}"
            >${escapeHtml(p.labelKo)}</button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="studio-sliders-row">
        <label class="studio-slider-box">
          <div class="studio-slider-head">
            <span>번인 스트레스 시간 (Burn-In Time)</span>
            <strong id="st-val-bimin">${biMin}분 (${(biMin / 60).toFixed(1)}h)</strong>
          </div>
          <input
            type="range"
            class="studio-range range-bi"
            id="st-slider-bimin"
            min="15"
            max="720"
            step="5"
            value="${biMin}"
          />
          <div class="studio-range-ticks"><span>15분 (HBM)</span><span>60분 (단시간)</span><span>240분 (DRAM)</span><span>720분 (HTOL)</span></div>
        </label>

        <label class="studio-slider-box">
          <div class="studio-slider-head">
            <span>번인 타워 동시 수용량 (Capacity)</span>
            <strong id="st-val-bicap">${formatInt(biCap)} DUT</strong>
          </div>
          <input
            type="range"
            class="studio-range range-cap"
            id="st-slider-bicap"
            min="1024"
            max="16384"
            step="512"
            value="${biCap}"
          />
          <div class="studio-range-ticks"><span>1,024</span><span>6,144 (표준)</span><span>12,288</span><span>16,384 DUT</span></div>
        </label>

        <div class="studio-toggles-box">
          <button
            type="button"
            class="studio-toggle-btn ${useAirlock ? 'active' : 'is-off'}"
            id="st-btn-airlock"
            data-studio-toggle="airlock"
          >
            <span class="chip-led"></span>
            <div class="st-tog-text">
              <strong>열·진동 에어락 &amp; 분리 석정반</strong>
              <small id="st-sub-airlock">${useAirlock ? 'ON · 드라이 에어커튼 + 1.8Hz 에어스프링' : 'OFF · 직결 프레임 열/진동 간섭 발생!'}</small>
            </div>
          </button>

          <button
            type="button"
            class="studio-toggle-btn ${useCarrier ? 'active' : ''}"
            id="st-btn-carrier"
            data-studio-toggle="carrier"
          >
            <span class="chip-led"></span>
            <div class="st-tog-text">
              <strong>Open-Top 유니버설 하이브리드 캐리어</strong>
              <small id="st-sub-carrier">${useCarrier ? 'ON · 캐리어 전환 3회 → 1회 단축' : 'OFF · BIB↔TestTray↔JEDEC 3회 변환'}</small>
            </div>
          </button>
        </div>
      </div>
    </section>

    <!-- Live Verdict Hero Banner -->
    <section class="studio-verdict-banner tier-${escapeHtml(tier)}" id="st-verdict-banner">
      <div class="svb-score-box">
        <span class="svb-score-label">FEASIBILITY SCORE</span>
        <div class="svb-score-num"><strong id="st-score-num">${Math.round(aio.feasibilityScore ?? 62)}</strong><small>/100</small></div>
      </div>
      <div class="svb-main">
        <div class="svb-top-row">
          <span class="svb-tier-pill" id="st-verdict-text">${escapeHtml(aio.verdict || '조건부 가능 (단시간 BI 특화)')}</span>
          <span class="svb-mode-tag" id="st-mode-tag">${mode === 'trinity' ? 'TRINITY-X1 3-in-1' : mode === 'hybrid' ? 'HYBRID-HTV 2-in-1' : 'OHT 분리 연계 기준선'}</span>
        </div>
        <p class="svb-reason" id="st-verdict-reason">${escapeHtml(aio.verdictReason || '')}</p>
      </div>
    </section>

    <!-- Live 6-Gauge Telemetry Matrix -->
    <section class="studio-gauges-grid">
      <div class="sg-card">
        <div class="sg-head">
          <span class="sg-label">시스템 실효 처리량 (UPH)</span>
          <span class="sg-tag" id="st-bottleneck-tag">병목: Burn-In</span>
        </div>
        <div class="sg-big-val val-cyan" id="st-sys-uph">${formatInt(aio.systemUph)} <small>UPH</small></div>
        <div class="sg-bar-track"><i id="st-bar-uph" style="width:56%; background:#22d3ee"></i></div>
        <div class="sg-sub" id="st-uph-sub">BI 실효 ${formatInt(aio.biEffectiveUph)} / FT 32k / AVI 22k</div>
      </div>

      <div class="sg-card">
        <div class="sg-head">
          <span class="sg-label">통합 시스템 OEE (직렬 가동률)</span>
          <span class="sg-tag">목표 ≥ 85%</span>
        </div>
        <div class="sg-big-val" id="st-oee-val">${Number(aio.systemOeePct ?? 50).toFixed(1)}%</div>
        <div class="sg-bar-track"><i id="st-bar-oee" style="width:50%; background:#4ade80"></i></div>
        <div class="sg-sub">직렬 가용성 × 처리량 밸런스 × 광학 수율</div>
      </div>

      <div class="sg-card">
        <div class="sg-head">
          <span class="sg-label">후단 설비 유휴율 (Idle Loss)</span>
          <span class="sg-tag">낮을수록 우수</span>
        </div>
        <div class="sg-dual-bars">
          <div class="sg-mini-row">
            <span>Handler 유휴</span>
            <strong id="st-idle-hd">${Number(aio.handlerIdlePct ?? 61.6).toFixed(1)}%</strong>
          </div>
          <div class="sg-bar-track"><i id="st-bar-idle-hd" style="width:62%; background:#fb923c"></i></div>
          <div class="sg-mini-row">
            <span>6면 AVI 유휴</span>
            <strong id="st-idle-avi">${Number(aio.aviIdlePct ?? 44.1).toFixed(1)}%</strong>
          </div>
          <div class="sg-bar-track"><i id="st-bar-idle-avi" style="width:44%; background:#f59e0b"></i></div>
        </div>
      </div>

      <div class="sg-card" id="st-card-drift">
        <div class="sg-head">
          <span class="sg-label">6면 광학 드리프트 (열·55kN 진동)</span>
          <span class="sg-pass-badge is-pass" id="st-drift-badge">PASS ≤2.0μm</span>
        </div>
        <div class="sg-big-val" id="st-drift-val">${Number(aio.opticalDriftUm ?? 0.8).toFixed(2)} <small>μm</small></div>
        <div class="sg-bar-track sg-drift-track">
          <i id="st-bar-drift" style="width:12%; background:#22c55e"></i>
          <span class="sg-threshold-mark" title="허용 한계 2.0μm"></span>
        </div>
        <div class="sg-sub">허용 기준 ≤ 2.0μm (3D 무아레·볼 공면도)</div>
      </div>

      <div class="sg-card">
        <div class="sg-head">
          <span class="sg-label">상대 테스트 원가 (CoT Index)</span>
          <span class="sg-tag">분리 3대 = 100</span>
        </div>
        <div class="sg-big-val" id="st-cot-val">${Math.round(aio.cotIndex ?? 112)}</div>
        <div class="sg-bar-track"><i id="st-bar-cot" style="width:45%; background:#38bdf8"></i></div>
        <div class="sg-sub" id="st-cot-sub">100 미만 시 원가 절감 · 외부 BI 필요 ${aio.externalBiChambersNeeded ?? 2}대</div>
      </div>

      <div class="sg-card">
        <div class="sg-head">
          <span class="sg-label">설비 풋프린트 &amp; 캐리어 전환</span>
          <span class="sg-tag" id="st-swap-tag">전환 ${aio.carrierSwaps ?? 1}회</span>
        </div>
        <div class="sg-big-val val-violet" id="st-fp-val">${Number(aio.footprintM2 ?? 8.14).toFixed(2)} <small>m²</small></div>
        <div class="sg-bar-track"><i id="st-bar-fp" style="width:50%; background:#a78bfa"></i></div>
        <div class="sg-sub" id="st-fp-sub">분리 16.5m² 대비 ${Number(aio.footprintSavingPct ?? 50.7).toFixed(1)}% 절감</div>
      </div>
    </section>

    <!-- 4 Physical Walls Compact Breakdown -->
    <section class="int-section">
      <div class="int-section-head">
        <h3>3공정 1대 통합의 4대 물리적 장벽 (First-Principles Physics)</h3>
        <span class="int-section-sub">위 슬라이더·토글 조작 시 4대 장벽의 정량 영향이 위 게이지에 실시간 반영됩니다</span>
      </div>
      <div class="walls-grid">
        ${FOUR_PHYSICAL_WALLS.map((w) => {
          const sevCls =
            w.severity === 'CRITICAL' ? 'sev-critical' : w.severity === 'HIGH' ? 'sev-high' : 'sev-med';
          return `
            <article class="wall-card ${sevCls}">
              <div class="wall-top">
                <span class="wall-num">${escapeHtml(w.num)}</span>
                <span class="sev-badge ${sevCls}">${escapeHtml(w.severity)}</span>
              </div>
              <h4>${escapeHtml(w.titleKo)}</h4>
              <code class="wall-formula">${escapeHtml(w.formula)}</code>
              <p>${escapeHtml(w.detailKo)}</p>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;

  const verdictsTabHtml = `
    <section class="int-section">
      <div class="int-section-head">
        <h3>반도체 제품군별 Go / Conditional / No-Go 판정 매트릭스</h3>
        <span class="int-section-sub">품종별 번인 소요시간과 칩 ASP에 따라 최적 아키텍처가 명확히 갈립니다</span>
      </div>
      <div class="modal-table-wrap">
        <table class="eng-table verdict-table">
          <thead>
            <tr>
              <th style="width:20%">대상 제품군</th>
              <th style="width:14%">대표 번인 시간</th>
              <th style="width:22%">권장 최적 아키텍처</th>
              <th style="width:14%">3-in-1 판정</th>
              <th style="width:30%">핵심 공학 근거</th>
            </tr>
          </thead>
          <tbody>
            ${productVerdicts
              .map(
                (v) => `
              <tr>
                <td class="cell-cat">${escapeHtml(v.segment)}</td>
                <td class="mono-cell">${escapeHtml(v.burnInTime)}</td>
                <td><strong>${escapeHtml(v.recommendedArch)}</strong></td>
                <td><span class="tier-pill tier-${escapeHtml(v.tier)}">${escapeHtml(v.trinityVerdict)}</span></td>
                <td>${escapeHtml(v.reason)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="int-section">
      <div class="int-section-head">
        <h3>대표 시나리오 벤치마크 (클릭 시 실시간 시뮬레이터로 즉시 적용)</h3>
        <span class="int-section-sub">표준 DRAM 240분 vs 단시간 HBM 15분 vs HYBRID-HTV 2-in-1 비교</span>
      </div>
      <div class="modal-table-wrap">
        <table class="eng-table bench-table">
          <thead>
            <tr>
              <th>시나리오</th>
              <th>아키텍처</th>
              <th>번인 조건</th>
              <th>실효 UPH</th>
              <th>OEE</th>
              <th>광학 드리프트</th>
              <th>CoT</th>
              <th>판정</th>
              <th>적용</th>
            </tr>
          </thead>
          <tbody>
            ${BENCHMARK_SCENARIOS.map(
              (s, idx) => `
              <tr>
                <td class="cell-cat">${escapeHtml(s.name)}</td>
                <td>${escapeHtml(s.arch)}</td>
                <td class="mono-cell">${escapeHtml(s.bi)}</td>
                <td class="mono-cell">${escapeHtml(s.uph)}</td>
                <td class="mono-cell">${escapeHtml(s.oee)}</td>
                <td class="mono-cell ${s.drift.includes('FAIL') ? 'val-bad' : 'val-good'}">${escapeHtml(s.drift)}</td>
                <td class="mono-cell">${escapeHtml(s.cot)}</td>
                <td><span class="tier-pill tier-${s.tier}">${escapeHtml(s.verdict)}</span></td>
                <td>
                  <button type="button" class="bench-apply-btn" data-bench-idx="${idx}">적용 ▶</button>
                </td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  const roadmapTabHtml = `
    <div class="int-summary-banner">
      <div class="int-summary-icon">🚀</div>
      <p>
        <strong>결론:</strong> 대량 양산 DRAM/NAND에서는 Burn-In 30~60× 택타임 격차로 인해 단번에 3-in-1을 도입하면 CoT가 폭증합니다.
        <strong>Phase 1(OHT 스마트 셀) → Phase 2(HYBRID-HTV: Handler+AVI 2-in-1) → Phase 3(TRINITY-X1: 단시간 HBM/KGD·전장 특화 3-in-1)</strong>의 3단계 점진적 통합이 기술·경제성 최적 경로입니다.
      </p>
    </div>

    <section class="int-section">
      <div class="int-section-head">
        <h3>3단계 산업화 R&amp;D 로드맵</h3>
        <span class="int-section-sub">현실성 높은 2-in-1 하이브리드 상용화 후 유니버설 캐리어 기반 3-in-1 확장</span>
      </div>
      <div class="roadmap-grid">
        ${rdRoadmap
          .map((r, idx) => {
            const cls = idx === 0 ? 'rm-p1' : idx === 1 ? 'rm-p2' : 'rm-p3';
            return `
            <article class="roadmap-card ${cls}">
              <div class="rm-head">
                <span class="rm-phase">${escapeHtml(r.phase)}</span>
              </div>
              <h4>${escapeHtml(r.titleKo)}</h4>
              <div class="rm-target">${escapeHtml(r.target)}</div>
              <ul class="rm-list">
                ${(r.keyTasks || []).map((t) => `<li><span class="li-ico">▸</span><span>${escapeHtml(t)}</span></li>`).join('')}
              </ul>
            </article>
          `;
          })
          .join('')}
      </div>
    </section>

    <section class="int-section">
      <div class="int-section-head">
        <h3>3대 아키텍처 장단점 요약</h3>
        <span class="int-section-sub">${escapeHtml(feasibilityData.titleKo || '')}</span>
      </div>
      <div class="arch-grid">
        ${(feasibilityData.architectures || [])
          .map((a, idx) => {
            const tierCls = idx === 0 ? 'arch-best' : idx === 1 ? 'arch-mid' : 'arch-future';
            return `
            <article class="arch-card ${tierCls}">
              <div class="arch-head">
                <span class="arch-badge">${escapeHtml(a.badge)}</span>
                <span class="arch-feas">${escapeHtml(a.feasibility)}</span>
              </div>
              <h4>${escapeHtml(a.titleKo)}</h4>
              <div class="arch-ratio">구성비: <strong>${escapeHtml(a.ratio)}</strong></div>
              <ul class="arch-list arch-pros">
                ${(a.pros || []).map((p) => `<li><span class="li-ico">✓</span><span>${escapeHtml(p)}</span></li>`).join('')}
              </ul>
              <ul class="arch-list arch-cons">
                ${(a.cons || []).map((c) => `<li><span class="li-ico">▲</span><span>${escapeHtml(c)}</span></li>`).join('')}
              </ul>
            </article>
          `;
          })
          .join('')}
      </div>
    </section>
  `;

  return `
    <div class="modal-header">
      <div class="modal-title-group">
        <span class="modal-kicker">PROJECT TRINITY-X1 · ENGINEERING FEASIBILITY STUDIO</span>
        <h2>3공정 통합(All-in-One) 심층 타당성 검토 스튜디오</h2>
      </div>
      <div class="modal-header-actions">
        <button type="button" class="modal-violet-btn" data-modal-action="goto-allinone">
          ⚡ TRINITY-X1 3D 보기
        </button>
        <button type="button" class="modal-accent-btn" data-modal-action="goto-line">
          3공정 라인 보기
        </button>
        <button type="button" class="modal-close-btn" data-modal-action="close" aria-label="닫기">✕</button>
      </div>
    </div>

    <div class="modal-subtabs" role="tablist" aria-label="타당성 검토 스튜디오 탭">
      <button type="button" class="modal-tab-btn ${studioTab === 'simulator' ? 'active' : ''}" data-studio-tab="simulator" role="tab">
        1. 실시간 물리·경제성 시뮬레이터 &amp; 4대 장벽
      </button>
      <button type="button" class="modal-tab-btn ${studioTab === 'verdicts' ? 'active' : ''}" data-studio-tab="verdicts" role="tab">
        2. 제품군별 Go/No-Go 판정 &amp; 시나리오 벤치마크
      </button>
      <button type="button" class="modal-tab-btn ${studioTab === 'roadmap' ? 'active' : ''}" data-studio-tab="roadmap" role="tab">
        3. 3단계 R&amp;D 산업화 로드맵
      </button>
    </div>

    <div class="modal-body">
      ${studioTab === 'verdicts' ? verdictsTabHtml : studioTab === 'roadmap' ? roadmapTabHtml : simulatorTabHtml}
    </div>

    <div class="modal-footer">
      <span>핵심 권고: 대량 양산 DRAM/NAND는 <strong>HYBRID-HTV (Handler+AVI 2-in-1 + 외부 BI OHT)</strong>, 단시간 HBM/KGD(≤30분)는 <strong>TRINITY-X1 (3-in-1)</strong></span>
      <span>ESC 또는 바깥 영역 클릭으로 닫기</span>
    </div>
  `;
}

export function getBenchmarkScenario(index) {
  return BENCHMARK_SCENARIOS[index] || null;
}

/**
 * Updates live gauges, sliders, toggles, and verdict banner inside the open
 * Integration Feasibility Studio modal IN-PLACE (zero DOM teardown during slider drag).
 */
export function updateIntegrationStudioInPlace(dialogEl, aio) {
  if (!dialogEl || !aio) return;

  const mode = aio.archMode || 'trinity';
  const biMin = Number(aio.burnInMinutes ?? 30);
  const biCap = Number(aio.burnInCapacityDuts ?? 6144);
  const useCarrier = aio.useUniversalCarrier !== false;
  const useAirlock = aio.useAirlockIsolation !== false;
  const tier = aio.verdictTier || 'conditional';
  const driftPass = aio.opticalDriftPass !== false;

  // Architecture buttons
  dialogEl.querySelectorAll('[data-studio-arch]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.studioArch === mode);
  });

  // Preset buttons
  dialogEl.querySelectorAll('[data-studio-preset]').forEach((btn) => {
    const p = ALLINONE_BURNIN_PRESETS.find((x) => x.id === btn.dataset.studioPreset);
    btn.classList.toggle(
      'active',
      Boolean(p && p.burnInMinutes === biMin && p.burnInCapacityDuts === biCap)
    );
  });

  // Sliders (do not overwrite actively dragged slider)
  const sMin = dialogEl.querySelector('#st-slider-bimin');
  if (sMin && document.activeElement !== sMin) sMin.value = String(biMin);
  const vMin = dialogEl.querySelector('#st-val-bimin');
  if (vMin) vMin.textContent = `${biMin}분 (${(biMin / 60).toFixed(1)}h)`;

  const sCap = dialogEl.querySelector('#st-slider-bicap');
  if (sCap && document.activeElement !== sCap) sCap.value = String(biCap);
  const vCap = dialogEl.querySelector('#st-val-bicap');
  if (vCap) vCap.textContent = `${formatInt(biCap)} DUT`;

  // Toggles
  const btnAir = dialogEl.querySelector('#st-btn-airlock');
  if (btnAir) {
    btnAir.classList.toggle('active', useAirlock);
    btnAir.classList.toggle('is-off', !useAirlock);
  }
  const subAir = dialogEl.querySelector('#st-sub-airlock');
  if (subAir) {
    subAir.textContent = useAirlock
      ? 'ON · 드라이 에어커튼 + 1.8Hz 에어스프링'
      : 'OFF · 직결 프레임 열/진동 간섭 발생!';
  }

  const btnCar = dialogEl.querySelector('#st-btn-carrier');
  if (btnCar) btnCar.classList.toggle('active', useCarrier);
  const subCar = dialogEl.querySelector('#st-sub-carrier');
  if (subCar) {
    subCar.textContent = useCarrier
      ? 'ON · 캐리어 전환 3회 → 1회 단축'
      : 'OFF · BIB↔TestTray↔JEDEC 3회 변환';
  }

  // Verdict Hero Banner
  const banner = dialogEl.querySelector('#st-verdict-banner');
  if (banner) {
    banner.className = `studio-verdict-banner tier-${tier}`;
  }
  const scoreEl = dialogEl.querySelector('#st-score-num');
  if (scoreEl) scoreEl.textContent = String(Math.round(aio.feasibilityScore ?? 0));
  const vText = dialogEl.querySelector('#st-verdict-text');
  if (vText) vText.textContent = aio.verdict || '';
  const mTag = dialogEl.querySelector('#st-mode-tag');
  if (mTag) {
    mTag.textContent =
      mode === 'trinity'
        ? 'TRINITY-X1 3-in-1'
        : mode === 'hybrid'
          ? 'HYBRID-HTV 2-in-1'
          : 'OHT 분리 연계 기준선';
  }
  const vReason = dialogEl.querySelector('#st-verdict-reason');
  if (vReason) vReason.textContent = aio.verdictReason || '';

  // Gauge 1: System UPH
  const bnMap = { burnin: '병목: ① Burn-In', avi: '병목: ③ 6면 AVI', handler: '병목: ② Handler' };
  const bnTag = dialogEl.querySelector('#st-bottleneck-tag');
  if (bnTag) bnTag.textContent = bnMap[aio.bottleneck] || '병목 분석';
  const sysUphEl = dialogEl.querySelector('#st-sys-uph');
  if (sysUphEl) sysUphEl.innerHTML = `${formatInt(aio.systemUph)} <small>UPH</small>`;
  const barUph = dialogEl.querySelector('#st-bar-uph');
  if (barUph) {
    const pct = Math.min(100, Math.max(3, Math.round(((aio.systemUph || 0) / 22000) * 100)));
    barUph.style.width = `${pct}%`;
  }
  const uphSub = dialogEl.querySelector('#st-uph-sub');
  if (uphSub) {
    const biTxt = mode === 'trinity' ? `BI ${formatInt(aio.biEffectiveUph)}` : `외부 BI 팜(${aio.externalBiChambersNeeded}대)`;
    uphSub.textContent = `${biTxt} / FT 32k / AVI 22k`;
  }

  // Gauge 2: OEE
  const oee = Number(aio.systemOeePct ?? 0);
  const oeeEl = dialogEl.querySelector('#st-oee-val');
  if (oeeEl) {
    oeeEl.textContent = `${oee.toFixed(1)}%`;
    oeeEl.className = `sg-big-val ${oee >= 75 ? 'val-good' : oee >= 45 ? 'val-warn' : 'val-bad'}`;
  }
  const barOee = dialogEl.querySelector('#st-bar-oee');
  if (barOee) {
    barOee.style.width = `${Math.min(100, Math.max(2, oee))}%`;
    barOee.style.background = oee >= 75 ? '#22c55e' : oee >= 45 ? '#f59e0b' : '#ef4444';
  }

  // Gauge 3: Idle %
  const hdIdle = Number(aio.handlerIdlePct ?? 0);
  const aviIdle = Number(aio.aviIdlePct ?? 0);
  const hdEl = dialogEl.querySelector('#st-idle-hd');
  if (hdEl) hdEl.textContent = `${hdIdle.toFixed(1)}%`;
  const aviEl = dialogEl.querySelector('#st-idle-avi');
  if (aviEl) aviEl.textContent = `${aviIdle.toFixed(1)}%`;
  const barHd = dialogEl.querySelector('#st-bar-idle-hd');
  if (barHd) {
    barHd.style.width = `${Math.min(100, hdIdle)}%`;
    barHd.style.background = hdIdle > 70 ? '#ef4444' : hdIdle > 40 ? '#fb923c' : '#22c55e';
  }
  const barAvi = dialogEl.querySelector('#st-bar-idle-avi');
  if (barAvi) {
    barAvi.style.width = `${Math.min(100, aviIdle)}%`;
    barAvi.style.background = aviIdle > 60 ? '#ef4444' : aviIdle > 25 ? '#f59e0b' : '#22c55e';
  }

  // Gauge 4: Optical Drift
  const drift = Number(aio.opticalDriftUm ?? 0.8);
  const driftCard = dialogEl.querySelector('#st-card-drift');
  if (driftCard) driftCard.classList.toggle('is-fail-card', !driftPass);
  const driftBadge = dialogEl.querySelector('#st-drift-badge');
  if (driftBadge) {
    driftBadge.textContent = driftPass ? 'PASS ≤2.0μm' : 'FAIL 초과!';
    driftBadge.className = `sg-pass-badge ${driftPass ? 'is-pass' : 'is-fail'}`;
  }
  const driftVal = dialogEl.querySelector('#st-drift-val');
  if (driftVal) {
    driftVal.innerHTML = `${drift.toFixed(2)} <small>μm</small>`;
    driftVal.className = `sg-big-val ${driftPass ? 'val-good' : 'val-bad'}`;
  }
  const barDrift = dialogEl.querySelector('#st-bar-drift');
  if (barDrift) {
    const pct = Math.min(100, Math.max(4, Math.round((drift / 10.0) * 100)));
    barDrift.style.width = `${pct}%`;
    barDrift.style.background = driftPass ? '#22c55e' : '#ef4444';
  }

  // Gauge 5: CoT Index
  const cot = Math.round(Number(aio.cotIndex ?? 100));
  const cotVal = dialogEl.querySelector('#st-cot-val');
  if (cotVal) {
    cotVal.textContent = String(cot);
    cotVal.className = `sg-big-val ${cot <= 100 ? 'val-good' : cot <= 140 ? 'val-warn' : 'val-bad'}`;
  }
  const barCot = dialogEl.querySelector('#st-bar-cot');
  if (barCot) {
    barCot.style.width = `${Math.min(100, Math.max(10, Math.round((cot / 250) * 100)))}%`;
    barCot.style.background = cot <= 100 ? '#22c55e' : cot <= 140 ? '#f59e0b' : '#ef4444';
  }
  const cotSub = dialogEl.querySelector('#st-cot-sub');
  if (cotSub) {
    const diff = cot - 100;
    const diffTxt = diff <= 0 ? `기준 대비 ${Math.abs(diff)}% 절감` : `기준 대비 +${diff}% 증가`;
    cotSub.textContent = `${diffTxt} · 외부 BI 환산 ${aio.externalBiChambersNeeded ?? 1}대`;
  }

  // Gauge 6: Footprint & Carrier Swaps
  const fp = Number(aio.footprintM2 ?? 8.14);
  const fpSave = Number(aio.footprintSavingPct ?? 0);
  const swaps = Number(aio.carrierSwaps ?? 1);
  const swapTag = dialogEl.querySelector('#st-swap-tag');
  if (swapTag) swapTag.textContent = `캐리어 전환 ${swaps}회`;
  const fpVal = dialogEl.querySelector('#st-fp-val');
  if (fpVal) fpVal.innerHTML = `${fp.toFixed(2)} <small>m²</small>`;
  const barFp = dialogEl.querySelector('#st-bar-fp');
  if (barFp) barFp.style.width = `${Math.min(100, Math.max(12, Math.round((fp / 16.5) * 100)))}%`;
  const fpSub = dialogEl.querySelector('#st-fp-sub');
  if (fpSub) fpSub.textContent = `분리 16.5m² 대비 ${fpSave > 0 ? `-${fpSave.toFixed(1)}% 절감` : '기준선 (0%)'}`;
}
