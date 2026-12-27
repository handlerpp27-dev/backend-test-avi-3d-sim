# Semiconductor Backend Test & AVI 3D Simulator — Engineering Specifications & Reference Architecture

> **Project**: `backend-test-avi-3d-sim` (Zero-Build Three.js r170 3D Simulator)  
> **Scope**: DI Corporation **DM1600CH** (DRAM MBT), DI Corporation **DM1900N** (NAND/eMCP MFT), Intekplus **iPIS-SQ340HX** (HEXA 6-Side AVI), Linked Sibling Final Test Handler (**Advantest M6242P / SEMES STH-5800**), and **3-Process Integration Feasibility Baseline**.  
> **Coordinate & Scale Convention**: `1 Three.js unit = 1.0 meter`, Cleanroom floor at `y = 0`, Operator front faces `+Z`, Right is `+X`, Up is `+Y`.  
> **Provenance Legend**:
> - `[공식/OSINT 확인]`: Verified from manufacturer specs, technical releases, or industry disclosures.
> - `[동급 추정 / 3D 모델링 기준]`: Representative engineering estimate for proprietary mechanical dimensions (manufacturer datasheets restrict exact mm footprints) calibrated to real-world cleanroom proportions and `1 unit = 1m` simulation scale.

---

## 1. Sibling Project Reference Baseline (`memory-handler-3d-sim`)

To ensure visual, ergonomic, and technical parity with the existing sibling simulator at `../memory-handler-3d-sim`, the following architectural conventions are inherited and linked:

### 1.1 Rendering, Cleanroom Lighting & PMREM Conventions
| Layer | Sibling Standard (`memory-handler-3d-sim`) | Adopted Baseline for `backend-test-avi-3d-sim` |
|---|---|---|
| **Three.js Runtime** | Zero-Build ES Modules via `<script type="importmap">` pointing to local `./vendor/three/` (r170, 100% offline) | Identical local `./vendor/three/` importmap; default dev port `5890` (`serve.ps1`) |
| **Renderer** | `ACESFilmicToneMapping`, `exposure = 1.1`, `PCFSoftShadowMap` (`2048×2048`), `SRGBColorSpace`, `pixelRatio ≤ 2` | Identical studio-grade renderer configuration |
| **Backdrop & Fog** | Background `#0d1524`, `FogExp2(0x0d1524, 0.022)` | Same dark cleanroom studio backdrop for crisp metallic/emissive legibility |
| **PMREM Environment** | Procedural studio light panels (3 overhead white LED strips + left/right cyan/blue accent strips + slate floor) | Same procedural PMREM for realistic brushed aluminum, chrome, and safety-glass reflections |
| **3-Point + Fill Lighting** | Hemisphere (`0xe6f0ff / 0x1e293b`, `1.0`), Key Directional (`0xf8fafc`, `1.95`, casts shadow), Cool Fill (`0x93c5fd`, `0.85`), Rim (`0x38bdf8`, `0.78`), Front Operator Bounce (`0xe0f2fe`, `0.6`) | Same cleanroom light rig; shadow camera frustum widens dynamically in `line` (3-stage) mode |
| **Cleanroom Floor** | Raised perforated tile procedural canvas texture (`#111a2b` tiles + subtle cyan air-return dots) + technical grid + radial soft cyan floor glow + yellow/accent safety bay perimeter | Same floor aesthetic; safety bay perimeter adapts to single-machine vs 3-stage line flow |

### 1.2 Shared PBR Material & View-Mode Conventions
- **Cleanroom Enamel / Frame**: Powder-coated white (`#eef2f6`, `metalness: 0.14`, `roughness: 0.34`), panel gray (`#d8dfe8`), dark structural charcoal (`#242b36`, `metalness: 0.44`, `roughness: 0.46`).
- **Precision Metals**: Brushed aluminum (`#bcc6d1`, `M 0.84 / R 0.28`), stainless steel (`#cbd3dc`, `M 0.88 / R 0.22`), polished chrome (`#e6ecf2`, `M 0.95 / R 0.10`), copper busbars (`#b86b35`), gold contacts (`#e6c25a`).
- **Electronics & Carriers**: ESD matte black JEDEC tray (`#1f2329`), IC mold compound (`#14171d`), solder-mask green (`#0e5a36`) & high-speed blue PCB, smoked safety glass (`#1d2c3e` / `#283d55`).
- **Thermal Color Ramp**: Cryo/Cold (`#0ea5e9` → `#7dd3fc`) ↔ Ambient (`#dbeafe`) ↔ Warm/Hot (`#f59e0b` → `#ef4444`).
- **View Modes**:
  - `normal`: Full opaque cleanroom enclosure with tinted inspection doors.
  - `cutaway`: Tagged outer shell/doors (`userData.cutawayShell = true`) fade smoothly to translucent (`opacity: 0.14`, `transparent: true`, `depthWrite: false`) and chamber doors partially open for unobstructed internal visibility and raycasting.
  - `exploded`: Subsystems smoothly separate along `userData.explodedOffset` vectors.

