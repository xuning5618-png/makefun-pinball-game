// 灯笼巷弹珠 · 渲染：Canvas 2D 手绘桌台——霓虹灯笼、锦鲤、云纹、彩虹桥。
// 所有美术都是代码画的，不加载任何图片文件。

import { COLORS, W, H } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0; // 震屏强度（像素），由 main.js 设置后每帧衰减
  }

  draw(s) {
    const c = this.ctx;
    c.save();
    c.clearRect(0, 0, W, H);
    if (this.shake > 0.2) {
      c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    }
    this._felt(c, s);
    this._decor(c, s);
    this._lanes(c, s);
    this._dropTargets(c, s);
    this._spinner(c, s);
    this._ramp(c, s);
    this._walls(c, s);
    this._bumpers(c, s);
    this._flippers(c, s);
    this._plunger(c, s);
    this._particles(c, s);
    this._ball(c, s);
    this._popups(c, s);
    this._overlay(c, s);
    c.restore();
  }

  // ---- 底板 ----
  _felt(c, s) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b1340');
    g.addColorStop(0.55, COLORS.felt);
    g.addColorStop(1, '#0e0a24');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // 细腻的底纹圆点
    c.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 40; y < H; y += 46) {
      for (let x = 24 + ((y / 46) % 2) * 23; x < W; x += 46) {
        c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill();
      }
    }
  }

  // ---- 装饰：顶部灯串、锦鲤、云纹 ----
  _decor(c, s) {
    // 顶部灯串
    c.save();
    c.strokeStyle = 'rgba(255,196,77,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(40, 30);
    c.quadraticCurveTo(320, 78, 600, 30);
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = 40 + 560 * t;
      const y = 30 + Math.sin(t * Math.PI) * 34;
      this._miniLantern(c, x, y + 8, 9 + 3 * Math.sin(s.time * 2 + i), i % 2 ? COLORS.red : COLORS.gold);
    }
    c.restore();
    // 锦鲤（中下部游动）
    this._koi(c, 150 + Math.sin(s.time * 0.35) * 26, 700, 0.9, s.time);
    this._koi(c, 470 - Math.sin(s.time * 0.3 + 2) * 22, 760, -0.9, s.time + 3);
    // 云纹
    c.strokeStyle = 'rgba(155,143,196,0.20)';
    c.lineWidth = 3;
    for (const [x, y, r] of [[110, 640, 26], [520, 660, 30], [320, 830, 22]]) {
      c.beginPath(); c.arc(x, y, r, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.beginPath(); c.arc(x + r * 0.7, y + 6, r * 0.6, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    }
  }

  _miniLantern(c, x, y, r, color) {
    c.save();
    c.shadowColor = color; c.shadowBlur = 12;
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x, y, r * 0.72, r, 0, 0, 7); c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1;
    for (let k = -1; k <= 1; k++) {
      c.beginPath(); c.ellipse(x + k * r * 0.28, y, r * 0.16, r * 0.92, 0, 0, 7); c.stroke();
    }
    c.fillStyle = COLORS.gold;
    c.fillRect(x - 3, y - r - 3, 6, 3);
    c.fillRect(x - 3, y + r, 6, 3);
    c.restore();
  }

  _koi(c, x, y, dir, t) {
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    const wig = Math.sin(t * 3) * 0.15;
    c.fillStyle = 'rgba(255,120,90,0.5)';
    c.beginPath();
    c.ellipse(0, 0, 34, 13, wig, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.ellipse(-8, -3, 12, 7, wig, 0, 7); c.fill();
    c.beginPath(); c.ellipse(12, 4, 9, 5, wig, 0, 7); c.fill();
    // 尾巴
    c.fillStyle = 'rgba(255,120,90,0.45)';
    c.beginPath();
    c.moveTo(-30, 0);
    c.quadraticCurveTo(-48, -12 + Math.sin(t * 3) * 6, -52, -14 + Math.sin(t * 3) * 8);
    c.quadraticCurveTo(-44, 0, -52, 14 - Math.sin(t * 3) * 8);
    c.quadraticCurveTo(-48, 12 - Math.sin(t * 3) * 6, -30, 0);
    c.fill();
    // 眼
    c.fillStyle = '#1a1030';
    c.beginPath(); c.arc(24, -4, 2.4, 0, 7); c.fill();
    c.restore();
  }

  // ---- 巷道感应圈 ----
  _lanes(c, s) {
    for (const lane of s.lanes) {
      c.save();
      if (lane.lit) {
        c.shadowColor = COLORS.red; c.shadowBlur = 22;
        c.fillStyle = COLORS.red;
      } else {
        c.fillStyle = '#2c2358';
      }
      c.beginPath(); c.arc(lane.x, lane.y, lane.r, 0, 7); c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = lane.lit ? '#ffb3ba' : COLORS.rail;
      c.lineWidth = 2.5;
      c.beginPath(); c.arc(lane.x, lane.y, lane.r, 0, 7); c.stroke();
      c.fillStyle = lane.lit ? '#fff' : COLORS.dim;
      c.font = 'bold 24px "PingFang SC","Microsoft YaHei",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(lane.letter, lane.x, lane.y + 1);
      c.restore();
    }
    // 技能射孔
    const hole = s.skillHole;
    c.save();
    c.fillStyle = '#05030f';
    c.beginPath(); c.arc(hole.x, hole.y, hole.r, 0, 7); c.fill();
    c.strokeStyle = hole.lit ? COLORS.gold : '#453a7d';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(hole.x, hole.y, hole.r, 0, 7); c.stroke();
    if (hole.lit) {
      c.shadowColor = COLORS.gold; c.shadowBlur = 14;
      c.fillStyle = COLORS.gold;
      c.font = 'bold 13px sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('1000', hole.x, hole.y);
    }
    c.restore();
  }

  // ---- 掉落靶 ----
  _dropTargets(c, s) {
    for (const t of s.targets) {
      c.save();
      c.translate(t.x, t.y);
      if (t.down) {
        c.fillStyle = '#241b4d';
        c.fillRect(0, 8, t.w, t.h - 8);
        c.strokeStyle = '#3a2a6e';
      } else {
        c.shadowColor = COLORS.jade; c.shadowBlur = 10;
        c.fillStyle = COLORS.jade;
        c.fillRect(0, 0, t.w, t.h);
        c.shadowBlur = 0;
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.fillRect(0, t.h - 8, t.w, 3);
      }
      c.lineWidth = 2;
      c.strokeStyle = t.down ? '#3a2a6e' : '#b8ffdf';
      c.strokeRect(0, t.down ? 8 : 0, t.w, t.down ? t.h - 8 : t.h);
      c.restore();
    }
    c.save();
    c.fillStyle = COLORS.dim;
    c.font = '11px sans-serif';
    c.textAlign = 'left';
    c.fillText('靶', 82, 460);
    c.restore();
  }

  // ---- 转轮 ----
  _spinner(c, s) {
    const sp = s.spinner;
    c.save();
    c.translate(sp.x, sp.y);
    c.rotate(sp.angle);
    c.fillStyle = '#2c2358';
    c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();
    c.strokeStyle = COLORS.gold; c.lineWidth = 5; c.lineCap = 'round';
    c.shadowColor = COLORS.gold; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(-sp.len / 2, 0); c.lineTo(sp.len / 2, 0); c.stroke();
    c.restore();
    c.save();
    c.fillStyle = COLORS.dim; c.font = '11px sans-serif'; c.textAlign = 'center';
    c.fillText('转轮 +10', sp.x, sp.y + 34);
    c.restore();
  }

  // ---- 彩虹桥 ----
  _ramp(c, s) {
    const c2 = c;
    const drawArc = (r, a0, a1, color, width) => {
      c2.save();
      c2.strokeStyle = color;
      c2.lineWidth = width;
      c2.lineCap = 'round';
      c2.beginPath();
      c2.arc(420, 510, r, a0, a1, false);
      c2.stroke();
      c2.restore();
    };
    // 桥面底色（先画宽的半透明带，再画两条边）
    c.save();
    c.strokeStyle = 'rgba(61,220,151,0.10)';
    c.lineWidth = 34;
    c.beginPath(); c.arc(420, 510, 120, -2.33, 0.78, false); c.stroke();
    c.restore();
    drawArc(138, -2.33, 0.62, '#3ddc97', 5);
    drawArc(102, -2.33, 0.95, '#3ddc97', 5);
    // 桥拱小灯
    for (let i = 0; i <= 6; i++) {
      const a = -2.33 + (0.62 + 2.33) * (i / 6);
      const x = 420 + Math.cos(a) * 120, y = 510 + Math.sin(a) * 120;
      c.save();
      c.shadowColor = COLORS.jade; c.shadowBlur = 8;
      c.fillStyle = i % 2 ? COLORS.gold : COLORS.jade;
      c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill();
      c.restore();
    }
    c.save();
    c.fillStyle = COLORS.jade; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
    c.fillText('彩虹桥 +500', 420, 338);
    c.restore();
  }

  // ---- 墙（发光导轨）----
  _walls(c, s) {
    c.save();
    c.strokeStyle = COLORS.rail;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = COLORS.railGlow;
    c.shadowBlur = 7;
    for (const w of s.table.walls) {
      c.beginPath(); c.moveTo(w.ax, w.ay); c.lineTo(w.bx, w.by); c.stroke();
    }
    c.restore();
  }

  // ---- 灯笼（弹点）----
  _bumpers(c, s) {
    for (const b of s.bumpers) {
      const glow = b.flash;
      c.save();
      c.shadowColor = COLORS.red;
      c.shadowBlur = 14 + glow * 34;
      const g = c.createRadialGradient(b.x - 8, b.y - 10, 2, b.x, b.y, b.r + 2);
      g.addColorStop(0, glow > 0.3 ? '#fff2f2' : '#ff8a94');
      g.addColorStop(0.55, COLORS.red);
      g.addColorStop(1, '#a3121f');
      c.fillStyle = g;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
      c.shadowBlur = 0;
      // 灯笼竖纹
      c.strokeStyle = 'rgba(0,0,0,0.35)';
      c.lineWidth = 1.5;
      for (let k = -2; k <= 2; k++) {
        c.beginPath();
        c.ellipse(b.x + k * 8, b.y, 5, b.r * 0.9, 0, 0, 7);
        c.stroke();
      }
      // 顶部金盖与底部流苏
      c.fillStyle = COLORS.gold;
      c.fillRect(b.x - 7, b.y - b.r - 5, 14, 5);
      c.fillRect(b.x - 5, b.y + b.r, 10, 4);
      c.strokeStyle = COLORS.gold; c.lineWidth = 2;
      c.beginPath(); c.moveTo(b.x - 4, b.y + b.r + 4); c.lineTo(b.x - 4, b.y + b.r + 12); c.stroke();
      c.beginPath(); c.moveTo(b.x + 4, b.y + b.r + 4); c.lineTo(b.x + 4, b.y + b.r + 12); c.stroke();
      // “100” 字样
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.font = 'bold 13px sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('100', b.x, b.y + 1);
      c.restore();
    }
  }

  // ---- 挡板 ----
  _flippers(c, s) {
    for (const fl of [s.flipperL, s.flipperR]) {
      const tip = fl.tip();
      c.save();
      c.shadowColor = COLORS.gold; c.shadowBlur = 12;
      c.strokeStyle = '#ffe9a8';
      c.lineWidth = 13;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(fl.px, fl.py); c.lineTo(tip.x, tip.y); c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = '#c98f1b';
      c.lineWidth = 13;
      c.beginPath(); c.moveTo(fl.px, fl.py); c.lineTo(tip.x, tip.y); c.stroke();
      // 轴心
      c.fillStyle = '#3a2a6e';
      c.beginPath(); c.arc(fl.px, fl.py, 8, 0, 7); c.fill();
      c.fillStyle = COLORS.gold;
      c.beginPath(); c.arc(fl.px, fl.py, 4, 0, 7); c.fill();
      c.restore();
    }
    // 弹弓帽
    for (const [x, y, dir] of [[206, 700, 1], [434, 700, -1]]) {
      c.save();
      c.fillStyle = '#2c2358';
      c.strokeStyle = COLORS.rail;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dir * 30, y);
      c.lineTo(x + dir * 56, y + 62);
      c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = COLORS.dim; c.font = '11px sans-serif'; c.textAlign = 'center';
      c.fillText('50', x + dir * 28, y + 34);
      c.restore();
    }
  }

  // ---- 弹射器 ----
  _plunger(c, s) {
    // 弹簧
    c.save();
    c.strokeStyle = '#8f7bd8';
    c.lineWidth = 3;
    c.beginPath();
    const baseY = 906;
    const topY = 906 - 26 - s.plungerPower * 26;
    for (let y = baseY; y > topY; y -= 6) {
      c.moveTo(606, y); c.lineTo(626, y - 3);
    }
    c.stroke();
    // 蓄力条
    if (s.state === 'ready' || s.state === 'plunger') {
      const h = 120 * s.plungerPower;
      const g = c.createLinearGradient(0, 900, 0, 780);
      g.addColorStop(0, COLORS.jade); g.addColorStop(0.6, COLORS.gold); g.addColorStop(1, COLORS.red);
      c.fillStyle = '#241b4d';
      c.fillRect(600, 780, 32, 120);
      c.fillStyle = g;
      c.fillRect(600, 900 - h, 32, h);
      c.strokeStyle = COLORS.rail; c.lineWidth = 2;
      c.strokeRect(600, 780, 32, 120);
      c.fillStyle = COLORS.ink; c.font = 'bold 12px sans-serif'; c.textAlign = 'center';
      c.fillText('蓄力', 616, 770);
    }
    c.restore();
  }

  // ---- 粒子 ----
  _particles(c, s) {
    for (const p of s.particles) {
      c.save();
      c.globalAlpha = Math.max(0, p.life / p.maxLife);
      c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill();
      c.restore();
    }
  }

  // ---- 球 ----
  _ball(c, s) {
    const b = s.ball;
    if (!b.visible) return;
    // 拖影
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      c.save();
      c.globalAlpha = (i / b.trail.length) * 0.25;
      c.fillStyle = COLORS.gold;
      c.beginPath(); c.arc(t.x, t.y, b.r * (0.4 + 0.5 * (i / b.trail.length)), 0, 7); c.fill();
      c.restore();
    }
    c.save();
    c.shadowColor = COLORS.gold; c.shadowBlur = 16;
    const g = c.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, b.r + 1);
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(0.5, COLORS.ball);
    g.addColorStop(1, '#d89a1e');
    c.fillStyle = g;
    c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(120,70,0,0.5)';
    c.lineWidth = 1;
    c.beginPath(); c.arc(b.x, b.y, b.r - 1, 0, 7); c.stroke();
    c.restore();
  }

  // ---- 飘分 ----
  _popups(c, s) {
    for (const p of s.popups) {
      c.save();
      c.globalAlpha = Math.max(0, p.life);
      c.fillStyle = p.color || COLORS.gold;
      c.font = `bold ${p.big ? 26 : 18}px "PingFang SC","Microsoft YaHei",sans-serif`;
      c.textAlign = 'center';
      c.shadowColor = p.color || COLORS.gold;
      c.shadowBlur = 10;
      c.fillText(p.text, p.x, p.y);
      c.restore();
    }
  }

  // ---- 状态覆盖层 ----
  _overlay(c, s) {
    if (s.state === 'title') {
      c.save();
      c.fillStyle = 'rgba(8,5,22,0.72)';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.shadowColor = COLORS.red; c.shadowBlur = 26;
      c.fillStyle = COLORS.gold;
      c.font = 'bold 54px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText('灯笼巷', W / 2, 380);
      c.fillStyle = '#fff';
      c.font = 'bold 44px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText('弹 珠', W / 2, 440);
      c.shadowBlur = 0;
      c.fillStyle = COLORS.dim;
      c.font = '15px sans-serif';
      c.fillText('LANTERN ALLEY PINBALL', W / 2, 478);
      c.fillStyle = COLORS.ink;
      c.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText('点亮三盏灯笼巷 · 冲上彩虹桥 · 别让球掉进黑洞', W / 2, 540);
      const pulse = 0.6 + 0.4 * Math.sin(s.time * 4);
      c.globalAlpha = pulse;
      c.fillStyle = COLORS.gold;
      c.font = 'bold 20px sans-serif';
      c.fillText('按 空格 或点 开始游戏 开始', W / 2, 610);
      c.restore();
    } else if (s.state === 'gameover') {
      c.save();
      c.fillStyle = 'rgba(8,5,22,0.78)';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.fillStyle = COLORS.gold;
      c.font = 'bold 40px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText('游戏结束', W / 2, 400);
      c.fillStyle = '#fff';
      c.font = 'bold 30px sans-serif';
      c.fillText(`最终得分 ${s.score}`, W / 2, 460);
      c.fillStyle = s.newHigh ? COLORS.jade : COLORS.dim;
      c.font = '17px sans-serif';
      c.fillText(s.newHigh ? '★ 新纪录！★' : `最高分 ${s.highScore}`, W / 2, 500);
      c.globalAlpha = 0.6 + 0.4 * Math.sin(s.time * 4);
      c.fillStyle = COLORS.ink;
      c.font = '18px sans-serif';
      c.fillText('按 R 再来一局', W / 2, 570);
      c.restore();
    } else if (s.state === 'ballend') {
      c.save();
      c.textAlign = 'center';
      c.fillStyle = COLORS.red;
      c.font = 'bold 34px "PingFang SC","Microsoft YaHei",sans-serif';
      c.shadowColor = COLORS.red; c.shadowBlur = 18;
      c.fillText('球掉了…', W / 2, 420);
      c.restore();
    }
    // 救球提示
    if (s.state === 'playing' && s.ballSaveLeft > 0) {
      c.save();
      c.textAlign = 'center';
      c.globalAlpha = 0.55 + 0.45 * Math.sin(s.time * 6);
      c.fillStyle = COLORS.jade;
      c.font = 'bold 16px sans-serif';
      c.fillText(`救球保护 ${Math.ceil(s.ballSaveLeft)}s`, W / 2, 700);
      c.restore();
    }
    // 锦鲤巡游（双倍分）横幅
    if (s.festivalLeft > 0) {
      c.save();
      c.textAlign = 'center';
      c.fillStyle = COLORS.jade;
      c.font = 'bold 20px "PingFang SC","Microsoft YaHei",sans-serif';
      c.shadowColor = COLORS.jade; c.shadowBlur = 14;
      c.fillText(`🐟 锦鲤巡游 · 双倍分 ${Math.ceil(s.festivalLeft)}s`, W / 2, 60);
      c.restore();
    }
  }
}
