// Lantern Alley Pinball — game state and rules.
// Physics lives in physics.js, geometry in table.js, art in render.js,
// sound in audio.js and devices in input.js; this file wires them into
// a three-ball game with lanes, targets, a ramp and a skill shot.

import { FLIPPER, RULES, SCORE, SHOOTER, TABLE } from './config.js';
import { makeBall, stepBall, distanceTo } from './physics.js';
import { buildTable, rampPoint } from './table.js';
import { draw } from './render.js';
import { AlleyAudio } from './audio.js';
import { bindInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AlleyAudio();

function loadBest() {
  try {
    return Number(localStorage.getItem('lantern-alley-best')) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem('lantern-alley-best', String(value));
  } catch {
    // Private mode and the like: the best score simply does not stick.
  }
}

function makeFlipper(side) {
  const left = side === 'left';
  return {
    side,
    pivot: left ? { ...FLIPPER.leftPivot } : { ...FLIPPER.rightPivot },
    length: FLIPPER.length,
    radius: FLIPPER.radius,
    angle: left ? FLIPPER.restAngle : Math.PI - FLIPPER.restAngle,
    omega: 0,
    pressed: false,
  };
}

const game = {
  time: 0,
  state: 'title',
  table: buildTable(),
  ball: makeBall(SHOOTER.x, SHOOTER.restY),
  flippers: [makeFlipper('left'), makeFlipper('right')],
  score: 0,
  best: loadBest(),
  newBest: false,
  ballNumber: 1,
  multiplier: 1,
  skillLane: 1,
  charge: 0,
  charging: false,
  plungerArmed: true,
  saveTimer: 0,
  message: '',
  messageTimer: 0,
  bumperFlash: [0, 0, 0],
  bumperStep: 0,
  particles: [],
  floaters: [],
  trail: [],
  spinnerAngle: 0,
  spinnerVel: 0,
  spinnerTickAcc: 0,
  rampT: 0,
  rampCombo: 0,
  lastRampAt: -99,
  saucerTimer: 0,
  drainTimer: 0,
  enteredField: false,
  firstLaneTaken: false,
  tilt: false,
  nudgeCount: 0,
  nudgeCooldown: 0,
  stuckTimer: 0,
  targetsResetTimer: 0,
  cooldowns: new Map(),
};
game.ball.visible = true;

function say(text, seconds = 1.6) {
  game.message = text;
  game.messageTimer = seconds;
}

function burst(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 220;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      size: 2 + Math.random() * 3.5,
      color,
      life: 0.55,
      maxLife: 0.55,
    });
  }
}

function addScore(points, x, y, label = null) {
  const total = points * game.multiplier;
  game.score += total;
  if (x !== undefined) {
    game.floaters.push({
      x, y,
      text: label || `+${total}`,
      color: '#ffc94d',
      life: 0.9,
      maxLife: 0.9,
    });
  }
  return total;
}

function cooled(key, seconds) {
  const until = game.cooldowns.get(key) || 0;
  if (game.time < until) return false;
  game.cooldowns.set(key, game.time + seconds);
  return true;
}

function resetTableLights() {
  for (const lane of game.table.lanes) lane.lit = false;
  for (const post of game.table.posts) {
    if (post.kind === 'target') post.down = false;
  }
}

function serveBall() {
  game.ball = makeBall(SHOOTER.x, SHOOTER.restY);
  game.ball.visible = true;
  game.state = 'ready';
  game.charge = 0;
  game.charging = false;
  game.enteredField = false;
  game.firstLaneTaken = false;
  game.tilt = false;
  game.nudgeCount = 0;
  game.skillLane = Math.floor(Math.random() * 3);
  game.trail.length = 0;
}

function startGame() {
  game.score = 0;
  game.ballNumber = 1;
  game.multiplier = 1;
  game.newBest = false;
  game.rampCombo = 0;
  resetTableLights();
  serveBall();
  say('Ball 1 — light the SKILL lane!', 2);
}

function launch() {
  const power = Math.max(SHOOTER.minPower, game.charge);
  game.ball.vx = -14;
  game.ball.vy = -(SHOOTER.launchBase + SHOOTER.launchSpan * power);
  game.state = 'playing';
  game.saveTimer = RULES.ballSaveSeconds;
  game.charge = 0;
  audio.launch();
}

function endBall() {
  if (game.saveTimer > 0) {
    audio.save();
    say('BALL SAVED!', 1.8);
    serveBall();
    game.saveTimer = 0;
    return;
  }
  audio.drain();
  game.state = 'drained';
  game.drainTimer = 1.1;
  game.ball.visible = false;
}