### 1.3 Cleanroom Dark-Glass HUD Language
- **Visual Tokens**: `--bg-viewport: #0d1524`, `--glass-bg: rgba(10, 16, 28, 0.86)`, `--glass-border: rgba(148, 163, 184, 0.2)`, `backdrop-filter: blur(14px)`, Korean sans (`Pretendard / Noto Sans KR / Malgun Gothic`) + mono (`JetBrains Mono / Consolas`).
- **Layout Principle**: Compact floating Top Bar (`≤52px`), collapsible Right Subsystem Inspector, compact Bottom Control Dock — leaving ≥75% of viewport unobstructed at both `1280×720` and `1920×1080`.

### 1.4 Linked Final Test Handler Baseline (`../memory-handler-3d-sim`)
| Parameter | Advantest M6242P | SEMES STH-5800 |
|---|---|---|
| **Process Role** | High-Speed Mass-Production DRAM Final Test Handler | Next-Gen High-Parallel Memory Package Test Handler |
| **Parallelism** | Up to **512P** (SEC 20-F 768P ext.) `[공식/OSINT 확인]` | **512P** `[공식/OSINT 확인]` |
| **Max Throughput (UPH)** | **42,200 UPH** (Index ~3.7 s, Test 40 s → Tact ~43.7 s) | **29,000 UPH** @ 3BIN 512P (Index ~5.6 s, Test 58 s → Tact ~63.6 s; 1BIN up to 40k UPH) |
| **Temperature Range** | **-10°C ~ +100°C ±1.5°C** (Std -40~+125°C / LN2 Cold **-55~+125°C**) | **-60°C ~ +160°C** (AEC-Q100 Grade 0 / thermal margin) |
| **Carrier & Stocker** | 9-Bay Front Stocker (`ST1–ST9`), JEDEC C-Tray ↔ 512P Test Tray | 7-Bay Front Stocker (`STK1–STK7`), JEDEC C-Tray ↔ 512P Test Tray |
| **ATE Docking** | Horizontal Bottom-Up Direct Docking (`T5588/T5503HS/T5833`) | 90° Vertical Head Docking (`Advantest T5833 / Teradyne Magnum VPM`) |
| **3D Footprint (W×H×D)** | **3.80 m × 2.15 m × 1.96 m** `[동급 추정]` | **3.60 m × 2.20 m × 1.90 m** `[동급 추정]` |

---

## 2. Equipment #1: DI Corporation DM1600CH (DRAM Monitoring Burn-In Tester, MBT)

### 2.1 Overview & Engineering Specifications
The **DI Corporation DM1600CH** (DM1600C/CH series) is a high-capacity **Monitoring Burn-In Tester (MBT)** widely deployed in high-volume DRAM backend fabs (DDR4, DDR5, LPDDR5/5X, GDDR) to accelerate infant-mortality failures via combined thermal stress and dynamic electrical functional monitoring.

| Specification | Value / Architecture | Provenance |
|---|---|---|
| **Manufacturer / Model** | DI Corporation (㈜디아이) / **DM1600CH** (MBT Series) | `[공식/OSINT 확인]` |
| **Target Devices** | High-density DRAM (DDR4, DDR5, LPDDR5/5X, GDDR, SRAM) | `[공식/OSINT 확인]` |
| **Chamber Architecture** | Twin-Bay insulated high-capacity thermal chamber (dual front doors) | `[공식/OSINT 확인]` |
| **Slot & Rack Capacity** | **48 BIB Slots** (4 Racks × 12 Slots/Rack), **40 mm slot pitch**, up to **4 thermal zones** | `[공식/OSINT 확인]` (DI DM-series MBT standard) |
| **Burn-In Board (BIB)** | **450 mm × 570 mm × 1.6 mm**, 4×8 Diode Matrix BIB ID; typical **64–128 DUTs/BIB** (system total **~3,072–6,144 DUTs/batch**) | BIB size/ID `[공식/OSINT 확인]`; DUT density `[동급 추정]` |
| **Temperature Range** | **RT ~ +150°C** (Chilled/LN2 option **-10°C ~ +150°C**); resolution **0.1°C**, accuracy **±3.0°C** (RT~125°C) | `[공식/OSINT 확인]` |
| **Test Electronics** | Algorithmic Pattern Generator (**ALPG**), High-pin-count Edge-Connector Backplane, Driver/PE boards per rack, real-time fail-bit monitoring | `[공식/OSINT 확인]` |
| **Power Distribution** | Heavy-duty programmable DC Power Supplies (**DPS/PPS**) per zone/rack with over-current/over-temp protection & heavy copper busbars | `[공식/OSINT 확인]` |
| **Thermal Airflow System** | High-flow centrifugal circulation blowers, multi-stage nichrome heater banks, finned chiller/LN2 heat exchanger, horizontal laminar cross-flow over BIB cards | `[동급 추정 / MBT 표준]` |
| **Loading / Unloading** | Front BIB Loader Cart / Auto-Insertion Shuttle aligns BIB into slot guide rails and docks rear edge-fingers into chamber backplane | `[동급 추정 / MBT 표준]` |
| **Typical Burn-In Cycle** | **4 ~ 24 hours** (HTOL / Dynamic Stress: Ramp-Up ~45–60 min → Soak & Stress → Cool-Down ~45–60 min) | `[동급 추정 / JEDEC 표준]` |
| **Effective Throughput** | **~150 ~ 1,000 UPH per chamber** (e.g., 4,096 DUTs ÷ 8 hr = **512 UPH**); fabs deploy banks of 30–60 chambers | `[공학 산출]` |
| **3D Model Footprint (1u = 1m)** | **2.20 m (W) × 2.10 m (H) × 1.80 m (D)** | `[동급 추정 / 3D 모델링 기준]` |
| **Visual Identity** | Cleanroom Enamel White + Charcoal Trim + DI Industrial Blue/Slate accent, twin insulated chamber doors with tempered viewports | `[3D 모델링 기준]` |

