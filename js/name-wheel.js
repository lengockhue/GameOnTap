/* =========================================================
   NameWheel — Vòng Quay May Mắn Gọi Tên Học Sinh
   ========================================================= */

window.NameWheel = (function () {
  const STORAGE_KEY = "gameontap_namewheel_classes_v1";

  const GRADES = [
    { id: "6", label: "Khối 6", classes: ["6.1", "6.2", "6.3"] },
    { id: "7", label: "Khối 7", classes: ["7.1", "7.2", "7.3"] },
    { id: "8", label: "Khối 8", classes: ["8.1", "8.2", "8.3"] },
    { id: "9", label: "Khối 9", classes: ["9.1", "9.2", "9.3"] },
  ];

  const SAMPLE_STUDENTS = [
    "Đỗ Thị Ái Ái",
    "Phạm Quốc An",
    "Phạm Hồ Quế Chi",
    "Nguyễn Thị Mỹ Dung",
    "Đỗ Thành Đạt",
    "Nguyễn Thành Đạt",
    "Lê Võ Gia Định",
    "Lê Khả Hân",
    "Lê Quốc Hiệp",
    "Nguyễn Quang Hiếu",
    "Nguyễn Thanh Hoàng",
    "Mai Quốc Huy",
    "Lê Tuấn Khang",
    "Nguyễn Thị Thúy Kiều",
    "Đỗ Thị Trà My",
    "Phạm Thị Diễm My",
    "Lê Hoàng Nghĩa",
    "Nguyễn Ngọc Nhật",
    "Lê Tấn Phát",
    "Trần Thiên Phúc",
    "Phạm Nhã Quyên",
    "Lê Thiện Tài",
    "Võ Tú Tài",
    "Phạm Thị Ngọc Thảo",
    "Lê Phương Thảo",
    "Võ Hoàng Thịnh",
    "Nguyễn Anh Thư",
    "Nguyễn Minh Tiến",
    "Trần Ngọc Bảo Trân",
    "Trần Nguyễn Nhã Uyên",
  ];

  const COLORS = [
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#10b981",
    "#06b6d4",
    "#3b82f6",
    "#6366f1",
    "#a855f7",
    "#ec4899",
    "#14b8a6",
  ];

  let activeGrade = "6";
  let activeClass = "6.1";
  let names = [];
  let angle = 0; // radians
  let spinning = false;
  let lastTickSlice = -1;
  let initialized = false;
  let onHomeCallback = null;
  let toastFn = null;

  const els = {};

  function loadAllSaved() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveClassList(cls, list) {
    const all = loadAllSaved();
    all[cls] = list;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore
    }
  }

  function getSavedOrSample(cls) {
    const all = loadAllSaved();
    if (Array.isArray(all[cls]) && all[cls].length > 0) {
      return [...all[cls]];
    }
    return [...SAMPLE_STUDENTS];
  }

  function parseNames(text) {
    return text
      .split(/\r?\n/)
      .map((line) => line.split(/[,\t;]/)[0].replace(/^["']|["']$/g, "").trim())
      .filter((line) => line.length > 0);
  }

  function syncTextareaFromNames() {
    els.textarea.value = names.join("\n");
    els.count.textContent = String(names.length);
    drawWheel();
  }

  function renderGradeAndClassPills() {
    els.gradePills.innerHTML = GRADES.map(
      (g) =>
        `<button type="button" class="nw-pill ${activeGrade === g.id ? "active-grade" : ""}" data-nw-grade="${g.id}">${g.label}</button>`
    ).join("");

    const gradeObj = GRADES.find((g) => g.id === activeGrade) || GRADES[0];
    els.classPills.innerHTML = gradeObj.classes
      .map(
        (c) =>
          `<button type="button" class="nw-pill ${activeClass === c ? "active-class" : ""}" data-nw-class="${c}">Lớp ${c}</button>`
      )
      .join("");

    els.saveClassLabel.textContent = `lớp ${activeClass}`;

    els.gradePills.querySelectorAll("[data-nw-grade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (spinning) return;
        window.SoundFX.click();
        activeGrade = btn.dataset.nwGrade;
        const gObj = GRADES.find((g) => g.id === activeGrade);
        activeClass = gObj.classes[0];
        loadActiveClass();
      });
    });

    els.classPills.querySelectorAll("[data-nw-class]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (spinning) return;
        window.SoundFX.click();
        activeClass = btn.dataset.nwClass;
        loadActiveClass();
      });
    });
  }

  function loadActiveClass() {
    names = getSavedOrSample(activeClass);
    els.winnerBanner.classList.add("hidden");
    renderGradeAndClassPills();
    syncTextareaFromNames();
  }

  function drawWheel() {
    const canvas = els.canvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(cx, cy) - 10;

    ctx.clearRect(0, 0, w, h);

    if (names.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#475569";
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 18px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Chưa có tên học sinh!", cx, cy);
      return;
    }

    const slice = (Math.PI * 2) / names.length;
    const fontSize = names.length > 35 ? 10.5 : names.length > 22 ? 12 : names.length > 12 ? 14 : 16;
    const maxChars = names.length > 32 ? 15 : 20;

    for (let i = 0; i < names.length; i++) {
      const start = angle + i * slice;
      const end = start + slice;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Draw student name along slice radius
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${fontSize}px Nunito, sans-serif`;
      let label = names[i];
      if (label.length > maxChars) label = label.slice(0, maxChars - 1) + "…";
      ctx.fillText(label, radius - 12, 0);
      ctx.restore();
    }

    // Outer white ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#facc15";
    ctx.stroke();
  }

  function getWinnerIndex(currentAngle) {
    const n = names.length;
    if (n === 0) return -1;
    const slice = (Math.PI * 2) / n;
    // Top pointer is at -Math.PI / 2 (or 3*PI/2)
    const pointerAngle = (Math.PI * 3) / 2;
    let rel = (pointerAngle - (currentAngle % (Math.PI * 2))) % (Math.PI * 2);
    if (rel < 0) rel += Math.PI * 2;
    return Math.floor(rel / slice) % n;
  }

  function spin() {
    if (spinning) return;
    if (names.length === 0) {
      if (toastFn) toastFn("Danh sách đang trống — hãy nhấn 'Tải lại' hoặc thêm tên học sinh!");
      return;
    }

    spinning = true;
    els.spinBtn.disabled = true;
    els.winnerBanner.classList.add("hidden");
    lastTickSlice = -1;

    const startAngle = angle;
    const extraSpins = (5 + Math.random() * 4) * Math.PI * 2;
    const targetAngle = startAngle + extraSpins + Math.random() * Math.PI * 2;
    const duration = 4200;
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Smooth cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);
      angle = startAngle + (targetAngle - startAngle) * ease;

      const curSlice = getWinnerIndex(angle);
      if (curSlice !== lastTickSlice && t < 0.98) {
        lastTickSlice = curSlice;
        window.SoundFX.click();
      }

      drawWheel();

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        spinning = false;
        els.spinBtn.disabled = false;
        const winIdx = getWinnerIndex(angle);
        const winner = names[winIdx];

        if (winner) {
          els.winnerName.textContent = winner;
          els.winnerBanner.classList.remove("hidden");
          window.SoundFX.victory();
          window.ConfettiFX.celebrate();

          if (els.autoRemove.checked) {
            names.splice(winIdx, 1);
            syncTextareaFromNames();
          }
        }
      }
    }

    requestAnimationFrame(frame);
  }

  function init(opts = {}) {
    if (initialized) return;
    initialized = true;
    onHomeCallback = opts.onHome || null;
    toastFn = opts.showToast || null;

    els.canvas = document.getElementById("nw-canvas");
    els.gradePills = document.getElementById("nw-grade-pills");
    els.classPills = document.getElementById("nw-class-pills");
    els.textarea = document.getElementById("nw-textarea");
    els.count = document.getElementById("nw-count");
    els.spinBtn = document.getElementById("nw-spin-btn");
    els.winnerBanner = document.getElementById("nw-winner-banner");
    els.winnerName = document.getElementById("nw-winner-name");
    els.saveClassLabel = document.getElementById("nw-save-class-label");
    els.autoRemove = document.getElementById("nw-auto-remove");
    els.fileInput = document.getElementById("nw-file-input");

    els.spinBtn.addEventListener("click", spin);

    els.textarea.addEventListener("input", () => {
      names = parseNames(els.textarea.value);
      els.count.textContent = String(names.length);
      drawWheel();
    });

    document.getElementById("nw-btn-save").addEventListener("click", () => {
      window.SoundFX.click();
      names = parseNames(els.textarea.value);
      saveClassList(activeClass, names);
      syncTextareaFromNames();
      if (toastFn) toastFn(`💾 Đã lưu danh sách Lớp ${activeClass} (${names.length} HS)!`);
    });

    document.getElementById("nw-btn-reload").addEventListener("click", () => {
      if (spinning) return;
      window.SoundFX.click();
      loadActiveClass();
      if (toastFn) toastFn(`🔄 Đã tải lại đầy đủ danh sách Lớp ${activeClass}!`);
    });

    document.getElementById("nw-btn-restore").addEventListener("click", () => {
      if (spinning) return;
      window.SoundFX.click();
      names = [...SAMPLE_STUDENTS];
      saveClassList(activeClass, names);
      syncTextareaFromNames();
      if (toastFn) toastFn("🗑️ Đã khôi phục danh sách mẫu!");
    });

    els.fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseNames(String(reader.result || ""));
        if (parsed.length > 0) {
          names = parsed;
          syncTextareaFromNames();
          if (toastFn) toastFn(`📄 Đã nhập ${names.length} học sinh từ tệp ${file.name}!`);
        } else if (toastFn) {
          toastFn("Không tìm thấy tên học sinh trong tệp này!");
        }
      };
      reader.readAsText(file, "UTF-8");
      e.target.value = "";
    });

    document.getElementById("nw-btn-guide").addEventListener("click", () => {
      window.SoundFX.click();
      if (toastFn) {
        toastFn("📖 Mẹo: Copy cột tên học sinh từ Excel rồi dán (Ctrl+V) vào khung bên phải, bấm Lưu lớp rồi QUAY NGAY!");
      }
    });

    document.getElementById("nw-btn-sound").addEventListener("click", (e) => {
      const isOn = window.SoundFX.toggle();
      e.currentTarget.textContent = isOn ? "🔊" : "🔇";
    });

    document.getElementById("nw-btn-home").addEventListener("click", () => {
      window.SoundFX.click();
      if (onHomeCallback) onHomeCallback();
    });

    loadActiveClass();
  }

  return {
    open(gradeId) {
      init(window._nwOpts || {});
      if (gradeId && GRADES.some((g) => g.id === String(gradeId))) {
        activeGrade = String(gradeId);
        const gObj = GRADES.find((g) => g.id === activeGrade);
        activeClass = gObj.classes[0];
      }
      loadActiveClass();
    },
    configure(opts) {
      window._nwOpts = opts;
    },
  };
})();
