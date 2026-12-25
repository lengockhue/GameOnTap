/* =========================================================
   SoundFX — Lightweight Web Audio API Synthesizer
   No external audio files required; works completely offline.
   ========================================================= */

window.SoundFX = (function () {
  let ctx = null;
  let enabled = true;
  let lastHoverAt = 0;

  // Unlock Web Audio smoothly on first user interaction
  function unlock() {
    if (!ctx && enabled) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }
  window.addEventListener("pointerdown", unlock, { once: true, passive: true });
  window.addEventListener("keydown", unlock, { once: true, passive: true });

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.14, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled() {
      return enabled;
    },
    setEnabled(val) {
      enabled = Boolean(val);
    },
    toggle() {
      enabled = !enabled;
      if (enabled) this.click();
      return enabled;
    },
    click() {
      playTone(540, 0.06, "triangle", 0.08);
    },
    hover() {
      if (!enabled) return;
      const nowMs = performance.now();
      if (nowMs - lastHoverAt < 65) return;
      lastHoverAt = nowMs;
      const audio = ensureContext();
      if (!audio || audio.state !== "running") return;
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    },
    correct(streak = 1) {
      const boost = Math.min(streak - 1, 6) * 35;
      playTone(523.25 + boost, 0.12, "triangle", 0.14, 0);
      playTone(659.25 + boost, 0.16, "triangle", 0.14, 0.08);
      playTone(783.99 + boost, 0.22, "sine", 0.12, 0.16);
    },
    wrong() {
      playTone(240, 0.15, "sawtooth", 0.08, 0);
      playTone(185, 0.24, "sawtooth", 0.08, 0.12);
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        playTone(n, 0.26, "triangle", 0.15, i * 0.11);
      });
      playTone(1046.5, 0.55, "sine", 0.16, 0.48);
    },
  };
})();