### 2.2 DM1600CH Clickable 3D Subsystems (`equipmentId = 'dm1600ch'`)
| # | Module ID | Korean Name | Subsystem Role & Visual Elements | Suggested `explodedOffset` (m) |
|---|---|---|---|---|
| 1 | `dm1600-enclosure` | 외장 프레임 · 단열 이중 챔버 도어 | Main cleanroom frame, insulated twin chamber doors (`cutawayShell=true`) with heavy compression latches, tempered windows, DI DM1600CH nameplate | `[0.0, 0.35, 0.55]` |
| 2 | `dm1600-bib-rack` | 내부 다단 BIB 수직 랙 (DRAM 어레이) | Multi-slot BIB vertical rack (16–32 visible BIB boards populated with DRAM socket arrays & per-DUT stressing/pass/fail emissive LEDs) | `[0.0, 0.0, 0.15]` |
| 3 | `dm1600-bib-loader` | 전면 BIB 로딩 카트 · 자동 삽입 셔틀 | Front BIB transfer cart / auto-insertion rail mechanism sliding BIB boards in/out along `Z` during load/unload | `[0.0, 0.0, 0.85]` |
| 4 | `dm1600-backplane` | 후면 고밀도 백플레인 · PG/PE 카드 케이지 | Rear high-pin-count edge-connector thermal feedthrough backplane + ALPG Pattern Generator & Driver/PE card cage | `[0.0, 0.0, -0.70]` |
| 5 | `dm1600-thermal` | 원심 블로워 · 히터 뱅크 · 열교환기 | High-flow centrifugal circulation blowers, heater banks, finned chiller/LN2 heat exchanger, animated airflow particles/ribbons colored by `currentTempC` | `[0.0, 0.65, -0.25]` |
| 6 | `dm1600-power` | 가변 DC 전원반 · 버스바 · 인터록 차단기 | Heavy-duty programmable DPS/PPS cabinet, laminated copper busbars, main safety interlock breaker box | `[-0.75, 0.0, 0.0]` |
| 7 | `dm1600-hmi` | 클린룸 HMI 모니터 · EMO · 3색 타워 | Side swing-arm/recessed cleanroom HMI touchscreen with live thermal/slot canvas, EMO mushroom button, 3-tier LED status tower | `[0.75, 0.25, 0.35]` |

---

## 3. Equipment #2: DI Corporation DM1900N (NAND Flash / eMCP Multi-Flexibility Tester, MFT)

### 3.1 Overview & Engineering Specifications
The **DI Corporation DM1900N** (DM1900N / DM1900N2 series) is a **Multi-Flexibility Tester (MFT)** engineered specifically for high-speed, long-duration reliability & functional testing of **NAND Flash, eMCP, UFS, and multi-chip memory packages**. Unlike bulk shared-chamber DRAM MBT systems, the DM1900N prioritizes **per-slot electrical independence, high-speed I/O density (144 I/O/slot), and independent multi-zone thermal precision**.

