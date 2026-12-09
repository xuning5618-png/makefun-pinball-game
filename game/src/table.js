// The Lantern Alley table layout: every rail, post, lantern bumper,
// lane, target and the elevated Rainbow Bridge ramp, as plain data.
// Coordinates live in the 960x800 view; the playfield is the left part,
// the shooter lane runs up the right edge, the score panel sits beyond.

import { TABLE } from './config.js';

function seg(x1, y1, x2, y2, opts = {}) {
  return { x1, y1, x2, y2, ...opts };
}

// The curved roof of the table, as short rail segments along an ellipse.
function roofSegments() {
  const out = [];
  const cx = (TABLE.left + TABLE.right) / 2;
  const rx = (TABLE.right - TABLE.left) / 2;
  const cy = 168;
  const ry = 140;
  const steps = 26;
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (i / steps) * Math.PI; // left, over the top, to right
    const p = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
    if (prev) out.push(seg(prev.x, prev.y, p.x, p.y, { bounce: 0.35, kind: 'roof' }));
    prev = p;
  }
  return out;
}

export function buildTable() {
  const segments = [
    ...roofSegments(),
    // Outer walls.
    seg(TABLE.left, 168, TABLE.left, 600, { kind: 'wall' }),
    seg(TABLE.right, 168, TABLE.right, 756, { kind: 'wall' }),
    seg(TABLE.right, 756, 640, 756, { kind: 'wall' }), // shooter floor
    // Divider between playfield and shooter lane, with a one-way gate
    // flap at its top so a launched ball drops in and cannot go back.
    seg(TABLE.dividerX, 238, TABLE.dividerX, 692, { kind: 'divider' }),
    seg(TABLE.dividerX, 238, 604, 196, { kind: 'gate', bounce: 0.3 }),
    // Lower funnel guides that feed the flippers.
    seg(TABLE.left, 600, 196, 692, { kind: 'guide' }),
    seg(TABLE.dividerX, 600, 540, 692, { kind: 'guide' }),
    // Inlane dividers: a post and a short rail on each side leave an
    // outlane gap against the wall and a safe inlane beside the flipper.
    seg(118, 596, 196, 692, { kind: 'guide' }),
    seg(618, 596, 540, 692, { kind: 'guide' }),
    // Slingshot faces above the flippers (kick handled in main).
    seg(128, 548, 214, 636, { kind: 'sling-left', bounce: 0.5 }),
    seg(128, 548, 128, 636, { kind: 'sling-left' }),
    seg(608, 548, 522, 636, { kind: 'sling-right', bounce: 0.5 }),
    seg(608, 548, 608, 636, { kind: 'sling-right' }),
    // Top lane dividers: three rollover lanes under the roof.
    seg(178, 96, 178, 196, { kind: 'lane-divider', radius: 3 }),
    seg(298, 82, 298, 196, { kind: 'lane-divider', radius: 3 }),
    seg(418, 96, 418, 196, { kind: 'lane-divider', radius: 3 }),
    // A short deflector that keeps bumper rebounds out of the lanes.
    seg(418, 196, 470, 232, { kind: 'rail' }),
    // Ramp entrance cheeks on the left-centre of the table.
    seg(196, 356, 196, 292, { kind: 'ramp-cheek', radius: 3 }),
    seg(262, 356, 262, 292, { kind: 'ramp-cheek', radius: 3 }),
  ];

  const posts = [
    // Three glowing lantern bumpers.
    { x: 512, y: 262, r: 33, kind: 'bumper', kick: 330, bounce: 0.7, label: '福' },
    { x: 592, y: 392, r: 33, kind: 'bumper', kick: 330, bounce: 0.7, label: '禄' },
    { x: 448, y: 408, r: 33, kind: 'bumper', kick: 330, bounce: 0.7, label: '寿' },
    // Plain rubber posts that shape the shots.
    { x: 118, y: 596, r: 9, kind: 'post', bounce: 0.6 },
    { x: 618, y: 596, r: 9, kind: 'post', bounce: 0.6 },
    { x: 368, y: 250, r: 10, kind: 'post', bounce: 0.6 },
    { x: 96, y: 252, r: 9, kind: 'post', bounce: 0.6 },
    { x: 640, y: 500, r: 8, kind: 'post', bounce: 0.6 },
    // Drop targets down the left wall; main flips `down` when hit.
    { x: 82, y: 318, r: 17, kind: 'target', bounce: 0.45, down: false, id: 0 },
    { x: 82, y: 392, r: 17, kind: 'target', bounce: 0.45, down: false, id: 1 },
    { x: 82, y: 466, r: 17, kind: 'target', bounce: 0.45, down: false, id: 2 },
  ];

  const lanes = [
    { x: 112, y: 150, r: 34, name: '灯', lit: false },
    { x: 238, y: 138, r: 34, name: '笼', lit: false },
    { x: 358, y: 150, r: 34, name: '巷', lit: false },
  ];

  return {
    segments,
    posts,
    lanes,
    saucer: { x: 152, y: 452, r: 26 },       // skill-shot cup, lower left
    spinner: { x: 368, y: 512, r: 30 },      // spinning gate, centre
    rampEntrance: { x: 229, y: 330, r: 34 },
    // Rainbow Bridge: a cubic path from the entrance, up over the
    // lanterns, and down to the right inlane.
    rampPath: [
      { x: 229, y: 330 },
      { x: 240, y: 150 },
      { x: 560, y: 120 },
      { x: 586, y: 560 },
    ],
    drainY: 786,
  };
}

// Point on the ramp's cubic bezier at t in 0..1.
export function rampPoint(path, t) {
  const [a, b, c, d] = path;
  const u = 1 - t;
  const x = u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x;
  const y = u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y;
  return { x, y };
}
