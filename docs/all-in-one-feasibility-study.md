# Project `TRINITY-X1` — 3-Process Backend All-in-One Integration Feasibility Study

> **Scope**: Deep-dive engineering evaluation of combining **① Burn-In (`DI DM1600CH / DM1900N`)**, **② Final Test Handler (`Advantest M6242P / SEMES STH-5800`)**, and **③ 6-Side AVI (`Intekplus iPIS-SQ340HX`)** into a single integrated machine (**Project `TRINITY-X1`**) versus the **2-in-1 Hybrid (`HYBRID-HTV`: Handler + 6-Side AVI)** and **OHT/AGV Linked Cell** architectures.  
> **Companion Simulator Contract**: All equations, constants, and verdict thresholds below map 1:1 to `simState.allinone` in `src/main.js` and the interactive **Engineering Feasibility Studio** in `src/ui/modals.js`.

---

## 1. Executive Summary (Go / Conditional / No-Go Verdict)

| Question | Engineering Verdict | Core Quantitative Reason |
|---|---|---|
| **Can all 3 machines be physically combined into 1 machine (`TRINITY-X1`)?** | **조건부 가능 (Conditional — Short-BI ≤ 60 min Only)** | Physically buildable with an active **Thermal Air-Curtain + Pneumatic Vibration-Isolation Airlock** (`0.8 μm` optical drift ≤ `2.0 μm` spec) and a **Universal Open-Top Hybrid Carrier**, **only when Burn-In duration is ≤ 60 min** (e.g., HBM/KGD rapid stress, SiP/CIS screening, or Automotive MFT NPI). |
| **Is a 3-in-1 All-in-One viable for Standard Mass-Production DRAM/NAND (4–12 hr Burn-In)?** | **비추천 (No-Go for 4–24 hr HTOL)** | At 240–720 min Burn-In (`6,144 DUT` tower), Burn-In yields only **512 ~ 1,536 UPH**, forcing the integrated 512P ATE Handler (`32,000 UPH`) and 6-Side AVI (`22,000 UPH`) to sit **93%–98% idle**, exploding Cost-of-Test (`CoT Index > 250–400`). |
| **What is the highest-ROI industrial architecture today?** | **권장 (Go): `HYBRID-HTV` (Handler + 6-Side AVI 2-in-1 + External Burn-In Farm via OHT)** | Decoupling Burn-In into an external OHT/AGV farm restores **~85–90% OEE**, eliminates post-FT manual tray scratches & WIP, cuts carrier swaps, and matches Handler (`32k UPH`) to 6-Side AVI (`22k UPH`) within a practical **1 : 1.45** ratio (`CoT Index ≈ 84–90`). |

---

## 2. The Four Physical Walls (First-Principles Physics & Equations)

### Wall 1: Tact-Time & Throughput Mismatch (`UPH` / `OEE` / `Idle %`)

Let the simulator's controllable parameters be:
- `archMode` $\in \{\text{'trinity'}, \text{'hybrid'}, \text{'linked'}\}$
- $T_{\text{BI}}$ = `burnInMinutes` $\in [15, 720]\text{ min}$ (default `30 min` for Short-BI demo)
- $N_{\text{BI}}$ = `burnInCapacityDuts` $\in [1024, 16384]\text{ DUTs}$ (default `6144`)
- $U_{\text{H}} = \text{handlerCapUph} = 32{,}000\text{ UPH}$ (representative midpoint of STH-5800 `29k` and M6242P `42.2k` @ 512P)
- $U_{\text{AVI}} = \text{aviCapUph} = 22{,}000\text{ UPH}$ (high-speed BGA/LFF 6-side multi-picker operating point)