| Specification | Value / Architecture | Provenance |
|---|---|---|
| **Manufacturer / Model** | DI Corporation (㈜디아이) / **DM1900N** (MFT Series) | `[공식/OSINT 확인]` |
| **Target Devices** | **NAND Flash, eMCP, UFS**, high-speed multi-chip memory packages | `[공식/OSINT 확인]` |
| **Slot Architecture** | **24 Slots** standard high-speed MFT configuration (modularly scalable up to 48 slots in multi-rack configs), **40 mm slot pitch**, **1 : 1 Driver-to-BIB ratio** | `[공식/OSINT 확인]` |
| **I/O per Slot** | **144 High-Speed I/O channels per slot** with dedicated per-slot FPGA / Pin Electronics (PE) & ALPG | `[공식/OSINT 확인]` |
| **Thermal Zones** | **4 ~ 6 Independent Multi-Zone Mini-Chambers** (each zone runs an independent temperature recipe & lot simultaneously) | 4-zone `[공식/OSINT 확인]`; 4–6 zone visual `[3D 모델링 기준]` |
| **Temperature Range** | **-10°C ~ +150°C** (option RT ~ +150°C), PID control with ramp/soak ≤ 60 min | `[공식/OSINT 확인]` |
| **Cooling & Power** | Independent per-zone precision air/liquid cooling manifold + high-current per-slot programmable power modules + rear exhaust duct | `[동급 추정 / MFT 표준]` |
| **Engineering vs Mass Prod** | Supports mixed-lot/mixed-recipe execution across independent zones (ideal for NAND endurance/retention, cycling, & multi-SKU production) | `[공식/OSINT 확인]` |
| **Typical Test Cycle** | **1 ~ 8 hours** (Program/Erase cycling, data retention bake, multi-temperature margining) | `[동급 추정]` |
| **3D Model Footprint (1u = 1m)** | **1.90 m (W) × 2.00 m (H) × 1.65 m (D)** | `[동급 추정 / 3D 모델링 기준]` |
| **Visual Identity** | Sleeker modular cabinet distinct from DM1600CH: Cleanroom White + **Deep Navy/Teal accent trim** + Brushed Aluminum + segmented multi-zone mini-doors with per-zone LED temp bars | `[3D 모델링 기준]` |

### 3.2 Key Engineering Differences: DM1600CH (MBT) vs DM1900N (MFT)
| Dimension | DI DM1600CH (DRAM MBT) | DI DM1900N (NAND / eMCP MFT) |
|---|---|---|
| **Primary Mission** | Ultra-high-volume DRAM infant-mortality burn-in screening | High-speed flexible functional + reliability testing for NAND/eMCP/UFS |
| **Slot / Driver Ratio** | **48 slots** (4 racks × 12 slots), shared rack-level driver/PE groups | **24 slots** standard, **1 : 1 Driver-to-BIB** independent slot architecture |
| **Signal Speed & I/O** | Dynamic DRAM address/data stress patterns across wide parallel arrays | **144 high-speed I/O/slot** + per-slot FPGA/PE drawers with coaxial harnesses & copper heatpipes |
| **Thermal Zoning** | Large twin-bay shared chamber (bulk airflow, up to 4 zones) | **Independent modular mini-chamber bays (4–6 zones)** with per-zone precision manifold & temperature bars |
| **Lot Flexibility** | Single large lot / uniform temperature recipe per chamber bay | Multi-recipe / multi-SKU concurrent execution across independent zones |
| **Physical Form Factor** | Wider heavy twin-door chamber (`2.20 × 2.10 × 1.80 m`) | Compact modular stacked-bay precision cabinet (`1.90 × 2.00 × 1.65 m`) |

### 3.3 DM1900N Clickable 3D Subsystems (`equipmentId = 'dm1900n'`)
| # | Module ID | Korean Name | Subsystem Role & Visual Elements | Suggested `explodedOffset` (m) |
|---|---|---|---|---|
| 1 | `dm1900-enclosure` | 모듈러 멀티존 캐비닛 · 독립 미니 도어 | Sleek cleanroom cabinet with deep navy/teal trim, segmented independent mini-chamber bay doors (`cutawayShell=true`), DM1900N nameplate | `[0.0, 0.35, 0.50]` |
| 2 | `dm1900-flex-slots` | 독립 멀티존 플렉시블 슬롯 (4~6존) | 4–6 distinct thermal mini-chambers with per-zone temperature indicator bars and high-speed NAND/eMCP/UFS BIB carriers | `[0.0, 0.0, 0.18]` |
| 3 | `dm1900-highspeed-pe` | 고속 144-I/O PE · FPGA 드로어 | Per-slot high-speed Pin Electronics & FPGA controller drawers featuring copper heatpipes and coaxial/high-speed harness bundles | `[0.0, 0.0, -0.68]` |
| 4 | `dm1900-thermal-manifold` | 존별 정밀 공냉/수냉 매니폴드 · 블로워 | Independent per-zone precision air/liquid cooling manifold, compact blower array, animated per-zone airflow/thermal glow | `[0.0, 0.60, -0.20]` |
| 5 | `dm1900-carrier-shuttle` | 전면 정밀 BIB/소켓 캐리어 도킹 셔틀 | Front precision BIB/socket carrier docking tray & precision linear alignment rails | `[0.0, 0.0, 0.78]` |
| 6 | `dm1900-power-telemetry` | 슬롯별 대전류 전원 · 텔레메트리 · 배기덕트 | High-current per-slot programmable power modules, telemetry diagnostic LED bars, rear thermal exhaust duct | `[-0.70, 0.0, 0.0]` |
| 7 | `dm1900-hmi` | 듀얼 진단 HMI 콘솔 · EMO · 타워 | Side operator HMI console with dual-zone telemetry canvas, E-stop button, and 3-color status tower | `[0.70, 0.25, 0.32]` |

---

## 4. Equipment #3: Intekplus iPIS-SQ340HX (HEXA 6-Side Semiconductor Package AVI)

