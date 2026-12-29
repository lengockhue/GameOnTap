/* =========================================================
   ZepQuizEngine — Mô phỏng ZEP Quiz 2D (Bản Đồ Tổ Ong)
   - Nhân vật 2D di chuyển bằng phím mũi tên / WASD hoặc click chuột
   - Sân tổ ong lục giác ở trung tâm + các cây tổ ong có mũi tên cam ▼ xung quanh
   - Chạm cây tổ ong để mở câu hỏi từ bộ đề GV (SGK Tin 6–9, AI, Excel/Word)
   - Đổi Avatar, Xem điểm của tôi, Bảng xếp hạng & Nộp điểm lên Supabase
   ========================================================= */

window.ZepQuizEngine = (function () {
  const ZEP_AVATARS = [
    { id: "girl", emoji: "👧", label: "Học sinh nữ", color: "#ec4899" },
    { id: "boy", emoji: "👦", label: "Học sinh nam", color: "#3b82f6" },
    { id: "fox", emoji: "🦊", label: "Cáo nhỏ", color: "#f97316" },
    { id: "panda", emoji: "🐼", label: "Gấu trúc", color: "#10b981" },
    { id: "cat", emoji: "🐱", label: "Mèo con", color: "#eab308" },
    { id: "bot", emoji: "🤖", label: "Robot AI", color: "#6366f1" },
  ];

  let containerEl = null;
  let hooks = {};
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let keys = {};

  const W = 1040;
  const H = 560;

  const zState = {
    title: "THCS THUẬN QUÝ • ZEP QUIZ",
    playerName: "Học sinh",
    avatar: ZEP_AVATARS[0],
    px: W / 2,
    py: H / 2,
    targetX: null,
    targetY: null,
    speed: 3.8,
    walkTick: 0,
    trees: [], // { x, y, q, solved, wrongTried }
    decor: [],
    activeTreeIdx: -1,
    modalOpen: false,
    score: 0,
    honey: 0,
    answeredCount: 0,
    finished: false,
  };

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildMap(questions) {
    const qs = questions.slice(0, 8);
    // 8 beehive trees arranged around the central golden honeycomb (matching quiz.zep.us!)
    const positions = [
      { x: 255, y: 110 },
      { x: 165, y: 210 },
      { x: 145, y: 365 },
      { x: 245, y: 475 },
      { x: 785, y: 110 },
      { x: 880, y: 225 },
      { x: 890, y: 375 },
      { x: 785, y: 475 },
    ];

    zState.trees = qs.map((q, i) => ({
      x: positions[i % positions.length].x,
      y: positions[i % positions.length].y,
      q,
      solved: false,
      wrongTried: false,
    }));

    // Edge decorative trees, flowers & mushrooms
    zState.decor = [
      { type: "tree", x: 52, y: 185 },
      { type: "tree", x: 58, y: 430 },
      { type: "tree", x: 985, y: 155 },
      { type: "tree", x: 985, y: 310 },
      { type: "tree", x: 980, y: 465 },
      { type: "flower", x: 310, y: 445 },
      { type: "flower", x: 825, y: 295 },
      { type: "flower", x: 195, y: 295 },
      { type: "mushroom", x: 110, y: 470 },
      { type: "mushroom", x: 940, y: 260 },
      { type: "stump", x: 510, y: 34 },
      { type: "stump", x: 935, y: 410 },
    ];
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
  }

  function onKeyDown(e) {
    if (zState.modalOpen) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(e.key)) {
      keys[e.key.toLowerCase()] = true;
      zState.targetX = null;
      zState.targetY = null;
      if (e.key.startsWith("Arrow")) e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys[e.key.toLowerCase()] = false;
  }

  /* ==================== 2D PIXEL MEADOW RENDERER ==================== */
  function drawHex(cx, cy, r, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const hx = cx + r * Math.cos(a);
      const hy = cy + r * Math.sin(a) * 0.78;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function drawWorld(now) {
    if (!ctx) return;

    // 1. Bright meadow grass background
    ctx.fillStyle = "#5fb356";
    ctx.fillRect(0, 0, W, H);

    // Subtle grass blades pattern
    ctx.fillStyle = "#55a64d";
    for (let gx = 30; gx < W; gx += 75) {
      for (let gy = 30; gy < H; gy += 65) {
        ctx.fillRect(gx + ((gy * 7) % 19), gy, 4, 3);
      }
    }

    // 2. Earthy cliff corners (like ZEP map!)
    const drawCliff = (x, y, w, h) => {
      ctx.fillStyle = "#a76c42";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#8a5632";
      ctx.fillRect(x, y + h - 8, w, 8);
      ctx.strokeStyle = "#4d2f1a";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    };
    drawCliff(0, 0, 175, 58);
    drawCliff(0, 58, 95, 42);
    drawCliff(895, 480, 145, 80);

    // 3. Central Golden Honeycomb Platform (Signature ZEP Beehive!)
    const cx = W / 2;
    const cy = H / 2 + 12;
    const hexR = 23;
    for (let row = -3; row <= 3; row++) {
      const cols = 4 - Math.abs(row);
      for (let col = -cols; col <= cols; col++) {
        const hx = cx + col * (hexR * 1.72) + (Math.abs(row) % 2 ? 0 : 0);
        const hy = cy + row * (hexR * 1.18);
        drawHex(hx, hy, hexR, "#f4b95a", "#c9852f");
        drawHex(hx, hy, hexR * 0.68, "#e39c3b", "#d18b2d");
      }
    }

    // 3 Cream stepping pads around honeycomb
    [
      { x: cx - 125, y: cy - 108 },
      { x: cx + 125, y: cy - 108 },
      { x: cx + 140, y: cy + 102 },
    ].forEach((pad) => {
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y, 40, 26, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#efe3cd";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#b5a080";
      ctx.stroke();
    });

    // 4. Decorative trees, flowers, mushrooms
    zState.decor.forEach((d) => {
      if (d.type === "tree") {
        ctx.fillStyle = "#7c4a26";
        ctx.fillRect(d.x - 9, d.y + 12, 18, 22);
        ctx.beginPath();
        ctx.arc(d.x, d.y, 28, 0, Math.PI * 2);
        ctx.fillStyle = "#48993f";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(d.x - 6, d.y - 6, 20, 0, Math.PI * 2);
        ctx.fillStyle = "#76c453";
        ctx.fill();
      } else if (d.type === "flower") {
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        ctx.arc(d.x + 11, d.y + 7, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
        ctx.arc(d.x + 11, d.y + 7, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.type === "mushroom") {
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(d.x - 3, d.y, 6, 7);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 7, Math.PI, 0);
        ctx.fill();
      } else if (d.type === "stump") {
        ctx.fillStyle = "#854d27";
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 5. Beehive Quiz Trees with bouncing orange arrow ▼ & fluttering bee!
    const bob = Math.sin(now / 260) * 5;
    zState.trees.forEach((t, idx) => {
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 34, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = "#8c4b23";
      ctx.fillRect(t.x - 10, t.y + 12, 20, 22);

      // Foliage
      ctx.beginPath();
      ctx.arc(t.x, t.y - 2, 31, 0, Math.PI * 2);
      ctx.fillStyle = t.solved ? "#22c55e" : "#4ea83f";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(t.x - 6, t.y - 8, 22, 0, Math.PI * 2);
      ctx.fillStyle = t.solved ? "#86efac" : "#80d157";
      ctx.fill();

      // Beehive dome in center of tree
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 2, 16, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = t.solved ? "#fde047" : "#f59e0b";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#92400e";
      ctx.stroke();

      // Beehive entrance hole
      ctx.beginPath();
      ctx.arc(t.x, t.y + 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#451a03";
      ctx.fill();

      // Floating indicator above tree
      ctx.textAlign = "center";
      if (t.solved) {
        ctx.font = "900 18px Nunito, sans-serif";
        ctx.fillText("🍯✅", t.x, t.y - 38);
      } else {
        // Bouncing orange downward triangle ▼ (Exact ZEP Quiz marker!)
        const ay = t.y - 44 + bob;
        ctx.beginPath();
        ctx.moveTo(t.x - 12, ay - 10);
        ctx.lineTo(t.x + 12, ay - 10);
        ctx.lineTo(t.x, ay + 6);
        ctx.closePath();
        ctx.fillStyle = "#f97316";
        ctx.fill();
        ctx.strokeStyle = "#7c2d12";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Fluttering bee 🐝
        const bx = t.x + 24 + Math.cos(now / 220 + idx) * 5;
        const by = t.y - 18 + Math.sin(now / 180 + idx) * 4;
        ctx.font = "16px sans-serif";
        ctx.fillText("🐝", bx, by);
      }
    });

    // 6. Player Character with Name Tag above head (Exact ZEP look!)
    const walkBounce = zState.walkTick > 0 ? Math.abs(Math.sin(zState.walkTick * 0.35)) * 5 : 0;

    // Ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(zState.px, zState.py + 18, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Character body circle
    ctx.beginPath();
    ctx.arc(zState.px, zState.py - walkBounce, 18, 0, Math.PI * 2);
    ctx.fillStyle = zState.avatar.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Avatar emoji
    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(zState.avatar.emoji, zState.px, zState.py - walkBounce + 1);

    // Floating nickname pill above head
    ctx.font = "900 13px Nunito, sans-serif";
    const nameW = Math.max(46, ctx.measureText(zState.playerName).width + 14);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.beginPath();
    ctx.roundRect(zState.px - nameW / 2, zState.py - 42 - walkBounce, nameW, 20, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(zState.playerName, zState.px, zState.py - 32 - walkBounce);
  }

  function stepMovement() {
    if (zState.modalOpen || zState.finished) return;

    let dx = 0;
    let dy = 0;
    if (keys["arrowleft"] || keys["a"]) dx -= 1;
    if (keys["arrowright"] || keys["d"]) dx += 1;
    if (keys["arrowup"] || keys["w"]) dy -= 1;
    if (keys["arrowdown"] || keys["s"]) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      zState.px += (dx / len) * zState.speed;
      zState.py += (dy / len) * zState.speed;
      zState.walkTick += 1;
    } else if (zState.targetX !== null && zState.targetY !== null) {
      const rx = zState.targetX - zState.px;
      const ry = zState.targetY - zState.py;
      const dist = Math.hypot(rx, ry);
      if (dist > 5) {
        zState.px += (rx / dist) * zState.speed;
        zState.py += (ry / dist) * zState.speed;
        zState.walkTick += 1;
      } else {
        zState.targetX = null;
        zState.targetY = null;
        zState.walkTick = 0;
      }
    } else {
      zState.walkTick = 0;
    }

    zState.px = Math.max(36, Math.min(W - 36, zState.px));
    zState.py = Math.max(44, Math.min(H - 36, zState.py));

    // Check collision with any unsolved beehive tree
    for (let i = 0; i < zState.trees.length; i++) {
      const t = zState.trees[i];
      if (t.solved) continue;
      const d = Math.hypot(zState.px - t.x, zState.py - t.y);
      if (d < 46) {
        zState.targetX = null;
        zState.targetY = null;
        // Nudge character slightly away so it won't immediately re-trigger on close
        const ang = Math.atan2(zState.py - t.y, zState.px - t.x);
        zState.px = t.x + Math.cos(ang) * 56;
        zState.py = t.y + Math.sin(ang) * 56;
        openTreeQuestion(i);
        break;
      }
    }
  }

  function loop(now) {
    stepMovement();
    drawWorld(now);
    rafId = requestAnimationFrame(loop);
  }

  /* ==================== ZEP QUIZ QUESTION MODAL ==================== */
  function openTreeQuestion(treeIdx) {
    const t = zState.trees[treeIdx];
    if (!t || t.solved) return;
    zState.activeTreeIdx = treeIdx;
    zState.modalOpen = true;
    keys = {};
    window.SoundFX.click();

    const q = t.q;
    const letters = ["A", "B", "C", "D"];
    const overlay = document.getElementById("zep-overlay");
    overlay.classList.remove("hidden");
    overlay.innerHTML = `
      <div class="zep-q-card">
        <div class="zep-q-top">
          <span class="q-part-tag" style="margin:0;">🐝 Tổ ong số ${treeIdx + 1} / ${zState.trees.length}</span>
          <button type="button" class="modal-close" id="zep-q-close">✕</button>
        </div>
        <h3 class="q-text" style="margin:14px 0 16px;">${esc(q.question)}</h3>
        <div class="options-grid">
          ${q.options
            .map(
              (opt, idx) => `
            <button type="button" class="option-btn" data-zq-opt="${idx}">
              <span class="option-letter">${letters[idx]}</span>
              <span>${esc(opt)}</span>
            </button>
          `
            )
            .join("")}
        </div>
        <div id="zep-q-fb"></div>
      </div>
    `;

    const closeModal = () => {
      overlay.classList.add("hidden");
      zState.modalOpen = false;
    };

    document.getElementById("zep-q-close").addEventListener("click", closeModal);

    let done = false;
    overlay.querySelectorAll("[data-zq-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (done) return;
        done = true;
        const chosen = Number(btn.dataset.zqOpt);
        const ok = chosen === q.answer;

        overlay.querySelectorAll("[data-zq-opt]").forEach((b) => {
          b.disabled = true;
          const idx = Number(b.dataset.zqOpt);
          if (idx === q.answer) b.classList.add("correct");
          else if (idx === chosen && !ok) b.classList.add("wrong");
        });

        if (ok) {
          t.solved = true;
          zState.honey += 1;
          zState.score += 100;
          window.SoundFX.correct(zState.honey);
          window.ConfettiFX.pop();
          updateZepHud();
        } else {
          t.wrongTried = true;
          window.SoundFX.wrong();
        }

        const allSolved = zState.trees.every((tr) => tr.solved);
        document.getElementById("zep-q-fb").innerHTML = `
          <div class="feedback-box ${ok ? "correct" : "wrong"}">
            <div class="feedback-title">${ok ? "🍯 Tuyệt vời! Thu hoạch +1 Hũ Mật Ong (+100 điểm)!" : "🐝 Ong đốt rồi! Xem giải thích rồi quay lại thử tổ ong này sau nhé:"}</div>
            <p class="feedback-explain">${esc(q.explain || "")}</p>
          </div>
          <div class="next-row">
            <button type="button" class="btn-next" id="zep-q-cont">${allSolved ? "🏆 Hoàn thành bản đồ!" : "Tiếp tục khám phá →"}</button>
          </div>
        `;

        document.getElementById("zep-q-cont").addEventListener("click", () => {
          window.SoundFX.click();
          closeModal();
          if (allSolved) showZepVictory();
        });
      });
    });
  }

  function showZepVictory() {
    zState.finished = true;
    zState.modalOpen = true;
    window.SoundFX.victory();
    window.ConfettiFX.celebrate();

    const user = window.AuthRBAC ? window.AuthRBAC.getUser() : null;
    const defName = user && !user.isGuest ? user.full_name : zState.playerName;
    const defCls = user && !user.isGuest ? user.class_name : "";

    const overlay = document.getElementById("zep-overlay");
    overlay.classList.remove("hidden");
    overlay.innerHTML = `
      <div class="zep-q-card" style="text-align:center;">
        <div style="font-size:60px;">🏆🍯🐝</div>
        <h2 class="tug-lobby-title" style="margin:6px 0;">Chinh Phục Bản Đồ Tổ Ong ZEP!</h2>
        <p style="font-weight:700; color:var(--text-muted); margin:0 0 16px;">
          Xuất sắc! Em đã thu hoạch đủ <strong>${zState.honey}/${zState.trees.length} hũ mật ong</strong> với <strong>${zState.score} điểm</strong>!
        </p>
        <div class="result-submit-cloud" id="zep-sub-box">
          <div style="font-size:13.5px; font-weight:900; color:#047857;">📤 Nộp điểm ZEP Quiz lên Bảng Điểm Lớp Thầy Khuê:</div>
          <div class="result-submit-row">
            <input type="text" id="zep-sub-name" class="teacher-input" placeholder="Họ và tên..." value="${esc(defName)}" />
            <input type="text" id="zep-sub-cls" class="teacher-input" placeholder="Lớp (9.1)" value="${esc(defCls)}" style="max-width:120px;" />
            <button type="button" class="btn-tile-start" id="zep-btn-sub" style="width:auto; padding:9px 16px;">☁️ Nộp điểm</button>
          </div>
        </div>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-top:14px;">
          <button type="button" class="btn-cta-3d" id="zep-replay" style="width:auto; padding:11px 24px;">🔄 Chơi lại bản đồ</button>
          <button type="button" class="btn-outline" id="zep-exit-home">🏠 Về trang chủ</button>
        </div>
      </div>
    `;

    const subBtn = document.getElementById("zep-btn-sub");
    if (subBtn && window.LiveClassroom) {
      subBtn.addEventListener("click", async () => {
        const sName = (document.getElementById("zep-sub-name").value || "").trim();
        const sCls = (document.getElementById("zep-sub-cls").value || "").trim();
        if (!sName) return;
        subBtn.disabled = true;
        try {
          await window.LiveClassroom.submitClassScore({
            studentName: sName,
            className: sCls,
            gameTitle: `ZEP Quiz (${zState.title})`,
            score: zState.score,
            maxScore: zState.trees.length * 100,
            correctCount: zState.honey,
            totalQuestions: zState.trees.length,
          });
          window.SoundFX.correct(2);
          document.getElementById("zep-sub-box").innerHTML = `<div style="font-weight:900; color:#15803d;">✅ Đã nộp điểm của ${esc(sName)} thành công!</div>`;
        } catch (err) {
          subBtn.disabled = false;
          hooks.showToast(`❌ ${err.message}`);
        }
      });
    }

    document.getElementById("zep-replay").addEventListener("click", () => {
      window.SoundFX.click();
      open(containerEl, hooks);
    });
    document.getElementById("zep-exit-home").addEventListener("click", () => {
      window.SoundFX.click();
      stopLoop();
      if (hooks.onExit) hooks.onExit();
    });
  }

  function updateZepHud() {
    const scoreEl = document.getElementById("zep-score-pill");
    if (scoreEl) scoreEl.textContent = `☑️ Điểm của tôi: ${zState.score} • 🍯 ${zState.honey}/${zState.trees.length}`;
  }

  function openAvatarPicker() {
    zState.modalOpen = true;
    const overlay = document.getElementById("zep-overlay");
    overlay.classList.remove("hidden");
    overlay.innerHTML = `
      <div class="zep-q-card" style="max-width:460px; text-align:center;">
        <div class="zep-q-top">
          <strong>🎨 Chọn Avatar &amp; Tên Nhân Vật ZEP</strong>
          <button type="button" class="modal-close" id="zep-av-close">✕</button>
        </div>
        <input type="text" id="zep-name-edit" class="teacher-input" value="${esc(zState.playerName)}" placeholder="Tên hiển thị trên đầu nhân vật..." style="margin:12px 0;" />
        <div class="zep-av-grid">
          ${ZEP_AVATARS.map(
            (av) => `
            <button type="button" class="zep-av-item ${zState.avatar.id === av.id ? "active" : ""}" data-zav="${av.id}">
              <span style="font-size:32px;">${av.emoji}</span>
              <span>${av.label}</span>
            </button>
          `
          ).join("")}
        </div>
        <button type="button" class="btn-tile-start" id="zep-av-save" style="width:100%; padding:10px; font-size:14px; margin-top:12px;">✅ Lưu nhân vật</button>
      </div>
    `;

    const close = () => {
      overlay.classList.add("hidden");
      zState.modalOpen = false;
    };
    document.getElementById("zep-av-close").addEventListener("click", close);
    overlay.querySelectorAll("[data-zav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        zState.avatar = ZEP_AVATARS.find((a) => a.id === btn.dataset.zav) || ZEP_AVATARS[0];
        overlay.querySelectorAll("[data-zav]").forEach((b) =>
          b.classList.toggle("active", b.dataset.zav === zState.avatar.id)
        );
      });
    });
    document.getElementById("zep-av-save").addEventListener("click", () => {
      window.SoundFX.click();
      const v = document.getElementById("zep-name-edit").value.trim();
      if (v) zState.playerName = v.slice(0, 24);
      close();
    });
  }

  /* ==================== MOUNT ZEP WORLD ==================== */
  function open(container, opts = {}) {
    stopLoop();
    containerEl = container;
    hooks = opts;

    const user = window.AuthRBAC ? window.AuthRBAC.getUser() : null;
    zState.playerName = user && !user.isGuest ? user.full_name.split(" ").slice(-2).join(" ") : "HS Thuận Quý";
    const seed = hooks.getQuestions ? hooks.getQuestions() : { title: "THCS THUẬN QUÝ", questions: [] };
    zState.title = seed.title || "THCS THUẬN QUÝ • ZEP QUIZ";
    zState.px = W / 2;
    zState.py = H / 2 + 12;
    zState.targetX = null;
    zState.targetY = null;
    zState.score = 0;
    zState.honey = 0;
    zState.modalOpen = false;
    zState.finished = false;
    keys = {};

    buildMap(seed.questions || []);

    containerEl.innerHTML = `
      <div class="zep-shell">
        <div class="zep-topbar">
          <div class="zep-title-wrap">
            <span class="zep-q-icon">Q</span>
            <strong>THCS THUẬN QUÝ • ${esc(zState.title.toUpperCase())}</strong>
          </div>
          <div class="zep-top-right">
            <button type="button" class="zep-pill-pink" id="zep-btn-avatar">🎨 Avatar của tôi</button>
            <button type="button" class="zep-pill-blue" id="zep-score-pill">☑️ Điểm của tôi: 0 • 🍯 0/${zState.trees.length}</button>
          </div>
        </div>

        <div class="zep-stage">
          <div class="zep-floating-hint">
            🐝 Dùng phím <strong>Mũi tên / WASD</strong> hoặc <strong>Nhấn chuột vào cây tổ ong (▼)</strong> để di chuyển &amp; trả lời câu hỏi thu mật ong!
          </div>
          <canvas id="zep-canvas" width="${W}" height="${H}"></canvas>
          <div class="zep-overlay hidden" id="zep-overlay"></div>
        </div>
      </div>
    `;

    canvas = document.getElementById("zep-canvas");
    ctx = canvas.getContext("2d");

    // Click / tap on canvas to walk directly to that spot or tree!
    canvas.addEventListener("pointerdown", (e) => {
      if (zState.modalOpen || zState.finished) return;
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * W;
      const sy = ((e.clientY - rect.top) / rect.height) * H;
      zState.targetX = sx;
      zState.targetY = sy;
      window.SoundFX.click();
    });

    document.getElementById("zep-btn-avatar").addEventListener("click", () => {
      window.SoundFX.click();
      openAvatarPicker();
    });

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    rafId = requestAnimationFrame(loop);
  }

  return {
    open,
    stop: stopLoop,
  };
})();