function finishDrain() {
  if (game.ballNumber >= RULES.ballsPerGame) {
    game.state = 'gameover';
    if (game.score > game.best) {
      game.best = game.score;
      game.newBest = true;
      saveBest(game.best);
    }
    audio.gameOver();
  } else {
    game.ballNumber += 1;
    game.multiplier = 1;
    resetTableLights();
    serveBall();
    say(`Ball ${game.ballNumber}`, 1.6);
  }
}

function onLane(lane, index) {
  if (!cooled(`lane-${index}`, 0.9)) return;
  const skill = !game.firstLaneTaken && index === game.skillLane;
  game.firstLaneTaken = true;
  lane.lit = true;
  audio.lane();
  burst(lane.x, lane.y, '#ffc94d', 12);
  if (skill) {
    addScore(SCORE.skillShot, lane.x, lane.y - 44, `SKILL +${SCORE.skillShot * game.multiplier}`);
    say('SKILL SHOT!', 1.8);
    audio.fanfare();
  } else {
    addScore(SCORE.lane, lane.x, lane.y - 40);
  }
  if (game.table.lanes.every((l) => l.lit)) {
    for (const l of game.table.lanes) l.lit = false;
    if (game.multiplier < RULES.maxMultiplier) {
      game.multiplier += 1;
      say(`Multiplier ×${game.multiplier}!`, 1.8);
      audio.fanfare();
    } else {
      addScore(1000, TABLE.centerX, 210, 'LANES +1000');
    }
  }
}

function onTarget(post) {
  post.down = true;
  audio.target();
  burst(post.x, post.y, '#3fe0a8', 12);
  addScore(SCORE.dropTarget, post.x + 34, post.y);
  const targets = game.table.posts.filter((p) => p.kind === 'target');
  if (targets.every((p) => p.down)) {
    addScore(SCORE.allTargets, 190, 392, `ALL TARGETS +${SCORE.allTargets * game.multiplier}`);
    say('All targets down!', 1.8);
    audio.fanfare();
    game.targetsResetTimer = 1.2;
  }
}

function handleHits(hits) {
  for (const { kind, post, seg, hit } of hits) {
    if (kind === 'bumper') {
      const index = game.table.posts.filter((p) => p.kind === 'bumper').indexOf(post);
      if (cooled(`bumper-${index}`, 0.12)) {
        game.bumperFlash[index] = 1;
        game.bumperStep = (game.bumperStep + 1) % 5;
        audio.bumper(game.bumperStep);
        burst(post.x, post.y, '#ff7a59', 10);
        addScore(SCORE.bumper, post.x, post.y - 46);
      }
    } else if (kind === 'target' && !post.down) {
      onTarget(post);
    } else if ((kind === 'sling-left' || kind === 'sling-right') && hit.impact > 60) {
      if (cooled(kind, 0.25)) {
        game.ball.vx += hit.nx * 300;
        game.ball.vy += hit.ny * 300 - 60;
        audio.sling();
        addScore(SCORE.slingshot, game.ball.x, game.ball.y - 26);
      }
    }
    void seg;
  }
}

function updateFlippers(dt) {
  for (const flipper of game.flippers) {
    const left = flipper.side === 'left';
    const rest = left ? FLIPPER.restAngle : Math.PI - FLIPPER.restAngle;
    const raised = left ? FLIPPER.raisedAngle : Math.PI - FLIPPER.raisedAngle;
    const target = flipper.pressed && !game.tilt ? raised : rest;
    const speed = flipper.pressed ? FLIPPER.snapSpeed : FLIPPER.fallSpeed;
    const delta = Math.max(-speed * dt, Math.min(speed * dt, target - flipper.angle));
    flipper.angle += delta;
    flipper.omega = dt > 0 ? delta / dt : 0;
  }
}

