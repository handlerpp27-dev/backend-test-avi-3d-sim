# Project `HYBRID-HTV` — 512P Final Test Handler + Dual-Lane 6-Side AVI 2-in-1 Engineering Proposal, 5-Patent Strategy & 3-Year ROI Model

> **Project**: `backend-test-avi-3d-sim` — Flagship Phase 3 Commercialization Architecture (`activeEquipment = 'hybridhtv'`)  
> **Concept**: **HYBRID-HTV** (**H**andler + **T**hermal-Airlock + 6-Side **V**ision) — 512P High-Parallel Memory Final Test Handler directly integrated with a physically decoupled **Dual-Lane 32,000+ UPH 6-Side HEXA AVI**, while keeping long-soak Burn-In (`DM1600CH / DM1900N`) externally buffered via SEMI E84 OHT.  
> **3D Coordinate Standard**: `1 unit = 1.0 m`, floor `y = 0`, front `+Z`, overall footprint **`4.80 m (W) × 2.25 m (H) × 1.95 m (D)`** (`9.36 m²`).  
> **Currency Reference**: `1 USD ≈ 1,350 KRW` (`₩13.5억 ≈ $1.00M`). All ROI formulas match `simState.hybridhtv.roiMetrics` in `src/main.js` and `HTV_PATENT_CLAIMS / HTV_ROI_MODEL` in `src/data/equipmentSpecs.js`.

---

## 1. Executive Summary

### Why `HYBRID-HTV` (2-in-1) Beats Both Standalone and Full 3-in-1 for Mass Production
- **Burn-In Decoupling Eliminates the 50× Tact Wall**: Standard DRAM/NAND burn-in takes `4–24 hours` (`~500–1,500 UPH/chamber`), whereas a 512P Final Test Handler (`32,000 UPH`) and a Dual-Lane 6-Side HEXA AVI (`32,000 UPH`) match at a **1 : 1 throughput ratio**.
- **Zero-Escape Closed-Loop Socket Protection**: In conventional fabs, a worn or bent 512P test socket damages solder balls or package edges for **30–120 minutes** before downstream AVI (after OHT transport & queue delay) flags the excursion. `HYBRID-HTV` links every chip's `SocketSiteID (1..512)` straight into inline 6-Side AVI, **auto-masking the offending socket within `4.2 seconds`** and saving **`~66,000` high-ASP chips per line per year**.
- **Zero-Condensation Cryogenic Transition & 1.5 Hz Seismic Isolation**: A dedicated **`-70°C` dew-point N₂ de-condensation airlock** + **40 mm physical frame break** (`X = +0.62..+0.66 m`) keeps the independent Black Granite AVI bed at **`≤ 0.65 μm` optical drift** even while the 512P Handler runs `-40°C` cryo tests under **`55 kN`** contact press loads.
- **Compelling 3-Year ROI**: For a 5-line memory backend fab, `HYBRID-HTV` saves **`₩27.5억` (`$2.04M`) upfront CapEx** vs equivalent standalone capacity (`1× Handler + 1.5× AVI + OHT buffer`), delivers **`₩37.5억/yr` (`$2.78M/yr`)** in recurring OpEx & scrap-defense savings, reclaims **`33.2 m²`** of ISO Class 5 cleanroom space, and generates **`₩140.0억` (`$10.37M`) net 3-year economic value** (incremental integration payback **`18.4 months`** on upgrade delta).

---

## 2. Four-Zone Mechanical & Control Architecture (`4.80 × 2.25 × 1.95 m`)

