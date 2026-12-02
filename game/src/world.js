// Riftwell Harvest — world. All simulation state and rules: the skiff, the
// rift pull, shards, mines, waves, pulses, scoring and lives. No drawing
// here; render.js reads this state.
import { ARENA, RIFT, SKIFF, SCORE, WAVES, COLORS } from './config.js';

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function distToRift(x, y) {
  return Math.hypot(x - ARENA.centerX, y - ARENA.centerY);
}

export function createWorld(sound, particles) {
  const world = {
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    time: 0,
    waveTime: 0,
    shards: [],
    mines: [],
    trail: [],
    pulse: 'idle', // idle | warn | firing
    pulseTimer: 0,
    pulseGap: WAVES.pulseGap(1),
    dangerRadius: RIFT.danger,
    flingTimer: 0,
    lastDeath: '',
    player: null,
  };

  function freshPlayer() {
    return {
      x: SKIFF.respawnX,
      y: SKIFF.respawnY,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: SKIFF.invulnSeconds,
      dashTimer: 0,
      dashCooldown: 0,
      diving: false,
      diveDepth: 0,
    };
  }

  function spawnShard(inRing) {
    const a = Math.random() * Math.PI * 2;
    const r = inRing
      ? rand(RIFT.kill + 26, RIFT.danger - 18)
      : rand(RIFT.danger + 30, ARENA.bound - 12);
    return {
      x: ARENA.centerX + Math.cos(a) * r,
      y: ARENA.centerY + Math.sin(a) * r,
      angle: a,
      radius: r,
      spin: rand(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1),
      pulse: Math.random() * Math.PI * 2,
      inRing,
    };
  }

  function spawnMine() {
    const a = Math.random() * Math.PI * 2;
    const r = rand(RIFT.danger + 44, ARENA.bound - 20);
    return {
      x: ARENA.centerX + Math.cos(a) * r,
      y: ARENA.centerY + Math.sin(a) * r,
      vx: rand(-14, 14),
      vy: rand(-14, 14),
      radius: 15,
      spin: rand(0.5, 1.4),
      angle: 0,
    };
  }

  function reset() {
    world.score = 0;
    world.lives = 3;
    world.wave = 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.multiplier = 1;
    world.time = 0;
    world.waveTime = 0;
    world.shards = [];
    world.mines = [];
    world.trail = [];
    world.pulse = 'idle';
    world.pulseTimer = 0;
    world.pulseGap = WAVES.pulseGap(1);
    world.dangerRadius = RIFT.danger;
    world.flingTimer = 0;
    world.lastDeath = '';
    world.player = freshPlayer();
    for (let i = 0; i < 10; i++) world.shards.push(spawnShard(false));
    for (let i = 0; i < 6; i++) world.shards.push(spawnShard(true));
    for (let i = 0; i < WAVES.mines(1); i++) world.mines.push(spawnMine());
  }

  function loseLife(reason) {
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.multiplier = 1;
    world.lastDeath = reason;
    const p = world.player;
    particles.burst(p.x, p.y, COLORS.ringPulse, 26, 260);
    particles.ring(p.x, p.y, COLORS.ringPulse);
    sound.hit();
    if (world.lives <= 0) {
      world.best = Math.max(world.best, world.score);
      return false; // game over
    }
    world.player = freshPlayer();
    return true;
  }

  function collectShard(shard, idx) {
    const inRing = distToRift(shard.x, shard.y) <= world.dangerRadius;
    world.combo += 1;
    world.comboTimer = SCORE.comboWindow;
    world.multiplier = Math.min(
      SCORE.comboMax,
      1 + Math.floor(world.combo / SCORE.comboStep),
    );
    let value = (inRing ? SCORE.shardInside : SCORE.shardOutside) * world.multiplier;
    let label = '+' + value;
    if (world.flingTimer > 0) {
      value += SCORE.flingBonus;
      label = '+' + value + ' FLING!';
    } else if (inRing) {
      label = '+' + value + ' x3 RING';
    }
    world.score += value;
    particles.burst(shard.x, shard.y, inRing ? COLORS.shardIn : COLORS.shardOut, 10, 150);
    particles.floatText(shard.x, shard.y - 14, label, inRing ? COLORS.shardIn : COLORS.shardOut);
    sound.shard(inRing, world.combo);
    world.shards.splice(idx, 1);
    world.shards.push(spawnShard(Math.random() < 0.45));
  }

  function update(dt, input) {
    const p = world.player;
    if (!p) return 'playing';
    world.time += dt;
    world.waveTime += dt;

    // Wave escalation.
    if (world.waveTime >= WAVES.waveSeconds) {
      world.waveTime = 0;
      world.wave += 1;
      world.pulseGap = WAVES.pulseGap(world.wave);
      sound.wave();
      particles.floatText(ARENA.centerX, 150, 'WAVE ' + world.wave, COLORS.gold);
      for (let i = 0; i < 4; i++) world.shards.push(spawnShard(true));
    }

    // Rift pulse cycle: idle -> warn (telegraphed) -> firing (ring swells).
    world.pulseTimer += dt;
    if (world.pulse === 'idle' && world.pulseTimer >= world.pulseGap) {
      world.pulse = 'warn';
      world.pulseTimer = 0;
      sound.pulseWarn();
    } else if (world.pulse === 'warn' && world.pulseTimer >= RIFT.warnSeconds) {
      world.pulse = 'firing';
      world.pulseTimer = 0;
      world.dangerRadius = RIFT.pulseDanger;
    } else if (world.pulse === 'firing' && world.pulseTimer >= RIFT.pulseSeconds) {
      world.pulse = 'idle';
      world.pulseTimer = 0;
      world.dangerRadius = RIFT.danger;
      world.pulseGap = WAVES.pulseGap(world.wave);
    }

    // Steering (same-frame) + drag.
    const s = input.steer();
    p.vx += s.x * SKIFF.thrust * dt;
    p.vy += s.y * SKIFF.thrust * dt;
    const dragK = Math.max(0, 1 - SKIFF.drag * dt);
    p.vx *= dragK;
    p.vy *= dragK;

    // Rift pull: weak always, strong while diving.
    const dx = ARENA.centerX - p.x;
    const dy = ARENA.centerY - p.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const pull = RIFT.ambientPull + (input.diving ? RIFT.divePull : 0);
    p.vx += (dx / d) * pull * dt;
    p.vy += (dy / d) * pull * dt;

    // Dive release = fling outward.
    if (input.diving) {
      p.diving = true;
      p.diveDepth = Math.max(p.diveDepth, RIFT.danger - d);
    } else if (p.diving) {
      p.diving = false;
      const ox = -dx / d;
      const oy = -dy / d;
      const kick = SKIFF.flingBase + p.diveDepth * SKIFF.flingPerDepth;
      p.vx += ox * kick;
      p.vy += oy * kick;
      world.flingTimer = 0.9;
      p.diveDepth = 0;
      particles.ring(p.x, p.y, COLORS.skiffTrail);
      sound.fling();
    }
    if (world.flingTimer > 0) world.flingTimer -= dt;

    // Dash: instant burst along current steering (or facing) direction.
    if (input.takeDash() && p.dashCooldown <= 0) {
      let ax = s.x;
      let ay = s.y;
      if (ax === 0 && ay === 0) {
        ax = Math.cos(p.angle);
        ay = Math.sin(p.angle);
      }
      p.vx += ax * SKIFF.dashSpeed;
      p.vy += ay * SKIFF.dashSpeed;
      p.dashTimer = SKIFF.dashSeconds;
      p.dashCooldown = SKIFF.dashCooldown;
      sound.dash();
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.dashTimer > 0) p.dashTimer -= dt;

    // Clamp speed, integrate, soft arena bound.
    const speed = Math.hypot(p.vx, p.vy);
    const cap = p.dashTimer > 0 ? SKIFF.dashSpeed + 260 : SKIFF.maxSpeed;
    if (speed > cap) {
      p.vx = (p.vx / speed) * cap;
      p.vy = (p.vy / speed) * cap;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const bd = distToRift(p.x, p.y);
    if (bd > ARENA.bound) {
      p.x = ARENA.centerX + ((p.x - ARENA.centerX) / bd) * ARENA.bound;
      p.y = ARENA.centerY + ((p.y - ARENA.centerY) / bd) * ARENA.bound;
      p.vx *= -0.35;
      p.vy *= -0.35;
    }
    if (speed > 12) p.angle = Math.atan2(p.vy, p.vx);
    if (p.invuln > 0) p.invuln -= dt;

    // Orbit trail: keep the last ~1.6s of positions.
    world.trail.push({ x: p.x, y: p.y });
    if (world.trail.length > 90) world.trail.shift();

    // Combo decay.
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) {
        world.combo = 0;
        world.multiplier = 1;
      }
    }

    // Shards drift slowly around the rift.
    for (const sh of world.shards) {
      sh.angle += sh.spin * dt * 0.12;
      sh.pulse += dt * 3;
      sh.x = ARENA.centerX + Math.cos(sh.angle) * sh.radius;
      sh.y = ARENA.centerY + Math.sin(sh.angle) * sh.radius;
    }

    // Mines drift and bounce off the arena bound.
    for (const m of world.mines) {
      m.angle += m.spin * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (distToRift(m.x, m.y) > ARENA.bound - 10) {
        m.vx *= -1;
        m.vy *= -1;
      }
    }
    while (world.mines.length < WAVES.mines(world.wave)) world.mines.push(spawnMine());
    while (world.shards.length < WAVES.shards(world.wave)) {
      world.shards.push(spawnShard(Math.random() < 0.45));
    }

    // Shard pickup.
    for (let i = world.shards.length - 1; i >= 0; i--) {
      const sh = world.shards[i];
      if (Math.hypot(sh.x - p.x, sh.y - p.y) < SKIFF.radius + 14) {
        collectShard(sh, i);
      }
    }

    if (p.invuln > 0) return 'playing';

    // Rift touch = death, always explained on the game-over screen.
    if (distToRift(p.x, p.y) <= RIFT.kill + SKIFF.radius - 4) {
      return loseLife('The rift swallowed your skiff.') ? 'playing' : 'over';
    }
    // Mine touch = death.
    for (const m of world.mines) {
      if (Math.hypot(m.x - p.x, m.y - p.y) < m.radius + SKIFF.radius - 2) {
        return loseLife('A drifting mine caught your skiff.') ? 'playing' : 'over';
      }
    }
    return 'playing';
  }

  reset();
  return { world, reset, update, spawnShard, spawnMine };
}
