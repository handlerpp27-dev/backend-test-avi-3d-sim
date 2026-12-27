/**
 * Structured Engineering Catalog, Subsystem Metadata, Camera Presets,
 * 3-Stage Process Flow & 3-Process Integration Feasibility Baseline
 * for DI DM1600CH, DI DM1900N, Intekplus iPIS-SQ340HX, and Linked Handler.
 */

export const EQUIPMENT_IDS = Object.freeze(['dm1600ch', 'dm1900n', 'sq340hx', 'handler', 'allinone', 'hybridhtv']);

export const HTV_TEST_TIME_PRESETS = Object.freeze([
  {
    id: 'ft-15s',
    sec: 15,
    labelKo: '15s 고속',
    descKo: '단시간 스크리닝 (핸들러 48k UPH 상한 → 6면 AVI 32k가 병목)',
  },
  {
    id: 'ft-54s',
    sec: 54,
    labelKo: '54s 표준',
    descKo: '표준 512P DRAM/NAND FT (택타임 57.8s · ~31.9k UPH → 1:1 최적 정합)',
  },
  {
    id: 'ft-90s',
    sec: 90,
    labelKo: '90s 장시간',
    descKo: '고신뢰성·다패턴 장시간 ATE 테스트 (~19.7k UPH → ATE 테스트 타임이 병목)',
  },
]);

export const HTV_ARCHITECTURE_PILLARS = Object.freeze([
  {
    id: 'pillar-prefilter',
    zone: 'Zone 1–2',
    titleKo: '전기 불량(E-Fail) 사전 필터링 & 직결 배출',
    metric: 'AVI 불필요 검사 3.5% 제거 · 512P 컨택 즉시 선별',
    descKo:
      '512P ATE 파이널 테스트 직후 언로드 셔틀에서 전기 불량(E-Fail) 소자를 전면 전용 E-Fail 빈으로 즉시 드롭하고, 전기 양품(E-Good)만 에어락과 6면 AVI로 통과시켜 광학 부하와 과검 손실을 원천 차단합니다.',
  },
  {
    id: 'pillar-airlock',
    zone: 'Zone 3',
    titleKo: '-70°C 노점 제습 에어락 & 12-Tray 스마트 바이패스 버퍼',
    metric: '-40°C → 23°C 결로 마진 +28°C · AVI PM 중 핸들러 무정지',
    descKo:
      '초건조 N₂ 에어커튼으로 -40°C 저온 테스트 완료 패키지를 무결로 급속 복온하고, 40mm 물리 프레임 단절 + 엘라스토머 벨로우즈로 55kN 프레스 진동을 차단합니다. AVI 점검 시 12-Tray 버퍼와 전면 바이패스 언로더로 핸들러 단독 가동을 유지합니다.',
  },
  {
    id: 'pillar-duallane',
    zone: 'Zone 4',
    titleKo: '독립 석정반 4점 에어스프링 + 듀얼 레인 32k UPH 6면 HEXA AVI',
    metric: '32,000 UPH (1:1 핸들러 정합) · 광학 드리프트 0.65μm',
    descKo:
      '1.5Hz 공압 에어스프링 4점 독립 석정반 위에 Lane A/B 병렬 6면 HEXA 광학계(Top 무아레 + 4-Side 프리즘 + Bottom 3D 볼)를 배치해 512P 핸들러(32k UPH)와 1:1 무대기 택타임을 달성합니다.',
  },
  {
    id: 'pillar-closedloop',
    zone: 'Zone 4 → Zone 1',
    titleKo: '실시간 Closed-Loop 소켓-AVI 결함 역추적 & 자동 마스킹',
    metric: '응답 시간 < 5초 · 소켓 손상 대량 불량 99% 사전 방어',
    descKo:
      'AVI Edge AI가 특정 패턴 외관 불량(볼 눌림·코너 치핑·핀 스크래치)을 검출하면 캐리어 ID-사이트 맵으로 원인 핸들러 소켓 번호(1~512)를 역추적하여 3연속 검출 시 5초 이내 자동 마스킹(Site Disable) 명령을 송신합니다.',
  },
]);

export const HTV_PATENT_CLAIMS = Object.freeze([
  {
    id: 'PAT-01',
    code: '특허 1호 · E-Fail 사전 배제',
    titleKo: '전기적 불량(E-Fail) 사전 배제 인라인 6면 AVI 통합 장치',
    category: '물류 / 광학 부하 절감',
    independentClaim:
      '512P ATE 파이널 테스트 직후 언로드 셔틀에서 전기적 불량(E-Fail) 패키지를 광학 존 진입 전 전면 전용 리젝트 빈으로 선행 배출하고, 전기 양품(E-Good) 패키지만 후단 에어락과 6면 비전 스테이지로 이송하는 인라인 선별 통합 장치.',
    dependentClaims: [
      '전기적 파손·크랙이 동반된 E-Fail 패키지의 광학 챔버 유입을 차단해 텔레센트릭 렌즈 및 프리즘 오염(파티클 낙진)을 방지하는 구조',
      '약 3.5% E-Fail 사전 필터링으로 광학 스테이지 실효 처리량(+3.5~5.0% UPH)을 추가 확보하는 동기화 스케줄러',
    ],
    differentiation: '불필요한 E-Fail 6면 검사 낭비 100% 제거 및 파손 다이로 인한 광학계 오염 원천 차단',
    valueImpact: '실효 UPH +3.5~5% 증대 및 광학 클리닝 주기 2배 연장',
  },
  {
    id: 'PAT-02',
    code: '특허 2호 · 열·진동 물리 절연',
    titleKo: '물리적 40mm 절연 에어락 및 -70°C 노점 급속 결로방지 브릿지',
    category: '기구 / 제진·제습',
    independentClaim:
      '55kN급 가압 프레스를 포함하는 핸들러 프레임과 1.5Hz 이하 공압 에어스프링으로 지지되는 독립 석정반 6면 AVI 프레임을 40mm 이상 물리 단절(X=+0.62..+0.66m)하고, 비접촉 엘라스토머 벨로우즈와 -70°C 노점 초건조 N₂ 에어커튼 브릿지로 연결하는 열·진동 절연 통합 구조.',
    dependentClaims: [
      '25Hz 대역 55kN 프레스 충격을 -48.9dB 감쇠하여 광학 드리프트를 0.65μm(허용 ≤2.0μm) 이하로 유지하는 4점 능동 제진부',
      '-40°C 극저온 테스트 완료 칩을 이슬점 마진 +38°C(SAFE) 조건으로 무결로 급속 복온해 결로 인터록을 수행하는 IR 온도 감시부',
    ],
    differentiation: '55kN 프레스 진동(-48.9dB 차단) + -40°C 극저온 결로(+38°C 마진)를 40mm 물리 단절 에어락으로 동시 해결',
    valueImpact: '핵심 원천 특허 (경쟁사 모방 진입장벽 최상)',
  },
  {
    id: 'PAT-03',
    code: '특허 3호 · Closed-Loop 방어',
    titleKo: '6면 AVI 기반 512P 핸들러 소켓 실시간 역추적 및 4.2초 자동 마스킹(Closed-Loop) 방법',
    category: 'AI / 폐루프 품질 제어',
    independentClaim:
      '인라인 6면 AVI Edge AI에서 검출된 기계적 컨택 결함(솔더볼 눌림·크랙·치핑·푸셔 찍힘·공면도)을 테스트 사이트 좌표(Site #1~512)와 실시간 매핑하고, 동일 소켓 기인 결함 3연속 발생 시 50ms 이내 HSMS 명령(총 응답 ~4.2초)으로 원인 소켓을 자동 마스킹(Disable)하는 폐루프 품질 방어 방법.',
    dependentClaims: [
      '딥러닝 결함 분류기가 공정 기인 불량과 핸들러 소켓/푸셔 기인 손상을 구별해 오차단(False Mask)을 방지하는 필터링 단계',
      '자동 마스킹 누적 시 예지보전(PM) 및 자동 소켓 클리닝을 트리거해 사고당 ~240칩(연간 48,000칩/라인) 대량 스크랩을 방어하는 제어 로직',
    ],
    differentiation: '기존 오프라인 OHT 사후 검출(30~120분 지연 · 수만 칩 폐기)을 4.2초 실시간 자동 차단으로 혁신',
    valueImpact: '라인당 연 3.60억 원(48,000칩) 스크랩 방어 핵심 수익 특허',
  },
  {
    id: 'PAT-04',
    code: '특허 4호 · 무정지 바이패스',
    titleKo: '직렬 OEE 보전용 12-Tray 수직 스마트 버퍼 및 독립 바이패스 언로더',
    category: '물류 / OEE 보전',
    independentClaim:
      '핸들러와 AVI 사이의 에어락 구역에 12트레이 수직 스마트 버퍼와 전면 독립 바이패스 JEDEC 언로더를 구비하여, 단기 AVI 정지(≤2분)는 버퍼로 흡수하고 장기 AVI PM 시에는 핸들러를 정지하지 않고 전면 바이패스로 무중단 반출하는 디커플링 물류 장치.',
    dependentClaims: [
      'AVI 바이패스 전환 시 핸들러 UPH 100%를 보존하고 직렬 시스템 OEE를 90.2% → 93.8% 수준으로 회복시키는 스케줄러',
      '바이패스 반출 트레이에 미검사(AVI-Pending) MES/RFID 플래그를 자동 기록해 전수 검사 누락을 원천 방지하는 추적 모듈',
    ],
    differentiation: '직렬 통합기 최대 약점(AVI PM 시 핸들러 동반 정지)을 12-Tray 버퍼 + 독립 바이패스로 완전 해소',
    valueImpact: '양산 라인 도입 결정적 실용 특허 (OEE +3.6%p 보전)',
  },
  {
    id: 'PAT-05',
    code: '특허 5호 · 32k 1:1 듀얼 레인',
    titleKo: '512P 핸들러 1:1 정합 듀얼-레인 병렬 6면 HEXA 광학 스테이지',
    category: '광학 / 택타임 정합',
    independentClaim:
      '단일 독립 석정반 위에 2개의 병렬 6면 HEXA 광학 검사 레인(Lane A/B, Z=±0.22m)을 배치하여 512P 파이널 테스트 핸들러의 32,000 UPH 처리 속도와 1:1 무대기 동기화하고, 단일 레인 대비 핸들러 대기 손실(37.5%)을 제거하는 초고속 인라인 비전 스테이지.',
    dependentClaims: [
      'Lane A/B 중 일측 광학 헤드 점검 시 잔여 레인 단독 운용(20,000 UPH Degraded Mode)으로 무정지 생산을 유지하는 페일오버 제어',
      '듀얼 레인 6면 판정 결과와 512P 전기 BIN을 융합해 단일 3-Bin JEDEC 스태커로 배출하며 풋프린트를 -41.5% 절감하는 통합 소터',
    ],
    differentiation: '단일 레인 AVI(20k UPH)의 37.5% 핸들러 유휴 병목 완전 제거 + 독립 배치 대비 설치 면적 -41.5% 절감',
    valueImpact: '32,000 UPH 1:1 정합 및 클린룸 면적 6.64m²/라인 절감 특허',
  },
]);

