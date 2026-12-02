// Riftwell Harvest — render. Every pixel the player sees: the violet void,
// the swirling rift, the glowing danger ring, shards, mines, the skiff with
// its orbit trail, and the HUD contract (score top-center, hearts top-left,
// wave top-right, combo meter always visible).
import { VIEW, ARENA, RIFT, SKIFF, COLORS } from './config.js';

const stars = [];
for (let i = 0; i < 130; i++) {
  stars.push({
    x: Math.random() * VIEW.width,
    y: Math.random() * VIEW.height,
    r: 0.6 + Math.random() * 1.6,
    tw: Math.random() * Math.PI * 2,
  });
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, -2, 2, 2, 0);
  ctx.bezierCurveTo(5, -1, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 11, -1, 14, 0);
  ctx.bezierCurveTo(18, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? COLORS.heart : COLORS.heartEmpty;
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, sh, time) {
  const inRing = Math.hypot(sh.x - ARENA.centerX, sh.y - ARENA.centerY) <= RIFT.danger + 40;
  const glow = inRing ? COLORS.shardIn : COLORS.shardOut;
  const size = 9 + Math.sin(sh.pulse) * 2;
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(sh.angle * 0.6);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.7, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.45);
  ctx.lineTo(size * 0.32, 0);
  ctx.lineTo(0, size * 0.45);
  ctx.lineTo(-size * 0.32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.shadowColor = COLORS.mineSpike;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = COLORS.mineSpike;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = m.angle + (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fca5a5';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRift(ctx, time, world) {
  const cx = ARENA.centerX;
  const cy = ARENA.centerY;
  // Outer glow.
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
  glow.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
  glow.addColorStop(0.5, 'rgba(109, 40, 217, 0.25)');
  glow.addColorStop(1, 'rgba(109, 40, 217, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill();
  // Swirling arms.
  for (let arm = 0; arm < 3; arm++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.9 + (arm * Math.PI * 2) / 3);
    ctx.strokeStyle = arm === 0 ? COLORS.riftCore : COLORS.riftMid;
    ctx.lineWidth = arm === 0 ? 7 : 4;
    ctx.lineCap = 'round';
    ctx.shadowColor = COLORS.riftMid;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.08) {
      const a = t * Math.PI * 2.4;
      const r = 12 + t * 52;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Core.
  const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.55, COLORS.riftCore);
  core.addColorStop(1, COLORS.riftMid);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  // Kill-zone edge.
  ctx.strokeStyle = 'rgba(233, 213, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, RIFT.kill, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDangerRing(ctx, time, world) {
  const cx = ARENA.centerX;
  const cy = ARENA.centerY;
  const r = world.dangerRadius;
  let color = COLORS.ring;
  let width = 3;
  if (world.pulse === 'warn') {
    const blink = Math.sin(time * 14) > 0;
    color = blink ? COLORS.ringWarn : COLORS.ring;
    width = 5;
  } else if (world.pulse === 'firing') {
    color = COLORS.ringPulse;
    width = 6;
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([18, 12]);
  ctx.lineDashOffset = -time * 30;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Ring label, readable at a glance.
  ctx.save();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  const label =
    world.pulse === 'warn'
      ? '!! RIFT PULSE — RING EXPANDING !!'
      : world.pulse === 'firing'
        ? 'RIFT PULSE — STAY OUT OF THE RING'
        : 'DANGER RING — SHARDS INSIDE ARE x3';
  ctx.fillText(label, cx, cy - r - 14);
  ctx.restore();
}

function drawTrail(ctx, world) {
  const trail = world.trail;
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const k = i / trail.length;
    ctx.strokeStyle = 'rgba(196, 181, 253, ' + (k * 0.75).toFixed(3) + ')';
    ctx.lineWidth = 1 + k * 5;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkiff(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const blink = p.invuln > 0 && Math.sin(time * 18) > 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.shadowColor = COLORS.skiff;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.skiff;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7c3aed';
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame.
  ctx.fillStyle = '#fb923c';
  const flame = 10 + Math.sin(time * 30) * 4;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Dash cooldown pip under the skiff.
  if (p.dashCooldown > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 243, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCooldown / SKIFF.dashCooldown));
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // Score, big, top-center.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(world.score), VIEW.width / 2, 52);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', VIEW.width / 2, 74);
  ctx.restore();

  // Lives as hearts, top-left corner.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 34 + i * 34, 48, 22, i < world.lives);
  }
  ctx.restore();

  // Wave number, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText('WAVE ' + world.wave, VIEW.width - 24, 52);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('NEXT WAVE ' + Math.max(0, Math.ceil(22 - world.waveTime)) + 's', VIEW.width - 24, 74);
  ctx.restore();

  // Combo / multiplier meter, bottom-center — always visible.
  const frac = world.combo > 0 ? world.comboTimer / 2.5 : 0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = world.multiplier > 1 ? COLORS.gold : COLORS.hudDim;
  ctx.fillText(
    'COMBO x' + world.multiplier + (world.combo > 0 ? '  —  ' + world.combo + ' chained' : '  —  chain shards to raise it'),
    VIEW.width / 2,
    VIEW.height - 44,
  );
  ctx.fillStyle = 'rgba(76, 29, 149, 0.9)';
  ctx.fillRect(VIEW.width / 2 - 130, VIEW.height - 34, 260, 10);
  ctx.fillStyle = world.multiplier > 1 ? COLORS.gold : COLORS.hudDim;
  ctx.fillRect(VIEW.width / 2 - 130, VIEW.height - 34, 260 * Math.max(0, Math.min(1, frac)), 10);
  ctx.restore();

  // Dive hint while playing.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245, 243, 255, 0.75)';
  ctx.fillText('HOLD MOUSE to dive in  •  RELEASE to fling  •  SPACE dash', VIEW.width / 2, VIEW.height - 10);
  ctx.restore();
}

function drawTitle(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 5, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ede9fe';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 30;
  ctx.fillText('RIFTWELL HARVEST', VIEW.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('Dive the rift. Harvest the shards. Do not touch the dark.', VIEW.width / 2, 262);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('HOLD MOUSE to spiral in — shards inside the ring are x3.', VIEW.width / 2, 330);
  ctx.fillText('RELEASE to fling outward and harvest a cluster. Arrows / WASD steer.', VIEW.width / 2, 360);
  ctx.fillText('SPACE dashes free of the pull. Mines and the rift itself are death.', VIEW.width / 2, 390);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#ffffff' : COLORS.hudDim;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 470);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('3 lives  •  waves escalate  •  rift pulses swell the danger ring', VIEW.width / 2, 520);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 5, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fda4af';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = '#be123c';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(world.lastDeath || 'Your skiff is gone.', VIEW.width / 2, 240);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 310);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(String(world.score), VIEW.width / 2, 400);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('BEST  ' + Math.max(world.best, world.score) + '    •    WAVE ' + world.wave, VIEW.width / 2, 452);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, 520);
  ctx.restore();
}

export function drawGame(ctx, world, state, time, particles) {
  // Void background.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, COLORS.voidTop);
  bg.addColorStop(1, COLORS.voidBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Starfield.
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 2 + s.tw);
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Arena bound.
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ARENA.centerX, ARENA.centerY, ARENA.bound, 0, Math.PI * 2);
  ctx.stroke();

  drawRift(ctx, time, world);
  drawDangerRing(ctx, time, world);
  for (const sh of world.shards) drawShard(ctx, sh, time);
  for (const m of world.mines) drawMine(ctx, m);
  drawTrail(ctx, world);
  if (world.player) drawSkiff(ctx, world.player, time);
  particles.draw(ctx);

  if (state === 'playing' || state === 'over') drawHud(ctx, world);
  if (state === 'title') drawTitle(ctx, time);
  if (state === 'over') drawGameOver(ctx, world);
}
