/* =========================================================
   ConfettiFX — Canvas Fireworks & Confetti Celebrations
   ========================================================= */

window.ConfettiFX = (function () {
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let particles = [];
  let animId = null;

  const COLORS = [
    "#7c3aed",
    "#ec4899",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#3b82f6",
    "#06b6d4",
  ];

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  window.addEventListener("resize", resize);
  resize();

  function spawnBurst(x, y, count = 45) {
    if (!ctx) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 5 + Math.random() * 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 12,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        shape: Math.random() > 0.35 ? "rect" : "circle",
      });
    }
    if (!animId) loop();
  }

  function loop() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gravity
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;

      if (p.shape === "rect") {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      animId = requestAnimationFrame(loop);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      animId = null;
    }
  }

  return {
    pop() {
      spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.38, 36);
    },
    celebrate() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      spawnBurst(w * 0.25, h * 0.35, 55);
      setTimeout(() => spawnBurst(w * 0.75, h * 0.32, 55), 180);
      setTimeout(() => spawnBurst(w * 0.5, h * 0.25, 70), 360);
    },
  };
})();
