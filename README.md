# 반도체 후공정 번인·6면 AVI & 3공정 통합(TRINITY-X1) 3D 시뮬레이터

Zero-Build Three.js(r170 오프라인 내장) 기반 반도체 후공정 핵심 설비(번인 테스터 · 6면 AVI · 파이널 테스트 핸들러 연계) 및 **3공정 1대 통합(All-in-One) 타당성 검증 3D 시뮬레이터**입니다.

- **라이브 웹 데모 (GitHub Pages)**: [https://handlerpp27-dev.github.io/backend-test-avi-3d-sim/](https://handlerpp27-dev.github.io/backend-test-avi-3d-sim/)
- **연계 형제 프로젝트 (Final Test Handler 상세 3D)**: [handlerpp27-dev/memory-handler-3d-sim](https://github.com/handlerpp27-dev/memory-handler-3d-sim) (`Advantest M6242P` · `SEMES STH-5800`)

## 지원 설비 및 6가지 시뮬레이션 모드
1. **DI DM1600CH (DRAM Monitoring Burn-In Tester, MBT)** — 48슬롯 고밀도 DRAM BIB 챔버, 전면 셔틀, 후면 PG/PE 백플레인, 강제 대류 열순환 블로워(`-10°C ~ +150°C`)
2. **DI DM1900N (NAND / eMCP Multi-Flexibility Tester, MFT)** — 4~6 독립 열제어 멀티존(24 플렉스 슬롯, 슬롯당 144 고속 I/O), 고속 FPGA 핀 일렉트로닉스, 하이브리드 공랭/액랭 매니폴드
3. **Intekplus iPIS-SQ340HX (HEXA 6-Side AVI)** — JEDEC 트레이 로더, 멀티 피커 리니어 갠트리, Top 2D/3D 듀얼 무아레 + HEXA 4면 프리즘 + Bottom 3D 솔더볼 광학, 3-Bin 소터 및 딥러닝 AI 비전 서버(`15k~25k UPH`)
4. **3공정 라인 연계 (Burn-In → Final Test Handler → 6-Side AVI)** — 기존 파이널 테스트 핸들러(`Advantest M6242P / SEMES STH-5800`)와 연계한 3단계 OHT/AGV 라인 흐름 및 택타임 병목 분석
5. **⚡ 3공정 통합 3D (`Project TRINITY-X1` / `HYBRID-HTV`)** — Burn-In 타워 + 512P ATE 코어 + 열·진동 차단 에어락 브릿지 + 독립 석정반 6면 AVI 실시간 전환 및 **3공정 통합 심층 검토(Engineering Feasibility Studio)**
6. **🔥 `HYBRID-HTV` 플래그십 2-in-1 (`512P Handler + Dual-Lane 32k UPH 6-Side AVI`)** — 전기 불량(E-Fail) 사전 필터링, `-40°C` 극저온 무결로 `-70°C` 노점 N₂ 제습 에어락 & 12-Tray 스마트 바이패스 버퍼, 40mm 물리 단절 석정반 듀얼 레인 6면 AVI, **실시간 Closed-Loop 소켓-AVI 역추적(4.2초 자동 마스킹)**, 그리고 **HYBRID-HTV 기획·5대 특허·3년 ROI 시뮬레이터** 모달을 제공합니다.

## 엔지니어링 분석 문서
- [docs/specs-and-architecture.md](./docs/specs-and-architecture.md) — DI DM1600CH, DM1900N, Intekplus iPIS-SQ340HX 사양 및 3D 아키텍처 기준서
- [docs/all-in-one-feasibility-study.md](./docs/all-in-one-feasibility-study.md) — 후공정 3설비 1대 통합(All-in-One) 4대 물리적 장벽, 수학적 모델, 제품군별 Go/No-Go 판정 및 3단계 R&D 로드맵
- [docs/hybrid-htv-proposal-and-patents.md](./docs/hybrid-htv-proposal-and-patents.md) — **HYBRID-HTV(Handler + 6-Side AVI 2-in-1)** 상세 기획서, 5대 핵심 특허 청구항 전략 및 3년 CapEx/OpEx ROI 재무 모델

## 로컬 실행 방법 (100% 오프라인 · Zero-Build)
- Windows 탐색기에서 `start.bat` 더블 클릭 (기본 포트 `5890`, 사용 중일 경우 `5891..5899` 자동 전환)
- 또는 PowerShell에서:
  ```powershell
  .\serve.ps1
  ```
- Vite 개발 서버를 사용할 경우:
  ```bash
  npm install
  npm run dev
  ```

## 단축키
- `1`~`6`: 설비/모드 전환 (`DM1600CH` · `DM1900N` · `iPIS-SQ340HX` · `3공정 라인` · `3공정 통합 3D` · `HYBRID-HTV`)
- `Space`: 재생 / 일시정지
- `V`: 뷰 모드 순환 (`외관` · `내부 투시` · `분해도`)
- `R`: 카메라 리셋
- `Esc`: 열린 모달 닫기