#### Core Equations
1. **Effective Single-Tower Burn-In Throughput (`biEffectiveUph`)**:
   - In **`trinity`** mode (single integrated Burn-In tower inside the machine, including ~10% load/ramp overhead $\eta_{\text{oh}} = 0.90$ when legacy 3-swap carrier is used, or `1.0` nominal steady-state pipelined multi-tier tower):
     $$U_{\text{BI}} = \frac{N_{\text{BI}} \times 60}{T_{\text{BI}}} \times \eta_{\text{carrier}}$$
     where $\eta_{\text{carrier}} = 1.00$ (`useUniversalCarrier = true`) or $0.88$ (`useUniversalCarrier = false`, carrier conversion index penalty).
   - In **`hybrid`** (`HYBRID-HTV`) or **`linked`** mode (external Burn-In farm scaled to match line demand via OHT/AGV buffer):
     $$N_{\text{chambers}} = \left\lceil \frac{\min(U_{\text{H}}, U_{\text{AVI}})}{\max(1, (N_{\text{BI}} \times 60) / T_{\text{BI}})} \right\rceil, \quad U_{\text{BI,farm}} = N_{\text{chambers}} \cdot \frac{N_{\text{BI}} \times 60}{T_{\text{BI}}}$$
     so external Burn-In is **no longer the line bottleneck**.

2. **System Effective Throughput (`systemUph`) & Bottleneck**:
   $$U_{\text{sys}} = \begin{cases} \min(U_{\text{BI}},\; U_{\text{H,eff}},\; U_{\text{AVI,eff}}) & \text{if } \text{archMode} = \text{'trinity'} \\ \min(U_{\text{H,eff}},\; U_{\text{AVI,eff}}) & \text{if } \text{archMode} \in \{\text{'hybrid'}, \text{'linked'}\} \end{cases}$$
   where optical drift penalty degrades effective AVI yield/throughput if airlock isolation is disabled (`useAirlockIsolation = false` induces re-inspections / false rejects, reducing $U_{\text{AVI,eff}}$ by ~25% and forcing `FAIL` on optical spec).

3. **Asset Utilization & Idle Time**:
   $$\text{handlerIdlePct} = \max\left(0,\; 1 - \frac{U_{\text{sys}}}{U_{\text{H}}}\right) \times 100\%$$
   $$\text{aviIdlePct} = \max\left(0,\; 1 - \frac{U_{\text{sys}}}{U_{\text{AVI}}}\right) \times 100\%$$

4. **Break-Even Condition for `TRINITY-X1` 3-in-1**:
   To keep AVI utilization $\ge 50\%$ ($U_{\text{BI}} \ge 11{,}000\text{ UPH}$) with a single integrated tower:
   $$\frac{N_{\text{BI}}}{T_{\text{BI}}} \ge \frac{11{,}000}{60} \approx 183.3\text{ DUT/min}$$
   - For $N_{\text{BI}} = 6{,}144\text{ DUTs}$: **$T_{\text{BI}} \le 33.5\text{ min}$** (full 22k UPH saturation at $T_{\text{BI}} \le 16.8\text{ min}$).
   - For $N_{\text{BI}} = 12{,}288\text{ DUTs}$: **$T_{\text{BI}} \le 67.0\text{ min}$**.
   - At standard DRAM HTOL ($T_{\text{BI}} = 240\text{–}720\text{ min}$, $N_{\text{BI}} = 6{,}144$): $U_{\text{BI}} = 512\text{–}1{,}536\text{ UPH}$ $\Rightarrow$ **Handler Idle 95.2%–98.4%**, **AVI Idle 93.0%–97.7%**!

---

### Wall 2: Thermal Drift, 55 kN Contact Vibration & Condensation vs `≤ 2.0 μm` 6-Side AVI Optics

The most severe physical conflict inside one enclosure is placing **Zone A/B** (`-60°C ~ +160°C`, forced-convection blowers, **6–55 kN** cyclic 512P press impact every ~45–60 s) next to **Zone D** (sub-micron 3D Moiré / solder-ball coplanarity optics requiring `≤ 2.0 μm` total optical drift budget).

