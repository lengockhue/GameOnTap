/* =========================================================
   KahootEngine — Trải nghiệm Kahoot! Chuẩn (Khác giao diện)
   1. Cổng Tham gia bằng Mã PIN 6 số + Chọn Avatar
   2. Trình Tạo & Mở Phòng (Host Projector) đồng bộ từng câu
   3. Biểu đồ 4 cột thống kê đáp án, Top 5 & Bục Vinh Quang
   ========================================================= */

window.KahootEngine = (function () {
  const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🦄", "🐱", "🤖", "🚀", "🐯", "🐙"];
  const SHAPES = ["▲", "◆", "●", "■"];
  const COLORS = ["#e21b3c", "#1368ce", "#d89e00", "#26890c"];

  let containerEl = null;
  let hooks = {};
  let channel = null;
  let pollId = null;
  let countdownId = null;

  const kState = {
    view: "hub", // hub | builder | host | player
    pinInput: "",
    selectedAvatar: "🦊",
    room: null,
    players: [],
    myPlayer: null,
    draftTitle: "Đấu Trường Kahoot! Tin Học",
    draftTime: 20,
    draftQuestions: [],
    localAnsweredQ: -1,
    localChoice: -1,
    localPoints: 0,
    localCorrect: false,
    podiumSaved: false,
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

  function genPin6() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function formatPin(pin) {
    const s = String(pin || "").replace(/\s+/g, "");
    if (s.length === 6) return `${s.slice(0, 3)} ${s.slice(3)}`;
    return s;
  }

  function stopAllTimers() {
    if (countdownId) {
      clearInterval(countdownId);
      countdownId = null;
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

  /* ==================== 1. HUB VIEW (THAM GIA / TẠO PHÒNG / TỰ LUYỆN) ==================== */
  function renderHub(prefillPin = "") {
    stopAllTimers();
    kState.view = "hub";
    const pinVal = prefillPin || kState.pinInput || "";

    containerEl.innerHTML = `
      <div class="kh-hub">
        <div class="kh-hub-hero">
          <div class="kh-badge-top">⚡ GAMEONTAP ARENA • PHIÊN BẢN KAHOOT! LIVE</div>
          <h1 class="kh-hub-title">Đấu Trường Trả Lời Nhanh Theo Nhịp</h1>
          <p class="kh-hub-sub">
            Học sinh nhập Mã PIN để thi trực tiếp cùng cả lớp, hoặc Giáo viên tạo &amp; điều khiển từng câu hỏi trên máy chiếu!
          </p>
        </div>

        <div class="kh-hub-grid">
          <!-- Card 1: Student Join by PIN (Like kahoot.it) -->
          <div class="kh-card kh-card-join">
            <div class="kh-card-head">
              <span class="kh-card-ico">🎮</span>
              <div>
                <h3>Học Sinh Tham Gia</h3>
                <p>Nhập Mã PIN 6 số trên bảng chiếu</p>
              </div>
            </div>
            <form id="kh-join-form" class="kh-form">
              <input
                type="text"
                id="kh-pin-in"
                class="kh-pin-field"
                placeholder="Nhập mã PIN (vd: 482 915)"
                value="${esc(formatPin(pinVal))}"
                maxlength="8"
                required
              />
              <div class="kh-two-col">
                <input type="text" id="kh-nick-in" class="teacher-input" placeholder="Biệt danh / Họ tên..." required />
                <input type="text" id="kh-cls-in" class="teacher-input" placeholder="Lớp (vd: 9.1)" />
              </div>
              <div class="kh-avatar-picker" id="kh-avatar-picker">
                ${AVATARS.map(
                  (av) =>
                    `<button type="button" class="kh-av-btn ${kState.selectedAvatar === av ? "active" : ""}" data-kh-av="${av}">${av}</button>`
                ).join("")}
              </div>
              <button type="submit" class="kh-btn-primary" id="kh-btn-join">🚀 Tham gia ngay</button>
            </form>
          </div>

          <!-- Card 2: Teacher Create & Host Live Room -->
          <div class="kh-card kh-card-host">
            <div class="kh-card-head">
              <span class="kh-card-ico">👨‍🏫</span>
              <div>
                <h3>Giáo Viên Tạo &amp; Mở Phòng</h3>
                <p>Điều khiển từng câu, xem biểu đồ 4 cột &amp; Bục Vinh Quang</p>
              </div>
            </div>
            <ul class="kh-feature-list">
              <li>✅ Lấy ngay bộ câu hỏi từ <strong>SGK Tin 6–9</strong>, <strong>AI tạo</strong> hoặc <strong>Excel/Word</strong></li>
              <li>✅ Tùy chỉnh thời gian (10s–30s), thêm/sửa câu &amp; bật <strong>Điểm x2</strong></li>
              <li>✅ Chiếu Mã PIN 6 số + QR, thống kê đáp án &amp; xuất Excel điểm lớp</li>
            </ul>
            <div class="kh-host-btns">
              <button type="button" class="kh-btn-host" id="kh-btn-open-builder">🛠️ Tạo / Chỉnh sửa &amp; Mở Phòng</button>
              <button type="button" class="kh-btn-solo" id="kh-btn-solo">⚡ Tự luyện tập 1 mình (Không cần PIN)</button>
            </div>
          </div>
        </div>
      </div>
    `;

    containerEl.querySelectorAll("[data-kh-av]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        kState.selectedAvatar = btn.dataset.khAv;
        containerEl.querySelectorAll("[data-kh-av]").forEach((b) =>
          b.classList.toggle("active", b.dataset.khAv === kState.selectedAvatar)
        );
      });
    });

    document.getElementById("kh-join-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawPin = (document.getElementById("kh-pin-in").value || "").replace(/\s+/g, "");
      const nick = (document.getElementById("kh-nick-in").value || "").trim();
      const cls = (document.getElementById("kh-cls-in").value || "").trim();
      if (!rawPin || !nick) return;

      const btn = document.getElementById("kh-btn-join");
      btn.disabled = true;
      btn.textContent = "⏳ Đang vào phòng...";
      try {
        await joinKahootRoom(rawPin, nick, cls, kState.selectedAvatar);
      } catch (err) {
        hooks.showToast(`❌ ${err.message}`);
        btn.disabled = false;
        btn.textContent = "🚀 Tham gia ngay";
      }
    });

    document.getElementById("kh-btn-open-builder").addEventListener("click", () => {
      window.SoundFX.click();
      openBuilder();
    });

    document.getElementById("kh-btn-solo").addEventListener("click", () => {
      window.SoundFX.click();
      if (hooks.onSoloPlay) hooks.onSoloPlay();
    });
  }

  /* ==================== 2. KAHOOT BUILDER (TẠO & TÙY CHỈNH GAME) ==================== */
  function openBuilder() {
    kState.view = "builder";
    const seed = hooks.getTeacherQuestions ? hooks.getTeacherQuestions() : { title: "Bộ đề tổng hợp", questions: [] };
    kState.draftTitle = seed.title || "Đấu Trường Kahoot!";
    kState.draftQuestions = (seed.questions || []).slice(0, 12).map((q) => ({
      question: q.question,
      options: [...q.options],
      answer: Number(q.answer || 0),
      explain: q.explain || "",
      doublePoints: false,
    }));
    renderBuilder();
  }

  function renderBuilder() {
    const letters = ["A", "B", "C", "D"];
    containerEl.innerHTML = `
      <div class="kh-builder">
        <div class="kh-builder-top">
          <div>
            <h2 style="margin:0; font-size:22px; font-weight:900; color:#1e293b;">🛠️ Trình Tạo Phòng Kahoot! Live</h2>
            <p style="margin:3px 0 0; font-size:13.5px; color:var(--text-muted); font-weight:600;">
              Chỉnh tiêu đề, thời gian mỗi câu, bật câu Điểm x2 hoặc thêm câu hỏi mới trước khi phát Mã PIN
            </p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn-back" id="kh-b-back">← Quay lại</button>
            <button type="button" class="kh-btn-host" id="kh-b-launch" style="padding:10px 22px;">🚀 MỞ PHÒNG &amp; LẤY MÃ PIN</button>
          </div>
        </div>

        <div class="kh-builder-meta">
          <div class="teacher-section">
            <label class="teacher-label" for="kh-b-title">📌 Tên phòng / Chủ đề Kahoot:</label>
            <input type="text" id="kh-b-title" class="teacher-input" value="${esc(kState.draftTitle)}" />
          </div>
          <div class="teacher-section">
            <label class="teacher-label" for="kh-b-time">⏱️ Thời gian trả lời mỗi câu:</label>
            <select id="kh-b-time" class="teacher-select">
              <option value="10" ${kState.draftTime === 10 ? "selected" : ""}>10 giây (Siêu tốc)</option>
              <option value="15" ${kState.draftTime === 15 ? "selected" : ""}>15 giây (Nhanh)</option>
              <option value="20" ${kState.draftTime === 20 ? "selected" : ""}>20 giây (Tiêu chuẩn Kahoot)</option>
              <option value="30" ${kState.draftTime === 30 ? "selected" : ""}>30 giây (Thoải mái)</option>
            </select>
          </div>
        </div>

        <div class="kh-b-list">
          ${kState.draftQuestions
            .map(
              (q, i) => `
            <div class="kh-b-item">
              <div class="kh-b-item-left">
                <div class="kh-b-num">Câu ${i + 1}</div>
                <div>
                  <div class="kh-b-q">${esc(q.question)}</div>
                  <div class="kh-b-ans">✅ Đáp án đúng: <strong>${letters[q.answer]}. ${esc(q.options[q.answer])}</strong></div>
                </div>
              </div>
              <div class="kh-b-item-actions">
                <button type="button" class="kh-x2-btn ${q.doublePoints ? "on" : ""}" data-toggle-x2="${i}" title="Bật/tắt điểm nhân đôi">
                  ${q.doublePoints ? "⭐ x2 Điểm" : "1x Điểm"}
                </button>
                <button type="button" class="custom-q-del" data-del-q="${i}">Xóa</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>

        <form class="custom-q-form" id="kh-add-q-form" style="margin-top:14px;">
          <div class="teacher-label">➕ Thêm nhanh 1 câu hỏi vào phòng này:</div>
          <input type="text" id="kh-nq-text" class="teacher-input" placeholder="Nội dung câu hỏi..." required />
          <div class="cq-opts-grid">
            <input type="text" id="kh-nq-0" class="teacher-input" placeholder="▲ Đáp án Đỏ (A)" required />
            <input type="text" id="kh-nq-1" class="teacher-input" placeholder="◆ Đáp án Xanh dương (B)" required />
            <input type="text" id="kh-nq-2" class="teacher-input" placeholder="● Đáp án Vàng (C)" required />
            <input type="text" id="kh-nq-3" class="teacher-input" placeholder="■ Đáp án Xanh lá (D)" required />
          </div>
          <div class="cq-row">
            <select id="kh-nq-ans" class="teacher-select">
              <option value="0">Đúng: ▲ A</option>
              <option value="1">Đúng: ◆ B</option>
              <option value="2">Đúng: ● C</option>
              <option value="3">Đúng: ■ D</option>
            </select>
            <button type="submit" class="btn-soft-primary">➕ Thêm câu hỏi</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById("kh-b-back").addEventListener("click", () => {
      window.SoundFX.click();
      renderHub();
    });

    document.getElementById("kh-b-title").addEventListener("input", (e) => {
      kState.draftTitle = e.target.value;
    });

    document.getElementById("kh-b-time").addEventListener("change", (e) => {
      kState.draftTime = Number(e.target.value || 20);
    });

    containerEl.querySelectorAll("[data-toggle-x2]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        const idx = Number(btn.dataset.toggleX2);
        kState.draftQuestions[idx].doublePoints = !kState.draftQuestions[idx].doublePoints;
        renderBuilder();
      });
    });

    containerEl.querySelectorAll("[data-del-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        kState.draftQuestions.splice(Number(btn.dataset.delQ), 1);
        renderBuilder();
      });
    });

    document.getElementById("kh-add-q-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("kh-nq-text").value.trim();
      const opts = [0, 1, 2, 3].map((i) => document.getElementById(`kh-nq-${i}`).value.trim());
      const ans = Number(document.getElementById("kh-nq-ans").value);
      if (!q || opts.some((o) => !o)) return;
      kState.draftQuestions.push({ question: q, options: opts, answer: ans, explain: "", doublePoints: false });
      window.SoundFX.correct(1);
      renderBuilder();
    });

    document.getElementById("kh-b-launch").addEventListener("click", async (e) => {
      if (kState.draftQuestions.length === 0) {
        hooks.showToast("⚠️ Cần ít nhất 1 câu hỏi để mở phòng!");
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "⏳ Đang tạo phòng...";
      try {
        await launchHostRoom();
      } catch (err) {
        hooks.showToast(`❌ Lỗi tạo phòng: ${err.message}`);
        btn.disabled = false;
        btn.textContent = "🚀 MỞ PHÒNG & LẤY MÃ PIN";
      }
    });
  }

  /* ==================== 3. HOST PROJECTOR (ĐỒNG BỘ TỪNG CÂU HỎI!) ==================== */
  async function launchHostRoom() {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối được Supabase.");
    const code = genPin6();
    const { data, error } = await client
      .from("live_rooms")
      .insert({
        code,
        mode: "kahoot",
        title: kState.draftTitle.trim() || "Đấu Trường Kahoot!",
        status: "waiting",
        phase: "lobby",
        current_q: 0,
        time_per_q: kState.draftTime || 20,
        questions: kState.draftQuestions,
      })
      .select()
      .single();
    if (error) throw error;

    kState.view = "host";
    kState.room = data;
    kState.players = [];
    kState.podiumSaved = false;

    startHostRealtime(code);
    renderHostScreen();
    window.SoundFX.correct(2);
    hooks.showToast(`📡 Đã mở phòng Kahoot! Mã PIN: ${formatPin(code)}`);
  }

  async function refreshHostPlayers() {
    const client = sb();
    if (!client || !kState.room) return;
    const { data } = await client
      .from("live_players")
      .select("*")
      .eq("room_code", kState.room.code)
      .order("score", { ascending: false });
    kState.players = data || [];
  }

  function startHostRealtime(code) {
    stopAllTimers();
    const client = sb();
    if (!client) return;

    const onChange = async () => {
      await refreshHostPlayers();
      if (kState.view === "host") updateHostDynamicOnly();
    };

    channel = client
      .channel(`kh-host-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_players", filter: `room_code=eq.${code}` },
        () => onChange()
      )
      .subscribe();

    pollId = setInterval(onChange, 2000);
    onChange();
  }

  async function hostUpdatePhase(patch) {
    const client = sb();
    if (!client || !kState.room) return;
    const { data, error } = await client
      .from("live_rooms")
      .update(patch)
      .eq("code", kState.room.code)
      .select()
      .single();
    if (error) {
      hooks.showToast(`❌ Lỗi đồng bộ: ${err.message}`);
      return;
    }
    kState.room = data;
    await refreshHostPlayers();
    renderHostScreen();
  }

  function updateHostDynamicOnly() {
    if (!kState.room) return;
    if (kState.room.phase === "lobby") {
      const grid = document.getElementById("kh-lobby-players");
      const cnt = document.getElementById("kh-lobby-count");
      if (cnt) cnt.textContent = String(kState.players.length);
      if (grid) {
        grid.innerHTML =
          kState.players.length === 0
            ? `<div class="kh-lobby-empty">Đang chờ học sinh nhập Mã PIN <strong>${formatPin(kState.room.code)}</strong> hoặc quét Mã QR...</div>`
            : kState.players
                .map(
                  (p) => `
                <div class="kh-player-chip">
                  <span>${esc(p.avatar || "🦊")}</span>
                  <strong>${esc(p.player_name)}</strong>
                  ${p.class_name ? `<small>(${esc(p.class_name)})</small>` : ""}
                  <button type="button" class="kh-kick-btn" data-kick-id="${p.id}" title="Mời ra khỏi phòng">✕</button>
                </div>
              `
                )
                .join("");
        grid.querySelectorAll("[data-kick-id]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const client = sb();
            await client.from("live_players").delete().eq("id", btn.dataset.kickId);
            await refreshHostPlayers();
            updateHostDynamicOnly();
          });
        });
      }
    } else if (kState.room.phase === "question") {
      const answeredCount = kState.players.filter((p) => p.last_q === kState.room.current_q).length;
      const ansEl = document.getElementById("kh-ans-counter");
      if (ansEl) ansEl.textContent = `${answeredCount} / ${kState.players.length}`;
      // Auto-reveal if everyone in the room has answered (and at least 1 player exists)
      if (kState.players.length > 0 && answeredCount >= kState.players.length) {
        if (countdownId) {
          clearInterval(countdownId);
          countdownId = null;
        }
        hostUpdatePhase({ phase: "reveal" });
      }
    }
  }

  function renderHostScreen() {
    if (countdownId) {
      clearInterval(countdownId);
      countdownId = null;
    }
    const room = kState.room;
    const questions = room.questions || [];
    const qIdx = room.current_q || 0;
    const q = questions[qIdx];

    // --- PHASE: LOBBY ---
    if (room.phase === "lobby") {
      const qrUrl = `https://lengockhue.github.io/GameOnTap/#kpin=${room.code}`;
      const qrImg = window.ShareTools
        ? window.ShareTools.getQrImageUrl(qrUrl, 240)
        : `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(qrUrl)}`;

      containerEl.innerHTML = `
        <div class="kh-projector">
          <div class="kh-lobby-banner">
            <div class="kh-lobby-pin-col">
              <div class="kh-lobby-url">Truy cập <strong>lengockhue.github.io/GameOnTap</strong> • Mã PIN phòng:</div>
              <div class="kh-giant-pin">${formatPin(room.code)}</div>
              <div class="kh-lobby-meta">
                <span>📌 ${esc(room.title)}</span>
                <span>•</span>
                <span>${questions.length} câu hỏi (${room.time_per_q}s/câu)</span>
              </div>
            </div>
            <div class="live-pin-qr">
              <img src="${qrImg}" alt="QR ${room.code}" />
              <span>Quét QR vào thẳng phòng!</span>
            </div>
          </div>

          <div class="kh-lobby-bar">
            <div class="live-count-pill">👥 <strong id="kh-lobby-count">${kState.players.length}</strong> học sinh đã vào phòng</div>
            <div style="display:flex; gap:10px;">
              <button type="button" class="btn-back" id="kh-host-exit">← Đóng phòng</button>
              <button type="button" class="kh-btn-start-big" id="kh-host-start">▶️ BẮT ĐẦU GAME!</button>
            </div>
          </div>

          <div class="kh-lobby-players" id="kh-lobby-players"></div>
        </div>
      `;

      updateHostDynamicOnly();

      document.getElementById("kh-host-exit").addEventListener("click", () => {
        window.SoundFX.click();
        renderHub();
      });

      document.getElementById("kh-host-start").addEventListener("click", () => {
        window.SoundFX.correct(3);
        hostUpdatePhase({
          status: "playing",
          phase: "question",
          current_q: 0,
          q_started_at: new Date().toISOString(),
        });
      });
      return;
    }

    // --- PHASE: QUESTION (LIVE COUNTDOWN) ---
    if (room.phase === "question" && q) {
      const answeredCount = kState.players.filter((p) => p.last_q === qIdx).length;
      const totalSec = room.time_per_q || 20;
      const startedMs = room.q_started_at ? new Date(room.q_started_at).getTime() : Date.now();
      let leftSec = Math.max(0, Math.ceil(totalSec - (Date.now() - startedMs) / 1000));

      containerEl.innerHTML = `
        <div class="kh-projector">
          <div class="kh-q-topbar">
            <span class="kh-q-badge">Câu ${qIdx + 1} / ${questions.length} ${q.doublePoints ? "⭐ ĐIỂM x2!" : ""}</span>
            <div class="kh-timer-circle" id="kh-host-timer">${leftSec}</div>
            <div style="display:flex; align-items:center; gap:10px;">
              <span class="kh-ans-pill">✅ Đã trả lời: <strong id="kh-ans-counter">${answeredCount} / ${kState.players.length}</strong></span>
              <button type="button" class="btn-soft-primary" id="kh-host-reveal">⏭️ Mở đáp án</button>
            </div>
          </div>

          <div class="kh-q-box">${esc(q.question)}</div>

          <div class="kahoot-grid">
            ${q.options
              .map(
                (opt, i) => `
              <div class="kahoot-btn k-${i}" style="cursor:default;">
                <span class="kahoot-shape">${SHAPES[i]}</span>
                <span>${esc(opt)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;

      document.getElementById("kh-host-reveal").addEventListener("click", () => {
        window.SoundFX.click();
        hostUpdatePhase({ phase: "reveal" });
      });

      countdownId = setInterval(() => {
        leftSec = Math.max(0, Math.ceil(totalSec - (Date.now() - startedMs) / 1000));
        const tEl = document.getElementById("kh-host-timer");
        if (tEl) {
          tEl.textContent = String(leftSec);
          tEl.classList.toggle("urgent", leftSec <= 5);
        }
        if (leftSec <= 0) {
          clearInterval(countdownId);
          countdownId = null;
          window.SoundFX.click();
          hostUpdatePhase({ phase: "reveal" });
        }
      }, 250);
      return;
    }

    // --- PHASE: REVEAL (4-BAR ANSWER DISTRIBUTION CHART) ---
    if (room.phase === "reveal" && q) {
      const counts = [0, 0, 0, 0];
      kState.players.forEach((p) => {
        if (p.last_q === qIdx && p.last_choice >= 0 && p.last_choice <= 3) {
          counts[p.last_choice] += 1;
        }
      });
      const maxC = Math.max(1, ...counts);
      const isLast = qIdx + 1 >= questions.length;

      containerEl.innerHTML = `
        <div class="kh-projector">
          <div class="kh-q-topbar">
            <span class="kh-q-badge">📊 Thống kê Câu ${qIdx + 1}/${questions.length}</span>
            <button type="button" class="kh-btn-start-big" id="kh-host-next-step">
              ${isLast ? "🏆 Xem Bục Vinh Quang!" : "🏆 Xem Bảng Xếp Hạng →"}
            </button>
          </div>

          <div class="kh-q-box" style="font-size:20px; padding:16px 20px;">${esc(q.question)}</div>

          <div class="kh-bar-chart">
            ${counts
              .map((c, i) => {
                const hPct = Math.round((c / maxC) * 100);
                const isRight = i === q.answer;
                return `
                  <div class="kh-bar-col">
                    <div class="kh-bar-count">${isRight ? "✅ " : ""}${c} HS</div>
                    <div class="kh-bar-track">
                      <div class="kh-bar-fill" style="height:${Math.max(10, hPct)}%; background:${COLORS[i]}; opacity:${isRight ? 1 : 0.45};"></div>
                    </div>
                    <div class="kh-bar-label" style="background:${COLORS[i]};">${SHAPES[i]} ${isRight ? "ĐÚNG" : ""}</div>
                  </div>
                `;
              })
              .join("")}
          </div>

          <div class="kahoot-grid">
            ${q.options
              .map(
                (opt, i) => `
              <div class="kahoot-btn k-${i} ${i === q.answer ? "correct" : "wrong"}" style="cursor:default;">
                <span class="kahoot-shape">${i === q.answer ? "✓" : SHAPES[i]}</span>
                <span>${esc(opt)}</span>
              </div>
            `
              )
              .join("")}
          </div>
          ${q.explain ? `<div class="feedback-box correct" style="margin-top:12px;"><p class="feedback-explain">💡 <strong>Giải thích:</strong> ${esc(q.explain)}</p></div>` : ""}
        </div>
      `;

      document.getElementById("kh-host-next-step").addEventListener("click", () => {
        window.SoundFX.click();
        if (isLast) {
          hostUpdatePhase({ status: "finished", phase: "podium" });
        } else {
          hostUpdatePhase({ phase: "leaderboard" });
        }
      });
      return;
    }

    // --- PHASE: LEADERBOARD (TOP 5 AFTER QUESTION) ---
    if (room.phase === "leaderboard") {
      const top5 = kState.players.slice(0, 5);
      containerEl.innerHTML = `
        <div class="kh-projector">
          <div class="kh-q-topbar">
            <span class="kh-q-badge">🏆 Bảng Xếp Hạng Top 5 (Sau Câu ${qIdx + 1}/${questions.length})</span>
            <button type="button" class="kh-btn-start-big" id="kh-host-next-q">➡️ Câu tiếp theo (${qIdx + 2}/${questions.length})</button>
          </div>
          <div class="live-leaderboard-list" style="margin-top:14px;">
            ${top5
              .map((p, idx) => {
                const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                return `
                  <div class="live-lb-row ${idx < 3 ? "top3" : ""}">
                    <div class="live-lb-left">
                      <span class="live-lb-rank">${medal}</span>
                      <span style="font-size:22px;">${esc(p.avatar || "🦊")}</span>
                      <strong>${esc(p.player_name)}</strong>
                      ${p.class_name ? `<span class="live-lb-cls">${esc(p.class_name)}</span>` : ""}
                      ${p.streak >= 2 ? `<span class="lt-chip red">🔥 Chuỗi ${p.streak}</span>` : ""}
                    </div>
                    <div class="live-lb-right">
                      ${p.last_points > 0 ? `<span style="color:#16a34a; font-weight:900;">+${p.last_points}</span>` : ""}
                      <strong class="live-lb-score">${p.score} đ</strong>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;

      document.getElementById("kh-host-next-q").addEventListener("click", () => {
        window.SoundFX.click();
        hostUpdatePhase({
          phase: "question",
          current_q: qIdx + 1,
          q_started_at: new Date().toISOString(),
        });
      });
      return;
    }

    // --- PHASE: PODIUM (3-STEP WINNERS + EXCEL EXPORT) ---
    if (room.phase === "podium") {
      window.SoundFX.victory();
      window.ConfettiFX.celebrate();
      const [p1, p2, p3] = kState.players;

      // Save top results once to centralized class_scores
      if (!kState.podiumSaved && kState.players.length > 0 && window.LiveClassroom) {
        kState.podiumSaved = true;
        const maxSc = questions.length * 1000;
        kState.players.forEach((p) => {
          window.LiveClassroom.submitClassScore({
            studentName: p.player_name,
            className: p.class_name,
            gameTitle: `Kahoot! Live (${room.title})`,
            score: p.score,
            maxScore: maxSc,
            correctCount: p.correct_count,
            totalQuestions: questions.length,
          }).catch(() => {});
        });
      }

      containerEl.innerHTML = `
        <div class="kh-projector" style="text-align:center;">
          <div class="kh-q-badge" style="margin-bottom:8px;">🏆 BỤC VINH QUANG • ${esc(room.title)}</div>
          <h2 class="tug-lobby-title" style="font-size:32px; margin-bottom:22px;">Chúc Mừng Các Nhà Vô Địch! 🎉</h2>

          <div class="kh-podium">
            <div class="kh-pod-col pod-2">
              <div class="kh-pod-av">${p2 ? esc(p2.avatar || "🐼") : "—"}</div>
              <div class="kh-pod-name">${p2 ? esc(p2.player_name) : "—"}</div>
              <div class="kh-pod-score">${p2 ? `${p2.score} đ` : ""}</div>
              <div class="kh-pod-block">🥈<br/>Hạng 2</div>
            </div>
            <div class="kh-pod-col pod-1">
              <div class="kh-pod-crown">👑</div>
              <div class="kh-pod-av">${p1 ? esc(p1.avatar || "🦊") : "—"}</div>
              <div class="kh-pod-name">${p1 ? esc(p1.player_name) : "—"}</div>
              <div class="kh-pod-score">${p1 ? `${p1.score} đ` : ""}</div>
              <div class="kh-pod-block">🥇<br/>QUÁN QUÂN</div>
            </div>
            <div class="kh-pod-col pod-3">
              <div class="kh-pod-av">${p3 ? esc(p3.avatar || "🦁") : "—"}</div>
              <div class="kh-pod-name">${p3 ? esc(p3.player_name) : "—"}</div>
              <div class="kh-pod-score">${p3 ? `${p3.score} đ` : ""}</div>
              <div class="kh-pod-block">🥉<br/>Hạng 3</div>
            </div>
          </div>

          <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap; margin-top:24px;">
            <button type="button" class="kh-btn-start-big" id="kh-pod-export">📥 Xuất Bảng Điểm Excel (.csv)</button>
            <button type="button" class="btn-outline" id="kh-pod-new">🔄 Tạo phòng mới</button>
          </div>
        </div>
      `;

      document.getElementById("kh-pod-export").addEventListener("click", () => {
        window.SoundFX.click();
        window.LiveClassroom.exportScoresToExcel(
          kState.players.map((p) => ({
            ...p,
            game_title: `Kahoot! Live (${room.title})`,
            max_score: questions.length * 1000,
            total_questions: questions.length,
            created_at: p.updated_at,
          })),
          `Kahoot_${room.code}.csv`
        );
        hooks.showToast("📥 Đã xuất bảng điểm Kahoot! ra file Excel.");
      });

      document.getElementById("kh-pod-new").addEventListener("click", () => {
        window.SoundFX.click();
        renderHub();
      });
    }
  }

  /* ==================== 4. SYNCED STUDENT CLIENT ==================== */
  async function joinKahootRoom(pin, nick, cls, avatar) {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối được Supabase.");
    const { data: room, error } = await client
      .from("live_rooms")
      .select("*")
      .eq("code", pin)
      .maybeSingle();
    if (error) throw error;
    if (!room) throw new Error(`Không tìm thấy phòng mã "${formatPin(pin)}". Kiểm tra lại Mã PIN nhé!`);

    const { data: player, error: pErr } = await client
      .from("live_players")
      .insert({
        room_code: room.code,
        player_name: nick.slice(0, 60),
        class_name: cls.slice(0, 20),
        team: "solo",
        avatar: avatar || "🦊",
        score: 0,
        correct_count: 0,
        streak: 0,
        last_q: -1,
      })
      .select()
      .single();
    if (pErr) throw pErr;

    kState.view = "player";
    kState.room = room;
    kState.myPlayer = player;
    kState.localAnsweredQ = -1;
    kState.localChoice = -1;
    kState.localPoints = 0;

    startPlayerRealtime(room.code);
    renderPlayerScreen();
    window.SoundFX.correct(1);
  }

  function startPlayerRealtime(code) {
    stopAllTimers();
    const client = sb();
    if (!client) return;

    const syncRoom = async () => {
      const { data } = await client.from("live_rooms").select("*").eq("code", code).maybeSingle();
      if (!data) return;
      const changed =
        !kState.room ||
        data.phase !== kState.room.phase ||
        data.current_q !== kState.room.current_q;
      if (changed) {
        kState.room = data;
        if (kState.view === "player") renderPlayerScreen();
      }
    };

    channel = client
      .channel(`kh-player-${code}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "live_rooms", filter: `code=eq.${code}` },
        (payload) => {
          if (payload.new) {
            const changed =
              payload.new.phase !== kState.room.phase ||
              payload.new.current_q !== kState.room.current_q;
            kState.room = payload.new;
            if (changed && kState.view === "player") renderPlayerScreen();
          }
        }
      )
      .subscribe();

    pollId = setInterval(syncRoom, 2000);
  }

  async function renderPlayerScreen() {
    const room = kState.room;
    const me = kState.myPlayer;
    const questions = room.questions || [];
    const qIdx = room.current_q || 0;
    const q = questions[qIdx];

    if (room.phase === "lobby") {
      containerEl.innerHTML = `
        <div class="kh-player-wait">
          <div class="kh-wait-av">${esc(me.avatar || "🦊")}</div>
          <h2>Bạn đã vào phòng ${formatPin(room.code)}!</h2>
          <p>Xin chào <strong>${esc(me.player_name)}</strong>! Hãy nhìn lên màn hình máy chiếu để thấy tên của em nhé 👀</p>
          <div class="kh-wait-pill">⏳ Đang chờ Thầy Lê Ngọc Khuê bấm BẮT ĐẦU...</div>
        </div>
      `;
      return;
    }

    if (room.phase === "question" && q) {
      if (kState.localAnsweredQ === qIdx) {
        containerEl.innerHTML = `
          <div class="kh-player-wait">
            <div class="kh-wait-av">⏳</div>
            <h2>Đã khóa đáp án Câu ${qIdx + 1}!</h2>
            <p>Hồi hộp chờ hết giờ hoặc chờ thầy mở kết quả trên máy chiếu nhé...</p>
          </div>
        `;
        return;
      }

      containerEl.innerHTML = `
        <div class="kh-player-play">
          <div class="kh-q-topbar">
            <span class="kh-q-badge">Câu ${qIdx + 1}/${questions.length} ${q.doublePoints ? "⭐ x2 ĐIỂM" : ""}</span>
            <span class="kh-ans-pill">${esc(me.avatar)} ${esc(me.player_name)} • <strong>${me.score} đ</strong></span>
          </div>
          <div class="kh-q-box" style="font-size:19px; padding:16px 18px;">${esc(q.question)}</div>
          <div class="kahoot-grid">
            ${q.options
              .map(
                (opt, i) => `
              <button type="button" class="kahoot-btn k-${i}" data-kp-choice="${i}" style="min-height:84px;">
                <span class="kahoot-shape">${SHAPES[i]}</span>
                <span>${esc(opt)}</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `;

      containerEl.querySelectorAll("[data-kp-choice]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (kState.localAnsweredQ === qIdx) return;
          const choice = Number(btn.dataset.kpChoice);
          kState.localAnsweredQ = qIdx;
          kState.localChoice = choice;

          const totalSec = room.time_per_q || 20;
          const startedMs = room.q_started_at ? new Date(room.q_started_at).getTime() : Date.now();
          const elapsed = Math.min(totalSec, Math.max(0, (Date.now() - startedMs) / 1000));
          const isOk = choice === q.answer;
          kState.localCorrect = isOk;

          let gained = 0;
          if (isOk) {
            const base = Math.round(1000 * (1 - elapsed / (2 * totalSec)));
            const mult = q.doublePoints ? 2 : 1;
            const streakBonus = Math.min(me.streak, 4) * 100;
            gained = Math.max(500, base) * mult + streakBonus;
            me.score += gained;
            me.correct_count += 1;
            me.streak += 1;
          } else {
            me.streak = 0;
          }
          kState.localPoints = gained;
          window.SoundFX.click();

          // Push answer immediately to Supabase
          const client = sb();
          if (client) {
            await client
              .from("live_players")
              .update({
                score: me.score,
                correct_count: me.correct_count,
                streak: me.streak,
                total_answered: qIdx + 1,
                last_q: qIdx,
                last_choice: choice,
                last_points: gained,
                updated_at: new Date().toISOString(),
              })
              .eq("id", me.id);
          }

          renderPlayerScreen();
        });
      });
      return;
    }

    if (room.phase === "reveal" && q) {
      const answeredThis = kState.localAnsweredQ === qIdx;
      const ok = answeredThis && kState.localCorrect;
      if (ok) window.SoundFX.correct(me.streak);
      else window.SoundFX.wrong();

      containerEl.innerHTML = `
        <div class="kh-reveal-screen ${ok ? "ok" : "bad"}">
          <div style="font-size:64px;">${ok ? "🎉" : answeredThis ? "❌" : "⏰"}</div>
          <h2>${ok ? "CHÍNH XÁC TUYỆT ĐỐI!" : answeredThis ? "CHƯA CHÍNH XÁC!" : "HẾT GIỜ RỒI!"}</h2>
          ${ok ? `<div class="kh-points-pill">+${kState.localPoints} điểm ${me.streak >= 2 ? `• 🔥 Chuỗi ${me.streak}` : ""}</div>` : ""}
          <p style="font-weight:700; opacity:0.95; max-width:520px;">
            Đáp án đúng: <strong>${SHAPES[q.answer]} ${esc(q.options[q.answer])}</strong>
            ${q.explain ? `<br/>💡 ${esc(q.explain)}` : ""}
          </p>
          <div class="kh-wait-pill" style="margin-top:8px;">Tổng điểm hiện tại: <strong>${me.score} đ</strong></div>
        </div>
      `;
      return;
    }

    if (room.phase === "leaderboard" || room.phase === "podium") {
      const client = sb();
      let rank = 1;
      let totalP = 1;
      if (client) {
        const { data } = await client
          .from("live_players")
          .select("id,score")
          .eq("room_code", room.code)
          .order("score", { ascending: false });
        if (data) {
          totalP = data.length;
          const idx = data.findIndex((p) => p.id === me.id);
          if (idx >= 0) rank = idx + 1;
        }
      }
      if (room.phase === "podium") {
        window.SoundFX.victory();
        if (rank <= 3) window.ConfettiFX.celebrate();
      }
      containerEl.innerHTML = `
        <div class="kh-player-wait">
          <div class="kh-wait-av">${rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : esc(me.avatar || "🦊")}</div>
          <h2>${room.phase === "podium" ? "KẾT THÚC TRẬN ĐẤU!" : "Xếp Hạng Hiện Tại"}</h2>
          <p style="font-size:20px; font-weight:900; color:#4f46e5;">Hạng #${rank} / ${totalP} • ${me.score} điểm</p>
          <p>${room.phase === "podium" ? "Chúc mừng em đã hoàn thành xuất sắc! Điểm đã lưu vào bảng lớp." : "Chuẩn bị tinh thần cho câu tiếp theo nhé!"}</p>
          ${
            room.phase === "podium"
              ? `<button type="button" class="btn-outline" id="kh-p-home" style="margin-top:10px;">🏠 Về trang chủ</button>`
              : ""
          }
        </div>
      `;
      const homeBtn = document.getElementById("kh-p-home");
      if (homeBtn) {
        homeBtn.addEventListener("click", () => {
          window.SoundFX.click();
          stopAllTimers();
          if (hooks.onExit) hooks.onExit();
        });
      }
    }
  }

  return {
    open(container, opts = {}) {
      containerEl = container;
      hooks = opts;
      renderHub(opts.prefillPin || "");
    },
    stop() {
      stopAllTimers();
    },
  };
})();
