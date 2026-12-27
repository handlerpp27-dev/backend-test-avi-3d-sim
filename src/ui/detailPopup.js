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
        label: 'Zone 1–2 · 512P 핸들러 & E-Fail 배제',
        accent: '#f97316',
        modules: pick(['htv-handler-core', 'htv-efail-ejector', 'htv-enclosure']),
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
