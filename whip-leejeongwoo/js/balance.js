/* 이정우 문명 타이쿤 — 모든 수치의 원본. 의도와 기준은 docs/design/balance.md */
export const BAL = {
  max: 1e300,                                   // 이 이상 커지지 않게 막는다
  start: 0,

  /* 이정우 한 명의 초당 생산량 = base × genGrowth^gen × 등급 × 색 × 크기 × 레벨 */
  worker: {
    base: 1, genGrowth: 6,
    grade: [1, 1.8, 3.2, 6, 12],
    color: { none: 1, gold: 2, diamond: 4, rainbow: 8 },
    size: [1, 2, 4, 10, 30],
    perLv: 0.15, lvCostSec: 35, lvCostGrowth: 1.32,
    match: 2,                                   // 직업이 맞을 때
    releaseSec: 8,                              // 집에 보낼 때 받는 생산 시간
  },
  bag: 60,

  /* 낚아채기 */
  gradeByZone: [[80, 18, 2, 0, 0], [55, 35, 9, 1, 0], [30, 42, 22, 5.5, 0.5], [12, 35, 35, 15, 3], [5, 20, 38, 27, 10]],
  zoneFrom: [0, 11, 22, 38, 60], fieldEnd: 100,
  colorChance: { gold: 0.05, diamond: 0.012, rainbow: 0.002 },
  sizeChance: [0, 0.10, 0.04, 0.009, 0.001],
  spawnGen: { now: 0.7, prev: 0.22 },           // 나머지는 더 옛날
  throwMin: 0.3, catchRadius: 3.4, gaugeTime: 1.15,

  /* 시대 발전 비용: 앞쪽은 표, 은하 단계는 배율로 이어 간다 */
  eraCost: [2.2e4, 4e6, 4.5e8, 7e9, 3e11, 4.4e12, 5.2e13, 7e14], galaxyCostGrowth: 8,

  /* 도시: 터와 확장, 건설. frac은 그 시대 발전 비용에 대한 비율 */
  city: {
    lots: 16, start: 2, maxExt: 7, extFrac: 0.04, outerFrac: 0.15, outerBonus: 0.05,
    buildFirst: 40, buildFrac: 0.02, copyMul: 3, copies: 3, refund: 0.5, stages: [0, 10, 25, 50],
  },
  wp: {
    perLv: 0.2, seats: 3,
    lvBase: 25, lvGrowth: 1.5, seatBase: 120, seatGrowth: 5, eraMul: 25,   // eraMul^해금 시대
    baseMul: { mine: 1.4 }, slackW: { mine: 1.8 },
  },
  /* 고유 효과 = 힘(q) × per, cap까지. q는 배치한 이정우 등급과 건물 레벨에서 나온다 */
  fxGrade: [0.6, 0.8, 1, 1.3, 1.7], fxLvHalf: 10,
  fx: {
    farm: { per: 0.2, cap: 0.5 }, workshop: { per: 0.07, cap: 0.2 }, fishing: { per: 4, cap: 10, every: 45 }, plaza: { per: 0.2, cap: 0.5 },
    lab: { per: 0.08, cap: 0.2 }, stage: { per: 1, cap: 3 }, observatory: { per: 0.35, cap: 1 },
  },

  /* 도시락(개). 분당 생산 = 회관 + 자리마다 per × 등급 × 직업 × 건물 레벨, 농장과 낚시터는 합쳐서 max까지 */
  lunch: { start: 10, hall: 1, per: 0.5, max: 6, from: ['farm', 'fishing'], cap: 30, capPer: 10 },
  /* 새참: mul배로 sec초, 이어서 max초까지. 일하는 이정우 per명마다 도시락 1개 */
  meal: { mul: 1.5, sec: 120, max: 600, per: 4, min: 3 },
  feed: { base: 3, growth: 1.2 },               // 도시락을 먹여 레벨 올리기

  /* 힘: 채찍 길이의 몇 %를 쓰는지. n번째 강화는 floor(n / 2)번째 시대 비용의 frac */
  might: { base: 0.4, per: 0.04, max: 15, frac: [0.03, 0.08] },

  slack: {
    out: 0.25, every: [4, 7], self: [25, 40], maxBase: 1, perWorkers: 6, max: 4,
    hitSec: 1.6, comboStep: 0.1, comboMax: 10, comboTime: 9, sulk: 5, sulkOut: 0.4, boost: 5, boostMul: 1.5,
  },
  overseer: { max: 10, from: 22, per: 1.7, bonus: 0.25, cost: 3000, growth: 12 },

  /* 채찍: 길이 = len × lenGrowth^순서 × (1 + perLv × 강화) */
  whip: {
    len: 12, lenGrowth: 1.25, perLv: 0.035, bonus: 0.15, bonusPerLv: 0.03, max: 10,
    price: [0, 1200, 2.5e5, 3e7, 4e8, 1.2e10, 4e10, 3e11, 3.5e12, 5e13],
    upBase: 30, upFrac: 0.1, upGrowth: 1.42,
    might: 0.1, free: 0.2, bounce: 0.25, bronze: 0.25, sulk: 0.3, boost: 0.5, color: 0.5, size: 0.5, twin: 0.08,   // ×(1, 1.5, 2) 강화 단계
  },
  dex: 0.01,
  offline: { rate: 0.6, capSec: 8 * 3600, min: 30 },
};
