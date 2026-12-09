// 灯笼巷弹珠 · 主逻辑：状态机、计分、感应器、任务、HUD
// 玩法目标：灯笼 +100 / 巷道点灯升倍率 / 彩虹桥 +500 / 靶子 +150 /
// 技能射 +1000 / 锦鲤巡游双倍分；三颗球，掉进黑洞丢球。

import { W, H, PHYS, SCORE, BALLS_PER_GAME, MAX_MULT } from './config.js';
import { Ball, Flipper, Segment, collideSegment, collideCircle, collideFlipper, integrate, clamp } from './physics.js';
import { buildTable, buildBumpers, buildLanes, buildDropTargets, buildSpinner, buildSkillHole, PLUNGER, FLIPPERS, DRAIN } from './table.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = new Renderer(canvas);
const sound = new SoundBank();

// ---- 任务定义 ----
const MISSIONS = [
  { id: 'lanes', text: '点亮灯笼巷三盏灯', pts: '1000 分' },
  { id: 'bank', text: '击落左侧三个靶子', pts: '1000 分' },
  { id: 'ramp3', text: '一颗球内连上彩虹桥 3 次', pts: '1500 分' },
  { id: 'skill', text: '弹射打出技能射（顶洞 1000）', pts: '1000 分' },
  { id: 'festival', text: '触发一次锦鲤巡游', pts: '双倍分 20 秒' },
];

const game = {
  state: 'title', // title | ready | playing | ballend | gameover
  time: 0,
  score: 0,
  highScore: 0,
  newHigh: false,
  ballsLeft: BALLS_PER_GAME,
  mult: 1,
  ball: new Ball(PLUNGER.x, PLUNGER.y),
  ballSaveLeft: 0,
  ballSaveUsed: false,
  plungerPower: 0,
  plungerCharging: false,
  nudgeCooldown: 0,
  festivalLeft: 0,
  rampCombo: 0,
  rampInChannel: false,
  rampPrevAngle: null,
  orbitCooldown: 0,
  orbitPrevX: null,
  skillCooldown: 0,
  bankTimer: 0,
  missionsDone: {},
  perBall: { lanes: false, bank: false, ramps: 0 },
  particles: [],
  popups: [],
  stuckTimer: 0,
  stateTimer: 0,
  table: buildTable(),
  bumpers: buildBumpers(),
  lanes: buildLanes(),
  targets: buildDropTargets(),
  spinner: buildSpinner(),
  skillHole: buildSkillHole(),
  flipperL: new Flipper(FLIPPERS.left.px, FLIPPERS.left.py, 'L'),
  flipperR: new Flipper(FLIPPERS.right.px, FLIPPERS.right.py, 'R'),
};
game.ball.visible = false;

try { game.highScore = Number(localStorage.getItem('lantern-alley-hiscore') || 0); } catch { game.highScore = 0; }

// ---- 工具 ----
function addScore(base, x, y, label) {
  const pts = base * game.mult * (game.festivalLeft > 0 ? 2 : 1);
  game.score += pts;
  game.popups.push({ x, y, text: `+${pts}`, color: '#ffc44d', life: 1, big: false });
  if (label) game.popups.push({ x, y: y - 22, text: label, color: '#f5ead2', life: 1, big: false });
  return pts;
}
function burst(x, y, color, n = 12, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6, maxLife: 0.6, size: 2 + Math.random() * 3, color });
  }
}
function toast(text, ms = 1800) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}
function missionDone(id, x, y) {
  if (game.missionsDone[id]) return;
  game.missionsDone[id] = true;
  toast(`任务完成：${MISSIONS.find((m) => m.id === id).text}`);
  renderMissions();
}

// ---- HUD ----
function renderMissions() {
  $('missions').innerHTML = MISSIONS.map((m) => `
    <div class="mission ${game.missionsDone[m.id] ? 'done' : ''}">
      <span class="tick">✓</span><span>${m.text}</span><span class="pts">${m.pts}</span>
    </div>`).join('');
}
function renderHud() {
  $('score').textContent = game.score.toLocaleString('en-US');
  $('hi').textContent = `最高分 ${Math.max(game.highScore, game.score).toLocaleString('en-US')}`;
  $('mult').textContent = `×${game.mult}${game.festivalLeft > 0 ? ' · 双倍' : ''}`;
  const balls = $('balls');
  if (balls.childElementCount !== BALLS_PER_GAME) {
    balls.innerHTML = Array.from({ length: BALLS_PER_GAME }, () => '<div class="ball-dot"></div>').join('');
  }
  [...balls.children].forEach((d, i) => d.classList.toggle('spent', i >= game.ballsLeft));
  document.querySelectorAll('.lane-letter').forEach((el) => {
    el.classList.toggle('lit', !!game.lanes[Number(el.dataset.lane)].lit);
  });
}
renderMissions();
renderHud();

