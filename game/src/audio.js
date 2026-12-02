// Riftwell Harvest — sound. Every effect is a small WebAudio synth voice;
// no audio files are loaded, so the game stays fully offline.
export function createSound() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  // A short oscillator blip with a pitch slide and a decay envelope.
  function blip(freqFrom, freqTo, seconds, type, volume) {
    const c = ensure();
    if (!c || !master || muted) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + seconds);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    } catch (e) {
      // Headless or locked-down audio must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shard(inRing, combo) {
      const base = inRing ? 740 : 520;
      blip(base + Math.min(combo, 20) * 14, base * 1.6, 0.14, 'sine', 0.5);
    },
    fling() {
      blip(300, 980, 0.28, 'triangle', 0.5);
    },
    dash() {
      blip(220, 90, 0.18, 'sawtooth', 0.35);
    },
    hit() {
      blip(180, 40, 0.4, 'square', 0.5);
    },
    wave() {
      blip(392, 587, 0.3, 'sine', 0.4);
      setTimeout(() => blip(587, 784, 0.3, 'sine', 0.35), 140);
    },
    pulseWarn() {
      blip(980, 980, 0.1, 'square', 0.3);
      setTimeout(() => blip(980, 980, 0.1, 'square', 0.3), 180);
    },
    over() {
      blip(392, 392, 0.25, 'triangle', 0.45);
      setTimeout(() => blip(311, 311, 0.25, 'triangle', 0.45), 220);
      setTimeout(() => blip(233, 110, 0.6, 'triangle', 0.5), 440);
    },
  };
}