export const HTV_ROI_MODEL = Object.freeze({
  fxKrwPerUsd: 1350, // ₩13.5억 = $1.0M (docs/hybrid-htv-proposal-and-patents.md 기준)
  standaloneCapexPerLineKrwB: 32.0, // 억원 (1× Handler 15.0억 + 1.5× AVI 13.5억 + OHT/Buffer 3.5억)
  htvCapexPerLineKrwB: 26.5,        // 억원 (-5.5억 / -17.2% upfront CapEx 절감)
  incrementalModuleCostPerLineKrwB: 11.5, // 억원 (증분 통합 모듈 기준 Payback 산정)
  annualClosedLoopScrapSavePerLineKrwB: 3.60, // 억원/년 (48,000칩/라인·년)
  annualHandlingScrapSavePerLineKrwB: 1.35,   // 억원/년 (18,000칩/라인·년)
  annualCleanroomSpaceSavePerLineKrwB: 1.66,  // 억원/년 (6.64m²/라인 클린룸/HVAC)
  annualLaborOhtSavePerLineKrwB: 0.89,        // 억원/년 (인력·OHT/물류 절감)
  standaloneFootprintPerLineM2: 16.00,
  htvFootprintPerLineM2: 9.36,      // 4.80m × 1.95m
  floorSavedPerLineM2: 6.64,        // -41.5% 면적 절감
  annualScrapSavedChipsPerLine: 66000, // 48k Closed-Loop + 18k Handling
});

export const ALLINONE_ARCH_MODES = Object.freeze([
  {
    id: 'trinity',
    labelKo: 'TRINITY-X1 (3-in-1 통합)',
    shortKo: 'TRINITY-X1 3-in-1',
    descKo: 'Burn-In 타워 + 512P ATE 테스트 코어 + 에어락 절연 + 6면 AVI 완전 일체형',
    accent: '#a78bfa',
  },
  {
    id: 'hybrid',
    labelKo: 'HYBRID-HTV (Handler+AVI 2-in-1)',
    shortKo: 'HYBRID-HTV 2-in-1',
    descKo: '외부 Burn-In 팜 OHT 연계 + [512P Handler + 6면 AVI] 고효율 2-in-1 하이브리드',
    accent: '#38bdf8',
  },
  {
    id: 'linked',
    labelKo: 'OHT 분리 연계 (Baseline 3대)',
    shortKo: '분리 연계 기준선',
    descKo: '기존 3설비 독립 배치 + OHT/AGV 스마트 버퍼 연계 (CoT 기준선 100)',
    accent: '#94a3b8',
  },
]);

export const ALLINONE_BURNIN_PRESETS = Object.freeze([
  {
    id: 'hbm-15m',
    labelKo: '15분 고속 HBM/MFT',
    shortKo: '15m',
    burnInMinutes: 15,
    burnInCapacityDuts: 6144,
    descKo: 'HBM/KGD 단시간 고속 스트레스 (BI 실효 ~24.6k UPH → 3-in-1 고효율 달성)',
  },
  {
    id: 'short-60m',
    labelKo: '60분 단시간 BI',
    shortKo: '60m',
    burnInMinutes: 60,
    burnInCapacityDuts: 6144,
    descKo: '전장/특수 단시간 스크리닝 (BI 실효 ~6.1k UPH → 조건부 운용)',
  },
  {
    id: 'dram-240m',
    labelKo: '240분 표준 DRAM',
    shortKo: '4h',
    burnInMinutes: 240,
    burnInCapacityDuts: 6144,
    descKo: '양산 DDR5/LPDDR5X 표준 4시간 번인 (BI 실효 ~1.5k UPH → 핸들러 95% 유휴)',
  },
  {
    id: 'htol-720m',
    labelKo: '720분 장기 HTOL',
    shortKo: '12h',
    burnInMinutes: 720,
    burnInCapacityDuts: 6144,
    descKo: '서버/전장 12시간 고신뢰성 HTOL (BI 실효 ~512 UPH → 3-in-1 불가)',
  },
]);

export const ALLINONE_PRODUCT_VERDICTS = Object.freeze([
  {
    segment: '양산 DRAM (DDR5 / LPDDR5X)',
    burnInTime: '4 ~ 12시간 (HTOL)',
    recommendedArch: 'Option A · OHT/버퍼 분리 연계 또는 HYBRID-HTV',
    trinityVerdict: '비추천 (No-Go)',
    tier: 'nogo',
    reason: 'Burn-In 20~40대 : Handler 1대 비율 불균형으로 3-in-1 통합 시 Handler/AVI 유휴율 95%+',
  },
  {
    segment: '양산 3D NAND / UFS / eMCP',
    burnInTime: '2 ~ 8시간 (MFT)',
    recommendedArch: 'HYBRID-HTV (Handler + 6면 AVI 2-in-1)',
    trinityVerdict: '비추천 (No-Go)',
    tier: 'nogo',
    reason: '장시간 BI는 별도 DM1900N 팜으로 분리하고, UPH가 일치하는 Handler+AVI 2-in-1이 최적 CoT',
  },
  {
    segment: 'HBM / AI 가속기 KGD · 단시간 BI',
    burnInTime: '15 ~ 30분 (고속 스크리닝)',
    recommendedArch: 'TRINITY-X1 (3-in-1 통합 가능)',
    trinityVerdict: '조건부 권장 (Conditional Go)',
    tier: 'go',
    reason: '6,144 DUT × 15~30분 단시간 스트레스 시 실효 12k~24k UPH로 Handler/AVI와 택타임 정합',
  },
  {
    segment: '전장(AEC-Q100) · 다품종 소량 MFT',
    burnInTime: '30 ~ 60분 (소로트)',
    recommendedArch: 'TRINITY-X1 (에어락 제진 + 유니버설 캐리어 필수)',
    trinityVerdict: '조건부 가능 (Conditional)',
    tier: 'conditional',
    reason: '절대 UPH보다 무인 리드타임 단축·추적성·핸들링 손상 제로화가 우선인 고부가 라인에 적합',
  },
]);

export const ALLINONE_RD_ROADMAP = Object.freeze([
  {
    phase: 'Phase 1 (단기 · 6~12개월)',
    titleKo: 'OHT/AMR 스마트 버퍼 + BIB↔JEDEC 자동 변환 셀 구축',
    target: 'OEE 88%+ · 기존 설비 100% 재활용',
    keyTasks: [
      'DM1600CH/DM1900N 팜 ↔ M6242P/STH-5800 ↔ iPIS-SQ340HX 간 SECS/GEM·E84 통합 물류',
      '로트별 실시간 6면 결함 데이터와 Burn-In Fail Bit Map 통합 Traceability 구축',
    ],
  },
  {
    phase: 'Phase 2 (중기 · 12~24개월)',
    titleKo: 'HYBRID-HTV (512P Final Test Handler + 6-Side AVI 2-in-1) 상용화',
    target: '풋프린트 -30% · CoT -18% · 광학 드리프트 ≤ 1.0μm',
    keyTasks: [
      'Handler 언로더 직결 에어락 제진 브릿지(에어스프링 4점 분리 석정반) 개발',
      '중간 JEDEC 트레이 적재·재로딩 완전 제거 및 단일 3-Bin 출하 소터 통합',
    ],
  },
  {
    phase: 'Phase 3 (차세대 · 24~36개월)',
    titleKo: 'TRINITY-X1 (단시간 HBM/KGD·전장 특화 3-in-1 All-in-One) 파일럿',
    target: '캐리어 전환 3회→1회 · 원스톱 무인 리드타임 -65%',
    keyTasks: [
      '고내열 Open-Top 유니버설 하이브리드 캐리어(BIB+TestTray+AVI 공용) 표준화',
      '능동 열에어커튼 + 액티브 제진(Active Isolator) + 모듈형 급속 번인 타워 실증',
    ],
  },
]);

export const BURN_IN_PROFILES = Object.freeze([
  {
    id: 'cold-m10',
    labelKo: '-10°C 저온',
    targetTempC: -10,
    descKo: '저온 리텐션 및 전장급 콜드 스크리닝 (-10°C)',
    accent: '#38bdf8',
  },
  {
    id: 'std-85',
    labelKo: '85°C NAND/DRAM',
    targetTempC: 85,
    descKo: '표준 NAND / eMCP / LPDDR5 고온 동작 번인 (+85°C)',
    accent: '#f59e0b',
  },
  {
    id: 'htol-125',
    labelKo: '125°C HTOL',
    targetTempC: 125,
    descKo: '고온 가속 수명 시험(HTOL) 및 초기 불량 스크리닝 (+125°C)',
    accent: '#fb923c',
  },
  {
    id: 'accel-150',
    labelKo: '150°C 가속',
    targetTempC: 150,
    descKo: '초고온 전장·서버용 극한 스트레스 번인 (+150°C)',
    accent: '#ef4444',
  },
]);

export const AVI_PACKAGE_TYPES = Object.freeze([
  { id: 'bga-lff', labelKo: 'BGA LFF', descKo: '고밀도 DRAM/NAND Ball Grid Array (솔더볼 3D 공면도 핵심)', uphBase: 20500 },
  { id: 'qfn', labelKo: 'QFN', descKo: 'Quad Flat No-Lead 리드 프레임/측면 크랙 검사', uphBase: 23500 },
  { id: 'sip', labelKo: 'SiP', descKo: 'System-in-Package 다중 다이·수동소자 복합 패키지', uphBase: 17500 },
  { id: 'cis', labelKo: 'CIS', descKo: 'CMOS Image Sensor 글라스 표면 이물·마이크로 스크래치 검사', uphBase: 16000 },
]);

export const AVI_DEFECT_CLASSES = Object.freeze([
  { code: 'BALL_COPL', nameKo: '솔더볼 공면도 불량 (Coplanarity)', side: 'BOTTOM 3D', bin: 'reject' },
  { code: 'BALL_MISS', nameKo: '솔더볼 누락/브릿지 (Missing/Bridge)', side: 'BOTTOM 2D/3D', bin: 'reject' },
  { code: 'SIDE_CHIP', nameKo: '측면 치핑·크랙 (Side Chipping)', side: 'HEXA 4-SIDE', bin: 'reject' },
  { code: 'WARPAGE', nameKo: '패키지 휨 초과 (Warpage)', side: 'TOP 3D MOIRÉ', bin: 'rework' },
  { code: 'MARK_ERR', nameKo: '레이저 마킹 불량 (OCR/Mark)', side: 'TOP 2D', bin: 'rework' },
  { code: 'FM_CONTAM', nameKo: '표면 이물·오염 (Foreign Material)', side: 'TOP / 4-SIDE', bin: 'rework' },
]);

export const LINE_STAGES = Object.freeze([
  {
    index: 0,
    id: 'stage-burnin',
    equipmentId: 'dm1600ch',
    stepLabel: '① Burn-In',
    titleKo: '번인 테스트 (DI DM1600CH / DM1900N)',
    carrierKo: 'BIB (Burn-In Board · 24~48매/챔버)',
    tactKo: '배치 4~24시간 (대규모 병렬 3,000~6,000 DUT/챔버)',
    tempKo: '-10°C ~ +150°C 장기 열·전압 스트레스',
    accent: '#fb923c',
  },
  {
    index: 1,
    id: 'stage-handler',
    equipmentId: 'handler',
    stepLabel: '② Final Test Handler',
    titleKo: '파이널 테스트 핸들러 (M6242P / STH-5800 기존 연계)',
    carrierKo: 'Test Tray ↔ JEDEC Tray (512P 동시 측정)',
    tactKo: '택타임 ~44~64초/512P (29,000~42,200 UPH)',
    tempKo: '-55/-60°C ~ +125/+160°C 고속 ATE 도킹',
    accent: '#38bdf8',
    linkedProjectPath: '../memory-handler-3d-sim/index.html',
  },
  {
    index: 2,
    id: 'stage-avi',
    equipmentId: 'sq340hx',
    stepLabel: '③ 6-Side AVI',
    titleKo: '6면 외관 검사 (Intekplus iPIS-SQ340HX)',
    carrierKo: 'JEDEC Tray (멀티 피커 & 멀티 레일)',
    tactKo: '15,000 ~ 25,000 UPH (상온 1μm급 6면 광학)',
    tempKo: '상온(23°C ±1°C) 무진동 클린룸 정밀 비전',
    accent: '#22d3ee',
  },
]);