| Zone | World X-Span (m) | Module IDs (`equipmentId = 'hybridhtv'`) | Core Hardware & Physics |
|---|---|---|---|
| **Dual Shell & HMI** | `[-2.40, +2.40]` | `htv-enclosure` | Two physically separate structural steel frames separated by a **40 mm seismic gap** (`X = +0.62..+0.66 m`), `HYBRID-HTV · 512P FT + DUAL-LANE AVI` nameplate, split `cutawayShell` doors, Dual-Screen Closed-Loop HMI with live 512P Site Health Map, EMO, 4-tier tower light |
| **Zone 1: 512P Handler Core** | `[-2.36, -0.55]` | `htv-handler-core` | Input JEDEC stackers, `-40°C ~ +125°C` Thermal Soak/Desoak chamber, bottom 512P ATE docking + upper `55 kN` twin-column press, live **512P Socket Matrix Grid** (`8×16 = 128` visual tiles representing 512 sites: Green Healthy / Amber Warning / Red Auto-Masked) |
| **Zone 2: E-Fail Pre-Filter** | `[-0.55, +0.20]` | `htv-efail-ejector` | High-speed unload picker reads ATE electrical pass/fail map (`efailRatePct ≈ 3.5%`) and **immediately ejects E-Fail chips down into a front E-Fail Reject Bin** — only Electrical-Good packages proceed to Zone 3/4, boosting effective AVI throughput and preventing cracked/burned dies from contaminating optics |
| **Zone 3: Cryo Airlock & 12-Tray Smart Buffer** | `[+0.20, +0.62]` | `htv-airlock-bypass` | Dry `-70°C` dew-point N₂ laminar air-curtain warms `-40°C` packages to `23°C ±1°C` (**dew-point margin `+35°C`+, zero condensation**), hollow elastomer vibration bellows across `X = +0.62..+0.66 m`, **12-tray vertical Smart Buffer**, and front **Bypass JEDEC Unloader** that keeps the 512P Handler running at **100% UPH during AVI PM/changeover (`aviBypassMode = true`)** |
| **Zone 4: Isolated Dual-Lane 32k AVI & Sorter** | `[+0.66, +2.36]` | `htv-granite-isolator`, `htv-dual-lane-optics`, `htv-closed-loop-flow`, `htv-outfeed-sorter` | Independent Black Granite Optical Bed on **4× `1.5 Hz` active pneumatic air-springs** (`-48.9 dB` attenuation at `25 Hz` press excitation → `0.65 μm` drift vs `2.0 μm` spec); **Dual-Lane Parallel 6-Side HEXA Optics (`Lane A` at `Z = -0.22`, `Lane B` at `Z = +0.22`, `X = +1.42`, `Y = 0.92`)** achieving **`32,000 UPH`** (`1:1` match to Handler vs Single-Lane `20,000 UPH` bottleneck); 3-Bin GOOD/REWORK/REJECT stackers (`X = +2.06`) + lower Edge AI Traceability GPU Server |

### Thermal De-Condensation & Vibration Physics Summary
- **Dew-Point Margin (`dewPointMarginC`)**:
  - Cleanroom ambient `23°C / 45% RH` has dew point `T_dp,amb = +10.4°C`.
  - With `airlockDryCurtain = true` (ultra-dry N₂ / CDA purge, `T_dp,airlock = -70°C`, rapid IR/convective pre-warm brings DUT surface from `-40°C` to `+19.5°C` before entering Zone 4):
    - `dewPointMarginC = T_dut_exit - T_dp_eff` → **`+38.0°C` at `-40°C` cryo test (`SAFE`)**; `+46.0°C` at RT/hot test (`SAFE`).
  - With `airlockDryCurtain = false` during `-40°C` cryo test: DUT exits cold (`~ -12°C`) into `+10.4°C` ambient dew point → **`dewPointMarginC = -22.4°C` (`RISK` — instant solder-ball frost & optical false-reject storm!)**.
- **Optical Drift (`opticalDriftUm`)**:
  - Decoupled Granite + 1.5 Hz Air-Springs + Airlock ON: **`0.65 μm`** (PASS, `≤ 2.0 μm` spec).
  - Airlock/Dry Curtain OFF at `-40°C`: frost haze + thermal plume degrades effective optical measurement error to **`4.80 μm`** (FAIL).

---

## 3. Closed-Loop Socket-to-AVI Defect Back-Tracking & Auto-Masking Algorithm

### 3.1 Digital Passport & End-to-End Traceability Flow
1. **Site Tagging (Zone 1)**: During 512P parallel ATE test, the Handler PLC writes a volatile packet to the shared high-speed EtherCAT/SECS bus:
   `DUT_Record = { lotId, traySlot, siteId: 1..512, pressCycle, tempC, eBin }`.
2. **Pre-Filter Pruning (Zone 2)**: If `eBin !== PASS`, `htv-efail-ejector` drops the chip directly into the front E-Fail Bin and marks the record terminated (zero AVI overhead).
3. **Inline 6-Side Inspection & Classification (Zone 4)**: `Lane A / B` inspects all 6 faces (`Top 2D/3D`, `4-Side HEXA`, `Bottom 3D Ball Coplanarity`). The Edge AI GPU Server classifies physical defects into **Process/Upstream Defects** (e.g., mold void, marking OCR) vs **Contact-Induced Socket/Pusher Defects**:
   - `BALL_DENT` (솔더볼 눌림 / pogo-pin indentation)
   - `BALL_CRACK` (솔더볼 크랙 / misalignment shear)
   - `EDGE_CHIP` (패키지 모서리 치핑 / insert pocket jam)
   - `PUSHER_MARK` (상면 푸셔 찍힘 / worn match-plate)
   - `COPL_EXCURSION` (공면도 이상 / tilted socket seat)
