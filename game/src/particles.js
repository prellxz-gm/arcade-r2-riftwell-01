// Riftwell Harvest — particles. Short-lived sparks, rings and floating
// score text; purely cosmetic, never affecting gameplay.
export function createParticles() {
  const parts = [];
  const texts = [];

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.4,
        age: 0,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  function ring(x, y, color) {
    parts.push({ x, y, vx: 0, vy: 0, life: 0.45, age: 0, size: 6, color, ring: true });
  }

  function floatText(x, y, text, color) {
    texts.push({ x, y, text, color, life: 1.0, age: 0 });
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt;
      p.vy *= 1 - 2.2 * dt;
      if (p.age >= p.life) parts.splice(i, 1);
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.age += dt;
      t.y -= 42 * dt;
      if (t.age >= t.life) texts.splice(i, 1);
    }
  }

  function draw(ctx) {
    for (const p of parts) {
      const k = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, k);
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + p.age * 260, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * k + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    for (const t of texts) {
      ctx.globalAlpha = Math.max(0, 1 - t.age / t.life);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  return { burst, ring, floatText, update, draw };
}
