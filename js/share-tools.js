/* =========================================================
   ShareTools — Tạo Link & Mã QR Chia Sẻ Bộ Đề + Mọi Trò Chơi
   Hoạt động 100% không cần backend (GitHub Pages / Netlify / Local)
   ========================================================= */

window.ShareTools = (function () {
  const PUBLIC_BASE_URL = "https://lengockhue.github.io/GameOnTap/";

  function getBaseUrl() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      if (
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "localhost"
      ) {
        // Khi thầy đang mở ở localhost, ưu tiên dùng link công khai GitHub Pages để học sinh quét QR vào được ngay!
        return PUBLIC_BASE_URL;
      }
      return `${window.location.origin}${window.location.pathname}`;
    }
    return PUBLIC_BASE_URL;
  }

  function bytesToBase64Url(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBytes(str) {
    let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deflateString(str) {
    const raw = new TextEncoder().encode(str);
    if (typeof CompressionStream === "undefined") {
      return { prefix: "s", data: bytesToBase64Url(raw) };
    }
    const cs = new CompressionStream("deflate-raw");
    const writer = cs.writable.getWriter();
    writer.write(raw);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    const compressed = new Uint8Array(buf);
    if (compressed.length < raw.length) {
      return { prefix: "sz", data: bytesToBase64Url(compressed) };
    }
    return { prefix: "s", data: bytesToBase64Url(raw) };
  }

  async function inflateString(prefix, b64url) {
    const bytes = base64UrlToBytes(b64url);
    if (prefix === "sz" && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new TextDecoder().decode(new Uint8Array(buf));
    }
    return new TextDecoder().decode(bytes);
  }

  /**
   * Build compact shareable URL
   * @param {Object} opts
   *  - targetType: "home" | "arcade" | "intro" | "name-wheel"
   *  - targetId: mode or gameId
   *  - teacherCfg: { globalBank, globalLesson, questionCount, perGame, customQuestions }
   */
  async function createShareUrl({ targetType = "home", targetId = "", teacherCfg }) {
    const payload = { v: 1 };
    if (targetType && targetType !== "home") {
      payload.t = targetType;
      payload.id = targetId;
    }
    if (teacherCfg) {
      if (teacherCfg.globalBank && teacherCfg.globalBank !== "all") {
        payload.b = teacherCfg.globalBank;
      }
      if (teacherCfg.globalLesson && teacherCfg.globalLesson !== "all") {
        payload.l = teacherCfg.globalLesson;
      }
      if (teacherCfg.questionCount && Number(teacherCfg.questionCount) > 0) {
        payload.n = Number(teacherCfg.questionCount);
      }
      const cleanPer = {};
      Object.entries(teacherCfg.perGame || {}).forEach(([k, v]) => {
        if (v && v !== "default") cleanPer[k] = v;
      });
      if (Object.keys(cleanPer).length > 0) {
        payload.p = cleanPer;
      }
      const usesCustom =
        teacherCfg.globalBank === "custom" ||
        Object.values(cleanPer).includes("custom");
      if (usesCustom && Array.isArray(teacherCfg.customQuestions) && teacherCfg.customQuestions.length > 0) {
        // Compact tuple format: [question, [A,B,C,D], answerIdx, explain]
        payload.c = teacherCfg.customQuestions.map((q) => [
          q.question,
          q.options,
          q.answer,
          q.explain || "",
        ]);
      }
    }

    const base = getBaseUrl();
    const keys = Object.keys(payload);
    if (keys.length === 1 && keys[0] === "v") {
      return base;
    }

    const encoded = await deflateString(JSON.stringify(payload));
    return `${base}#${encoded.prefix}=${encoded.data}`;
  }

  async function parseIncomingHash() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#(sz|s)=([A-Za-z0-9\-_]+)$/);
    if (!match) return null;
    try {
      const jsonStr = await inflateString(match[1], match[2]);
      const data = JSON.parse(jsonStr);
      if (!data || typeof data !== "object") return null;

      const customQuestions = Array.isArray(data.c)
        ? data.c.map((t) => ({
            question: t[0],
            options: t[1],
            answer: Number(t[2] || 0),
            explain: t[3] || "Câu hỏi từ bộ đề của Thầy Lê Ngọc Khuê.",
          }))
        : null;

      return {
        targetType: data.t || "home",
        targetId: data.id || "",
        globalBank: data.b || null,
        globalLesson: data.l || null,
        questionCount: data.n ? Number(data.n) : null,
        perGame: data.p || null,
        customQuestions,
      };
    } catch {
      return null;
    }
  }

  function getQrImageUrl(url, size = 300) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&ecc=L&data=${encodeURIComponent(
      url
    )}`;
  }

  function getFallbackQrImageUrl(url, size = 300) {
    return `https://quickchart.io/qr?size=${size}&margin=2&ecLevel=L&text=${encodeURIComponent(
      url
    )}`;
  }

  return {
    createShareUrl,
    parseIncomingHash,
    getQrImageUrl,
    getFallbackQrImageUrl,
    PUBLIC_BASE_URL,
  };
})();
