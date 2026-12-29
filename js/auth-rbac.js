/* =========================================================
   AuthRBAC — Phân Cấp Tài Khoản (Admin / Giáo Viên / Học Sinh)
   - Admin   : Toàn quyền (Quản lý tài khoản, xóa dữ liệu, tạo game, xem điểm)
   - Teacher : Tạo & mở phòng game, quản lý bộ đề, chia sẻ QR, xem & xuất điểm
   - Student : Tham gia chơi mọi game, nhập PIN phòng thi, nộp điểm
   ========================================================= */

window.AuthRBAC = (function () {
  const SESSION_KEY = "gameontap_session_v1";
  const SALT = "gameontap_thaykhue_2026:";

  let currentUser = null;
  let toastFn = () => {};

  function sb() {
    return window.LiveClassroom ? window.LiveClassroom.getClient() : null;
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function sha256Hex(plain) {
    const data = new TextEncoder().encode(SALT + plain);
    const hashBuf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function loadSession() {
    try {
      const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (saved && saved.username && ["admin", "teacher", "student"].includes(saved.role)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return { username: null, full_name: "Học sinh", class_name: "", role: "student", isGuest: true };
  }

  function saveSession(user) {
    currentUser = user;
    try {
      if (user && !user.isGuest) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
    applyRoleUI();
  }

  function getRole() {
    return (currentUser && currentUser.role) || "student";
  }

  function isTeacherOrAdmin() {
    const r = getRole();
    return r === "teacher" || r === "admin";
  }

  function isAdmin() {
    return getRole() === "admin";
  }

  function applyRoleUI() {
    const role = getRole();
    document.body.setAttribute("data-role", role);

    const authPill = document.getElementById("btn-auth-account");
    const authIcon = document.getElementById("auth-pill-icon");
    const authLabel = document.getElementById("auth-pill-label");

    if (authPill && authIcon && authLabel) {
      authPill.classList.remove("role-badge-admin", "role-badge-teacher", "role-badge-student");
      if (!currentUser || currentUser.isGuest) {
        authIcon.textContent = "🔑";
        authLabel.textContent = "Đăng nhập";
        authPill.classList.add("role-badge-student");
      } else if (role === "admin") {
        authIcon.textContent = "👑";
        authLabel.textContent = `${currentUser.full_name.split(" ").slice(-2).join(" ")} (Admin)`;
        authPill.classList.add("role-badge-admin");
      } else if (role === "teacher") {
        authIcon.textContent = "👨‍🏫";
        authLabel.textContent = `${currentUser.full_name.split(" ").slice(-2).join(" ")} (GV)`;
        authPill.classList.add("role-badge-teacher");
      } else {
        authIcon.textContent = "🎓";
        authLabel.textContent = `${currentUser.full_name} (HS)`;
        authPill.classList.add("role-badge-student");
      }
    }

    // Pre-fill student name/class in Live Join inputs if logged in
    if (currentUser && !currentUser.isGuest) {
      const ljName = document.getElementById("lj-name");
      const ljClass = document.getElementById("lj-class");
      if (ljName && !ljName.value) ljName.value = currentUser.full_name;
      if (ljClass && !ljClass.value && currentUser.class_name) ljClass.value = currentUser.class_name;
    }
  }

  /* ==================== AUTH API (LOGIN / REGISTER / LOGOUT) ==================== */
  async function login(username, password) {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối được Supabase (kiểm tra Internet).");
    const u = username.trim().toLowerCase();
    const hash = await sha256Hex(password);

    const { data, error } = await client
      .from("app_users")
      .select("id, username, full_name, class_name, role, active, password_hash")
      .eq("username", u)
      .maybeSingle();

    if (error) throw error;
    if (!data || data.password_hash !== hash) {
      throw new Error("Tên đăng nhập hoặc mật khẩu không đúng!");
    }
    if (!data.active) {
      throw new Error("Tài khoản này đang bị khóa bởi Quản trị viên.");
    }

    saveSession({
      id: data.id,
      username: data.username,
      full_name: data.full_name,
      class_name: data.class_name || "",
      role: data.role,
      isGuest: false,
    });
    return currentUser;
  }

  async function registerStudent({ username, password, fullName, className }) {
    const client = sb();
    if (!client) throw new Error("Chưa kết nối được Supabase.");
    const u = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (u.length < 3) throw new Error("Tên đăng nhập phải từ 3 ký tự (chữ không dấu hoặc số).");
    if (password.length < 4) throw new Error("Mật khẩu phải từ 4 ký tự trở lên.");

    const hash = await sha256Hex(password);
    const { data, error } = await client
      .from("app_users")
      .insert({
        username: u,
        password_hash: hash,
        full_name: fullName.trim().slice(0, 70),
        class_name: (className || "").trim().slice(0, 20),
        role: "student", // Always student for self-registration
        active: true,
      })
      .select("id, username, full_name, class_name, role")
      .single();

    if (error) {
      if (String(error.message || "").includes("duplicate")) {
        throw new Error(`Tên đăng nhập "${u}" đã tồn tại. Hãy chọn tên khác!`);
      }
      throw error;
    }

    saveSession({ ...data, isGuest: false });
    return currentUser;
  }

  function logout() {
    saveSession({ username: null, full_name: "Học sinh", class_name: "", role: "student", isGuest: true });
    toastFn("👋 Đã đăng xuất — chuyển về chế độ Học sinh!");
  }

  /* ==================== ADMIN PANEL (FULL PERMISSIONS) ==================== */
  async function loadAdminUsers() {
    const client = sb();
    const listEl = document.getElementById("admin-users-list");
    if (!client || !listEl) return;
    listEl.innerHTML = `<p class="teacher-hint" style="text-align:center; padding:16px;">⏳ Đang tải danh sách tài khoản...</p>`;

    const { data, error } = await client
      .from("app_users")
      .select("id, username, full_name, class_name, role, active, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      listEl.innerHTML = `<p style="color:#dc2626; font-weight:700;">❌ Lỗi tải danh sách: ${esc(error.message)}</p>`;
      return;
    }

    const users = data || [];
    const roleLabel = { admin: "👑 Admin", teacher: "👨‍🏫 Giáo viên", student: "🎓 Học sinh" };

    listEl.innerHTML = `
      <table class="gb-table">
        <thead>
          <tr>
            <th>Tài khoản</th>
            <th>Họ và tên</th>
            <th>Lớp</th>
            <th>Phân quyền</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${users
            .map(
              (u) => `
            <tr>
              <td><strong>${esc(u.username)}</strong></td>
              <td>${esc(u.full_name)}</td>
              <td>${esc(u.class_name || "—")}</td>
              <td>
                ${
                  u.username === "admin"
                    ? `<span class="lt-chip blue">${roleLabel.admin}</span>`
                    : `<select class="teacher-select admin-role-sel" data-uid="${u.id}" style="padding:4px 8px; font-size:12.5px; width:130px;">
                        <option value="student" ${u.role === "student" ? "selected" : ""}>🎓 Học sinh</option>
                        <option value="teacher" ${u.role === "teacher" ? "selected" : ""}>👨‍🏫 Giáo viên</option>
                        <option value="admin" ${u.role === "admin" ? "selected" : ""}>👑 Admin</option>
                      </select>`
                }
              </td>
              <td>
                <span class="lt-chip ${u.active ? "blue" : "red"}">${u.active ? "Hoạt động" : "Đã khóa"}</span>
              </td>
              <td style="white-space:nowrap;">
                ${
                  u.username === "admin"
                    ? `<span style="font-size:12px; color:var(--text-soft);">Mặc định</span>`
                    : `<button type="button" class="btn-soft-primary" data-toggle-act="${u.id}" data-cur-act="${u.active}" style="padding:4px 8px; font-size:11.5px;">${u.active ? "Khóa" : "Mở"}</button>
                       <button type="button" class="custom-q-del" data-del-user="${u.id}" style="margin-left:4px;">Xóa</button>`
                }
              </td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `;

    listEl.querySelectorAll(".admin-role-sel").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const { error: uErr } = await client
          .from("app_users")
          .update({ role: sel.value })
          .eq("id", sel.dataset.uid);
        if (uErr) toastFn(`❌ ${uErr.message}`);
        else toastFn(`✅ Đã cập nhật quyền thành ${roleLabel[sel.value]}`);
      });
    });

    listEl.querySelectorAll("[data-toggle-act]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const nextActive = btn.dataset.curAct !== "true";
        await client.from("app_users").update({ active: nextActive }).eq("id", btn.dataset.toggleAct);
        toastFn(nextActive ? "✅ Đã mở khóa tài khoản" : "🔒 Đã khóa tài khoản");
        loadAdminUsers();
      });
    });

    listEl.querySelectorAll("[data-del-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await client.from("app_users").delete().eq("id", btn.dataset.delUser);
        toastFn("🗑️ Đã xóa tài khoản");
        loadAdminUsers();
      });
    });
  }

  async function loadAdminSystemStats() {
    const client = sb();
    const statsEl = document.getElementById("admin-sys-stats");
    if (!client || !statsEl) return;
    const [uRes, rRes, sRes] = await Promise.all([
      client.from("app_users").select("role", { count: "exact" }),
      client.from("live_rooms").select("code", { count: "exact", head: true }),
      client.from("class_scores").select("id", { count: "exact", head: true }),
    ]);
    statsEl.innerHTML = `
      <div class="result-stats" style="margin-bottom:14px;">
        <div class="result-stat-box">
          <div class="result-stat-val">${uRes.count ?? 0}</div>
          <div class="result-stat-label">Tổng tài khoản</div>
        </div>
        <div class="result-stat-box">
          <div class="result-stat-val">${rRes.count ?? 0}</div>
          <div class="result-stat-label">Phòng thi Live</div>
        </div>
        <div class="result-stat-box">
          <div class="result-stat-val">${sRes.count ?? 0}</div>
          <div class="result-stat-label">Lượt nộp điểm</div>
        </div>
      </div>
    `;
  }

  /* ==================== INIT & MODAL WIRING ==================== */
  function init(opts = {}) {
    toastFn = opts.showToast || (() => {});
    currentUser = loadSession();
    applyRoleUI();

    const authModal = document.getElementById("auth-modal");
    const adminModal = document.getElementById("admin-modal");
    const btnAuth = document.getElementById("btn-auth-account");
    const btnOpenAdmin = document.getElementById("btn-open-admin");
    const btnCloseAuth = document.getElementById("btn-close-auth");
    const btnCloseAdmin = document.getElementById("btn-close-admin");

    const authLoggedOut = document.getElementById("auth-logged-out-view");
    const authLoggedIn = document.getElementById("auth-logged-in-view");
    const authProfileInfo = document.getElementById("auth-profile-info");

    function openAuthModal() {
      if (!authModal) return;
      const loggedIn = currentUser && !currentUser.isGuest;
      authLoggedOut.classList.toggle("hidden", loggedIn);
      authLoggedIn.classList.toggle("hidden", !loggedIn);
      if (loggedIn && authProfileInfo) {
        const roleTxt =
          currentUser.role === "admin"
            ? "👑 Quản trị viên (Toàn quyền)"
            : currentUser.role === "teacher"
            ? "👨‍🏫 Giáo viên (Tạo game & quản lý đề)"
            : "🎓 Học sinh (Tham gia chơi & thi)";
        authProfileInfo.innerHTML = `
          <div style="font-size:18px; font-weight:900; color:#0f172a;">${esc(currentUser.full_name)}</div>
          <div style="font-size:13.5px; color:var(--text-muted); font-weight:700; margin-top:4px;">
            Tài khoản: <strong>@${esc(currentUser.username)}</strong> ${currentUser.class_name ? `• Lớp: <strong>${esc(currentUser.class_name)}</strong>` : ""}
          </div>
          <div class="share-bank-pill" style="margin-top:10px; display:inline-block;">${roleTxt}</div>
        `;
      }
      authModal.classList.remove("hidden");
    }

    if (btnAuth) btnAuth.addEventListener("click", () => { window.SoundFX.click(); openAuthModal(); });
    if (btnCloseAuth) btnCloseAuth.addEventListener("click", () => authModal.classList.add("hidden"));
    if (authModal) {
      authModal.addEventListener("click", (e) => {
        if (e.target === authModal) authModal.classList.add("hidden");
      });
    }

    // Switch Login / Register tabs
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        const t = btn.dataset.authTab;
        document.querySelectorAll("[data-auth-tab]").forEach((b) =>
          b.classList.toggle("active", b.dataset.authTab === t)
        );
        document.getElementById("auth-login-form").classList.toggle("hidden", t !== "login");
        document.getElementById("auth-register-form").classList.toggle("hidden", t !== "register");
      });
    });

    // Login submit
    const loginForm = document.getElementById("auth-login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const u = document.getElementById("auth-login-user").value;
        const p = document.getElementById("auth-login-pass").value;
        const btn = document.getElementById("btn-auth-login-submit");
        btn.disabled = true;
        btn.textContent = "⏳ Đang kiểm tra...";
        try {
          const user = await login(u, p);
          window.SoundFX.correct(2);
          authModal.classList.add("hidden");
          loginForm.reset();
          toastFn(`✅ Đăng nhập thành công: ${user.full_name}!`);
        } catch (err) {
          window.SoundFX.wrong();
          toastFn(`❌ ${err.message}`);
        } finally {
          btn.disabled = false;
          btn.textContent = "🔑 Đăng nhập ngay";
        }
      });
    }

    // Student self-registration submit
    const regForm = document.getElementById("auth-register-form");
    if (regForm) {
      regForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btn-auth-reg-submit");
        btn.disabled = true;
        btn.textContent = "⏳ Đang tạo tài khoản...";
        try {
          const user = await registerStudent({
            username: document.getElementById("auth-reg-user").value,
            password: document.getElementById("auth-reg-pass").value,
            fullName: document.getElementById("auth-reg-name").value,
            className: document.getElementById("auth-reg-class").value,
          });
          window.SoundFX.correct(2);
          authModal.classList.add("hidden");
          regForm.reset();
          toastFn(`🎉 Chào mừng học sinh ${user.full_name}!`);
        } catch (err) {
          window.SoundFX.wrong();
          toastFn(`❌ ${err.message}`);
        } finally {
          btn.disabled = false;
          btn.textContent = "🎓 Đăng ký tài khoản Học sinh";
        }
      });
    }

    // Logout
    const btnLogout = document.getElementById("btn-auth-logout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        window.SoundFX.click();
        logout();
        authModal.classList.add("hidden");
      });
    }

    // Admin Modal
    if (btnOpenAdmin && adminModal) {
      btnOpenAdmin.addEventListener("click", () => {
        if (!isAdmin()) {
          toastFn("🔒 Chỉ tài khoản Admin mới có quyền truy cập!");
          return;
        }
        window.SoundFX.click();
        adminModal.classList.remove("hidden");
        loadAdminUsers();
        loadAdminSystemStats();
      });
    }
    if (btnCloseAdmin && adminModal) {
      btnCloseAdmin.addEventListener("click", () => adminModal.classList.add("hidden"));
    }
    if (adminModal) {
      adminModal.addEventListener("click", (e) => {
        if (e.target === adminModal) adminModal.classList.add("hidden");
      });
    }

    // Admin create new user (Admin / Teacher / Student)
    const adminCreateForm = document.getElementById("admin-create-user-form");
    if (adminCreateForm) {
      adminCreateForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!isAdmin()) return;
        const client = sb();
        const u = document.getElementById("adm-new-user").value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
        const p = document.getElementById("adm-new-pass").value;
        const name = document.getElementById("adm-new-name").value.trim();
        const cls = document.getElementById("adm-new-class").value.trim();
        const role = document.getElementById("adm-new-role").value;
        try {
          const hash = await sha256Hex(p);
          const { error } = await client.from("app_users").insert({
            username: u,
            password_hash: hash,
            full_name: name,
            class_name: cls,
            role,
            active: true,
          });
          if (error) throw error;
          window.SoundFX.correct(2);
          adminCreateForm.reset();
          toastFn(`✅ Đã tạo tài khoản @${u} (${role})!`);
          loadAdminUsers();
          loadAdminSystemStats();
        } catch (err) {
          toastFn(`❌ Lỗi tạo tài khoản: ${err.message}`);
        }
      });
    }

    // Admin cleanup buttons
    const btnClearRooms = document.getElementById("btn-admin-clear-rooms");
    if (btnClearRooms) {
      btnClearRooms.addEventListener("click", async () => {
        if (!isAdmin()) return;
        const client = sb();
        await client.from("live_rooms").delete().neq("code", "00000000");
        toastFn("🧹 Đã dọn toàn bộ phòng thi Live cũ!");
        loadAdminSystemStats();
      });
    }

    const btnClearScores = document.getElementById("btn-admin-clear-scores");
    if (btnClearScores) {
      btnClearScores.addEventListener("click", async () => {
        if (!isAdmin()) return;
        const client = sb();
        await client.from("class_scores").delete().neq("student_name", "__none__");
        toastFn("🧹 Đã xóa toàn bộ bảng điểm kiểm thử!");
        loadAdminSystemStats();
      });
    }
  }

  return {
    init,
    getUser: () => currentUser,
    getRole,
    isAdmin,
    isTeacherOrAdmin,
    applyRoleUI,
  };
})();