#### Governing Physics
1. **Thermal Structural Drift ($\Delta L_{\text{th}}$)**:
   $$\Delta L_{\text{th}} = \alpha \cdot L \cdot \Delta T_{\text{bench}}$$
   - Unisolated aluminum/steel frame ($\alpha \approx 23\times 10^{-6}\text{ /K}$, $L = 0.5\text{ m}$, $\Delta T = 0.55\text{ K}$ leakage from adjacent 125°C chamber) $\Rightarrow \Delta L_{\text{th}} \approx 6.3\;\mu\text{m}$!
   - Isolated **Granite Optical Bed** ($\alpha_{\text{granite}} \approx 6\times 10^{-6}\text{ /K}$, decoupled across Zone C Thermal Air-Curtain with $\Delta T_{\text{bench}} \le 0.12\text{ K}$) $\Rightarrow \Delta L_{\text{th}} \approx 0.36\;\mu\text{m}$.

2. **512P Contact Press Vibration Transmissibility ($T_v$)**:
   $$T_v = \frac{1}{\left|1 - (f_{\text{disturb}} / f_n)^2\right|}$$
   - Handler 512P contact press (`6–15 kN` DDR5/UFS, up to `55 kN` LPDDR5X 315B) excites structural modes around $f_{\text{disturb}} \approx 18\text{–}35\text{ Hz}$.
   - **Rigidly bolted shared base** ($f_n \approx 22\text{ Hz}$): resonance amplification / direct transmission $\Rightarrow$ optical frame jitter $\approx 3.1\;\mu\text{m}$ RMS.
   - **Decoupled Granite Bed on 4 Pneumatic Air-Spring Isolators** ($f_n \approx 1.8\text{ Hz}$, physical air-gap separation at `X = +0.85 m` with flexible elastomer bellows):
     $$T_v(25\text{ Hz}) \approx \frac{1}{(25/1.8)^2 - 1} \approx 0.0052\;(-45.7\text{ dB attenuation}) \Rightarrow \text{jitter} \approx 0.18\;\mu\text{m}$$

3. **Condensation / Dew-Point Constraint**:
   - Post-cold-test (`-40°C ~ -60°C`) packages entering a `22°C / 45% RH` cleanroom (dew point `+9.5°C`) suffer instant micro-condensation on solder balls, causing 100% false rejects on Bottom 3D Moiré.
   - **Zone C Airlock Bridge** (`X ∈ [+0.45, +0.85]`) injects ultra-dry CDA/N₂ (dew point `≤ -70°C`) with active laminar air-curtains and rapid IR/convection recovery to `23°C ±1°C` before packages cross `X = +0.85 m`.

4. **Combined Optical Drift Model (`opticalDriftUm` vs `2.0 μm` Spec)**:
   | Configuration | Thermal Drift | Press Vibration Jitter | Air Turbulence / Dew Noise | Total `opticalDriftUm` | Spec (`≤ 2.0 μm`) |
   |---|---|---|---|---|---|
   | `trinity` + Airlock & Granite Isolation (`ON`) | `0.36 μm` | `0.24 μm` | `0.20 μm` | **`0.80 μm`** | **PASS** |
   | `hybrid` + Airlock & Granite Isolation (`ON`) | `0.28 μm` | `0.22 μm` | `0.15 μm` | **`0.65 μm`** | **PASS** |
   | `linked` (Separate Machines) | `0.22 μm` | `0.10 μm` | `0.13 μm` | **`0.45 μm`** | **PASS** |
   | `trinity` WITHOUT Isolation (`OFF`) | `5.80 μm` | `2.90 μm` | `0.70 μm` | **`9.40 μm`** | **FAIL (4.7× over)** |
   | `hybrid` WITHOUT Isolation (`OFF`) | `3.60 μm` | `2.60 μm` | `0.50 μm` | **`6.70 μm`** | **FAIL (3.3× over)** |

---

