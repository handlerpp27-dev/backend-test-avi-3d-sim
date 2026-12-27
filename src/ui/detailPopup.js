/**
 * Right-Side Subsystem Inspector & Linked Handler Card Rendering Helpers
 * for the Semiconductor Backend Test & AVI 3D Simulator
 * (DM1600CH · DM1900N · iPIS-SQ340HX · 3-Stage Line · TRINITY-X1 · HYBRID-HTV).
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders the crisp card linking to the sibling Final Test Handler simulator
 * (Advantest M6242P / SEMES STH-5800 in ../memory-handler-3d-sim).
 */
export function buildSiblingHandlerCardHTML() {
  return `
    <div class="sibling-handler-card">
      <div class="shc-head">
        <span class="shc-dot"></span>
        <span class="shc-kicker">② FINAL TEST HANDLER · 기존 시뮬레이터 연계</span>
      </div>
      <div class="shc-title">Advantest M6242P / SEMES STH-5800</div>
      <p class="shc-desc">
        512P 초고병렬 ATE 직결 · 29,000~42,200 UPH · -60~+160°C 소크/테스트/디소크 상세 3D 시뮬레이터가 별도 구축되어 있습니다.
      </p>
      <div class="shc-actions">
        <a
          class="shc-open-link"
          href="../memory-handler-3d-sim/index.html"
          target="_blank"
          rel="noopener noreferrer"
          title="기존 메모리 테스트 핸들러 3D 시뮬레이터 새 탭으로 열기"
        >
          기존 핸들러 3D 열기 ↗
        </a>
        <button type="button" class="shc-focus-btn" data-camera-preset="line-handler">
          라인 내 포커스
        </button>
      </div>
    </div>
  `;
}

/**
 * Renders a compact summary & Studio CTA card for Project TRINITY-X1 (allinone mode).
 */
function buildAllInOneBannerCardHTML(allinoneState = {}) {
  const mode = allinoneState.archMode || 'trinity';
  const tier = allinoneState.verdictTier || 'conditional';
  const score = Math.round(allinoneState.feasibilityScore ?? 62);
  const verdict = allinoneState.verdict || '조건부 가능 (단시간 BI 특화)';
  const modeLabel =
    mode === 'trinity'
      ? 'TRINITY-X1 (3-in-1 통합)'
      : mode === 'hybrid'
        ? 'HYBRID-HTV (Handler+AVI 2-in-1)'
        : 'OHT 분리 연계 기준선';

  return `
    <div class="trinity-inspector-banner tier-${escapeHtml(tier)}">
      <div class="tib-top">
        <span class="tib-mode">${escapeHtml(modeLabel)}</span>
        <strong class="tib-score">${score}점</strong>
      </div>
      <div class="tib-verdict">${escapeHtml(verdict)}</div>
      <button type="button" class="tib-studio-btn" data-open-modal="integration">
        🔬 타당성 심층 검토 스튜디오 열기
      </button>
    </div>
  `;
}

/**
 * Renders a live Closed-Loop & Proposal CTA card for HYBRID-HTV flagship mode.
 */
function buildHybridHtvBannerCardHTML(htvState = {}) {
  const masked = Array.isArray(htvState.maskedSites) ? htvState.maskedSites : [];
  const laneLabel = htvState.dualLaneAvi !== false ? 'Dual-Lane 32k UPH' : 'Single-Lane 20k';
  const bypass = Boolean(htvState.aviBypassMode);
  const oee = Number(htvState.systemOeePct ?? 93.8).toFixed(1);
  const recentChips = masked
    .slice(-4)
    .reverse()
    .map(
      (m) =>
        `<span class="masked-site-chip" title="${escapeHtml(m.defectType)} · ${m.responseSec}s 차단">Site #${m.siteId}</span>`
    )
    .join('');

  return `
    <div class="htv-inspector-banner ${bypass ? 'is-bypass' : ''}">
      <div class="hib-top">
        <span class="hib-mode">🔥 ${escapeHtml(laneLabel)}</span>
        <strong class="hib-oee">OEE ${oee}%</strong>
      </div>
      <div class="hib-stats">
        <span>차단 소켓 <strong>${masked.length}개</strong></span>
        <span>방어 칩 <strong class="val-good">${Number(htvState.savedChipsTotal ?? 0).toLocaleString('ko-KR')}</strong></span>
      </div>
      ${
        recentChips
          ? `<div class="hib-masked-list">${recentChips}</div>`
          : `<div class="hib-clean-note">512P 전체 소켓 정상 · 하단 [⚡ 소켓 불량 주입]으로 Closed-Loop 테스트</div>`
      }
      <button type="button" class="hib-proposal-btn" data-open-modal="htv-proposal">
        📋 HYBRID-HTV 기획 · 5대 특허 · ROI
      </button>
    </div>
  `;
}