### 4.1 Overview & Engineering Specifications
The **Intekplus iPIS-SQ340HX** belongs to Intekplus's flagship **iPIS-HX (HEXA Platform)** family of **6-Side Automated Visual Inspection (AVI)** machines for backend semiconductor packages. It combines vibration-isolated sub-micron 2D/3D metrology (Moiré / PMP interferometry + telecentric multi-angle optics), high-speed multi-picker linear motor handling, and Deep Learning AI defect classification.

| Specification | Value / Architecture | Provenance |
|---|---|---|
| **Manufacturer / Model** | Intekplus (㈜인텍플러스) / **iPIS-SQ340HX** (HEXA 6-Side Platform) | `[공식/OSINT 확인]` |
| **Inspection Coverage** | **Full 6-Side (HEXA)**: Top 2D/3D + **4-Side Direct/Prism** + Bottom 2D/3D | `[공식/OSINT 확인]` |
| **Target Packages** | **BGA (LFF/Fine-Pitch), QFN, SiP, CIS**, TSOP, QFP, BOC, μSD, PoP, FOWLP, Heterogeneous Integration | `[공식/OSINT 확인]` |
| **Package Size Range** | **2 mm × 2 mm up to 120 mm × 120 mm** (LFF supported via Side/Top Stitching) | `[공식/OSINT 확인]` |
| **Throughput (UPH)** | Platform ceiling **up to 70,000 ~ 80,000 UPH** (small QFN/2×2 mm, multi-picker); typical memory **BGA/SiP mass-production operating point: 15,000 ~ 25,000 UPH** | Platform max `[공식/OSINT 확인]`; BGA typical `[동급 추정]` |
| **Carrier / Handling** | Standard **JEDEC Tray** input loader stackers → tray shuttle → **Multi-Picker X-Y-Z Linear Motor Gantry** & multi-rail transfer → Multi-Bin **GOOD / REWORK / REJECT** JEDEC unloader stackers | `[공식/OSINT 확인]` + `[동급 추정]` |
| **Top 2D / 3D Optics** | Telecentric lens + coaxial dome LED + **Dual-Moiré / Phase Measuring Profilometry (PMP)** / laser structured light; **Real Total Height**, package **Warpage** (bow/twist), **Top Side Dent**, marking OCR/OCV | `[공식/OSINT 확인]` |
| **4-Side HEXA Optics** | Distortion-free 4-directional angled prism/mirror turret & telecentric side cameras + 4-way strobe LEDs + **Side LFF Stitching** | `[공식/OSINT 확인]` |
| **Bottom 2D / 3D Optics** | Under-rail inverted telecentric optical head + coaxial & low-angle ring lighting + 3D Moiré/PMP solder ball **coplanarity, ball height, diameter, pitch, missing/bridged balls** | `[공식/OSINT 확인]` |
| **3D Repeatability / Accuracy** | Sub-micron Z-resolution (~**1–2 μm** repeatability class for ball coplanarity & warpage metrology); CoaXPress ultra-high-speed frame grabbers | `[동급 추정 / 하이엔드 AVI 표준]` |
| **AI Deep Learning Server** | Integrated GPU Vision Server rack (below granite optical bed) running **Intekplus Deep Learning** to cut false-reject (over-kill) while preventing escapes | `[공식/OSINT 확인]` |
| **Cleanroom & Vibration** | Granite/steel vibration-isolated optical base bed + overhead **FFU (Fan Filter Unit)** laminar hood (ISO Class 5), panoramic tinted-glass hinged doors | `[동급 추정 / AVI 표준]` |
| **3D Model Footprint (1u = 1m)** | **2.10 m (W) × 1.95 m (H) × 1.45 m (D)** | `[동급 추정 / 3D 모델링 기준]` |

### 4.2 Detectable 6-Side Defect Classes
| Inspection Face | Measurement / Optical Method | Detectable Defect Classes |
|---|---|---|
| **Top 2D** | High-res telecentric camera + coaxial/dark-field dome LED | Laser/ink marking OCR/OCV error, double/faint mark, scratch, stain/FM (foreign material), mold void, pin-1 polarity error, top crack |
| **Top 3D** | Dual-Moiré (PMP) / Laser structured light | **Package Warpage (Bow/Twist)**, **Real Total Height**, **Top Side Dent**, lid tilt, die-expose / step height |
| **4-Side (HEXA)** | 4-way angled prism/mirror + telecentric cameras + Side LFF Stitching | **Sidewall Crack**, **Edge/Corner Chipping**, **Delamination**, mold flash/burr, exposed copper/lead, substrate peel |
| **Bottom 2D** | Under-rail inverted telecentric camera + coaxial & ring LED | Missing/extra solder ball, **Ball Bridging (Short)**, ball offset/pitch error, solder-mask peel, contamination, pad oxidation |
| **Bottom 3D** | Under-rail 3D Moiré (PMP) profilometry | **Ball Coplanarity (μm)**, ball height / diameter / volume deviation, warpage-compensated seating plane |

