/* =========================================================
   GameOnTap — Bento Tile Homepage + Full Interactive Engines
   ========================================================= */

(function () {
  const STORAGE_KEY = "gameontap_scores_v1";
  const TEACHER_STORAGE_KEY = "gameontap_teacher_cfg_v1";
  const GAMES = window.GAMES_DATA || [];
  const TILES = window.HOMEPAGE_TILES || [];
  const FLASHCARDS = window.FLASHCARDS_DATA || [];

  const CONFIGURABLE_GAMES = [
    { key: "kahoot", icon: "⚡", name: "Games Kahoot!" },
    { key: "canva", icon: "🎨", name: "Mini Canva" },
    { key: "tug", icon: "💪", name: "Arena Kéo Co" },
    { key: "chuongvang", icon: "🔔", name: "Chuông Vàng" },
    { key: "duaxe", icon: "🏎️", name: "Arena Đua Xe" },
    { key: "mines", icon: "💣", name: "Dò Mìn Trắc Nghiệm" },
    { key: "zombie", icon: "🧟", name: "Chặn Zombie" },
    { key: "puzzle", icon: "🖼️", name: "Trò Chơi Lật Mảnh Ghép" },
    { key: "wheel", icon: "🎡", name: "Vòng Quay May Mắn" },
    { key: "match-all", icon: "🧩", name: "Kéo Thả Nối Ý" },
    { key: "flashcard", icon: "🃏", name: "Thẻ Lật Ghi Nhớ" },
  ];

  function loadTeacherConfig() {
    try {
      const parsed = JSON.parse(localStorage.getItem(TEACHER_STORAGE_KEY) || "null");
      if (parsed && typeof parsed === "object") {
        return {
          globalBank: parsed.globalBank || "all",
          globalLesson: parsed.globalLesson || "all",
          questionCount: Number(parsed.questionCount || 0),
          perGame: parsed.perGame || {},
          customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
        };
      }
    } catch {
      // ignore
    }
    return { globalBank: "all", globalLesson: "all", questionCount: 0, perGame: {}, customQuestions: [] };
  }

  let teacherCfg = loadTeacherConfig();

  function saveTeacherConfig() {
    try {
      localStorage.setItem(TEACHER_STORAGE_KEY, JSON.stringify(teacherCfg));
    } catch {
      // ignore
    }
    updateTeacherPill();
  }

  function getBankLabel(bankId) {
    if (bankId === "all") return "Tất cả môn";
    if (bankId === "custom") return "Đề GV tự tạo";
    const g = GAMES.find((x) => x.id === bankId);
    return g ? `${g.subject} (${g.grade})` : "Tất cả môn";
  }

  function getBankShortLabel(bankId) {
    if (bankId === "all") return "Liên môn";
    if (bankId === "custom") return "Đề GV";
    const g = GAMES.find((x) => x.id === bankId);
    return g ? g.subject : "Liên môn";
  }

  function getEffectiveBankForArcade(mode) {
    const ov = teacherCfg.perGame[mode];
    if (ov && ov !== "default") return ov;
    return teacherCfg.globalBank || "all";
  }

  const state = {
    selectedCategory: "Tất cả",
    searchQuery: "",
    activeGame: null,
    activeMode: "all",
    arcadeMode: null, // null | 'tug' | 'mines' | 'zombie' | 'puzzle' | 'wheel' | 'match-all' | 'flashcard'
    queue: [],
    currentIndex: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    maxStreak: 0,
    answered: false,
    timerSeconds: 0,
    timerInterval: null,
    // Match sub-state
    matchLeftIdx: null,
    matchMatched: new Set(),
    matchMistakes: 0,
    // Arcade sub-state
    tugPos: 50, // 0 = blue (left) wins, 100 = red (right) wins
    tugLobby: false,
    tugTeam1: "Đội Tia Chớp",
    tugTeam2: "Đội Phượng Hoàng",
    tugSelectedSide: "blue", // "blue" | "red"
    tugPlayerName: "",
    lives: 3,
    zombieDist: 10, // % from right; >= 82 means breach
    puzzleRevealed: new Set(),
    puzzleActivePiece: null,
    wheelBonus: 1,
    wheelAngle: 0,
    wheelReady: false,
    flashFlipped: false,
    flashKnown: 0,
    // New Arena sub-state
    chuongLifelineUsed: false,
    racePlayerPos: 6,
    raceBotPos: 6,
    canvaStickers: [],
  };

  const views = {
    home: document.getElementById("view-home"),
    intro: document.getElementById("view-intro"),
    play: document.getElementById("view-play"),
    result: document.getElementById("view-result"),
    nameWheel: document.getElementById("view-name-wheel"),
    live: document.getElementById("view-live"),
    kahoot: document.getElementById("view-kahoot"),
    quizizz: document.getElementById("view-quizizz"),
    wayground: document.getElementById("view-wayground"),
    zep: document.getElementById("view-zep"),
  };

  const els = {
    subjectFilters: document.getElementById("subject-filters"),
    searchInput: document.getElementById("search-input"),
    gamesGrid: document.getElementById("games-grid"),
    introStage: document.getElementById("intro-stage"),
    playGameBadge: document.getElementById("play-game-badge"),
    playModeBadge: document.getElementById("play-mode-badge"),
    hudScoreVal: document.getElementById("hud-score-val"),
    hudStreakVal: document.getElementById("hud-streak-val"),
    hudTimerChip: document.getElementById("hud-timer-chip"),
    hudTimerVal: document.getElementById("hud-timer-val"),
    progressWrap: document.getElementById("progress-wrap"),
    progressLabel: document.getElementById("progress-label"),
    progressPercent: document.getElementById("progress-percent"),
    progressFill: document.getElementById("progress-fill"),
    playStage: document.getElementById("play-stage"),
    resultCard: document.getElementById("result-card"),
    totalPointsDisplay: document.getElementById("total-points-display"),
    btnGoHome: document.getElementById("btn-go-home"),
    btnIntroBack: document.getElementById("btn-intro-back"),
    btnPlayExit: document.getElementById("btn-play-exit"),
    btnSoundToggle: document.getElementById("btn-sound-toggle"),
    soundIcon: document.getElementById("sound-icon"),
    soundLabel: document.getElementById("sound-label"),
    btnAchievements: document.getElementById("btn-achievements"),
    achievementsModal: document.getElementById("achievements-modal"),
    achievementsBody: document.getElementById("achievements-body"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    btnCloseModal2: document.getElementById("btn-close-modal-2"),
    btnResetProgress: document.getElementById("btn-reset-progress"),
    hotFloat: document.getElementById("hot-float"),
    btnCloseHot: document.getElementById("btn-close-hot"),
    btnOpenHot: document.getElementById("btn-open-hot"),
    btnTeacherConfig: document.getElementById("btn-teacher-config"),
    teacherPillLabel: document.getElementById("teacher-pill-label"),
    teacherModal: document.getElementById("teacher-modal"),
    btnCloseTeacher: document.getElementById("btn-close-teacher"),
    btnSaveTeacher: document.getElementById("btn-save-teacher"),
    btnResetTeacher: document.getElementById("btn-reset-teacher"),
    globalSubjectSelect: document.getElementById("global-subject-select"),
    globalLessonSelect: document.getElementById("global-lesson-select"),
    sgkLessonSection: document.getElementById("sgk-lesson-section"),
    yccdPreviewBox: document.getElementById("yccd-preview-box"),
    yccdPreviewText: document.getElementById("yccd-preview-text"),
    globalQCountSelect: document.getElementById("global-qcount-select"),
    globalSubjectHint: document.getElementById("global-subject-hint"),
    perGameList: document.getElementById("per-game-list"),
    teacherTabAssign: document.getElementById("teacher-tab-assign"),
    teacherTabCustom: document.getElementById("teacher-tab-custom"),
    customQCount: document.getElementById("custom-q-count"),
    customQCount2: document.getElementById("custom-q-count-2"),
    aiSubjectSelect: document.getElementById("ai-subject-select"),
    aiCountSelect: document.getElementById("ai-count-select"),
    aiTopicInput: document.getElementById("ai-topic-input"),
    btnAiGenerate: document.getElementById("btn-ai-generate"),
    teacherFileUpload: document.getElementById("teacher-file-upload"),
    btnDlExcelTpl: document.getElementById("btn-dl-excel-tpl"),
    btnDlWordTpl: document.getElementById("btn-dl-word-tpl"),
    btnClearAllCq: document.getElementById("btn-clear-all-cq"),
    customQForm: document.getElementById("custom-q-form"),
    customQList: document.getElementById("custom-q-list"),
    toast: document.getElementById("toast"),
  };

  /* ==================== HELPERS ==================== */
  function loadScores() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveGameScore(gameId, score, maxPossible, correct, total) {
    const data = loadScores();
    const prev = data[gameId];
    const bestScore = prev ? Math.max(prev.bestScore, score) : score;
    const plays = prev ? prev.plays + 1 : 1;
    data[gameId] = {
      bestScore: Number(bestScore.toFixed(2)),
      maxPossible: Number(maxPossible.toFixed(2)),
      lastCorrect: correct,
      lastTotal: total,
      plays,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
    updateTopbarPoints();
  }

  function updateTopbarPoints() {
    const data = loadScores();
    const total = Object.values(data).reduce((sum, item) => sum + (item.bestScore || 0), 0);
    els.totalPointsDisplay.textContent = formatScore(total);
  }

  function formatScore(num) {
    if (Number.isInteger(num)) return String(num);
    return Number(num).toFixed(2).replace(/\.?0+$/, "");
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getMcqPoolByBank(bankId) {
    if (bankId === "custom") {
      if (teacherCfg.customQuestions.length > 0) {
        return shuffle(
          teacherCfg.customQuestions.map((q, i) => ({
            ...q,
            type: "mcq",
            partLabel: `Bộ đề Giáo viên • Câu ${i + 1}`,
          }))
        );
      }
      showToast("Chưa có câu hỏi tự tạo — đang dùng bộ câu hỏi tổng hợp!");
    }

    if (bankId && bankId !== "all" && bankId !== "custom") {
      const g = GAMES.find((x) => x.id === bankId);
      if (g) {
        let mcqs = g.items
          .filter((it) => it.type === "mcq")
          .map((it) => ({ ...it, partLabel: it.partLabel || `${g.subject} • ${g.grade}` }));

        // If teacher selected a specific SGK Tin 6-7-8-9 lesson, filter strictly to that lesson!
        if (
          bankId === teacherCfg.globalBank &&
          teacherCfg.globalLesson &&
          teacherCfg.globalLesson !== "all"
        ) {
          const byLesson = mcqs.filter((it) => it.lessonId === teacherCfg.globalLesson);
          if (byLesson.length > 0) mcqs = byLesson;
        }
        if (mcqs.length > 0) return shuffle(mcqs);
      }
    }

    const pool = [];
    GAMES.forEach((g) => {
      g.items.forEach((it) => {
        if (it.type === "mcq") {
          pool.push({ ...it, partLabel: `${g.subject} • ${g.grade}` });
        }
      });
    });
    return shuffle(pool);
  }

  function getMatchPoolByBank(bankId) {
    const matchItems = [];
    if (bankId && bankId !== "all" && bankId !== "custom") {
      const g = GAMES.find((x) => x.id === bankId);
      if (g) {
        g.items.forEach((it) => {
          if (it.type === "match") matchItems.push(it);
        });
      }
      if (matchItems.length > 0) return matchItems;
    }
    GAMES.forEach((g) => g.items.forEach((it) => { if (it.type === "match") matchItems.push(it); }));
    return matchItems;
  }

  function getFlashcardsByBank(bankId) {
    if (bankId === "custom" && teacherCfg.customQuestions.length > 0) {
      const letters = ["A", "B", "C", "D"];
      return teacherCfg.customQuestions.map((q) => ({
        tag: "Đề GV tự tạo",
        front: q.question,
        back: `Đáp án đúng (${letters[q.answer]}): ${q.options[q.answer]}${q.explain ? `\n${q.explain}` : ""}`,
      }));
    }
    if (bankId && bankId !== "all" && bankId !== "custom") {
      const g = GAMES.find((x) => x.id === bankId);
      if (g) {
        const cards = FLASHCARDS.filter((c) =>
          c.tag.toLowerCase().includes(g.subject.toLowerCase().split(" ")[0])
        );
        if (cards.length > 0) return cards;
        // Fallback: generate flashcards from the subject's MCQ questions
        return g.items
          .filter((it) => it.type === "mcq")
          .slice(0, 8)
          .map((it) => ({
            tag: `${g.subject} • ${g.grade}`,
            front: it.question,
            back: `${it.options[it.answer]}${it.explain ? `\n${it.explain}` : ""}`,
          }));
      }
    }
    return [...FLASHCARDS];
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2400);
  }

  function showView(name) {
    stopTimer();
    if (window.TinMiniGames) window.TinMiniGames.stopAll();
    if (name !== "live" && window.LiveClassroom) window.LiveClassroom.cleanupSubscriptions();
    if (name !== "kahoot" && window.KahootEngine) window.KahootEngine.stop();
    if (name !== "quizizz" && window.QuizizzEngine) window.QuizizzEngine.stop();
    if (name !== "wayground" && window.WaygroundEngine) window.WaygroundEngine.stop();
    if (name !== "zep" && window.ZepQuizEngine) window.ZepQuizEngine.stop();
    Object.entries(views).forEach(([k, el]) => {
      el.classList.toggle("active", k === name);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ==================== HOMEPAGE BENTO TILES ==================== */
  function renderFilters() {
    const categories = ["Tất cả", "Ôn tập môn học", "Thi đấu vui nhộn", "Ghi nhớ & Ghép thẻ"];
    els.subjectFilters.innerHTML = categories
      .map(
        (cat) => `
      <button
        type="button"
        class="filter-pill ${state.selectedCategory === cat ? "active" : ""}"
        data-cat="${cat}"
      >${cat}</button>
    `
      )
      .join("");

    els.subjectFilters.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        state.selectedCategory = btn.dataset.cat;
        renderFilters();
        renderTilesGrid();
      });
    });
  }

  function handleTileAction(action) {
    if (!action) return;
    window.SoundFX.click();
    if (action.type === "intro") {
      openIntro(action.gameId);
    } else if (action.type === "arcade") {
      startArcade(action.mode);
    } else if (action.type === "name-wheel") {
      openNameWheel(action.grade);
    }
  }

  function openNameWheel(gradeId) {
    if (window.NameWheel) {
      window.NameWheel.configure({
        onHome: () => {
          renderTilesGrid();
          showView("home");
        },
        showToast,
      });
      window.NameWheel.open(gradeId);
    }
    showView("nameWheel");
  }

  function renderTilesGrid() {
    const scores = loadScores();
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = TILES.filter((t) => {
      const matchCat =
        state.selectedCategory === "Tất cả" || t.category === state.selectedCategory;
      const textBlob = `${t.title} ${t.desc || ""} ${
        (t.quickLinks || []).map((l) => l.label).join(" ")
      }`.toLowerCase();
      const matchSearch = !q || textBlob.includes(q);
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      els.gamesGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding: 48px 20px; color: var(--text-muted); font-weight: 700;">
          <div style="font-size:44px; margin-bottom:10px;">🔎</div>
          Không tìm thấy trò chơi phù hợp với "<strong>${escapeHtml(state.searchQuery)}</strong>".
        </div>
      `;
      return;
    }

    els.gamesGrid.innerHTML = filtered
      .map((tile) => {
        if (tile.featured) {
          const linksHtml = tile.quickLinks
            .map((lk, idx) => {
              const dot = idx < tile.quickLinks.length - 1 ? `<span class="featured-dot">•</span>` : "";
              const badge = lk.isNew ? `<span class="new-tag">MỚI</span>` : "";
              return `<button type="button" class="featured-link-btn" style="color:${lk.color}" data-tile-id="${tile.id}" data-link-idx="${idx}">${escapeHtml(lk.label)}${badge}</button>${dot}`;
            })
            .join("");

          return `
            <article class="game-tile featured">
              <button type="button" class="tile-share-btn" data-share-type="${tile.action.type}" data-share-id="${tile.action.gameId || tile.action.mode || tile.action.grade || ""}" title="Tạo Link &amp; Mã QR chia sẻ">🔗</button>
              <span class="featured-badge">${tile.badge}</span>
              <h2 class="tile-title" data-tile-action="${tile.id}">${escapeHtml(tile.title)}</h2>
              <div class="tile-body">
                <div class="tile-left">
                  <div class="tile-icon-box" style="background:${tile.iconBg}" data-tile-action="${tile.id}">
                    ${tile.icon}
                  </div>
                  <button type="button" class="btn-tile-start" data-tile-action="${tile.id}">Bắt đầu</button>
                </div>
                <div class="tile-right">
                  <div class="featured-links">${linksHtml}</div>
                </div>
              </div>
            </article>
          `;
        }

        const rec = tile.scoreGameId ? scores[tile.scoreGameId] : null;
        const gameObj = tile.scoreGameId ? GAMES.find((g) => g.id === tile.scoreGameId) : null;
        const scoreChip =
          rec && gameObj
            ? `<span class="tile-score-chip">🏆 ${formatScore(rec.bestScore)}/${formatScore(gameObj.maxScore)}đ</span>`
            : "";

        let bankChip = "";
        if (tile.action && tile.action.type === "arcade") {
          const effBank = getEffectiveBankForArcade(tile.action.mode);
          if (effBank !== "all") {
            bankChip = `<span class="tile-bank-chip">📚 ${escapeHtml(getBankShortLabel(effBank))}</span>`;
          }
        }

        const chipsHtml =
          scoreChip || bankChip
            ? `<div class="tile-meta-chips">${bankChip}${scoreChip}</div>`
            : "";

        const shareIdVal = tile.action ? (tile.action.gameId || tile.action.mode || tile.action.grade || "") : "";
        const shareTypeVal = tile.action ? tile.action.type : "home";

        return `
          <article class="game-tile">
            <button type="button" class="tile-share-btn" data-share-type="${shareTypeVal}" data-share-id="${shareIdVal}" title="Tạo Link &amp; Mã QR cho ${escapeHtml(tile.title)}">🔗</button>
            <h2 class="tile-title" data-tile-action="${tile.id}">${escapeHtml(tile.title)}</h2>
            <div class="tile-body">
              <div class="tile-left">
                <div class="tile-icon-box" style="background:${tile.iconBg}" data-tile-action="${tile.id}">
                  ${tile.icon}
                </div>
                <button type="button" class="btn-tile-start" data-tile-action="${tile.id}">Bắt đầu</button>
              </div>
              <div class="tile-right">
                <p class="tile-desc">${escapeHtml(tile.desc)}</p>
                ${chipsHtml}
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Bind standard tile actions
    els.gamesGrid.querySelectorAll("[data-tile-action]").forEach((el) => {
      el.addEventListener("click", () => {
        const tile = TILES.find((t) => t.id === el.dataset.tileAction);
        if (tile) handleTileAction(tile.action);
      });
    });

    // Bind featured colorful inline quick-links
    els.gamesGrid.querySelectorAll("[data-link-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tile = TILES.find((t) => t.id === btn.dataset.tileId);
        const lk = tile && tile.quickLinks[Number(btn.dataset.linkIdx)];
        if (lk) handleTileAction(lk.action);
      });
    });

    // Bind per-tile Share QR buttons
    els.gamesGrid.querySelectorAll(".tile-share-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.SoundFX.click();
        openShareModal(btn.dataset.shareType, btn.dataset.shareId);
      });
    });
  }

  /* ==================== INTRO VIEW (EXACT FIRST SCREENSHOT STYLE) ==================== */
  function openIntro(gameId) {
    const game = GAMES.find((g) => g.id === gameId);
    if (!game) return;
    state.activeGame = game;
    state.arcadeMode = null;

    const primaryMode = game.modes.find((m) => m.isPrimary) || game.modes[0];
    const subModes = game.modes.filter((m) => !m.isPrimary);

    els.introStage.style.setProperty("--intro-grad", game.gradient);
    els.introStage.style.setProperty("--card-btn-grad", game.btnGradient);
    els.introStage.style.setProperty("--card-btn-shadow", game.btnShadow);

    els.introStage.innerHTML = `
      <div class="intro-icons" aria-hidden="true">
        ${game.icons.map((ic, i) => `<span class="float-icon d${i + 1}">${ic}</span>`).join("")}
      </div>
      <h1 class="intro-title">${escapeHtml(game.title)}</h1>
      <p class="intro-subtitle">${escapeHtml(game.subtitle)}</p>

      <div class="intro-info-box">
        <h3>${game.infoTitle}</h3>
        <ul>
          ${game.infoBullets
            .map((b) => `<li><span class="bullet">${b.icon}</span><span>${b.html}</span></li>`)
            .join("")}
        </ul>
      </div>

      <div class="intro-cta-wrap">
        <button type="button" class="btn-cta-3d" id="intro-btn-primary">${primaryMode.label}</button>
      </div>

      ${
        subModes.length
          ? `<div class="intro-sub-modes">
              ${subModes
                .map(
                  (m) =>
                    `<button type="button" class="mode-pill ${m.pillClass || "blue"}" data-intro-mode="${m.id}">${m.label}</button>`
                )
                .join("")}
            </div>`
          : ""
      }
    `;

    document.getElementById("intro-btn-primary").addEventListener("click", () => {
      window.SoundFX.click();
      startGame(game.id, primaryMode.id);
    });

    els.introStage.querySelectorAll("[data-intro-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        startGame(game.id, btn.dataset.introMode);
      });
    });

    showView("intro");
  }

  /* ==================== STANDARD SUBJECT GAMEPLAY ==================== */
  function startGame(gameId, modeId = "all") {
    const game = GAMES.find((g) => g.id === gameId);
    if (!game) return;

    const queue = modeId === "all" ? [...game.items] : game.items.filter((it) => it.part === modeId);
    if (!queue.length) return;

    state.activeGame = game;
    state.activeMode = modeId;
    state.arcadeMode = null;
    state.queue = queue;
    state.currentIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.answered = false;

    const modeObj = game.modes.find((m) => m.id === modeId);
    els.playGameBadge.textContent = game.title;
    els.playModeBadge.textContent = modeId === "all" ? "Toàn bộ đề" : modeObj ? modeObj.label : modeId;
    els.progressWrap.classList.remove("hidden");

    showView("play");
    if (game.enableTimer) startTimer();
    else els.hudTimerChip.classList.add("hidden");

    renderCurrentTurn();
  }

  /* ==================== ARCADE MINI-GAMES LAUNCHER ==================== */
  function startArcade(mode) {
    state.arcadeMode = mode;
    state.currentIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.answered = false;
    els.hudTimerChip.classList.add("hidden");
    els.progressWrap.classList.remove("hidden");

    const effBank = getEffectiveBankForArcade(mode);
    const bankLabel = getBankShortLabel(effBank);
    const mcqPool = getMcqPoolByBank(effBank);
    const limitFor = (defaultN) => {
      const cfgN = Number(teacherCfg.questionCount || 0);
      if (cfgN >= 999) return mcqPool.length;
      return cfgN > 0 ? Math.min(cfgN, mcqPool.length) : Math.min(defaultN, mcqPool.length);
    };

    if (mode === "typing" || mode === "binary") {
      showView("play");
      els.playGameBadge.textContent =
        mode === "typing" ? "⌨️ Gõ Phím 10 Ngón (WPM)" : "💡 Công Tắc Nhị Phân (0–1)";
      els.playModeBadge.textContent = "Thực hành Tin học";

      const hooks = {
        updateHud({ scoreText, streak, progressCurrent, progressTotal }) {
          els.hudScoreVal.textContent = scoreText;
          els.hudStreakVal.textContent = String(streak || 0);
          els.progressLabel.textContent = `Lượt ${progressCurrent} / ${progressTotal}`;
          const pct = Math.round(((progressCurrent - 1) / Math.max(1, progressTotal)) * 100);
          els.progressPercent.textContent = `${pct}%`;
          els.progressFill.style.width = `${pct}%`;
        },
        onFinish(res) {
          window.SoundFX.victory();
          window.ConfettiFX.celebrate();
          els.progressFill.style.width = "100%";
          els.progressPercent.textContent = "100%";
          els.resultCard.innerHTML = `
            <div class="result-trophy">🏆</div>
            <h2 class="result-title">${escapeHtml(res.headline)}</h2>
            <p class="result-sub">${escapeHtml(res.title)} • ${escapeHtml(res.sub)}</p>
            <div class="result-stats">
              <div class="result-stat-box">
                <div class="result-stat-val">${res.score} ${res.scoreUnit}</div>
                <div class="result-stat-label">Thành tích đạt được</div>
              </div>
              <div class="result-stat-box">
                <div class="result-stat-val">${res.correct} / ${res.total}</div>
                <div class="result-stat-label">Hoàn thành xuất sắc</div>
              </div>
              <div class="result-stat-box">
                <div class="result-stat-val">${res.extraValue}</div>
                <div class="result-stat-label">${escapeHtml(res.extraLabel)}</div>
              </div>
            </div>
            <div class="result-submit-cloud" id="result-submit-cloud">
        <div style="font-size:13.5px; font-weight:900; color:#047857;">📤 Nộp điểm lên Bảng Điểm Lớp Thầy Lê Ngọc Khuê:</div>
        <div class="result-submit-row">
          <input type="text" id="res-stu-name" class="teacher-input" placeholder="Họ và tên học sinh..." value="${escapeHtml(state.tugPlayerName || "")}" />
          <input type="text" id="res-stu-class" class="teacher-input" placeholder="Lớp (vd: 9.1)" style="max-width:130px;" />
          <button type="button" class="btn-tile-start" id="btn-submit-cloud-score" style="width:auto; padding:9px 18px; font-size:13.5px;">☁️ Nộp điểm</button>
        </div>
      </div>

      <div class="result-actions">
              <button type="button" class="btn-cta-3d" id="btn-replay">🔄 Chơi lại lượt này</button>
              <button type="button" class="btn-outline" id="btn-result-home">🏠 Về trang chủ</button>
            </div>
          `;
          const submitCloudBtn = document.getElementById("btn-submit-cloud-score");
    if (submitCloudBtn && window.LiveClassroom) {
      submitCloudBtn.addEventListener("click", async () => {
        const sName = (document.getElementById("res-stu-name").value || "").trim();
        const sClass = (document.getElementById("res-stu-class").value || "").trim();
        if (!sName) {
          showToast("Hãy nhập họ tên của em trước khi nộp điểm nhé!");
          return;
        }
        submitCloudBtn.disabled = true;
        submitCloudBtn.textContent = "⏳ Đang gửi...";
        try {
          await window.LiveClassroom.submitClassScore({
            studentName: sName,
            className: sClass,
            gameTitle: game.title,
            score: state.score,
            maxScore: maxPossible,
            correctCount: state.correctCount,
            totalQuestions: total,
          });
          window.SoundFX.correct(2);
          document.getElementById("result-submit-cloud").innerHTML = `
            <div style="font-weight:900; color:#15803d; text-align:center;">
              ✅ Đã nộp điểm của <strong>${escapeHtml(sName)}</strong> ${sClass ? `(Lớp ${escapeHtml(sClass)})` : ""} lên Bảng Điểm Lớp thành công!
            </div>
          `;
        } catch (err) {
          submitCloudBtn.disabled = false;
          submitCloudBtn.textContent = "☁️ Nộp điểm";
          showToast(`❌ Lỗi nộp điểm: ${err.message || "Kiểm tra mạng"}`);
        }
      });
    }

    document.getElementById("btn-replay").addEventListener("click", () => {
            window.SoundFX.click();
            startArcade(mode);
          });
          document.getElementById("btn-result-home").addEventListener("click", () => {
            window.SoundFX.click();
            renderTilesGrid();
            showView("home");
          });
          showView("result");
        },
      };

      if (mode === "typing") window.TinMiniGames.startTyping(els.playStage, hooks);
      else window.TinMiniGames.startBinary(els.playStage, hooks);
      return;
    }

    if (mode === "kahoot") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-kahoot", title: "Games Kahoot!", pointsPerCorrect: 1000, maxScore: state.queue.length * 1000, enableTimer: true };
      els.playGameBadge.textContent = "⚡ Games Kahoot!";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} (${state.queue.length} câu)`;
      startTimer();
    } else if (mode === "canva") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-canva", title: "Mini Canva", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.canvaStickers = [];
      els.playGameBadge.textContent = "🎨 Mini Canva";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} (${state.queue.length} câu)`;
    } else if (mode === "chuongvang") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-chuongvang", title: "Rung Chuông Vàng", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.chuongLifelineUsed = false;
      els.playGameBadge.textContent = "🔔 Rung Chuông Vàng";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} • Đấu trí`;
    } else if (mode === "duaxe") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-duaxe", title: "Arena Đua Xe", pointsPerCorrect: 1, maxScore: state.queue.length, enableTimer: true };
      state.racePlayerPos = 6;
      state.raceBotPos = 6;
      els.playGameBadge.textContent = "🏎️ Arena Đua Xe";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} • Tốc độ`;
      startTimer();
    } else if (mode === "tug") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-tug", title: "Kéo Co Tri Thức", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.tugPos = 50;
      state.tugLobby = true;
      els.playGameBadge.textContent = "💪 Kéo Co Tri Thức";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} (${state.queue.length} câu)`;
    } else if (mode === "mines") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-mines", title: "Dò Mìn Trắc Nghiệm", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.lives = 3;
      els.playGameBadge.textContent = "💣 Dò Mìn Trắc Nghiệm";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} • 3 tim`;
    } else if (mode === "zombie") {
      state.queue = mcqPool.slice(0, limitFor(8));
      state.activeGame = { id: "arcade-zombie", title: "Chặn Zombie", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.zombieDist = 12;
      els.playGameBadge.textContent = "🧟 Chặn Zombie";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} (${state.queue.length} câu)`;
    } else if (mode === "puzzle") {
      state.queue = mcqPool.slice(0, Math.min(6, mcqPool.length));
      state.activeGame = { id: "arcade-puzzle", title: "Trò Chơi Lật Mảnh Ghép", pointsPerCorrect: 1, maxScore: state.queue.length };
      state.puzzleRevealed = new Set();
      state.puzzleActivePiece = null;
      els.playGameBadge.textContent = "🖼️ Lật Mảnh Ghép";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel}`;
    } else if (mode === "wheel") {
      state.queue = mcqPool.slice(0, limitFor(6));
      state.activeGame = { id: "arcade-wheel", title: "Vòng Quay May Mắn", pointsPerCorrect: 10, maxScore: 100 };
      state.wheelBonus = 10;
      state.wheelAngle = 0;
      state.wheelReady = false;
      els.playGameBadge.textContent = "🎡 Vòng Quay May Mắn";
      els.playModeBadge.textContent = `Bộ đề: ${bankLabel} (${state.queue.length} lượt)`;
    } else if (mode === "match-all") {
      const matchItems = getMatchPoolByBank(effBank);
      state.activeGame = { id: "arcade-match", title: "Kéo Thả Nối Ý", pointsPerCorrect: 1, maxScore: matchItems.length };
      state.queue = matchItems;
      els.playGameBadge.textContent = "🧩 Kéo Thả Nối Ý";
      els.playModeBadge.textContent = `${bankLabel} • ${matchItems.length} vòng`;
    } else if (mode === "flashcard") {
      const cards = getFlashcardsByBank(effBank);
      state.activeGame = { id: "arcade-flash", title: "Thẻ Lật Ghi Nhớ", pointsPerCorrect: 1, maxScore: cards.length };
      state.queue = cards;
      state.flashFlipped = false;
      state.flashKnown = 0;
      els.playGameBadge.textContent = "🃏 Thẻ Lật Ghi Nhớ";
      els.playModeBadge.textContent = `${bankLabel} • ${cards.length} thẻ`;
    }

    showView("play");
    renderCurrentTurn();
  }

  /* ==================== TIMER & HUD ==================== */
  function startTimer() {
    stopTimer();
    state.timerSeconds = 0;
    els.hudTimerChip.classList.remove("hidden");
    els.hudTimerVal.textContent = "00:00";
    state.timerInterval = setInterval(() => {
      state.timerSeconds += 1;
      els.hudTimerVal.textContent = formatTime(state.timerSeconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function updateHud() {
    const total = state.queue.length;
    const done = state.arcadeMode === "puzzle" ? state.puzzleRevealed.size : state.currentIndex;
    const current = Math.min(done + 1, total);
    const pct = total ? Math.round((done / total) * 100) : 0;

    els.hudScoreVal.textContent = `${formatScore(state.score)} đ`;
    els.hudStreakVal.textContent = String(state.streak);
    els.progressLabel.textContent = `Lượt ${current} / ${total}`;
    els.progressPercent.textContent = `${pct}%`;
    els.progressFill.style.width = `${pct}%`;
  }

  /* ==================== TURN ROUTER ==================== */
  function renderCurrentTurn() {
    updateHud();

    if (state.arcadeMode === "tug" && state.tugLobby) {
      els.progressWrap.classList.add("hidden");
      renderTugLobby();
      return;
    }
    els.progressWrap.classList.remove("hidden");

    if (state.arcadeMode === "flashcard") {
      renderFlashcard();
      return;
    }

    if (state.arcadeMode === "puzzle") {
      if (state.puzzleRevealed.size >= state.queue.length) {
        finishGame();
        return;
      }
      renderPuzzleBoard();
      return;
    }

    if (state.arcadeMode === "wheel" && !state.wheelReady) {
      if (state.currentIndex >= state.queue.length) {
        finishGame();
        return;
      }
      renderWheelSpin();
      return;
    }

    const item = state.queue[state.currentIndex];
    if (!item) {
      finishGame();
      return;
    }

    state.answered = false;
    const bannerHtml = buildArcadeBanner();

    if (item.type === "mcq") renderMcq(item, bannerHtml);
    else if (item.type === "tf") renderTrueFalse(item, bannerHtml);
    else if (item.type === "match") renderMatch(item);
  }

  function renderTugLobby() {
    const blueSelected = state.tugSelectedSide === "blue";
    const redSelected = state.tugSelectedSide === "red";

    els.playStage.innerHTML = `
      <div class="tug-lobby">
        <div class="q-part-tag">💪 Kéo Co Tri Thức • Chọn Đội Thi Đấu</div>
        <h2 class="tug-lobby-title">Chọn Tên Đội Của Bạn!</h2>
        <p class="tug-lobby-sub">Mỗi học sinh / thiết bị chọn một đội bên dưới để cùng kéo dây giành chiến thắng</p>

        <div class="tug-player-row">
          <label for="tug-player-input">👤 Tên học sinh (không bắt buộc):</label>
          <input
            type="text"
            id="tug-player-input"
            class="teacher-input"
            placeholder="Ví dụ: Nguyễn Minh An..."
            value="${escapeHtml(state.tugPlayerName)}"
          />
        </div>

        <div class="tug-teams-grid">
          <div class="tug-team-card team-blue ${blueSelected ? "selected" : ""}" data-pick-side="blue">
            ${blueSelected ? '<span class="tug-selected-pill">✓ ĐANG CHỌN</span>' : ""}
            <div class="tug-team-icon">⚡</div>
            <div class="tug-team-role">🔵 ĐỘI BÊN TRÁI (XANH)</div>
            <input
              type="text"
              id="tug-team1-input"
              class="tug-team-input"
              value="${escapeHtml(state.tugTeam1)}"
              placeholder="Nhập tên Đội Xanh..."
            />
            <div class="tug-presets">
              <button type="button" class="tug-preset-chip" data-preset-side="blue" data-preset-val="Tổ 1">Tổ 1</button>
              <button type="button" class="tug-preset-chip" data-preset-side="blue" data-preset-val="Đội Tia Chớp">Tia Chớp</button>
              <button type="button" class="tug-preset-chip" data-preset-side="blue" data-preset-val="Đội Rồng Xanh">Rồng Xanh</button>
            </div>
          </div>

          <div class="tug-team-card team-red ${redSelected ? "selected" : ""}" data-pick-side="red">
            ${redSelected ? '<span class="tug-selected-pill">✓ ĐANG CHỌN</span>' : ""}
            <div class="tug-team-icon">🔥</div>
            <div class="tug-team-role">🔴 ĐỘI BÊN PHẢI (ĐỎ)</div>
            <input
              type="text"
              id="tug-team2-input"
              class="tug-team-input"
              value="${escapeHtml(state.tugTeam2)}"
              placeholder="Nhập tên Đội Đỏ..."
            />
            <div class="tug-presets">
              <button type="button" class="tug-preset-chip" data-preset-side="red" data-preset-val="Tổ 2">Tổ 2</button>
              <button type="button" class="tug-preset-chip" data-preset-side="red" data-preset-val="Đội Phượng Hoàng">Phượng Hoàng</button>
              <button type="button" class="tug-preset-chip" data-preset-side="red" data-preset-val="Đội Sư Tử">Sư Tử</button>
            </div>
          </div>
        </div>

        <button type="button" class="btn-cta-3d" id="btn-tug-start" style="max-width:340px;">
          🚀 VÀO SÂN KÉO CO NGAY!
        </button>
      </div>
    `;

    const playerInput = document.getElementById("tug-player-input");
    const t1Input = document.getElementById("tug-team1-input");
    const t2Input = document.getElementById("tug-team2-input");

    const syncInputs = () => {
      state.tugPlayerName = playerInput.value.trim();
      state.tugTeam1 = t1Input.value.trim() || "Đội Xanh";
      state.tugTeam2 = t2Input.value.trim() || "Đội Đỏ";
    };

    els.playStage.querySelectorAll("[data-pick-side]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.tagName === "INPUT" || e.target.classList.contains("tug-preset-chip")) return;
        syncInputs();
        window.SoundFX.click();
        state.tugSelectedSide = card.dataset.pickSide;
        renderTugLobby();
      });
    });

    t1Input.addEventListener("focus", () => {
      if (state.tugSelectedSide !== "blue") {
        syncInputs();
        state.tugSelectedSide = "blue";
        renderTugLobby();
        const el = document.getElementById("tug-team1-input");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
    });

    t2Input.addEventListener("focus", () => {
      if (state.tugSelectedSide !== "red") {
        syncInputs();
        state.tugSelectedSide = "red";
        renderTugLobby();
        const el = document.getElementById("tug-team2-input");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
    });

    els.playStage.querySelectorAll("[data-preset-side]").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        window.SoundFX.click();
        state.tugPlayerName = playerInput.value.trim();
        if (chip.dataset.presetSide === "blue") {
          state.tugTeam1 = chip.dataset.presetVal;
          state.tugSelectedSide = "blue";
        } else {
          state.tugTeam2 = chip.dataset.presetVal;
          state.tugSelectedSide = "red";
        }
        renderTugLobby();
      });
    });

    document.getElementById("btn-tug-start").addEventListener("click", () => {
      syncInputs();
      window.SoundFX.click();
      state.tugLobby = false;
      const myTeam = state.tugSelectedSide === "blue" ? state.tugTeam1 : state.tugTeam2;
      showToast(`💪 Đã vào đội: ${myTeam}! Chúc bạn chiến thắng!`);
      renderCurrentTurn();
    });
  }

  function buildArcadeBanner() {
    if (state.arcadeMode === "tug") {
      const myTeam = state.tugSelectedSide === "blue" ? state.tugTeam1 : state.tugTeam2;
      const myColor = state.tugSelectedSide === "blue" ? "#1d4ed8" : "#dc2626";
      const myDot = state.tugSelectedSide === "blue" ? "🔵" : "🔴";
      const playerTag = state.tugPlayerName ? ` (${escapeHtml(state.tugPlayerName)})` : "";
      return `
        <div class="arcade-banner">
          <div class="tug-you-bar">
            <span style="color:${myColor};">${myDot} Bạn${playerTag} đang kéo cho: <strong>${escapeHtml(myTeam)}</strong></span>
            <button type="button" class="tug-change-team-btn" id="btn-tug-change-team">🔄 Đổi đội</button>
          </div>
          <div class="tug-track">
            <span style="color:#1d4ed8; position:relative; z-index:2;">🔵 ${escapeHtml(state.tugTeam1)}</span>
            <span class="tug-rope-line"></span>
            <span class="tug-knot" style="left:${state.tugPos}%;">🚩</span>
            <span style="color:#dc2626; position:relative; z-index:2;">${escapeHtml(state.tugTeam2)} 🔴</span>
          </div>
        </div>
      `;
    }
    if (state.arcadeMode === "mines") {
      const hearts = "❤️".repeat(Math.max(0, state.lives)) + "🖤".repeat(Math.max(0, 3 - state.lives));
      return `
        <div class="arcade-banner">
          <div class="lives-bar">
            <span>💣 Gỡ mìn an toàn: <strong>${state.correctCount}/${state.queue.length}</strong></span>
            <span>Mạng còn lại: ${hearts}</span>
          </div>
        </div>
      `;
    }
    if (state.arcadeMode === "zombie") {
      return `
        <div class="arcade-banner">
          <div class="lives-bar">
            <span>🛡️ Bảo vệ hàng rào trước làn sóng Zombie!</span>
            <span>Đã chặn: <strong>${state.correctCount}</strong></span>
          </div>
          <div class="zombie-lane">
            <span style="font-size:26px;">🏰</span>
            <span class="zombie-sprite" style="right:${state.zombieDist}%;">🧟</span>
          </div>
        </div>
      `;
    }
    if (state.arcadeMode === "wheel") {
      return `
        <div class="arcade-banner" style="text-align:center; font-weight:900; color:#7c3aed;">
          🎡 Lượt này đang có mức thưởng: <strong>+${state.wheelBonus} điểm</strong> nếu trả lời đúng!
        </div>
      `;
    }
    if (state.arcadeMode === "kahoot") {
      return `
        <div class="arcade-banner" style="background:#faf5ff; border-color:#d8b4fe; display:flex; justify-content:space-between; align-items:center; font-weight:900; color:#581c87;">
          <span>⚡ KAHOOT! GO — Chọn nhanh đáp án đúng!</span>
          <span>+1000 điểm / câu đúng</span>
        </div>
      `;
    }
    if (state.arcadeMode === "canva") {
      const stickers = state.canvaStickers.length ? state.canvaStickers.join(" ") : "Chưa có sticker nào — trả lời đúng để mở khóa!";
      return `
        <div class="arcade-banner" style="background:#ecfeff; border-color:#a5f3fc;">
          <div class="canva-stickers">
            <span>🎨 Bộ Sticker Mini Canva:</span>
            <span style="font-size:18px;">${stickers}</span>
          </div>
        </div>
      `;
    }
    if (state.arcadeMode === "chuongvang") {
      return `
        <div class="arcade-banner" style="background:#ecfdf5; border-color:#a7f3d0;">
          <div class="chuong-bar">
            <span style="font-weight:900; color:#047857;">🔔 RUNG CHUÔNG VÀNG • Mốc ${state.currentIndex + 1}/${state.queue.length}</span>
            <button type="button" class="btn-lifeline" id="btn-chuong-5050" ${state.chuongLifelineUsed ? "disabled" : ""}>
              🛟 Phao cứu trợ 50/50 ${state.chuongLifelineUsed ? "(Đã dùng)" : ""}
            </button>
          </div>
        </div>
      `;
    }
    if (state.arcadeMode === "duaxe") {
      return `
        <div class="arcade-banner" style="background:#fff1f2; border-color:#fecdd3;">
          <div class="race-track">
            <div class="race-lane">
              <span class="race-label">Xe Bạn</span>
              <span class="race-car" style="left:${state.racePlayerPos}%;">🏎️</span>
              <span class="race-finish">🏁</span>
            </div>
            <div class="race-lane">
              <span class="race-label">Đối thủ</span>
              <span class="race-car" style="left:${state.raceBotPos}%;">🚙</span>
              <span class="race-finish">🏁</span>
            </div>
          </div>
        </div>
      `;
    }
    return "";
  }

  /* ==================== ENGINE: MCQ ==================== */
  function renderMcq(item, bannerHtml = "") {
    const letters = ["A", "B", "C", "D"];
    const isKahoot = state.arcadeMode === "kahoot";
    const kShapes = ["▲", "◆", "●", "■"];

    els.playStage.innerHTML = `
      ${bannerHtml}
      <div class="q-part-tag">📌 ${escapeHtml(item.partLabel)}</div>
      <h2 class="q-text">${escapeHtml(item.question)}</h2>
      <div class="${isKahoot ? "kahoot-grid" : "options-grid"}">
        ${item.options
          .map(
            (opt, idx) =>
              isKahoot
                ? `<button type="button" class="kahoot-btn k-${idx}" data-opt-idx="${idx}">
                    <span class="kahoot-shape">${kShapes[idx]}</span>
                    <span>${escapeHtml(opt)}</span>
                  </button>`
                : `<button type="button" class="option-btn" data-opt-idx="${idx}">
                    <span class="option-letter">${letters[idx]}</span>
                    <span>${escapeHtml(opt)}</span>
                  </button>`
          )
          .join("")}
      </div>
      <div id="feedback-slot"></div>
    `;

    const changeTeamBtn = document.getElementById("btn-tug-change-team");
    if (changeTeamBtn) {
      changeTeamBtn.addEventListener("click", () => {
        window.SoundFX.click();
        state.tugLobby = true;
        renderCurrentTurn();
      });
    }

    const lifelineBtn = document.getElementById("btn-chuong-5050");
    if (lifelineBtn) {
      lifelineBtn.addEventListener("click", () => {
        if (state.chuongLifelineUsed || state.answered) return;
        state.chuongLifelineUsed = true;
        lifelineBtn.disabled = true;
        lifelineBtn.textContent = "🛟 Phao cứu trợ 50/50 (Đã dùng)";
        window.SoundFX.click();
        const wrongIndices = [0, 1, 2, 3].filter((i) => i !== item.answer);
        const toHide = shuffle(wrongIndices).slice(0, 2);
        toHide.forEach((idx) => {
          const btn = els.playStage.querySelector(`[data-opt-idx="${idx}"]`);
          if (btn) {
            btn.disabled = true;
            btn.style.opacity = "0.28";
          }
        });
        showToast("🛟 Đã loại bỏ 2 phương án sai!");
      });
    }

    els.playStage.querySelectorAll("[data-opt-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.answered) return;
        state.answered = true;

        const chosen = Number(btn.dataset.optIdx);
        const isCorrect = chosen === item.answer;

        els.playStage.querySelectorAll("[data-opt-idx]").forEach((b) => {
          b.disabled = true;
          const idx = Number(b.dataset.optIdx);
          if (idx === item.answer) b.classList.add("correct");
          else if (idx === chosen && !isCorrect) b.classList.add("wrong");
        });

        handleAnswerResult(isCorrect, item.explain);
      });
    });
  }

  /* ==================== ENGINE: TRUE / FALSE ==================== */
  function renderTrueFalse(item, bannerHtml = "") {
    els.playStage.innerHTML = `
      ${bannerHtml}
      <div class="q-part-tag">⚖️ ${escapeHtml(item.partLabel)}</div>
      ${item.scenario ? `<div class="q-scenario">${item.scenario}</div>` : ""}
      <h2 class="q-text">${escapeHtml(item.question)}</h2>
      <div class="tf-grid">
        <button type="button" class="tf-btn tf-true" data-tf="true">
          <span class="tf-emoji">✅</span><span>ĐÚNG</span>
        </button>
        <button type="button" class="tf-btn tf-false" data-tf="false">
          <span class="tf-emoji">❌</span><span>SAI</span>
        </button>
      </div>
      <div id="feedback-slot"></div>
    `;

    els.playStage.querySelectorAll(".tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.answered) return;
        state.answered = true;

        const chosen = btn.dataset.tf === "true";
        const isCorrect = chosen === item.answer;

        els.playStage.querySelectorAll(".tf-btn").forEach((b) => {
          b.disabled = true;
          const val = b.dataset.tf === "true";
          if (val === item.answer) b.classList.add("correct");
          else if (val === chosen && !isCorrect) b.classList.add("wrong");
        });

        handleAnswerResult(isCorrect, item.explain);
      });
    });
  }

  /* ==================== ENGINE: MATCH PAIRS ==================== */
  function renderMatch(item) {
    state.matchLeftIdx = null;
    state.matchMatched = new Set();
    state.matchMistakes = 0;

    const indices = shuffle(item.pairs.map((_, i) => i));

    els.playStage.innerHTML = `
      <div class="q-part-tag">🧩 ${escapeHtml(item.partLabel)}</div>
      <h2 class="q-text">${escapeHtml(item.question)}</h2>
      <p class="match-instructions">👉 Chọn 1 thẻ bên trái rồi chọn thẻ tương ứng bên phải để ghép cặp!</p>
      <div class="match-board">
        <div class="match-col">
          <div class="match-col-title">${escapeHtml(item.leftTitle || "Cột A")}</div>
          ${item.pairs
            .map(
              (p, i) => `<button type="button" class="match-card" data-side="left" data-pair-id="${i}">${escapeHtml(p.left)}</button>`
            )
            .join("")}
        </div>
        <div class="match-col">
          <div class="match-col-title">${escapeHtml(item.rightTitle || "Cột B")}</div>
          ${indices
            .map(
              (origIdx) => `<button type="button" class="match-card" data-side="right" data-pair-id="${origIdx}">${escapeHtml(item.pairs[origIdx].right)}</button>`
            )
            .join("")}
        </div>
      </div>
      <div id="feedback-slot"></div>
    `;

    const leftCards = els.playStage.querySelectorAll('[data-side="left"]');
    const rightCards = els.playStage.querySelectorAll('[data-side="right"]');

    leftCards.forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.pairId);
        if (state.matchMatched.has(id)) return;
        window.SoundFX.click();
        leftCards.forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        state.matchLeftIdx = id;
      });
    });

    rightCards.forEach((btn) => {
      btn.addEventListener("click", () => {
        const rightId = Number(btn.dataset.pairId);
        if (state.matchMatched.has(rightId)) return;
        if (state.matchLeftIdx === null) {
          showToast("Hãy chọn 1 thẻ ở cột bên trái trước nhé!");
          return;
        }
        const leftBtn = els.playStage.querySelector(`[data-side="left"][data-pair-id="${state.matchLeftIdx}"]`);
        if (state.matchLeftIdx === rightId) {
          state.matchMatched.add(rightId);
          leftBtn.classList.remove("selected");
          leftBtn.classList.add("matched");
          leftBtn.disabled = true;
          btn.classList.add("matched");
          btn.disabled = true;
          state.matchLeftIdx = null;
          window.SoundFX.correct(state.matchMatched.size);

          if (state.matchMatched.size === item.pairs.length) {
            state.answered = true;
            handleAnswerResult(true, item.explain);
          }
        } else {
          state.matchMistakes += 1;
          window.SoundFX.wrong();
          btn.classList.add("shake");
          leftBtn.classList.add("shake");
          setTimeout(() => {
            btn.classList.remove("shake");
            leftBtn.classList.remove("shake");
            leftBtn.classList.remove("selected");
          }, 360);
          state.matchLeftIdx = null;
        }
      });
    });
  }

  /* ==================== ENGINE: PUZZLE FLIP ==================== */
  function renderPuzzleBoard() {
    const secretIcons = ["🌟", "🎓", "🚀", "🏆", "💡", "🎉"];
    const secretWords = ["HỌC", "MÀ", "CHƠI", "CHƠI", "MÀ", "GIỎI!"];

    if (state.puzzleActivePiece !== null) {
      const item = state.queue[state.puzzleActivePiece];
      renderMcq(
        item,
        `<div class="arcade-banner" style="text-align:center;font-weight:900;color:#4f46e5;">🖼️ Đang mở mảnh ghép số ${state.puzzleActivePiece + 1}</div>`
      );
      return;
    }

    els.playStage.innerHTML = `
      <div style="text-align:center;">
        <div class="q-part-tag">🖼️ Chọn 1 mảnh ghép để trả lời câu hỏi và lật mở</div>
        <div class="puzzle-grid">
          ${state.queue
            .map((_, idx) => {
              const rev = state.puzzleRevealed.has(idx);
              return `
                <button type="button" class="puzzle-piece ${rev ? "revealed" : ""}" data-piece="${idx}" ${rev ? "disabled" : ""}>
                  <span>${rev ? secretIcons[idx] : idx + 1}</span>
                  <span style="font-size:13px; margin-top:4px;">${rev ? secretWords[idx] : "Mở ngay"}</span>
                </button>
              `;
            })
            .join("")}
        </div>
        <p style="font-size:14px; color:var(--text-muted); font-weight:700;">
          Đã mở <strong>${state.puzzleRevealed.size} / ${state.queue.length}</strong> mảnh ghép bí ẩn!
        </p>
      </div>
    `;

    els.playStage.querySelectorAll("[data-piece]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        state.puzzleActivePiece = Number(btn.dataset.piece);
        renderCurrentTurn();
      });
    });
  }

  /* ==================== ENGINE: LUCKY WHEEL ==================== */
  function renderWheelSpin() {
    els.playStage.innerHTML = `
      <div class="wheel-wrap">
        <div class="q-part-tag">🎡 Lượt quay ${state.currentIndex + 1} / ${state.queue.length}</div>
        <h2 class="q-text" style="margin-bottom:14px;">Quay vòng quay để nhận mức điểm thưởng cho câu hỏi tiếp theo!</h2>
        <div class="wheel-dial" id="wheel-dial" style="transform: rotate(${state.wheelAngle}deg);">
          <div class="wheel-center">🎯</div>
        </div>
        <button type="button" class="btn-cta-3d" id="btn-spin-wheel" style="max-width:260px;">
          🎡 QUAY NGAY!
        </button>
      </div>
    `;

    document.getElementById("btn-spin-wheel").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      window.SoundFX.click();
      const bonuses = [10, 15, 20, 25, 30, 50];
      const chosenBonus = bonuses[Math.floor(Math.random() * bonuses.length)];
      state.wheelBonus = chosenBonus;
      state.wheelAngle += 720 + Math.floor(Math.random() * 360);
      const dial = document.getElementById("wheel-dial");
      dial.style.transform = `rotate(${state.wheelAngle}deg)`;

      setTimeout(() => {
        window.SoundFX.correct(2);
        showToast(`🎉 Mức thưởng lượt này: +${chosenBonus} điểm!`);
        state.wheelReady = true;
        renderCurrentTurn();
      }, 1650);
    });
  }

  /* ==================== ENGINE: FLASHCARD ==================== */
  function renderFlashcard() {
    const card = state.queue[state.currentIndex];
    if (!card) {
      finishGame();
      return;
    }

    els.playStage.innerHTML = `
      <div style="text-align:center;">
        <div class="q-part-tag">🃏 ${escapeHtml(card.tag)} • Thẻ ${state.currentIndex + 1}/${state.queue.length}</div>
        <div class="flashcard-box">
          <div class="flashcard-inner ${state.flashFlipped ? "flipped" : ""}" id="flashcard-inner">
            <div class="flashcard-tag">${state.flashFlipped ? "✅ ĐÁP ÁN / KIẾN THỨC" : "❓ CÂU HỎI / KHÁI NIỆM"}</div>
            <div class="flashcard-text" style="white-space:pre-line;">
              ${escapeHtml(state.flashFlipped ? card.back : card.front)}
            </div>
            <div class="flashcard-hint">👆 Nhấn vào thẻ để lật mặt ${state.flashFlipped ? "trước" : "sau"}</div>
          </div>
        </div>
        <div class="flashcard-actions">
          <button type="button" class="btn-outline" id="btn-flash-skip">🔁 Xem lại sau</button>
          <button type="button" class="btn-cta-3d" id="btn-flash-know" style="width:auto; min-width:190px;">✅ Đã thuộc (+1đ)</button>
        </div>
      </div>
    `;

    document.getElementById("flashcard-inner").addEventListener("click", () => {
      window.SoundFX.click();
      state.flashFlipped = !state.flashFlipped;
      renderFlashcard();
    });

    document.getElementById("btn-flash-know").addEventListener("click", () => {
      window.SoundFX.correct(2);
      state.score += 1;
      state.correctCount += 1;
      state.streak += 1;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      state.flashFlipped = false;
      state.currentIndex += 1;
      renderCurrentTurn();
    });

    document.getElementById("btn-flash-skip").addEventListener("click", () => {
      window.SoundFX.click();
      state.streak = 0;
      state.flashFlipped = false;
      state.currentIndex += 1;
      renderCurrentTurn();
    });
  }

  /* ==================== SHARED ANSWER HANDLER ==================== */
  function handleAnswerResult(isCorrect, explainText) {
    const pts = state.arcadeMode === "wheel" ? state.wheelBonus : state.activeGame.pointsPerCorrect;
    let gameOverEarly = false;

    if (isCorrect) {
      state.score = Number((state.score + pts).toFixed(2));
      state.correctCount += 1;
      state.streak += 1;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      window.SoundFX.correct(state.streak);
      if (state.streak >= 3) window.ConfettiFX.pop();

      if (state.arcadeMode === "tug") {
        if (state.tugSelectedSide === "blue") {
          state.tugPos = Math.max(12, state.tugPos - 12);
        } else {
          state.tugPos = Math.min(88, state.tugPos + 12);
        }
      }
      if (state.arcadeMode === "zombie") state.zombieDist = Math.max(8, state.zombieDist - 10);
      if (state.arcadeMode === "canva") {
        const stickerPool = ["🎨", "✨", "🌈", "💎", "🌟", "🦋", "🚀", "🏆", "🎉", "🌸"];
        state.canvaStickers.push(stickerPool[state.canvaStickers.length % stickerPool.length]);
      }
      if (state.arcadeMode === "duaxe") {
        const step = Math.round(78 / Math.max(1, state.queue.length));
        state.racePlayerPos = Math.min(84, state.racePlayerPos + step + 3);
        state.raceBotPos = Math.min(76, state.raceBotPos + Math.floor(step * 0.55));
      }
      if (state.arcadeMode === "puzzle" && state.puzzleActivePiece !== null) {
        state.puzzleRevealed.add(state.puzzleActivePiece);
      }
    } else {
      state.streak = 0;
      window.SoundFX.wrong();

      if (state.arcadeMode === "tug") {
        if (state.tugSelectedSide === "blue") {
          state.tugPos = Math.min(88, state.tugPos + 12);
        } else {
          state.tugPos = Math.max(12, state.tugPos - 12);
        }
      }
      if (state.arcadeMode === "mines") {
        state.lives -= 1;
        if (state.lives <= 0) gameOverEarly = true;
      }
      if (state.arcadeMode === "zombie") {
        state.zombieDist = Math.min(84, state.zombieDist + 24);
        if (state.zombieDist >= 82) gameOverEarly = true;
      }
      if (state.arcadeMode === "duaxe") {
        const step = Math.round(78 / Math.max(1, state.queue.length));
        state.raceBotPos = Math.min(84, state.raceBotPos + step + 4);
      }
    }

    updateHud();

    const isLast =
      gameOverEarly ||
      (state.arcadeMode === "puzzle"
        ? state.puzzleRevealed.size >= state.queue.length
        : state.currentIndex === state.queue.length - 1);

    const slot = document.getElementById("feedback-slot");
    slot.innerHTML = `
      <div class="feedback-box ${isCorrect ? "correct" : "wrong"}">
        <div class="feedback-title">
          ${
            isCorrect
              ? `🎉 Chính xác! (+${formatScore(pts)} điểm${state.streak >= 3 ? ` • 🔥 Chuỗi ${state.streak}!` : ""})`
              : gameOverEarly
              ? "💥 Rất tiếc! Lượt thử thách đã kết thúc!"
              : "💡 Chưa chính xác! Xem giải thích bên dưới nhé:"
          }
        </div>
        <p class="feedback-explain">${escapeHtml(explainText || "")}</p>
      </div>
      <div class="next-row">
        <button type="button" class="btn-next" id="btn-next-q">
          ${isLast ? "🏁 Xem bảng tổng kết" : state.arcadeMode === "puzzle" ? "🖼️ Quay lại bảng mảnh ghép" : "Tiếp tục →"}
        </button>
      </div>
    `;

    document.getElementById("btn-next-q").addEventListener("click", () => {
      window.SoundFX.click();
      if (gameOverEarly) {
        finishGame();
        return;
      }
      if (state.arcadeMode === "puzzle") {
        state.puzzleActivePiece = null;
        renderCurrentTurn();
        return;
      }
      if (state.arcadeMode === "wheel") {
        state.wheelReady = false;
      }
      state.currentIndex += 1;
      renderCurrentTurn();
    });
  }

  /* ==================== RESULT SCREEN ==================== */
  function finishGame() {
    stopTimer();
    const game = state.activeGame;
    const total = state.queue.length;
    const maxPossible =
      state.arcadeMode === "wheel"
        ? state.score || 100
        : Number((total * game.pointsPerCorrect).toFixed(2));
    const ratio = total > 0 ? state.correctCount / total : 0;

    saveGameScore(game.id, state.score, maxPossible, state.correctCount, total);

    els.progressFill.style.width = "100%";
    els.progressPercent.textContent = "100%";

    let trophy = "🏆";
    let headline = "Xuất Sắc Tuyệt Đối!";
    let sub = "Bạn đã chinh phục trò chơi cực kỳ ấn tượng!";

    if (state.arcadeMode === "tug") {
      const winnerTeam =
        state.tugPos < 50
          ? state.tugTeam1
          : state.tugPos > 50
          ? state.tugTeam2
          : null;
      const myTeam = state.tugSelectedSide === "blue" ? state.tugTeam1 : state.tugTeam2;
      if (winnerTeam === myTeam) {
        trophy = "🏆";
        headline = `${myTeam} Chiến Thắng!`;
        sub = state.tugPlayerName
          ? `Tuyệt vời ${state.tugPlayerName}! Bạn đã kéo dây mang vinh quang về cho ${myTeam}!`
          : `Bạn đã kéo dây xuất sắc mang chiến thắng về cho ${myTeam}!`;
      } else if (winnerTeam === null) {
        trophy = "🤝";
        headline = "Trận Đấu Hòa Kịch Tính!";
        sub = `${state.tugTeam1} và ${state.tugTeam2} ngang tài ngang sức!`;
      } else {
        trophy = "💪";
        headline = `${winnerTeam} Dẫn Trước!`;
        sub = `${myTeam} hãy thử lại một lượt nữa để lật ngược thế cờ nhé!`;
      }
    } else if (ratio < 0.5) {
      trophy = "🌱";
      headline = "Cố Gắng Lên Nhé!";
      sub = "Thử chơi lại một lượt nữa để bứt phá điểm số nào!";
    } else if (ratio < 0.8) {
      trophy = "🌟";
      headline = "Làm Tốt Lắm!";
      sub = "Chỉ thêm một chút nữa là đạt điểm tối đa rồi!";
    }

    if (ratio >= 0.5) {
      window.SoundFX.victory();
      window.ConfettiFX.celebrate();
    }

    els.resultCard.innerHTML = `
      <div class="result-trophy">${trophy}</div>
      <h2 class="result-title">${headline}</h2>
      <p class="result-sub">${escapeHtml(game.title)} • ${sub}</p>

      <div class="result-stats">
        <div class="result-stat-box">
          <div class="result-stat-val">${formatScore(state.score)} đ</div>
          <div class="result-stat-label">Tổng điểm đạt được</div>
        </div>
        <div class="result-stat-box">
          <div class="result-stat-val">${state.correctCount} / ${total}</div>
          <div class="result-stat-label">Đúng (${Math.round(ratio * 100)}%)</div>
        </div>
        <div class="result-stat-box">
          <div class="result-stat-val">${game.enableTimer ? formatTime(state.timerSeconds) : `🔥 ${state.maxStreak}`}</div>
          <div class="result-stat-label">${game.enableTimer ? "Thời gian hoàn thành" : "Chuỗi đúng dài nhất"}</div>
        </div>
      </div>

      <div class="result-submit-cloud" id="result-submit-cloud">
        <div style="font-size:13.5px; font-weight:900; color:#047857;">📤 Nộp điểm lên Bảng Điểm Lớp Thầy Lê Ngọc Khuê:</div>
        <div class="result-submit-row">
          <input type="text" id="res-stu-name" class="teacher-input" placeholder="Họ và tên học sinh..." value="${escapeHtml(state.tugPlayerName || "")}" />
          <input type="text" id="res-stu-class" class="teacher-input" placeholder="Lớp (vd: 9.1)" style="max-width:130px;" />
          <button type="button" class="btn-tile-start" id="btn-submit-cloud-score" style="width:auto; padding:9px 18px; font-size:13.5px;">☁️ Nộp điểm</button>
        </div>
      </div>

      <div class="result-actions">
        <button type="button" class="btn-cta-3d" id="btn-replay">🔄 Chơi lại lượt này</button>
        <button type="button" class="btn-outline" id="btn-result-home">🏠 Về trang chủ</button>
      </div>
    `;

    const submitCloudBtn = document.getElementById("btn-submit-cloud-score");
    if (submitCloudBtn && window.LiveClassroom) {
      submitCloudBtn.addEventListener("click", async () => {
        const sName = (document.getElementById("res-stu-name").value || "").trim();
        const sClass = (document.getElementById("res-stu-class").value || "").trim();
        if (!sName) {
          showToast("Hãy nhập họ tên của em trước khi nộp điểm nhé!");
          return;
        }
        submitCloudBtn.disabled = true;
        submitCloudBtn.textContent = "⏳ Đang gửi...";
        try {
          await window.LiveClassroom.submitClassScore({
            studentName: sName,
            className: sClass,
            gameTitle: game.title,
            score: state.score,
            maxScore: maxPossible,
            correctCount: state.correctCount,
            totalQuestions: total,
          });
          window.SoundFX.correct(2);
          document.getElementById("result-submit-cloud").innerHTML = `
            <div style="font-weight:900; color:#15803d; text-align:center;">
              ✅ Đã nộp điểm của <strong>${escapeHtml(sName)}</strong> ${sClass ? `(Lớp ${escapeHtml(sClass)})` : ""} lên Bảng Điểm Lớp thành công!
            </div>
          `;
        } catch (err) {
          submitCloudBtn.disabled = false;
          submitCloudBtn.textContent = "☁️ Nộp điểm";
          showToast(`❌ Lỗi nộp điểm: ${err.message || "Kiểm tra mạng"}`);
        }
      });
    }

    document.getElementById("btn-replay").addEventListener("click", () => {
      window.SoundFX.click();
      if (state.arcadeMode) startArcade(state.arcadeMode);
      else startGame(game.id, state.activeMode);
    });

    document.getElementById("btn-result-home").addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });

    showView("result");
  }

  /* ==================== ACHIEVEMENTS MODAL ==================== */
  function openAchievements() {
    const scores = loadScores();
    const visibleGames = GAMES.filter((g) => !g.isInformatics || scores[g.id]);
    els.achievementsBody.innerHTML = visibleGames
      .map((g) => {
        const rec = scores[g.id];
        return `
        <div class="ach-item">
          <div class="ach-left">
            <span class="ach-emoji">${g.icons[0]}</span>
            <div>
              <div class="ach-name">${escapeHtml(g.title)}</div>
              <div class="ach-sub">${rec ? `Đã chơi ${rec.plays} lần • ${g.subject}` : `Chưa thử sức • ${g.subject}`}</div>
            </div>
          </div>
          <div class="ach-score">
            ${rec ? `${formatScore(rec.bestScore)} / ${formatScore(g.maxScore)} đ` : "—"}
          </div>
        </div>
      `;
      })
      .join("");

    els.achievementsModal.classList.remove("hidden");
  }

  function closeAchievements() {
    els.achievementsModal.classList.add("hidden");
  }

  /* ==================== TEACHER CONFIG MODAL ==================== */
  function updateTeacherPill() {
    const hasCustomPerGame = Object.values(teacherCfg.perGame).some((v) => v && v !== "default");
    const isCustomized = teacherCfg.globalBank !== "all" || hasCustomPerGame;

    els.btnTeacherConfig.classList.toggle("customized", isCustomized);
    if (hasCustomPerGame && teacherCfg.globalBank === "all") {
      els.teacherPillLabel.textContent = "GV: Đã chọn theo game";
    } else if (
      window.SGK_TIN6789 &&
      window.SGK_TIN6789[teacherCfg.globalBank] &&
      teacherCfg.globalLesson &&
      teacherCfg.globalLesson !== "all"
    ) {
      const lesson = window.SGK_TIN6789[teacherCfg.globalBank].lessons.find(
        (l) => l.id === teacherCfg.globalLesson
      );
      const shortLesson = lesson ? lesson.title.split(".")[0] : "";
      els.teacherPillLabel.textContent = `GV: ${getBankShortLabel(teacherCfg.globalBank)} (${shortLesson})`;
    } else {
      els.teacherPillLabel.textContent = `GV: ${getBankShortLabel(teacherCfg.globalBank)}`;
    }
    els.customQCount.textContent = String(teacherCfg.customQuestions.length);
  }

  function renderSgkLessonSelector() {
    if (!els.sgkLessonSection || !els.globalLessonSelect) return;
    const bank = els.globalSubjectSelect.value;
    const sgk = window.SGK_TIN6789 && window.SGK_TIN6789[bank];

    if (!sgk) {
      els.sgkLessonSection.classList.add("hidden");
      return;
    }

    els.sgkLessonSection.classList.remove("hidden");
    const totalQ = sgk.lessons.reduce((s, l) => s + l.questions.length, 0);
    els.globalLessonSelect.innerHTML = [
      `<option value="all">📚 Tất cả các bài SGK Tin học ${sgk.grade} (${totalQ} câu)</option>`,
      ...sgk.lessons.map(
        (l) => `<option value="${l.id}">${escapeHtml(l.title)} (${l.questions.length} câu)</option>`
      ),
    ].join("");

    const validIds = new Set(["all", ...sgk.lessons.map((l) => l.id)]);
    const curVal = validIds.has(teacherCfg.globalLesson) ? teacherCfg.globalLesson : "all";
    els.globalLessonSelect.value = curVal;
    teacherCfg.globalLesson = curVal;
    updateYccdPreview(sgk, curVal);
  }

  function updateYccdPreview(sgk, lessonId) {
    if (!els.yccdPreviewBox || !els.yccdPreviewText) return;
    if (!sgk || !lessonId || lessonId === "all") {
      els.yccdPreviewBox.classList.add("hidden");
      return;
    }
    const lesson = sgk.lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      els.yccdPreviewBox.classList.add("hidden");
      return;
    }
    els.yccdPreviewText.textContent = lesson.yccd;
    els.yccdPreviewBox.classList.remove("hidden");
  }

  function buildBankOptionsHtml(includeDefault = false) {
    const opts = [];
    if (includeDefault) {
      opts.push(`<option value="default">↳ Theo cài đặt chung (${escapeHtml(getBankShortLabel(teacherCfg.globalBank))})</option>`);
    }
    opts.push(`<option value="all">🌐 Tổng hợp tất cả các môn</option>`);

    const otherGames = GAMES.filter((g) => !g.isInformatics && !g.isInformaticsHub);
    const tinHub = GAMES.find((g) => g.isInformaticsHub);
    const tinGrades = GAMES.filter((g) => g.isInformatics).sort((a, b) => a.gradeNum - b.gradeNum);

    if (tinHub || tinGrades.length) {
      opts.push(`<optgroup label="💻 Môn Tin học (Lớp 1 – Lớp 12)">`);
      if (tinHub) {
        opts.push(`<option value="${tinHub.id}">💻 Tổng hợp Tin học (Lớp 1–12 • ${tinHub.items.length} câu)</option>`);
      }
      tinGrades.forEach((g) => {
        opts.push(`<option value="${g.id}">${g.icons[0]} Tin học Lớp ${g.gradeNum} (${g.items.length} câu)</option>`);
      });
      opts.push(`</optgroup>`);
    }

    opts.push(`<optgroup label="📚 Các môn học khác">`);
    otherGames.forEach((g) => {
      const mcqCount = g.items.filter((i) => i.type === "mcq").length;
      opts.push(`<option value="${g.id}">${g.icons[0]} ${escapeHtml(g.subject)} (${g.grade} • ${mcqCount} câu)</option>`);
    });
    opts.push(`</optgroup>`);

    opts.push(
      `<option value="custom">✏️ Bộ câu hỏi GV tự soạn (${teacherCfg.customQuestions.length} câu)</option>`
    );
    return opts.join("");
  }

  function renderTeacherModal() {
    els.globalSubjectSelect.innerHTML = buildBankOptionsHtml(false);
    els.globalSubjectSelect.value = teacherCfg.globalBank || "all";
    renderSgkLessonSelector();
    if (els.globalQCountSelect) {
      els.globalQCountSelect.value = String(teacherCfg.questionCount || 0);
    }
    if (els.aiSubjectSelect) {
      const prevAiVal = els.aiSubjectSelect.value || "all";
      els.aiSubjectSelect.innerHTML = buildBankOptionsHtml(false).replace(
        /<option value="custom">[\s\S]*?<\/option>/,
        ""
      );
      els.aiSubjectSelect.value = prevAiVal !== "custom" ? prevAiVal : "all";
    }

    els.perGameList.innerHTML = CONFIGURABLE_GAMES.map((cg) => {
      const val = teacherCfg.perGame[cg.key] || "default";
      return `
        <div class="per-game-row">
          <div class="per-game-info">
            <span>${cg.icon}</span>
            <span>${escapeHtml(cg.name)}</span>
          </div>
          <select class="teacher-select" data-per-game="${cg.key}">
            ${buildBankOptionsHtml(true)}
          </select>
        </div>
      `;
    }).join("");

    els.perGameList.querySelectorAll("[data-per-game]").forEach((sel) => {
      sel.value = teacherCfg.perGame[sel.dataset.perGame] || "default";
    });

    renderCustomQuestionsList();
    updateTeacherPill();
  }

  function renderCustomQuestionsList() {
    els.customQCount.textContent = String(teacherCfg.customQuestions.length);
    if (els.customQCount2) els.customQCount2.textContent = String(teacherCfg.customQuestions.length);
    if (teacherCfg.customQuestions.length === 0) {
      els.customQList.innerHTML = `<p class="teacher-hint">Chưa có câu hỏi tự soạn nào. Giáo viên có thể nhập câu hỏi ở khung trên để áp dụng vào mọi trò chơi!</p>`;
      return;
    }
    const letters = ["A", "B", "C", "D"];
    els.customQList.innerHTML = teacherCfg.customQuestions
      .map(
        (q, idx) => `
        <div class="custom-q-item">
          <div>
            <div>${idx + 1}. ${escapeHtml(q.question)}</div>
            <div style="font-size:12px; color:#15803d; margin-top:3px;">
              ✅ Đúng: ${letters[q.answer]}. ${escapeHtml(q.options[q.answer])}
            </div>
          </div>
          <button type="button" class="custom-q-del" data-del-cq="${idx}">Xóa</button>
        </div>
      `
      )
      .join("");

    els.customQList.querySelectorAll("[data-del-cq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delCq);
        teacherCfg.customQuestions.splice(idx, 1);
        saveTeacherConfig();
        renderTeacherModal();
        showToast("🗑️ Đã xóa câu hỏi");
      });
    });
  }

  function openTeacherModal() {
    renderTeacherModal();
    els.teacherModal.classList.remove("hidden");
  }

  function closeTeacherModal() {
    els.teacherModal.classList.add("hidden");
  }

  /* ==================== INIT & EVENTS ==================== */
  els.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderTilesGrid();
  });

  els.btnGoHome.addEventListener("click", () => {
    window.SoundFX.click();
    renderTilesGrid();
    showView("home");
  });

  els.btnIntroBack.addEventListener("click", () => {
    window.SoundFX.click();
    renderTilesGrid();
    showView("home");
  });

  els.btnPlayExit.addEventListener("click", () => {
    window.SoundFX.click();
    renderTilesGrid();
    showView("home");
  });

  els.btnSoundToggle.addEventListener("click", () => {
    const isOn = window.SoundFX.toggle();
    els.btnSoundToggle.classList.toggle("active", isOn);
    els.soundIcon.textContent = isOn ? "🔊" : "🔇";
    els.soundLabel.textContent = isOn ? "Âm thanh" : "Đã tắt";
    showToast(isOn ? "🔊 Đã bật âm thanh sống động" : "🔇 Đã tắt âm thanh");
  });

  els.btnAchievements.addEventListener("click", () => {
    window.SoundFX.click();
    openAchievements();
  });
  els.btnCloseModal.addEventListener("click", closeAchievements);
  els.btnCloseModal2.addEventListener("click", closeAchievements);
  els.achievementsModal.addEventListener("click", (e) => {
    if (e.target === els.achievementsModal) closeAchievements();
  });

  els.btnResetProgress.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    updateTopbarPoints();
    renderTilesGrid();
    openAchievements();
    showToast("🗑️ Đã xóa lịch sử điểm");
  });

  if (els.btnCloseHot) {
    els.btnCloseHot.addEventListener("click", () => {
      els.hotFloat.classList.add("hidden");
    });
  }
  if (els.btnOpenHot) {
    els.btnOpenHot.addEventListener("click", () => {
      window.SoundFX.correct(1);
      window.ConfettiFX.pop();
      showToast("🏫 Chào mừng học sinh Trường TH&THCS Thuận Quý!");
    });
  }

  // Teacher Config Events
  els.btnTeacherConfig.addEventListener("click", () => {
    window.SoundFX.click();
    openTeacherModal();
  });
  els.btnCloseTeacher.addEventListener("click", closeTeacherModal);
  els.teacherModal.addEventListener("click", (e) => {
    if (e.target === els.teacherModal) closeTeacherModal();
  });

  document.querySelectorAll("[data-teacher-tab]").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      window.SoundFX.click();
      const target = tabBtn.dataset.teacherTab;
      document.querySelectorAll("[data-teacher-tab]").forEach((b) =>
        b.classList.toggle("active", b.dataset.teacherTab === target)
      );
      els.teacherTabAssign.classList.toggle("hidden", target !== "assign");
      els.teacherTabCustom.classList.toggle("hidden", target !== "custom");
    });
  });

  els.globalSubjectSelect.addEventListener("change", () => {
    teacherCfg.globalBank = els.globalSubjectSelect.value;
    teacherCfg.globalLesson = "all";
    // Refresh the "Theo cài đặt chung (...)" labels in per-game selects + SGK lesson dropdown
    renderTeacherModal();
  });

  if (els.globalLessonSelect) {
    els.globalLessonSelect.addEventListener("change", () => {
      teacherCfg.globalLesson = els.globalLessonSelect.value;
      const sgk = window.SGK_TIN6789 && window.SGK_TIN6789[teacherCfg.globalBank];
      updateYccdPreview(sgk, teacherCfg.globalLesson);
    });
  }

  els.btnSaveTeacher.addEventListener("click", () => {
    window.SoundFX.click();
    teacherCfg.globalBank = els.globalSubjectSelect.value;
    if (els.globalLessonSelect && !els.sgkLessonSection.classList.contains("hidden")) {
      teacherCfg.globalLesson = els.globalLessonSelect.value || "all";
    } else {
      teacherCfg.globalLesson = "all";
    }
    if (els.globalQCountSelect) {
      teacherCfg.questionCount = Number(els.globalQCountSelect.value || 0);
    }
    const newPerGame = {};
    els.perGameList.querySelectorAll("[data-per-game]").forEach((sel) => {
      newPerGame[sel.dataset.perGame] = sel.value;
    });
    teacherCfg.perGame = newPerGame;
    saveTeacherConfig();
    renderTilesGrid();
    closeTeacherModal();
    showToast(`✅ Đã áp dụng bộ câu hỏi: ${getBankLabel(teacherCfg.globalBank)}`);
  });

  els.btnResetTeacher.addEventListener("click", () => {
    window.SoundFX.click();
    teacherCfg.globalBank = "all";
    teacherCfg.globalLesson = "all";
    teacherCfg.questionCount = 0;
    teacherCfg.perGame = {};
    saveTeacherConfig();
    renderTeacherModal();
    renderTilesGrid();
    showToast("↺ Đã đặt lại bộ câu hỏi mặc định (Tất cả môn)");
  });

  // AI Random Question Generator
  if (els.btnAiGenerate) {
    els.btnAiGenerate.addEventListener("click", () => {
      const subjectId = els.aiSubjectSelect.value || "all";
      const count = Number(els.aiCountSelect.value || 8);
      const topic = els.aiTopicInput.value.trim();

      els.btnAiGenerate.disabled = true;
      els.btnAiGenerate.textContent = "⏳ AI đang tạo...";
      window.SoundFX.click();

      setTimeout(() => {
        const generated = window.TeacherTools.generateAIQuestions(subjectId, count, topic);
        teacherCfg.customQuestions = generated;
        teacherCfg.globalBank = "custom";
        teacherCfg.questionCount = count;
        saveTeacherConfig();
        renderTeacherModal();
        renderTilesGrid();

        els.btnAiGenerate.disabled = false;
        els.btnAiGenerate.textContent = "✨ AI Tạo Câu Hỏi";
        window.SoundFX.correct(3);
        window.ConfettiFX.pop();
        showToast(`🤖 AI đã tạo ${generated.length} câu hỏi ngẫu nhiên & chọn sẵn Bộ đề GV!`);
      }, 420);
    });
  }

  // Excel / Word File Upload & Template Downloads
  if (els.btnDlExcelTpl) {
    els.btnDlExcelTpl.addEventListener("click", () => {
      window.SoundFX.click();
      window.TeacherTools.downloadExcelTemplate();
      showToast("⬇️ Đã tải tệp mẫu Excel (.csv)!");
    });
  }

  if (els.btnDlWordTpl) {
    els.btnDlWordTpl.addEventListener("click", () => {
      window.SoundFX.click();
      window.TeacherTools.downloadWordTemplate();
      showToast("⬇️ Đã tải tệp mẫu Word (.doc)!");
    });
  }

  if (els.teacherFileUpload) {
    els.teacherFileUpload.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const imported = await window.TeacherTools.parseUploadedFile(file);
        if (imported.length === 0) {
          showToast("⚠️ Không đọc được câu hỏi nào! Hãy kiểm tra theo tệp mẫu Excel/Word.");
        } else {
          teacherCfg.customQuestions = [...teacherCfg.customQuestions, ...imported];
          teacherCfg.globalBank = "custom";
          saveTeacherConfig();
          renderTeacherModal();
          renderTilesGrid();
          window.SoundFX.correct(2);
          showToast(`📎 Đã nhập thành công ${imported.length} câu hỏi từ "${file.name}"!`);
        }
      } catch (err) {
        showToast(`❌ Lỗi đọc tệp: ${err.message || "Không đúng định dạng"}`);
      } finally {
        e.target.value = "";
      }
    });
  }

  if (els.btnClearAllCq) {
    els.btnClearAllCq.addEventListener("click", () => {
      if (teacherCfg.customQuestions.length === 0) return;
      window.SoundFX.click();
      teacherCfg.customQuestions = [];
      saveTeacherConfig();
      renderTeacherModal();
      showToast("🗑️ Đã xóa toàn bộ câu hỏi trong bộ đề GV");
    });
  }

  els.customQForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const qText = document.getElementById("cq-question").value.trim();
    const opts = [0, 1, 2, 3].map((i) => document.getElementById(`cq-opt-${i}`).value.trim());
    const ans = Number(document.getElementById("cq-answer").value);
    const exp = document.getElementById("cq-explain").value.trim();

    if (!qText || opts.some((o) => !o)) return;
    teacherCfg.customQuestions.push({
      question: qText,
      options: opts,
      answer: ans,
      explain: exp || "Câu hỏi do giáo viên biên soạn.",
    });
    saveTeacherConfig();
    els.customQForm.reset();
    renderTeacherModal();
    window.SoundFX.correct(1);
    showToast("✅ Đã thêm câu hỏi vào bộ đề Giáo viên!");
  });

  // Playful hover selection sound on homepage tiles & cards
  const homeViewEl = document.getElementById("view-home");
  if (homeViewEl) {
    let lastHoveredCard = null;
    homeViewEl.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".arena-card, .game-tile, .filter-pill");
      if (card && card !== lastHoveredCard) {
        lastHoveredCard = card;
        if (window.SoundFX && window.SoundFX.hover) {
          window.SoundFX.hover();
        }
      } else if (!card) {
        lastHoveredCard = null;
      }
    });
    homeViewEl.addEventListener("pointerleave", () => {
      lastHoveredCard = null;
    });
  }

  // 5-Card Pastel Arena Showcase Strip
  function openKahootHub(prefillPin = "", startAsHost = false) {
    showView("kahoot");
    const root = document.getElementById("kahoot-root");
    if (window.KahootEngine && root) {
      window.KahootEngine.open(root, {
        prefillPin,
        startAsHost,
        showToast,
        onExit: () => {
          renderTilesGrid();
          showView("home");
        },
        onSoloPlay: () => {
          startArcade("kahoot");
        },
        getTeacherQuestions: () => {
          const eff = teacherCfg.globalBank || "all";
          return {
            title: getBankLabel(eff),
            questions: getMcqPoolByBank(eff),
          };
        },
      });
    }
  }

  const btnKahootHome = document.getElementById("btn-kahoot-home");
  if (btnKahootHome) {
    btnKahootHome.addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }

  function openQuizizzHub(prefillPin = "", startAsHost = false) {
    showView("quizizz");
    const root = document.getElementById("quizizz-root");
    if (window.QuizizzEngine && root) {
      window.QuizizzEngine.open(root, {
        prefillPin,
        startAsHost,
        showToast,
        onExit: () => {
          renderTilesGrid();
          showView("home");
        },
        getQuestions: () => {
          const eff = teacherCfg.globalBank || "all";
          return {
            title: getBankLabel(eff),
            questions: getMcqPoolByBank(eff),
          };
        },
      });
    }
  }

  const btnQuizizzHome = document.getElementById("btn-quizizz-home");
  if (btnQuizizzHome) {
    btnQuizizzHome.addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }

  function openWaygroundHub(prefillPin = "", startAsHost = false) {
    showView("wayground");
    const root = document.getElementById("wayground-root");
    if (window.WaygroundEngine && root) {
      window.WaygroundEngine.open(root, {
        prefillPin,
        startAsHost,
        showToast,
        onExit: () => {
          renderTilesGrid();
          showView("home");
        },
        getQuestions: () => {
          const eff = teacherCfg.globalBank || "all";
          return {
            title: getBankLabel(eff),
            questions: getMcqPoolByBank(eff),
          };
        },
      });
    }
  }

  const btnWaygroundHome = document.getElementById("btn-wayground-home");
  if (btnWaygroundHome) {
    btnWaygroundHome.addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }

  function openZepWorld() {
    showView("zep");
    const root = document.getElementById("zep-root");
    if (window.ZepQuizEngine && root) {
      window.ZepQuizEngine.open(root, {
        showToast,
        onExit: () => {
          renderTilesGrid();
          showView("home");
        },
        getQuestions: () => {
          const eff = teacherCfg.globalBank || "all";
          return {
            title: getBankLabel(eff),
            questions: getMcqPoolByBank(eff),
          };
        },
      });
    }
  }

  const btnZepHome = document.getElementById("btn-zep-home");
  if (btnZepHome) {
    btnZepHome.addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }

  document.querySelectorAll("[data-arena-mode]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".tile-share-btn")) return;
      window.SoundFX.click();
      if (card.dataset.arenaMode === "kahoot") {
        openKahootHub("");
      } else if (card.dataset.arenaMode === "quizizz") {
        openQuizizzHub("");
      } else if (card.dataset.arenaMode === "wayground") {
        openWaygroundHub("");
      } else if (card.dataset.arenaMode === "zep") {
        openZepWorld();
      } else {
        startArcade(card.dataset.arenaMode);
      }
    });
  });

  document.querySelectorAll("#arena-strip .tile-share-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      window.SoundFX.click();
      openShareModal(btn.dataset.shareType, btn.dataset.shareId);
    });
  });

  /* ==================== SHARE LINK & QR CODE MODAL ==================== */
  const shareModal = document.getElementById("share-modal");
  const shareModalBox = document.getElementById("share-modal-box");
  const shareGameSelect = document.getElementById("share-game-select");
  const shareBankInfo = document.getElementById("share-bank-info");
  const shareQrImg = document.getElementById("share-qr-img");
  const shareUrlInput = document.getElementById("share-url-input");
  const shareQrWarn = document.getElementById("share-qr-warn");
  const btnDownloadQr = document.getElementById("btn-download-qr");
  const btnProjectorQr = document.getElementById("btn-projector-qr");

  function buildShareTargetOptions() {
    if (!shareGameSelect) return;
    const opts = [
      `<option value="home|">🏠 Toàn bộ Trang chủ (áp dụng sẵn bộ đề GV)</option>`,
      `<optgroup label="⚡ 8 Đấu trường nổi bật">`,
      `<option value="arcade|kahoot">⚡ Games Kahoot! (Trả lời nhanh)</option>`,
      `<option value="arcade|quizizz">🟣 Games Quizizz (Tự tốc độ &amp; Power-ups)</option>`,
      `<option value="arcade|wayground">❄️ Games Wayground (Leo đỉnh &amp; Cửa hàng Xu)</option>`,
      `<option value="arcade|zep">🐝 Games ZEP Quiz (Bản đồ 2D Tổ ong)</option>`,
      `<option value="arcade|canva">🎨 Mini Canva (Sưu tầm Sticker)</option>`,
      `<option value="arcade|tug">💪 Arena Kéo Co (Chọn đội thi đấu)</option>`,
      `<option value="arcade|chuongvang">🔔 Chuông Vàng (Có 50/50)</option>`,
      `<option value="arcade|duaxe">🏎️ Arena Đua Xe Tốc Độ</option>`,
      `</optgroup>`,
      `<optgroup label="🎮 Trò chơi tương tác &amp; Vòng quay">`,
      `<option value="name-wheel|6">🎡 Vòng Quay Gọi Tên Học Sinh</option>`,
      `<option value="arcade|mines">💣 Dò Mìn Trắc Nghiệm</option>`,
      `<option value="arcade|zombie">🧟 Chặn Zombie</option>`,
      `<option value="arcade|puzzle">🖼️ Trò Chơi Lật Mảnh Ghép</option>`,
      `<option value="arcade|wheel">🎡 Vòng Quay May Mắn Câu Hỏi</option>`,
      `<option value="arcade|match-all">🧩 Kéo Thả Nối Ý</option>`,
      `<option value="arcade|flashcard">🃏 Thẻ Lật Ghi Nhớ (Flashcard)</option>`,
      `<option value="arcade|typing">⌨️ Gõ Phím 10 Ngón (WPM)</option>`,
      `<option value="arcade|binary">💡 Công Tắc Nhị Phân (0–1)</option>`,
      `</optgroup>`,
      `<optgroup label="📚 Các Đấu trường môn học">`,
      `<option value="intro|gdcd9">⚖️ Đấu Trường GDCD 9</option>`,
      `<option value="intro|tin_all">💻 Đấu Trường Tin Học (Lớp 1–12)</option>`,
      `<option value="intro|tin6">🌐 Tin Học Lớp 6 (SGK KNTT)</option>`,
      `<option value="intro|tin7">📊 Tin Học Lớp 7 (SGK KNTT)</option>`,
      `<option value="intro|tin8">🧮 Tin Học Lớp 8 (SGK KNTT)</option>`,
      `<option value="intro|tin9">💡 Tin Học Lớp 9 (SGK KNTT)</option>`,
      `<option value="intro|toan9">📐 Siêu Tốc Toán Học 9</option>`,
      `<option value="intro|khtn9">🧪 Phòng Thí Nghiệm KHTN 9</option>`,
      `<option value="intro|sudi9">🗺️ Hành Trình Sử &amp; Địa 9</option>`,
      `<option value="intro|eng9">🇬🇧 English Word Master 9</option>`,
      `<option value="intro|van9">📖 Giải Mã Ngữ Văn 9</option>`,
      `</optgroup>`,
    ];
    shareGameSelect.innerHTML = opts.join("");
  }

  async function refreshShareLinkAndQr() {
    if (!shareGameSelect || !window.ShareTools) return;
    const [targetType, targetId] = (shareGameSelect.value || "home|").split("|");

    // Describe attached question bank
    let bankText = getBankLabel(teacherCfg.globalBank);
    if (
      window.SGK_TIN6789 &&
      window.SGK_TIN6789[teacherCfg.globalBank] &&
      teacherCfg.globalLesson &&
      teacherCfg.globalLesson !== "all"
    ) {
      const ls = window.SGK_TIN6789[teacherCfg.globalBank].lessons.find(
        (l) => l.id === teacherCfg.globalLesson
      );
      if (ls) bankText += ` • ${ls.title}`;
    }
    if (teacherCfg.globalBank === "custom") {
      bankText += ` (${teacherCfg.customQuestions.length} câu)`;
    }
    if (shareBankInfo) shareBankInfo.textContent = `📚 ${bankText}`;

    const url = await window.ShareTools.createShareUrl({
      targetType,
      targetId,
      teacherCfg,
    });

    shareUrlInput.value = url;
    const qrPrimary = window.ShareTools.getQrImageUrl(url, 320);
    const qrFallback = window.ShareTools.getFallbackQrImageUrl(url, 320);

    shareQrImg.onerror = () => {
      if (shareQrImg.src !== qrFallback) {
        shareQrImg.src = qrFallback;
      }
    };
    shareQrImg.src = qrPrimary;
    if (btnDownloadQr) btnDownloadQr.href = qrPrimary;

    if (shareQrWarn) {
      if (url.length > 1800) {
        shareQrWarn.textContent =
          "⚠️ Bộ đề tự soạn khá dài nên mã QR dày nét — thầy hãy dùng nút 'Sao chép Link' gửi Zalo hoặc chọn ≤ 12 câu để quét QR nhanh nhất!";
        shareQrWarn.classList.remove("hidden");
      } else {
        shareQrWarn.classList.add("hidden");
      }
    }
  }

  function openShareModal(targetType = "home", targetId = "") {
    buildShareTargetOptions();
    const candidate = `${targetType || "home"}|${targetId || ""}`;
    if (Array.from(shareGameSelect.options).some((o) => o.value === candidate)) {
      shareGameSelect.value = candidate;
    } else {
      shareGameSelect.value = "home|";
    }
    shareModalBox.classList.remove("projector-mode");
    if (btnProjectorQr) btnProjectorQr.textContent = "🖥️ Phóng to QR chiếu bảng";
    shareModal.classList.remove("hidden");
    refreshShareLinkAndQr();
  }

  function closeShareModal() {
    if (shareModal) shareModal.classList.add("hidden");
  }

  const btnOpenShareTop = document.getElementById("btn-open-share-top");
  const btnCloseShare = document.getElementById("btn-close-share");
  const btnTeacherShare = document.getElementById("btn-teacher-share");
  const btnIntroShare = document.getElementById("btn-intro-share");
  const btnPlayShare = document.getElementById("btn-play-share");
  const btnCopyShareUrl = document.getElementById("btn-copy-share-url");
  const btnOpenTeacherFromShare = document.getElementById("btn-open-teacher-from-share");

  if (btnOpenShareTop) {
    btnOpenShareTop.addEventListener("click", () => {
      window.SoundFX.click();
      openShareModal("home", "");
    });
  }
  if (btnCloseShare) btnCloseShare.addEventListener("click", closeShareModal);
  if (shareModal) {
    shareModal.addEventListener("click", (e) => {
      if (e.target === shareModal) closeShareModal();
    });
  }
  if (shareGameSelect) {
    shareGameSelect.addEventListener("change", () => {
      window.SoundFX.click();
      refreshShareLinkAndQr();
    });
  }
  const btnTeacherWaygroundHost = document.getElementById("btn-teacher-wayground-host");
  if (btnTeacherWaygroundHost) {
    btnTeacherWaygroundHost.addEventListener("click", () => {
      window.SoundFX.click();
      teacherCfg.globalBank = els.globalSubjectSelect.value;
      if (els.globalLessonSelect && !els.sgkLessonSection.classList.contains("hidden")) {
        teacherCfg.globalLesson = els.globalLessonSelect.value || "all";
      } else {
        teacherCfg.globalLesson = "all";
      }
      saveTeacherConfig();
      closeTeacherModal();
      openWaygroundHub("", true);
    });
  }

  const btnTeacherQuizizzHost = document.getElementById("btn-teacher-quizizz-host");
  if (btnTeacherQuizizzHost) {
    btnTeacherQuizizzHost.addEventListener("click", () => {
      window.SoundFX.click();
      teacherCfg.globalBank = els.globalSubjectSelect.value;
      if (els.globalLessonSelect && !els.sgkLessonSection.classList.contains("hidden")) {
        teacherCfg.globalLesson = els.globalLessonSelect.value || "all";
      } else {
        teacherCfg.globalLesson = "all";
      }
      saveTeacherConfig();
      closeTeacherModal();
      openQuizizzHub("", true);
    });
  }

  const btnTeacherKahootHost = document.getElementById("btn-teacher-kahoot-host");
  if (btnTeacherKahootHost) {
    btnTeacherKahootHost.addEventListener("click", () => {
      window.SoundFX.click();
      teacherCfg.globalBank = els.globalSubjectSelect.value;
      if (els.globalLessonSelect && !els.sgkLessonSection.classList.contains("hidden")) {
        teacherCfg.globalLesson = els.globalLessonSelect.value || "all";
      } else {
        teacherCfg.globalLesson = "all";
      }
      saveTeacherConfig();
      closeTeacherModal();
      openKahootHub("", true);
    });
  }

  const btnLhKahootBuilder = document.getElementById("btn-lh-kahoot-builder");
  if (btnLhKahootBuilder) {
    btnLhKahootBuilder.addEventListener("click", () => {
      window.SoundFX.click();
      openKahootHub("", true);
    });
  }

  if (btnTeacherShare) {
    btnTeacherShare.addEventListener("click", () => {
      window.SoundFX.click();
      // Save current teacher selections before opening Share QR
      teacherCfg.globalBank = els.globalSubjectSelect.value;
      if (els.globalLessonSelect && !els.sgkLessonSection.classList.contains("hidden")) {
        teacherCfg.globalLesson = els.globalLessonSelect.value || "all";
      } else {
        teacherCfg.globalLesson = "all";
      }
      if (els.globalQCountSelect) {
        teacherCfg.questionCount = Number(els.globalQCountSelect.value || 0);
      }
      const newPerGame = {};
      els.perGameList.querySelectorAll("[data-per-game]").forEach((sel) => {
        newPerGame[sel.dataset.perGame] = sel.value;
      });
      teacherCfg.perGame = newPerGame;
      saveTeacherConfig();
      renderTilesGrid();
      closeTeacherModal();
      openShareModal("home", "");
    });
  }
  if (btnIntroShare) {
    btnIntroShare.addEventListener("click", () => {
      window.SoundFX.click();
      openShareModal("intro", state.activeGame ? state.activeGame.id : "");
    });
  }
  if (btnPlayShare) {
    btnPlayShare.addEventListener("click", () => {
      window.SoundFX.click();
      if (state.arcadeMode) openShareModal("arcade", state.arcadeMode);
      else if (state.activeGame) openShareModal("intro", state.activeGame.id);
      else openShareModal("home", "");
    });
  }
  if (btnCopyShareUrl) {
    btnCopyShareUrl.addEventListener("click", async () => {
      window.SoundFX.click();
      const val = shareUrlInput.value;
      try {
        await navigator.clipboard.writeText(val);
        showToast("📋 Đã sao chép Link chia sẻ! Dán vào Zalo để gửi cả lớp nhé.");
      } catch {
        shareUrlInput.select();
        document.execCommand("copy");
        showToast("📋 Đã sao chép Link chia sẻ!");
      }
    });
  }
  if (btnProjectorQr) {
    btnProjectorQr.addEventListener("click", () => {
      window.SoundFX.click();
      const isBig = shareModalBox.classList.toggle("projector-mode");
      btnProjectorQr.textContent = isBig ? "🔎 Thu gọn mã QR" : "🖥️ Phóng to QR chiếu bảng";
    });
  }
  if (btnOpenTeacherFromShare) {
    btnOpenTeacherFromShare.addEventListener("click", () => {
      window.SoundFX.click();
      closeShareModal();
      openTeacherModal();
    });
  }

  /* ==================== LIVE CLASSROOM & SUPABASE GRADEBOOK UI ==================== */
  const btnOpenLive = document.getElementById("btn-open-live");
  const btnLiveBack = document.getElementById("btn-live-back");
  const lhMode = document.getElementById("lh-mode");
  const lhCount = document.getElementById("lh-count");
  const lhTeam1 = document.getElementById("lh-team1");
  const lhTeam2 = document.getElementById("lh-team2");
  const lhTeamsRow = document.getElementById("lh-teams-row");
  const lhBankPreview = document.getElementById("lh-bank-preview");
  const lhSetup = document.getElementById("live-host-setup");
  const lhProjector = document.getElementById("live-host-projector");
  const btnLhCreate = document.getElementById("btn-lh-create");

  const ljForm = document.getElementById("live-join-form");
  const ljPin = document.getElementById("lj-pin");
  const ljClass = document.getElementById("lj-class");
  const ljName = document.getElementById("lj-name");
  const ljTeamWrap = document.getElementById("lj-team-wrap");
  const ljBlueBtn = document.getElementById("lj-team-blue-btn");
  const ljRedBtn = document.getElementById("lj-team-red-btn");
  const livePlayerStage = document.getElementById("live-player-stage");
  let ljSelectedTeam = "blue";

  const gbFilterClass = document.getElementById("gb-filter-class");
  const gbTableWrap = document.getElementById("gb-table-wrap");
  let cachedGradebookRows = [];

  function switchLiveTab(tabName) {
    document.querySelectorAll("[data-live-tab]").forEach((b) =>
      b.classList.toggle("active", b.dataset.liveTab === tabName)
    );
    document.getElementById("live-tab-join").classList.toggle("hidden", tabName !== "join");
    document.getElementById("live-tab-host").classList.toggle("hidden", tabName !== "host");
    document.getElementById("live-tab-gradebook").classList.toggle("hidden", tabName !== "gradebook");

    if (tabName === "host" && lhBankPreview) {
      let bankTxt = getBankLabel(teacherCfg.globalBank);
      if (window.SGK_TIN6789 && window.SGK_TIN6789[teacherCfg.globalBank] && teacherCfg.globalLesson !== "all") {
        const ls = window.SGK_TIN6789[teacherCfg.globalBank].lessons.find((l) => l.id === teacherCfg.globalLesson);
        if (ls) bankTxt += ` • ${ls.title}`;
      }
      lhBankPreview.textContent = `📚 Bộ đề sẽ dùng: ${bankTxt}`;
    }
    if (tabName === "gradebook") {
      loadGradebook();
    }
  }

  function openLiveView(defaultTab = "join", prefillPin = "") {
    showView("live");
    switchLiveTab(defaultTab);
    if (prefillPin && ljPin) {
      ljPin.value = prefillPin;
      inspectRoomPin(prefillPin);
    }
  }

  async function inspectRoomPin(pinVal) {
    if (!window.LiveClassroom || !ljTeamWrap) return;
    const clean = String(pinVal || "").trim();
    if (clean.length < 4) {
      ljTeamWrap.classList.add("hidden");
      return;
    }
    try {
      const rm = await window.LiveClassroom.lookupRoom(clean);
      if (rm && rm.mode === "tug") {
        ljBlueBtn.textContent = `🔵 ${rm.team1_name}`;
        ljRedBtn.textContent = `🔴 ${rm.team2_name}`;
        ljTeamWrap.classList.remove("hidden");
      } else {
        ljTeamWrap.classList.add("hidden");
      }
    } catch {
      ljTeamWrap.classList.add("hidden");
    }
  }

  async function loadGradebook() {
    if (!window.LiveClassroom || !gbTableWrap) return;
    gbTableWrap.innerHTML = `<p style="text-align:center; padding:24px; color:var(--text-muted); font-weight:700;">⏳ Đang tải bảng điểm từ Supabase...</p>`;
    try {
      const rows = await window.LiveClassroom.fetchClassScores(gbFilterClass ? gbFilterClass.value : "");
      cachedGradebookRows = rows;
      if (rows.length === 0) {
        gbTableWrap.innerHTML = `<p style="text-align:center; padding:28px; color:var(--text-muted); font-weight:700;">Chưa có học sinh nào nộp điểm. Khi học sinh thi Phòng Live hoặc bấm "Nộp điểm" cuối mỗi game, kết quả sẽ hiện ngay tại đây!</p>`;
        return;
      }
      gbTableWrap.innerHTML = `
        <table class="gb-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Họ và tên</th>
              <th>Lớp</th>
              <th>Trò chơi / Bộ đề</th>
              <th>Điểm</th>
              <th>Đúng</th>
              <th>Thời gian</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r, idx) => `
              <tr>
                <td><strong>${idx + 1}</strong></td>
                <td><strong>${escapeHtml(r.student_name)}</strong></td>
                <td>${escapeHtml(r.class_name || "—")}</td>
                <td>${escapeHtml(r.game_title)}</td>
                <td><strong style="color:#4f46e5;">${formatScore(Number(r.score))}</strong> / ${formatScore(Number(r.max_score))}</td>
                <td>${r.correct_count}/${r.total_questions}</td>
                <td style="font-size:12px; color:var(--text-soft);">${new Date(r.created_at).toLocaleString("vi-VN")}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      `;
    } catch (err) {
      gbTableWrap.innerHTML = `<p style="text-align:center; padding:24px; color:#dc2626; font-weight:700;">❌ Không tải được bảng điểm: ${escapeHtml(err.message)}</p>`;
    }
  }

  function renderLiveStudentScreen(room) {
    const ls = window.LiveClassroom.state;
    const questions = room.questions || [];

    if (room.status === "waiting") {
      livePlayerStage.innerHTML = `
        <div style="text-align:center; padding:28px 16px;">
          <div style="font-size:52px; margin-bottom:10px;">⏳</div>
          <h2 class="tug-lobby-title">Đã Vào Phòng ${escapeHtml(room.code)}!</h2>
          <p class="tug-lobby-sub">Xin chào <strong>${escapeHtml(ls.myPlayer.player_name)}</strong>! Hãy chờ Thầy Lê Ngọc Khuê bấm <strong>BẮT ĐẦU</strong> trên máy chiếu nhé...</p>
          <div class="share-bank-pill" style="display:inline-block;">
            ${room.mode === "tug" ? (ls.myPlayer.team === "blue" ? `🔵 Đội của em: ${escapeHtml(room.team1_name)}` : `🔴 Đội của em: ${escapeHtml(room.team2_name)}`) : "⚡ Chế độ: Kahoot! Live"}
          </div>
        </div>
      `;
      return;
    }

    if (room.status === "finished" || ls.qIndex >= questions.length) {
      window.SoundFX.victory();
      window.ConfettiFX.celebrate();
      livePlayerStage.innerHTML = `
        <div style="text-align:center; padding:26px 16px;">
          <div style="font-size:60px; margin-bottom:8px;">🏆</div>
          <h2 class="tug-lobby-title">Hoàn Thành Trận Đấu Live!</h2>
          <p class="tug-lobby-sub">Điểm của <strong>${escapeHtml(ls.myPlayer.player_name)}</strong> đã được gửi trực tiếp lên máy chiếu &amp; Bảng điểm lớp!</p>
          <div class="result-stats" style="max-width:460px; margin:16px auto;">
            <div class="result-stat-box">
              <div class="result-stat-val">${ls.score} đ</div>
              <div class="result-stat-label">Tổng điểm</div>
            </div>
            <div class="result-stat-box">
              <div class="result-stat-val">${ls.correct}/${questions.length}</div>
              <div class="result-stat-label">Câu đúng</div>
            </div>
            <div class="result-stat-box">
              <div class="result-stat-val">✅</div>
              <div class="result-stat-label">Đã lưu Cloud</div>
            </div>
          </div>
          <button type="button" class="btn-outline" id="btn-live-student-done">🏠 Quay lại trang chủ</button>
        </div>
      `;
      document.getElementById("btn-live-student-done").addEventListener("click", () => {
        window.SoundFX.click();
        ljForm.classList.remove("hidden");
        livePlayerStage.classList.add("hidden");
        showView("home");
      });
      return;
    }

    const q = questions[ls.qIndex];
    ls.answered = false;
    ls.qStartTime = Date.now();
    const isKahoot = room.mode === "kahoot";
    const shapes = ["▲", "◆", "●", "■"];
    const letters = ["A", "B", "C", "D"];

    livePlayerStage.innerHTML = `
      <div class="arcade-banner" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-weight:900;">
        <span>📡 Phòng ${escapeHtml(room.code)} • Câu ${ls.qIndex + 1}/${questions.length}</span>
        <span style="color:#4f46e5;">🎯 Điểm của em: ${ls.score} đ</span>
      </div>
      <h2 class="q-text">${escapeHtml(q.question)}</h2>
      <div class="${isKahoot ? "kahoot-grid" : "options-grid"}">
        ${q.options
          .map(
            (opt, idx) =>
              isKahoot
                ? `<button type="button" class="kahoot-btn k-${idx}" data-lq-opt="${idx}"><span class="kahoot-shape">${shapes[idx]}</span><span>${escapeHtml(opt)}</span></button>`
                : `<button type="button" class="option-btn" data-lq-opt="${idx}"><span class="option-letter">${letters[idx]}</span><span>${escapeHtml(opt)}</span></button>`
          )
          .join("")}
      </div>
      <div id="live-q-fb"></div>
    `;

    livePlayerStage.querySelectorAll("[data-lq-opt]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (ls.answered) return;
        ls.answered = true;
        const chosen = Number(btn.dataset.lqOpt);
        const ok = chosen === q.answer;
        const elapsed = (Date.now() - ls.qStartTime) / 1000;
        const gained = ok ? (isKahoot ? Math.max(500, Math.round(1000 - elapsed * 25)) : 1) : 0;

        if (ok) {
          ls.score += gained;
          ls.correct += 1;
          window.SoundFX.correct(ls.correct);
        } else {
          window.SoundFX.wrong();
        }

        livePlayerStage.querySelectorAll("[data-lq-opt]").forEach((b) => {
          b.disabled = true;
          const idx = Number(b.dataset.lqOpt);
          if (idx === q.answer) b.classList.add("correct");
          else if (idx === chosen && !ok) b.classList.add("wrong");
        });

        const isLast = ls.qIndex + 1 >= questions.length;
        window.LiveClassroom.updateMyProgress({
          score: ls.score,
          correct: ls.correct,
          totalAnswered: ls.qIndex + 1,
          finished: isLast,
        });

        document.getElementById("live-q-fb").innerHTML = `
          <div class="feedback-box ${ok ? "correct" : "wrong"}">
            <div class="feedback-title">${ok ? `🎉 Chính xác! (+${gained} đ đã cập nhật lên máy chiếu!)` : "💡 Chưa chính xác!"}</div>
            <p class="feedback-explain">${escapeHtml(q.explain || "")}</p>
          </div>
          <div class="next-row">
            <button type="button" class="btn-next" id="btn-lq-next">${isLast ? "🏁 Hoàn thành" : "Câu tiếp theo →"}</button>
          </div>
        `;
        document.getElementById("btn-lq-next").addEventListener("click", () => {
          window.SoundFX.click();
          ls.qIndex += 1;
          renderLiveStudentScreen(window.LiveClassroom.state.room);
        });
      });
    });
  }

  if (btnOpenLive) {
    btnOpenLive.addEventListener("click", () => {
      window.SoundFX.click();
      openLiveView("join");
    });
  }
  if (btnLiveBack) {
    btnLiveBack.addEventListener("click", () => {
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }
  document.querySelectorAll("[data-live-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.SoundFX.click();
      switchLiveTab(btn.dataset.liveTab);
    });
  });

  if (lhMode && lhTeamsRow) {
    lhMode.addEventListener("change", () => {
      lhTeamsRow.classList.toggle("hidden", lhMode.value !== "tug");
    });
  }

  if (btnLhCreate) {
    btnLhCreate.addEventListener("click", async () => {
      window.SoundFX.click();
      btnLhCreate.disabled = true;
      btnLhCreate.textContent = "⏳ Đang tạo phòng trên Supabase...";
      try {
        const mode = lhMode.value;
        const count = Number(lhCount.value || 8);
        const pool = getMcqPoolByBank(teacherCfg.globalBank || "all").slice(0, count);
        const title = getBankLabel(teacherCfg.globalBank || "all");
        const room = await window.LiveClassroom.createLiveRoom({
          mode,
          title,
          team1Name: lhTeam1.value.trim() || "Đội Tia Chớp",
          team2Name: lhTeam2.value.trim() || "Đội Phượng Hoàng",
          questions: pool,
        });

        lhSetup.classList.add("hidden");
        lhProjector.classList.remove("hidden");

        const renderProj = (rm, players) => {
          window.LiveClassroom.renderHostProjector(lhProjector, rm, players, {
            onStart: async () => {
              window.SoundFX.correct(3);
              const updated = await window.LiveClassroom.setRoomStatus(rm.code, "playing");
              renderProj(updated, window.LiveClassroom.state.players);
              showToast("🔥 Trận đấu đã BẮT ĐẦU trên tất cả máy học sinh!");
            },
            onFinish: async () => {
              window.SoundFX.victory();
              window.ConfettiFX.celebrate();
              const updated = await window.LiveClassroom.setRoomStatus(rm.code, "finished");
              renderProj(updated, window.LiveClassroom.state.players);
              showToast("🏁 Đã kết thúc trận đấu! Bấm Xuất Excel để lưu điểm.");
            },
            onExport: () => {
              window.SoundFX.click();
              window.LiveClassroom.exportScoresToExcel(
                window.LiveClassroom.state.players.map((p) => ({
                  ...p,
                  game_title: `${rm.mode === "tug" ? "Kéo Co Live" : "Kahoot! Live"} (${rm.title})`,
                  max_score: rm.mode === "kahoot" ? (rm.questions || []).length * 1000 : (rm.questions || []).length,
                  total_questions: (rm.questions || []).length,
                  created_at: p.updated_at,
                })),
                `PhongThi_${rm.code}.csv`
              );
              showToast("📥 Đã xuất bảng điểm phòng thi ra file Excel!");
            },
          });
        };

        window.LiveClassroom.subscribeAsHost(room.code, renderProj);
        showToast(`📡 Đã mở phòng mã ${room.code}! Chiếu Mã PIN & QR cho cả lớp nhé.`);
      } catch (err) {
        showToast(`❌ Lỗi tạo phòng: ${err.message}`);
      } finally {
        btnLhCreate.disabled = false;
        btnLhCreate.textContent = "📡 TẠO PHÒNG & LẤY MÃ PIN NGAY!";
      }
    });
  }

  if (ljPin) {
    ljPin.addEventListener("input", () => inspectRoomPin(ljPin.value));
  }
  document.querySelectorAll("[data-lj-team]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.SoundFX.click();
      ljSelectedTeam = btn.dataset.ljTeam;
      document.querySelectorAll("[data-lj-team]").forEach((b) =>
        b.classList.toggle("active", b.dataset.ljTeam === ljSelectedTeam)
      );
    });
  });

  if (ljForm) {
    ljForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("btn-lj-submit");
      btn.disabled = true;
      btn.textContent = "⏳ Đang kết nối phòng...";
      try {
        const { room } = await window.LiveClassroom.joinRoom({
          code: ljPin.value.trim(),
          playerName: ljName.value.trim(),
          className: ljClass.value.trim(),
          team: ljSelectedTeam,
        });
        ljForm.classList.add("hidden");
        livePlayerStage.classList.remove("hidden");
        renderLiveStudentScreen(room);
        window.LiveClassroom.subscribeAsPlayer(room.code, (updatedRoom) => {
          renderLiveStudentScreen(updatedRoom);
        });
        window.SoundFX.correct(1);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "🚀 VÀO PHÒNG THI NGAY!";
      }
    });
  }

  const btnGbRefresh = document.getElementById("btn-gb-refresh");
  const btnGbExport = document.getElementById("btn-gb-export");
  if (btnGbRefresh) btnGbRefresh.addEventListener("click", () => { window.SoundFX.click(); loadGradebook(); });
  if (gbFilterClass) gbFilterClass.addEventListener("input", () => loadGradebook());
  if (btnGbExport) {
    btnGbExport.addEventListener("click", () => {
      window.SoundFX.click();
      if (!cachedGradebookRows.length) {
        showToast("Chưa có dữ liệu điểm để xuất!");
        return;
      }
      window.LiveClassroom.exportScoresToExcel(cachedGradebookRows, "BangDiemLop_ThayKhue.csv");
      showToast("📥 Đã xuất Bảng Điểm Lớp ra file Excel (.csv)!");
    });
  }

  /* ==================== AUTO-APPLY INCOMING SHARED LINK ==================== */
  async function applyIncomingShareLink() {
    const hash = window.location.hash || "";
    const kpinMatch = hash.match(/^#kpin=(\d{4,8})$/);
    if (kpinMatch) {
      openKahootHub(kpinMatch[1]);
      return;
    }
    const qpinMatch = hash.match(/^#qpin=(\d{4,8})$/);
    if (qpinMatch) {
      openQuizizzHub(qpinMatch[1]);
      return;
    }
    const wpinMatch = hash.match(/^#wpin=(\d{4,8})$/);
    if (wpinMatch) {
      openWaygroundHub(wpinMatch[1]);
      return;
    }
    const roomMatch = hash.match(/^#room=(\d{4,6})$/);
    if (roomMatch) {
      openLiveView("join", roomMatch[1]);
      return;
    }
    if (!window.ShareTools) return;
    const incoming = await window.ShareTools.parseIncomingHash();
    if (!incoming) return;

    if (incoming.globalBank) teacherCfg.globalBank = incoming.globalBank;
    if (incoming.globalLesson) teacherCfg.globalLesson = incoming.globalLesson;
    if (incoming.questionCount !== null) teacherCfg.questionCount = incoming.questionCount;
    if (incoming.perGame) teacherCfg.perGame = incoming.perGame;
    if (incoming.customQuestions && incoming.customQuestions.length > 0) {
      teacherCfg.customQuestions = incoming.customQuestions;
    }

    saveTeacherConfig();
    renderTilesGrid();
    showToast("🎓 Đã nhận bộ đề chia sẻ từ Thầy Lê Ngọc Khuê!");

    if (incoming.targetType === "arcade" && incoming.targetId) {
      startArcade(incoming.targetId);
    } else if (incoming.targetType === "intro" && incoming.targetId) {
      openIntro(incoming.targetId);
    } else if (incoming.targetType === "name-wheel") {
      openNameWheel(incoming.targetId || "6");
    }
  }

  /* ==================== FOOTER TESTIMONIAL CAROUSEL & FEEDBACK ==================== */
  const FB_STORAGE_KEY = "gameontap_feedbacks_v1";
  const VISIT_STORAGE_KEY = "gameontap_visits_v1";

  const DEFAULT_FEEDBACKS = [
    { name: "Nhật Nguyễn", rating: 5, date: "22:28 19/01/2026", quote: "Cảm ơn thầy Lê Ngọc Khuê nhé, các trò chơi ôn tập rất vui và bổ ích!", color: "#8d6e63" },
    { name: "Minh Anh (Lớp 9.1)", rating: 5, date: "19:15 24/01/2026", quote: "Em thích nhất phần Đấu Trường GDCD 9 và Kéo Co Tri Thức cùng các bạn trong lớp!", color: "#0284c7" },
    { name: "Thảo Vy (Lớp 7.2)", rating: 5, date: "20:05 02/02/2026", quote: "Giao diện đẹp quá thầy ơi, ôn Tin học và Toán không còn thấy chán nữa.", color: "#db2777" },
    { name: "Hoàng Nam (Lớp 8.1)", rating: 5, date: "18:40 10/02/2026", quote: "Vòng quay gọi tên học sinh với Arena Đua Xe chơi trên lớp siêu hồi hộp luôn ạ!", color: "#7c3aed" },
    { name: "Cô Lan Phương", rating: 5, date: "08:30 15/02/2026", quote: "Công cụ dạy học số rất thiết thực, nhập câu hỏi từ Excel/Word nhanh gọn. Cảm ơn thầy Khuê!", color: "#059669" },
  ];

  function loadFeedbacks() {
    try {
      const saved = JSON.parse(localStorage.getItem(FB_STORAGE_KEY) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return [...DEFAULT_FEEDBACKS];
  }

  let feedbacks = loadFeedbacks();
  let fbIndex = 0;

  const fbSlide = document.getElementById("fb-slide");
  const fbDots = document.getElementById("fb-dots");
  const fbModal = document.getElementById("feedback-modal");
  const fbForm = document.getElementById("feedback-form");

  function renderFeedbackSlide() {
    if (!fbSlide || !fbDots || feedbacks.length === 0) return;
    const item = feedbacks[fbIndex % feedbacks.length];
    const initial = (item.name || "h").trim().charAt(0).toLowerCase();
    const stars = "⭐".repeat(Math.max(1, Math.min(5, item.rating || 5)));

    fbSlide.innerHTML = `
      <div class="fb-user-row">
        <div class="fb-avatar" style="background:${item.color || "#8d6e63"}">${escapeHtml(initial)}</div>
        <div>
          <div class="fb-name">${escapeHtml(item.name)}</div>
          <div class="fb-stars">${stars}</div>
          <div class="fb-date">${escapeHtml(item.date)}</div>
        </div>
      </div>
      <p class="fb-quote">"${escapeHtml(item.quote)}"</p>
    `;

    fbDots.innerHTML = feedbacks
      .map(
        (_, i) =>
          `<button type="button" class="fb-dot ${i === fbIndex ? "active" : ""}" data-fb-dot="${i}" aria-label="Cảm nhận ${i + 1}"></button>`
      )
      .join("");

    fbDots.querySelectorAll("[data-fb-dot]").forEach((dot) => {
      dot.addEventListener("click", () => {
        fbIndex = Number(dot.dataset.fbDot);
        renderFeedbackSlide();
      });
    });
  }

  const fbPrev = document.getElementById("fb-prev");
  const fbNext = document.getElementById("fb-next");
  if (fbPrev) {
    fbPrev.addEventListener("click", () => {
      fbIndex = (fbIndex - 1 + feedbacks.length) % feedbacks.length;
      renderFeedbackSlide();
    });
  }
  if (fbNext) {
    fbNext.addEventListener("click", () => {
      fbIndex = (fbIndex + 1) % feedbacks.length;
      renderFeedbackSlide();
    });
  }

  // Auto-advance testimonial every 5.5s
  setInterval(() => {
    if (feedbacks.length > 1) {
      fbIndex = (fbIndex + 1) % feedbacks.length;
      renderFeedbackSlide();
    }
  }, 5500);

  // Visit counter (starts at 42.162 and increments per session)
  const visitEl = document.getElementById("visit-counter");
  if (visitEl) {
    let visits = 42162;
    try {
      const stored = Number(localStorage.getItem(VISIT_STORAGE_KEY) || "42161");
      visits = stored + 1;
      localStorage.setItem(VISIT_STORAGE_KEY, String(visits));
    } catch {
      // ignore
    }
    visitEl.textContent = visits.toLocaleString("vi-VN");
  }

  // Feedback modal events
  const btnOpenFb = document.getElementById("btn-open-feedback");
  const btnCloseFb = document.getElementById("btn-close-fb");
  const footerContactLink = document.getElementById("footer-contact-link");

  const openFbModal = () => {
    window.SoundFX.click();
    if (fbModal) fbModal.classList.remove("hidden");
  };
  const closeFbModal = () => {
    if (fbModal) fbModal.classList.add("hidden");
  };

  if (btnOpenFb) btnOpenFb.addEventListener("click", openFbModal);
  if (btnCloseFb) btnCloseFb.addEventListener("click", closeFbModal);
  if (footerContactLink) {
    footerContactLink.addEventListener("click", (e) => {
      e.preventDefault();
      openFbModal();
    });
  }
  if (fbModal) {
    fbModal.addEventListener("click", (e) => {
      if (e.target === fbModal) closeFbModal();
    });
  }

  if (fbForm) {
    fbForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("fb-name").value.trim();
      const rating = Number(document.getElementById("fb-rating").value || 5);
      const quote = document.getElementById("fb-comment").value.trim();
      if (!name || !quote) return;

      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const dateStr = `${pad(now.getHours())}:${pad(now.getMinutes())} ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
      const colors = ["#0284c7", "#db2777", "#7c3aed", "#059669", "#d97706"];
      feedbacks.unshift({
        name,
        rating,
        date: dateStr,
        quote,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
      try {
        localStorage.setItem(FB_STORAGE_KEY, JSON.stringify(feedbacks.slice(0, 12)));
      } catch {
        // ignore
      }
      fbIndex = 0;
      renderFeedbackSlide();
      fbForm.reset();
      closeFbModal();
      window.SoundFX.correct(2);
      window.ConfettiFX.pop();
      showToast("💛 Cảm ơn bạn đã gửi cảm nhận cho Thầy Lê Ngọc Khuê!");
    });
  }

  document.querySelectorAll("[data-social]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      window.SoundFX.click();
      showToast(`🔗 Kết nối ${a.dataset.social} — Trường TH&THCS Thuận Quý`);
    });
  });

  document.querySelectorAll("[data-footer-info]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      window.SoundFX.click();
      showToast(a.dataset.footerInfo);
    });
  });

  // Quick footer links wiring
  const fGoHome = document.getElementById("footer-go-home");
  const fGoGames = document.getElementById("footer-go-games");
  const fGoAi = document.getElementById("footer-go-ai");
  if (fGoHome) {
    fGoHome.addEventListener("click", (e) => {
      e.preventDefault();
      window.SoundFX.click();
      renderTilesGrid();
      showView("home");
    });
  }
  if (fGoGames) {
    fGoGames.addEventListener("click", (e) => {
      e.preventDefault();
      window.SoundFX.click();
      showView("home");
      document.getElementById("games-grid")?.scrollIntoView({ behavior: "smooth" });
    });
  }
  if (fGoAi) {
    fGoAi.addEventListener("click", (e) => {
      e.preventDefault();
      window.SoundFX.click();
      if (window.AuthRBAC && !window.AuthRBAC.isTeacherOrAdmin()) {
        showToast("🔒 Tính năng tạo câu hỏi AI chỉ dành cho Giáo viên / Admin. Hãy đăng nhập!");
        document.getElementById("btn-auth-account")?.click();
        return;
      }
      openTeacherModal();
      document.querySelector('[data-teacher-tab="custom"]')?.click();
    });
  }

  // Footer Snowflakes & Twinkling Stars Effect
  const snowLayer = document.getElementById("footer-snow-layer");
  if (snowLayer) {
    const glyphs = ["❄️", "❄️", "❅", "❄", "★", "✦"];
    const starColors = ["#facc15", "#f472b6", "#c084fc", "#38bdf8", "#fb7185"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 30; i++) {
      const el = document.createElement("span");
      el.className = "snow-flake";
      const glyph = glyphs[i % glyphs.length];
      el.textContent = glyph;
      const isStar = glyph === "★" || glyph === "✦";
      const size = isStar ? 11 + Math.random() * 8 : 13 + Math.random() * 12;
      const left = Math.random() * 100;
      const dur = 5.5 + Math.random() * 6.5;
      const delay = -Math.random() * 11;
      const sway = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 24);
      const opacity = isStar ? 0.7 + Math.random() * 0.28 : 0.65 + Math.random() * 0.3;

      el.style.left = `${left.toFixed(2)}%`;
      el.style.fontSize = `${size.toFixed(1)}px`;
      el.style.animationDuration = `${dur.toFixed(2)}s`;
      el.style.animationDelay = `${delay.toFixed(2)}s`;
      el.style.setProperty("--sf-sway", `${sway.toFixed(1)}px`);
      el.style.setProperty("--sf-opacity", opacity.toFixed(2));
      if (isStar) {
        el.style.color = starColors[i % starColors.length];
      } else {
        el.style.color = "#e0f2fe";
      }
      frag.appendChild(el);
    }
    snowLayer.appendChild(frag);
  }

  /* ==================== THEME SWITCHER ==================== */
  const THEME_STORAGE_KEY = "gameontap_theme_v1";
  const THEME_META = {
    rainbow: { emoji: "🌈", label: "Cầu vồng" },
    garden: { emoji: "🌿", label: "Vườn trường xanh" },
    sunny: { emoji: "☀️", label: "Nắng sân trường" },
    tech: { emoji: "💻", label: "Số hóa Pro" },
    dark: { emoji: "🌙", label: "Dark Mode" },
  };

  const btnThemeToggle = document.getElementById("btn-theme-toggle");
  const themeMenu = document.getElementById("theme-menu");
  const themeActiveEmoji = document.getElementById("theme-active-emoji");

  function applyTheme(themeId, silent = false) {
    const id = THEME_META[themeId] ? themeId : "rainbow";
    document.body.setAttribute("data-theme", id);
    if (themeActiveEmoji) themeActiveEmoji.textContent = THEME_META[id].emoji;
    document.querySelectorAll(".theme-opt").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === id);
    });
    try {
      localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // ignore
    }
    if (!silent) {
      showToast(`${THEME_META[id].emoji} Đã chuyển sang giao diện: ${THEME_META[id].label}`);
    }
  }

  if (btnThemeToggle && themeMenu) {
    btnThemeToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      window.SoundFX.click();
      const willOpen = themeMenu.classList.contains("hidden");
      themeMenu.classList.toggle("hidden", !willOpen);
      btnThemeToggle.setAttribute("aria-expanded", String(willOpen));
    });

    themeMenu.querySelectorAll(".theme-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        applyTheme(btn.dataset.theme);
        themeMenu.classList.add("hidden");
        btnThemeToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", (e) => {
      if (!themeMenu.classList.contains("hidden") && !e.target.closest("#theme-switcher")) {
        themeMenu.classList.add("hidden");
        btnThemeToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  let savedTheme = "rainbow";
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || "rainbow";
  } catch {
    // ignore
  }
  applyTheme(savedTheme, true);

  if (window.AuthRBAC) {
    window.AuthRBAC.init({ showToast });
  }

  renderFeedbackSlide();
  updateTopbarPoints();
  updateTeacherPill();
  renderFilters();
  renderTilesGrid();
  applyIncomingShareLink();
})();
