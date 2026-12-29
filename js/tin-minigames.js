/* =========================================================
   TinMiniGames — 2 Mini-Game Thực Hành Độc Quyền Môn Tin Học
   1. ⌨️ Đấu Trường Gõ Phím 10 Ngón (WPM & Độ chính xác)
   2. 💡 Công Tắc Nhị Phân 0–1 (Bóng đèn 128..1)
   ========================================================= */

window.TinMiniGames = (function () {
  /* -------------------- 1. TYPING 10-FINGER (WPM) -------------------- */
  const TYPING_PACKS = {
    basic: {
      label: "Cơ bản (Hàng phím F – J)",
      prompts: [
        "asdf jkl asdf jkl fff jjj",
        "ban phim chuot man hinh loa",
        "em hoc tin hoc rat vui ve",
        "ngoai troi nang dep sang nay",
        "giu gin may tinh sach se nhe",
      ],
    },
    thcs: {
      label: "Tin học THCS (6 – 9)",
      prompts: [
        "1 Byte bang 8 Bit la don vi do du lieu",
        "ham SUM tinh tong va AVERAGE tinh trung binh",
        "dia chi tuyet doi trong Excel dung dau $",
        "tim kiem nhi phan can day da sap xep",
        "ham COUNTIF dem theo dieu kien cho truoc",
      ],
    },
    code: {
      label: "Lập trình (Python & HTML)",
      prompts: [
        "print('Xin chao Thuan Quy!')",
        "for i in range(10): print(i)",
        "def tinh_tong(a, b): return a + b",
        "SELECT * FROM HocSinh WHERE Diem >= 8;",
        "<a href='index.html'>Trang chu</a>",
      ],
    },
  };

  let typingState = null;

  function startTyping(container, hooks) {
    typingState = {
      packKey: "thcs",
      promptIdx: 0,
      typedChars: 0,
      correctChars: 0,
      totalErrors: 0,
      startedAt: null,
      finishedCount: 0,
      timerId: null,
      elapsedSec: 0,
    };

    renderTypingUI(container, hooks);
  }

  function stopTypingTimer() {
    if (typingState && typingState.timerId) {
      clearInterval(typingState.timerId);
      typingState.timerId = null;
    }
  }

  function renderTypingUI(container, hooks) {
    const pack = TYPING_PACKS[typingState.packKey];
    const targetText = pack.prompts[typingState.promptIdx];
    const totalPrompts = pack.prompts.length;

    hooks.updateHud({
      scoreText: `${typingState.finishedCount}/${totalPrompts} câu`,
      streak: typingState.finishedCount,
      progressCurrent: typingState.promptIdx + 1,
      progressTotal: totalPrompts,
    });

    container.innerHTML = `
      <div class="tin-mini-wrap">
        <div class="tin-pack-bar">
          ${Object.entries(TYPING_PACKS)
            .map(
              ([k, p]) =>
                `<button type="button" class="tin-pack-btn ${typingState.packKey === k ? "active" : ""}" data-tpack="${k}">${p.label}</button>`
            )
            .join("")}
        </div>

        <div class="typing-stats-row">
          <div class="tstat-chip">⚡ Tốc độ: <strong id="ty-wpm">0</strong> WPM</div>
          <div class="tstat-chip">🎯 Chính xác: <strong id="ty-acc">100%</strong></div>
          <div class="tstat-chip">⏱️ Thời gian: <strong id="ty-time">0s</strong></div>
        </div>

        <div class="typing-display" id="ty-display"></div>

        <input
          type="text"
          id="ty-input"
          class="typing-input"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          placeholder="Gõ chính xác dòng chữ phía trên (không dấu hoặc đúng cú pháp)..."
        />

        <div class="typing-tip">
          💡 Mẹo đặt tay 10 ngón: Ngón trỏ trái đặt phím <strong>F</strong>, ngón trỏ phải đặt phím <strong>J</strong>. Gõ xong cả câu sẽ tự động chuyển câu tiếp theo!
        </div>
      </div>
    `;

    const displayEl = document.getElementById("ty-display");
    const inputEl = document.getElementById("ty-input");
    const wpmEl = document.getElementById("ty-wpm");
    const accEl = document.getElementById("ty-acc");
    const timeEl = document.getElementById("ty-time");

    function renderChars(val) {
      let html = "";
      for (let i = 0; i < targetText.length; i++) {
        const ch = targetText[i] === " " ? "&nbsp;" : escapeHtml(targetText[i]);
        if (i < val.length) {
          const ok = val[i] === targetText[i];
          html += `<span class="ty-ch ${ok ? "ty-ok" : "ty-err"}">${ch}</span>`;
        } else if (i === val.length) {
          html += `<span class="ty-ch ty-cur">${ch}</span>`;
        } else {
          html += `<span class="ty-ch">${ch}</span>`;
        }
      }
      displayEl.innerHTML = html;
    }

    function updateMetrics(currentInputVal) {
      if (!typingState.startedAt) return;
      const mins = Math.max((Date.now() - typingState.startedAt) / 60000, 1 / 60);
      let curOk = 0;
      for (let i = 0; i < currentInputVal.length; i++) {
        if (currentInputVal[i] === targetText[i]) curOk++;
      }
      const totalOk = typingState.correctChars + curOk;
      const totalAll = typingState.typedChars + currentInputVal.length;
      const wpm = Math.round(totalOk / 5 / mins);
      const acc = totalAll > 0 ? Math.round((totalOk / totalAll) * 100) : 100;
      wpmEl.textContent = String(wpm);
      accEl.textContent = `${acc}%`;
      timeEl.textContent = `${Math.floor((Date.now() - typingState.startedAt) / 1000)}s`;
    }

    renderChars("");
    setTimeout(() => inputEl.focus(), 60);

    container.querySelectorAll("[data-tpack]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        stopTypingTimer();
        typingState.packKey = btn.dataset.tpack;
        typingState.promptIdx = 0;
        typingState.typedChars = 0;
        typingState.correctChars = 0;
        typingState.startedAt = null;
        typingState.finishedCount = 0;
        renderTypingUI(container, hooks);
      });
    });

    inputEl.addEventListener("input", () => {
      const val = inputEl.value;
      if (!typingState.startedAt && val.length > 0) {
        typingState.startedAt = Date.now();
        stopTypingTimer();
        typingState.timerId = setInterval(() => updateMetrics(inputEl.value), 400);
      }

      renderChars(val);
      updateMetrics(val);

      if (val === targetText) {
        window.SoundFX.correct(typingState.finishedCount + 1);
        typingState.typedChars += targetText.length;
        typingState.correctChars += targetText.length;
        typingState.finishedCount += 1;

        if (typingState.promptIdx + 1 >= totalPrompts) {
          stopTypingTimer();
          const mins = Math.max((Date.now() - typingState.startedAt) / 60000, 1 / 60);
          const finalWpm = Math.round(typingState.correctChars / 5 / mins);
          const finalSec = Math.max(1, Math.round((Date.now() - typingState.startedAt) / 1000));
          hooks.onFinish({
            title: "Đấu Trường Gõ Phím 10 Ngón",
            score: finalWpm,
            scoreUnit: "WPM",
            correct: totalPrompts,
            total: totalPrompts,
            extraLabel: "Thời gian hoàn thành",
            extraValue: `${finalSec} giây`,
            headline: finalWpm >= 35 ? "Siêu Tốc Bàn Phím! ⌨️" : "Gõ Phím Rất Chính Xác! 🌟",
            sub: `Tốc độ trung bình ${finalWpm} từ/phút (${pack.label})!`,
            replay: () => startTyping(container, hooks),
          });
        } else {
          typingState.promptIdx += 1;
          renderTypingUI(container, hooks);
        }
      }
    });
  }

  /* -------------------- 2. BINARY LIGHTBULB SWITCHES (0 - 1) -------------------- */
  let binState = null;

  function generateBinaryRounds(bitCount) {
    const maxVal = (1 << bitCount) - 1;
    const picked = new Set();
    while (picked.size < 8) {
      const n = Math.floor(Math.random() * (maxVal - 2)) + 2;
      picked.add(n);
    }
    return Array.from(picked);
  }

  function startBinary(container, hooks) {
    binState = {
      bitCount: 5, // 5-bit (Tin 6: 16..1) or 8-bit (Tin 10: 128..1)
      rounds: generateBinaryRounds(5),
      roundIdx: 0,
      bits: new Array(5).fill(0),
      score: 0,
      streak: 0,
      maxStreak: 0,
      solved: false,
    };
    renderBinaryUI(container, hooks);
  }

  function renderBinaryUI(container, hooks) {
    const target = binState.rounds[binState.roundIdx];
    const total = binState.rounds.length;
    const weights = [];
    for (let i = binState.bitCount - 1; i >= 0; i--) {
      weights.push(1 << i);
    }

    const currentSum = weights.reduce((s, w, idx) => s + (binState.bits[idx] ? w : 0), 0);
    const binStr = binState.bits.join("");
    const activeTerms = weights.filter((_, idx) => binState.bits[idx]);
    const formulaText = activeTerms.length ? `${activeTerms.join(" + ")} = ${currentSum}` : "0";

    hooks.updateHud({
      scoreText: `${binState.score} đ`,
      streak: binState.streak,
      progressCurrent: binState.roundIdx + 1,
      progressTotal: total,
    });

    container.innerHTML = `
      <div class="tin-mini-wrap">
        <div class="tin-pack-bar">
          <button type="button" class="tin-pack-btn ${binState.bitCount === 5 ? "active" : ""}" data-bitmode="5">💡 5 Bit (Tin 6 • Từ 1 đến 31)</button>
          <button type="button" class="tin-pack-btn ${binState.bitCount === 6 ? "active" : ""}" data-bitmode="6">💡 6 Bit (Từ 1 đến 63)</button>
          <button type="button" class="tin-pack-btn ${binState.bitCount === 8 ? "active" : ""}" data-bitmode="8">🚀 8 Bit / 1 Byte (Tin 10 • Từ 1 đến 255)</button>
        </div>

        <div class="bin-target-banner">
          <div class="bin-target-label">🎯 Bật/tắt các công tắc bên dưới để tạo số thập phân:</div>
          <div class="bin-target-num">${target}</div>
        </div>

        <div class="bin-switches-grid" style="grid-template-columns: repeat(${binState.bitCount}, minmax(0, 1fr));">
          ${weights
            .map((w, idx) => {
              const on = binState.bits[idx] === 1;
              return `
                <button type="button" class="bin-switch-card ${on ? "on" : ""}" data-bit-idx="${idx}">
                  <span class="bin-weight">${w}</span>
                  <span class="bin-bulb">${on ? "💡" : "⚫"}</span>
                  <span class="bin-bit-val">${on ? "1" : "0"}</span>
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="bin-readout">
          <div>Mã nhị phân: <strong class="bin-code">${binStr}₂</strong></div>
          <div>Tổng hiện tại: <strong class="bin-sum ${currentSum === target ? "match" : ""}">${formulaText}</strong></div>
        </div>

        <div class="bin-actions">
          <button type="button" class="btn-outline" id="btn-bin-clear">🔄 Tắt hết (0)</button>
          <button type="button" class="btn-cta-3d" id="btn-bin-check" style="width:auto; min-width:220px;">
            ✅ Kiểm tra kết quả
          </button>
        </div>
        <div id="bin-feedback"></div>
      </div>
    `;

    container.querySelectorAll("[data-bitmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        const bc = Number(btn.dataset.bitmode);
        binState.bitCount = bc;
        binState.rounds = generateBinaryRounds(bc);
        binState.roundIdx = 0;
        binState.bits = new Array(bc).fill(0);
        binState.score = 0;
        binState.streak = 0;
        binState.solved = false;
        renderBinaryUI(container, hooks);
      });
    });

    container.querySelectorAll("[data-bit-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (binState.solved) return;
        const idx = Number(btn.dataset.bitIdx);
        binState.bits[idx] = binState.bits[idx] ? 0 : 1;
        window.SoundFX.click();
        renderBinaryUI(container, hooks);
      });
    });

    document.getElementById("btn-bin-clear").addEventListener("click", () => {
      if (binState.solved) return;
      window.SoundFX.click();
      binState.bits = new Array(binState.bitCount).fill(0);
      renderBinaryUI(container, hooks);
    });

    document.getElementById("btn-bin-check").addEventListener("click", () => {
      if (binState.solved) return;
      const fb = document.getElementById("bin-feedback");
      if (currentSum === target) {
        binState.solved = true;
        binState.score += 10;
        binState.streak += 1;
        if (binState.streak > binState.maxStreak) binState.maxStreak = binState.streak;
        window.SoundFX.correct(binState.streak);
        if (binState.streak >= 3) window.ConfettiFX.pop();

        const isLast = binState.roundIdx + 1 >= total;
        fb.innerHTML = `
          <div class="feedback-box correct">
            <div class="feedback-title">🎉 Chính xác tuyệt đối! ${target}₁₀ = ${binStr}₂ (+10 điểm)</div>
            <p class="feedback-explain">Phép cộng trọng số: ${formulaText}.</p>
          </div>
          <div class="next-row">
            <button type="button" class="btn-next" id="btn-bin-next">
              ${isLast ? "🏁 Xem tổng kết" : "Số tiếp theo →"}
            </button>
          </div>
        `;
        document.getElementById("btn-bin-next").addEventListener("click", () => {
          window.SoundFX.click();
          if (isLast) {
            hooks.onFinish({
              title: "Công Tắc Nhị Phân (0 – 1)",
              score: binState.score,
              scoreUnit: "đ",
              correct: total,
              total: total,
              extraLabel: "Chuỗi đúng liên tiếp",
              extraValue: `🔥 ${binState.maxStreak}`,
              headline: "Bậc Thầy Nhị Phân 0–1! 💡",
              sub: `Bạn đã giải mã thành công cả ${total} số hệ nhị phân (${binState.bitCount} bit)!`,
              replay: () => startBinary(container, hooks),
            });
          } else {
            binState.roundIdx += 1;
            binState.bits = new Array(binState.bitCount).fill(0);
            binState.solved = false;
            renderBinaryUI(container, hooks);
          }
        });
      } else {
        binState.streak = 0;
        window.SoundFX.wrong();
        const hint = currentSum < target ? `Đang thiếu ${target - currentSum}, hãy bật thêm công tắc!` : `Đang thừa ${currentSum - target}, hãy tắt bớt công tắc!`;
        fb.innerHTML = `
          <div class="feedback-box wrong">
            <div class="feedback-title">💡 Chưa khớp số ${target}!</div>
            <p class="feedback-explain">${hint}</p>
          </div>
        `;
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  return {
    startTyping,
    startBinary,
    stopAll() {
      stopTypingTimer();
    },
  };
})();