export const LINE_CAMERA_PRESETS = Object.freeze([
  { id: 'line-overview', labelKo: '3공정 전체', position: [1.35, 4.3, 12.2], target: [1.2, 1.0, 0.2] },
  { id: 'line-front', labelKo: '라인 정면', position: [1.2, 1.85, 12.6], target: [1.2, 1.05, 0.0] },
  { id: 'line-burnin', labelKo: '① 번인 존', position: [-4.9, 2.3, 4.3], target: [-3.8, 1.1, 0.0] },
  { id: 'line-handler', labelKo: '② 핸들러 존', position: [0.6, 2.5, 4.6], target: [0.0, 1.1, 0.0] },
  { id: 'line-avi', labelKo: '③ AVI 존', position: [4.9, 2.2, 4.2], target: [3.8, 1.05, 0.0] },
  { id: 'line-top', labelKo: '상단 레이아웃', position: [1.0, 12.2, 2.4], target: [1.0, 0.8, 0.0] },
]);

export const EQUIPMENT_SPECS = Object.freeze({
  dm1600ch: {
    id: 'dm1600ch',
    name: 'DI DM1600CH',
    shortName: 'DM1600CH',
    koreanName: 'DI DM1600CH DRAM 모니터링 번인 테스터 (MBT)',
    vendor: 'DI Corporation (디아이)',
    category: 'DRAM Burn-In (MBT)',
    badge: 'DRAM 번인',
    accentColor: '#fb923c',
    dimensions: { width: 2.2, height: 2.1, depth: 1.8 },
    footprintLabel: '2.20m(W) × 2.10m(H) × 1.80m(D)',
    summary:
      '고밀도 서버/모바일 DRAM(DDR5·LPDDR5X·HBM 패키지)의 초기 불량(Infant Mortality)을 고온·고전압 및 실시간 패턴 인가로 검출하는 대용량 모니터링 번인 챔버(MBT)입니다.',
    keySpecs: {
      '장비 구분': 'DRAM Monitoring Burn-In Tester (MBT)',
      '슬롯 / 병렬도': '48 BIB 슬롯 (4랙×12, 40mm 피치 · 450×570mm BIB · ~3,000~6,000 DUT)',
      '온도 제어 범위': 'RT ~ +150°C (저온 옵션 -10°C · ±1.5~3.0°C 강제 대류)',
      '캐리어 매체': '고내열 폴리이미드 BIB (Burn-In Board · 450×570mm)',
      '드라이버 / PG': '후면 고밀도 에지 커넥터 백플레인 + 채널별 독립 PE/PG 카드',
      '풋프린트': '2.20m × 2.10m × 1.80m (트윈 베이 단열 챔버)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '전체', position: [3.2, 2.35, 3.6], target: [0.0, 1.05, 0.0] },
      { id: 'front', labelKo: '전면 도어', position: [0.0, 1.25, 3.9], target: [0.0, 1.05, 0.1] },
      { id: 'bib-rack', labelKo: 'BIB 랙 내부', position: [0.9, 1.35, 2.1], target: [0.0, 1.1, 0.05] },
      { id: 'rear-pe', labelKo: '후면 백플레인', position: [-2.4, 1.85, -3.2], target: [0.0, 1.05, -0.45] },
      { id: 'thermal', labelKo: '열순환 블로워', position: [-2.7, 2.25, 2.0], target: [-0.25, 1.45, -0.25] },
    ],
    modules: [
      {
        id: 'dm1600-enclosure',
        equipmentId: 'dm1600ch',
        name: '단열 트윈 베이 챔버 외장 & 안전 도어',
        englishName: 'Insulated Twin-Bay Chamber Enclosure & Doors',
        category: '외장 / 안전',
        description:
          '고온 150°C 열손실과 클린룸 외기 유입을 차단하는 이중 실리콘 가스켓 단열 도어, 강화 투시창, 헤비듀티 래치 및 안전 인터록 프레임입니다.',
        specs: { '외장 치수': '2.20m × 2.10m × 1.80m', '단열 구조': '이중 스테인리스 내벽 + 미네랄 울 단열재', '도어 안전': '고온 자동 인터록 잠금' },
        sensors: ['도어 인터록 스위치', '외벽 표면 온도 센서', '챔버 차압 센서'],
        cameraOffset: [3.2, 2.3, 3.5],
        cameraTarget: [0.0, 1.05, 0.0],
      },
      {
        id: 'dm1600-bib-rack',
        equipmentId: 'dm1600ch',
        name: '고밀도 BIB 멀티 슬롯 랙 (48슬롯 · 4랙×12)',
        englishName: 'High-Density 48-Slot BIB Vertical Rack (4×12)',
        category: '테스트 존',
        description:
          '48장의 DRAM Burn-In Board(450×570mm, 40mm 피치)를 4개 수직 가이드 랙에 고밀도 적재하여 3,000~6,000개 DRAM DUT에 동시 전기·열 스트레스를 인가합니다.',
        specs: { '슬롯 수': '48 슬롯 (4랙 × 12단, 40mm 피치)', 'DUT 수용량': '약 3,072 ~ 6,144 DUT 동시 번인', '모니터링': '실시간 Fail Bit Map / Idd 전류 감시' },
        sensors: ['슬롯별 BIB 안착 감지 센서', '채널별 DUT 과전류 센서'],
        cameraOffset: [1.05, 1.35, 2.15],
        cameraTarget: [0.0, 1.12, 0.05],
      },
      {
        id: 'dm1600-bib-loader',
        equipmentId: 'dm1600ch',
        name: '전면 BIB 자동 삽입 셔틀 & 카트 도킹부',
        englishName: 'Front BIB Auto-Insertion Shuttle & Cart Interface',
        category: '로딩 / 이송',
        description:
          'BIB 로더/언로더 카트에서 챔버 내부 슬롯으로 보드를 균일 가압 삽입·인출하는 전면 정렬 가이드 및 셔틀 기구입니다.',
        specs: { '삽입 방식': '전면 직선 가이드 자동 클램프', '커넥터 보호': '소프트 도킹 토크 리미터', '지원 연동': '수동 카트 / AGV·AMR 자동 로더' },
        sensors: ['삽입 스트로크 엔코더', 'BIB ID 바코드/RFID 리더'],
        cameraOffset: [1.55, 1.1, 2.65],
        cameraTarget: [0.0, 0.72, 0.85],
      },
      {
        id: 'dm1600-backplane',
        equipmentId: 'dm1600ch',
        name: '후면 고핀수 백플레인 & Driver/PG 카드 케이지',
        englishName: 'Rear High-Pin Backplane & Driver/PG Card Cage',
        category: '신호 / 일렉트로닉스',
        description:
          '챔버 단열 벽면을 관통하는 고내열 에지 커넥터 백플레인과 각 슬롯에 고속 테스트 패턴을 인가하는 Pattern Generator(PG)/Pin Electronics(PE) 보드 케이지입니다.',
        specs: { '신호 채널': '슬롯당 고속 클럭·어드레스·I/O 드라이버', '열격리': '단열 피드스루 벽면 분리', '냉각': '후면 전자부 전용 공랭 팬 어레이' },
        sensors: ['PG/PE 보드 온도 센서', '신호 무결성 루프백 모니터'],
        cameraOffset: [-2.2, 1.7, -3.1],
        cameraTarget: [0.0, 1.05, -0.58],
      },
      {
        id: 'dm1600-thermal',
        equipmentId: 'dm1600ch',
        name: '고유량 열순환 블로워 · 히터뱅크 · 칠러 냉각부',
        englishName: 'Centrifugal Thermal Blower, Heater Bank & Chiller Unit',
        category: '열제어 / 공조',
        description:
          '원심 순환 블로워, 시즈 히터 뱅크, 핀 열교환기(냉각수/LN2 옵션)를 통해 모든 BIB 표면 간 온도 편차를 ±1.5°C 이내로 유지합니다.',
        specs: { '제어 범위': '-10°C ~ +150°C', '온도 균일도': '±1.5°C (전 슬롯 기준)', '승온/냉각': '3~5°C/min PID 정밀 램핑' },
        sensors: ['RTD 다점 챔버 온도계', '풍압 차압계', '과열 차단(OTP) 서모스탯'],
        cameraOffset: [-2.55, 2.2, 1.8],
        cameraTarget: [-0.2, 1.48, -0.25],
      },
      {
        id: 'dm1600-power',
        equipmentId: 'dm1600ch',
        name: '대용량 프로그래머블 DC 전원반 & 버스바',
        englishName: 'Programmable High-Current DC Power Cabinet & Busbars',
        category: '전원 / 안전',
        description:
          '4,000여 개 DRAM DUT에 정밀 VDD/VDDQ 전압을 독립 공급하는 대용량 DC 파워 서플라이, 구리 버스바, 누전·과전류 차단기 캐비닛입니다.',
        specs: { '정격 용량': '최대 25kW (3상 380V AC 입력)', '채널 제어': '슬롯별 OVP/OCP 실시간 보호', '버스바': '고전류 동(Copper) 버스바 분배' },
        sensors: ['채널별 전압/전류 센싱', '누전/아크 차단 인터록'],
        cameraOffset: [2.7, 1.4, 1.8],
        cameraTarget: [0.85, 0.85, -0.1],
      },
      {
        id: 'dm1600-hmi',
        equipmentId: 'dm1600ch',
        name: '오퍼레이터 HMI 콘솔 · EMO · 4단 시그널 타워',
        englishName: 'Operator HMI Console, E-Stop & Signal Status Tower',
        category: '제어 / UI',
        description:
          '레시피 실행, 슬롯별 Fail Map 실시간 확인, 온도 프로파일 모니터링 및 비상정지(EMO) 제어를 통합 제공하는 클린룸 HMI 스테이션입니다.',
        specs: { '인터페이스': '19" 터치 HMI + SECS/GEM 호스트 연동', '시그널 타워': '4단 LED (Red/Amber/Green/Blue)', '안전': '하드와이어드 EMO 비상 차단' },
        sensors: ['EMO 접점 상태', 'SECS/GEM 통신 하트비트'],
        cameraOffset: [2.4, 1.65, 2.3],
        cameraTarget: [1.05, 1.45, 0.55],
      },
    ],
  },

  dm1900n: {
    id: 'dm1900n',
    name: 'DI DM1900N',
    shortName: 'DM1900N',
    koreanName: 'DI DM1900N NAND / eMCP 멀티 플렉시빌리티 테스터 (MFT)',
    vendor: 'DI Corporation (디아이)',
    category: 'NAND / eMCP Burn-In (MFT)',
    badge: 'NAND MFT',
    accentColor: '#14b8a6',
    dimensions: { width: 1.9, height: 2.0, depth: 1.65 },
    footprintLabel: '1.90m(W) × 2.00m(H) × 1.65m(D)',
    summary:
      '차세대 3D NAND, UFS, eMCP 및 SSD 패키지를 위한 독립 멀티존 고속 플렉시빌리티 번인/테스트 시스템(MFT)으로, 존별 독립 온도 제어와 고속 I/O FPGA 핀 일렉트로닉스를 통합했습니다.',
    keySpecs: {
      '장비 구분': 'NAND Flash / eMCP Multi-Flexibility Tester (MFT)',
      '모듈 구성': '4~6 독립 열제어 미니 챔버 존 × 24 플렉스 슬롯 (1:1 드라이버-BIB)',
      '온도 제어 범위': '-10°C ~ +150°C (존별 독립 정밀 제어 · 승온 ≤60분)',
      '고속 I/O': '슬롯당 144 고속 I/O + FPGA PE 컨트롤러 (Toggle/ONFI·UFS)',
      '냉각 / 전원': '존별 독립 공랭·수랭 매니폴드 + 개별 프로그래밍 전원 모듈',
      '풋프린트': '1.90m × 2.00m × 1.65m (모듈러 멀티존 캐비닛)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '전체', position: [2.95, 2.2, 3.35], target: [0.0, 1.0, 0.0] },
      { id: 'front', labelKo: '멀티존 전면', position: [0.0, 1.2, 3.6], target: [0.0, 1.0, 0.1] },
      { id: 'flex-slots', labelKo: '독립 플렉스 존', position: [0.95, 1.25, 2.0], target: [0.0, 1.05, 0.1] },
      { id: 'highspeed-pe', labelKo: '고속 PE / FPGA', position: [-2.2, 1.65, -2.95], target: [0.0, 1.0, -0.45] },
      { id: 'manifold', labelKo: '멀티존 냉각 매니폴드', position: [-2.4, 2.05, 1.65], target: [-0.3, 1.25, -0.2] },
    ],
    modules: [
      {
        id: 'dm1900-enclosure',
        equipmentId: 'dm1900n',
        name: '모듈러 멀티존 클린룸 캐비닛 & 베이 도어',
        englishName: 'Modular Multi-Zone Cabinet & Bay Doors',
        category: '외장 / 안전',
        description:
          '딥 네이비·틸 악센트와 브러시드 알루미늄 프레임으로 구성된 모듈러 캐비닛으로, 각 열제어 존을 독립 개폐하여 다품종·엔지니어링 로트를 동시 운용할 수 있습니다.',
        specs: { '외장 치수': '1.90m × 2.00m × 1.65m', '도어 구성': '독립 4-Bay 미니 챔버 도어', '유지보수': '전면 모듈러 서비스 액세스' },
        sensors: ['존별 도어 인터록', 'EMI 실드 접지 감시'],
        cameraOffset: [2.95, 2.15, 3.3],
        cameraTarget: [0.0, 1.0, 0.0],
      },
      {
        id: 'dm1900-flex-slots',
        equipmentId: 'dm1900n',
        name: '독립 멀티존 고속 플렉스 슬롯 (4~6존 / 24슬롯)',
        englishName: 'Independent Multi-Zone High-Speed Flex Slots (24 Slots)',
        category: '테스트 존',
        description:
          '독립 열제어 존이 서로 다른 온도·전압 레시피를 동시 수행하며, 1:1 드라이버-BIB 구조의 24개 플렉스 슬롯에 NAND·eMCP·UFS 고속 BIB를 장착합니다.',
        specs: { '존 구성': '4~6 독립 열제어 존 · 총 24 BIB 슬롯 (1:1 드라이버)', '고속 I/O': '슬롯당 144 고속 I/O 채널 (최대 ~1,536 DUT)', '특징': '다품종 동시 테스트(Multi-Flexibility)' },
        sensors: ['존별 독립 온도 바', '슬롯별 소켓 컨택 검출'],
        cameraOffset: [0.95, 1.25, 2.0],
        cameraTarget: [0.0, 1.05, 0.1],
      },
      {
        id: 'dm1900-highspeed-pe',
        equipmentId: 'dm1900n',
        name: '고속 I/O Pin Electronics & FPGA 드로어',
        englishName: 'High-Speed I/O Pin Electronics & FPGA Controller Drawers',
        category: '신호 / 일렉트로닉스',
        description:
          'NAND Toggle / UFS 고속 프로토콜을 실시간 생성·검증하는 FPGA 드로어, 구리 히트파이프 냉각 블록 및 동축 고속 하네스 번들입니다.',
        specs: { '데이터 레이트': '고속 NAND / UFS I/O 대응', '열관리': '구리 히트파이프 + 수랭 콜드플레이트', '배선': '임피던스 매칭 고속 동축 하네스' },
        sensors: ['FPGA 다이 온도 센서', '링크 아이(Eye) 마진 모니터'],
        cameraOffset: [-2.1, 1.6, -2.9],
        cameraTarget: [0.0, 1.0, -0.45],
      },
      {
        id: 'dm1900-thermal-manifold',
        equipmentId: 'dm1900n',
        name: '존별 정밀 공랭·액랭 열제어 매니폴드',
        englishName: 'Per-Zone Precision Air/Liquid Cooling Manifold',
        category: '열제어 / 공조',
        description:
          '각 테스트 존의 발열량(고속 NAND Read/Program 발열)에 맞춰 개별 유량을 PID 제어하는 콤팩트 블로워 및 냉각수 매니폴드입니다.',
        specs: { '온도 정확도': '±1.0°C (존별 독립 PID)', '냉각 방식': '하이브리드 공랭 + 액랭 열교환', '응답성': '고발열 DUT 동적 열보상' },
        sensors: ['냉각수 유량·누수 센서', '존별 흡기/배기 RTD'],
        cameraOffset: [-2.35, 2.0, 1.65],
        cameraTarget: [-0.25, 1.25, -0.2],
      },
      {
        id: 'dm1900-carrier-shuttle',
        equipmentId: 'dm1900n',
        name: '전면 정밀 BIB/소켓 캐리어 도킹 셔틀',
        englishName: 'Front Precision Carrier Docking Tray & Rails',
        category: '로딩 / 이송',
        description:
          '고속 임피던스 커넥터의 핀 손상을 방지하는 정밀 리니어 가이드 레일과 전면 캐리어 도킹 스테이션입니다.',
        specs: { '정렬 정밀도': '±0.05mm 가이드 핀 정합', '도킹 방식': '저삽입력(ZIF) 레버 어시스트', '호환': 'NAND / eMCP / UFS / BGA SSD BIB' },
        sensors: ['도킹 리미트 스위치', '캐리어 바코드 스캐너'],
        cameraOffset: [1.35, 1.05, 2.45],
        cameraTarget: [0.0, 0.65, 0.72],
      },
      {
        id: 'dm1900-power-telemetry',
        equipmentId: 'dm1900n',
        name: '슬롯별 고전류 전원 모듈 · 텔레메트리 · 배기 덕트',
        englishName: 'Per-Slot Power Modules, Telemetry & Exhaust Duct',
        category: '전원 / 안전',
        description:
          '각 존의 고속 NAND/SSD 부하 변동을 실시간 추적하는 모듈형 DPS 전원부와 진단 LED, 후면 배기 덕트입니다.',
        specs: { '전원 구조': '슬롯별 독립 DPS(Device Power Supply)', '진단': '실시간 전류 파형 텔레메트리 LED', '배기': '상부/후면 클린룸 배기 덕트 연동' },
        sensors: ['채널별 고속 전류 ADC', '배기 온도·풍량 센서'],
        cameraOffset: [2.4, 1.35, 1.6],
        cameraTarget: [0.72, 0.88, -0.12],
      },
      {
        id: 'dm1900-hmi',
        equipmentId: 'dm1900n',
        name: '듀얼 진단 오퍼레이터 HMI · EMO · 시그널 타워',
        englishName: 'Dual-Screen Operator HMI, E-Stop & Signal Tower',
        category: '제어 / UI',
        description:
          '4개 독립 존의 온도·전압·불량 로그를 한눈에 관제하는 듀얼 진단 HMI, 비상정지 스위치 및 4색 LED 시그널 타워입니다.',
        specs: { '디스플레이': '메인 제어 터치스크린 + 존 진단 서브 모니터', '통신': 'SECS/GEM · 설비 통합 MES 연계', '안전': '이중화 EMO 안전 릴레이' },
        sensors: ['EMO 인터록', '원격 MES 통신 상태'],
        cameraOffset: [2.2, 1.65, 2.2],
        cameraTarget: [0.88, 1.38, 0.5],
      },
    ],
  },

  sq340hx: {
    id: 'sq340hx',
    name: 'Intekplus iPIS-SQ340HX',
    shortName: 'iPIS-SQ340HX',
    koreanName: '인텍플러스 iPIS-SQ340HX 6면 반도체 패키지 외관 검사기 (AVI)',
    vendor: 'Intekplus (인텍플러스)',
    category: '6-Side Package AVI (HEXA)',
    badge: '6면 AVI',
    accentColor: '#22d3ee',
    dimensions: { width: 2.1, height: 1.95, depth: 1.45 },
    footprintLabel: '2.10m(W) × 1.95m(H) × 1.45m(D)',
    summary:
      '인텍플러스 HEXA 플랫폼 기반 초고속 6면(Top 2D/3D + 4-Side + Bottom 2D/3D) 반도체 패키지 자동 외관 검사기(AVI)로, 멀티 피커 리니어 이송과 딥러닝 AI 결함 분류로 최대 25,000 UPH를 달성합니다.',
    keySpecs: {
      '장비 구분': 'HEXA 6-Side Automatic Visual Inspection (AVI)',
      '처리량 (UPH)': '15,000 ~ 25,000 UPH (일반 BGA · 소형 PKG 최대 70k~80k UPH)',
      '대응 패키지': '2×2mm ~ 120×120mm (BGA LFF / QFN / SiP / CIS)',
      '검사 커버리지': '6면 100% (Top 2D/3D 듀얼 무아레 + 4-Side 프리즘/LFF + Bottom 3D 볼)',
      '3D 정밀도': '1~2μm급 반복 정밀도 (솔더볼 공면도·휨·마이크로 크랙)',
      'AI 엔진': '딥러닝 GPU 추론 서버 (과검 최소화 및 결함 자동 분류)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '전체', position: [3.05, 2.15, 3.25], target: [0.0, 0.98, 0.0] },
      { id: 'front', labelKo: '파노라마 전면', position: [0.0, 1.18, 3.45], target: [0.0, 0.98, 0.05] },
      { id: 'optics', labelKo: '6면 광학 헤드', position: [0.45, 1.52, 1.85], target: [0.0, 1.05, 0.0] },
      { id: 'gantry', labelKo: '멀티 피커 갠트리', position: [-1.4, 1.75, 2.05], target: [-0.2, 1.15, 0.0] },
      { id: 'sorter', labelKo: '멀티빈 소터', position: [2.25, 1.45, 2.15], target: [0.75, 0.95, 0.0] },
    ],
    modules: [
      {
        id: 'sq340-enclosure',
        equipmentId: 'sq340hx',
        name: '무진동 석정반 베이스 · 파노라마 클린룸 외장 · FFU',
        englishName: 'Granite Vibration-Isolated Base, Panoramic Enclosure & FFU',
        category: '외장 / 제진',
        description:
          '1μm급 3D 광학 정밀도를 유지하기 위한 고정밀 석정반(Granite) 제진 베드, 파노라마 강화유리 도어 및 상부 FFU(Fan Filter Unit) 청정 후드입니다.',
        specs: { '외장 치수': '2.10m × 1.95m × 1.45m', '광학 정반': '고강성 제진 석정반 + 에어 아이솔레이터', '청정도': '내부 ULPA FFU 양압 유지' },
        sensors: ['제진 레벨 센서', '파노라마 도어 인터록', 'FFU 차압계'],
        cameraOffset: [3.0, 2.1, 3.2],
        cameraTarget: [0.0, 0.98, 0.0],
      },
      {
        id: 'sq340-loader-stackers',
        equipmentId: 'sq340hx',
        name: '좌측 JEDEC 트레이 로더 스태커 & 셔틀',
        englishName: 'Left JEDEC Tray Loader Stackers & Shuttle',
        category: '로딩 / 이송',
        description:
          '파이널 테스트 완료 JEDEC 트레이를 다단 적재해 피킹 존으로 연속 공급하는 엘리베이터 로더 스태커와 셔틀 스테이지입니다.',
        specs: { '캐리어': '표준 JEDEC Tray (BGA / QFN / SiP / CIS)', '스태커': '듀얼 자동 엘리베이터 (무정지 교체)', '바코드': '로트/트레이 자동 매핑' },
        sensors: ['트레이 적재 높이 센서', '트레이 클램프 확인 센서'],
        cameraOffset: [-2.15, 1.42, 2.25],
        cameraTarget: [-0.78, 0.92, 0.05],
      },
      {
        id: 'sq340-picker-gantry',
        equipmentId: 'sq340hx',
        name: '초고속 멀티 피커 X-Y-Z 리니어 모터 갠트리',
        englishName: 'High-Speed Multi-Picker X-Y-Z Linear Motor Gantry',
        category: '이송 / 로보틱스',
        description:
          '무마찰 리니어 모터와 쿼드 진공 노즐 피커로 패키지를 로더→Top→4-Side→Bottom→언로더 경로로 초고속 동기 이송합니다.',
        specs: { '구동': '고응답 리니어 모터 + 리니어 엔코더', '노즐': '다축 독립 진공 피커 헤드', '위치 정밀도': '±5μm 고속 정지' },
        sensors: ['리니어 스케일 엔코더', '노즐별 진공 압력 센서'],
        cameraOffset: [-0.95, 1.72, 2.1],
        cameraTarget: [0.0, 1.24, 0.0],
      },
      {
        id: 'sq340-top-3d-optics',
        equipmentId: 'sq340hx',
        name: 'Top 2D/3D 비전 & 레이저 무아레(Moiré) 스테이션',
        englishName: 'Top 2D/3D Vision & Laser Moiré Warpage Station',
        category: '6면 광학',
        description:
          '텔레센트릭 고해상도 카메라, 동축 돔 조명 및 구조광/레이저 무아레 프로젝터로 패키지 상면 마킹, 이물, 크랙 및 3D 휨(Warpage)을 정밀 계측합니다.',
        specs: { '검출 항목': '레이저 마킹 OCR · 표면 스크래치 · 3D Warpage', '광학계': '텔레센트릭 렌즈 + 멀티 앵글 동축 LED', '3D 측정': '위상천이 무아레 / 레이저 프로파일링' },
        sensors: ['Top 2D/3D CMOS 카메라', '레이저 변위 프로젝터'],
        cameraOffset: [-0.2, 1.65, 1.75],
        cameraTarget: [-0.22, 1.12, 0.0],
      },
      {
        id: 'sq340-side-4-optics',
        equipmentId: 'sq340hx',
        name: 'HEXA 4면(4-Side) 프리즘·멀티카메라 검사 모듈',
        englishName: 'HEXA 4-Side Prism & Multi-Camera Turret Module',
        category: '6면 광학',
        description:
          '패키지 4개 측면을 45° 정밀 광학 프리즘과 4방향 스트로브 조명으로 동시 촬영하여 측면 미세 크랙, 치핑, 몰드 박리(Delamination)를 전수 검사합니다.',
        specs: { '검사면': '동·서·남·북 4측면 동시 촬상', '조명': '고속 멀티채널 LED 스트로브', '검출': '마이크로 크랙 · 치핑 · 리드 변형' },
        sensors: ['4방향 텔레센트릭 측면 카메라', '고속 스트로브 컨트롤러'],
        cameraOffset: [0.25, 1.48, 1.65],
        cameraTarget: [0.04, 1.04, 0.0],
      },
      {
        id: 'sq340-bottom-3d-optics',
        equipmentId: 'sq340hx',
        name: 'Bottom 2D/3D 솔더볼 공면도(Coplanarity) 스테이션',
        englishName: 'Bottom 2D/3D Solder Ball Coplanarity Station',
        category: '6면 광학',
        description:
          '이송 레일 하부에서 상향 광학계와 로우앵글 링 조명으로 BGA 솔더볼 높이, 공면도, 볼 피치, 누락 및 브릿지를 1μm급으로 검사합니다.',
        specs: { '검출 항목': '솔더볼 공면도 · 볼 직경/피치 · Missing/Bridge', '구조': '언더-레일 상향 텔레센트릭 3D 광학 헤드', '정밀도': 'Z축 높이 반복도 ≤ 1.5μm' },
        sensors: ['하부 3D 위상 프로파일러', '동축/저각 링 LED 어레이'],
        cameraOffset: [0.75, 1.18, 1.72],
        cameraTarget: [0.26, 0.92, 0.0],
      },
      {
        id: 'sq340-sorter-unloader',
        equipmentId: 'sq340hx',
        name: '우측 멀티빈 언로더 스태커 (GOOD / REWORK / REJECT)',
        englishName: 'Right Multi-Bin Unloader Stackers (Good / Rework / Reject)',
        category: '언로딩 / 분류',
        description:
          '6면 광학 + 딥러닝 판정 결과에 따라 양품(GOOD), 재검(REWORK), 불량(REJECT) 전용 JEDEC 트레이 스태커로 실시간 자동 분류 적재합니다.',
        specs: { '분류 베이': 'GOOD(녹) · REWORK(황) · REJECT(적) 3-Bin', '트레이 감지': '포켓별 오삽입 방지 비전 체크', '연동': 'E84 OHT / AGV 자동 반출 대응' },
        sensors: ['빈별 트레이 만재 센서', '칼라 LED 베이 상태표시등'],
        cameraOffset: [2.15, 1.4, 2.2],
        cameraTarget: [0.78, 0.9, 0.05],
      },
      {
        id: 'sq340-vision-hmi',
        equipmentId: 'sq340hx',
        name: '딥러닝 AI 비전 서버 랙 · 오퍼레이터 HMI · 시그널 타워',
        englishName: 'Deep Learning AI Vision Server, Operator HMI & Signal Tower',
        category: 'AI / 제어',
        description:
          '하부 GPU 비전 연산 서버에서 6면 영상 추론을 실시간 처리하며, 스윙암 HMI로 결함 오버레이·수율 통계 및 3색 시그널 타워를 제어합니다.',
        specs: { 'AI 서버': '멀티 GPU 실시간 딥러닝 추론 랙', '과검 저감': '규칙 기반 대비 가성불량(False Reject) 대폭 감소', '표준 통신': 'SECS/GEM · RMS 레시피 관리' },
        sensors: ['GPU 서버 열감지', 'SECS/GEM 호스트 링크'],
        cameraOffset: [2.25, 1.5, 2.45],
        cameraTarget: [0.95, 1.15, 0.48],
      },
    ],
  },

  handler: {
    id: 'handler',
    name: 'M6242P / STH-5800 (기존 연계)',
    shortName: 'Handler 연계',
    koreanName: '파이널 테스트 핸들러 (Advantest M6242P / SEMES STH-5800 연계)',
    vendor: 'Advantest / SEMES',
    category: 'Final Test Handler (Linked)',
    badge: '기존 시뮬레이터 연계',
    accentColor: '#38bdf8',
    dimensions: { width: 3.1, height: 2.05, depth: 1.75 },
    footprintLabel: '3.60~3.80m(W) × 2.15~2.20m(H) × 1.90~1.96m(D)',
    linkedProjectPath: '../memory-handler-3d-sim/index.html',
    summary:
      '번인 공정을 마친 패키지를 512P 초고병렬 전기 테스트(ATE 직결 도킹)로 고속 선별하는 파이널 테스트 핸들러 단계로, 별도 구축된 `../memory-handler-3d-sim` 상세 시뮬레이터와 직접 연계됩니다.',
    keySpecs: {
      '장비 구분': 'Final Memory Test Handler (기존 구축 시뮬레이터 연계)',
      '대표 기종': 'Advantest M6242P (42.2k UPH) · SEMES STH-5800 (29k UPH @ 3BIN)',
      '병렬도 / 택타임': '512P 동시 측정 (택타임 ~44~64초)',
      '온도 범위': '-55/-60°C ~ +125/+160°C (Soak / Test / Desoak 3챔버)',
      '캐리어 매체': 'JEDEC Tray ↔ 512P 내열 Test Carrier Tray 폐루프 순환',
      '상세 시뮬레이터': '../memory-handler-3d-sim (M6242P + STH-5800 상세 3D)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '핸들러 전체', position: [0.8, 2.5, 4.8], target: [0.0, 1.05, 0.0] },
    ],
    modules: [
      {
        id: 'handler-main-body',
        equipmentId: 'handler',
        name: '파이널 테스트 핸들러 본체 (M6242P / STH-5800 연계)',
        englishName: 'Final Test Handler Core Unit (Linked M6242P / STH-5800)',
        category: '2단계 공정 연계',
        description:
          '번인 완료 로트를 512P 테스트 트레이에 적재하여 -60~+160°C 열 챔버에서 고속 ATE 전기 검사를 수행하고 Multi-BIN 분류 후 AVI로 인계합니다.',
        specs: { '병렬도': '512P 동시 테스트', 'UPH': '29,000 ~ 42,200 UPH', '상세 뷰': '../memory-handler-3d-sim 연계' },
        sensors: ['Soak/Test/Desoak 온도 센서', '512P 컨택 평탄도 센서'],
        cameraOffset: [0.6, 2.3, 4.4],
        cameraTarget: [0.0, 1.05, 0.0],
      },
      {
        id: 'handler-stocker-io',
        equipmentId: 'handler',
        name: '전면 멀티베이 JEDEC 트레이 스토커 & 셔틀',
        englishName: 'Front Multi-Bay JEDEC Tray Stocker & Shuttle',
        category: '캐리어 I/O',
        description:
          '번인 언로더에서 변환된 JEDEC 트레이를 투입받고, 양품(BIN1) 트레이를 다음 6면 AVI(iPIS-SQ340HX)로 반출하는 7~9베이 전면 스토커입니다.',
        specs: { '스토커 구성': '7~9베이 공용 타이밍벨트 수직 엘리베이터', '출력 매체': '표준 JEDEC Tray → 6면 AVI 직결 가능' },
        sensors: ['베이별 트레이 재고 센서', 'OHT/AGV 포트 인터록'],
        cameraOffset: [-1.1, 1.6, 3.6],
        cameraTarget: [0.0, 0.72, 0.75],
      },
      {
        id: 'handler-ate-dock',
        equipmentId: 'handler',
        name: '후면 512P 메모리 ATE 테스터 도킹 인터페이스',
        englishName: 'Rear 512P Memory ATE Test Head Docking Interface',
        category: 'ATE 도킹',
        description:
          'Advantest T5503HS/T5833 또는 Teradyne Magnum 테스트 헤드와 Hi-Fix 소켓 보드로 직결되어 512개 소자를 동시 계측합니다.',
        specs: { '도킹 방식': '하부 수평(M6242P) / 90° 수직(STH-5800)', '소켓 인터페이스': '512P Hi-Fix + 푸셔 매치 플레이트' },
        sensors: ['도킹 캠 락 센서', '컨택 하중 로드셀'],
        cameraOffset: [-1.8, 2.0, -3.8],
        cameraTarget: [0.0, 1.0, -0.85],
      },
    ],
  },

  allinone: {
    id: 'allinone',
    name: 'Project TRINITY-X1',
    shortName: 'TRINITY-X1 (3공정 통합)',
    koreanName: 'Project TRINITY-X1 후공정 3-in-1 통합 컨셉 (Burn-In + Final Test + 6-Side AVI)',
    vendor: 'All-in-One Concept Studio',
    category: '3-Process Integrated Concept',
    badge: '3공정 통합 컨셉',
    accentColor: '#a78bfa',
    dimensions: { width: 4.4, height: 2.25, depth: 1.85 },
    footprintLabel: '4.40m(W) × 2.25m(H) × 1.85m(D) (분리 제진 듀얼 프레임)',
    summary:
      'Burn-In(Zone A), 512P ATE Final Test(Zone B), 열·진동 차단 에어락 브릿지(Zone C), 그리고 물리적으로 분리된 석정반 6면 HEXA AVI(Zone D)를 단일 플랫폼에서 검증하는 3공정 통합 컨셉 시뮬레이터입니다. 실시간으로 TRINITY-X1(3-in-1)과 HYBRID-HTV(Handler+AVI 2-in-1) 아키텍처를 전환 비교할 수 있습니다.',
    keySpecs: {
      '컨셉 아키텍처': 'TRINITY-X1 (3-in-1) ↔ HYBRID-HTV (Handler+AVI 2-in-1) 전환',
      'Zone A (번인/포트)': '다단 고속 번인 타워 (최대 16,384 DUT) 또는 OHT 외부 팜 도킹 포트',
      'Zone B (파이널 테스트)': '512P 하이브리드 ATC 열척 + 직결 ATE 테스트 코어 (32,000 UPH)',
      'Zone C (절연 에어락)': '고압 드라이 에어커튼 + 공압/엘라스토머 진동 절연 브릿지',
      'Zone D (6면 AVI)': '4점 에어스프링 독립 석정반 + 6면 HEXA 광학 (22,000 UPH, ≤1.2μm)',
      '공통 캐리어': 'Open-Top 유니버설 하이브리드 캐리어 (캐리어 전환 3회 → 1회)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '전체', position: [1.55, 2.85, 6.25], target: [0.55, 1.05, 0.0] },
      { id: 'airlock', labelKo: '열·진동 에어락', position: [0.75, 1.75, 2.65], target: [0.65, 1.05, 0.0] },
      { id: 'bi-test', labelKo: '번인·512P 코어', position: [-1.45, 2.05, 3.65], target: [-0.85, 1.08, 0.0] },
      { id: 'avi-bay', labelKo: '석정반 6면 AVI', position: [2.15, 1.85, 2.85], target: [1.48, 1.02, 0.0] },
      { id: 'top', labelKo: '상단 구조', position: [0.55, 6.65, 1.45], target: [0.55, 0.95, 0.0] },
    ],
    modules: [
      {
        id: 'trinity-enclosure',
        equipmentId: 'allinone',
        name: '듀얼 프레임 클린룸 외장 · 중앙 HMI · 시그널 타워',
        englishName: 'Split Dual-Frame Cleanroom Enclosure & Central HMI',
        category: '외장 / 구조 분리',
        description:
          '열·진동 발생부(Zone A~B)와 초정밀 광학부(Zone D)의 기계적 프레임을 구조적으로 분리(Split Frame)하여 공진 전달을 차단하는 TRINITY-X1 전용 클린룸 외장입니다.',
        specs: { '외장 치수': '4.40m(W) × 2.25m(H) × 1.85m(D)', '프레임 구조': '열/프레스 프레임 ↔ 석정반 프레임 10mm 물리 절연 갭', 'HMI': '통합 3공정 관제 터치스크린 + 4단 시그널 타워' },
        sensors: ['양측 프레임 가속도계(진동 전달률)', '도어 안전 인터록'],
        cameraOffset: [1.55, 2.85, 6.25],
        cameraTarget: [0.55, 1.05, 0.0],
      },
      {
        id: 'trinity-bi-tower',
        equipmentId: 'allinone',
        name: 'Zone A · 다단 고속 번인 타워 / OHT 외부 팜 도킹 포트',
        englishName: 'Zone A Multi-Tier Burn-In Tower / OHT External Farm Port',
        category: 'Zone A · 번인',
        description:
          'TRINITY-X1 모드에서는 15~60분 단시간 스트레스 특화 다단 번인 타워로 동작하며, HYBRID-HTV 모드에서는 외부 대규모 번인 팜과 OHT/AGV로 연계하는 고속 버퍼 도킹 포트로 전환됩니다.',
        specs: { '수용 용량': '1,024 ~ 16,384 DUT (가변 시뮬레이션)', '온도 범위': '-10°C ~ +150°C 고속 램핑 열순환', '하이브리드 전환': '외부 BI 팜 20~40대 OHT 직결 포트 지원' },
        sensors: ['다단 슬롯 RTD 열센서', 'OHT E84 광통신 포트'],
        cameraOffset: [-2.1, 2.0, 3.3],
        cameraTarget: [-1.5, 1.1, 0.0],
      },
      {
        id: 'trinity-test-core',
        equipmentId: 'allinone',
        name: 'Zone B · 512P ATE 직결 파이널 테스트 코어 & 하이브리드 ATC',
        englishName: 'Zone B Direct 512P ATE Final Test Core & Hybrid ATC',
        category: 'Zone B · 파이널 테스트',
        description:
          '번인 완료 유니버설 캐리어를 즉시 512P ATE 소켓 월로 이송해 고속 전기·기능 테스트(32,000 UPH급)를 수행하며, 액티브 열제어 척(ATC)과 바이패스 셔틀을 통합했습니다.',
        specs: { '동시 측정': '512P 초고병렬 ATE 직결 도킹', '처리 능력': '최대 32,000 UPH (택타임 ~57.6s)', '프레스 하중': '최대 55kN 고강성 반력 흡수 프레임' },
        sensors: ['512P 컨택 로드셀', 'ATC 칩 표면 열센서', '프레스 진동 댐퍼 센서'],
        cameraOffset: [-0.4, 1.95, 3.2],
        cameraTarget: [-0.2, 1.1, 0.0],
      },
      {
        id: 'trinity-airlock',
        equipmentId: 'allinone',
        name: 'Zone C · 열 에어커튼 & 공압 진동 절연 에어락 브릿지',
        englishName: 'Zone C Thermal Air-Curtain & Vibration-Isolation Airlock Bridge',
        category: 'Zone C · 열/진동 절연',
        description:
          'Zone B의 125~150°C 열풍·결로와 55kN 프레스 충격이 Zone D 광학계로 넘어가지 않도록 드라이 에어커튼(이슬점 -70°C), 급속 복온 칠러 및 비접촉 엘라스토머 댐퍼로 차단하는 핵심 절연 관문입니다.',
        specs: { '열차단': '이중 초건조 에어커튼 (ΔT 125°C → 23°C±1°C)', '진동 감쇠': '전달률 ≤ -26dB (프레스 충격 95%+ 차단)', '광학 보호': 'ON 시 드리프트 ≤ 1.2μm / OFF 시 9.4μm 초과' },
        sensors: ['에어락 출구 노점·온도 센서', '3축 진동 전달률 센서'],
        cameraOffset: [0.75, 1.75, 2.65],
        cameraTarget: [0.65, 1.05, 0.0],
      },
      {
        id: 'trinity-granite-base',
        equipmentId: 'allinone',
        name: 'Zone D · 독립 4점 에어스프링 제진 석정반 베이스',
        englishName: 'Zone D Decoupled Pneumatic Air-Spring Granite Optical Bed',
        category: 'Zone D · 무진동 정반',
        description:
          '좌측 열/프레스 프레임과 바닥에서부터 완전히 분리된 고밀도 흑색 석정반(Granite)과 4점 능동 공압 에어스프링 아이솔레이터로 1μm급 3D 광학 반복도를 보장합니다.',
        specs: { '제진 구조': '독립 석정반 + 4점 Active Air-Spring Isolator', '고유 진동수': '≤ 1.5Hz 초저주파 능동 제진', '물리 절연': 'X = +0.85m 완전 프레임 단절 갭 유지' },
        sensors: ['4점 에어스프링 레벨링 센서', '석정반 미세 변위계'],
        cameraOffset: [1.8, 1.1, 2.75],
        cameraTarget: [1.45, 0.55, 0.0],
      },
      {
        id: 'trinity-avi-optics',
        equipmentId: 'allinone',
        name: 'Zone D · 컴팩트 6면 HEXA 광학 헤드 (Top/4-Side/Bottom 3D)',
        englishName: 'Zone D Compact 6-Side HEXA Optical Head (Top / 4-Side / Bottom 3D)',
        category: 'Zone D · 6면 광학',
        description:
          '에어락을 통과해 상온 안정화된 패키지의 상면 3D 레이저 무아레, 4측면 프리즘 스트로브, 하면 3D 솔더볼 공면도를 단일 스테이지에서 22,000 UPH로 전수 검사합니다.',
        specs: { '검사 속도': '22,000 UPH (6면 100% 커버리지)', '허용 드리프트': '≤ 2.0μm (제진 ON 시 0.9~1.2μm 달성)', '검출 항목': '솔더볼 공면도 · 휨 · 측면 크랙 · 마킹 OCR' },
        sensors: ['Top 3D 무아레 프로젝터', '4면 프리즘 카메라', 'Bottom 3D 볼 센서'],
        cameraOffset: [1.65, 1.65, 2.25],
        cameraTarget: [1.45, 1.08, 0.0],
      },
      {
        id: 'trinity-carrier-flow',
        equipmentId: 'allinone',
        name: '유니버설 Open-Top 하이브리드 캐리어 & 연속 이송 셔틀',
        englishName: 'Universal Open-Top Hybrid Carrier & Continuous Flow Shuttle',
        category: '통합 캐리어 물류',
        description:
          'BIB ↔ Test Tray ↔ JEDEC Tray의 3중 변환 병목을 해소하기 위해, 상·하면 광학 개구부가 뚫린 고내열 Open-Top 유니버설 캐리어로 3공정을 원스톱 관통 이송합니다.',
        specs: { '캐리어 전환': '기존 3회 → 1회 (최종 출하 JEDEC 적재만 수행)', '레일 높이': 'Y = 0.92m 무충격 리니어 마그네틱 트랙', '내열/정밀': '-10~+150°C 내열 PEEK/티타늄 프레임' },
        sensors: ['캐리어 RFID 트래킹', '리니어 위치 스케일'],
        cameraOffset: [0.4, 1.6, 3.1],
        cameraTarget: [0.2, 0.95, 0.0],
      },
      {
        id: 'trinity-sorter-ai',
        equipmentId: 'allinone',
        name: 'Zone D · 3-Bin JEDEC 출하 소터 & 딥러닝 Edge GPU 랙',
        englishName: 'Zone D 3-Bin JEDEC Sorter & Deep Learning Edge GPU Rack',
        category: 'Zone D · 분류 / AI',
        description:
          'Burn-In 이력 + 512P 전기 BIN + 6면 딥러닝 비전 판정을 실시간 융합하여 최종 GOOD / REWORK / REJECT JEDEC 트레이로 단일 출하 분류합니다.',
        specs: { '통합 판정': 'Burn-In + Electrical BIN + 6-Side AI 퓨전 소팅', '출하 매체': '표준 JEDEC Tray 3-Bin 자동 스태커', 'AI 추론': '저지연 Edge GPU 랙 (과검 45% 저감)' },
        sensors: ['빈별 만재 광센서', '통합 MES/GEM 데이터 퓨전 링크'],
        cameraOffset: [2.55, 1.45, 2.55],
        cameraTarget: [1.92, 0.95, 0.0],
      },
    ],
  },

  hybridhtv: {
    id: 'hybridhtv',
    name: 'HYBRID-HTV (Handler + AVI)',
    shortName: 'HYBRID-HTV',
    koreanName: 'HYBRID-HTV 512P 파이널 테스트 핸들러 + 듀얼 레인 6면 AVI 2-in-1 통합기',
    vendor: 'Flagship 2-in-1 Architecture',
    category: 'Handler + 6-Side AVI 2-in-1',
    badge: '최적 통합기',
    accentColor: '#f43f5e',
    dimensions: { width: 4.8, height: 2.25, depth: 1.95 },
    footprintLabel: '4.80m(W) × 2.25m(H) × 1.95m(D) (물리 분리 듀얼 프레임)',
    summary:
      '512P 파이널 테스트 핸들러(32,000 UPH)와 듀얼 레인 6면 HEXA AVI(32,000 UPH)를 물리 분리 제진·제습 에어락과 12-Tray 스마트 바이패스 버퍼로 직결하고, 실시간 Closed-Loop 소켓-AVI 역추적 자동 마스킹을 탑재한 최우선 산업화 2-in-1 플래그십 설비입니다.',
    keySpecs: {
      '핵심 아키텍처': '512P Final Test Handler + Dual-Lane 6-Side HEXA AVI (1:1 정합)',
      '처리량 (UPH)': '32,000 UPH (Dual-Lane 1:1 정합 · Single-Lane 20k 대비 +60%)',
      '극저온 결로 차단': '-40°C ~ +125°C 대응 · -70°C 노점 N₂ 제습 에어락',
      '진동 / 광학 절연': '40mm 프레임 물리 단절 + 1.5Hz 4점 에어스프링 석정반 (0.65μm)',
      'Closed-Loop 방어': 'AVI 외관 결함 → 원인 소켓(1~512) 역추적 < 5초 자동 마스킹',
      'OEE 보전 / ROI': '12-Tray 스마트 버퍼 & 바이패스 (OEE 89.5% · 3년 ROI ~1.9년 회수)',
    },
    cameraPresets: [
      { id: 'overview', labelKo: '전체', position: [1.65, 3.05, 6.75], target: [0.55, 1.05, 0.0] },
      { id: 'ate-dock', labelKo: '512P ATE 도킹', position: [-3.35, 2.15, -2.55], target: [-1.35, 0.95, -0.45] },
      { id: 'airlock', labelKo: '제습 에어락·버퍼', position: [0.52, 1.8, 2.75], target: [0.42, 1.02, 0.0] },
      { id: 'handler-sites', labelKo: '512P 소켓 매트릭스', position: [-1.45, 2.05, 3.35], target: [-1.35, 1.05, 0.0] },
      { id: 'dual-avi', labelKo: '듀얼 레인 6면 AVI', position: [1.95, 1.95, 2.95], target: [1.42, 1.02, 0.0] },
      { id: 'closed-loop', labelKo: 'Closed-Loop 피드백', position: [0.25, 2.45, 4.85], target: [0.05, 1.25, 0.0] },
    ],
    modules: [
      {
        id: 'htv-ate-tester',
        equipmentId: 'hybridhtv',
        name: 'Zone 1 후면 · 512P 메모리 ATE 메인프레임 & Hi-Fix 직결 도킹',
        englishName: '512P Memory ATE Mainframe (Advantest T5503HS2) & Direct Hi-Fix Dock',
        category: 'Zone 1 · 512P ATE 테스터',
        description:
          '후면에 직결된 Advantest T5503HS2급 512P 초고병렬 메모리 ATE 메인프레임, 고속 PE 카드 베이, 칠드워터 냉각 매니폴드, 관절 매니퓰레이터 암 및 트윈 동축 엄빌리컬 케이블을 통해 하부 Hi-Fix 마더보드에 고속 DC/AC·패턴 테스트 신호를 직접 인가합니다.',
        specs: { '테스터 기종': 'Advantest T5503HS2급 512P Memory ATE', '신호 경로': '트윈 고속 동축 엄빌리컬 → 하부 직결 Gold Hi-Fix', '멀티 BIN 분류': 'BIN1(양품 94.2%) · BIN2(재검 2.3%) · BIN3-8(Open/Short·Func·Iddq 3.5%)' },
        sensors: ['고속 오실로스코프 신호 모니터', '칠드워터 냉각 유량계', 'Hi-Fix 도킹 인터록'],
        cameraOffset: [-3.35, 2.15, -2.55],
        cameraTarget: [-1.35, 0.95, -0.45],
      },
      {
        id: 'htv-enclosure',
        equipmentId: 'hybridhtv',
        name: '물리 단절 듀얼 프레임 외장 · 듀얼 Closed-Loop HMI · 시그널 타워',
        englishName: 'Split Dual-Frame Cleanroom Enclosure & Closed-Loop HMI',
        category: '외장 / 관제',
        description:
          '좌측 512P 핸들러 프레임과 우측 듀얼 레인 AVI 프레임을 X=+0.62..+0.66m 구간에서 완전히 단절한 플래그십 외장, 실시간 512P 사이트 헬스맵 듀얼 HMI 및 4단 시그널 타워입니다.',
        specs: { '외장 치수': '4.80m(W) × 2.25m(H) × 1.95m(D)', '물리 절연': '40mm 지면~상부 완전 프레임 단절', '관제': '512P 사이트 맵 + 6면 비전 통합 HMI' },
        sensors: ['양측 프레임 가속도계', '도어 인터록', 'SECS/GEM E84'],
        cameraOffset: [1.65, 3.05, 6.75],
        cameraTarget: [0.55, 1.05, 0.0],
      },
      {
        id: 'htv-handler-core',
        equipmentId: 'hybridhtv',
        name: 'Zone 1 · 512P 파이널 테스트 핸들러 코어 & 실시간 소켓 매트릭스',
        englishName: 'Zone 1 512P Final Test Handler Core & Live Socket Matrix',
        category: 'Zone 1 · 512P 핸들러',
        description:
          'JEDEC 로더, -40~+125°C 소크/디소크 열챔버, 하부 512P ATE 도킹, 55kN 프레스와 실시간 상태가 표시되는 512P 소켓 매트릭스(녹색 정상 / 황색 주의 / 적색 Closed-Loop 자동 차단)입니다.',
        specs: { '동시 측정': '512P (시각화 8×16 타일 매트릭스)', '온도 범위': '-40°C ~ +125°C 광대역 열제어', '최대 처리량': '32,000 UPH (택타임 57.6초)' },
        sensors: ['512P 컨택 로드셀', '사이트별 자동 마스킹 릴레이', '챔버 RTD'],
        cameraOffset: [-1.45, 2.05, 3.35],
        cameraTarget: [-1.35, 1.05, 0.0],
      },
      {
        id: 'htv-efail-ejector',
        equipmentId: 'hybridhtv',
        name: 'Zone 2 · 전기 불량(E-Fail) 사전 필터 & 직결 배출 빈',
        englishName: 'Zone 2 Electrical-Fail Pre-Filter & Direct Reject Ejector',
        category: 'Zone 2 · E-Fail 선별',
        description:
          '512P 전기 테스트 직후 불량 판정(E-Fail) 패키지를 AVI 진입 전 전면 전용 리젝트 빈으로 즉시 배출하고, 전기 양품(E-Good)만 후단 에어락·광학 존으로 전달합니다.',
        specs: { '필터링 비율': '평균 3.5% E-Fail 사전 배제', '효과': 'AVI 불필요 검사 100% 제거 · 처리량 극대화', '배출': '전면 전용 ESD 리젝트 빈 직결 드롭' },
        sensors: ['E-Fail 드롭 카운트 광센서', '리젝트 빈 만재 센서'],
        cameraOffset: [-0.25, 1.65, 2.85],
        cameraTarget: [-0.18, 0.92, 0.25],
      },
      {
        id: 'htv-airlock-bypass',
        equipmentId: 'hybridhtv',
        name: 'Zone 3 · -70°C 노점 제습 에어락 · 12-Tray 스마트 버퍼 · 바이패스',
        englishName: 'Zone 3 -70°C Dew-Point Airlock, 12-Tray Smart Buffer & Bypass',
        category: 'Zone 3 · 제습/바이패스',
        description:
          '-40°C 저온 테스트 완료 칩을 초건조 N₂ 에어커튼으로 결로 없이 상온(23°C) 복원하며, AVI PM 시 12-Tray 수직 스마트 버퍼 및 전면 바이패스 언로더로 핸들러 무정지 가동을 보장합니다.',
        specs: { '노점 제어': '-70°C 초건조 N₂ 에어커튼 (결로 마진 +28°C)', '버퍼 용량': '12-Tray 수직 스마트 버퍼 (약 4분 흡수)', '바이패스': 'AVI PM 중 핸들러 100% 단독 가동' },
        sensors: ['이슬점/습도 센서', 'IR 비접촉 칩 표면 온도계', '버퍼 재고 센서'],
        cameraOffset: [0.52, 1.8, 2.75],
        cameraTarget: [0.42, 1.02, 0.0],
      },
      {
        id: 'htv-granite-isolator',
        equipmentId: 'hybridhtv',
        name: 'Zone 4 · 1.5Hz 4점 에어스프링 독립 석정반 제진 베이스',
        englishName: 'Zone 4 1.5Hz Pneumatic Air-Spring Granite Optical Isolator',
        category: 'Zone 4 · 무진동 정반',
        description:
          'X=+0.62..+0.66m 물리 단절 갭 너머에 독립 설치된 흑색 석정반과 4점 1.5Hz 능동 공압 에어스프링으로 55kN 핸들러 프레스 충격을 -45dB 감쇠해 0.65μm 광학 반복도를 보장합니다.',
        specs: { '고유 진동수': '1.5Hz Active Pneumatic Air-Spring × 4', '진동 감쇠': '-45dB (55kN 충격 99% 차단)', '광학 드리프트': '0.65μm (허용 기준 ≤ 2.0μm)' },
        sensors: ['4점 에어스프링 레벨 센서', '석정반 3축 미세 진동계'],
        cameraOffset: [1.55, 1.15, 2.85],
        cameraTarget: [1.42, 0.52, 0.0],
      },
      {
        id: 'htv-dual-lane-optics',
        equipmentId: 'hybridhtv',
        name: 'Zone 4 · 듀얼 레인 병렬 32k UPH 6면 HEXA 광학 스테이지',
        englishName: 'Zone 4 Dual-Lane Parallel 32k UPH 6-Side HEXA Optical Stage',
        category: 'Zone 4 · 듀얼 6면 광학',
        description:
          'Lane A(Z=-0.22)와 Lane B(Z=+0.22) 2개의 병렬 6면 HEXA 광학 모듈(Top 듀얼 무아레 + 4-Side 프리즘 + Bottom 3D 솔더볼)이 32,000 UPH로 512P 핸들러와 1:1 무대기 동기화됩니다.',
        specs: { '듀얼 레인': 'Lane A + Lane B 병렬 32,000 UPH (단일 레인 전환 비교 가능)', '커버리지': '6면 100% (Top 3D + 4-Side + Bottom 3D 볼)', '정밀도': '1μm급 반복도 · 딥러닝 실시간 추론' },
        sensors: ['듀얼 Top 3D 무아레', '8방향 측면 카메라', '듀얼 Bottom 3D 볼 센서'],
        cameraOffset: [1.95, 1.95, 2.95],
        cameraTarget: [1.42, 1.02, 0.0],
      },
      {
        id: 'htv-closed-loop-flow',
        equipmentId: 'hybridhtv',
        name: '연속 이송 트랙 & 상부 Closed-Loop 소켓 역추적 피드백 아크',
        englishName: 'Continuous Transfer Rail & Overhead Closed-Loop Telemetry Arc',
        category: 'Closed-Loop / 물류',
        description:
          'E-Fail 사전 배출 → 제습 에어락 → 듀얼 레인 6면 검사로 이어지는 Y=0.92m 연속 트랙과, 외관 불량 검출 시 AVI Edge AI에서 원인 핸들러 소켓으로 실시간 차단 명령을 전송하는 상부 텔레메트리 피드백 경로입니다.',
        specs: { '이송 높이': 'Y = 0.92m 연속 리니어 트랙 (Lane A/B 분기)', '피드백 지연': '불량 검출 → 원인 소켓 자동 마스킹 < 5초', '추적 단위': '패키지 ID ↔ 소켓 번호(1~512) 1:1 매핑' },
        sensors: ['캐리어 RFID 리더', '실시간 Closed-Loop 고속 이더캣 링크'],
        cameraOffset: [0.25, 2.45, 4.85],
        cameraTarget: [0.05, 1.25, 0.0],
      },
      {
        id: 'htv-outfeed-sorter',
        equipmentId: 'hybridhtv',
        name: 'Zone 4 · 듀얼 레인 3-Bin JEDEC 출하 소터 & Closed-Loop Edge GPU 랙',
        englishName: 'Zone 4 Dual-Lane 3-Bin JEDEC Sorter & Edge AI GPU Rack',
        category: 'Zone 4 · 출하 / Edge AI',
        description:
          '전기 BIN과 6면 딥러닝 판정을 결합해 GOOD / REWORK / REJECT JEDEC 트레이로 최종 출하 분류하며, 하부 Edge AI 서버가 소켓 기인 불량 패턴을 실시간 분석·역추적합니다.',
        specs: { '출하 분류': 'GOOD / REWORK / REJECT 3-Bin 자동 스태커', 'Edge AI': '듀얼 GPU 실시간 결함 분류 + 소켓 상관 분석 엔진', 'OHT 연동': 'SEMI E84 자동 반출 포트' },
        sensors: ['빈별 만재 광센서', 'Edge GPU 온도·추론 지연 모니터'],
        cameraOffset: [2.75, 1.48, 2.65],
        cameraTarget: [2.06, 0.95, 0.0],
      },
    ],
  },
});

