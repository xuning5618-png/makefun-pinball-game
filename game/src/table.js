// 灯笼巷弹珠 · 桌台几何：墙、灯笼、弹弓、巷道、靶子、彩虹桥、转轮
// 坐标系：x 0..640，y 0..960（y 向下）。顶部是半圆拱，右侧是弹射道。
// 注意：y 向下时角度 3π/2 才是正上方；弧线一律按 a0 -> a1 线性插值。

import { Segment, Bumper } from './physics.js';
import { W, H } from './config.js';

/** 把一段圆弧离散成线段墙。cx,cy 圆心，r 半径，a0->a1 弧度角，n 段数。 */
export function arcSegments(cx, cy, r, a0, a1, n, rest) {
  const segs = [];
  for (let i = 0; i < n; i++) {
    const t0 = a0 + (a1 - a0) * (i / n);
    const t1 = a0 + (a1 - a0) * ((i + 1) / n);
    segs.push(new Segment(
      cx + Math.cos(t0) * r, cy + Math.sin(t0) * r,
      cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, rest));
  }
  return segs;
}

/** 桌台：所有静态元素一次建成，供 main.js 与 render.js 共用。 */
export function buildTable() {
  const walls = [];
  const add = (...s) => walls.push(...s);

  // ---- 外框 ----
  // 顶部半圆拱：圆心 (320, 330)，半径 320。左拱从左墙顶 (0,330) 扫过正上方到
  // 顶点 (320,10)，再扫到右墙顶 (640,330)。
  add(...arcSegments(320, 330, 320, Math.PI, Math.PI * 1.5, 22));
  add(...arcSegments(320, 330, 320, Math.PI * 1.5, Math.PI * 2, 22));
  // 左右直墙：右墙一直落到弹簧座（弹射道是竖井，右侧必须封到底）
  add(new Segment(0, 330, 0, 850));
  add(new Segment(640, 330, 640, 900));
  // 底部导轨：向挡板根部下倾，把球送到挡板上；
  // 导轨末端正好落在挡板根部（与挡板相接），不留能卡住球的鞍部。
  // 右导轨从弹射道分隔墙底端起笔，绝不横穿弹射道（否则落下的球会被托住）。
  add(new Segment(0, 850, 232, 872));
  add(new Segment(592, 856, 408, 872));

  // ---- 弹射道（右侧）----
  // 分隔墙 x=592：从拱顶下方一直到右导轨，顶部留口让球绕进主区
  add(new Segment(592, 318, 592, 856));
  // 弹射道底部是弹簧座（球停在这里等发射）
  add(new Segment(592, 900, 640, 900));

  // ---- 底部巷道分隔 ----
  // 左：外巷墙 + 内巷分隔 + 斜口，把球导向左挡板
  add(new Segment(150, 710, 150, 800));
  add(new Segment(205, 735, 205, 815));
  add(new Segment(205, 815, 232, 852));
  // 右侧对称
  add(new Segment(490, 710, 490, 800));
  add(new Segment(435, 735, 435, 815));
  add(new Segment(435, 815, 408, 852));

  // ---- 弹弓（挡板上方两个三角）----
  // 顶边微微向内倾斜，球不会停在上面；斜击球面负责把球踢回场内
  add(new Segment(150, 692, 236, 700, 0.55));
  add(new Segment(236, 700, 262, 762, 0.55));
  // 右弹弓
  add(new Segment(490, 692, 404, 700, 0.55));
  add(new Segment(404, 700, 378, 762, 0.55));

  // ---- 彩虹桥（右侧高架斜坡）----
  // 圆心 (420,510)，外弧 r=138（角 0.62 -> -2.33），内弧 r=102（角 0.95 -> -2.33）：
  // 桥口在右下 (532,590) 到 (479,593) 之间约 53px 的缺口，球沿右侧上行穿过缺口进桥；
  // 绕过顶部 (420,372)，出口在左上 (325,410)。
  // 外弧最右点 x=558，与弹射道分隔墙 x=592 留出 34px 通道，球不会被夹住。
  const rampOuter = arcSegments(420, 510, 138, 0.62, -2.33, 20, 0.15);
  const rampInner = arcSegments(420, 510, 102, 0.95, -2.33, 20, 0.15);
  add(...rampOuter, ...rampInner);

  return { walls, rampOuter, rampInner };
}

/** 灯笼（圆形弹点）：品字形排列在上半区左部，避开彩虹桥通道。 */
export function buildBumpers() {
  return [
    new Bumper(215, 285, 27),
    new Bumper(340, 245, 27),
    new Bumper(270, 390, 27),
  ];
}

/** 巷道感应圈：顶部三条“灯笼巷”通道，球穿过点亮一盏。 */
export function buildLanes() {
  return [
    { x: 175, y: 190, r: 26, letter: '灯', lit: false },
    { x: 320, y: 150, r: 26, letter: '笼', lit: false },
    { x: 465, y: 190, r: 26, letter: '巷', lit: false },
  ];
}

/** 掉落靶：左侧一排三个，击中落下；全落下有奖励并复位。 */
export function buildDropTargets() {
  return [
    { x: 84, y: 480, w: 14, h: 34, down: false },
    { x: 84, y: 522, w: 14, h: 34, down: false },
    { x: 84, y: 564, w: 14, h: 34, down: false },
  ];
}

/** 转轮：中部一条旋转棒，球蹭过就转并计分。 */
export function buildSpinner() {
  return { x: 320, y: 620, len: 46, angle: 0, angVel: 0, cooldown: 0 };
}

/** 技能射孔：顶部中央小洞，弹射球精准落入得大分。 */
export function buildSkillHole() {
  return { x: 320, y: 96, r: 16, lit: true };
}

/** 弹射起始点与挡板位置。 */
export const PLUNGER = { x: 616, y: 891 };
export const FLIPPERS = {
  left: { px: 232, py: 872 },
  right: { px: 408, py: 872 },
};
// 黑洞（排水口）：两挡板尖之间的缺口区域
export const DRAIN = { y: 952, x0: 292, x1: 348 };
// 绕场一圈检测：球从右侧上、左侧下完整绕过顶部
export const ORBIT = { topY: 120, leftX: 60, rightX: 580 };

export { W, H };