### 4.3 iPIS-SQ340HX Clickable 3D Subsystems (`equipmentId = 'sq340hx'`)
| # | Module ID | Korean Name | Subsystem Role & Visual Elements | Suggested `explodedOffset` (m) |
|---|---|---|---|---|
| 1 | `sq340-enclosure` | 제진 석정반 베이스 · 파노라마 도어 · FFU | Vibration-isolated granite/steel base bed, cleanroom white/dark-slate frame, large panoramic tinted-glass hinged doors (`cutawayShell=true`), Intekplus iPIS-SQ340HX nameplate, overhead FFU hood | `[0.0, 0.45, 0.45]` |
| 2 | `sq340-loader-stackers` | 좌측 JEDEC 트레이 로더 스태커 · 셔틀 | Left-side multi-slot JEDEC Tray Loader Stacker (elevator belts + stacked black JEDEC trays with BGA/QFN arrays) + tray shuttle transfer stage | `[-0.65, 0.0, 0.25]` |
| 3 | `sq340-picker-gantry` | 고속 멀티피커 X-Y-Z 리니어 갠트리 | High-speed X-Y-Z linear motor gantry with dual/quad vacuum nozzle heads transferring packages continuously across the inspection rail | `[0.0, 0.55, 0.0]` |
| 4 | `sq340-top-3d-optics` | 상부 2D/3D 레이저·무아레 광학 스테이션 | Top telecentric camera lens, coaxial dome LED ring, 3D Moiré/laser projector emitting animated cyan scanning sheet (`simState.avi.showOptics`) | `[-0.25, 0.50, 0.20]` |
| 5 | `sq340-side-4-optics` | HEXA 4면 프리즘·멀티카메라 검사 모듈 | 4-directional angled prism/mirror & telecentric side-camera turret around inspection chuck with animated 4-way strobe flashes | `[0.0, 0.40, 0.35]` |
| 6 | `sq340-bottom-3d-optics` | 하부 2D/3D 솔더볼 공면도 검사 스테이션 | Under-rail inverted optical head with coaxial & low-angle ring lighting inspecting BGA ball array (upward illumination cone + grid glow) | `[0.25, -0.35, 0.20]` |
| 7 | `sq340-sorter-unloader` | 우측 멀티-BIN 언로더 (GOOD/REWORK/REJECT) | Right-side dedicated **GOOD (green)**, **REWORK (amber)**, and **REJECT (red)** JEDEC tray unloader stackers with color-coded bay LEDs | `[0.65, 0.0, 0.25]` |
| 8 | `sq340-vision-hmi` | 딥러닝 AI 비전 서버 · 6면 HMI · 타워 | GPU Deep Learning Vision Server rack below granite base + swing-arm Operator Vision HMI with live 6-side overlay canvas + 3-color signal tower | `[0.55, 0.20, 0.55]` |

---

## 5. Cross-Process Equipment Comparison Matrix (4 Backend Systems)

| Parameter | DI DM1600CH (DRAM MBT) | DI DM1900N (NAND/eMCP MFT) | Advantest M6242P / SEMES STH-5800 *(Linked Handler)* | Intekplus iPIS-SQ340HX (6-Side AVI) |
|---|---|---|---|---|
| **Backend Stage** | ① Reliability Stress (Burn-In) | ① Flexible Reliability / Function | ② Final Electrical Test (FT) | ③ Final 6-Side Visual Inspection (AVI) |
| **Target Memory / PKG** | DDR4 / DDR5 / LPDDR5X / GDDR | NAND Flash / eMCP / UFS | DRAM & NAND Packages (BGA/FBGA) | BGA (LFF), QFN, SiP, CIS (2~120 mm) |
| **Parallelism / Capacity** | 48 BIB slots (~3k–6k DUTs/batch) | 24 BIB slots (1:1 Driver, 144 I/O/slot) | **512P** simultaneous ATE test | Multi-Picker + 6-Side simultaneous optics |
| **Throughput (UPH)** | ~150 ~ 1,000 UPH / chamber (4–24 hr) | ~200 ~ 1,500 UPH / chamber (1–8 hr) | **29,000 ~ 42,200 UPH** (~44–64 s/512P) | **15,000 ~ 25,000 UPH** BGA (Max **80k** small PKG) |
| **Temperature Range** | RT ~ +150°C (opt. -10°C), ±3°C | **-10°C ~ +150°C**, 4–6 independent zones | **-55~+125°C** (M6242P) / **-60~+160°C** (STH-5800) | Cleanroom Ambient (**22°C ±1°C** optical stability) |
| **Carrier Media** | **BIB** (`450×570 mm` PCB) | High-Speed **BIB** (`450×570 mm` / Flex) | **JEDEC C-Tray ↔ 512P Test Carrier Tray** | **JEDEC C-Tray** (`315×136 mm`) |
| **Core Mechanism** | Twin-bay forced-air oven + ALPG backplane + BIB cart | Modular multi-zone mini-chambers + 144 I/O FPGA PE | Complex Arm / 32-Picker P&P + 512P press (6–55 kN) + ATE dock | Granite bench + X-Y-Z linear picker + 3D Moiré + 4-side prism + AI DL |
| **3D Footprint (W×H×D)** | `2.20 × 2.10 × 1.80 m` | `1.90 × 2.00 × 1.65 m` | `3.80 × 2.15 × 1.96 m` / `3.60 × 2.20 × 1.90 m` | `2.10 × 1.95 × 1.45 m` |