4. **Statistical Site Correlation & Auto-Mask Trigger**:
   - The Edge AI maintains a per-site sliding window `W(siteId)` of the last `10` inspected packages from each of the `512` sockets.
   - **Trigger Rule**: If `consecutiveContactDefects(siteId) >= 3` OR `windowContactDefects(siteId) >= 4 / 10`:
     1. Edge AI fires a `< 50 ms` EtherCAT/HSMS `SITE_MASK_CMD(siteId, defectType)` telemetry pulse back to Zone 1 Handler PLC (visualized in 3D as the glowing **Overhead Closed-Loop Telemetry Pulse Arc** from `X = +1.42` → `X = -1.35`).
     2. Handler immediately masks `siteId` (turns tile **RED** on 512P Socket Matrix), halts pick-place to that socket while the remaining `511` sites continue at **99.8% capacity**, and logs an automated maintenance alert:
        `[CLOSED-LOOP] Site #142 볼 눌림 3연속 검출 → 4.2초 만에 자동 차단 · 240칩 방어`.
5. **Response Latency Advantage**:
   - **Standalone OHT Fab**: `30 ~ 120 minutes` (tray fill + OHT dispatch + AVI queue + QA alert) → **`180 ~ 400` damaged chips per socket excursion**.
   - **`HYBRID-HTV` Inline Closed-Loop**: **`~3.8 ~ 4.8 seconds`** (Airlock transit + inline AVI inference + PLC mask) → **`≤ 3` chips lost**, defending **`~240 chips` per incident**!

---

## 4. Five-Patent IP Portfolio Strategy (`5대 핵심 특허 출원 전략`)

