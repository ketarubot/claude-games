'use strict';
/* 운영체제 타이쿤 — 밸런스 숫자 모음 (한곳에서 조정)
   data.js·sim.js·battle.js·goals.js 의 가격·효과·보상·확률 계수는 모두 여기서 읽는다.
   - 가격: up[id].cost = [기본가, 증가율] → round(기본가 × 증가율^레벨) × econ.costMult
   - 이론 전투력: theory.per[id] = 레벨당 가산
   값을 바꾸면 UI 설명(desc)도 자동으로 따라간다. 수식 구조는 sim.js에 있다. */
var OSD = OSD || {};

OSD.BAL = {
  tick: 0.5,                         // 1틱 = 0.5초(게임 시간)

  /* ── 경제 전반 ── */
  econ: {
    costMult: 2.6,                   // 모든 크레딧 가격 배율
    infBase: 1.7,                    // 무한 라인 가격이 OS 버전당 곱해지는 배율
    infFromVer: 2                    // 이 버전부터 무한 라인 가격 상승 시작
  },

  /* ── 업그레이드 가격 [기본가, 증가율] (증가율 1이면 고정가) ── */
  up: {
    cores: { cost: [120, 2.1] },    clock: { cost: [70, 1.6] },     ram: { cost: [60, 1.55] },     cache: { cost: [90, 1.9] },
    sched_sjf: { cost: [150, 1] },  sched_rr: { cost: [400, 1] },   sched_prio: { cost: [900, 1] }, sched_mlfq: { cost: [2200, 1] },
    vmem: { cost: [250, 1] },       paging: { cost: [900, 1] },     lru: { cost: [700, 1] },
    av: { cost: [150, 1.8] },       wall: { cost: [130, 1.8] },     sand: { cost: [600, 1] },      backup: { cost: [900, 1] },
    detect: { cost: [1200, 1] },    heap: { cost: [800, 1] },
    sync_lib: { cost: [500, 1] },   dl_avoid: { cost: [1100, 1] }, ipc_bus: { cost: [700, 1] },
    net: { cost: [80, 1.5] },       daemon: { cost: [300, 1.8] },   ptable: { cost: [500, 1.8] },
    smt: { cost: [1500, 2.2] },
    batch: { cost: [3500, 1.5] },
    soar: { cost: [2000, 1.9] },
    fs_fat: { cost: [1800, 1] },    disk: { cost: [900, 1.5] },     fs_inode: { cost: [5000, 1] }, defrag: { cost: [3500, 1.6] }, journal: { cost: [6500, 1] }, snapshot: { cost: [14000, 1] },
    oc2: { cost: [12000, 1.32] },
    numa: { cost: [5000, 1.38] },   cooling: { cost: [4000, 1.32] }, gpu: { cost: [3000, 1.7] },    nvme: { cost: [1500, 2] },
    kopt: { cost: [3000, 1.08] },   coin: { cost: [3500, 1.08] },   dev: { cost: [4000, 1.08] },    sec_inf: { cost: [5000, 1.08] }, quiz_inf: { cost: [2500, 1.08] },
    sched_adv: { cost: [6000, 1] },
    tuning: { tok: [1, 1] }          // 보안 코어 가격 = 기본 + 증가량 × 레벨
  },

  /* ── 하드웨어 효과 ── */
  hw: {
    baseRam: 8, ramPerLv: 4,                   // RAM 칸
    speedClock: 0.08, speedCooling: 0.06, speedOc2: 0.025, speedCache: 0.04,   // 연산 속도 (레벨당)
    csPenBase: 0.5, csPenPerCache: 0.08, csPenMin: 0.1,       // 컨텍스트 스위칭 손실
    swapBase: 0.45, swapLru: 0.7, swapNvme: 0.1, swapMax: 0.95, // 스왑 효율
    smtMul: 0.65,                              // SMT: 같은 코어를 나눠 쓰는 두 스레드 각각의 속도 배율
    gpuMul: 1.25,                              // GPU 레벨당 무거운 작업 속도 배율
    qcapBase: 24, qcapPerLv: 4,                // 대기열 상한
    netPerLv: 0.08, devPerLv: 0.015            // 도착률 배율(레벨당)
  },

  /* ── 스케줄러 고급 설정: 기본값과 허용 범위 [최소, 최대] ── */
  sched: {
    rr: { q: 3, qR: [1, 8] },                                  // 타임 퀀텀(틱)
    prio: { preempt: true, aging: 20, agingR: [5, 60] },       // 선점 여부, 대기 N틱마다 우선순위 +1
    sjf: { preempt: false },                                   // true면 SRTF
    mlfq: {
      layers: 3, layersR: [2, 5],
      q: [1, 2, 4, 8, 8], qR: [1, 8],                          // 층별 타임 퀀텀
      boost: 60, boostR: [20, 200],                            // N틱마다 전원 최상층으로 승격 (0 = 끔)
      agePromote: 0, agePromoteR: [10, 120],                   // 한 번도 못 돌고 N틱 기다리면 한 층 승격 (0 = 끔)
      demote: 'slice',                                         // slice: 퀀텀 소진 즉시 강등 / allot: 층 할당량(퀀텀×allotMul) 누적 시 강등
      allotMul: 3
    }
  },

  /* ── 이론 전투력 ── */
  theory: {
    base: 100, perRamSlot: 40,
    per: {                                      // 레벨당 가산 (보유 1회성 항목은 1레벨 값). cores = 코어 1개당(NUMA·예비 코어 포함)
      cores: 210, cooling: 90, oc2: 40, smt: 40, gpu: 120, daemon: 60, net: 40, ptable: 40, nvme: 60,
      cache: 150, clock: 90, av: 110, wall: 100, vmem: 120, paging: 220, lru: 100, sand: 150,
      backup: 150, detect: 130, heap: 100, sync_lib: 90, dl_avoid: 90, ipc_bus: 90
    },
    sched: { fcfs: 60, sjf: 160, rr: 200, prio: 240, mlfq: 400 },   // 스케줄러별 가산
    mul: { tuning: 0.04, kopt: 0.012, sec_inf: 0.008, legacy: 0.08, ach: 0.003 }  // 곱셈 보너스(레벨/개당)
  },
  powerBase: 0.5,                               // 전투력 = 이론 × (powerBase + 효율)
  effW: { thr: 0.2, resp: 0.25, mem: 0.15, stab: 0.15, sec: 0.1, util: 0.15 },  // 효율 지표 가중치

  /* ── 프로세스 도착·보상 ── */
  arrival: {
    base: 0.10, perVer: 0.02, repCap: 0.16, repDiv: 1500,   // 틱당 기본 도착률
    perCore: 0.3, perThread: 0.05,                           // 코어 1개 추가당 +30%, SMT 스레드 1개당 +10%
    backoffTop: 1.3, backoffMin: 0.2,                       // 대기열이 길면 요청 감소
    oldWeight: 0.6                                          // 해금 후 버전 1단계마다 낮은 단계 프로세스 가중치
  },
  proc: { cpuVarLo: 0.75, cpuVarSpan: 0.5, dlPad: 14, lateReward: 0.5 },
  reward: {                                    // 보상 배율 = 1 + cap × (1 − e^(−x/soft)),  x = 아래 보너스의 합
    cap: 2, soft: 1.5,
    batchPerLv: 0.05,                          // 일괄 정산: 프로세스 완료 보상 레벨당 +5% (체감 함수 밖, 곱셈)
    kopt: 0.012, coin: 0.015, ach: 0.01, legacy: 0.2, repCap: 0.3, repDiv: 1200
  },
  /* ── 파일 시스템(저장공간): 「FAT 파일 시스템」을 사기 전에는 디스크가 무제한이라 기존과 완전히 같다 ── */
  fs: {
    baseDisk: 24, diskPerLv: 8,            // 디스크 용량(칸) = 기본 + 증설 레벨 × 8
    fragFat: 0.0035, fragInode: 0.0013,      // 프로세스가 끝날 때 반환하는 칸당 조각화 증가
    penFat: 0.35, penInode: 0.15,           // 조각화 100%일 때 디스크 작업 속도 감소율
    defragRate: 0.0006, manualDefrag: 0.5, manualCd: 240,   // 자동(틱·레벨당) / 수동 조각 모음(감소량, 쿨다운 틱)
    rewardMul: 1.3,                        // 디스크를 쓰는 작업의 보상 배율 (파일 시스템 도입의 이득)
    outageVer: 2, outageP: 1 / 2400, outageLose: 0.3, outageFrag: 0.15   // 정전: 저널링 없으면 진행도 30% 손실
  },
  daemon: { perCore: 0.1, perVer: 0.25 },       // 유휴 코어 수익

  /* ── 평판 ── */
  rep: { ontime: 1, late: 1, expired: 1, drop: 1, battleWin: 5, battleLoss: 3 },

  /* ── 사고(퀴즈) ── */
  quiz: {
    rewardBase: 40, rewardPerVer: 30, infPerLv: 0.04,
    ttl: 120, cdMin: 180, cdSpan: 140,         // 제한 시간(틱), 다음 사고까지 대기
    lossRate: 0.1, lossBase: 100, lossPerVer: 50, stabWrong: 1.5,
    timeoutRate: 0.05, timeoutBase: 60, timeoutPerVer: 30,
    autoHalf: 0.5, autoPerLv: 0.15, recent: 8,
    comboStep: 0.1, comboCap: 3
  },

  /* ── OS 버전 ── */
  verPow: [0, 1800, 4000, 8000, 12500, 18000, 25000],   // 정의된 7단계 전투력 문턱
  ver: { procBase: 25000, growth: 1.45, bossFirst: 9, bossEvery: 4 },   // 이후 절차 생성
  genProc: { cpu: 300, growth: 1.25, rewardPerCpu: 3.9, mem: 16, memStep: 2, memMax: 40, slack: 3.2 },
  genBoss: { rec: 9000, recGrowth: 1.6, hp: 3500, hpGrowth: 1.7, atk: 18, atkStep: 3, cr: 5000, crGrowth: 1.7, tok: 8, tokStep: 4 },

  /* ── 커널 재설치 ── */
  reinstall: { req: 25000, reqGrowth: 1.4, gainMul: 1.5, gainDiv: 5000, gainExp: 1.5, startCredits: 60, lgCash: 300 },

  /* ── 레거시(영구) 업그레이드 가격: base × growth^레벨 (올림) 또는 base + step × 레벨 ── */
  legacy: {
    lg_income: { geo: [2, 1.3] },  lg_power: { geo: [2, 1.35] }, lg_arrive: { lin: [3, 2] }, lg_cash: { lin: [1, 1] },
    lg_core: { geo: [6, 2] },      lg_ram: { lin: [3, 2] },      lg_autoq: { lin: [6, 4] },   lg_autosk: { lin: [12, 0] },
    lg_head: { geo: [10, 2] },
    lg_speed: { lin: [60, 540] }                       // Lv1 ×2 = 60 LP, Lv2 ×4 = 600 LP (첫 재설치 보상은 약 15 LP)
  },
  legacyFx: { speeds: [1, 2, 4], income: 0.2, power: 0.08, arrive: 0.05, cash: 300, ram: 4, autoq: 0.15 },

  /* ── 전투 ── */
  battle: {
    resultShow: 20, firstSpawn: 120, bossPick: 0.6, recMargin: 1.1, cdWin: [250, 200], cdLoss: [320, 200],   // [최소, 변동폭] 틱
    threatPerLv: 0.06, atkScalePow: 0.25, bossThreatMul: 0.4,   // 보스는 위협 레벨 영향 40%만 받음 (버전 관문이 막히지 않게)
    verScale: 0.2, verScaleFrom: 2,        // 적 강도 = (1 + 0.1×위협) × (1 + 0.2×(버전−2))
    crPerThreat: 0.10, tokPerFiveThreat: 5, lossThreat: 3, lossCr: 0.10, lossStab: 1,
    secInfCr: 0.02,
    combat: {                                  // 전투 공식 계수
      cd: { scan: 20, wall: 30, sand: 40, backup: 60 },          // 스킬 쿨다운(틱)
      cdPerSoar: 0.08, cdMin: 0.5,                                // 보안 자동화: 레벨당 쿨다운 -8% (최대 5레벨), 기본의 50% 아래로는 안 내려감
      dmgPowDiv: 1000, dmgPowExp: 0.7, powFloor: 200,            // 아군 피해 = (전투력/1000)^0.7
      scanDmg: 30, scanPerAv: 0.3, scanHiddenMul: 0.15, scanDrag: 10,
      autoDmg: 1.1, autoPerAv: 0.1, autoHiddenMul: 0.1, autoDisguiseMul: 0.3,
      wallBuf: 12, sandBuf: 16, backupHeal: 0.35,
      atkMul: 0.25, atkRecDiv: 1000,                             // 적 피해 = atk × 0.25 × √(권장/1000)
      wallPerLv: 0.08, wallPerLvZeroday: 0.04, wallBufMul: 0.4, wallBufMulZeroday: 0.7, sandMul: 0.5, heapMul: 0.75,
      replicateStep: 0.006, replicateCap: 0.4, ramdrainEvery: 20, ramdrainCap: 3,
      stealEvery: 2, stealRate: 0.003, minionEvery: 20, minionStep: 0.1,
      encryptTimer: 90, encryptLoss: 0.3, encryptLossBackup: 0.08,
      wipeEvery: 20, wipeCap: 6, lockFrac: 0.3, snapCdMul: 0.6,     // 와이퍼: 20틱마다 디스크 1칸 파괴(최대 6) / 랜섬: 디스크 30% 잠김 / 스냅샷: 백업 스킬 쿨타임 ×0.6
      autoSkillIntegBelow: 0.5, baseIntegPow: 0.05, baseInteg: 100
    }
  },

  /* ── 계약·시장 이벤트 ── */
  goals: {
    firstOffer: 60, offerExpire: 1500, cdDone: 480, cdAbandon: 120, cdExpire: 240,
    rewardCps: 60, minCps: 20, tokPerVer: 4,
    marketFirst: 600, marketDur: 600, marketGapMin: 900, marketGapSpan: 600,
    cleanQ: 6, cleanTicks: 240,
    kinds: {                                   // 계약 종류: 목표 = base + perVer × 버전, 보상 배율 mult
      done:   { base: 10, perVer: 4, mult: 1.0 },
      type:   { base: 4, verDiv: 2, mult: 1.2 },
      streak: { base: 8, perVer: 3, mult: 1.5 },
      kills:  { base: 1, verDiv: 3, mult: 1.3 },
      quiz:   { base: 2, mult: 1.0 },
      clean:  { mult: 1.1 }
    }
  },
  market: { ai: 1.6, traffic: 1.4, attack: 1.6, sale: 0.85, quiz: 2, attackSpawnSpeed: 2 }
};