// ---- 流程 ----
function resetBallToPlunger() {
  const b = game.ball;
  b.x = PLUNGER.x; b.y = PLUNGER.y; b.vx = 0; b.vy = 0; b.trail.length = 0;
  b.visible = true;
  game.plungerPower = 0;
  game.plungerCharging = false;
  game.ballSaveLeft = PHYS.ballSaveSeconds;
  game.ballSaveUsed = false;
  game.perBall = { lanes: false, bank: false, ramps: 0 };
  game.rampCombo = 0;
  game.rampInChannel = false;
  game.rampPrevAngle = null;
  game.stuckTimer = 0;
  for (const l of game.lanes) l.lit = false;
  for (const t of game.targets) t.down = false;
  game.skillHole.lit = true;
}

function startGame() {
  sound.ensure();
  game.score = 0;
  game.mult = 1;
  game.ballsLeft = BALLS_PER_GAME;
  game.newHigh = false;
  game.festivalLeft = 0;
  game.missionsDone = {};
  renderMissions();
  resetBallToPlunger();
  game.state = 'ready';
  toast('第 1 颗球 · 按住空格蓄力');
}

function launchBall() {
  const b = game.ball;
  const power = 0.35 + 0.65 * game.plungerPower; // 轻按也有基本力度
  b.vy = -PHYS.plungerMaxPower * power;
  b.vx = 0;
  game.state = 'playing';
  sound.launch();
  game.plungerPower = 0;
  game.plungerCharging = false;
}

function loseBall(saved) {
  const b = game.ball;
  if (saved) {
    toast('救球！球送回弹射器');
    sound.rollover();
    resetBallToPlunger();
    game.state = 'ready';
    return;
  }
  sound.drain();
  game.ballsLeft -= 1;
  renderHud();
  if (game.ballsLeft <= 0) {
    game.state = 'gameover';
    game.stateTimer = 0;
    if (game.score > game.highScore) {
      game.highScore = game.score;
      game.newHigh = true;
      try { localStorage.setItem('lantern-alley-hiscore', String(game.highScore)); } catch { /* ignore */ }
    }
    sound.gameOver();
  } else {
    game.state = 'ballend';
    game.stateTimer = 0;
    b.visible = false;
  }
}

function startFestival() {
  if (game.festivalLeft > 0) return;
  game.festivalLeft = 20;
  game.score += SCORE.festivalBonus;
  toast('🐟 锦鲤巡游！20 秒双倍分');
  sound.festival();
  missionDone('festival', 320, 300);
  burst(320, 300, '#3ddc97', 30, 340);
}

// ---- 碰撞与感应 ----
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = clamp(t, 0, 1);
  const cx = ax + dx * t, cy = ay + dy * t;
  return { d: Math.hypot(px - cx, py - cy), nx: (px - cx) || 0, ny: (py - cy) || 0, cx, cy };
}

