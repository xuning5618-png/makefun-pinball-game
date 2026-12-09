// Lantern Alley Pinball — shared numbers for the whole table.
// One place for sizes and tuning so the physics, art and rules agree.

export const VIEW = { width: 960, height: 800 };

export const TABLE = {
  left: 36,
  right: 700,        // outer edge of the shooter lane
  dividerX: 648,     // wall between the playfield and the shooter lane
  top: 28,
  bottom: 772,
  centerX: 368,
};

export const BALL = {
  radius: 11,
  gravity: 1520,     // px per second squared; a heavy, weighty ball
  maxSpeed: 1650,
  drag: 0.06,        // gentle air resistance per second
  restBounce: 0.42,  // restitution against plain rails
};

export const FLIPPER = {
  length: 88,
  radius: 13,
  leftPivot: { x: 250, y: 714 },
  rightPivot: { x: 486, y: 714 },
  restAngle: 0.56,   // radians below horizontal at rest
  raisedAngle: -0.52,
  snapSpeed: 21,     // radians per second while flipping up
  fallSpeed: 13,     // radians per second while dropping back
};

export const SHOOTER = {
  x: 674,
  restY: 714,
  minPower: 0.18,
  launchBase: 900,
  launchSpan: 680,
  chargeRate: 0.85,  // full charge in a little over a second
};

export const SCORE = {
  bumper: 100,
  lane: 150,
  skillShot: 1000,
  dropTarget: 250,
  allTargets: 1500,
  spinnerTick: 25,
  ramp: 500,
  rampComboStep: 250,
  saucer: 750,
  slingshot: 50,
  inlane: 75,
};

export const RULES = {
  ballsPerGame: 3,
  maxMultiplier: 5,
  ballSaveSeconds: 9,
  tiltWarnings: 3,
  nudgeCooldown: 0.45,
};

export const COLORS = {
  ink: '#160b2e',
  deep: '#1d0f42',
  panel: '#241257',
  neonPink: '#ff4f9a',
  neonCyan: '#37e6ff',
  lanternRed: '#ff5347',
  lanternGold: '#ffc94d',
  jade: '#3fe0a8',
  paper: '#fff3d6',
  muted: '#b9a8e8',
};
