// Tiny 2D physics for one pinball: gravity, rails, round posts and
// rotating flippers. Everything is a circle meeting a segment or a
// circle, solved in small substeps so a fast ball cannot tunnel.

import { BALL } from './config.js';

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: BALL.radius, spin: 0 };
}

export function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    const k = BALL.maxSpeed / speed;
    ball.vx *= k;
    ball.vy *= k;
  }
  return Math.min(speed, BALL.maxSpeed);
}

// Closest point on segment ab to point p, with the 0..1 position along it.
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, y: ay + dy * t, t };
}

// Push the ball out of a rail segment and reflect its velocity.
// surfaceVx/Vy let a moving rail (a flipper face) throw the ball.
export function collideSegment(ball, seg, surfaceVx = 0, surfaceVy = 0) {
  const near = closestOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
  let nx = ball.x - near.x;
  let ny = ball.y - near.y;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + (seg.radius || 0);
  if (dist >= minDist) return null;
  if (dist < 0.0001) {
    // Dead centre on the rail: use the rail's own normal.
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    nx = -dy / len;
    ny = dx / len;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x = near.x + nx * minDist;
  ball.y = near.y + ny * minDist;
  const rvx = ball.vx - surfaceVx;
  const rvy = ball.vy - surfaceVy;
  const into = rvx * nx + rvy * ny;
  if (into < 0) {
    const bounce = seg.bounce ?? BALL.restBounce;
    const tx = rvx - into * nx;
    const ty = rvy - into * ny;
    const grip = seg.grip ?? 0.92; // tangential speed kept after a hit
    ball.vx = surfaceVx + tx * grip - into * bounce * nx;
    ball.vy = surfaceVy + ty * grip - into * bounce * ny;
  }
  return { nx, ny, x: near.x, y: near.y, impact: -into };
}

// Round posts and lantern bumpers. A bumper adds a kick along the normal.
export function collideCircle(ball, post) {
  let nx = ball.x - post.x;
  let ny = ball.y - post.y;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + post.r;
  if (dist >= minDist) return null;
  if (dist < 0.0001) {
    nx = 0;
    ny = -1;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x = post.x + nx * minDist;
  ball.y = post.y + ny * minDist;
  const into = ball.vx * nx + ball.vy * ny;
  if (into < 0) {
    const bounce = post.bounce ?? 0.55;
    ball.vx -= (1 + bounce) * into * nx;
    ball.vy -= (1 + bounce) * into * ny;
  }
  if (post.kick) {
    ball.vx += nx * post.kick;
    ball.vy += ny * post.kick;
  }
  return { nx, ny, impact: -into };
}

// A flipper is a fat segment from its pivot to its tip. The face moves
// with angular velocity omega, so contact points carry surface speed.
export function flipperSegment(flipper) {
  return {
    x1: flipper.pivot.x,
    y1: flipper.pivot.y,
    x2: flipper.pivot.x + Math.cos(flipper.angle) * flipper.length,
    y2: flipper.pivot.y + Math.sin(flipper.angle) * flipper.length,
    radius: flipper.radius,
    bounce: 0.25,
    grip: 0.96,
  };
}

export function collideFlipper(ball, flipper) {
  const seg = flipperSegment(flipper);
  const near = closestOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
  // Surface velocity at the contact: omega cross radius.
  const rx = near.x - flipper.pivot.x;
  const ry = near.y - flipper.pivot.y;
  const svx = -flipper.omega * ry;
  const svy = flipper.omega * rx;
  return collideSegment(ball, seg, svx, svy);
}

// One physics substep: gravity and drag, then every collider once.
export function stepBall(ball, dt, world) {
  ball.vy += BALL.gravity * dt;
  const dragK = Math.max(0, 1 - BALL.drag * dt);
  ball.vx *= dragK;
  ball.vy *= dragK;
  clampSpeed(ball);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += ball.vx * dt * 0.05;

  const hits = [];
  for (const seg of world.segments) {
    const hit = collideSegment(ball, seg);
    if (hit) hits.push({ kind: seg.kind || 'rail', seg, hit });
  }
  for (const post of world.posts) {
    if (post.down) continue;
    const hit = collideCircle(ball, post);
    if (hit) hits.push({ kind: post.kind || 'post', post, hit });
  }
  for (const flipper of world.flippers) {
    const hit = collideFlipper(ball, flipper);
    if (hit) hits.push({ kind: 'flipper', flipper, hit });
  }
  clampSpeed(ball);
  return hits;
}

export function distanceTo(ball, x, y) {
  return Math.hypot(ball.x - x, ball.y - y);
}
