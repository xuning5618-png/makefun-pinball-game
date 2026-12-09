// 灯笼巷弹珠 · 物理：圆球、线段墙、圆形灯笼、旋转挡板
// 固定子步进（120Hz），每帧把位移拆成小步，避免高速球穿墙。

import { PHYS } from './config.js';

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function len(x, y) { return Math.hypot(x, y); }

/** 球：位置、速度、半径。 */
export class Ball {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.r = PHYS.ballRadius;
    this.spin = 0;          // 视觉自转角
    this.trail = [];        // 拖影轨迹（存最近位置）
  }
  speed() { return len(this.vx, this.vy); }
}

/**
 * 线段墙：a->b。oneWay 为 true 时只挡从法线正方向撞来的球
 * （用来做单向门：球只能从一个方向通过）。
 */
export class Segment {
  constructor(ax, ay, bx, by, rest = PHYS.restitutionWall, oneWay = false) {
    this.ax = ax; this.ay = ay; this.bx = bx; this.by = by;
    this.rest = rest; this.oneWay = oneWay;
    const dx = bx - ax, dy = by - ay;
    const l = Math.hypot(dx, dy) || 1;
    this.nx = -dy / l; this.ny = dx / l; // 左法线
    this.len = l;
  }
}

/** 圆形弹点（灯笼）：被撞时把球沿法向弹开并加速。 */
export class Bumper {
  constructor(x, y, r, kind = 'lantern') {
    this.x = x; this.y = y; this.r = r; this.kind = kind;
    this.flash = 0; // 受击闪光 0..1
    this.hits = 0;
  }
}

/** 挡板：绕 pivot 旋转的线段。angle 以“向右水平”为 0，顺时针为正（y 向下）。 */
export class Flipper {
  constructor(px, py, side) {
    this.px = px; this.py = py;
    this.side = side; // 'L' 左挡板（向右下方伸），'R' 右挡板
    this.len = PHYS.flipperLength;
    this.angle = side === 'L' ? PHYS.flipperRest : Math.PI - PHYS.flipperRest;
    this.target = this.angle;
    this.angVel = 0;
    this.pressed = false;
  }
  restAngle() { return this.side === 'L' ? PHYS.flipperRest : Math.PI - PHYS.flipperRest; }
  activeAngle() { return this.side === 'L' ? PHYS.flipperActive : Math.PI - PHYS.flipperActive; }
  tip() {
    return { x: this.px + Math.cos(this.angle) * this.len, y: this.py + Math.sin(this.angle) * this.len };
  }
  /** 朝目标角转动，返回本步角速度。 */
  update(dt) {
    this.target = this.pressed ? this.activeAngle() : this.restAngle();
    const prev = this.angle;
    const diff = this.target - this.angle;
    const step = PHYS.flipperSpeed * dt;
    if (Math.abs(diff) <= step) this.angle = this.target;
    else this.angle += Math.sign(diff) * step;
    this.angVel = (this.angle - prev) / Math.max(dt, 1e-6);
  }
  /** 挡板上离 pivot 距离 s 处的点速度（由角速度产生）。 */
  pointVelocity(s) {
    const w = this.angVel;
    return { x: -Math.sin(this.angle) * w * s, y: Math.cos(this.angle) * w * s };
  }
}

// ---- 碰撞 ----

/** 球与线段：返回是否撞上。撞上时把球推出并反射速度。 */
export function collideSegment(ball, seg) {
  const dx = seg.bx - seg.ax, dy = seg.by - seg.ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - seg.ax) * dx + (ball.y - seg.ay) * dy) / l2;
  t = clamp(t, 0, 1);
  const cx = seg.ax + dx * t, cy = seg.ay + dy * t;
  let nx = ball.x - cx, ny = ball.y - cy;
  let d = Math.hypot(nx, ny);
  if (d >= ball.r) return false;
  if (d < 1e-6) { nx = seg.nx; ny = seg.ny; d = 1; }
  else { nx /= d; ny /= d; }
  // 单向墙：只挡法线反方向来的球
  if (seg.oneWay) {
    const vn = ball.vx * seg.nx + ball.vy * seg.ny;
    if (vn > 0) return false;
  }
  ball.x = cx + nx * ball.r;
  ball.y = cy + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + seg.rest) * vn * nx;
    ball.vy -= (1 + seg.rest) * vn * ny;
  }
  return true;
}

/** 球与圆：返回是否撞上。hit=true 时按灯笼规则弹开并返回撞击强度。 */
export function collideCircle(ball, cx, cy, r, rest) {
  let nx = ball.x - cx, ny = ball.y - cy;
  let d = Math.hypot(nx, ny);
  const minD = ball.r + r;
  if (d >= minD) return 0;
  if (d < 1e-6) { nx = 0; ny = -1; d = 1; } else { nx /= d; ny /= d; }
  ball.x = cx + nx * minD;
  ball.y = cy + ny * minD;
  const vn = ball.vx * nx + ball.vy * ny;
  const strength = Math.max(0, -vn);
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
  }
  return strength;
}

/**
 * 球与挡板：把挡板当作线段，接触点的速度包含挡板旋转。
 * 抬起瞬间击球会获得额外冲量，手感就靠这一项。
 */
export function collideFlipper(ball, fl) {
  const tip = fl.tip();
  const dx = tip.x - fl.px, dy = tip.y - fl.py;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - fl.px) * dx + (ball.y - fl.py) * dy) / l2;
  t = clamp(t, 0, 1);
  const cx = fl.px + dx * t, cy = fl.py + dy * t;
  let nx = ball.x - cx, ny = ball.y - cy;
  let d = Math.hypot(nx, ny);
  if (d >= ball.r) return 0;
  if (d < 1e-6) { nx = 0; ny = -1; d = 1; } else { nx /= d; ny /= d; }
  ball.x = cx + nx * ball.r;
  ball.y = cy + ny * ball.r;
  // 接触点速度 = 挡板旋转速度
  const pv = fl.pointVelocity(t * fl.len);
  const rvx = ball.vx - pv.x, rvy = ball.vy - pv.y;
  const vn = rvx * nx + rvy * ny;
  let kick = 0;
  if (vn < 0) {
    const rest = 0.25;
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
    // 挡板向上挥时，沿法向再给一把力，球才会被“抽”上去
    if (fl.pressed && Math.abs(fl.angVel) > 4) {
      const boost = PHYS.flipperBoost * clamp(Math.abs(fl.angVel) / PHYS.flipperSpeed, 0.25, 1);
      ball.vx += nx * boost * 0.35;
      ball.vy += ny * boost;
      kick = boost;
    }
  }
  return kick;
}

/** 一步物理：重力、阻力、限速、积分。 */
export function integrate(ball, dt) {
  ball.vy += PHYS.gravity * dt;
  const drag = Math.max(0, 1 - PHYS.airDrag * dt);
  ball.vx *= drag; ball.vy *= drag;
  const s = ball.speed();
  if (s > PHYS.maxSpeed) { ball.vx *= PHYS.maxSpeed / s; ball.vy *= PHYS.maxSpeed / s; }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += (ball.vx * 0.02 + 3) * dt;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}
