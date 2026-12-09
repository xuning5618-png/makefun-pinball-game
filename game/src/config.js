// 灯笼巷弹珠 · 桌台与物理常量
// 逻辑坐标：宽 640，高 960，y 向下。所有长度单位为像素，时间单位为秒。

export const W = 640;
export const H = 960;

export const PHYS = {
  gravity: 1500,          // 重力加速度 px/s^2
  ballRadius: 9,
  restitutionWall: 0.32,  // 墙面反弹
  restitutionBumper: 1.05,// 灯笼弹珠的弹出（略大于 1 才有“弹”的感觉）
  airDrag: 0.12,          // 每秒速度衰减比例
  maxSpeed: 2400,
  flipperLength: 72,
  flipperRest: 0.52,      // 挡板静止角（弧度，相对水平向下偏）
  flipperActive: -0.62,   // 挡板抬起角
  flipperSpeed: 26,       // 挡板角速度 rad/s
  flipperBoost: 1150,     // 挡板击球时沿法向附加的速度
  nudgeImpulse: 190,      // 轻推冲量
  nudgeCooldown: 0.9,     // 轻推冷却（秒）
  plungerMaxPower: 1650,  // 弹射最大初速
  plungerChargeRate: 1.6, // 蓄力速度（每秒充满 1.6 次往返感，实际用正弦摆动）
  ballSaveSeconds: 12,    // 每颗球开局的救球时间
  stuckSeconds: 4,        // 球速过低持续这么久视为卡住
};

export const SCORE = {
  bumper: 100,
  slingshot: 50,
  rollover: 250,
  laneComplete: 1000,
  spinner: 10,
  dropTarget: 150,
  dropBank: 1000,
  ramp: 500,
  rampCombo: 250,   // 连续上桥的额外奖励（每次 +250 递增，上限 3 次）
  skillShot: 1000,
  orbit: 150,       // 完整绕一圈
  festivalBonus: 2000,
};

export const COLORS = {
  felt: '#14102e',
  feltEdge: '#241a4e',
  rail: '#8f7bd8',
  railGlow: '#b7a5ff',
  gold: '#ffc44d',
  red: '#ff4d5e',
  jade: '#3ddc97',
  ink: '#f5ead2',
  dim: '#9b8fc4',
  ball: '#ffe9a8',
};

// 三颗球 / 每局
export const BALLS_PER_GAME = 3;
// 倍率上限
export const MAX_MULT = 5;
