// Riftwell Harvest — main loop. Owns the canvas, the state machine
// (title -> playing -> over), the frame clock, and the demo hooks the
// screenshot driver uses (?demo=play|fling|pulse|over&wave=N&score=N).
import { VIEW, ARENA, RIFT } from './config.js';
import { createSound } from './audio.js';
import { createInput } from './input.js';
import { createParticles } from './particles.js';
import { createWorld } from './world.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const sound = createSound();
const input = createInput(canvas);
const particles = createParticles();
const { world, reset, update } = createWorld(sound, particles);

let state = 'title';
let time = 0;
let lastNow = performance.now();

function startGame() {
  input.clearPressed();
  reset();
  state = 'playing';
  sound.unlock();
}

function endGame() {
  input.clearPressed();
  state = 'over';
  sound.over();
}

// Demo setups for real-render screenshots: deterministic, dense scenes.
function applyDemo() {
  const q = new URLSearchParams(window.location.search);
  const demo = q.get('demo');
  if (!demo) return;
  const wave = Math.max(1, parseInt(q.get('wave') || '3', 10) || 3);
  const score = parseInt(q.get('score') || '0', 10) || 0;
  reset();
  world.wave = wave;
  world.score = score;
  world.best = Math.max(world.best, score);
  // Dense shard field, half of it inside the danger ring.
  world.shards = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const r = 95 + (i % 4) * 22;
    world.shards.push({
      x: ARENA.centerX + Math.cos(a) * r,
      y: ARENA.centerY + Math.sin(a) * r,
      angle: a,
      radius: r,
      spin: 0.7,
      pulse: i,
      inRing: true,
    });
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.5;
    const r = 235 + (i % 3) * 30;
    world.shards.push({
      x: ARENA.centerX + Math.cos(a) * r,
      y: ARENA.centerY + Math.sin(a) * r,
      angle: a,
      radius: r,
      spin: -0.5,
      pulse: i,
      inRing: false,
    });
  }
  world.mines = [];
  for (let i = 0; i < Math.min(2 + wave, 10); i++) {
    const a = (i / 8) * Math.PI * 2 + 0.9;
    const r = 250 + (i % 3) * 26;
    world.mines.push({
      x: ARENA.centerX + Math.cos(a) * r,
      y: ARENA.centerY + Math.sin(a) * r,
      vx: 8,
      vy: -6,
      radius: 15,
      spin: 1,
      angle: a,
    });
  }
  if (demo === 'play') {
    state = 'playing';
    // Skiff deep in the danger ring with a spiral trail behind it.
    const p = world.player;
    p.x = ARENA.centerX + 120;
    p.y = ARENA.centerY + 95;
    p.vx = -140;
    p.vy = 90;
    p.angle = Math.atan2(p.vy, p.vx);
    p.invuln = 0;
    world.trail = [];
    for (let i = 0; i < 80; i++) {
      const t = i / 80;
      const a = Math.PI * 0.2 + t * Math.PI * 2.1;
      const r = 300 - t * 165;
      world.trail.push({
        x: ARENA.centerX + Math.cos(a) * r,
        y: ARENA.centerY + Math.sin(a) * r,
      });
    }
    world.combo = 11;
    world.multiplier = 2;
    world.comboTimer = 2.0;
    world.lives = 3;
  } else if (demo === 'fling') {
    state = 'playing';
    const p = world.player;
    p.x = ARENA.centerX + 210;
    p.y = ARENA.centerY - 60;
    p.vx = 420;
    p.vy = -140;
    p.angle = Math.atan2(p.vy, p.vx);
    p.invuln = 0;
    world.flingTimer = 0.7;
    world.combo = 17;
    world.multiplier = 3;
    world.comboTimer = 2.2;
    world.trail = [];
    for (let i = 0; i < 70; i++) {
      const t = i / 70;
      world.trail.push({
        x: ARENA.centerX + 60 + t * 150,
        y: ARENA.centerY + 120 - t * 180,
      });
    }
    particles.floatText(p.x + 60, p.y - 40, '+45 FLING!', '#67e8f9');
    particles.burst(p.x + 40, p.y - 20, '#67e8f9', 18, 200);
    world.lives = 2;
  } else if (demo === 'pulse') {
    state = 'playing';
    world.pulse = 'warn';
    world.pulseTimer = 0;
    const p = world.player;
    p.x = ARENA.centerX + 150;
    p.y = ARENA.centerY + 110;
    p.vx = -60;
    p.vy = 40;
    p.angle = Math.atan2(p.vy, p.vx);
    p.invuln = 0;
    world.combo = 6;
    world.multiplier = 1;
    world.comboTimer = 1.4;
    world.trail = [];
    for (let i = 0; i < 60; i++) {
      const t = i / 60;
      const a = Math.PI * 0.6 + t * Math.PI * 1.6;
      const r = 280 - t * 120;
      world.trail.push({
        x: ARENA.centerX + Math.cos(a) * r,
        y: ARENA.centerY + Math.sin(a) * r,
      });
    }
  } else if (demo === 'over') {
    world.lives = 0;
    world.lastDeath = 'The rift swallowed your skiff.';
    state = 'over';
  }
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  time += dt;

  if (state === 'title') {
    if (input.pressed('enter') || input.takeAnyKey()) startGame();
  } else if (state === 'playing') {
    const result = update(dt, input);
    if (result === 'over') endGame();
  } else if (state === 'over') {
    if (input.pressed('r') || input.pressed('enter')) startGame();
  }

  particles.update(dt);
  drawGame(ctx, world, state, time, particles);
  requestAnimationFrame(frame);
}

// Playtest + screenshot hook: live state for the driver, read-only use.
window.__game = {
  get state() {
    return state;
  },
  world,
  start: startGame,
};

applyDemo();
requestAnimationFrame(frame);