---

## 6. Engineering Baseline: 3-Process Integration Feasibility (Burn-In + Final Test Handler + 6-Side AVI → 1 Machine)

Integrating **① Burn-In (MBT/MFT)**, **② Final Test Handler (512P ATE)**, and **③ 6-Side AVI (3D Moiré + HEXA)** into a single monolithic machine is an attractive concept for reducing WIP, floor space, and human handling damage. However, first-principles backend semiconductor engineering reveals **four hard physical bottlenecks** that dictate how integration must be architected:

### 6.1 Bottleneck 1: Extreme Tact-Time & Throughput Mismatch (25× ~ 100× Ratio)
| Stage | Cycle Time per Batch | Batch Size | Effective Single-Unit UPH | Units Needed to Balance 1 Line (30k UPH Target) |
|---|---|---|---|---|
| **① Burn-In (DM1600CH/1900N)** | **4 ~ 24 hours** (14,400–86,400 s) | ~3,000 ~ 6,000 DUTs | **~250 ~ 1,000 UPH** | **30 ~ 60 Chambers** |
| **② Final Test Handler (M6242P/STH-5800)** | **43.7 ~ 63.6 s** (40–58 s Test + 3.7–5.6 s Idx) | **512 DUTs** | **29,000 ~ 42,200 UPH** | **1 Handler + 1 ATE** |
| **③ 6-Side AVI (iPIS-SQ340HX)** | **0.14 ~ 0.24 s / DUT** | 1–4 DUTs/pick | **15,000 ~ 25,000 UPH** (BGA) | **1.5 ~ 2 AVI Units** |

- **Implication**: Directly hard-coupling 1 Burn-In chamber into 1 Handler + 1 AVI leaves the expensive ATE ($1M–$3M+) and 6-Side AVI **idle >95% of the time**, destroying Equipment OEE and Cost-of-Test (CoT).

### 6.2 Bottleneck 2: Severe Thermal, Vibration & Condensation Conflict
- **Thermal Drift vs Sub-Micron Optics**: Burn-In (+125~150°C hot blowers) and Final Test Handler (-60°C LN2 cryo to +160°C soak) radiate heat and require high-volume forced convection. In contrast, 6-Side AVI 3D Moiré / ball coplanarity requires **≤1–2 μm Z-stability** on a vibration-isolated granite bed at **22°C ±1°C** (a 5°C structural drift on a 0.5 m aluminum gantry induces ~58 μm thermal expansion — **30× larger than the optical budget**).
- **Mechanical Vibration**: The 512P Handler contact press applies **6–15 kN** (DDR5/UFS) up to **55 kN** (LPDDR5X 315B) cyclic shock loads every ~45–60 s, which directly blurs telecentric 6-side vision frames unless structurally decoupled on independent foundations.
- **Condensation & Particle Contamination**: Cold-test (-40°C ~ -60°C) requires an Exit/Desoak chamber with dew point ≤ -70°C Dry Air / N2 purge before optical inspection; any residual moisture or micro-frost causes instant false rejects on Bottom 3D solder ball inspection.

### 6.3 Bottleneck 3: 3-Way Carrier Media Conversion Overhead
- **Burn-In** uses **BIBs** (`450 × 570 mm` high-temp PCB with spring-loaded burn-in sockets).
- **Final Test Handler** converts **JEDEC C-Tray ↔ 512P Aluminum/PEEK Test Carrier Tray** (precision insert/latch alignment for Hi-Fix ATE sockets).
- **6-Side AVI** operates natively on **JEDEC C-Trays** (`315 × 136 mm`) with individual package vacuum pick-and-place exposing all 6 sides.
- Unifying all 3 inside one enclosure still requires **two full automated Pick & Place carrier conversions** (`BIB ↔ Test Tray ↔ JEDEC Tray`), unless a universal thermally-rated + socketable + optically-accessible carrier is invented (currently blocked by conflicting PCB trace impedance, socket force, and 6-side visual occlusion requirements).

### 6.4 Bottleneck 4: Availability, Serviceability & Changeover Penalty
- **Compound Availability (MTBA/MTBF)**: If Burn-In ($A=98\%$), Handler ($A=94\%$), and AVI ($A=96\%$) are rigidly coupled in series, total system availability drops to $0.98 \times 0.94 \times 0.96 = 88.4\%$, and a jam or socket cleaning in one stage halts all three.
- **Footprint & Access**: Combining a 2.2 m oven + 3.8 m handler + 2.1 m AVI with rear ATE docking (`-Z` access) and front tray/BIB stockers (`+Z` access) exceeds standard fab bay depth and complicates cleanroom maintenance corridors.