function stepPhysics(dt) {
  const b = game.ball;
  const sub = 1 / 120;
  let remain = dt;
  while (remain > 0) {
    const h = Math.min(sub, remain);
    remain -= h;
    game.flipperL.update(h);
    game.flipperR.update(h);
    integrate(b, h);
    // 墙
    for (let pass = 0; pass < 2; pass++) {
      for (const w of game.table.walls) collideSegment(b, w);
    }
    // 灯笼
    for (const bum of game.bumpers) {
      const hit = collideCircle(b, bum.x, bum.y, bum.r, PHYS.restitutionBumper);
      if (hit > 60) {
        bum.flash = 1;
        bum.hits += 1;
        addScore(SCORE.bumper, bum.x, bum.y - bum.r - 8);
        burst(bum.x, bum.y, '#ff4d5e', 10, 220);
        sound.bumper();
        renderer.shake = Math.max(renderer.shake, 3);
      }
    }
    // 挡板
    for (const fl of [game.flipperL, game.flipperR]) {
      const kick = collideFlipper(b, fl);
      if (kick > 0) { sound.flipper(); renderer.shake = Math.max(renderer.shake, 1.5); }
    }
    // 掉落靶（右侧面）
    for (const t of game.targets) {
      if (t.down) continue;
      const seg = new Segment(t.x + t.w, t.y, t.x + t.w, t.y + t.h, 0.4);
      if (collideSegment(b, seg)) {
        t.down = true;
        addScore(SCORE.dropTarget, t.x + 30, t.y);
        burst(t.x + t.w, t.y + t.h / 2, '#3ddc97', 10, 200);
        sound.target();
        if (game.targets.every((x) => x.down)) {
          addScore(SCORE.dropBank, 160, 520, '三靶全落！');
          game.perBall.bank = true;
          missionDone('bank', 160, 520);
          sound.bank();
          game.bankTimer = 1.0; // 1 秒后复位
          checkFestival();
        }
      }
    }
    // 转轮（当前角度的线段）
    const sp = game.spinner;
    const hx = Math.cos(sp.angle) * sp.len / 2, hy = Math.sin(sp.angle) * sp.len / 2;
    const spSeg = new Segment(sp.x - hx, sp.y - hy, sp.x + hx, sp.y + hy, 0.3);
    if (sp.cooldown <= 0 && collideSegment(b, spSeg)) {
      sp.angVel += (b.vx * 0.002 + 2) * (Math.random() > 0.5 ? 1 : -1);
      sp.cooldown = 0.2;
      addScore(SCORE.spinner, sp.x, sp.y - 30);
      sound.spinner();
    }
    // 弹弓斜面：额外一脚
    checkSling(b, 236, 700, 262, 762, -1);
    checkSling(b, 404, 700, 378, 762, 1);
  }
}

function checkSling(b, ax, ay, bx, by, dir) {
  const key = dir < 0 ? 'slingL' : 'slingR';
  game._slingCd = game._slingCd || {};
  if ((game._slingCd[key] || 0) > 0) return;
  const { d } = distToSegment(b.x, b.y, ax, ay, bx, by);
  if (d < b.r + 2) {
    // 沿斜面法向（朝上、朝内）踢一脚
    b.vx += dir * 320;
    b.vy -= 420;
    game._slingCd[key] = 0.18;
    addScore(SCORE.slingshot, (ax + bx) / 2, ay - 14);
    burst((ax + bx) / 2, (ay + by) / 2, '#b7a5ff', 8, 180);
    sound.sling();
    renderer.shake = Math.max(renderer.shake, 2);
  }
}