/**
 * Side-by-side comparison matrix for the '설비 비교표' engineering modal.
 */
export const EQUIPMENT_COMPARISON_TABLE = Object.freeze({
  columns: [
    { key: 'dm1600ch', title: 'DI DM1600CH', subtitle: 'DRAM 번인 (MBT)', accent: '#fb923c' },
    { key: 'dm1900n', title: 'DI DM1900N', subtitle: 'NAND MFT', accent: '#14b8a6' },
    { key: 'handler', title: 'M6242P / STH-5800', subtitle: '기존 핸들러 연계', accent: '#38bdf8' },
    { key: 'sq340hx', title: 'iPIS-SQ340HX', subtitle: '6면 AVI (HEXA)', accent: '#22d3ee' },
  ],
  rows: [
    {
      label: '공정 역할',
      dm1600ch: '초기 불량 가속 스크리닝 (DRAM HTOL/MBT)',
      dm1900n: '다품종 고속 NAND/eMCP 멀티존 번인·테스트',
      handler: '512P 고속 전기·기능 파이널 테스트 (ATE 직결)',
      sq340hx: '출하 전 6면 2D/3D 외관·볼 공면도 전수 검사',
    },
    {
      label: '처리량 / 병렬도',
      dm1600ch: '48 BIB 슬롯 · 3,000~6,000 DUT/챔버 (배치 4~24시간 · ~150~1,000 UPH)',
      dm1900n: '24 플렉스 슬롯 · 4~6 독립존 (1:1 드라이버 · 슬롯당 144 고속 I/O)',
      handler: '512P 동시 측정 · 29,000~42,200 UPH (택타임 44~64초)',
      sq340hx: '15,000~25,000 UPH (일반 BGA · 소형 PKG 최대 70k~80k UPH)',
    },
    {
      label: '온도 제어 범위',
      dm1600ch: 'RT ~ +150°C (저온 옵션 -10°C · ±1.5~3.0°C 강제 대류)',
      dm1900n: '-10°C ~ +150°C (4~6 존별 독립 정밀 제어 · 승온 ≤60분)',
      handler: '-55/-60°C ~ +125/+160°C (Soak/Test/Desoak)',
      sq340hx: '상온 23°C ±1°C (열팽창·결로 엄격 차단 필수)',
    },
    {
      label: '캐리어 매체',
      dm1600ch: '고내열 폴리이미드 BIB (48슬롯 · 4랙×12 · 450×570mm)',
      dm1900n: '고속 임피던스 NAND/eMCP/UFS BIB (24 플렉스 슬롯)',
      handler: 'JEDEC Tray ↔ 512P 내열 Test Carrier Tray',
      sq340hx: '표준 JEDEC Tray (로더 / 3-Bin 언로더)',
    },
    {
      label: '핵심 메커니즘',
      dm1600ch: '원심 열순환 블로워 · 고핀수 백플레인 · PG/PE 케이지',
      dm1900n: '4독립 열존 · FPGA 고속 PE 드로어 · 하이브리드 냉각',
      handler: '복합암/32-Picker P&P · 512P 푸셔 · ATE 헤드 도킹',
      sq340hx: '석정반 제진 · 리니어 멀티 피커 · 6면 3D 광학 + AI GPU',
    },
    {
      label: '설비 풋프린트',
      dm1600ch: '2.20m(W) × 2.10m(H) × 1.80m(D)',
      dm1900n: '1.90m(W) × 2.00m(H) × 1.65m(D)',
      handler: '3.60~3.80m(W) × 2.15~2.20m(H) × 1.90~1.96m(D)',
      sq340hx: '2.10m(W) × 1.95m(H) × 1.45m(D)',
    },
  ],
});

