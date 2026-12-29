/* =========================================================
   WaygroundEngine — Mô hình Wayground.com (Mastery Peak + Shop)
   - Giao diện Cổng đêm mùa đông phủ tuyết giống wayground.com/join
   - Cửa hàng trang bị nhân vật (dùng Xu Vàng 🪙 kiếm từ trả lời đúng)
   - Bảng điều khiển của tôi (Xu, XP, Cấp bậc, Lịch sử)
   - Chế độ Leo Đỉnh Thành Thạo (Mastery Peak) & Phòng Wayground Live (Supabase)
   ========================================================= */

window.WaygroundEngine = (function () {
  const PROFILE_KEY = "gameontap_wayground_profile_v1";

  const SHOP_ITEMS = [
    { id: "hat_cap", slot: "hat", icon: "🧢", name: "Mũ Năng Động", price: 0 },
    { id: "hat_grad", slot: "hat", icon: "🎓", name: "Mũ Cử Nhân", price: 50 },
    { id: "hat_crown", slot: "hat", icon: "👑", name: "Vương Miện Vàng", price: 120 },
    { id: "hat_wiz", slot: "hat", icon: "🧙", name: "Mũ Phù Thủy Số", price: 150 },
    { id: "pet_none", slot: "pet", icon: "✨", name: "Hào Quang Nhẹ", price: 0 },
    { id: "pet_dog", slot: "pet", icon: "🐶", name: "Cún Đồng Hành", price: 60 },
    { id: "pet_dragon", slot: "pet", icon: "🐉", name: "Rồng Lửa", price: 180 },
    { id: "pet_robot", slot: "pet", icon: "🤖", name: "Trợ Lý Robot AI", price: 220 },
  ];

  let containerEl = null;
  let hooks = {};
  let channel = null;
  let pollId = null;

  const wState = {
    mode: "join", // join | shop | dashboard | play | host
    room: null,
    players: [],
    myPlayer: null,
    questions: [],
    qIndex: 0,
    altitude: 0, // 0..100% mountain climb
    score: 0,
    coinsEarned: 0,
    correct: 0,
    streak: 0,
    answered: false,
    coinBoost: 1,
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

  function loadProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      if (p && typeof p === "object") return p;
    } catch {
      // ignore
    }
    return {
      coins: 40,
      xp: 0,
      gamesPlayed: 0,
      owned: ["hat_cap", "pet_none"],
      equippedHat: "hat_cap",
      equippedPet: "pet_none",
      history: [],
    };
  }

  let profile = loadProfile();

  function saveProfile() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }

  function getItemIcon(id) {
    const it = SHOP_ITEMS.find((x) => x.id === id);
    return it ? it.icon : "";
  }

  function getLevel(xp) {
    return Math.floor(xp / 300) + 1;
  }

  function stopAll() {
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

  function renderTopBar() {
    const hat = getItemIcon(profile.equippedHat);
    const pet = getItemIcon(profile.equippedPet);
    return `
      <div class="wg-topbar">
        <div class="wg-avatar-chip" title="Nhân vật Wayground của em">
          <span class="wg-av-main">${hat}</span>
          <span class="wg-av-pet">${pet}</span>
          <span class="wg-av-stat">Lv.${getLevel(profile.xp)} • 🪙 <strong>${profile.coins}</strong></span>
        </div>
        <div class="wg-top-btns">
          <button type="button" class="wg-nav-btn ${wState.mode === "join" ? "active" : ""}" id="wg-nav-join">❄️ Nhập mã</button>
          <button type="button" class="wg-nav-btn ${wState.mode === "shop" ? "active" : ""}" id="wg-nav-shop">🛍️ Đi đến cửa hàng</button>
          <button type="button" class="wg-nav-btn ${wState.mode === "dashboard" ? "active" : ""}" id="wg-nav-dash">📊 Bảng điều khiển của tôi</button>
        </div>
      </div>
    `;
  }

  function bindTopBar() {
    const bJoin = document.getElementById("wg-nav-join");
    const bShop = document.getElementById("wg-nav-shop");
    const bDash = document.getElementById("wg-nav-dash");
    if (bJoin) bJoin.addEventListener("click", () => { window.SoundFX.click(); renderJoinScreen(); });
    if (bShop) bShop.addEventListener("click", () => { window.SoundFX.click(); renderShopScreen(); });
    if (bDash) bDash.addEventListener("click", () => { window.SoundFX.click(); renderDashboardScreen(); });
  }

  /* ==================== 1. SNOWY JOIN SCREEN (LIKE WAYGROUND.COM/JOIN) ==================== */
  function renderJoinScreen(prefillPin = "") {
    stopAll();
    wState.mode = "join";
    const user = window.AuthRBAC ? window.AuthRBAC.getUser() : null;
    const defName = user && !user.isGuest ? user.full_name : "";
    const defCls = user && !user.isGuest ? user.class_name : "";

    containerEl.innerHTML = `
      <div class="wg-shell">
        ${renderTopBar()}
        <div class="wg-lights" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>
        <div class="wg-center-stage">
          <div class="wg-wordmark">WAYGROUND</div>
          <p class="wg-tagline">Nhập mã tham gia phòng Live hoặc chinh phục 🏔️ Đỉnh Cao Thành Thạo để tích 🪙 Xu mua trang bị!</p>

          <form id="wg-join-form" class="wg-snow-box">
            <div class="wg-snow-cap" aria-hidden="true"></div>
            <div class="wg-join-row">
              <input
                type="text"
                id="wg-pin-in"
                class="wg-pin-input"
                placeholder="Nhập mã tham gia (6 số)"
                value="${esc(prefillPin)}"
                maxlength="8"
                required
              />
              <button type="submit" class="wg-btn-join" id="wg-btn-join">Tham gia</button>
            </div>
            <div class="wg-mini-user-row">
              <input type="text" id="wg-name-in" placeholder="Họ tên của em..." value="${esc(defName)}" required />
              <input type="text" id="wg-cls-in" placeholder="Lớp (9.1)" value="${esc(defCls)}" />
            </div>
          </form>

          <button type="button" class="wg-btn-peak" id="wg-btn-solo-peak">
            🏔️ Chơi Đỉnh Cao Thành Thạo (Mastery Peak — Kiếm 🪙 Xu &amp; XP ngay!)
          </button>
        </div>
      </div>
    `;

    bindTopBar();

    document.getElementById("wg-join-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pin = (document.getElementById("wg-pin-in").value || "").replace(/\s+/g, "");
      const name = (document.getElementById("wg-name-in").value || "").trim();
      const cls = (document.getElementById("wg-cls-in").value || "").trim();
      if (!pin || !name) return;

      const btn = document.getElementById("wg-btn-join");
      btn.disabled = true;
      btn.textContent = "Đang vào...";
      try {
        await joinLiveWayground(pin, name, cls);
      } catch (err) {
        hooks.showToast(`❌ ${err.message}`);
        btn.disabled = false;
        btn.textContent = "Tham gia";
      }
    });

    document.getElementById("wg-btn-solo-peak").addEventListener("click", () => {
      window.SoundFX.click();
      const seed = hooks.getQuestions ? hooks.getQuestions() : { title: "Wayground Mastery", questions: [] };
      if (!seed.questions.length) {
        hooks.showToast("Chưa có câu hỏi để chơi!");
        return;
      }
      wState.room = { title: seed.title, code: "PEAK" };
      wState.myPlayer = null;
      startPlayRun(seed.questions.slice(0, 8), "play");
    });
  }

  /* ==================== 2. AVATAR SHOP (ĐI ĐẾN CỬA HÀNG) ==================== */
  function renderShopScreen() {
    wState.mode = "shop";
    containerEl.innerHTML = `
      <div class="wg-shell">
        ${renderTopBar()}
        <div class="wg-inner-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
            <div>
              <h2 style="margin:0; font-size:22px; color:#ffffff;">🛍️ Cửa Hàng Trang Bị Wayground</h2>
              <p style="margin:3px 0 0; font-size:13.5px; color:#bfdbfe;">Dùng Xu Vàng 🪙 kiếm được khi ôn tập để mở khóa mũ &amp; thú cưng đồng hành!</p>
            </div>
            <div class="wg-coin-badge">🪙 Số dư: <strong>${profile.coins} Xu</strong></div>
          </div>

          <div class="wg-shop-grid">
            ${SHOP_ITEMS.map((item) => {
              const owned = profile.owned.includes(item.id);
              const equipped = profile.equippedHat === item.id || profile.equippedPet === item.id;
              return `
                <div class="wg-shop-card ${equipped ? "equipped" : ""}">
                  <div class="wg-shop-ico">${item.icon}</div>
                  <div class="wg-shop-name">${esc(item.name)}</div>
                  <div class="wg-shop-type">${item.slot === "hat" ? "Mũ / Biểu tượng" : "Thú cưng"}</div>
                  <button type="button" class="wg-shop-btn ${equipped ? "is-eq" : owned ? "is-own" : ""}" data-shop-id="${item.id}">
                    ${equipped ? "✅ Đang dùng" : owned ? "Trang bị" : `🪙 Mua (${item.price} Xu)`}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    bindTopBar();

    containerEl.querySelectorAll("[data-shop-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = SHOP_ITEMS.find((x) => x.id === btn.dataset.shopId);
        if (!item) return;
        const owned = profile.owned.includes(item.id);
        if (!owned) {
          if (profile.coins < item.price) {
            window.SoundFX.wrong();
            hooks.showToast(`⚠️ Em cần thêm ${item.price - profile.coins} Xu — hãy chơi Đỉnh Cao Thành Thạo để kiếm Xu nhé!`);
            return;
          }
          profile.coins -= item.price;
          profile.owned.push(item.id);
          window.SoundFX.victory();
          hooks.showToast(`🎉 Đã mua thành công ${item.icon} ${item.name}!`);
        } else {
          window.SoundFX.click();
        }
        if (item.slot === "hat") profile.equippedHat = item.id;
        else profile.equippedPet = item.id;
        saveProfile();
        renderShopScreen();
      });
    });
  }

  /* ==================== 3. MY DASHBOARD (BẢNG ĐIỀU KHIỂN CỦA TÔI) ==================== */
  function renderDashboardScreen() {
    wState.mode = "dashboard";
    const lv = getLevel(profile.xp);
    const xpInLv = profile.xp % 300;

    containerEl.innerHTML = `
      <div class="wg-shell">
        ${renderTopBar()}
        <div class="wg-inner-panel">
          <h2 style="margin:0 0 14px; font-size:22px; color:#ffffff;">📊 Bảng Điều Khiển Của Tôi</h2>
          <div class="wg-dash-stats">
            <div class="wg-dstat">
              <div class="wg-dstat-val">Lv.${lv}</div>
              <div class="wg-dstat-lbl">Cấp độ (${xpInLv}/300 XP)</div>
            </div>
            <div class="wg-dstat">
              <div class="wg-dstat-val">🪙 ${profile.coins}</div>
              <div class="wg-dstat-lbl">Xu Vàng hiện có</div>
            </div>
            <div class="wg-dstat">
              <div class="wg-dstat-val">🏔️ ${profile.gamesPlayed}</div>
              <div class="wg-dstat-lbl">Chặng đã hoàn thành</div>
            </div>
          </div>

          <h3 style="margin:18px 0 10px; font-size:15.5px; color:#93c5fd;">🕒 Lịch sử leo đỉnh gần đây:</h3>
          <div class="wg-hist-list">
            ${
              profile.history.length === 0
                ? `<p style="color:#cbd5e1; font-weight:600;">Chưa có lịch sử chơi Wayground. Bấm "Nhập mã" → "Chơi Đỉnh Cao Thành Thạo" để bắt đầu nhé!</p>`
                : profile.history
                    .slice(0, 8)
                    .map(
                      (h) => `
                    <div class="wg-hist-row">
                      <div>
                        <strong>${esc(h.title)}</strong>
                        <div style="font-size:12px; color:#94a3b8;">${esc(h.date)}</div>
                      </div>
                      <div style="text-align:right;">
                        <strong style="color:#fde047;">+${h.coins} 🪙</strong>
                        <div style="font-size:12px; color:#86efac;">${h.correct}/${h.total} đúng (${h.score} đ)</div>
                      </div>
                    </div>
                  `
                    )
                    .join("")
            }
          </div>
        </div>
      </div>
    `;
    bindTopBar();
  }

  /* ==================== 4. MASTERY PEAK GAMEPLAY (LEO ĐỈNH THÀNH THẠO) ==================== */
  function startPlayRun(questions, mode) {
    wState.mode = mode;
    wState.questions = shuffle(questions);
    wState.qIndex = 0;
    wState.altitude = 0;
    wState.score = 0;
    wState.coinsEarned = 0;
    wState.correct = 0;
    wState.streak = 0;
    wState.answered = false;
    wState.coinBoost = 1;
    renderPeakQuestion();
  }

  function renderPeakQuestion() {
    if (wState.qIndex >= wState.questions.length) {
      finishPeakRun();
      return;
    }

    const q = wState.questions[wState.qIndex];
    const total = wState.questions.length;
    const hat = getItemIcon(profile.equippedHat);
    const pet = getItemIcon(profile.equippedPet);
    wState.answered = false;

    const climberLeft = Math.min(90, Math.max(4, Math.round((wState.correct / Math.max(1, total)) * 86) + 4));

    containerEl.innerHTML = `
      <div class="wg-shell">
        ${renderTopBar()}
        <div class="wg-inner-panel">
          <!-- Mountain Progress Track -->
          <div class="wg-mountain-bar">
            <div class="wg-m-labels">
              <span>🏕️ Trạm 1</span>
              <span>⛰️ Trạm 2</span>
              <span>🏔️ Đỉnh Tuyết (${wState.correct}/${total})</span>
            </div>
            <div class="wg-m-track">
              <div class="wg-m-fill" style="width:${climberLeft}%"></div>
              <div class="wg-m-climber" style="left:${climberLeft}%">${hat}${pet}</div>
            </div>
          </div>

          <div class="wg-q-head">
            <span class="qz-pill-dark">Câu ${wState.qIndex + 1} / ${total}</span>
            <span class="qz-pill-streak">🔥 Chuỗi ${wState.streak}</span>
            <span class="qz-pill-score">🪙 +${wState.coinsEarned} Xu • 🎯 ${wState.score} đ</span>
          </div>

          <div class="qz-question-box" style="margin-top:12px;">
            <div class="qz-q-meta">${esc(q.partLabel || wState.room?.title || "Wayground Mastery Peak")}</div>
            <h2 class="qz-q-text">${esc(q.question)}</h2>
          </div>

          <div class="qz-options-grid">
            ${q.options
              .map(
                (opt, i) => `
              <button type="button" class="wg-opt-btn" data-wg-opt="${i}">
                <span class="qz-opt-num">${["A", "B", "C", "D"][i]}</span>
                <span>${esc(opt)}</span>
              </button>
            `
              )
              .join("")}
          </div>

          <div id="wg-fb-slot"></div>
        </div>
      </div>
    `;

    bindTopBar();

    containerEl.querySelectorAll("[data-wg-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (wState.answered) return;
        wState.answered = true;
        const chosen = Number(btn.dataset.wgOpt);
        const ok = chosen === q.answer;

        containerEl.querySelectorAll("[data-wg-opt]").forEach((b) => {
          b.disabled = true;
          const idx = Number(b.dataset.wgOpt);
          if (idx === q.answer) b.classList.add("qz-correct");
          else if (idx === chosen && !ok) b.classList.add("qz-wrong");
          else b.style.opacity = "0.4";
        });

        let coinGain = 0;
        let ptGain = 0;
        if (ok) {
          wState.correct += 1;
          wState.streak += 1;
          coinGain = (15 + Math.min(wState.streak, 4) * 5) * wState.coinBoost;
          ptGain = 100 + Math.min(wState.streak, 5) * 20;
          wState.coinsEarned += coinGain;
          wState.score += ptGain;
          window.SoundFX.correct(wState.streak);
          if (wState.streak >= 3) window.ConfettiFX.pop();
        } else {
          wState.streak = 0;
          window.SoundFX.wrong();
        }

        // Sync live progress if joined a Wayground Live Room
        if (wState.myPlayer && sb()) {
          sb()
            .from("live_players")
            .update({
              score: wState.score,
              correct_count: wState.correct,
              streak: wState.streak,
              total_answered: wState.qIndex + 1,
              finished: wState.qIndex + 1 >= total,
              updated_at: new Date().toISOString(),
            })
            .eq("id", wState.myPlayer.id);
        }

        const isLast = wState.qIndex + 1 >= total;
        document.getElementById("wg-fb-slot").innerHTML = `
          <div class="qz-meme-banner ${ok ? "ok" : "bad"}">
            <div class="qz-meme-left">
              <span class="qz-meme-emoji">${ok ? "🏔️🪙" : "❄️💡"}</span>
              <div>
                <div class="qz-meme-title">${ok ? `Leo thêm 1 bậc! +${coinGain} Xu & +${ptGain} điểm` : "Chưa chính xác!"}</div>
                <div class="qz-meme-text">${esc(q.explain || "Hãy ghi nhớ kiến thức này cho chặng sau nhé!")}</div>
              </div>
            </div>
            <button type="button" class="qz-btn-next" id="wg-btn-next">${isLast ? "🏁 Cắm cờ đỉnh núi!" : "Tiếp tục leo →"}</button>
          </div>
        `;

        document.getElementById("wg-btn-next").addEventListener("click", () => {
          window.SoundFX.click();
          wState.qIndex += 1;
          renderPeakQuestion();
        });
      });
    });
  }

  function finishPeakRun() {
    const total = wState.questions.length;
    const xpGain = wState.correct * 40 + 50;
    profile.coins += wState.coinsEarned;
    profile.xp += xpGain;
    profile.gamesPlayed += 1;
    profile.history.unshift({
      title: wState.room?.title || "Wayground Mastery Peak",
      score: wState.score,
      coins: wState.coinsEarned,
      correct: wState.correct,
      total,
      date: new Date().toLocaleString("vi-VN"),
    });
    profile.history = profile.history.slice(0, 15);
    saveProfile();

    window.SoundFX.victory();
    window.ConfettiFX.celebrate();

    if (wState.myPlayer && window.LiveClassroom) {
      window.LiveClassroom.submitClassScore({
        studentName: wState.myPlayer.player_name,
        className: wState.myPlayer.class_name,
        gameTitle: `Wayground (${wState.room?.title || "Mastery Peak"})`,
        score: wState.score,
        maxScore: total * 150,
        correctCount: wState.correct,
        totalQuestions: total,
      }).catch(() => {});
    }

    const hat = getItemIcon(profile.equippedHat);
    const pet = getItemIcon(profile.equippedPet);

    containerEl.innerHTML = `
      <div class="wg-shell">
        ${renderTopBar()}
        <div class="wg-inner-panel" style="text-align:center;">
          <div style="font-size:60px; margin-bottom:6px;">🏔️🚩 ${hat}${pet}</div>
          <h2 style="margin:0 0 8px; font-size:28px; color:#fde047;">Chinh Phục Thành Công Đỉnh Wayground!</h2>
          <p style="color:#dbeafe; font-weight:700; margin-bottom:18px;">
            Em nhận được <strong>+${wState.coinsEarned} 🪙 Xu Vàng</strong> và <strong>+${xpGain} ⭐ XP</strong>! Ghé Cửa Hàng để mua trang bị mới nhé!
          </p>
          <div class="wg-dash-stats" style="margin-bottom:20px;">
            <div class="wg-dstat"><div class="wg-dstat-val">${wState.score} đ</div><div class="wg-dstat-lbl">Tổng điểm</div></div>
            <div class="wg-dstat"><div class="wg-dstat-val">${wState.correct}/${total}</div><div class="wg-dstat-lbl">Độ chính xác</div></div>
            <div class="wg-dstat"><div class="wg-dstat-val">🪙 +${wState.coinsEarned}</div><div class="wg-dstat-lbl">Xu thưởng</div></div>
          </div>
          <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="wg-btn-peak" id="wg-end-shop" style="margin:0;">🛍️ Vào Cửa Hàng mua đồ</button>
            <button type="button" class="wg-nav-btn" id="wg-end-replay" style="padding:12px 20px;">🔄 Leo đỉnh lại</button>
          </div>
        </div>
      </div>
    `;

    bindTopBar();
    document.getElementById("wg-end-shop").addEventListener("click", () => { window.SoundFX.click(); renderShopScreen(); });
    document.getElementById("wg-end-replay").addEventListener("click", () => {
      window.SoundFX.click();
      startPlayRun(wState.questions, "play");
    });
  }

  /* ==================== 5. WAYGROUND LIVE ROOM (HOST & JOIN) ==================== */
  async function hostLiveWayground() {
    const client = sb();
    if (!client) {
      hooks.showToast("❌ Chưa kết nối Supabase.");
      return;
    }
    const seed = hooks.getQuestions ? hooks.getQuestions() : { title: "Wayground Mastery", questions: [] };
    if (!seed.questions.length) {
      hooks.showToast("⚠️ Bộ đề đang trống!");
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const { data, error } = await client
      .from("live_rooms")
      .insert({
        code,
        mode: "kahoot",
        title: `Wayground: ${seed.title}`,
        status: "playing",
        phase: "wayground_live",
        questions: seed.questions.slice(0, 10),
      })
      .select()
      .single();
    if (error) {
      hooks.showToast(`❌ Lỗi mở phòng Wayground: ${error.message}`);
      return;
    }

    wState.mode = "host";
    wState.room = data;
    wState.players = [];

    const refresh = async () => {
      const { data: pls } = await client
        .from("live_players")
        .select("*")
        .eq("room_code", code)
        .order("score", { ascending: false });
      wState.players = pls || [];
      renderHostBoard();
    };

    channel = client
      .channel(`wg-host-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_players", filter: `room_code=eq.${code}` },
        () => refresh()
      )
      .subscribe();
    pollId = setInterval(refresh, 2500);
    refresh();
  }

  function renderHostBoard() {
    const room = wState.room;
    const totalQ = (room.questions || []).length;
    const qrUrl = `https://lengockhue.github.io/GameOnTap/#wpin=${room.code}`;
    const qrImg = window.ShareTools
      ? window.ShareTools.getQrImageUrl(qrUrl, 220)
      : `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrUrl)}`;

    containerEl.innerHTML = `
      <div class="wg-shell">
        <div class="wg-inner-panel">
          <div class="kh-lobby-banner" style="background:linear-gradient(135deg, #0c1a3e 0%, #1d4ed8 60%, #0284c7 100%);">
            <div>
              <div class="kh-lobby-url">🏔️ PHÒNG WAYGROUND LIVE (MASTERY PEAK)</div>
              <div class="kh-giant-pin">${room.code.slice(0, 3)} ${room.code.slice(3)}</div>
              <div class="kh-lobby-meta"><span>${esc(room.title)}</span> • <span>${totalQ} câu leo đỉnh</span></div>
            </div>
            <div class="live-pin-qr">
              <img src="${qrImg}" alt="QR Wayground ${room.code}" />
              <span>Quét QR leo đỉnh ngay!</span>
            </div>
          </div>

          <div class="kh-lobby-bar">
            <div class="live-count-pill">👥 ${wState.players.length} học sinh đang leo đỉnh</div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-soft-primary" id="wg-host-export">📥 Xuất Excel điểm lớp</button>
              <button type="button" class="btn-back" id="wg-host-exit">← Đóng phòng</button>
            </div>
          </div>

          <div class="live-leaderboard-list">
            ${
              wState.players.length === 0
                ? `<div class="kh-lobby-empty" style="color:#e2e8f0;">Học sinh nhập mã <strong>${room.code}</strong> trên GAMES WAYGROUND để bắt đầu leo đỉnh tuyết!</div>`
                : wState.players
                    .map((p, idx) => {
                      const pct = Math.min(100, Math.round((p.correct_count / Math.max(1, totalQ)) * 100));
                      return `
                        <div class="live-lb-row ${idx < 3 ? "top3" : ""}" style="color:#1e293b;">
                          <div class="live-lb-left">
                            <span class="live-lb-rank">${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}</span>
                            <span style="font-size:20px;">${esc(p.avatar || "🧢")}</span>
                            <strong>${esc(p.player_name)}</strong>
                            ${p.class_name ? `<span class="live-lb-cls">${esc(p.class_name)}</span>` : ""}
                            <span class="lt-chip blue">🏔️ ${pct}% độ cao</span>
                          </div>
                          <div class="live-lb-right">
                            <span class="live-lb-prog">${p.total_answered}/${totalQ} câu ${p.finished ? "🚩" : "🧗"}</span>
                            <strong class="live-lb-score">${p.score} đ</strong>
                          </div>
                        </div>
                      `;
                    })
                    .join("")
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById("wg-host-export").addEventListener("click", () => {
      window.SoundFX.click();
      window.LiveClassroom.exportScoresToExcel(
        wState.players.map((p) => ({
          ...p,
          game_title: room.title,
          max_score: totalQ * 150,
          total_questions: totalQ,
          created_at: p.updated_at,
        })),
        `Wayground_${room.code}.csv`
      );
      hooks.showToast("📥 Đã xuất bảng điểm Wayground ra Excel!");
    });

    document.getElementById("wg-host-exit").addEventListener("click", () => {
      window.SoundFX.click();
      stopAll();
      if (hooks.onExit) hooks.onExit();
    });
  }

  async function joinLiveWayground(pin, name, cls) {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối Supabase.");
    const { data: room, error } = await client
      .from("live_rooms")
      .select("*")
      .eq("code", pin)
      .maybeSingle();
    if (error) throw error;
    if (!room) throw new Error(`Không tìm thấy phòng Wayground mã "${pin}".`);

    const hat = getItemIcon(profile.equippedHat);
    const { data: player, error: pErr } = await client
      .from("live_players")
      .insert({
        room_code: room.code,
        player_name: name.slice(0, 60),
        class_name: cls.slice(0, 20),
        team: "solo",
        avatar: hat || "🧢",
        score: 0,
        correct_count: 0,
        total_answered: 0,
        finished: false,
      })
      .select()
      .single();
    if (pErr) throw pErr;

    wState.room = room;
    wState.myPlayer = player;
    window.SoundFX.correct(1);
    startPlayRun(room.questions || [], "play");
  }

  return {
    open(container, opts = {}) {
      containerEl = container;
      hooks = opts;
      profile = loadProfile();
      if (opts.startAsHost) {
        hostLiveWayground();
      } else {
        renderJoinScreen(opts.prefillPin || "");
      }
    },
    stop: stopAll,
  };
})();