function updateSensors() {
  const { ball, table } = game;
  table.lanes.forEach((lane, i) => {
    if (distanceTo(ball, lane.x, lane.y) < lane.r) onLane(lane, i);
  });

  // Spinner gate: a fast pass sets it whirling and ticks up points.
  if (distanceTo(ball, table.spinner.x, table.spinner.y) < table.spinner.r && cooled('spinner', 0.5)) {
    game.spinnerVel += 14 + Math.hypot(ball.vx, ball.vy) * 0.02;
  }

  // Skill cup: catch a gentle ball, pay out, kick it back into play.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (distanceTo(ball, table.saucer.x, table.saucer.y) < 20 && speed < 560 && cooled('saucer', 1)) {
    game.state = 'saucer';
    game.saucerTimer = 0.85;
    ball.x = table.saucer.x;
    ball.y = table.saucer.y;
    ball.vx = 0;
    ball.vy = 0;
    audio.saucer();
    burst(ball.x, ball.y, '#ffc94d', 18);
    addScore(SCORE.saucer, ball.x, ball.y - 44);
  }

  // Rainbow Bridge entrance: only a ball travelling up the mouth rides.
  const mouth = table.rampEntrance;
  if (distanceTo(ball, mouth.x, mouth.y) < mouth.r && ball.vy < -110 && cooled('ramp', 1)) {
    game.state = 'ramp';
    game.rampT = 0;
    audio.ramp();
    const combo = game.time - game.lastRampAt < 20 ? game.rampCombo + 1 : 0;
    game.rampCombo = combo;
    game.lastRampAt = game.time;
    addScore(SCORE.ramp + combo * SCORE.rampComboStep, mouth.x, mouth.y - 64,
      combo ? `RAMP ×${combo + 1}` : 'RAMP');
    burst(mouth.x, mouth.y, '#ff4f9a', 16);
  }

  // Inlane rollovers beside each flipper.
  if (ball.y > 628 && ball.y < 676) {
    if (ball.x > 150 && ball.x < 205 && cooled('inlane-l', 1.2)) {
      addScore(SCORE.inlane, ball.x, ball.y - 24);
      audio.lane();
    }
    if (ball.x > 531 && ball.x < 586 && cooled('inlane-r', 1.2)) {
      addScore(SCORE.inlane, ball.x, ball.y - 24);
      audio.lane();
    }
  }
}

function update(dt) {
  if (game.frozen) return; // screenshot staging holds one posed frame
  game.time += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;
  game.bumperFlash = game.bumperFlash.map((f) => Math.max(0, f - dt * 4));
  if (game.nudgeCooldown > 0) game.nudgeCooldown -= dt;
  if (game.targetsResetTimer > 0) {
    game.targetsResetTimer -= dt;
    if (game.targetsResetTimer <= 0) {
      for (const post of game.table.posts) if (post.kind === 'target') post.down = false;
    }
  }

  // Particles and score floaters.
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 44 * dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);

  // Spinner whirls down, ticking points as it turns.
  if (Math.abs(game.spinnerVel) > 0.05) {
    game.spinnerAngle += game.spinnerVel * dt;
    game.spinnerTickAcc += Math.abs(game.spinnerVel * dt);
    game.spinnerVel *= Math.max(0, 1 - 1.1 * dt);
    while (game.spinnerTickAcc > Math.PI / 2) {
      game.spinnerTickAcc -= Math.PI / 2;
      addScore(SCORE.spinnerTick, game.table.spinner.x, game.table.spinner.y - 44);
      audio.spinner();
    }
  }

  updateFlippers(dt);

  if (game.state === 'ready') {
    if (game.charging) game.charge = Math.min(1, game.charge + SHOOTER.chargeRate * dt);
    game.ball.x = SHOOTER.x;
    game.ball.y = SHOOTER.restY + game.charge * 16;
    return;
  }

  if (game.state === 'drained') {
    game.drainTimer -= dt;
    if (game.drainTimer <= 0) finishDrain();
    return;
  }

  if (game.state === 'saucer') {
    game.saucerTimer -= dt;
    if (game.saucerTimer <= 0) {
      game.state = 'playing';
      game.ball.vx = 320;
      game.ball.vy = -580;
    }
    return;
  }

  if (game.state === 'ramp') {
    game.rampT += dt / 0.95;
    const p = rampPoint(game.table.rampPath, Math.min(1, game.rampT));
    game.ball.x = p.x;
    game.ball.y = p.y;
    game.ball.spin += dt * 9;
    pushTrail();
    if (game.rampT >= 1) {
      game.state = 'playing';
      game.ball.vx = -70;
      game.ball.vy = 260;
    }
    return;
  }

  if (game.state !== 'playing') return;

  if (game.saveTimer > 0) game.saveTimer -= dt;
  if (game.ball.x < TABLE.dividerX - 6) game.enteredField = true;

  const substeps = Math.max(1, Math.round(dt / (1 / 240)));
  const step = dt / substeps;
  for (let i = 0; i < substeps; i++) {
    const hits = stepBall(game.ball, step, {
      segments: game.table.segments,
      posts: game.table.posts,
      flippers: game.flippers,
    });
    handleHits(hits);
    if (game.state !== 'playing') break;
  }
  pushTrail();
  if (game.state === 'playing') updateSensors();

  // A weak launch falls back to the plunger: serve it again quietly.
  if (game.state === 'playing' && !game.enteredField &&
      game.ball.x > TABLE.dividerX && game.ball.y > 688 && Math.abs(game.ball.vy) < 260) {
    serveBall();
    say('Too soft — launch again', 1.4);
    return;
  }

  // Watchdog: a ball that somehow settles gets a gentle shake loose.
  const speed = Math.hypot(game.ball.vx, game.ball.vy);
  if (game.state === 'playing' && speed < 28 && game.ball.y < 680) {
    game.stuckTimer += dt;
    if (game.stuckTimer > 2.2) {
      game.ball.vx += game.ball.x < TABLE.centerX ? 190 : -190;
      game.ball.vy -= 240;
      game.stuckTimer = 0;
    }
  } else {
    game.stuckTimer = 0;
  }

  if (game.state === 'playing' && game.ball.y > game.table.drainY) endBall();
}

