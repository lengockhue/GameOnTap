/* =========================================================
   QuizizzEngine — Mô hình Quizizz Chuẩn (Self-Paced + Power-ups)
   - Xáo trộn câu hỏi riêng cho từng học sinh (tự làm theo tốc độ riêng)
   - 4 Power-ups đặc trưng: 50/50, x2 Điểm, Khiên Streak, Đóng băng thời gian
   - Phản hồi Meme vui nhộn + Câu hỏi Chuộc Lỗi (Redemption Question)
   - Vòng tròn % Thành thạo (Mastery %) + Phòng Quizizz Live (Supabase)
   ========================================================= */

window.QuizizzEngine = (function () {
  const MEMES_OK = [
    { emoji: "🧠⚡", text: "Não to siêu cấp! Quá đỉnh luôn!" },
    { emoji: "🚀🔥", text: "Đỉnh của chóp! Không gì cản nổi!" },
    { emoji: "😎✨", text: "Chuẩn không cần chỉnh! 10 điểm thanh lịch!" },
    { emoji: "🏆🎯", text: "Bách phát bách trúng! Thầy Khuê tự hào!" },
  ];
  const MEMES_BAD = [
    { emoji: "😅💪", text: "Hơi trượt một tí! Câu sau gỡ lại gấp đôi nhé!" },
    { emoji: "🤔📚", text: "Ôi suýt đúng! Nhớ xem giải thích để không nhầm nữa!" },
    { emoji: "🌱✨", text: "Sai một lần để nhớ mãi — cố lên nào!" },
  ];

  let containerEl = null;
  let hooks = {};
  let channel = null;
  let pollId = null;
  let qTimerId = null;

  const qState = {
    mode: "hub", // hub | solo | live_player | live_host
    room: null,
    players: [],
    myPlayer: null,
    questions: [],
    qIndex: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    maxStreak: 0,
    wrongIndices: [],
    history: [], // { q, chosen, ok }
    answered: false,
    timeLeft: 25,
    frozen: false,
    doubleActive: false,
    shieldActive: false,
    redemptionDone: false,
    inRedemption: false,
    redemptionQIdx: -1,
    powerups: {
      fifty: 1,
      double: 1,
      shield: 1,
      freeze: 1,
    },
  };

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sb() {
    return window.LiveClassroom ? window.LiveClassroom.getClient() : null;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function stopAll() {
    if (qTimerId) {
      clearInterval(qTimerId);
      qTimerId = null;
    }
    if (pollId) {
      clearInterval(pollId);
      pollId = null;
    }
    const client = sb();
    if (channel && client) {
      client.removeChannel(channel);
      channel = null;
    }
  }

  function resetRun(questions, mode = "solo") {
    stopAll();
    qState.mode = mode;
    qState.questions = shuffle(questions); // Self-paced shuffled per student!
    qState.qIndex = 0;
    qState.score = 0;
    qState.correctCount = 0;
    qState.streak = 0;
    qState.maxStreak = 0;
    qState.wrongIndices = [];
    qState.history = [];
    qState.answered = false;
    qState.frozen = false;
    qState.doubleActive = false;
    qState.shieldActive = false;
    qState.redemptionDone = false;
    qState.inRedemption = false;
    qState.redemptionQIdx = -1;
    qState.powerups = { fifty: 1, double: 1, shield: 1, freeze: 1 };
  }

  /* ==================== 1. HUB (STUDENT PIN + SOLO PLAY) ==================== */
  function renderHub(prefillPin = "") {
    stopAll();
    qState.mode = "hub";
    const user = window.AuthRBAC ? window.AuthRBAC.getUser() : null;
    const defName = user && !user.isGuest ? user.full_name : "";
    const defCls = user && !user.isGuest ? user.class_name : "";

    containerEl.innerHTML = `
      <div class="qz-hub">
        <div class="qz-hero">
          <div class="qz-logo-big">Quizizz</div>
          <h1 class="qz-title">Đấu Trường Tự Tốc Độ &amp; Power-ups</h1>
          <p class="qz-sub">
            Trả lời theo tốc độ riêng của em • Kích hoạt vật phẩm <strong>50/50, x2 Điểm, Khiên Streak, Đóng băng</strong> • Có cơ hội <strong>Chuộc lỗi</strong> cuối bài!
          </p>
        </div>

        <div class="qz-hub-card">
          <form id="qz-join-form" class="kh-form">
            <div class="teacher-label" style="text-align:center; font-size:15px; color:#461a42;">
              🔑 Tham gia phòng Quizizz của Thầy (nhập Mã 6 số):
            </div>
            <input
              type="text"
              id="qz-pin-in"
              class="kh-pin-field"
              style="border-color:#9333ea; color:#461a42;"
              placeholder="Nhập mã phòng (vd: 739 204)"
              value="${esc(prefillPin)}"
              maxlength="8"
              required
            />
            <div class="kh-two-col">
              <input type="text" id="qz-name-in" class="teacher-input" placeholder="Họ và tên học sinh..." value="${esc(defName)}" required />
              <input type="text" id="qz-cls-in" class="teacher-input" placeholder="Lớp (vd: 9.1)" value="${esc(defCls)}" />
            </div>
            <button type="submit" class="qz-btn-main" id="qz-btn-join">🚀 Tham gia phòng Quizizz</button>
          </form>

          <div class="qz-or-divider"><span>HOẶC TỰ LUYỆN TẬP NGAY</span></div>

          <button type="button" class="qz-btn-solo" id="qz-btn-solo">
            ⚡ Bắt đầu tự chơi Quizizz (Có đủ 4 Power-ups &amp; Chuộc lỗi!)
          </button>
        </div>
      </div>
    `;

    document.getElementById("qz-join-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pin = (document.getElementById("qz-pin-in").value || "").replace(/\s+/g, "");
      const name = (document.getElementById("qz-name-in").value || "").trim();
      const cls = (document.getElementById("qz-cls-in").value || "").trim();
      if (!pin || !name) return;

      const btn = document.getElementById("qz-btn-join");
      btn.disabled = true;
      btn.textContent = "⏳ Đang vào phòng Quizizz...";
      try {
        await joinLiveQuizizz(pin, name, cls);
      } catch (err) {
        hooks.showToast(`❌ ${err.message}`);
        btn.disabled = false;
        btn.textContent = "🚀 Tham gia phòng Quizizz";
      }
    });

    document.getElementById("qz-btn-solo").addEventListener("click", () => {
      window.SoundFX.click();
      const seed = hooks.getQuestions ? hooks.getQuestions() : { title: "Quizizz Ôn Tập", questions: [] };
      if (!seed.questions.length) {
        hooks.showToast("Chưa có câu hỏi để chơi!");
        return;
      }
      qState.room = { title: seed.title, code: "SOLO" };
      resetRun(seed.questions.slice(0, 10), "solo");
      renderQuestion();
    });
  }

  /* ==================== 2. SELF-PACED QUESTION SCREEN + POWER-UPS ==================== */
  function renderQuestion() {
    if (qTimerId) {
      clearInterval(qTimerId);
      qTimerId = null;
    }

    // Check if finished main queue -> offer Redemption Question!
    if (!qState.inRedemption && qState.qIndex >= qState.questions.length) {
      if (!qState.redemptionDone && qState.wrongIndices.length > 0) {
        renderRedemptionPicker();
        return;
      }
      renderSummary();
      return;
    }

    const q = qState.inRedemption
      ? qState.questions[qState.redemptionQIdx]
      : qState.questions[qState.qIndex];

    qState.answered = false;
    qState.timeLeft = 25;
    qState.frozen = false;

    const total = qState.questions.length;
    const pct = qState.inRedemption ? 100 : Math.round((qState.qIndex / total) * 100);
    const cardColors = ["#2d70ae", "#2d9da6", "#efa929", "#d5546d"];

    containerEl.innerHTML = `
      <div class="qz-arena">
        <!-- Top Quizizz HUD -->
        <div class="qz-hud">
          <div class="qz-hud-left">
            <span class="qz-pill-dark">${qState.inRedemption ? "🔁 CÂU HỎI CHUỘC LỖI!" : `Câu ${qState.qIndex + 1} / ${total}`}</span>
            <span class="qz-pill-streak">🔥 Chuỗi ${qState.streak}</span>
            ${qState.doubleActive ? '<span class="qz-pill-boost">⭐ x2 ĐANG BẬT</span>' : ""}
            ${qState.shieldActive ? '<span class="qz-pill-boost">🛡️ KHIÊN BẢO VỆ</span>' : ""}
          </div>
          <div class="qz-hud-right">
            <span class="qz-pill-timer" id="qz-timer">⏱️ ${qState.timeLeft}s</span>
            <span class="qz-pill-score">🎯 ${qState.score} đ</span>
          </div>
        </div>

        <div class="qz-progress-track">
          <div class="qz-progress-fill" style="width:${pct}%"></div>
        </div>

        <!-- Question Card -->
        <div class="qz-question-box">
          <div class="qz-q-meta">${esc(q.partLabel || qState.room?.title || "Quizizz")}</div>
          <h2 class="qz-q-text">${esc(q.question)}</h2>
        </div>

        <!-- 4 Quizizz Colored Answer Tiles -->
        <div class="qz-options-grid">
          ${q.options
            .map(
              (opt, idx) => `
            <button type="button" class="qz-opt-card" data-qz-opt="${idx}" style="background:${cardColors[idx]};">
              <span class="qz-opt-num">${idx + 1}</span>
              <span class="qz-opt-text">${esc(opt)}</span>
            </button>
          `
            )
            .join("")}
        </div>

        <!-- Power-ups Dock (Signature Quizizz feature!) -->
        <div class="qz-powerup-dock">
          <span class="qz-pu-label">⚡ Power-ups:</span>
          <button type="button" class="qz-pu-btn" id="pu-fifty" ${qState.powerups.fifty <= 0 ? "disabled" : ""}>
            🎯 50/50 <small>(${qState.powerups.fifty})</small>
          </button>
          <button type="button" class="qz-pu-btn ${qState.doubleActive ? "active" : ""}" id="pu-double" ${qState.powerups.double <= 0 || qState.doubleActive ? "disabled" : ""}>
            🔥 x2 Điểm <small>(${qState.powerups.double})</small>
          </button>
          <button type="button" class="qz-pu-btn ${qState.shieldActive ? "active" : ""}" id="pu-shield" ${qState.powerups.shield <= 0 || qState.shieldActive ? "disabled" : ""}>
            🛡️ Khiên Streak <small>(${qState.powerups.shield})</small>
          </button>
          <button type="button" class="qz-pu-btn ${qState.frozen ? "active" : ""}" id="pu-freeze" ${qState.powerups.freeze <= 0 || qState.frozen ? "disabled" : ""}>
            ❄️ Đóng băng <small>(${qState.powerups.freeze})</small>
          </button>
        </div>

        <div id="qz-meme-slot"></div>
      </div>
    `;

    // Start countdown timer
    qTimerId = setInterval(() => {
      if (qState.answered || qState.frozen) return;
      qState.timeLeft -= 1;
      const tEl = document.getElementById("qz-timer");
      if (tEl) tEl.textContent = `⏱️ ${Math.max(0, qState.timeLeft)}s`;
      if (qState.timeLeft <= 0) {
        clearInterval(qTimerId);
        qTimerId = null;
        handleAnswer(-1, q);
      }
    }, 1000);

    // Bind Power-ups
    document.getElementById("pu-fifty").addEventListener("click", () => {
      if (qState.answered || qState.powerups.fifty <= 0) return;
      qState.powerups.fifty -= 1;
      window.SoundFX.correct(1);
      const wrongs = shuffle([0, 1, 2, 3].filter((i) => i !== q.answer)).slice(0, 2);
      wrongs.forEach((idx) => {
        const b = containerEl.querySelector(`[data-qz-opt="${idx}"]`);
        if (b) {
          b.disabled = true;
          b.style.opacity = "0.2";
        }
      });
      const btn = document.getElementById("pu-fifty");
      btn.disabled = true;
      btn.innerHTML = `🎯 50/50 <small>(0)</small>`;
      hooks.showToast("🎯 Power-up 50/50: Đã loại bỏ 2 phương án sai!");
    });

    document.getElementById("pu-double").addEventListener("click", () => {
      if (qState.answered || qState.powerups.double <= 0 || qState.doubleActive) return;
      qState.powerups.double -= 1;
      qState.doubleActive = true;
      window.SoundFX.correct(2);
      const btn = document.getElementById("pu-double");
      btn.disabled = true;
      btn.classList.add("active");
      btn.innerHTML = `🔥 x2 Điểm <small>(Bật)</small>`;
      hooks.showToast("🔥 Power-up x2 Điểm đã kích hoạt cho câu này!");
    });

    document.getElementById("pu-shield").addEventListener("click", () => {
      if (qState.answered || qState.powerups.shield <= 0 || qState.shieldActive) return;
      qState.powerups.shield -= 1;
      qState.shieldActive = true;
      window.SoundFX.correct(2);
      const btn = document.getElementById("pu-shield");
      btn.disabled = true;
      btn.classList.add("active");
      btn.innerHTML = `🛡️ Khiên Streak <small>(Bật)</small>`;
      hooks.showToast("🛡️ Khiên bảo vệ chuỗi Streak đang hoạt động!");
    });

    document.getElementById("pu-freeze").addEventListener("click", () => {
      if (qState.answered || qState.powerups.freeze <= 0 || qState.frozen) return;
      qState.powerups.freeze -= 1;
      qState.frozen = true;
      window.SoundFX.correct(2);
      const btn = document.getElementById("pu-freeze");
      btn.disabled = true;
      btn.classList.add("active");
      btn.innerHTML = `❄️ Đóng băng <small>(Bật)</small>`;
      const tEl = document.getElementById("qz-timer");
      if (tEl) tEl.textContent = `❄️ ${qState.timeLeft}s`;
      hooks.showToast("❄️ Đã đóng băng đồng hồ cho câu này!");
    });

    // Bind Answer Clicks
    containerEl.querySelectorAll("[data-qz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (qState.answered) return;
        handleAnswer(Number(btn.dataset.qzOpt), q);
      });
    });
  }

  function handleAnswer(chosen, q) {
    if (qState.answered) return;
    qState.answered = true;
    if (qTimerId) {
      clearInterval(qTimerId);
      qTimerId = null;
    }

    const ok = chosen === q.answer;
    let gained = 0;

    containerEl.querySelectorAll("[data-qz-opt]").forEach((b) => {
      b.disabled = true;
      const idx = Number(b.dataset.qzOpt);
      if (idx === q.answer) b.classList.add("qz-correct");
      else if (idx === chosen && !ok) b.classList.add("qz-wrong");
      else b.style.opacity = "0.38";
    });

    if (ok) {
      const speedBonus = Math.round((Math.max(0, qState.timeLeft) / 25) * 400);
      const base = 600 + speedBonus;
      const mult = qState.doubleActive ? 2 : 1;
      gained = base * mult + Math.min(qState.streak, 4) * 50;
      qState.score += gained;
      qState.correctCount += 1;
      qState.streak += 1;
      if (qState.streak > qState.maxStreak) qState.maxStreak = qState.streak;
      window.SoundFX.correct(qState.streak);
      if (qState.streak >= 3) window.ConfettiFX.pop();
    } else {
      if (qState.shieldActive) {
        qState.shieldActive = false;
        hooks.showToast("🛡️ Khiên Streak đã cứu chuỗi trả lời đúng của em!");
      } else {
        qState.streak = 0;
      }
      if (!qState.inRedemption) {
        qState.wrongIndices.push(qState.qIndex);
      }
      window.SoundFX.wrong();
    }

    qState.doubleActive = false;

    if (!qState.inRedemption) {
      qState.history.push({ q, chosen, ok });
    } else if (ok) {
      // Update history item on successful redemption
      const h = qState.history[qState.redemptionQIdx];
      if (h) {
        h.ok = true;
        h.chosen = chosen;
        h.redeemed = true;
      }
    }

    // Sync to Supabase Live Room if in live_player mode
    if (qState.mode === "live_player" && qState.myPlayer) {
      const client = sb();
      const totalAnswered = qState.inRedemption ? qState.questions.length : qState.qIndex + 1;
      const finished = qState.inRedemption || (qState.qIndex + 1 >= qState.questions.length && qState.wrongIndices.length === 0);
      if (client) {
        client
          .from("live_players")
          .update({
            score: qState.score,
            correct_count: qState.correctCount,
            streak: qState.streak,
            total_answered: totalAnswered,
            finished,
            updated_at: new Date().toISOString(),
          })
          .eq("id", qState.myPlayer.id);
      }
    }

    const meme = ok
      ? MEMES_OK[Math.floor(Math.random() * MEMES_OK.length)]
      : MEMES_BAD[Math.floor(Math.random() * MEMES_BAD.length)];

    const slot = document.getElementById("qz-meme-slot");
    slot.innerHTML = `
      <div class="qz-meme-banner ${ok ? "ok" : "bad"}">
        <div class="qz-meme-left">
          <span class="qz-meme-emoji">${meme.emoji}</span>
          <div>
            <div class="qz-meme-title">${ok ? `Chính xác! +${gained} điểm` : chosen === -1 ? "Hết giờ mất rồi!" : "Chưa chính xác!"}</div>
            <div class="qz-meme-text">${meme.text}${q.explain ? ` • 💡 ${esc(q.explain)}` : ""}</div>
          </div>
        </div>
        <button type="button" class="qz-btn-next" id="qz-btn-next">Tiếp tục →</button>
      </div>
    `;

    document.getElementById("qz-btn-next").addEventListener("click", () => {
      window.SoundFX.click();
      if (qState.inRedemption) {
        qState.inRedemption = false;
        qState.redemptionDone = true;
        renderSummary();
      } else {
        qState.qIndex += 1;
        renderQuestion();
      }
    });
  }

  /* ==================== 3. REDEMPTION QUESTION (CÂU HỎI CHUỘC LỖI) ==================== */
  function renderRedemptionPicker() {
    window.SoundFX.correct(2);
    containerEl.innerHTML = `
      <div class="qz-arena" style="text-align:center;">
        <div style="font-size:54px; margin-bottom:6px;">🔁✨</div>
        <h2 style="margin:0 0 8px; font-size:28px; font-weight:900; color:#fde047;">Cơ Hội Chuộc Lỗi (Redemption)!</h2>
        <p style="margin:0 auto 20px; max-width:540px; color:#e2e8f0; font-weight:700;">
          Em đã có ${qState.wrongIndices.length} câu làm chưa đúng. Hãy chọn <strong>1 câu</strong> bên dưới để làm lại và cộng thêm điểm + nâng % Thành thạo!
        </p>
        <div class="qz-redemp-grid">
          ${qState.wrongIndices
            .slice(0, 3)
            .map(
              (wIdx, n) => `
            <button type="button" class="qz-redemp-card" data-redemp-idx="${wIdx}">
              <span class="qz-redemp-tag">🔁 Câu chuộc lỗi #${n + 1}</span>
              <span class="qz-redemp-q">${esc(qState.questions[wIdx].question.slice(0, 85))}${qState.questions[wIdx].question.length > 85 ? "..." : ""}</span>
            </button>
          `
            )
            .join("")}
        </div>
        <button type="button" class="qz-link-skip" id="qz-skip-redemp">Bỏ qua, xem tổng kết ngay →</button>
      </div>
    `;

    containerEl.querySelectorAll("[data-redemp-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        qState.inRedemption = true;
        qState.redemptionQIdx = Number(btn.dataset.redempIdx);
        renderQuestion();
      });
    });

    document.getElementById("qz-skip-redemp").addEventListener("click", () => {
      window.SoundFX.click();
      qState.redemptionDone = true;
      renderSummary();
    });
  }

  /* ==================== 4. SUMMARY (MASTERY % RING + REVIEW ALL QUESTIONS) ==================== */
  function renderSummary() {
    stopAll();
    const total = qState.questions.length;
    const mastery = total > 0 ? Math.round((qState.correctCount / total) * 100) : 0;

    if (mastery >= 50) {
      window.SoundFX.victory();
      window.ConfettiFX.celebrate();
    }

    // Auto-submit score if in live_player mode
    if (qState.mode === "live_player" && qState.myPlayer && window.LiveClassroom) {
      window.LiveClassroom.submitClassScore({
        studentName: qState.myPlayer.player_name,
        className: qState.myPlayer.class_name,
        gameTitle: `Quizizz Live (${qState.room?.title || "Ôn tập"})`,
        score: qState.score,
        maxScore: total * 1000,
        correctCount: qState.correctCount,
        totalQuestions: total,
      }).catch(() => {});
    }

    const user = window.AuthRBAC ? window.AuthRBAC.getUser() : null;
    const defName = qState.myPlayer ? qState.myPlayer.player_name : user && !user.isGuest ? user.full_name : "";
    const defCls = qState.myPlayer ? qState.myPlayer.class_name : user && !user.isGuest ? user.class_name : "";

    containerEl.innerHTML = `
      <div class="qz-summary">
        <div class="qz-sum-top">
          <div class="qz-mastery-ring" style="--m-pct:${mastery}%;">
            <div class="qz-mastery-inner">
              <strong>${mastery}%</strong>
              <span>Thành thạo</span>
            </div>
          </div>
          <div class="qz-sum-stats">
            <h2 style="margin:0 0 8px; font-size:26px; font-weight:900; color:#461a42;">🎉 Tổng Kết Quizizz!</h2>
            <div class="qz-sum-chips">
              <div class="qz-sum-chip">🎯 Điểm: <strong>${qState.score}</strong></div>
              <div class="qz-sum-chip">✅ Đúng: <strong>${qState.correctCount}/${total}</strong></div>
              <div class="qz-sum-chip">🔥 Chuỗi max: <strong>${qState.maxStreak}</strong></div>
            </div>
          </div>
        </div>

        ${
          qState.mode === "solo"
            ? `
          <div class="result-submit-cloud" id="qz-submit-cloud">
            <div style="font-size:13.5px; font-weight:900; color:#047857;">📤 Nộp kết quả Quizizz lên Bảng Điểm Lớp Thầy Khuê:</div>
            <div class="result-submit-row">
              <input type="text" id="qz-sub-name" class="teacher-input" placeholder="Họ và tên..." value="${esc(defName)}" />
              <input type="text" id="qz-sub-cls" class="teacher-input" placeholder="Lớp (9.1)" value="${esc(defCls)}" style="max-width:120px;" />
              <button type="button" class="btn-tile-start" id="qz-btn-sub" style="width:auto; padding:9px 16px;">☁️ Nộp điểm</button>
            </div>
          </div>
        `
            : `<div class="share-bank-pill" style="margin:14px 0; text-align:center;">✅ Kết quả đã được đồng bộ lên Bảng Điểm Lớp Thầy Lê Ngọc Khuê!</div>`
        }

        <div class="qz-review-list">
          <div class="teacher-label" style="margin-bottom:6px;">📋 Xem lại từng câu đã làm:</div>
          ${qState.history
            .map(
              (h, i) => `
            <div class="qz-rev-item ${h.ok ? "ok" : "bad"}">
              <div><strong>Câu ${i + 1}:</strong> ${esc(h.q.question)} ${h.redeemed ? '<span class="lt-chip blue">🔁 Đã chuộc lỗi</span>' : ""}</div>
              <div style="font-size:13px; margin-top:4px;">
                ${h.ok ? "✅" : "❌"} Đáp án đúng: <strong>${esc(h.q.options[h.q.answer])}</strong>
              </div>
            </div>
          `
            )
            .join("")}
        </div>

        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap; margin-top:18px;">
          <button type="button" class="qz-btn-main" id="qz-replay" style="width:auto; padding:12px 24px;">🔄 Chơi lại Quizizz</button>
          <button type="button" class="btn-outline" id="qz-go-home">🏠 Về trang chủ</button>
        </div>
      </div>
    `;

    const subBtn = document.getElementById("qz-btn-sub");
    if (subBtn && window.LiveClassroom) {
      subBtn.addEventListener("click", async () => {
        const sName = (document.getElementById("qz-sub-name").value || "").trim();
        const sCls = (document.getElementById("qz-sub-cls").value || "").trim();
        if (!sName) {
          hooks.showToast("Hãy nhập họ tên của em trước nhé!");
          return;
        }
        subBtn.disabled = true;
        try {
          await window.LiveClassroom.submitClassScore({
            studentName: sName,
            className: sCls,
            gameTitle: `Quizizz (${qState.room?.title || "Ôn tập"})`,
            score: qState.score,
            maxScore: total * 1000,
            correctCount: qState.correctCount,
            totalQuestions: total,
          });
          window.SoundFX.correct(2);
          document.getElementById("qz-submit-cloud").innerHTML = `<div style="font-weight:900; color:#15803d; text-align:center;">✅ Đã nộp điểm của ${esc(sName)} thành công!</div>`;
        } catch (err) {
          subBtn.disabled = false;
          hooks.showToast(`❌ ${err.message}`);
        }
      });
    }

    document.getElementById("qz-replay").addEventListener("click", () => {
      window.SoundFX.click();
      resetRun(qState.questions, "solo");
      renderQuestion();
    });

    document.getElementById("qz-go-home").addEventListener("click", () => {
      window.SoundFX.click();
      if (hooks.onExit) hooks.onExit();
    });
  }

  /* ==================== 5. LIVE QUIZIZZ ROOM (TEACHER HOST & STUDENT JOIN) ==================== */
  async function hostLiveQuizizz() {
    const client = sb();
    if (!client) {
      hooks.showToast("❌ Chưa kết nối Supabase.");
      return;
    }
    const seed = hooks.getQuestions ? hooks.getQuestions() : { title: "Quizizz Ôn Tập", questions: [] };
    if (!seed.questions.length) {
      hooks.showToast("⚠️ Bộ đề đang trống!");
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const { data, error } = await client
      .from("live_rooms")
      .insert({
        code,
        mode: "kahoot", // reuse schema check ('tug'|'kahoot') while distinguishing via phase='quizizz_live'
        title: `Quizizz: ${seed.title}`,
        status: "playing",
        phase: "quizizz_live",
        questions: seed.questions.slice(0, 12),
      })
      .select()
      .single();
    if (error) {
      hooks.showToast(`❌ Lỗi mở phòng Quizizz: ${error.message}`);
      return;
    }

    qState.mode = "live_host";
    qState.room = data;
    qState.players = [];

    const refresh = async () => {
      const { data: pls } = await client
        .from("live_players")
        .select("*")
        .eq("room_code", code)
        .order("score", { ascending: false });
      qState.players = pls || [];
      renderHostDashboard();
    };

    channel = client
      .channel(`qz-host-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_players", filter: `room_code=eq.${code}` },
        () => refresh()
      )
      .subscribe();
    pollId = setInterval(refresh, 2500);
    refresh();
  }

  function renderHostDashboard() {
    const room = qState.room;
    const totalQ = (room.questions || []).length;
    const qrUrl = `https://lengockhue.github.io/GameOnTap/#qpin=${room.code}`;
    const qrImg = window.ShareTools
      ? window.ShareTools.getQrImageUrl(qrUrl, 220)
      : `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrUrl)}`;

    containerEl.innerHTML = `
      <div class="kh-projector">
        <div class="kh-lobby-banner" style="background:linear-gradient(135deg, #461a42 0%, #7e22ce 60%, #9333ea 100%);">
          <div>
            <div class="kh-lobby-url">🟣 PHÒNG QUIZIZZ LIVE (HỌC SINH LÀM THEO TỐC ĐỘ RIÊNG)</div>
            <div class="kh-giant-pin">${room.code.slice(0, 3)} ${room.code.slice(3)}</div>
            <div class="kh-lobby-meta"><span>${esc(room.title)}</span> • <span>${totalQ} câu (Tự xáo trộn)</span></div>
          </div>
          <div class="live-pin-qr">
            <img src="${qrImg}" alt="QR Quizizz ${room.code}" />
            <span>Quét QR vào làm ngay!</span>
          </div>
        </div>

        <div class="kh-lobby-bar">
          <div class="live-count-pill">👥 ${qState.players.length} học sinh đang làm bài</div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-soft-primary" id="qz-host-export">📥 Xuất Excel điểm lớp</button>
            <button type="button" class="btn-back" id="qz-host-close">← Đóng phòng</button>
          </div>
        </div>

        <div class="live-leaderboard-list">
          ${
            qState.players.length === 0
              ? `<div class="kh-lobby-empty">Học sinh nhập mã <strong>${room.code}</strong> hoặc quét QR để bắt đầu làm bài ngay (không cần chờ)!</div>`
              : qState.players
                  .map((p, idx) => {
                    const acc = p.total_answered > 0 ? Math.round((p.correct_count / p.total_answered) * 100) : 0;
                    const prog = Math.min(100, Math.round((p.total_answered / Math.max(1, totalQ)) * 100));
                    return `
                      <div class="live-lb-row ${idx < 3 ? "top3" : ""}">
                        <div class="live-lb-left">
                          <span class="live-lb-rank">${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}</span>
                          <strong>${esc(p.player_name)}</strong>
                          ${p.class_name ? `<span class="live-lb-cls">${esc(p.class_name)}</span>` : ""}
                          <span class="lt-chip blue">${acc}% chính xác</span>
                        </div>
                        <div class="live-lb-right">
                          <span class="live-lb-prog">Tiến độ: ${p.total_answered}/${totalQ} (${prog}%) ${p.finished ? "✅" : "⏳"}</span>
                          <strong class="live-lb-score">${p.score} đ</strong>
                        </div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      </div>
    `;

    document.getElementById("qz-host-export").addEventListener("click", () => {
      window.SoundFX.click();
      window.LiveClassroom.exportScoresToExcel(
        qState.players.map((p) => ({
          ...p,
          game_title: room.title,
          max_score: totalQ * 1000,
          total_questions: totalQ,
          created_at: p.updated_at,
        })),
        `Quizizz_${room.code}.csv`
      );
      hooks.showToast("📥 Đã xuất bảng điểm Quizizz ra Excel!");
    });

    document.getElementById("qz-host-close").addEventListener("click", () => {
      window.SoundFX.click();
      stopAll();
      if (hooks.onExit) hooks.onExit();
    });
  }

  async function joinLiveQuizizz(pin, name, cls) {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối Supabase.");
    const { data: room, error } = await client
      .from("live_rooms")
      .select("*")
      .eq("code", pin)
      .maybeSingle();
    if (error) throw error;
    if (!room) throw new Error(`Không tìm thấy phòng Quizizz mã "${pin}".`);

    const { data: player, error: pErr } = await client
      .from("live_players")
      .insert({
        room_code: room.code,
        player_name: name.slice(0, 60),
        class_name: cls.slice(0, 20),
        team: "solo",
        score: 0,
        correct_count: 0,
        total_answered: 0,
        finished: false,
      })
      .select()
      .single();
    if (pErr) throw pErr;

    qState.room = room;
    qState.myPlayer = player;
    resetRun(room.questions || [], "live_player");
    window.SoundFX.correct(1);
    renderQuestion();
  }

  return {
    open(container, opts = {}) {
      containerEl = container;
      hooks = opts;
      if (opts.startAsHost) {
        hostLiveQuizizz();
      } else {
        renderHub(opts.prefillPin || "");
      }
    },
    stop: stopAll,
  };
})();