### Wall 3: 3-Tier Carrier Media Conversion (`BIB` ↔ `Test Tray` ↔ `JEDEC C-Tray`)

| Carrier Stage | Legacy 3-Machine Flow (**3 Swaps**) | `TRINITY-X1` Universal Open-Top Hybrid Carrier (**1 Swap**) |
|---|---|---|
| **① Burn-In** | Polyimide BIB (`450×570 mm`) with closed clamshell sockets | **Open-Top High-Temp PEEK/Al Hybrid Boat** (drop-in socket docking in Zone A tower; zero manual BIB unloading) |
| **② Final Test** | Unload BIB → JEDEC → Load 512P Test Tray (**Swap #1 & #2**) | **Direct Index** of Hybrid Boat into Zone B 512P ATE Hi-Fix socket (bottom ball exposure + top ATC thermal plunger) |
| **③ 6-Side AVI** | Unload Test Tray → JEDEC → AVI Picker (**Swap #3**) | Boat exits Zone C Airlock directly to Zone D **6-Side Vacuum Picker** (all 6 faces inspected in-flight) → **Single final placement into 3-Bin JEDEC Tray (1 Swap)** |
| **Engineering Trade-Off** | Proven low-cost BIBs, but 3× mechanical P&P handling increases edge chipping/bent-ball risk & adds ~12–18 s/lot overhead | Cuts carrier swaps `3 → 1` (-67% handling damage risk) and eliminates dedicated BIB Loader/Unloader, **but** requires expensive high-temp/high-flatness hybrid carriers (~$1.5k–$3k/boat) & standardized package footprint kits |

---

### Wall 4: Series Availability (OEE), Footprint & Cost-of-Test (`CoT Index`)

1. **Compound Series Availability (`systemOeePct`)**:
   - Base subsystem availabilities: $A_{\text{BI}} = 0.98$, $A_{\text{FT}} = 0.94$, $A_{\text{AVI}} = 0.96$.
   - **Rigid Series (3-in-1 without internal buffer)**:
     $$A_{\text{series,3}} = 0.98 \times 0.94 \times 0.96 = 0.884\; (88.4\%)$$
     Effective **System OEE** multiplies mechanical availability by throughput-balance utilization:
     $$\text{OEE}_{\text{trinity}} = A_{\text{series,3}} \times \frac{U_{\text{sys}}}{\max(1, \min(U_{\text{H}}, U_{\text{AVI}}))} \times \eta_{\text{opt}}$$
     where $\eta_{\text{opt}} = 1.0$ if `opticalDriftUm <= 2.0` else `0.72` (excessive false-reject/re-inspection yield loss).
   - **2-in-1 Hybrid (`HYBRID-HTV`)** with small 3-tray internal buffer between Handler & AVI:
     $$A_{\text{hybrid}} \approx 0.94 \times 0.96 + 0.018\text{ (buffer recovery)} = 0.920\; (92.0\%)$$
     $$\text{OEE}_{\text{hybrid}} \approx 86\% \sim 90\%$$
   - **Separate OHT Linked Cell (`linked`)**:
     Each machine runs independently at local OEE (**~91%–93%** fleet average), buffered by SEMI E84 OHT & Smart Stockers.

2. **Footprint Comparison (`footprintM2` & `footprintSavingPct`)**:
   - **Baseline 3 Separate Machines + Maintenance/OHT Aisles**:
     - Burn-In (`2.20×1.80 = 3.96 m²`) + Final Test Handler (`3.80×1.96 = 7.45 m²`) + 6-Side AVI (`2.10×1.45 = 3.05 m²`) + 2 transfer/service aisles (`~2.04 m²`) = **`16.50 m²`** (1-to-1 unit footprint baseline).
   - **`TRINITY-X1` (3-in-1)**: `4.40 m × 1.85 m` = **`8.14 m²`** (**`-50.7%` single-cell footprint saving**; note that if $T_{\text{BI}} > 60\text{ min}$, total fab footprint to hit 22k UPH still grows because multiple TRINITY units are needed).
   - **`HYBRID-HTV` (2-in-1 Handler+AVI + OHT Dock)**: `3.55 m × 1.85 m` = **`6.57 m²`** (plus external Burn-In farm bay; **`-37.4%` vs separate Handler + AVI + transfer aisle** `10.50 m²`, or ~`-24%` equivalent line-level footprint saving including shared Burn-In farm).
   - **`linked` (3 Separate Machines + OHT)**: **`16.50 m²`** (`0%` saving, baseline).

3. **Relative Cost-of-Test Index (`cotIndex`, Baseline Separate 3-Machine Fleet = `100`)**:
   $$\text{CoT Index} = 100 \times \frac{\text{CAPEX}_{\text{rel}} \cdot (1 + \text{carrierCostFactor})}{\max(0.08,\; U_{\text{sys}} / U_{\text{ref}}) \cdot (A_{\text{sys}} / 0.92)} \times \text{yieldPenalty}$$
   - At `TRINITY-X1` (`30 min` Short-BI, `6,144 DUTs`, Airlock ON, Universal Carrier ON): $U_{\text{BI}} = 12{,}288\text{ UPH}$ $\Rightarrow$ `CoT Index ≈ 112` (competitive for high-ASP HBM/SiP/NPI with zero manual handling & -51% floor space).
   - At `TRINITY-X1` (`15 min` Ultra-Fast Stress, `6,144 DUTs`, Airlock ON, Universal Carrier ON): $U_{\text{BI}} = 24{,}576\text{ UPH}$ (saturates `22,000 UPH` AVI!) $\Rightarrow$ **`CoT Index ≈ 82`** (beats baseline!).
   - At `TRINITY-X1` (`240 min` Standard DRAM, `6,144 DUTs`): $U_{\text{BI}} = 1{,}536\text{ UPH}$ $\Rightarrow$ **`CoT Index ≈ 420+`** (economically unviable).
   - At `HYBRID-HTV` (2-in-1 Handler+AVI, Airlock ON): $U_{\text{sys}} = 22{,}000\text{ UPH}$, `OEE ≈ 88%` $\Rightarrow$ **`CoT Index ≈ 86`** (best overall mass-production economics).

---

## 3. Benchmark Scenario Table (`simState.allinone` Calibration)

| Scenario Preset | `archMode` | `burnInMin` | `capacity` | Airlock | Univ. Carrier | `biEffectiveUph` | `systemUph` | `bottleneck` | `handlerIdle%` | `aviIdle%` | `opticalDriftUm` | `OEE%` | `CoT` | `Score` | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **15분 고속 HBM/MFT** | `trinity` | `15` | `6,144` | ON | ON | `24,576` | `22,000` | `avi` | `31.3%` | `0.0%` | `0.80 μm` | `86.2%` | `84` | **`88`** | **권장 (고효율 실현)** |
| **30분 단시간 BI (기본)** | `trinity` | `30` | `6,144` | ON | ON | `12,288` | `12,288` | `burnin` | `61.6%` | `44.1%` | `0.80 μm` | `54.8%` | `116` | **`66`** | **조건부 가능 (단시간 BI 특화)** |
| **60분 단시간 BI** | `trinity` | `60` | `6,144` | ON | ON | `6,144` | `6,144` | `burnin` | `80.8%` | `72.1%` | `0.80 μm` | `32.5%` | `172` | **`48`** | **조건부 가능 (단시간 BI 특화)** |
| **240분 표준 DRAM** | `trinity` | `240` | `6,144` | ON | ON | `1,536` | `1,536` | `burnin` | `95.2%` | `93.0%` | `0.80 μm` | `11.2%` | `395` | **`22`** | **비추천 (극심한 병목/간섭)** |
| **720분 장기 HTOL** | `trinity` | `720` | `6,144` | ON | ON | `512` | `512` | `burnin` | `98.4%` | `97.7%` | `0.80 μm` | `4.5%` | `680` | **`12`** | **비추천 (극심한 병목/간섭)** |
| **격리 OFF (간섭 실패)** | `trinity` | `30` | `6,144` | **OFF** | ON | `12,288` | `9,216` | `burnin` | `71.2%` | `58.1%` | **`9.40 μm` (FAIL)** | `36.0%` | `168` | **`28`** | **비추천 (극심한 병목/간섭)** |
| **HYBRID-HTV (2-in-1)** | `hybrid` | `240` | `6,144` | ON | ON | *(OHT Farm)* | `22,000` | `avi` | `31.3%` | `0.0%` | `0.65 μm` | `89.5%` | `86` | **`92`** | **권장 (고효율 실현)** |
| **OHT 3공정 분리 연계** | `linked` | `240` | `6,144` | ON | OFF | *(OHT Farm)* | `22,000` | `avi` | `31.3%` | `0.0%` | `0.45 μm` | `92.0%` | `100` | **`86`** | **권장 (고효율 실현)** |

### Feasibility Score (`0..100`) & Verdict Mapping
- **`score >= 75`**: `'권장 (고효율 실현)'`
- **`45 <= score < 75`** (and `opticalDriftUm <= 2.0`): `'조건부 가능 (단시간 BI 특화)'`
- **`score < 45`** OR `opticalDriftUm > 2.0`: `'비추천 (극심한 병목/간섭)'`

---

## 4. Product-Segment Verdict Matrix

| Semiconductor Product Segment | Typical Burn-In Time | Best Architecture | `TRINITY-X1` (3-in-1) Verdict | Engineering Rationale |
|---|---|---|---|---|
| **Standard Mass-Prod DRAM (DDR5 / LPDDR5X)** | `4 ~ 12 hr` (HTOL) | **`HYBRID-HTV` + External DM1600CH Farm** | **No-Go (비추천)** | 30–60× tact mismatch leaves ATE & AVI >93% idle; separate DM1600CH banks + OHT to Hybrid Handler+AVI minimizes CoT. |
| **Mass-Prod NAND Flash / eMCP / UFS** | `2 ~ 8 hr` (P/E + Retention) | **`HYBRID-HTV` + External DM1900N Farm** | **No-Go (비추천)** | Multi-zone long endurance cycles require 20–40 DM1900N chambers per FT+AVI cell; OHT buffer is essential. |
| **High-ASP HBM / KGD / Advanced SiP (Rapid Stress)** | `10 ~ 30 min` (Short-BI / TDBI) | **`TRINITY-X1` (3-in-1 Modular)** | **Go (권장)** | High package ASP ($100–$1,000+) makes eliminating 2 carrier swaps & edge-chipping risk decisive; 15–30 min BI matches 12k–24k UPH! |
| **Automotive AEC-Q100 Grade 0/1 & NPI / Qual Lots** | `30 ~ 90 min` (Multi-Temp MFT) | **`TRINITY-X1` (Conditional)** or **`HYBRID-HTV`** | **Conditional (조건부 가능)** | Small-lot high-mix traceability & single-footprint cleanroom bay justify moderate OEE (~50–65%) during NPI & qualification. |

---

## 5. Project `TRINITY-X1` 3D Architecture & Module Coordinates (`1 unit = 1m`)

- **Overall Footprint**: `4.40 m (W) × 2.25 m (H) × 1.85 m (D)`, floor at `y = 0`, front `+Z`, centered at `X = 0`.
- **Unified Carrier Rail Height**: `Y = 0.92 m` across all four zones (`X = -1.50 → -0.20 → +0.65 → +1.45 → +1.92 m`).

| Zone | X-Range (m) | Module IDs (`equipmentId = 'allinone'`) | Owner | Key Engineering Features |
|---|---|---|---|---|
| **Frame / Shell** | `[-2.20, +2.20]` | `trinity-enclosure` | `@burnin-3d` | Dual-frame cleanroom enclosure (`TRINITY-X1` nameplate), split cutaway doors, central HMI + 4-tier tower light |
| **Zone A: Burn-In Tower / OHT Dock** | `[-2.15, -0.85]` | `trinity-bi-tower` | `@burnin-3d` | `trinity` mode: high-density multi-tier rapid Burn-In tower + thermal airflow; `hybrid` mode: OHT/AGV External Burn-In Farm Docking Buffer Port |
| **Zone B: 512P ATE Final Test Core** | `[-0.85, +0.45]` | `trinity-test-core` | `@burnin-3d` | Direct 512P ATE Test Core, Hybrid ATC thermal chuck, bottom/vertical ATE head docking, active bypass shuttle |
| **Zone C: Thermal & Vibration Airlock** | `[+0.45, +0.85]` | `trinity-airlock` | `@burnin-3d` | Dual laminar N₂/CDA Thermal Air-Curtain + elastomer/pneumatic vibration-break bellows physically decoupling left press frame from right granite bed |
| **Zone D: Isolated Granite Bed** | `[+0.85, +2.15]` | `trinity-granite-base` | `@avi-3d` | Independent black granite optical bed floating on 4 pneumatic air-spring isolators (`f_n ≈ 1.8 Hz`), visible structural gap from Zone B frame |
| **Zone D: 6-Side HEXA Optics** | `[+1.15, +1.70]` | `trinity-avi-optics` | `@avi-3d` | Compact Top 2D/3D laser Moiré + 4-Side prism ring + Bottom 3D solder-ball optics with live optical laser planes |
| **Full-Span Carrier Flow** | `[-1.50, +1.92]` | `trinity-carrier-flow` | `@avi-3d` | Universal Open-Top Hybrid Carrier continuous shuttle along `Y = 0.92 m` (BI → FT → Airlock Cool-down → 6-Side AVI → 3-Bin Sort) |
| **Zone D: 3-Bin Sorter & Edge AI** | `[+1.70, +2.15]` | `trinity-sorter-ai` | `@avi-3d` | GOOD / REWORK / REJECT JEDEC outfeed stackers + Deep Learning Edge GPU Rack |

---

## 6. 3-Phase Industrialization R&D Roadmap

| Phase | Timeline | Target Architecture | Key Technical Milestones | Target KPIs |
|---|---|---|---|---|
| **Phase 1: Near-Term Commercialization** | **Year 1–2** | **`HYBRID-HTV` (Handler + 6-Side AVI 2-in-1)** | Mechanically couple Handler JEDEC output to iPIS-SQ340HX via vibration-decoupled airlock + 3-tray desoak buffer; connect external DM1600CH/1900N via SEMI E84 OHT | `OEE ≥ 88%`, `Drift ≤ 0.7 μm`, `-37%` FT+AVI footprint, `CoT Index ≈ 86` |
| **Phase 2: Carrier & Airlock Co-Design** | **Year 2–3** | **Universal Open-Top Hybrid Carrier + Active Airlock** | Qualify high-temp PEEK/Al hybrid boat compatible with both 512P Hi-Fix sockets & 6-side vacuum picking; deploy active pneumatic isolators (`f_n ≤ 1.8 Hz`) + `-70°C` dew-point curtain | Carrier swaps `3 → 1`, handling chipping `-70%`, `Drift ≤ 0.8 μm` under `55 kN` press |
| **Phase 3: Specialized All-in-One Deployment** | **Year 3–5** | **Project `TRINITY-X1` (Modular 3-in-1)** | Deploy rapid high-density Burn-In Tower (`6k–12k DUTs`, `15–45 min` Short-BI / TDBI) for HBM, KGD, SiP, and Automotive Grade 0 NPI lines | `12k–22k UPH` on Short-BI, `-51%` bay footprint, full single-lot wafer-to-shipment traceability |