function checkSensors(dt) {
  const b = game.ball;
  if (game.state !== 'playing' || !b.visible) return;

  // 巷道感应圈
  for (const lane of game.lanes) {
    if (lane.lit) continue;
    if (Math.hypot(b.x - lane.x, b.y - lane.y) < lane.r + b.r * 0.5) {
      lane.lit = true;
      addScore(SCORE.rollover, lane.x, lane.y - 30, lane.letter);
      sound.rollover();
      burst(lane.x, lane.y, '#ff4d5e', 10, 200);
      if (game.lanes.every((l) => l.lit)) {
        game.mult = Math.min(MAX_MULT, game.mult + 1);
        addScore(SCORE.laneComplete, 320, 220, `三灯全亮！倍率 ×${game.mult}`);
        sound.laneComplete();
        game.perBall.lanes = true;
        missionDone('lanes', 320, 220);
        for (const l of game.lanes) l.lit = false;
        renderHud();
        checkFestival();
      }
      renderHud();
    }
  }

  // 技能射孔：球落入顶洞
  if (game.skillCooldown > 0) game.skillCooldown -= dt;
  const hole = game.skillHole;
  if (hole.lit && game.skillCooldown <= 0 && Math.hypot(b.x - hole.x, b.y - hole.y) < hole.r) {
    hole.lit = false;
    game.skillCooldown = 3;
    addScore(SCORE.skillShot, hole.x, hole.y + 34, '技能射！');
    sound.skill();
    burst(hole.x, hole.y, '#ffc44d', 18, 260);
    missionDone('skill', hole.x, hole.y + 34);
    b.y = hole.y + 44; b.vy = 260; b.vx = (Math.random() - 0.5) * 120;
  }

  // 彩虹桥：球在环形通道内，角度从 0.62 方向向 -2.33 方向穿过中点
  const dx = b.x - 420, dy = b.y - 510;
  const dist = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const inChannel = dist > 94 && dist < 146 && ang < 0.62 && ang > -2.33;
  if (inChannel) {
    // 球沿通道从桥口（角 0.62）向出口（角 -2.33）穿过中点 -1.0 时计一次上桥
    if (game.rampPrevAngle !== null && game.rampPrevAngle > -1.0 && ang <= -1.0) {
      game.rampCombo += 1;
      game.perBall.ramps += 1;
      const bonus = SCORE.ramp + (game.rampCombo - 1) * SCORE.rampCombo;
      addScore(bonus, 420, 340, game.rampCombo > 1 ? `彩虹桥 ×${game.rampCombo}` : '彩虹桥！');
      sound.ramp();
      burst(420, 360, '#3ddc97', 14, 240);
      if (game.rampCombo >= 3) missionDone('ramp3', 420, 340);
    }
    game.rampInChannel = true;
  } else if (game.rampInChannel && dist > 170) {
    game.rampInChannel = false;
  }
  game.rampPrevAngle = inChannel ? ang : null;

  // 绕场一圈：球在顶部从右向左越过中线
  if (game.orbitCooldown > 0) game.orbitCooldown -= dt;
  if (b.y < 130 && game.orbitPrevX !== null && game.orbitPrevX > 320 && b.x <= 320 && game.orbitCooldown <= 0) {
    game.orbitCooldown = 2;
    addScore(SCORE.orbit, 320, 100, '绕场一周！');
  }
  game.orbitPrevX = b.x;

  // 排水：球掉到黑洞
  if (b.y > DRAIN.y && b.x > DRAIN.x0 - 20 && b.x < DRAIN.x1 + 20) {
    if (game.ballSaveLeft > 0 && !game.ballSaveUsed) {
      game.ballSaveUsed = true;
      loseBall(true);
    } else {
      loseBall(false);
    }
    return;
  }
  // 球滚回弹射道：回到待发射状态（不丢球）
  if (b.y > 880 && b.x > 596 && b.speed() < 120) {
    resetBallToPlunger();
    game.state = 'ready';
    toast('球回到弹射器 · 按住空格发射');
    return;
  }
  // 卡住检测：球在同一个小范围里待太久就送回弹射器。
  // 例外：球正停在挡板上（合法的“托球”）或在弹射道里时不算卡住。
  const onFlipper = [game.flipperL, game.flipperR].some((fl) => {
    const tip = fl.tip();
    const d = distToSegment(b.x, b.y, fl.px, fl.py, tip.x, tip.y).d;
    return d < b.r + 2;
  });
  const inLane = b.x > 592;
  if (!onFlipper && !inLane) {
    if (!game._stuckAnchor) game._stuckAnchor = { x: b.x, y: b.y, t: 0 };
    const moved = Math.hypot(b.x - game._stuckAnchor.x, b.y - game._stuckAnchor.y);
    if (moved < 12) {
      game._stuckAnchor.t += dt;
      if (game._stuckAnchor.t > 4) {
        toast('球卡住了，已送回弹射器');
        resetBallToPlunger();
        game.state = 'ready';
      }
    } else {
      game._stuckAnchor = { x: b.x, y: b.y, t: 0 };
    }
  } else {
    game._stuckAnchor = null;
  }
  // 越界兜底
  if (b.x < -30 || b.x > W + 30 || b.y > H + 40) {
    resetBallToPlunger();
    game.state = 'ready';
  }
}

function checkFestival() {
  if (game.perBall.lanes && game.perBall.bank && game.festivalLeft <= 0) startFestival();
}

// ---- 主循环 ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  // 计时器衰减
  for (const bum of game.bumpers) bum.flash = Math.max(0, bum.flash - dt * 3);
  if (game.nudgeCooldown > 0) game.nudgeCooldown -= dt;
  if (game.festivalLeft > 0) game.festivalLeft -= dt;
  if (game.ballSaveLeft > 0 && game.state === 'playing') game.ballSaveLeft -= dt;
  if (game.bankTimer > 0) {
    game.bankTimer -= dt;
    if (game.bankTimer <= 0) for (const t of game.targets) t.down = false;
  }
  for (const k in (game._slingCd || {})) game._slingCd[k] -= dt;
  if (game.spinner.cooldown > 0) game.spinner.cooldown -= dt;
  game.spinner.angle += game.spinner.angVel * dt;
  game.spinner.angVel *= Math.max(0, 1 - 1.5 * dt);

  // 蓄力摆动（正弦往返）
  if (game.plungerCharging && game.state === 'ready') {
    game.plungerPower = 0.5 + 0.5 * Math.sin(game.time * 3.2);
  }

  // 状态推进
  if (game.state === 'playing') {
    stepPhysics(dt);
    checkSensors(dt);
  } else if (game.state === 'ballend') {
    game.stateTimer += dt;
    if (game.stateTimer > 1.2) {
      resetBallToPlunger();
      game.state = 'ready';
      toast(`第 ${BALLS_PER_GAME - game.ballsLeft + 1} 颗球 · 按住空格蓄力`);
    }
  }
  // 粒子与飘分
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const p of game.popups) { p.y -= 34 * dt; p.life -= dt * 0.9; }
  game.popups = game.popups.filter((p) => p.life > 0);

  renderer.draw(game);
  renderHud();
  requestAnimationFrame(frame);
}