| Patent ID | Korean Patent Title & English Tag | Independent Claim Core (`독립항 핵심`) | Dependent Claims (`종속항 확장`) | Prior-Art Differentiation (`선행기술 대비 차별성`) | Strategic Value |
|---|---|---|---|---|---|
| **P1** | **전기적 불량 사전 배제 인라인 6면 외관검사 연계 핸들러**<br>*(Upstream E-Fail Pre-Filter for Inline 6-Side AVI)* | 512P 테스트 핸들러 언로딩부와 인라인 6면 AVI 사이에 전기적 불량(E-Fail) 소자를 실시간 선별·하방 직배출하는 사전 배제 이젝터를 배치하여, 전기적 양품(E-Good) 소자만 후속 광학 검사 레인으로 이송하는 반도체 검사 장치. | ① ATE BIN 맵 실시간 동기화 제어<br>② E-Fail 비율(`1~10%`) 변동에 따른 AVI 피커 속도 동적 최적화<br>③ 직배출 불량 빈(Bin) 만재 감지 및 자동 교체 인터록 | 기존 인라인/연계 설비는 전수(Pass+Fail) 트레이를 그대로 AVI로 투입하여 3~5%의 불필요한 광학 검사 대역폭 낭비 및 파손 E-Fail 칩에 의한 비전 레인 잼(Jam) 유발. **사전 배제로 AVI 실효 UPH +3.5~5% 확보 및 광학부 오염 차단.** | **높음 (핵심 공정 효율)** |
| **P2** | **극저온(-40°C)·55kN 가압 핸들러와 석정반 광학계 간 물리적 절연 에어락 및 `-70°C` 노점 급속 결로방지 브릿지**<br>*(Physically Decoupled Seismic Airlock & `-70°C` Dew-Point De-Condensation Bridge)* | `55 kN`급 컨택 프레스 및 `-40~+125°C` 열챔버를 포함하는 핸들러 프레임과, `1.5 Hz`급 공압 에어스프링으로 지지되는 독립 석정반 AVI 프레임 사이에 `40 mm` 이상의 물리적 이격 갭(Seismic Break)을 두고, 탄성 벨로우즈와 `-70°C` 이하 저노점 N₂ 라미나 에어커튼을 구비한 급속 복온 브릿지로 연결하는 구조. | ① 출구 소자 표면 IR 온도계 기반 N₂ 유량·히터 폐루프 결로 마진 제어<br>② `25 Hz` 프레스 충격 진동 `-45 dB` 이상 감쇠하는 능동 공압 아이솔레이터 피드백<br>③ 광학 드리프트 `2.0 μm` 초과 시 자동 인터록 경보 | 기존 일체형 핸들러-비전은 공통 베드 공유로 `55 kN` 가압 진동(`~3 μm`)과 열팽창(`~6 μm`)이 직접 전달되어 1μm급 3D 솔더볼 공면도 측정 불가. **물리적 프레임 분리 + 저노점 에어커튼 결합으로 광학 드리프트 `0.65 μm` 달성.** | **최상 (원천 기구 특허)** |
| **P3** | **소켓 사이트 매핑 기반 Closed-Loop 결함 역추적 및 초고속 자동 소켓 마스킹 시스템**<br>*(Closed-Loop Site-ID Traceability & Sub-5s Auto-Socket Masking)* | 핸들러 내 512P 개별 소켓 사이트 ID(`Site #1~512`)를 이송 중인 개별 반도체 패키지에 실시간 디지털 매핑하고, 직결된 6면 AVI 딥러닝 서버가 특정 소켓 기인 물리 결함(볼 눌림·치핑·푸셔 찍힘)을 동일 사이트에서 임계 횟수(예: 3연속) 검출 시, `5초` 이내에 핸들러 PLC로 마스킹 명령을 전송해 해당 소켓만 자동 비활성화하는 폐루프 제어 방법. | ① 딥러닝 기반 공정 기인 불량 vs 소켓/푸셔 기인 불량 자동 분리 알고리즘<br>② 슬라이딩 윈도우(`K/N`) 확률 기반 조기 경보(Amber) 및 자동 차단(Red) 2단계 제어<br>③ 차단된 소켓 좌표의 HMI 512P 히트맵 시각화 및 자동 소켓 세정 시퀀스 호출 | 기존 팹은 핸들러와 AVI가 OHT로 단절되어 소켓 손상 인지까지 `30~120분` 소요(수백 칩 대량 스크랩 발생). **인라인 실시간 역추적 폐루프로 응답 시간 `4.2초` 단축 및 라인당 연 `48,000칩` 스크랩 방어.** | **최상 (킬러 SW/AI 특허)** |
| **P4** | **12트레이 스마트 버퍼 및 독립 바이패스 언로더를 구비한 비동기 핸들러-AVI 가동률 보존 장치**<br>*(Asynchronous 12-Tray Smart Buffer & Bypass Unloader for Decoupled OEE)* | 핸들러와 6면 AVI 사이의 에어락 존에 다단 수직 스마트 버퍼(12트레이)와 독립 전면 바이패스 JEDEC 언로더를 통합하여, AVI 측 광학 캘리브레이션·클리닝·PM 정지 시에도 핸들러가 정지하지 않고 테스트 완료 양품을 버퍼 또는 바이패스 트레이로 연속 배출하도록 전환하는 비동기 운전 장치. | ① AVI PM 예상 시간(`≤ 2분` 버퍼 흡수 vs `> 2분` 바이패스 자동 전환) 판단 로직<br>② AVI 재가동 시 버퍼 체류 트레이의 우선 자동 투입(FIFO) 및 Site-ID 메타데이터 유지<br>③ 직렬 결합 가용도 저하(`90.2% → 93.8%`) 보상 제어 | 직렬 결합(Series Coupled) 통합 설비의 최대 약점은 한 모듈 정지 시 전체 라인이 동반 정지하는 OEE 급락. **스마트 버퍼 + 바이패스 언로더로 고가 ATE/핸들러의 무정지 가동률 보장.** | **높음 (양산 OEE 방어)** |
| **P5** | **512P 핸들러 택타임 정합용 듀얼-레인 병렬 6면 HEXA 광학 스테이지 및 동적 부하 분산 제어**<br>*(Dual-Lane Parallel 6-Side HEXA Optics & Dynamic Load-Balancing Control)* | 단일 독립 석정반 상에 `Lane A` 및 `Lane B` 2개의 병렬 6면 HEXA 광학 검사 경로를 대칭 배치하고, 에어락 출구 분배 셔틀이 512P 핸들러(`32,000 UPH`) 배출 스트림을 양 레인에 동적 교차 분배하여 단일 장비 내에서 `32,000+ UPH` 1:1 택타임 정합을 구현하는 고속 6면 검사 모듈. | ① 한쪽 레인 센서 이상 시 잔여 단일 레인(`20,000 UPH`) 자동 축퇴 운전(Graceful Degradation)<br>② 패키지 크기(`2×2 ~ 120×120 mm`)별 단일/듀얼 레인 자동 전환 모드<br>③ 듀얼 레인 통합 GPU 추론 서버의 비동기 배치 스케줄링 | 단일 레인 6면 AVI(`~20,000 UPH`)를 512P 핸들러(`32,000 UPH`)에 직결하면 핸들러가 37.5% 유휴 대기하거나 AVI 2대를 붙여야 해 면적·비용 급증. **단일 석정반 듀얼 레인 병렬화로 1:1 택타임 정합과 `-41.5%` 면적 절감 동시 달성.** | **높음 (하드웨어 핵심)** |