### 6.5 Three Realistic Integration Architecture Options
| Architecture Option | Concept & Topology | Tact / OEE Fit | Risk / Complexity | Recommended Use Case |
|---|---|---|---|---|
| **Option A: Inline OHT/AMR + Buffer Linked Cell** *(Best for Mass Production)* | Banks of DM1600CH/DM1900N + Auto BIB Loader/Unloader → **SEMI E84 OHT / AMR + Smart Stocker Buffer** → M6242P/STH-5800 → OHT → iPIS-SQ340HX | **Optimal (>92% OEE)**; N:1:2 machine ratio naturally absorbs 50× tact mismatch | **Low** (proven cleanroom automation; full thermal/vibration isolation) | High-volume DRAM & NAND mass-production fabs |
| **Option B: Handler + 6-Side AVI Hybrid Inline Cell** *(Highest Near-Term Value)* | Keep Burn-In decoupled via OHT; **mechanically bridge Final Test Handler output JEDEC unloader directly into iPIS-SQ340HX loader** via vibration-decoupled conveyor + desoak stabilization buffer | **High (~88–90% OEE)**; Handler (29k–42k UPH) and Dual-Lane AVI (25k–40k UPH) match within **1:1 ~ 1:1.5** | **Medium** (requires vibration break & thermal stabilization buffer between Handler exit and AVI entry) | Eliminates post-FT manual tray handling, scratches, and WIP between FT & AVI |
| **Option C: Modular All-in-One Cell (Short-Burn-In / R&D)** | Compact multi-zone **DM1900N-class mini-burn-in** + mid-parallel **64P–128P FT module** + compact **in-line 6-side AVI** sharing a unified base with isolated optical sub-frame | **Viable only for short-soak (≤30 min) or low-volume lots**; poor CoT for 12–24 hr DRAM HTOL | **High** (thermal/vibration isolation, complex unified carrier, coupled downtime) | Automotive AEC-Q100 qualification, HBM/SiP high-ASP low-volume screening, engineering/NPI lines |

---

## 7. 3D Scene Layout & Contract Summary (For `@core`, `@burnin-3d`, `@avi-3d`, `@ui-hud`)

### 7.1 Single-Equipment Mode Dimensions (`1 unit = 1m`, centered at `X = 0, Z = 0`, floor `Y = 0`, front `+Z`)
| Equipment ID | Display Label | Footprint `(W × H × D)` | Clickable Module IDs |
|---|---|---|---|
| `dm1600ch` | `DM1600CH (DRAM 번인)` | `2.20 × 2.10 × 1.80 m` | `dm1600-enclosure`, `dm1600-bib-rack`, `dm1600-bib-loader`, `dm1600-backplane`, `dm1600-thermal`, `dm1600-power`, `dm1600-hmi` |
| `dm1900n` | `DM1900N (NAND MFT)` | `1.90 × 2.00 × 1.65 m` | `dm1900-enclosure`, `dm1900-flex-slots`, `dm1900-highspeed-pe`, `dm1900-thermal-manifold`, `dm1900-carrier-shuttle`, `dm1900-power-telemetry`, `dm1900-hmi` |
| `sq340hx` | `iPIS-SQ340HX (6면 AVI)` | `2.10 × 1.95 × 1.45 m` | `sq340-enclosure`, `sq340-loader-stackers`, `sq340-picker-gantry`, `sq340-top-3d-optics`, `sq340-side-4-optics`, `sq340-bottom-3d-optics`, `sq340-sorter-unloader`, `sq340-vision-hmi` |
| `handler` *(Line Link)* | `M6242P / STH-5800 (기존 핸들러 연계)` | `~2.40–2.80 × 2.10 × 1.75 m` *(compact line silhouette linking `../memory-handler-3d-sim`)* | `handler-link-core` (or sub-tagged handler silhouette) |

### 7.2 3-Stage Line Flow Layout (`activeEquipment === 'line'`)
Recommended cleanroom bay placement along the `X`-axis (zero overlap, leaving ~1.2–1.5 m OHT/AGV/conveyor transfer aisles between stages):
- **Stage ① Burn-In (`DM1600CH` or `DM1900N`)**: Centered at `X = -3.8 m, Z = 0.0 m` (spans `X ∈ [-4.9, -2.7]`)
- **Stage ② Final Test Handler (`HandlerLink`: M6242P / STH-5800)**: Centered at `X = 0.0 m, Z = 0.0 m` (spans `X ∈ [-1.4, +1.4]`)
- **Stage ③ 6-Side AVI (`iPIS-SQ340HX`)**: Centered at `X = +3.8 m, Z = 0.0 m` (spans `X ∈ [+2.75, +4.85]`)
- **Transfer Bridges**: Animated overhead OHT / cleanroom conveyor or AGV shuttle carrying BIB/JEDEC trays from `X = -2.7 → -1.4` (Stage ①→②, with BIB→JEDEC conversion indicator) and `X = +1.4 → +2.75` (Stage ②→③, JEDEC tray flow into AVI loader).
- **Line Overview Camera Preset**: `position: [0.0, 4.8, 10.6]`, `target: [0.0, 1.0, 0.0]`.