function formatInt(n) {
  return Math.max(0, Math.round(Number(n) || 0)).toLocaleString('ko-KR');
}

function buildScopePoints(samples) {
  const arr = Array.isArray(samples) && samples.length > 1 ? samples : [0.5, 0.5];
  const n = arr.length;
  const w = 236;
  const h = 38;
  const padY = 4;
  return arr
    .map((v, i) => {
      const x = 2 + (i / (n - 1)) * w;
      const clamped = Math.max(0, Math.min(1, Number(v) || 0.5));
      const y = padY + (1 - clamped) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function getPhaseBadgeMeta(phase) {
  switch (String(phase || '').toUpperCase()) {
    case 'INDEX':
      return { label: 'INDEX 이송', cls: 'ph-index' };
    case 'CONTACT':
      return { label: '512P 가압', cls: 'ph-contact' };
    case 'DC_AC_TEST':
      return { label: '512P TEST', cls: 'ph-test' };
    case 'BIN_SORT':
      return { label: 'BIN SORT', cls: 'ph-sort' };
    default:
      return { label: '512P TEST', cls: 'ph-test' };
  }
}

function getBottleneckMeta(stage) {
  if (stage === 'ate-test-time') return { label: '병목: ATE 시간', cls: 'bn-ate' };
  if (stage === 'avi-optics') return { label: '병목: 6면 AVI', cls: 'bn-avi' };
  return { label: '1:1 균형 정합', cls: 'bn-ok' };
}

/**
 * Renders the Live 512P ATE Final Test & Multi-BIN Monitor Card inside the HYBRID-HTV inspector.
 * All dynamic metrics use stable IDs so updateHtvAteMonitorInPlace() updates them smoothly at 10Hz.
 */
function buildHtvAteMonitorCardHTML(htvState = {}) {
  const testSec = Number(htvState.testTimeSec ?? 54);
  const idxSec = Number(htvState.indexTimeSec ?? 3.8);
  const tactSec = Number(htvState.tactTimeSec ?? testSec + idxSec);
  const ph = getPhaseBadgeMeta(htvState.testPhase);
  const bn = getBottleneckMeta(htvState.bottleneckStage);
  const yPct = Number(htvState.electricalYieldPct ?? 94.2);
  const rPct = Number(htvState.retestRatePct ?? 2.3);
  const fPct = Math.max(0.1, Number(htvState.efailRatePct ?? 3.5));
  const bins = htvState.binCounts || {};
  const failTotal =
    (Number(bins.bin3OpenShort) || 0) +
    (Number(bins.bin4FuncFail) || 0) +
    (Number(bins.bin5IddqSpeed) || 0);
  const pts = buildScopePoints(htvState.waveformSamples);

  return `
    <div class="htv-ate-card">
      <div class="ate-card-head">
        <span class="ate-kicker">512P ATE TEST · MULTI-BIN</span>
        <span class="ate-phase-pill ${ph.cls}" id="ate-phase-pill">${escapeHtml(ph.label)}</span>
      </div>

      <div class="ate-timing-row">
        <span class="ate-tact-txt" id="ate-tact-val">Test ${testSec}s + Idx ${idxSec.toFixed(1)}s = <strong>${tactSec.toFixed(1)}s</strong></span>
        <span class="ate-bn-pill ${bn.cls}" id="ate-bn-pill">${escapeHtml(bn.label)}</span>
      </div>

      <div class="ate-scope-wrap" title="512P ATE 고속 DC/AC 테스트 파형 (실시간)">
        <svg class="ate-scope-svg" viewBox="0 0 240 42" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="11" x2="240" y2="11" class="scope-grid" />
          <line x1="0" y1="21" x2="240" y2="21" class="scope-grid scope-mid" />
          <line x1="0" y1="31" x2="240" y2="31" class="scope-grid" />
          <line x1="60" y1="0" x2="60" y2="42" class="scope-grid" />
          <line x1="120" y1="0" x2="120" y2="42" class="scope-grid" />
          <line x1="180" y1="0" x2="180" y2="42" class="scope-grid" />
          <polyline id="ate-scope-path" class="scope-line" points="${pts}" />
        </svg>
        <span class="scope-overlay-tag">512P I/O · <em id="ate-yield-pct">${yPct.toFixed(1)}%</em></span>
      </div>

      <div class="ate-bin-bar" aria-label="Multi-BIN 수율 분포">
        <i class="bin-seg-1" id="ate-bin1-bar" style="width:${yPct.toFixed(1)}%" title="BIN1 양품"></i>
        <i class="bin-seg-2" id="ate-bin2-bar" style="width:${rPct.toFixed(1)}%" title="BIN2 재검"></i>
        <i class="bin-seg-3" id="ate-bin3-bar" style="width:${fPct.toFixed(1)}%" title="BIN3-8 불량"></i>
      </div>

      <div class="ate-bin-grid">
        <div class="ate-bin-cell">
          <span class="abc-lbl"><i class="b-dot b-g"></i>BIN1 양품</span>
          <strong class="val-good" id="ate-bin1-cnt">${formatInt(bins.bin1Pass)}</strong>
        </div>
        <div class="ate-bin-cell">
          <span class="abc-lbl"><i class="b-dot b-a"></i>BIN2 재검</span>
          <strong class="val-warn" id="ate-bin2-cnt">${formatInt(bins.bin2Retest)}</strong>
        </div>
        <div class="ate-bin-cell">
          <span class="abc-lbl"><i class="b-dot b-r"></i>BIN3-8 불량</span>
          <strong class="val-bad" id="ate-bin3-cnt">${formatInt(failTotal)}</strong>
        </div>
      </div>

      <div class="ate-fail-sub">
        <span>O/S <strong id="ate-bin-os">${formatInt(bins.bin3OpenShort)}</strong></span>
        <span>Func <strong id="ate-bin-func">${formatInt(bins.bin4FuncFail)}</strong></span>
        <span>Iddq/Spd <strong id="ate-bin-iddq">${formatInt(bins.bin5IddqSpeed)}</strong></span>
      </div>
    </div>
  `;
}

/**
 * Updates the Live 512P ATE Monitor Card IN-PLACE at 10Hz (zero DOM teardown).
 */
export function updateHtvAteMonitorInPlace(rootEl, htv) {
  if (!rootEl || !htv) return;
  const scopePath = rootEl.querySelector('#ate-scope-path');
  if (!scopePath) return;

  scopePath.setAttribute('points', buildScopePoints(htv.waveformSamples));
  scopePath.classList.toggle('is-active-test', htv.testPhase === 'DC_AC_TEST');

  const ph = getPhaseBadgeMeta(htv.testPhase);
  const phEl = rootEl.querySelector('#ate-phase-pill');
  if (phEl) {
    phEl.textContent = ph.label;
    phEl.className = `ate-phase-pill ${ph.cls}`;
  }

  const testSec = Number(htv.testTimeSec ?? 54);
  const idxSec = Number(htv.indexTimeSec ?? 3.8);
  const tactSec = Number(htv.tactTimeSec ?? testSec + idxSec);
  const tactEl = rootEl.querySelector('#ate-tact-val');
  if (tactEl) {
    tactEl.innerHTML = `Test ${testSec}s + Idx ${idxSec.toFixed(1)}s = <strong>${tactSec.toFixed(1)}s</strong>`;
  }

  const bn = getBottleneckMeta(htv.bottleneckStage);
  const bnEl = rootEl.querySelector('#ate-bn-pill');
  if (bnEl) {
    bnEl.textContent = bn.label;
    bnEl.className = `ate-bn-pill ${bn.cls}`;
  }

  const yPct = Number(htv.electricalYieldPct ?? 94.2);
  const rPct = Number(htv.retestRatePct ?? 2.3);
  const fPct = Math.max(0.1, Number(htv.efailRatePct ?? 3.5));

  const yEl = rootEl.querySelector('#ate-yield-pct');
  if (yEl) yEl.textContent = `${yPct.toFixed(1)}%`;

  const b1Bar = rootEl.querySelector('#ate-bin1-bar');
  const b2Bar = rootEl.querySelector('#ate-bin2-bar');
  const b3Bar = rootEl.querySelector('#ate-bin3-bar');
  if (b1Bar) b1Bar.style.width = `${yPct.toFixed(1)}%`;
  if (b2Bar) b2Bar.style.width = `${rPct.toFixed(1)}%`;
  if (b3Bar) b3Bar.style.width = `${fPct.toFixed(1)}%`;

  const bins = htv.binCounts || {};
  const failTotal =
    (Number(bins.bin3OpenShort) || 0) +
    (Number(bins.bin4FuncFail) || 0) +
    (Number(bins.bin5IddqSpeed) || 0);

  const setTxt = (sel, val) => {
    const el = rootEl.querySelector(sel);
    if (el) el.textContent = formatInt(val);
  };
  setTxt('#ate-bin1-cnt', bins.bin1Pass);
  setTxt('#ate-bin2-cnt', bins.bin2Retest);
  setTxt('#ate-bin3-cnt', failTotal);
  setTxt('#ate-bin-os', bins.bin3OpenShort);
  setTxt('#ate-bin-func', bins.bin4FuncFail);
  setTxt('#ate-bin-iddq', bins.bin5IddqSpeed);
}

/**
 * Renders the currently selected 3D module detail view OR active equipment summary.
 */
export function buildInspectorDetailHTML({
  activeEquipment,
  selectedModule,
  equipmentSpecs,
  lineBurnInType = 'dm1600ch',
  allinoneState = null,
  hybridHtvState = null,
}) {
  const isLine = activeEquipment === 'line';
  const isAllInOne = activeEquipment === 'allinone';
  const isHtv = activeEquipment === 'hybridhtv';
  const parts = [];

  if (isAllInOne && allinoneState) {
    parts.push(buildAllInOneBannerCardHTML(allinoneState));
  }

  if (isHtv && hybridHtvState) {
    parts.push(buildHybridHtvBannerCardHTML(hybridHtvState));
    parts.push(buildHtvAteMonitorCardHTML(hybridHtvState));
  }

  if (isLine) {
    parts.push(`
      <div class="line-burnin-switcher">
        <span class="lbs-label">① 번인 설비 선택</span>
        <div class="lbs-pills" role="group" aria-label="라인 번인 설비 전환">
          <button type="button" class="lbs-btn ${lineBurnInType === 'dm1600ch' ? 'active' : ''}" data-line-burnin="dm1600ch">DM1600CH</button>
          <button type="button" class="lbs-btn ${lineBurnInType === 'dm1900n' ? 'active' : ''}" data-line-burnin="dm1900n">DM1900N</button>
        </div>
      </div>
    `);
  }

  if (selectedModule) {
    const eqSpec = equipmentSpecs[selectedModule.equipmentId] || null;
    const accent = eqSpec?.accentColor || '#38bdf8';
    const specEntries = Object.entries(selectedModule.specs || {});
    const sensors = Array.isArray(selectedModule.sensors) ? selectedModule.sensors : [];

    parts.push(`
      <div class="insp-selected-card" style="--mod-accent:${accent}">
        <div class="insp-badge-row">
          <span class="insp-eq-pill" style="border-color:${accent}66; color:${accent}">
            <i class="cmp-dot" style="background:${accent}"></i>
            ${escapeHtml(eqSpec?.shortName || selectedModule.equipmentId)}
          </span>
          <span class="insp-cat-badge">${escapeHtml(selectedModule.category || '서브시스템')}</span>
          <button type="button" class="insp-clear-btn" data-action="clear-selection" title="선택 해제">전체 요약</button>
        </div>

        <h3 class="insp-mod-title">${escapeHtml(selectedModule.name)}</h3>
        ${
          selectedModule.englishName
            ? `<div class="insp-mod-en">${escapeHtml(selectedModule.englishName)}</div>`
            : ''
        }

        <p class="insp-mod-desc">${escapeHtml(selectedModule.description || '')}</p>

        ${
          specEntries.length > 0
            ? `
          <div class="insp-sub-block">
            <div class="insp-sub-title">핵심 사양 · 메커니즘</div>
            <table class="insp-spec-table">
              <tbody>
                ${specEntries
                  .map(
                    ([k, v]) => `
                  <tr>
                    <th>${escapeHtml(k)}</th>
                    <td>${escapeHtml(v)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : ''
        }

        ${
          sensors.length > 0
            ? `
          <div class="insp-sub-block">
            <div class="insp-sub-title">주요 센서 · 모니터링</div>
            <div class="insp-sensor-chips">
              ${sensors.map((s) => `<span class="sensor-chip">${escapeHtml(s)}</span>`).join('')}
            </div>
          </div>
        `
            : ''
        }
      </div>
    `);
  } else if (isLine) {
    parts.push(`
      <div class="insp-overview-card">
        <div class="insp-badge-row">
          <span class="insp-eq-pill" style="border-color:#38bdf866; color:#7dd3fc">3공정 후공정 라인</span>
          <span class="insp-cat-badge">OHT / 버퍼 연계</span>
        </div>
        <h3 class="insp-mod-title">번인 → 파이널 핸들러 → 6면 AVI</h3>
        <p class="insp-mod-desc">
          3D 설비 부위를 클릭하거나 아래 모듈 칩을 선택하면 해당 스테이션과 핵심 모듈로 카메라가 부드럽게 포커스됩니다.
        </p>
      </div>
    `);
  } else {
    const eq = equipmentSpecs[activeEquipment];
    if (eq) {
      const accent = eq.accentColor || '#38bdf8';
      const specEntries = Object.entries(eq.keySpecs || {});
      parts.push(`
        <div class="insp-overview-card" style="--mod-accent:${accent}">
          <div class="insp-badge-row">
            <span class="insp-eq-pill" style="border-color:${accent}66; color:${accent}">
              <i class="cmp-dot" style="background:${accent}"></i>
              ${escapeHtml(eq.badge || eq.shortName)}
            </span>
            <span class="insp-cat-badge">${escapeHtml(eq.vendor || '')}</span>
          </div>
          <h3 class="insp-mod-title">${escapeHtml(eq.koreanName || eq.name)}</h3>
          <div class="insp-mod-en">${escapeHtml(eq.footprintLabel || '')}</div>
          <p class="insp-mod-desc">${escapeHtml(eq.summary || '')}</p>
          ${
            specEntries.length > 0
              ? `
            <div class="insp-sub-block">
              <div class="insp-sub-title">대표 엔지니어링 제원</div>
              <table class="insp-spec-table">
                <tbody>
                  ${specEntries
                    .map(
                      ([k, v]) => `
                    <tr>
                      <th>${escapeHtml(k)}</th>
                      <td>${escapeHtml(v)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : ''
          }
          <div class="insp-hint-tip">3D 장비 또는 아래 서브시스템 칩을 클릭하면 상세 구조와 센서 정보를 확인하고 카메라가 포커스됩니다.</div>
        </div>
      `);
    }
  }

  if (isLine || selectedModule?.equipmentId === 'handler') {
    parts.push(buildSiblingHandlerCardHTML());
  }

  return parts.join('');
}

/**
 * Renders the quick-click list of all clickable subsystems for the active machine
 * (grouped cleanly by zones for 'line', 'allinone', and 'hybridhtv').
 */
export function buildSubsystemListHTML({
  activeEquipment,
  selectedModuleId,
  equipmentSpecs,
  lineBurnInType = 'dm1600ch',
}) {
  const groups = [];

  if (activeEquipment === 'line') {
    const biSpec = equipmentSpecs[lineBurnInType] || equipmentSpecs.dm1600ch;
    const hSpec = equipmentSpecs.handler;
    const aviSpec = equipmentSpecs.sq340hx;
    if (biSpec) {
      groups.push({
        label: `① 번인 · ${biSpec.shortName}`,
        accent: biSpec.accentColor || '#fb923c',
        modules: biSpec.modules || [],
      });
    }
    if (hSpec) {
      groups.push({
        label: '② 파이널 핸들러 (기존 연계)',
        accent: hSpec.accentColor || '#38bdf8',
        modules: hSpec.modules || [],
      });
    }
    if (aviSpec) {
      groups.push({
        label: `③ 6면 AVI · ${aviSpec.shortName}`,
        accent: aviSpec.accentColor || '#22d3ee',
        modules: aviSpec.modules || [],
      });
    }
  } else if (activeEquipment === 'allinone') {
    const aioSpec = equipmentSpecs.allinone;
    const mods = aioSpec?.modules || [];
    const byId = new Map(mods.map((m) => [m.id, m]));
    const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);

    groups.push(
      {
        label: 'Zone A·B · 번인 & 512P 코어',
        accent: '#fb923c',
        modules: pick(['trinity-bi-tower', 'trinity-test-core', 'trinity-enclosure']),
      },
      {
        label: 'Zone C · 열·진동 절연 에어락',
        accent: '#facc15',
        modules: pick(['trinity-airlock', 'trinity-carrier-flow']),
      },
      {
        label: 'Zone D · 분리 석정반 6면 AVI',
        accent: '#22d3ee',
        modules: pick(['trinity-granite-base', 'trinity-avi-optics', 'trinity-sorter-ai']),
      }
    );
  } else if (activeEquipment === 'hybridhtv') {
    const htvSpec = equipmentSpecs.hybridhtv;
    const mods = htvSpec?.modules || [];
    const byId = new Map(mods.map((m) => [m.id, m]));
    const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);

    groups.push(
      {
        label: 'Zone 1–2 · 512P 핸들러 · ATE · E-Fail',
        accent: '#f97316',
        modules: pick(['htv-ate-tester', 'htv-handler-core', 'htv-efail-ejector', 'htv-enclosure']),
      },
      {
        label: 'Zone 3 · 제습 에어락 & 바이패스 · Closed-Loop',
        accent: '#facc15',
        modules: pick(['htv-airlock-bypass', 'htv-closed-loop-flow']),
      },
      {
        label: 'Zone 4 · 분리 석정반 32k 듀얼 AVI',
        accent: '#22d3ee',
        modules: pick(['htv-granite-isolator', 'htv-dual-lane-optics', 'htv-outfeed-sorter']),
      }
    );
  } else {
    const eq = equipmentSpecs[activeEquipment];
    if (eq) {
      groups.push({
        label: `${eq.shortName} 서브시스템 (${(eq.modules || []).length})`,
        accent: eq.accentColor || '#38bdf8',
        modules: eq.modules || [],
      });
    }
  }

  return groups
    .filter((g) => g.modules.length > 0)
    .map(
      (grp) => `
      <div class="subsys-group">
        <div class="subsys-group-head">
          <span class="subsys-bar" style="background:${grp.accent}"></span>
          <span>${escapeHtml(grp.label)}</span>
        </div>
        <div class="subsys-chip-list">
          ${grp.modules
            .map((m) => {
              const active = m.id === selectedModuleId;
              return `
              <button
                type="button"
                class="subsys-chip ${active ? 'is-selected' : ''}"
                data-module-id="${escapeHtml(m.id)}"
                data-equipment-id="${escapeHtml(m.equipmentId)}"
                title="${escapeHtml(m.name)} (${escapeHtml(m.category)})"
              >
                <span class="subsys-chip-dot" style="background:${grp.accent}"></span>
                <span class="subsys-chip-name">${escapeHtml(m.name)}</span>
                <span class="subsys-chip-cat">${escapeHtml(m.category)}</span>
              </button>
            `;
            })
            .join('')}
        </div>
      </div>
    `
    )
    .join('');
}

/**
 * Formats hover tooltip inner HTML for a hovered 3D module.
 */
export function buildHoverTooltipHTML(moduleInfo, equipmentSpecs) {
  const eq = equipmentSpecs?.[moduleInfo.equipmentId];
  const accent = eq?.accentColor || '#38bdf8';
  return `
    <span class="ht-dot" style="background:${accent}"></span>
    <span class="ht-eq">${escapeHtml(eq?.shortName || moduleInfo.equipmentId || '')}</span>
    <strong class="ht-name">${escapeHtml(moduleInfo.name || moduleInfo.id || '')}</strong>
    ${moduleInfo.category ? `<span class="ht-cat">${escapeHtml(moduleInfo.category)}</span>` : ''}
    <span class="ht-hint">클릭</span>
  `;
}
