// All the art is drawn with Canvas paths: a neon night-market alley,
// paper lanterns for bumpers, a rainbow bridge ramp, and a score panel.
// No images, no fonts beyond the system stack, nothing from the network.

import { COLORS, TABLE, VIEW } from './config.js';
import { rampPoint } from './table.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, r, color, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#12082e');
  sky.addColorStop(0.55, COLORS.deep);
  sky.addColorStop(1, '#0d0620');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Distant rooftops and lit windows behind the table.
  ctx.fillStyle = 'rgba(10,4,28,0.85)';
  const roofs = [0, 90, 210, 330, 470, 600, 720, 840];
  roofs.forEach((x, i) => {
    const h = 120 + ((i * 53) % 90);
    ctx.fillRect(x, VIEW.height - h, 130, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, VIEW.height - h);
    ctx.lineTo(x + 65, VIEW.height - h - 34);
    ctx.lineTo(x + 138, VIEW.height - h);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,201,77,0.75)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 197) % VIEW.width;
    const y = 560 + ((i * 89) % 210);
    if ((i + Math.floor(time * 0.7)) % 9 !== 0) ctx.fillRect(x, y, 5, 7);
  }

  // Strings of small lanterns swaying over the alley.
  for (let row = 0; row < 2; row++) {
    const yBase = 6 + row * 4;
    ctx.strokeStyle = 'rgba(255,243,214,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = yBase + Math.sin(x / 150 + row) * 7 + 10;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const x = 34 + i * 80 + row * 38;
      const sway = Math.sin(time * 1.4 + i * 1.7 + row * 2) * 3;
      const y = yBase + Math.sin(x / 150 + row) * 7 + 22;
      const colors = [COLORS.lanternRed, COLORS.lanternGold, COLORS.neonPink, COLORS.jade];
      glowCircle(ctx, x + sway, y, 26, colors[i % 4], 0.30);
      ctx.fillStyle = colors[i % 4];
      ctx.beginPath();
      ctx.ellipse(x + sway, y, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(22,11,46,0.8)';
      ctx.fillRect(x + sway - 4, y - 15, 8, 4);
      ctx.fillRect(x + sway - 4, y + 11, 8, 4);
    }
  }
}

function drawTableBase(ctx) {
  // Cabinet shadow and the playfield slab.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, 18, 14, 700, 772, 34);
  const felt = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  felt.addColorStop(0, '#2a1660');
  felt.addColorStop(0.5, '#22104f');
  felt.addColorStop(1, '#180b3a');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.restore();

  // Painted alley floor: perspective planks and a winding neon path.
  ctx.save();
  roundRect(ctx, 18, 14, 700, 772, 34);
  ctx.clip();
  ctx.strokeStyle = 'rgba(185,168,232,0.10)';
  ctx.lineWidth = 2;
  for (let y = 90; y < 790; y += 56) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(718, y - 26);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(55,230,255,0.20)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(120, 790);
  ctx.bezierCurveTo(180, 620, 520, 640, 500, 470);
  ctx.bezierCurveTo(486, 340, 210, 360, 250, 210);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,79,154,0.16)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(620, 790);
  ctx.bezierCurveTo(560, 600, 180, 560, 190, 400);
  ctx.stroke();
  ctx.restore();

  // Neon rim.
  roundRect(ctx, 18, 14, 700, 772, 34);
  ctx.strokeStyle = COLORS.neonPink;
  ctx.lineWidth = 3;
  ctx.stroke();
  roundRect(ctx, 26, 22, 684, 756, 28);
  ctx.strokeStyle = 'rgba(55,230,255,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawRails(ctx, table) {
  ctx.lineCap = 'round';
  for (const seg of table.segments) {
    if (seg.kind === 'roof') continue;
    const hot = seg.kind.startsWith('sling');
    ctx.strokeStyle = hot ? COLORS.neonPink : 'rgba(255,243,214,0.85)';
    ctx.lineWidth = hot ? 6 : 5;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
    ctx.strokeStyle = hot ? 'rgba(255,79,154,0.35)' : 'rgba(55,230,255,0.30)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }
  // Roof arc drawn as one smooth neon tube.
  ctx.strokeStyle = COLORS.neonCyan;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(368, 168, 332, 140, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawLanes(ctx, table, skillLane) {
  table.lanes.forEach((lane, i) => {
    const lit = lane.lit;
    const skill = i === skillLane;
    glowCircle(ctx, lane.x, lane.y, 52, lit ? COLORS.lanternGold : COLORS.neonCyan, lit ? 0.5 : 0.18);
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, 27, 0, Math.PI * 2);
    ctx.fillStyle = lit ? 'rgba(255,201,77,0.92)' : 'rgba(36,18,87,0.9)';
    ctx.fill();
    ctx.strokeStyle = skill ? COLORS.neonPink : COLORS.neonCyan;
    ctx.lineWidth = skill ? 4 : 2.5;
    ctx.stroke();
    ctx.fillStyle = lit ? COLORS.ink : COLORS.paper;
    ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.name, lane.x, lane.y + 1);
    if (skill) {
      ctx.fillStyle = COLORS.neonPink;
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SKILL', lane.x, lane.y - 42);
    }
  });
}