// ---- 输入 ----
new Input(canvas, {
  onLeft(down) {
    game.flipperL.pressed = down;
    if (down) sound.ensure();
    if (game.state === 'title' && down) startGame();
  },
  onRight(down) {
    game.flipperR.pressed = down;
    if (down) sound.ensure();
    if (game.state === 'title' && down) startGame();
  },
  onPlunger(down) {
    if (game.state === 'title' && down) { startGame(); return; }
    if (game.state !== 'ready') return;
    if (down) {
      sound.ensure();
      game.plungerCharging = true;
      game.plungerPower = 0;
    } else if (game.plungerCharging) {
      launchBall();
    }
  },
  onNudge(dir) {
    if (game.state !== 'playing' || game.nudgeCooldown > 0) return;
    game.nudgeCooldown = PHYS.nudgeCooldown;
    game.ball.vx += dir * PHYS.nudgeImpulse;
    game.ball.vy -= 50;
    renderer.shake = Math.max(renderer.shake, 4);
  },
  onKey(code) {
    if (code === 'Space' || code === 'Enter') {
      if (game.state === 'title') startGame();
      else if (game.state === 'gameover') startGame();
    }
    if (code === 'KeyR') startGame();
    if (code === 'KeyM') {
      const muted = sound.toggleMute();
      $('btn-mute').textContent = muted ? '🔇 已静音' : '🔊 声音开';
    }
  },
  onTap() { /* 点上半屏不做事 */ },
});

$('btn-start').addEventListener('click', () => {
  if (game.state === 'title' || game.state === 'gameover') startGame();
  else if (game.state === 'ready') { game.plungerCharging = true; setTimeout(() => { if (game.plungerCharging) launchBall(); }, 500); }
});
$('btn-mute').addEventListener('click', () => {
  sound.ensure();
  const muted = sound.toggleMute();
  $('btn-mute').textContent = muted ? '🔇 已静音' : '🔊 声音开';
});

// ---- 截图 / 调试用的 staging（?setup=...）：仍是游戏本体的真实运行 ----
// setup=action1 激战中 · action2 彩虹桥 · ready 待发射 · over 结算画面
function applySetup() {
  const q = new URLSearchParams(location.search);
  const setup = q.get('setup');
  if (!setup) return;
  if (setup === 'title') return;
  startGame();
  if (setup === 'ready') {
    game.plungerPower = 0.62; // 蓄力条固定在六成，便于截图
    game.plungerCharging = false;
    return;
  }
  if (setup === 'over') {
    game.score = 48250;
    game.ballsLeft = 0;
    game.state = 'gameover';
    game.newHigh = true;
    return;
  }
  // 进入实战并摆好球
  game.state = 'playing';
  game.ballSaveLeft = 0;
  const b = game.ball;
  if (setup === 'action1') {
    game.score = 12800;
    game.mult = 2;
    game.lanes[0].lit = true;
    game.targets[0].down = true;
    b.x = 300; b.y = 430; b.vx = 240; b.vy = -520;
  } else if (setup === 'action2') {
    game.score = 25400;
    game.mult = 3;
    game.lanes[0].lit = true; game.lanes[1].lit = true;
    game.festivalLeft = 14;
    game.rampCombo = 2;
    // 球正在彩虹桥通道内上行
    const a = -1.15;
    b.x = 420 + Math.cos(a) * 120; b.y = 510 + Math.sin(a) * 120;
    b.vx = 160; b.vy = -560;
  } else if (setup === 'action3') {
    game.score = 9100;
    game.mult = 1;
    b.x = 320; b.y = 700; b.vx = -80; b.vy = -300;
  }
  b.visible = true;
}

// 供自动化测试读取状态
window.__game = game;
applySetup();
// staging 截图时不留提示条，免得挡住顶洞与横幅
if (new URLSearchParams(location.search).get('setup')) {
  document.getElementById('toast').classList.remove('show');
}
requestAnimationFrame(frame);