/**
 * Structured engineering baseline for the '3공정 통합(All-in-One) 사전검토' modal.
 */
export const INTEGRATION_FEASIBILITY_DATA = Object.freeze({
  titleKo: '후공정 3설비(Burn-In + Final Test Handler + 6-Side AVI) 1대 통합 사전 검토',
  summaryKo:
    '단순 물리적 1대 결합 시 택타임 불균형(10~30배), 열·진동 간섭, 캐리어 변환 병목이 핵심 제약으로 작용합니다. 다음 엔지니어링 논의를 위해 3가지 핵심 물리 제약과 3단계 현실적 통합 아키텍처를 비교 정리합니다.',
  constraints: [
    {
      id: 'tact-mismatch',
      titleKo: '1. 택타임(Tact Time) 및 설비 수량 비율 불균형',
      severity: 'CRITICAL',
      metric: 'Burn-In (수 시간/배치) vs Handler (58s/512P) vs AVI (20k UPH)',
      detailKo:
        'Handler 1대(29k~42k UPH)와 AVI 1대(20k UPH)의 처리 속도를 맞추려면, 배치당 4~8시간이 걸리는 Burn-In 챔버는 통상 15~30대가 필요합니다. 단순 1:1:1 통합 시 Handler/AVI 가동률이 5% 미만으로 급락하는 극심한 유휴 병목이 발생합니다.',
    },
    {
      id: 'thermal-vibration',
      titleKo: '2. 극한 열·진동 vs 1μm급 6면 광학 정밀도 상충',
      severity: 'HIGH',
      metric: '125~150°C 열풍·55kN 프레스 진동 vs 석정반 1μm 3D 광학',
      detailKo:
        'Burn-In의 고온 대류/배기열과 Handler의 512P 컨택 프레스 충격·LN2 냉각 진동은 AVI 6면 텔레센트릭 광학계의 초점 드리프트(열팽창)와 3D 무아레 위상 오차를 유발합니다. 동일 프레임 결합 시 철저한 열·기계적 절연 모듈화가 필수입니다.',
    },
    {
      id: 'carrier-conversion',
      titleKo: '3. 캐리어 매체 3단 변환 병목 (BIB ↔ Test Tray ↔ JEDEC)',
      severity: 'MEDIUM-HIGH',
      metric: '고내열 BIB ↔ 512P Test Tray ↔ 표준 JEDEC Tray',
      detailKo:
        'Burn-In은 수천 핀 에지 커넥터 기반 BIB를 사용하고, Handler는 512P 내열 캐리어 트레이, AVI는 JEDEC 트레이를 사용합니다. 통합 시 BIB 로더/언로더와 고속 P&P 버퍼 변환기 비용·면적이 크게 증가합니다.',
    },
  ],
  architectures: [
    {
      id: 'arch-oht-cell',
      badge: '단기 현실안 (추천)',
      titleKo: 'Option A · Inline OHT / AMR + 스마트 버퍼 연계 셀',
      feasibility: '실현성 최상 (95%)',
      ratio: 'Burn-In 20대 : Handler 1대 : AVI 1.5대',
      pros: [
        '공정별 최적 가동률(OEE 90%+)과 설비 비율 독립 최적화 가능',
        '열·진동 완전 분리로 AVI 1μm 광학 정밀도 무손실 유지',
        '기존 DM1600CH/M6242P/SQ340HX 설비 자산 재활용 및 단계적 자동화',
      ],
      cons: [
        'BIB ↔ JEDEC 자동 로더/언로더 및 OHT/AMR 물류 버퍼 공간 필요',
      ],
    },
    {
      id: 'arch-handler-avi',
      badge: '중기 혁신안 (유력)',
      titleKo: 'Option B · Final Test Handler + 6-Side AVI 하이브리드 통합기',
      feasibility: '실현성 높음 (78%)',
      ratio: 'Burn-In 별도 팜 + [Handler+AVI 일체형 1대]',
      pros: [
        'Handler와 AVI의 UPH(20k~30k) 및 JEDEC 트레이 매체가 완벽히 일치!',
        'Handler 언로더 직결 6면 비전 모듈 통합으로 중간 트레이 적재·재로딩 100% 제거',
        '공정 리드타임 단축 및 풋프린트 ~30% 절감 효과',
      ],
      cons: [
        'Handler 512P 프레스 진동과 AVI 광학 모듈 간 이중 제진(Active Isolator) 설계 필요',
      ],
    },
    {
      id: 'arch-modular-aio',
      badge: '차세대 플랫폼',
      titleKo: 'Option C · 모듈러 3공정 All-in-One (고속 단시간 번인/MFT 특화)',
      feasibility: '조건부 실현 (52% · 특수 품종 한정)',
      ratio: '다단 슬롯 Burn-In 타워 + 통합 P&P + 분리형 제진 AVI 베이',
      pros: [
        '단시간 스트레스(15~30분) 또는 저물량·고부가 AI/전장 패키지 원스톱 무인화',
        'BIB 없이 공통 고내열 유니버설 캐리어(Hybrid Carrier) 도입 시 물류 획기적 단순화',
      ],
      cons: [
        '장시간(6~12h) 양산 DRAM/NAND 번인에는 경제성·CAPEX 회수 한계 명확',
      ],
    },
  ],
});

/**
 * Helper lookups
 */
export function getEquipmentSpec(equipmentId) {
  return EQUIPMENT_SPECS[equipmentId] || null;
}

export function getAllModulesForEquipment(equipmentId) {
  const spec = EQUIPMENT_SPECS[equipmentId];
  return spec ? spec.modules : [];
}

export function getModuleMetadata(moduleId, equipmentId = null) {
  if (!moduleId) return null;
  if (equipmentId && EQUIPMENT_SPECS[equipmentId]) {
    const found = EQUIPMENT_SPECS[equipmentId].modules.find((m) => m.id === moduleId);
    if (found) return found;
  }
  for (const eq of Object.values(EQUIPMENT_SPECS)) {
    const found = eq.modules.find((m) => m.id === moduleId);
    if (found) return found;
  }
  return null;
}
