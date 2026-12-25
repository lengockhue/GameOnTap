/* =========================================================
   TeacherTools — AI Random Question Generator &
   Native Offline Excel (.xlsx/.csv) + Word (.docx/.doc/.txt) Parser
   ========================================================= */

window.TeacherTools = (function () {
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ==================== PROCEDURAL AI QUESTION GENERATORS ==================== */
  function generateProceduralQuestion(bankId, index) {
    const type = bankId.startsWith("tin")
      ? ["bin", "byte", "excel_sum", "excel_avg"][index % 4]
      : bankId === "toan9"
      ? ["sqrt", "linear", "vieta"][index % 3]
      : ["bin", "sqrt", "excel_sum", "byte"][index % 4];

    if (type === "bin") {
      const dec = randInt(5, 29);
      const bin = dec.toString(2);
      const wrongs = new Set();
      while (wrongs.size < 3) {
        const w = dec + randInt(-4, 5);
        if (w > 0 && w !== dec) wrongs.add(String(w));
      }
      const opts = shuffle([String(dec), ...wrongs]);
      return {
        question: `Số nhị phân ${bin}₂ khi đổi sang hệ thập phân có giá trị bằng bao nhiêu?`,
        options: opts,
        answer: opts.indexOf(String(dec)),
        explain: `Đổi ${bin}₂ sang thập phân: kết quả bằng ${dec}.`,
      };
    }

    if (type === "byte") {
      const bytes = randInt(2, 12);
      const bits = bytes * 8;
      const opts = shuffle([`${bits} bit`, `${bytes * 4} bit`, `${bytes * 10} bit`, `${bits + 8} bit`]);
      return {
        question: `Theo đơn vị đo thông tin trong Tin học, ${bytes} Byte bằng bao nhiêu Bit?`,
        options: opts,
        answer: opts.indexOf(`${bits} bit`),
        explain: `Vì 1 Byte = 8 bit nên ${bytes} Byte = ${bytes} × 8 = ${bits} bit.`,
      };
    }

    if (type === "excel_sum") {
      const a = randInt(3, 15);
      const b = randInt(4, 18);
      const c = randInt(2, 12);
      const sum = a + b + c;
      const opts = shuffle([String(sum), String(sum + 2), String(sum - 3), String(a * b)]);
      return {
        question: `Trong bảng tính Excel, công thức =SUM(${a}, ${b}, ${c}) trả về kết quả là:`,
        options: opts,
        answer: opts.indexOf(String(sum)),
        explain: `Hàm SUM tính tổng các số: ${a} + ${b} + ${c} = ${sum}.`,
      };
    }

    if (type === "excel_avg") {
      const avg = randInt(5, 14);
      const d = randInt(1, 3);
      const a = avg - d;
      const b = avg;
      const c = avg + d;
      const opts = shuffle([String(avg), String(avg + 1), String(avg - 1), String(a + b + c)]);
      return {
        question: `Trong Excel, hàm =AVERAGE(${a}, ${b}, ${c}) cho kết quả bằng:`,
        options: opts,
        answer: opts.indexOf(String(avg)),
        explain: `Hàm AVERAGE tính trung bình cộng: (${a} + ${b} + ${c}) / 3 = ${avg}.`,
      };
    }

    if (type === "sqrt") {
      const r = randInt(4, 15);
      const sq = r * r;
      const opts = shuffle([String(r), String(-r), String(r + 1), String(r * 2)]);
      return {
        question: `Căn bậc hai số học của ${sq} là:`,
        options: opts,
        answer: opts.indexOf(String(r)),
        explain: `Vì ${r} > 0 và ${r}² = ${sq} nên √${sq} = ${r}.`,
      };
    }

    if (type === "linear") {
      const a = randInt(2, 6) * (Math.random() > 0.5 ? 1 : -1);
      const b = randInt(1, 9);
      const opts = shuffle([String(a), String(b), String(-a), String(a + b)]);
      return {
        question: `Hệ số góc của đường thẳng y = ${a}x + ${b} là:`,
        options: opts,
        answer: opts.indexOf(String(a)),
        explain: `Đường thẳng y = ax + b có hệ số góc là a = ${a}.`,
      };
    }

    // vieta
    const r1 = randInt(1, 6);
    const r2 = randInt(2, 7);
    const s = r1 + r2;
    const p = r1 * r2;
    const opts = shuffle([String(s), String(-s), String(p), String(-p)]);
    return {
      question: `Theo hệ thức Vi-ét, phương trình x² - ${s}x + ${p} = 0 có tổng hai nghiệm x₁ + x₂ bằng:`,
      options: opts,
      answer: opts.indexOf(String(s)),
      explain: `Tổng hai nghiệm x₁ + x₂ = -b/a = ${s}.`,
    };
  }

  function generateAIQuestions(bankId, count, topicKeyword = "") {
    const games = window.GAMES_DATA || [];
    let pool = [];

    if (bankId && bankId !== "all" && bankId !== "custom") {
      const g = games.find((x) => x.id === bankId);
      if (g) {
        pool = g.items.filter((it) => it.type === "mcq");
      }
    } else {
      games.forEach((g) => {
        if (g.isInformaticsHub) return; // avoid duplicates with tin1..tin12
        g.items.forEach((it) => {
          if (it.type === "mcq") pool.push(it);
        });
      });
    }

    const kw = topicKeyword.trim().toLowerCase();
    let selected = [];

    if (kw) {
      const matched = pool.filter(
        (q) =>
          q.question.toLowerCase().includes(kw) ||
          (q.explain || "").toLowerCase().includes(kw) ||
          (q.options || []).some((o) => o.toLowerCase().includes(kw))
      );
      const others = pool.filter((q) => !matched.includes(q));
      selected = [...shuffle(matched), ...shuffle(others)].slice(0, count);
    } else {
      selected = shuffle(pool).slice(0, count);
    }

    // Clone cleanly
    const result = selected.map((q) => ({
      question: q.question,
      options: [...q.options],
      answer: q.answer,
      explain: q.explain || "Câu hỏi được AI tuyển chọn ngẫu nhiên.",
    }));

    // If requested count > pool size, supplement with fresh procedural questions
    let genIdx = 0;
    while (result.length < count) {
      result.push(generateProceduralQuestion(bankId || "all", genIdx++));
    }

    return result;
  }

  /* ==================== TEMPLATE DOWNLOADS ==================== */
  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadExcelTemplate() {
    // UTF-8 BOM so Microsoft Excel displays Vietnamese perfectly
    const csv =
      "\uFEFF" +
      [
        "CauHoi,DapAnA,DapAnB,DapAnC,DapAnD,DapAnDung,GiaiThich",
        '"1 Byte bằng bao nhiêu Bit?","4 bit","8 bit","16 bit","32 bit","B","Theo quy ước Tin học: 1 Byte = 8 bit."',
        '"Trong Excel, mọi công thức đều bắt đầu bằng dấu nào?","Dấu +","Dấu -","Dấu =","Dấu *","C","Mọi công thức trong bảng tính Excel bắt đầu bằng dấu bằng (=)."',
        '"Thẻ HTML nào dùng để tạo siêu liên kết?","<link>","<a>","<img>","<p>","B","Thẻ <a> dùng để tạo liên kết (anchor)."',
      ].join("\r\n");

    triggerDownload("Mau_Cau_Hoi_GameOnTap.csv", csv, "text/csv;charset=utf-8;");
  }

  function downloadWordTemplate() {
    const docHtml = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8"><title>Mẫu Câu Hỏi Word</title></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6;">
<p><strong>HƯỚNG DẪN:</strong> Giữ nguyên cấu trúc Câu 1:, A., B., C., D., Đáp án:, Giải thích:. Sau khi soạn xong có thể lưu dưới dạng .docx hoặc .txt rồi đính kèm lên GameOnTap.</p>
<p>Câu 1: Bộ phận nào của máy tính dùng để hiển thị hình ảnh và chữ viết?<br/>
A. Màn hình<br/>
B. Bàn phím<br/>
C. Chuột máy tính<br/>
D. Loa<br/>
Đáp án: A<br/>
Giải thích: Màn hình là thiết bị ra giúp hiển thị hình ảnh và văn bản.</p>

<p>Câu 2: Trong Python, từ khóa nào dùng để định nghĩa một hàm mới?<br/>
A. function<br/>
B. def<br/>
C. var<br/>
D. class<br/>
Đáp án: B<br/>
Giải thích: Python sử dụng từ khóa def để khai báo hàm.</p>
</body></html>`;

    triggerDownload("Mau_Cau_Hoi_GameOnTap.doc", docHtml, "application/msword;charset=utf-8;");
  }

  /* ==================== NATIVE BROWSER ZIP EXTRACTOR (FOR .DOCX & .XLSX) ==================== */
  async function inflateRaw(uint8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Trình duyệt không hỗ trợ giải nén trực tiếp. Hãy lưu tệp dưới dạng .CSV hoặc .TXT!");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(uint8);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  async function extractZipFiles(arrayBuffer, wantedNames) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const dec = new TextDecoder("utf-8");
    const result = {};

    // Locate End of Central Directory (EOCD)
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) throw new Error("Tệp ZIP/Office không hợp lệ.");

    const cdCount = view.getUint16(eocdOffset + 10, true);
    let offset = view.getUint32(eocdOffset + 16, true);

    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const compression = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localHeaderOffset = view.getUint32(offset + 42, true);
      const fileName = dec.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));

      if (wantedNames.some((w) => fileName === w || fileName.endsWith(w))) {
        const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const compSlice = bytes.subarray(dataStart, dataStart + compSize);

        let rawBytes;
        if (compression === 0) rawBytes = compSlice;
        else if (compression === 8) rawBytes = await inflateRaw(compSlice);
        else continue;

        result[fileName] = dec.decode(rawBytes);
      }

      offset += 46 + nameLen + extraLen + commentLen;
    }

    return result;
  }

  /* ==================== CSV / EXCEL / WORD PARSERS ==================== */
  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === "," || ch === ";" || ch === "\t") {
          row.push(field.trim());
          field = "";
        } else if (ch === "\n") {
          row.push(field.trim());
          if (row.some((c) => c.length > 0)) rows.push(row);
          row = [];
          field = "";
        } else if (ch !== "\r") {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
    return rows;
  }

  function answerToIndex(val) {
    const v = String(val || "").trim().toUpperCase();
    if (v.startsWith("A") || v === "1") return 0;
    if (v.startsWith("B") || v === "2") return 1;
    if (v.startsWith("C") || v === "3") return 2;
    if (v.startsWith("D") || v === "4") return 3;
    return 0;
  }

  function rowsToQuestions(rows) {
    const out = [];
    rows.forEach((cols, idx) => {
      if (cols.length < 6) return;
      const first = cols[0].replace(/^\uFEFF/, "").toLowerCase();
      if (idx === 0 && (first.includes("cauhoi") || first.includes("câu hỏi") || first === "question")) {
        return; // skip header row
      }
      const question = cols[0].replace(/^\uFEFF/, "").trim();
      const options = [cols[1], cols[2], cols[3], cols[4]].map((s) => String(s || "").trim());
      if (!question || options.some((o) => !o)) return;
      out.push({
        question,
        options,
        answer: answerToIndex(cols[5]),
        explain: (cols[6] || "Câu hỏi nhập từ tệp Excel của giáo viên.").trim(),
      });
    });
    return out;
  }

  function parseQuizPlainText(rawText) {
    // Strip HTML tags if it's an HTML-based .doc template
    let text = rawText;
    if (/<html|<body|<p/i.test(rawText)) {
      const tmp = document.createElement("div");
      tmp.innerHTML = rawText
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<\/div>/gi, "\n");
      text = tmp.textContent || tmp.innerText || "";
    }

    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const questions = [];
    let cur = null;

    const pushCurrent = () => {
      if (cur && cur.question && cur.options.length === 4) {
        questions.push({
          question: cur.question,
          options: cur.options,
          answer: cur.answer >= 0 ? cur.answer : 0,
          explain: cur.explain || "Câu hỏi nhập từ tệp Word của giáo viên.",
        });
      }
    };

    for (const line of lines) {
      const qMatch = line.match(/^(?:Câu|Cau|Question|Bài)\s*\d*\s*[:.\-]\s*(.+)$/i);
      if (qMatch) {
        pushCurrent();
        cur = { question: qMatch[1].trim(), options: [], answer: -1, explain: "" };
        continue;
      }

      if (!cur) continue;

      const optMatch = line.match(/^(\*)?\s*([A-Da-d])\s*[:.)\-]\s*(.+)$/);
      if (optMatch) {
        const isStarred = Boolean(optMatch[1]);
        const letterIdx = ["A", "B", "C", "D"].indexOf(optMatch[2].toUpperCase());
        if (letterIdx >= 0) {
          cur.options[letterIdx] = optMatch[3].trim();
          if (isStarred) cur.answer = letterIdx;
        }
        continue;
      }

      const ansMatch = line.match(/^(?:Đáp án|Dap an|Answer|ĐA)\s*[:.\-]?\s*([A-Da-d1-4])/i);
      if (ansMatch) {
        cur.answer = answerToIndex(ansMatch[1]);
        continue;
      }

      const expMatch = line.match(/^(?:Giải thích|Giai thich|Explain)\s*[:.\-]\s*(.+)$/i);
      if (expMatch) {
        cur.explain = expMatch[1].trim();
      }
    }
    pushCurrent();
    return questions;
  }

  async function parseDocx(arrayBuffer) {
    const files = await extractZipFiles(arrayBuffer, ["word/document.xml"]);
    const xml = files["word/document.xml"];
    if (!xml) throw new Error("Không tìm thấy nội dung trong tệp .docx.");

    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");
    const paragraphs = Array.from(doc.getElementsByTagName("w:p"));
    const text = paragraphs
      .map((p) =>
        Array.from(p.getElementsByTagName("w:t"))
          .map((t) => t.textContent)
          .join("")
      )
      .join("\n");

    return parseQuizPlainText(text);
  }

  async function parseXlsx(arrayBuffer) {
    const files = await extractZipFiles(arrayBuffer, [
      "xl/sharedStrings.xml",
      "xl/worksheets/sheet1.xml",
    ]);
    const sheetXml = files["xl/worksheets/sheet1.xml"];
    if (!sheetXml) throw new Error("Không tìm thấy trang tính đầu tiên (sheet1) trong tệp .xlsx.");

    const parser = new DOMParser();
    const sharedStrings = [];
    if (files["xl/sharedStrings.xml"]) {
      const ssDoc = parser.parseFromString(files["xl/sharedStrings.xml"], "application/xml");
      Array.from(ssDoc.getElementsByTagName("si")).forEach((si) => {
        const txt = Array.from(si.getElementsByTagName("t"))
          .map((t) => t.textContent)
          .join("");
        sharedStrings.push(txt);
      });
    }

    const sheetDoc = parser.parseFromString(sheetXml, "application/xml");
    const rows = [];
    Array.from(sheetDoc.getElementsByTagName("row")).forEach((r) => {
      const cols = [];
      Array.from(r.getElementsByTagName("c")).forEach((c) => {
        const ref = c.getAttribute("r") || "";
        const colLetters = ref.replace(/\d+/g, "");
        let colIdx = 0;
        for (let i = 0; i < colLetters.length; i++) {
          colIdx = colIdx * 26 + (colLetters.charCodeAt(i) - 64);
        }
        colIdx = Math.max(0, colIdx - 1);

        const type = c.getAttribute("t");
        const vNode = c.getElementsByTagName("v")[0];
        const isNode = c.getElementsByTagName("is")[0];
        let val = "";
        if (type === "s" && vNode) {
          val = sharedStrings[Number(vNode.textContent)] || "";
        } else if (type === "inlineStr" && isNode) {
          val = isNode.textContent || "";
        } else if (vNode) {
          val = vNode.textContent || "";
        }
        cols[colIdx] = val.trim();
      });
      if (cols.some((x) => x && x.length > 0)) rows.push(cols);
    });

    return rowsToQuestions(rows);
  }

  async function parseUploadedFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".csv")) {
      const text = await file.text();
      return rowsToQuestions(parseCsvRows(text));
    }
    if (name.endsWith(".xlsx")) {
      const buf = await file.arrayBuffer();
      return await parseXlsx(buf);
    }
    if (name.endsWith(".docx")) {
      const buf = await file.arrayBuffer();
      return await parseDocx(buf);
    }
    if (name.endsWith(".txt") || name.endsWith(".doc")) {
      const text = await file.text();
      return parseQuizPlainText(text);
    }
    throw new Error("Định dạng chưa hỗ trợ. Vui lòng dùng .xlsx, .csv, .docx hoặc .txt!");
  }

  return {
    generateAIQuestions,
    downloadExcelTemplate,
    downloadWordTemplate,
    parseUploadedFile,
  };
})();
