// Riftwell Harvest — tuning constants. One place for every number the
// rest of the game reads, so balance changes never touch game logic.
export const VIEW = { width: 1280, height: 720 };

export const ARENA = {
  centerX: 640,
  centerY: 360,
  // Playable radius from the rift centre; the skiff bounces softly here.
  bound: 330,
};

export const RIFT = {
  // Touching this radius is death.
  kill: 52,
  // Shards inside this radius are worth x3.
  danger: 185,
  // Danger ring swells to this radius during a pulse.
  pulseDanger: 262,
  // Ambient pull toward the rift, always on (weak).
  ambientPull: 26,
  // Extra pull while the player holds dive.
  divePull: 340,
  // How long a pulse is telegraphed before it fires.
  warnSeconds: 1.2,
  // How long the expanded ring lasts.
  pulseSeconds: 1.6,
};

export const SKIFF = {
  radius: 13,
  thrust: 520,
  maxSpeed: 330,
  drag: 1.6,
  // Outward kick on dive release, scaled by how deep the dive went.
  flingBase: 260,
  flingPerDepth: 1.15,
  dashSpeed: 620,
  dashCooldown: 1.6,
  dashSeconds: 0.22,
  invulnSeconds: 2.0,
  respawnX: 640,
  respawnY: 640,
};

export const SCORE = {
  shardOutside: 10,
  shardInside: 30,
  flingBonus: 15,
  // Combo window: shards collected inside this many seconds chain up.
  comboWindow: 2.5,
  // Multiplier rises one step per 8 chained shards, capped at x5.
  comboStep: 8,
  comboMax: 5,
};

export const WAVES = {
  // Shards alive at once, mines alive at once, pulse gap, per wave.
  shards: (wave) => Math.min(14 + wave * 4, 42),
  mines: (wave) => Math.min(2 + wave, 12),
  pulseGap: (wave) => Math.max(14 - wave, 6),
  // Seconds of play before the wave number rises.
  waveSeconds: 22,
};

export const COLORS = {
  voidTop: '#1a0b38',
  voidBottom: '#0a0518',
  star: '#cbb8ff',
  riftCore: '#e9d5ff',
  riftMid: '#a855f7',
  riftEdge: '#6d28d9',
  ring: '#f0abfc',
  ringWarn: '#fda4af',
  ringPulse: '#fb7185',
  shardOut: '#fde68a',
  shardIn: '#67e8f9',
  shardCore: '#ffffff',
  skiff: '#fef3c7',
  skiffTrail: '#c4b5fd',
  mine: '#3f3f46',
  mineSpike: '#f87171',
  hudText: '#f5f3ff',
  hudDim: '#a78bfa',
  heart: '#fb7185',
  heartEmpty: '#4c1d95',
  gold: '#fbbf24',
};