function drawBumper(ctx, post, flash, time) {
  const pulse = 1 + flash * 0.16 + Math.sin(time * 2.4 + post.x) * 0.015;
  glowCircle(ctx, post.x, post.y, post.r * 2.5, COLORS.lanternRed, 0.30 + flash * 0.45);
  ctx.save();
  ctx.translate(post.x, post.y);
  ctx.scale(pulse, pulse);
  // Lantern body with ribs.
  const body = ctx.createRadialGradient(-8, -10, 4, 0, 0, post.r);
  body.addColorStop(0, '#ffd9a0');
  body.addColorStop(0.45, '#ff7a59');
  body.addColorStop(1, '#d92c3c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, post.r * 0.92, post.r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,10,30,0.55)';
  ctx.lineWidth = 2;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(k) * post.r + 2, post.r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a1020';
  ctx.fillRect(-11, -post.r - 6, 22, 8);
  ctx.fillRect(-11, post.r - 2, 22, 8);
  ctx.strokeStyle = COLORS.lanternGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, post.r + 6);
  ctx.lineTo(0, post.r + 20);
  ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(post.label, 0, 1);
  ctx.restore();
}

function drawTargets(ctx, table) {
  for (const post of table.posts) {
    if (post.kind === 'bumper') continue;
    if (post.kind === 'target') {
      if (post.down) {
        ctx.fillStyle = 'rgba(185,168,232,0.25)';
        roundRect(ctx, post.x - 15, post.y + 8, 30, 7, 3);
        ctx.fill();
      } else {
        glowCircle(ctx, post.x, post.y, 34, COLORS.jade, 0.28);
        roundRect(ctx, post.x - 15, post.y - 21, 30, 42, 8);
        ctx.fillStyle = '#0e5c46';
        ctx.fill();
        ctx.strokeStyle = COLORS.jade;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = COLORS.paper;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('靶', post.x, post.y + 1);
      }
    } else {
      ctx.beginPath();
      ctx.arc(post.x, post.y, post.r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      ctx.strokeStyle = COLORS.neonCyan;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

function drawRamp(ctx, table, time) {
  const path = table.rampPath;
  // Elevated bridge: two rails with rainbow ties, entrance arch.
  for (const offset of [-15, 15]) {
    ctx.strokeStyle = 'rgba(255,243,214,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const p = rampPoint(path, i / 40);
      const q = rampPoint(path, Math.min(1, i / 40 + 0.01));
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const x = p.x + (-dy / len) * offset;
      const y = p.y + (dx / len) * offset;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tieColors = [COLORS.lanternRed, COLORS.lanternGold, COLORS.jade, COLORS.neonCyan, COLORS.neonPink];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const p = rampPoint(path, t);
    ctx.strokeStyle = tieColors[i % tieColors.length];
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Entrance arch with a sign.
  const e = table.rampEntrance;
  glowCircle(ctx, e.x, e.y - 26, 58, COLORS.neonPink, 0.25 + Math.sin(time * 3) * 0.06);
  ctx.strokeStyle = COLORS.neonPink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(e.x, e.y + 18, 40, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.paper;
  ctx.font = 'bold 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('彩虹桥', e.x, e.y - 34);
}

function drawSaucerAndSpinner(ctx, game) {
  const s = game.table.saucer;
  glowCircle(ctx, s.x, s.y, 48, COLORS.lanternGold, 0.3);
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.fillStyle = '#3a1c07';
  ctx.fill();
  ctx.strokeStyle = COLORS.lanternGold;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r - 9, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,201,77,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.lanternGold;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('750', s.x, s.y + 42);

  const sp = game.table.spinner;
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(game.spinnerAngle);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = i % 2 ? COLORS.neonCyan : COLORS.neonPink;
    roundRect(ctx, -5, -sp.r, 10, sp.r - 4, 5);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
}

function drawFlipper(ctx, flipper) {
  const tipX = flipper.pivot.x + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.pivot.y + Math.sin(flipper.angle) * flipper.length;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = flipper.radius * 2 + 5;
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y + 5);
  ctx.lineTo(tipX, tipY + 5);
  ctx.stroke();
  const grad = ctx.createLinearGradient(flipper.pivot.x, flipper.pivot.y, tipX, tipY);
  grad.addColorStop(0, '#ff8fb8');
  grad.addColorStop(1, COLORS.neonPink);
  ctx.strokeStyle = grad;
  ctx.lineWidth = flipper.radius * 2;
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y - 5);
  ctx.lineTo(tipX, tipY - 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(flipper.pivot.x, flipper.pivot.y, 9, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
}

function drawBall(ctx, game) {
  const { ball } = game;
  if (!ball.visible) return;
  // Motion trail.
  game.trail.forEach((p, i) => {
    ctx.globalAlpha = (i / game.trail.length) * 0.30;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * (0.45 + 0.5 * i / game.trail.length), 0, Math.PI * 2);
    ctx.fillStyle = COLORS.neonCyan;
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  glowCircle(ctx, ball.x, ball.y, 42, '#ffffff', 0.35);
  const g = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 2, ball.x, ball.y, ball.r + 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#cfd8ff');
  g.addColorStop(1, '#6f7fc9');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(22,11,46,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A painted dot so the spin reads.
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 5, ball.y + Math.sin(ball.spin) * 5, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.lanternRed;
  ctx.fill();
}

function drawPlunger(ctx, game) {
  const x = TABLE.dividerX + 26;
  const pull = game.charge * 34;
  ctx.fillStyle = '#0d0620';
  roundRect(ctx, x - 13, 724, 26, 46, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.lanternGold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 730 + pull);
  ctx.lineTo(x, 762);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const y = 734 + pull + i * 6;
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y + 3);
    ctx.stroke();
  }
  if (game.state === 'ready') {
    ctx.fillStyle = COLORS.paper;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPACE', x, 700);
    // Charge meter beside the lane.
    ctx.fillStyle = 'rgba(255,243,214,0.2)';
    roundRect(ctx, x + 16, 560, 8, 150, 4);
    ctx.fill();
    ctx.fillStyle = game.charge > 0.8 ? COLORS.lanternRed : COLORS.lanternGold;
    const h = 150 * game.charge;
    roundRect(ctx, x + 16, 710 - h, 8, h, 4);
    ctx.fill();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawPanel(ctx, game) {
  const x = 736;
  roundRect(ctx, x, 14, 210, 772, 24);
  ctx.fillStyle = 'rgba(29,15,66,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,77,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.lanternGold;
  ctx.font = 'bold 31px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('灯笼巷', x + 105, 66);
  ctx.fillStyle = COLORS.paper;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('LANTERN ALLEY', x + 105, 94);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = COLORS.neonPink;
  ctx.fillText('P I N B A L L', x + 105, 118);

  const stat = (label, value, y, color = COLORS.paper) => {
    ctx.fillStyle = COLORS.muted;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(label, x + 105, y);
    ctx.fillStyle = color;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(value, x + 105, y + 36);
  };
  stat('SCORE', game.score.toLocaleString('en-US'), 168, COLORS.lanternGold);
  stat('BEST', game.best.toLocaleString('en-US'), 262);
  stat('BALL', game.state === 'gameover' ? '—' : `${game.ballNumber} / 3`, 356);
  stat('MULTIPLIER', `×${game.multiplier}`, 450, COLORS.jade);

  // Ball-save lamp.
  const saveOn = game.saveTimer > 0 && game.state === 'playing';
  glowCircle(ctx, x + 105, 548, 34, COLORS.jade, saveOn ? 0.55 : 0.08);
  ctx.beginPath();
  ctx.arc(x + 105, 548, 13, 0, Math.PI * 2);
  ctx.fillStyle = saveOn ? COLORS.jade : 'rgba(185,168,232,0.3)';
  ctx.fill();
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(saveOn ? `BALL SAVE ${Math.ceil(game.saveTimer)}` : 'BALL SAVE', x + 105, 582);

  ctx.fillStyle = COLORS.paper;
  ctx.font = '15px sans-serif';
  const lines = [
    'Z / ←   left flipper',
    '/ / →   right flipper',
    'SPACE   hold + release',
    'A / D   nudge',
    'M mute · R restart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 105, 632 + i * 27));
}

function drawOverlay(ctx, game) {
  if (game.state === 'title') {
    ctx.fillStyle = 'rgba(13,6,32,0.62)';
    roundRect(ctx, 92, 252, 552, 270, 26);
    ctx.fill();
    ctx.strokeStyle = COLORS.lanternGold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.lanternGold;
    ctx.font = 'bold 58px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('灯笼巷弹珠', 368, 338);
    ctx.fillStyle = COLORS.paper;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('LANTERN ALLEY PINBALL', 368, 382);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Light 灯 · 笼 · 巷 to raise the multiplier', 368, 426);
    ctx.fillText('Ride the Rainbow Bridge, drop every target', 368, 454);
    ctx.fillStyle = COLORS.neonCyan;
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('Press SPACE to play', 368, 496);
  } else if (game.state === 'gameover') {
    ctx.fillStyle = 'rgba(13,6,32,0.68)';
    roundRect(ctx, 112, 272, 512, 230, 26);
    ctx.fill();
    ctx.strokeStyle = COLORS.neonPink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.paper;
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('GAME OVER', 368, 348);
    ctx.fillStyle = COLORS.lanternGold;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(game.score.toLocaleString('en-US'), 368, 402);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '18px sans-serif';
    ctx.fillText(game.newBest ? 'New best score!' : `Best ${game.best.toLocaleString('en-US')}`, 368, 438);
    ctx.fillStyle = COLORS.neonCyan;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press SPACE to play again', 368, 478);
  } else if (game.message && game.messageTimer > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, game.messageTimer);
    ctx.fillStyle = 'rgba(13,6,32,0.72)';
    const w = Math.max(240, game.message.length * 17 + 60);
    roundRect(ctx, 368 - w / 2, 206, w, 52, 16);
    ctx.fill();
    ctx.strokeStyle = COLORS.lanternGold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.paper;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(game.message, 368, 240);
    ctx.globalAlpha = 1;
  }
}

export function draw(ctx, game) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx, game.time);
  drawTableBase(ctx);
  drawRamp(ctx, game.table, game.time);
  drawRails(ctx, game.table);
  drawLanes(ctx, game.table, game.skillLane);
  drawSaucerAndSpinner(ctx, game);
  drawTargets(ctx, game.table);
  game.table.posts
    .filter((p) => p.kind === 'bumper')
    .forEach((p, i) => drawBumper(ctx, p, game.bumperFlash[i] || 0, game.time));
  drawPlunger(ctx, game);
  for (const flipper of game.flippers) drawFlipper(ctx, flipper);
  drawBall(ctx, game);
  drawParticles(ctx, game);
  drawPanel(ctx, game);
  drawOverlay(ctx, game);
}
