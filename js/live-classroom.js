/* =========================================================
   LiveClassroom — Supabase Realtime Tug-of-War, Kahoot! Live
   & Bảng Điểm Lớp Tập Trung (Xuất Excel)
   ========================================================= */

window.LiveClassroom = (function () {
  const SUPABASE_URL = "https://cplpvlzsuyrzjibcftip.supabase.co";
  const SUPABASE_KEY = "sb_publishable_mxcuDORNCPLPlDMHlkRX5Q_-6yFjH08";

  let sb = null;
  let hostChannel = null;
  let playerChannel = null;
  let pollTimer = null;

  const liveState = {
    role: null, // 'host' | 'player'
    room: null,
    players: [],
    myPlayer: null,
    qIndex: 0,
    score: 0,
    correct: 0,
    answered: false,
    qStartTime: 0,
  };

  function getClient() {
    if (!sb && window.supabase && typeof window.supabase.createClient === "function") {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function genPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function cleanupSubscriptions() {
    const client = getClient();
    if (hostChannel && client) {
      client.removeChannel(hostChannel);
      hostChannel = null;
    }
    if (playerChannel && client) {
      client.removeChannel(playerChannel);
      playerChannel = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  /* ==================== CENTRALIZED CLASS SCORES API ==================== */
  async function submitClassScore({
    studentName,
    className,
    gameTitle,
    score,
    maxScore,
    correctCount,
    totalQuestions,
  }) {
    const client = getClient();
    if (!client) throw new Error("Chưa tải được thư viện Supabase.");
    const { error } = await client.from("class_scores").insert({
      student_name: studentName.trim().slice(0, 75),
      class_name: (className || "").trim().slice(0, 20),
      game_title: (gameTitle || "GameOnTap").slice(0, 80),
      score: Number(score || 0),
      max_score: Number(maxScore || 10),
      correct_count: Number(correctCount || 0),
      total_questions: Number(totalQuestions || 0),
    });
    if (error) throw error;
    return true;
  }

  async function fetchClassScores(filterClass = "") {
    const client = getClient();
    if (!client) throw new Error("Chưa tải được thư viện Supabase.");
    let q = client
      .from("class_scores")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (filterClass.trim()) {
      q = q.ilike("class_name", `%${filterClass.trim()}%`);
    }
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  function exportScoresToExcel(rows, filename = "BangDiem_GameOnTap.csv") {
    const header = "STT,HoTen,Lop,TroChoi,Diem,DiemToiDa,SoCauDung,TongSoCau,ThoiGian";
    const lines = rows.map((r, i) => {
      const dt = r.created_at ? new Date(r.created_at).toLocaleString("vi-VN") : "";
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      return [
        i + 1,
        esc(r.student_name || r.player_name),
        esc(r.class_name || ""),
        esc(r.game_title || ""),
        r.score ?? 0,
        r.max_score ?? "",
        r.correct_count ?? 0,
        r.total_questions ?? r.total_answered ?? "",
        esc(dt),
      ].join(",");
    });
    const csv = "\uFEFF" + [header, ...lines].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ==================== LIVE ROOM HOST (TEACHER PROJECTOR) ==================== */
  async function createLiveRoom({ mode, title, team1Name, team2Name, questions }) {
    const client = getClient();
    if (!client) throw new Error("Chưa kết nối được Supabase (kiểm tra mạng Internet).");
    if (!questions || questions.length === 0) {
      throw new Error("Bộ đề đang trống — hãy chọn môn học hoặc thêm câu hỏi trước!");
    }

    const code = genPin();
    const compactQ = questions.map((q) => ({
      question: q.question,
      options: q.options,
      answer: q.answer,
      explain: q.explain || "",
      partLabel: q.partLabel || title,
    }));

    const { data, error } = await client
      .from("live_rooms")
      .insert({
        code,
        mode,
        title,
        team1_name: team1Name || "Đội Tia Chớp",
        team2_name: team2Name || "Đội Phượng Hoàng",
        status: "waiting",
        questions: compactQ,
      })
      .select()
      .single();

    if (error) throw error;
    liveState.role = "host";
    liveState.room = data;
    liveState.players = [];
    return data;
  }

  async function setRoomStatus(code, status) {
    const client = getClient();
    const { data, error } = await client
      .from("live_rooms")
      .update({ status })
      .eq("code", code)
      .select()
      .single();
    if (error) throw error;
    liveState.room = data;
    return data;
  }

  async function refreshPlayers(code) {
    const client = getClient();
    if (!client) return [];
    const { data } = await client
      .from("live_players")
      .select("*")
      .eq("room_code", code)
      .order("score", { ascending: false });
    liveState.players = data || [];
    return liveState.players;
  }

  function subscribeAsHost(code, onUpdate) {
    cleanupSubscriptions();
    const client = getClient();
    if (!client) return;

    const trigger = async () => {
      await refreshPlayers(code);
      onUpdate(liveState.room, liveState.players);
    };

    hostChannel = client
      .channel(`room-host-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_players", filter: `room_code=eq.${code}` },
        () => trigger()
      )
      .subscribe();

    // Backup light polling every 3s for rock-solid reliability in school labs
    pollTimer = setInterval(trigger, 3000);
    trigger();
  }

  /* ==================== LIVE ROOM PLAYER (STUDENT DEVICE) ==================== */
  async function lookupRoom(code) {
    const client = getClient();
    if (!client) throw new Error("Chưa kết nối được Supabase.");
    const clean = String(code || "").trim();
    const { data, error } = await client
      .from("live_rooms")
      .select("*")
      .eq("code", clean)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error(`Không tìm thấy phòng mã "${clean}". Hãy kiểm tra lại Mã PIN trên bảng!`);
    return data;
  }

  async function joinRoom({ code, playerName, className, team }) {
    const client = getClient();
    const room = await lookupRoom(code);
    const { data: player, error } = await client
      .from("live_players")
      .insert({
        room_code: room.code,
        player_name: playerName.trim().slice(0, 75),
        class_name: (className || "").trim().slice(0, 20),
        team: room.mode === "tug" ? team || "blue" : "solo",
        score: 0,
        correct_count: 0,
        total_answered: 0,
        finished: false,
      })
      .select()
      .single();
    if (error) throw error;

    liveState.role = "player";
    liveState.room = room;
    liveState.myPlayer = player;
    liveState.qIndex = 0;
    liveState.score = 0;
    liveState.correct = 0;
    liveState.answered = false;
    return { room, player };
  }

  function subscribeAsPlayer(code, onRoomChange) {
    cleanupSubscriptions();
    const client = getClient();
    if (!client) return;

    const checkRoom = async () => {
      try {
        const latest = await lookupRoom(code);
        if (latest && (!liveState.room || latest.status !== liveState.room.status)) {
          liveState.room = latest;
          onRoomChange(latest);
        }
      } catch {
        // ignore transient errors
      }
    };

    playerChannel = client
      .channel(`room-player-${code}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "live_rooms", filter: `code=eq.${code}` },
        (payload) => {
          if (payload.new) {
            liveState.room = payload.new;
            onRoomChange(payload.new);
          }
        }
      )
      .subscribe();

    pollTimer = setInterval(checkRoom, 2500);
  }

  async function updateMyProgress({ score, correct, totalAnswered, finished }) {
    const client = getClient();
    if (!client || !liveState.myPlayer) return;
    await client
      .from("live_players")
      .update({
        score,
        correct_count: correct,
        total_answered: totalAnswered,
        finished: Boolean(finished),
        updated_at: new Date().toISOString(),
      })
      .eq("id", liveState.myPlayer.id);

    if (finished && liveState.room) {
      const totalQ = (liveState.room.questions || []).length;
      const maxScore = liveState.room.mode === "kahoot" ? totalQ * 1000 : totalQ;
      await submitClassScore({
        studentName: liveState.myPlayer.player_name,
        className: liveState.myPlayer.class_name,
        gameTitle: `${liveState.room.mode === "tug" ? "Kéo Co Live" : "Kahoot! Live"} (${liveState.room.title})`,
        score,
        maxScore,
        correctCount: correct,
        totalQuestions: totalQ,
      }).catch(() => {});
    }
  }

  /* ==================== UI RENDERERS (HOST & STUDENT) ==================== */
  function renderHostProjector(container, room, players, { onStart, onFinish, onExport }) {
    const qrUrl = `https://lengockhue.github.io/GameOnTap/#room=${room.code}`;
    const qrImg = window.ShareTools
      ? window.ShareTools.getQrImageUrl(qrUrl, 240)
      : `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(qrUrl)}`;

    const isTug = room.mode === "tug";
    const bluePlayers = players.filter((p) => p.team === "blue");
    const redPlayers = players.filter((p) => p.team === "red");
    const blueScore = bluePlayers.reduce((s, p) => s + (p.score || 0), 0);
    const redScore = redPlayers.reduce((s, p) => s + (p.score || 0), 0);
    const diff = redScore - blueScore; // positive = red pulls right, negative = blue pulls left
    const ropePct = Math.max(10, Math.min(90, 50 + diff * 4));

    container.innerHTML = `
      <div class="live-projector">
        <div class="live-pin-header">
          <div class="live-pin-box">
            <span class="live-pin-tag">📡 PHÒNG THI TRỰC TUYẾN (${isTug ? "💪 KÉO CO LIVE" : "⚡ KAHOOT! LIVE"})</span>
            <div class="live-pin-code">${room.code}</div>
            <div class="live-pin-sub">Chủ đề: <strong>${escapeHtml(room.title)}</strong> • ${(room.questions || []).length} câu hỏi</div>
          </div>
          <div class="live-pin-qr">
            <img src="${qrImg}" alt="QR Phòng ${room.code}" />
            <span>Quét QR hoặc nhập PIN <strong>${room.code}</strong></span>
          </div>
        </div>

        <div class="live-host-controls">
          <span class="live-status-pill status-${room.status}">
            ${room.status === "waiting" ? "⏳ Đang chờ học sinh vào phòng" : room.status === "playing" ? "🔥 ĐANG THI ĐẤU TRỰC TIẾP" : "🏁 ĐÃ KẾT THÚC"}
          </span>
          <span class="live-count-pill">👥 ${players.length} học sinh đã tham gia</span>
          ${
            room.status === "waiting"
              ? `<button type="button" class="btn-cta-3d" id="btn-live-start" style="width:auto; padding:10px 24px; font-size:15px;">▶️ BẮT ĐẦU TRẬN ĐẤU!</button>`
              : room.status === "playing"
              ? `<button type="button" class="btn-soft-danger" id="btn-live-finish" style="padding:10px 18px; font-size:14px;">🏁 Kết thúc trận đấu</button>`
              : ""
          }
          <button type="button" class="btn-soft-primary" id="btn-live-export" style="padding:10px 16px;">📥 Xuất Excel lớp</button>
        </div>

        ${
          isTug
            ? `
          <div class="live-tug-arena">
            <div class="live-tug-scores">
              <div class="lt-side lt-blue">🔵 ${escapeHtml(room.team1_name)}: <strong>${blueScore}</strong> lực kéo (${bluePlayers.length} HS)</div>
              <div class="lt-side lt-red"><strong>${redScore}</strong> lực kéo (${redPlayers.length} HS) :${escapeHtml(room.team2_name)} 🔴</div>
            </div>
            <div class="tug-track" style="height:64px; font-size:16px;">
              <span style="color:#1d4ed8; position:relative; z-index:2;">🔵 ${escapeHtml(room.team1_name)}</span>
              <span class="tug-rope-line" style="height:7px;"></span>
              <span class="tug-knot" style="left:${ropePct}%; font-size:34px;">🚩</span>
              <span style="color:#dc2626; position:relative; z-index:2;">${escapeHtml(room.team2_name)} 🔴</span>
            </div>
          </div>
        `
            : ""
        }

        <div class="live-board-wrap">
          <h3 style="margin:0 0 10px; font-size:16px; font-weight:900; color:#3730a3;">🏆 Bảng Xếp Hạng Trực Tiếp</h3>
          ${
            players.length === 0
              ? `<p style="color:var(--text-muted); font-weight:700; text-align:center; padding:18px;">Chưa có học sinh nào vào phòng — chiếu Mã PIN <strong>${room.code}</strong> hoặc Mã QR cho học sinh quét nhé!</p>`
              : `
            <div class="live-leaderboard-list">
              ${players
                .map((p, idx) => {
                  const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                  const teamTag =
                    p.team === "blue"
                      ? `<span class="lt-chip blue">${escapeHtml(room.team1_name)}</span>`
                      : p.team === "red"
                      ? `<span class="lt-chip red">${escapeHtml(room.team2_name)}</span>`
                      : "";
                  return `
                    <div class="live-lb-row ${idx < 3 ? "top3" : ""}">
                      <div class="live-lb-left">
                        <span class="live-lb-rank">${medal}</span>
                        <strong>${escapeHtml(p.player_name)}</strong>
                        ${p.class_name ? `<span class="live-lb-cls">${escapeHtml(p.class_name)}</span>` : ""}
                        ${teamTag}
                      </div>
                      <div class="live-lb-right">
                        <span class="live-lb-prog">${p.correct_count}/${(room.questions || []).length} đúng</span>
                        <strong class="live-lb-score">${p.score} đ</strong>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          `
          }
        </div>
      </div>
    `;

    const startBtn = document.getElementById("btn-live-start");
    if (startBtn) startBtn.addEventListener("click", onStart);
    const finBtn = document.getElementById("btn-live-finish");
    if (finBtn) finBtn.addEventListener("click", onFinish);
    const expBtn = document.getElementById("btn-live-export");
    if (expBtn) expBtn.addEventListener("click", onExport);
  }

  return {
    getClient,
    submitClassScore,
    fetchClassScores,
    exportScoresToExcel,
    createLiveRoom,
    setRoomStatus,
    refreshPlayers,
    subscribeAsHost,
    lookupRoom,
    joinRoom,
    subscribeAsPlayer,
    updateMyProgress,
    renderHostProjector,
    cleanupSubscriptions,
    state: liveState,
  };
})();