function pushTrail() {
  game.trail.push({ x: game.ball.x, y: game.ball.y });
  if (game.trail.length > 14) game.trail.shift();
}

function nudge(direction) {
  if (game.state !== 'playing' || game.nudgeCooldown > 0) return;
  game.nudgeCooldown = RULES.nudgeCooldown;
  game.ball.vx += direction * 150;
  game.ball.vy -= 40;
  game.nudgeCount += 1;
  audio.flipper();
  if (game.nudgeCount >= RULES.tiltWarnings && !game.tilt) {
    game.tilt = true;
    say('TILT! Flippers dead', 2);
  } else if (game.nudgeCount === RULES.tiltWarnings - 1) {
    say('Careful…', 1);
  }
  setTimeout(() => { game.nudgeCount = Math.max(0, game.nudgeCount - 1); }, 2600);
}

const input = bindInput(canvas, {
  onPress(action) {
    audio.wake();
    if (action === 'left' || action === 'right') {
      const flipper = game.flippers[action === 'left' ? 0 : 1];
      if (!flipper.pressed) audio.flipper();
      flipper.pressed = true;
    } else if (action === 'plunger' || action === 'confirm') {
      if (game.state === 'title' || game.state === 'gameover') {
        startGame();
        game.plungerArmed = false; // the starting press must not launch
      } else if (game.state === 'ready' && game.plungerArmed) {
        game.charging = true;
      }
    } else if (action === 'nudge-left') {
      nudge(-1);
    } else if (action === 'nudge-right') {
      nudge(1);
    } else if (action === 'mute') {
      say(audio.toggleMute() ? 'Muted' : 'Sound on', 1);
    } else if (action === 'restart') {
      startGame();
    }
  },
  onRelease(action) {
    if (action === 'left' || action === 'right') {
      game.flippers[action === 'left' ? 0 : 1].pressed = false;
    } else if (action === 'plunger') {
      game.plungerArmed = true;
      if (game.state === 'ready' && game.charging) {
        game.charging = false;
        launch();
      }
    }
  },
  onPointer() {
    audio.wake();
    if (game.state === 'title' || game.state === 'gameover') startGame();
  },
});
void input;

// Staged scenes for screenshots: ?shot=title|ready|action|ramp
function stageShot(name) {
  game.frozen = true;
  if (name === 'ready') {
    startGame();
  } else if (name === 'action') {
    startGame();
    game.state = 'playing';
    game.enteredField = true;
    game.score = 24750;
    game.multiplier = 3;
    game.ballNumber = 2;
    game.saveTimer = 5;
    game.table.lanes[0].lit = true;
    game.table.lanes[1].lit = true;
    game.table.posts.find((p) => p.kind === 'target').down = true;
    game.bumperFlash = [0.9, 0.2, 0];
    game.ball.x = 452;
    game.ball.y = 318;
    game.ball.vx = -300;
    game.ball.vy = 210;
    game.spinnerVel = 16;
    say('Multiplier ×3!', 3);
  } else if (name === 'ramp') {
    startGame();
    game.state = 'ramp';
    game.rampT = 0.42;
    game.score = 31200;
    game.multiplier = 4;
    game.table.lanes[2].lit = true;
    const p = rampPoint(game.table.rampPath, game.rampT);
    game.ball.x = p.x;
    game.ball.y = p.y;
    say('Rainbow Bridge!', 3);
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

// A small handle for automated play-testing in a headless browser.
window.__alley = { game, startGame, launch };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