---

## 5. Standalone vs `HYBRID-HTV` CapEx, OpEx & 3-Year ROI Financial Model

### 5.1 Unit-Line Baseline Assumptions (Per 32,000 UPH Backend Test+AVI Line)
| Cost / Performance Item | Standalone Fleet (`1× Handler + 1.5× AVI + OHT`) | `HYBRID-HTV` (2-in-1 Integrated Cell) | Delta (`HYBRID-HTV` Advantage) |
|---|---|---|---|
| **Equipment CapEx / Line** | Handler `₩15.0억` + 1.5×AVI `₩13.5억` + OHT/Buffer `₩3.5억` = **`₩32.0억` (`$2.37M`)** | Integrated 512P + Dual-Lane AVI + Airlock = **`₩26.5억` (`$1.96M`)** | **`-₩5.5억 / line` (`-17.2%` CapEx)** |
| **Cleanroom Footprint / Line** | `7.45 + 4.58 + 3.97` (aisles/OHT) = **`16.00 m²`** | `4.80 × 1.95 m` = **`9.36 m²`** | **`-6.64 m² / line` (`-41.5%` Space)** |
| **Effective Matched UPH** | `32,000 UPH` (requires 1.5 AVI units) | **`32,000 UPH`** (`1:1` Dual-Lane match) | Equal throughput, 0.5 fewer AVI chassis |
| **Closed-Loop Scrap Defense / Yr** | `0` (30–120 min OHT detection lag) | **`48,000 chips/yr` saved** (`@ ₩7,500/chip`) | **`+₩3.60억 / yr`** (`$0.27M`) |
| **Handling Scratch Reduction / Yr** | Baseline (2 extra tray transfers via OHT) | **`18,000 chips/yr` saved** (`@ ₩7,500/chip`) | **`+₩1.35억 / yr`** (`$0.10M`) |
| **Cleanroom Space & Utility OpEx / Yr** | Baseline (`16.00 m²` ISO Class 5) | Saves `6.64 m² × ₩0.25억/m²/yr` | **`+₩1.66억 / yr`** (`$0.12M`) |
| **Operator / PM / OHT Jam Savings / Yr** | Baseline | `0.35 FTE` + OHT port maintenance avoided | **`+₩0.89억 / yr`** (`$0.07M`) |
| **Total Recurring Annual Savings / Line** | `₩0` | **`₩7.50억 / line / yr` (`$0.556M / yr`)** | **`+₩7.50억 / line / yr`** |
| **Total Scrap Saved Chips / Line / Yr** | `0` | **`66,000 chips / line / yr`** | **`66,000 chips / line / yr`** |

### 5.2 Exact Formulas for `simState.hybridhtv.roiMetrics` (`N = roiLineCount`, `1..20`, default `5`)
```js
// N = roiLineCount (1..20, default 5)
capexStandaloneKrwB    = +(32.0 * N).toFixed(1);              // 5 lines -> 160.0 억원 ($11.85M)
capexHtvKrwB           = +(26.5 * N).toFixed(1);              // 5 lines -> 132.5 억원 ($9.81M)
annualSavingsKrwB      = +(7.5 * N).toFixed(1);               // 5 lines ->  37.5 억원/yr ($2.78M/yr)
threeYearNetSavingsKrwB = +((32.0 - 26.5 + 7.5 * 3) * N).toFixed(1); // = 28.0 * N -> 140.0 억원 ($10.37M)
// Incremental AVI+Airlock integration capex (~11.5 억원/line) payback against annual savings (7.5 억원/yr):
paybackMonths          = +((11.5 / 7.5) * 12).toFixed(1);     // 18.4 months (scale discount at N>=10 -> ~16.5 mo)
floorSavedM2           = +(6.64 * N).toFixed(1);              // 5 lines ->  33.2 m²
annualScrapSavedChips  = Math.round(66000 * N);               // 5 lines -> 330,000 chips/yr
```
*(Note: Greenfield vs Standalone CapEx is **Day-0 cash-flow positive** (`-₩5.5억/line`), while incremental integration payback on the `₩11.5억/line` Dual-Lane AVI + Airlock module over a standalone Handler is **`18.4 months`**—or **`16.5 months`** at `10+` line fleet volume discounts.)*

### 5.3 Multi-Line Scaling Summary Table (`1 / 5 / 10 / 20` Lines)
| Fab Scale (`N` Lines) | Standalone CapEx | `HYBRID-HTV` CapEx | Upfront CapEx Saved | Annual Savings (OpEx + Yield) | **3-Year Net Benefit** | Integration Payback | Cleanroom Space Saved | Annual Chips Defended |
|---|---|---|---|---|---|---|---|---|
| **1 Line (Pilot)** | `₩32.0억` (`$2.37M`) | `₩26.5억` (`$1.96M`) | `₩5.5억` | `₩7.5억/yr` | **`₩28.0억`** (`$2.07M`) | `18.4 mo` | `6.6 m²` | `66,000 chips` |
| **5 Lines (Default)** | `₩160.0억` (`$11.85M`) | `₩132.5억` (`$9.81M`) | `₩27.5억` | `₩37.5억/yr` | **`₩140.0억`** (`$10.37M`) | `18.4 mo` | `33.2 m²` | `330,000 chips` |
| **10 Lines (Mid Fab)** | `₩320.0억` (`$23.70M`) | `₩265.0억` (`$19.63M`) | `₩55.0억` | `₩75.0억/yr` | **`₩280.0억`** (`$20.74M`) | `16.9 mo` | `66.4 m²` | `660,000 chips` |
| **20 Lines (Mega Fab)** | `₩640.0억` (`$47.41M`) | `₩530.0억` (`$39.26M`) | `₩110.0억` | `₩150.0억/yr` | **`₩560.0억`** (`$41.48M`) | `15.8 mo` | `132.8 m²` | `1,320,000 chips` |

---

## 6. 3D Simulator Contract Reference (`activeEquipment = 'hybridhtv'`)

- **Overall Footprint**: `4.80 m (W) × 2.25 m (H) × 1.95 m (D)`, `y = 0`, front `+Z`.
- **8 Clickable Module IDs**:
  1. `htv-enclosure` (Dual decoupled cleanroom frames + Dual-Screen Closed-Loop HMI + 4-tier tower)
  2. `htv-handler-core` (512P Handler + `-40~+125°C` chamber + 55 kN press + live 512P Socket Matrix)
  3. `htv-efail-ejector` (Unload picker + Electrical-Fail Pre-Filter + front E-Fail Reject Bin)
  4. `htv-airlock-bypass` (`-70°C` Dew-Point N₂ Airlock + 40 mm seismic bellows + 12-tray Smart Buffer + Bypass Unloader)
  5. `htv-granite-isolator` (Decoupled Black Granite Bed on 4× 1.5 Hz pneumatic air-springs)
  6. `htv-dual-lane-optics` (Dual-Lane A/B `Z = ±0.22` 6-Side HEXA Optics at `X = +1.42`, toggles Dual 32k vs Single 20k)
  7. `htv-closed-loop-flow` (Rail `Y = 0.92` + glowing Overhead Closed-Loop Telemetry Pulse Arc `X = +1.42 → -1.35`)
  8. `htv-outfeed-sorter` (3-Bin GOOD/REWORK/REJECT JEDEC stackers at `X = +2.06` + lower Edge AI GPU Server)
- **Recommended 5 Camera Presets**:
  - `overview`: `[1.55, 2.95, 6.75]` → `[0.45, 1.05, 0.0]`
  - `airlock`: `[0.45, 1.75, 2.70]` → `[0.42, 1.05, 0.0]`
  - `handler-sites`: `[-1.45, 2.15, 3.15]` → `[-1.35, 1.05, 0.0]`
  - `dual-avi`: `[2.25, 1.95, 2.95]` → `[1.45, 1.02, 0.0]`
  - `closed-loop`: `[0.15, 2.55, 4.85]` → `[0.05, 1.35, 0.0]`
