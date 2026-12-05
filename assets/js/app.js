/* ==========================================================================
   Data Jamaah Haji Kabupaten Blitar
   Logika pencarian, pembacaan Google Spreadsheet/CSV, dan penghitung kunjungan.
   ========================================================================== */
(function () {
  "use strict";

  const config = window.HAJI_CONFIG || {};
  const fallbackData = Array.isArray(window.JAMAAH_FALLBACK_DATA) ? window.JAMAAH_FALLBACK_DATA : [];
  const i18n = window.HAJI_I18N || null;

  function t(key, params) {
    return i18n ? i18n.t(key, params) : key;
  }

  function locale() {
    return i18n ? i18n.getLocale() : "id-ID";
  }

  const STORAGE = {
    sheet: "haji.sheetUrl",
    lastSync: "haji.lastSync",
    textsize: "haji.textsize",
    contrast: "haji.contrast",
    localVisits: "haji.localVisits",
    cachedVisits: "haji.cachedVisits",
    visitSession: "haji.visitCounted",
  };

  const state = {
    all: [],
    query: "",
    showAll: false,
    source: "loading",
    loadError: null,
    lastSync: null,
    loadedUrl: "",
    visitorCount: null,
    visitorMode: "",
    busy: false,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const els = {};

  function cacheElements() {
    els.html = document.documentElement;
    els.form = $("#searchForm");
    els.input = $("#searchInput");
    els.searchButton = $("#searchButton");
    els.clearSearch = $("#clearSearch");
    els.resetSearch = $("#resetSearch");
    els.downloadData = $("#downloadData");
    els.downloadLabel = $("#downloadLabel");
    els.emptyReset = $("#emptyReset");
    els.chips = $$(".chip");
    els.resultsTitle = $("#resultsTitle");
    els.resultsSummary = $("#resultsSummary");
    els.searchStatus = $("#searchStatus");
    els.resultsGrid = $("#resultsGrid");
    els.loadingState = $("#loadingState");
    els.emptyState = $("#emptyState");
    els.emptyMessage = $("#emptyMessage");
    els.showAllWrap = $("#showAllWrap");
    els.showAllBtn = $("#showAllBtn");
    els.dataNotice = $("#dataNotice");
    els.dataNoticeTitle = $("#dataNoticeTitle");
    els.dataNoticeText = $("#dataNoticeText");
    els.retryData = $("#retryData");
    els.dataFootnote = $("#dataFootnote");
    els.sourceText = $("#sourceText");
    els.sourceDot = $("#sourceDot");
    els.lastSync = $("#lastSync");
    els.footerSourceText = $("#footerSourceText");
    els.footerSourceDot = $("#footerSourceDot");
    els.footerLastSync = $("#footerLastSync");
    els.statTotal = $("#statTotal");
    els.statTotalNote = $("#statTotalNote");
    els.statVisits = $("#statVisits");
    els.statVisitsNote = $("#statVisitsNote");
    els.statDistricts = $("#statDistricts");
    els.statDistrictsNote = $("#statDistrictsNote");
    els.statYears = $("#statYears");
    els.statYearsNote = $("#statYearsNote");
    els.fontDecrease = $("#fontDecrease");
    els.fontReset = $("#fontReset");
    els.fontIncrease = $("#fontIncrease");
    els.contrastToggle = $("#contrastToggle");
    els.settingsDialog = $("#settingsDialog");
    els.openSettings = $("#openSettings");
    els.closeSettings = $("#closeSettings");
    els.sheetUrlInput = $("#sheetUrlInput");
    els.connectSheet = $("#connectSheet");
    els.resetSheet = $("#resetSheet");
    els.settingsStatus = $("#settingsStatus");
    els.dialogSourceDot = $("#dialogSourceDot");
    els.dialogSourceTitle = $("#dialogSourceTitle");
    els.dialogSourceDetail = $("#dialogSourceDetail");
    els.currentSourceBox = $("#currentSourceBox");
    els.toast = $("#toast");
    els.currentYear = $("#currentYear");
  }

  /* ---------------------------- Utilitas umum ---------------------------- */

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function normalize(value) {
    return String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  function normalizeHeader(value) {
    return String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function clean(value) {
    return String(value ?? "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    try {
      return new Intl.NumberFormat(locale()).format(number);
    } catch {
      return new Intl.NumberFormat("id-ID").format(number);
    }
  }

  function formatDate(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const currentLocale = locale();
    try {
      return new Intl.DateTimeFormat(currentLocale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return date.toLocaleString(currentLocale);
    }
  }

  function debounce(fn, wait) {
    let timer = null;
    return function debounced(...args) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn.apply(this, args), wait);
    };
  }

  const safeStorage = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); } catch { /* diabaikan */ }
    },
    remove(key) {
      try { window.localStorage.removeItem(key); } catch { /* diabaikan */ }
    },
  };

  const safeSession = {
    get(key) {
      try { return window.sessionStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { window.sessionStorage.setItem(key, value); } catch { /* diabaikan */ }
    },
  };

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2800);
  }

  function setDot(element, mode) {
    if (!element) return;
    element.classList.remove("is-live", "is-offline");
    if (mode === "live") element.classList.add("is-live");
    if (mode === "offline") element.classList.add("is-offline");
  }

  function statusKind(status) {
    const value = normalize(status);
    if (value.includes("lunas") || value.includes("sudah bayar")) return "lunas";
    if (value.includes("cadangan")) return "cadangan";
    if (value.includes("berangkat") || value.includes("sudah")) return "berangkat";
    if (value.includes("tunda") || value.includes("batal")) return "tunda";
    if (value.includes("menunggu") || value.includes("belum")) return "menunggu";
    return "lain";
  }

  function statusLabel(status) {
    const value = clean(status);
    if (!value) return t("status.registered");
    return value;
  }

  function genderLabel(value) {
    const normalized = normalize(value);
    if (normalized === "l" || normalized.startsWith("laki")) return t("gender.male");
    if (normalized === "p" || normalized.startsWith("perempuan")) return t("gender.female");
    return clean(value) || "—";
  }

  function maskNik(nik) {
    const value = String(nik || "").replace(/\s+/g, "");
    if (!value) return "";
    if (value.length >= 12) {
      return `${value.slice(0, 6)}${"•".repeat(Math.max(4, value.length - 10))}${value.slice(-4)}`;
    }
    return `${value.slice(0, 3)}${"•".repeat(Math.max(3, value.length - 5))}${value.slice(-2)}`;
  }

  function normalizeCode(value) {
    let code = String(value ?? "").trim().replace(/\s+/g, "");
    if (/^\d+(?:[.,]\d+)?e\+?\d+$/i.test(code)) {
      const numeric = Number(code.replace(",", "."));
      if (Number.isFinite(numeric)) code = String(Math.round(numeric));
    }
    if (/^\d+$/.test(code) && code.length > 0 && code.length < 10) {
      code = code.padStart(10, "0");
    }
    return code;
  }

  function normalizeYear(value) {
    const text = clean(value);
    const match = text.match(/(19|20)\d{2}/);
    return match ? Number(match[0]) : "";
  }

  /* ------------------------------ CSV ------------------------------ */

  function parseCsv(text) {
    let content = String(text ?? "").replace(/^\uFEFF/, "");
    if (/^sep=./i.test(content)) {
      content = content.slice(content.indexOf("\n") + 1);
    }

    const firstLine = content.split(/\r?\n/, 1)[0] || "";
    const commas = (firstLine.match(/,/g) || []).length;
    const semicolons = (firstLine.match(/;/g) || []).length;
    const delimiter = semicolons > commas ? ";" : ",";

    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < content.length; i += 1) {
      const char = content[i];
      if (inQuotes) {
        if (char === '"') {
          if (content[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        row.push(field);
        field = "";
      } else if (char === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (char !== "\r") {
        field += char;
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows.filter((cells) => cells.some((cell) => clean(cell) !== ""));
  }

  const FIELD_ALIASES = {
    no: ["no", "nomor", "nomorurut", "nourut", "no urut"],
    nama: ["nama", "namajamaah", "namalengkap", "namacjh", "nama jamaah", "nama lengkap"],
    kode_porsi: ["kode", "kodeporsi", "nomorporsi", "noporsi", "porsi", "nomor porsi", "kode porsi", "idcontoh", "idcontoh jamaah", "id", "idjamaah", "nomorid"],
    nik: ["nik", "nomorindukkependudukan", "nomorinduk", "nomor nik"],
    jenis_kelamin: ["jeniskelamin", "jk", "gender", "kelamin", "jenis kelamin"],
    usia: ["usia", "umur", "age"],
    alamat: ["alamat", "alamatlengkap", "domisili", "alamat lengkap"],
    kecamatan: ["kecamatan", "kec", "kecamatanasal", "kecamatan asal"],
    daerah: ["daerah", "daerahasal", "kota", "kotaasal", "kabupaten", "wilayah", "wilayahasal"],
    negara: ["negara", "country", "kewarganegaraan", "negaratujuan"],
    tahun_berangkat: ["tahun", "tahunberangkat", "tahunkerangkatan", "tahunkeberangkatan", "keberangkatan", "tahun keberangkatan", "tahunhaji"],
    status: ["status", "statuskeberangkatan", "statuspemberangkatan", "status keberangkatan"],
    kloter: ["kloter", "nomorkloter", "klotergerbang", "nomor kloter"],
    embarkasi: ["embarkasi", "bandara", "embarkasikeberangkatan", "embarkasi keberangkatan"],
    keterangan: ["keterangan", "catatan", "note", "notes", "ket", "informasi"],
  };

  // Urutan kolom saat data diunduh menjadi CSV.
  const EXPORT_COLUMNS = [
    ["no", "export.no"],
    ["nama", "export.name"],
    ["kode_porsi", "export.code"],
    ["nik", "export.nik"],
    ["jenis_kelamin", "export.gender"],
    ["usia", "export.age"],
    ["alamat", "export.address"],
    ["kecamatan", "export.district"],
    ["daerah", "export.region"],
    ["negara", "export.country"],
    ["tahun_berangkat", "export.year"],
    ["status", "export.status"],
    ["kloter", "export.cluster"],
    ["embarkasi", "export.embarkation"],
    ["keterangan", "export.notes"],
  ];

  function detectHeader(rows) {
    let best = { index: -1, score: 0, map: {} };
    const limit = Math.min(rows.length, 15);

    for (let index = 0; index < limit; index += 1) {
      const row = rows[index];
      const map = {};

      row.forEach((cell, column) => {
        const header = normalizeHeader(cell);
        if (!header) return;
        Object.entries(FIELD_ALIASES).forEach(([field, aliases]) => {
          if (map[field] !== undefined) return;
          if (aliases.some((alias) => normalizeHeader(alias) === header)) {
            map[field] = column;
          }
        });
      });

      const fields = Object.keys(map).length;
      const score = fields + (map.nama !== undefined ? 4 : 0) + (map.kode_porsi !== undefined ? 3 : 0);

      if (map.nama !== undefined && map.kode_porsi !== undefined && score > best.score) {
        best = { index, score, map };
      } else if (best.index === -1 && map.nama !== undefined && fields > best.score) {
        best = { index, score, map };
      }
    }

    return best;
  }

  function buildRecord(raw, index) {
    const nama = clean(raw.nama);
    if (!nama) return null;

    const kodePorsi = normalizeCode(raw.kode_porsi || raw.kode || "");
    const nik = clean(raw.nik || "");
    const tahun = normalizeYear(raw.tahun_berangkat);
    const status = clean(raw.status);
    const usia = Number(String(raw.usia ?? "").replace(/[^\d]/g, ""));

    return {
      id: `jamaah-${index + 1}`,
      no: index + 1,
      nama,
      kode_porsi: kodePorsi,
      nik,
      jenis_kelamin: clean(raw.jenis_kelamin),
      usia: Number.isFinite(usia) && usia > 0 ? usia : "",
      alamat: clean(raw.alamat),
      kecamatan: clean(raw.kecamatan),
      daerah: clean(raw.daerah),
      negara: clean(raw.negara),
      tahun_berangkat: tahun,
      status,
      kloter: clean(raw.kloter),
      embarkasi: clean(raw.embarkasi),
      keterangan: clean(raw.keterangan),
    };
  }

  function recordsFromCsv(text) {
    const rows = parseCsv(text);
    if (rows.length < 2) throw new Error(t("error.emptySheet"));

    const header = detectHeader(rows);
    if (header.index === -1 || header.map.nama === undefined) {
      throw new Error(t("error.noNameColumn"));
    }

    const records = [];
    for (let index = header.index + 1; index < rows.length; index += 1) {
      const row = rows[index];
      if (!row || !row.some((cell) => clean(cell) !== "")) continue;

      const raw = {};
      Object.entries(header.map).forEach(([field, column]) => {
        raw[field] = row[column] ?? "";
      });

      const record = buildRecord(raw, records.length);
      if (record) records.push(record);
    }

    if (!records.length) {
      throw new Error(t("error.noRecords"));
    }

    records.sort(compareRecords);
    records.forEach((record, index) => {
      record.no = index + 1;
      record.id = `jamaah-${index + 1}`;
    });

    return records;
  }

  /* --------------------------- Unduh data (CSV) --------------------------- */

  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  function recordsToCsv(records) {
    const header = EXPORT_COLUMNS.map(([, key]) => csvCell(t(key))).join(",");
    const lines = records.map((person, index) =>
      EXPORT_COLUMNS.map(([field]) => {
        if (field === "no") return csvCell(person.no ?? index + 1);
        return csvCell(person[field] ?? "");
      }).join(",")
    );
    return [header, ...lines].join("\r\n");
  }

  function recordsForDownload() {
    const query = state.query.trim();
    const minChars = Number(config.searchMinChars) || 2;
    return query.length >= minChars ? searchRecords(query) : state.all;
  }

  function downloadData() {
    if (!state.all.length) {
      showToast(t("download.empty"));
      return;
    }

    const records = recordsForDownload();
    if (!records.length) {
      showToast(t("download.none"));
      return;
    }

    const csv = `\uFEFF${recordsToCsv(records)}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const stamp = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
      `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`,
    ].join("-");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${t("download.filename")}-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(t("download.success", { count: formatNumber(records.length) }));
  }

  function compareRecords(a, b) {
    const yearA = Number(a.tahun_berangkat) || 9999;
    const yearB = Number(b.tahun_berangkat) || 9999;
    if (yearA !== yearB) return yearA - yearB;
    return a.nama.localeCompare(b.nama, locale(), { sensitivity: "base" });
  }

  function normalizeSheetUrl(rawValue) {
    const raw = clean(rawValue);
    if (!raw) return "";

    if (/^(data\/|\.\/)/i.test(raw)) return raw;
    if (/^[a-zA-Z0-9_-]{20,}$/.test(raw) && !raw.includes(".")) {
      return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(raw)}/gviz/tq?tqx=out:csv`;
    }

    let url;
    try {
      url = new URL(raw);
    } catch {
      return "";
    }

    if (!/^https?:$/.test(url.protocol)) return "";

    if (url.hostname === "docs.google.com") {
      const published = url.pathname.match(/\/spreadsheets\/d\/e\/([^/]+)/);
      if (published) {
        url.pathname = url.pathname.replace(/\/pubhtml$/, "/pub");
        url.searchParams.set("output", "csv");
        return url.toString();
      }

      const sheet = url.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
      if (sheet) {
        const id = sheet[1];
        const gidFromQuery = url.searchParams.get("gid");
        const gidFromHash = (url.hash.match(/gid=(\d+)/) || [])[1];
        const gid = gidFromQuery || gidFromHash || "";
        return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv${gid ? `&gid=${encodeURIComponent(gid)}` : ""}`;
      }

      return "";
    }

    const looksLikeCsv = /\.csv$/i.test(url.pathname) || /(?:^|[?&])output=csv(?:&|$)/i.test(url.search);
    return looksLikeCsv ? url.toString() : "";
  }

  async function fetchText(url, timeout = 15000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        cache: "no-store",
        redirect: "follow",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(t("error.server", { code: response.status }));
      }
      const text = await response.text();
      if (/^\s*</.test(text)) {
        throw new Error(t("error.notCsv"));
      }
      return text;
    } catch (error) {
      if (error && error.name === "AbortError") {
        throw new Error(t("error.timeout"));
      }
      throw error;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function getSavedSheetRaw() {
    if (safeStorage.get("haji.forceSample") === "1") return "";
    return safeStorage.get(STORAGE.sheet) || config.sheetCsvUrl || "";
  }

  async function loadData() {
    const rawSheet = getSavedSheetRaw();
    let records = [];
    let source = "sample";
    let usedUrl = "";
    let loadError = null;

    if (rawSheet) {
      const url = normalizeSheetUrl(rawSheet);
      if (!url) {
        loadError = new Error(t("error.sheetLink"));
      } else {
        try {
          const text = await fetchText(url);
          const parsed = recordsFromCsv(text);
          records = parsed;
          source = "sheet";
          usedUrl = url;
        } catch (error) {
          loadError = error instanceof Error ? error : new Error(t("error.spreadsheetLoad"));
        }
      }
    }

    if (!records.length && config.sampleDataUrl) {
      try {
        const text = await fetchText(config.sampleDataUrl, 8000);
        const parsed = recordsFromCsv(text);
        if (parsed.length) {
          records = parsed;
          source = "sample-file";
        }
      } catch {
        /* File contoh tidak tersedia (misalnya saat dibuka lewat file://). */
      }
    }

    if (!records.length && fallbackData.length) {
      records = fallbackData.map(buildRecord).filter(Boolean);
      records.sort(compareRecords);
      records.forEach((record, index) => {
        record.no = index + 1;
        record.id = `jamaah-${index + 1}`;
      });
      source = "sample";
    }

    if (!records.length) {
      const error = new Error(t("error.noData"));
      renderFatal(error);
      return { ok: false, error, source: "empty", count: 0 };
    }

    state.all = records;
    state.source = source;
    state.loadError = loadError;
    state.lastSync = new Date();
    state.loadedUrl = usedUrl;

    safeStorage.set(STORAGE.lastSync, state.lastSync.toISOString());
    renderAll();

    return {
      ok: source === "sheet",
      error: loadError,
      source,
      count: records.length,
    };
  }

  /* ---------------------------- Pencarian ---------------------------- */

  function scoreRecord(person, query, compactQuery, tokens) {
    const name = normalize(person.nama);
    const code = normalize(person.kode_porsi);
    const nik = normalize(person.nik);
    const kecamatan = normalize(person.kecamatan);
    const alamat = normalize(person.alamat);
    const status = normalize(person.status);
    const kloter = normalize(person.kloter);
    const keterangan = normalize(person.keterangan);
    const tahun = normalize(person.tahun_berangkat);
    const daerah = normalize(person.daerah);
    const negara = normalize(person.negara);
    const haystack = [name, code, nik, kecamatan, alamat, status, kloter, keterangan, tahun, daerah, negara].join(" ");

    if (!tokens.every((token) => haystack.includes(token))) return 0;

    let score = 100;
    if (code && compactQuery && code === compactQuery) score += 1200;
    else if (code && compactQuery && code.startsWith(compactQuery)) score += 900;
    else if (code && compactQuery && code.includes(compactQuery)) score += 700;

    if (name === query) score += 1100;
    else if (name.startsWith(query)) score += 800;
    else if (name.includes(query)) score += 650;

    if (nik && compactQuery && nik.includes(compactQuery)) score += 550;
    if (kecamatan && (kecamatan === query || kecamatan.includes(query))) score += 260;
    if (daerah && (daerah === query || daerah.includes(query))) score += 210;
    if (negara && (negara === query || negara.includes(query))) score += 180;
    if (alamat && alamat.includes(query)) score += 150;

    return score;
  }

  function searchRecords(query) {
    const normalized = normalize(query);
    const compact = normalized.replace(/\s+/g, "");
    const tokens = normalized.split(" ").filter(Boolean);
    if (!tokens.length) return [];

    return state.all
      .map((person) => ({ person, score: scoreRecord(person, normalized, compact, tokens) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || compareRecords(a.person, b.person))
      .map((entry) => entry.person);
  }

  function highlight(value, tokens) {
    const source = String(value ?? "");
    if (!source) return "";
    if (!tokens.length) return escapeHtml(source);

    const unique = Array.from(new Set(tokens.filter((token) => token.length > 0)));
    if (!unique.length) return escapeHtml(source);

    const pattern = unique
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|");

    let regex;
    try {
      regex = new RegExp(`(${pattern})`, "gi");
    } catch {
      return escapeHtml(source);
    }

    let result = "";
    let lastIndex = 0;
    for (const match of source.matchAll(regex)) {
      const index = match.index ?? 0;
      result += escapeHtml(source.slice(lastIndex, index));
      result += `<mark>${escapeHtml(match[0])}</mark>`;
      lastIndex = index + match[0].length;
    }
    result += escapeHtml(source.slice(lastIndex));
    return result;
  }

  /* ----------------------------- Render ----------------------------- */

  function renderStats() {
    const total = state.all.length;
    const statuses = state.all.map((person) => statusKind(person.status));
    const berangkat = statuses.filter((kind) => kind === "berangkat").length;
    const menunggu = statuses.filter((kind) => kind === "menunggu").length;
    const tunda = statuses.filter((kind) => kind === "tunda").length;

    const districts = new Set(
      state.all.map((person) => normalize(person.kecamatan)).filter(Boolean)
    ).size;

    const years = Array.from(
      new Set(state.all.map((person) => Number(person.tahun_berangkat)).filter((year) => Number.isFinite(year) && year > 1900))
    ).sort((a, b) => a - b);

    els.statTotal.textContent = formatNumber(total);

    const notes = [];
    if (berangkat) notes.push(t("stats.note.berangkat", { count: formatNumber(berangkat) }));
    if (menunggu) notes.push(t("stats.note.menunggu", { count: formatNumber(menunggu) }));
    if (tunda) notes.push(t("stats.note.tunda", { count: formatNumber(tunda) }));
    els.statTotalNote.textContent = notes.join(" · ") || t("stats.note.data");

    els.statDistricts.textContent = formatNumber(districts);
    els.statDistrictsNote.textContent = total
      ? t("stats.districts.note", { count: formatNumber(total) })
      : t("stats.districtsNote");

    if (years.length) {
      els.statYears.textContent = years.length === 1 ? String(years[0]) : `${years[0]}–${years[years.length - 1]}`;
      els.statYearsNote.textContent = t("stats.years.note", { count: formatNumber(years.length) });
    } else {
      els.statYears.textContent = "—";
      els.statYearsNote.textContent = t("stats.years.none");
    }

    renderVisits();
  }

  function renderVisits() {
    if (state.visitorCount === null) {
      els.statVisits.textContent = "—";
      els.statVisitsNote.textContent = t("visits.counting");
      return;
    }

    els.statVisits.textContent = formatNumber(state.visitorCount);
    els.statVisitsNote.textContent = state.visitorMode === "online"
      ? t("visits.online")
      : state.visitorMode === "offline"
        ? t("visits.offline")
        : t("visits.cached");
  }

  function renderSource() {
    const isSheet = state.source === "sheet";
    const isDemo = !isSheet;
    const hasError = Boolean(state.loadError);

    if (isSheet) {
      els.sourceText.textContent = t("source.connected");
      setDot(els.sourceDot, "live");
    } else if (hasError) {
      els.sourceText.textContent = t("source.error");
      setDot(els.sourceDot, "offline");
    } else {
      els.sourceText.textContent = t("source.sample");
      setDot(els.sourceDot, "");
    }

    const syncText = state.lastSync
      ? t("source.updated", { date: formatDate(state.lastSync) })
      : t("source.notLoaded");
    els.lastSync.textContent = syncText;

    els.footerSourceText.textContent = isSheet ? t("source.sheet") : t("source.sampleFiktif");
    setDot(els.footerSourceDot, isSheet ? "live" : hasError ? "offline" : "");
    els.footerLastSync.textContent = state.lastSync
      ? t("source.lastLoaded", { date: formatDate(state.lastSync) })
      : "—";

    els.dataFootnote.textContent = isDemo
      ? t("source.footnoteDemo")
      : t("source.footnoteSheet");

    els.dialogSourceTitle.textContent = isSheet ? t("source.dialogConnected") : t("source.dialogSample");
    els.dialogSourceDetail.textContent = t("settings.detail", {
      count: formatNumber(state.all.length),
      date: state.lastSync ? formatDate(state.lastSync) : t("source.notLoaded"),
    });
    setDot(els.dialogSourceDot, isSheet ? "live" : hasError ? "offline" : "");
    els.currentSourceBox.classList.toggle("has-error", hasError);

    const showNotice = Boolean(state.loadError) && Boolean(getSavedSheetRaw());
    els.dataNotice.hidden = !showNotice;
    if (showNotice) {
      els.dataNoticeTitle.textContent = t("source.noticeTitle");
      els.dataNoticeText.textContent = t("source.noticeText", { message: state.loadError.message });
    }
  }

  function renderCard(person, tokens) {
    const kind = statusKind(person.status);
    const badgeClass = `badge-${kind}`;
    const initialSource = person.nama
      .split(/\s+/)
      .filter((word) => word.replace(/[^A-Za-z]/g, "").length > 1)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "J";
    const kode = person.kode_porsi || "";
    const nikMasked = maskNik(person.nik);
    const notes = person.keterangan
      ? person.keterangan.split(/[;|]/).map((note) => clean(note)).filter(Boolean)
      : [];

    const detailItems = [
      [t("card.year"), person.tahun_berangkat || "—"],
      [t("card.district"), person.kecamatan || "—"],
      [t("card.age"), person.usia ? t("card.ageUnit", { count: person.usia }) : "—"],
      [t("card.gender"), genderLabel(person.jenis_kelamin)],
      [t("card.cluster"), person.kloter || t("card.clusterUnset")],
    ];
    if (person.daerah) detailItems.push([t("card.region"), person.daerah]);
    if (person.negara) detailItems.push([t("card.country"), person.negara]);
    if (person.embarkasi) detailItems.push([t("card.embarkation"), person.embarkasi]);

    const detailsHtml = detailItems
      .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
      .join("");

    const noteHtml = notes.length
      ? `<div class="note-tags" aria-label="${escapeHtml(t("card.notes"))}">${notes.map((note) => `<span class="note-tag">${escapeHtml(note)}</span>`).join("")}</div>`
      : "";

    const nikHtml = person.nik
      ? `<div class="nik-box">
          <span>${escapeHtml(t("card.nik"))}</span>
          <span class="nik-value" data-nik-value>${escapeHtml(nikMasked)}</span>
          <button type="button" class="nik-toggle" data-nik-full="${escapeHtml(person.nik)}" data-nik-masked="${escapeHtml(nikMasked)}" aria-expanded="false">${escapeHtml(t("card.show"))}</button>
        </div>`
      : "";

    const copyHtml = kode
      ? `<button type="button" class="copy-btn" data-copy="${escapeHtml(kode)}" aria-label="${escapeHtml(t("card.copyAria", { code: kode }))}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          ${escapeHtml(t("card.copy"))}
        </button>`
      : "";

    return `
      <article class="person-card" aria-labelledby="${person.id}-name">
        <div class="person-head">
          <span class="avatar" aria-hidden="true">${escapeHtml(initialSource)}</span>
          <div class="person-title">
            <h3 class="person-name" id="${person.id}-name">${highlight(person.nama, tokens)}</h3>
            <p class="person-meta">${escapeHtml(person.kecamatan || person.daerah || t("card.defaultRegion"))}${person.tahun_berangkat ? ` · ${escapeHtml(person.tahun_berangkat)}` : ""}</p>
          </div>
          <span class="badge ${badgeClass}">${escapeHtml(statusLabel(person.status))}</span>
        </div>

        <div class="porsi-row">
          <div>
            <span class="porsi-label">${escapeHtml(t("card.code"))}</span>
            <span class="porsi-value">${kode ? highlight(kode, tokens) : "—"}</span>
          </div>
          ${copyHtml}
        </div>

        <dl class="person-details">${detailsHtml}</dl>

        ${person.alamat ? `<p class="person-address"><strong>${escapeHtml(t("card.address"))}</strong> ${highlight(person.alamat, tokens)}</p>` : ""}

        <div class="person-extra">
          ${nikHtml}
          ${noteHtml}
        </div>
      </article>
    `;
  }

  function renderResults() {
    const total = state.all.length;
    const minChars = Number(config.searchMinChars) || 2;
    const maxResults = Number(config.maxResults) || 60;
    const defaultVisible = Number(config.defaultVisible) || 9;
    const query = state.query.trim();
    const shortQuery = query.length > 0 && query.length < minChars;
    const activeQuery = query.length >= minChars ? query : "";
    const tokens = normalize(activeQuery).split(" ").filter(Boolean);

    let matches = activeQuery ? searchRecords(activeQuery) : [];
    let display = [];
    let summaryHtml = "";
    let plainSummary = "";
    let heading = t("results.title");
    let limited = false;

    if (activeQuery) {
      heading = t("results.heading.search");
      limited = matches.length > maxResults;
      display = matches.slice(0, maxResults);
      if (matches.length) {
        summaryHtml = t("results.found", {
          count: formatNumber(matches.length),
          query: escapeHtml(query),
        });
        plainSummary = t("results.foundPlain", {
          count: formatNumber(matches.length),
          query,
        });
        if (limited) {
          summaryHtml += t("results.top", { count: formatNumber(display.length) });
          plainSummary += t("results.top", { count: formatNumber(display.length) });
        }
      } else {
        summaryHtml = t("results.none", { query: escapeHtml(query) });
        plainSummary = t("results.nonePlain", { query });
      }
    } else {
      display = state.showAll ? state.all : state.all.slice(0, defaultVisible);
      if (shortQuery) {
        summaryHtml = t("results.typeMin", {
          min: minChars,
          count: formatNumber(display.length),
        });
        plainSummary = t("results.typeMinPlain", { min: minChars });
      } else if (state.showAll) {
        summaryHtml = t("results.showingAll", { count: formatNumber(total) });
        plainSummary = t("results.showingAllPlain", { count: formatNumber(total) });
      } else {
        summaryHtml = t("results.showingOf", {
          shown: formatNumber(display.length),
          total: formatNumber(total),
        });
        plainSummary = t("results.showingOfPlain", {
          shown: formatNumber(display.length),
          total: formatNumber(total),
        });
      }
    }

    els.resultsTitle.textContent = heading;
    els.resultsSummary.innerHTML = summaryHtml;
    if (els.searchStatus) els.searchStatus.textContent = plainSummary;
    els.resetSearch.hidden = !query;
    els.loadingState.hidden = true;

    const hasResults = display.length > 0;
    els.resultsGrid.hidden = !hasResults;
    els.resultsGrid.setAttribute("aria-busy", "false");
    els.emptyState.hidden = hasResults;
    els.resultsGrid.innerHTML = hasResults ? display.map((person) => renderCard(person, tokens)).join("") : "";

    if (!hasResults) {
      if (activeQuery) {
        els.emptyMessage.textContent = t("results.emptyQuery", { query });
      } else if (!total) {
        els.emptyMessage.textContent = t("results.emptyNoData");
      } else {
        els.emptyMessage.textContent = t("results.emptyReload");
      }
    }

    const canShowAll = !query && !shortQuery && !state.showAll && total > defaultVisible;
    els.showAllWrap.hidden = !canShowAll;
    if (canShowAll) {
      els.showAllBtn.textContent = t("results.showAllCount", { count: formatNumber(total) });
    }

    els.clearSearch.hidden = els.input.value.length === 0;

    if (els.downloadData) {
      els.downloadData.disabled = total === 0;
      if (els.downloadLabel) {
        els.downloadLabel.textContent = activeQuery
          ? t("results.downloadResults", { count: formatNumber(matches.length) })
          : t("results.downloadAll", { count: formatNumber(total) });
      }
    }
  }

  function renderAll() {
    renderStats();
    renderSource();
    renderResults();
  }

  function renderLoading() {
    if (els.downloadData) els.downloadData.disabled = true;
    els.resultsSummary.textContent = t("loading.data");
    els.resultsGrid.hidden = true;
    els.resultsGrid.setAttribute("aria-busy", "true");
    els.loadingState.hidden = false;
    els.emptyState.hidden = true;
    els.showAllWrap.hidden = true;
    els.dataNotice.hidden = true;
  }

  function renderFatal(error) {
    els.loadingState.hidden = true;
    els.resultsGrid.hidden = true;
    els.emptyState.hidden = false;
    els.resultsTitle.textContent = t("fatal.title");
    els.emptyMessage.textContent = t("fatal.message", {
      message: (error && error.message) || t("fatal.summary"),
    });
    els.resultsSummary.textContent = t("fatal.summary");
    els.dataFootnote.textContent = t("source.footnoteDemo");
  }

  /* ------------------------- Kontak & preferensi ------------------------- */

  function initContacts() {
    const contacts = config.contacts || {};
    const linkMap = {
      phone: contacts.phoneHref || contacts.phone,
      whatsapp: contacts.whatsappHref
        ? `https://wa.me/${String(contacts.whatsappHref).replace(/\D/g, "")}`
        : "",
      email: contacts.email ? `mailto:${contacts.email}` : "",
      maps: contacts.maps || "",
      instagram: contacts.instagram || "",
      facebook: contacts.facebook || "",
      tiktok: contacts.tiktok || "",
      website: contacts.website || "",
    };

    $$("[data-contact-text]").forEach((element) => {
      const key = element.dataset.contactText;
      if (contacts[key]) element.textContent = contacts[key];
    });

    $$("[data-contact-link]").forEach((element) => {
      const key = element.dataset.contactLink;
      if (linkMap[key]) element.setAttribute("href", linkMap[key]);
      if (["whatsapp", "maps", "instagram", "facebook", "tiktok", "website"].includes(key)) {
        element.setAttribute("target", "_blank");
        element.setAttribute("rel", "noopener");
      }
    });

    els.currentYear.textContent = String(new Date().getFullYear());
  }

  function applyTextSize(size, announce = false) {
    const sizes = ["normal", "large", "xlarge"];
    const selected = sizes.includes(size) ? size : "normal";
    els.html.dataset.textsize = selected;
    safeStorage.set(STORAGE.textsize, selected);

    els.fontDecrease.disabled = selected === "normal";
    els.fontIncrease.disabled = selected === "xlarge";
    els.fontReset.setAttribute("aria-pressed", String(selected === "normal"));
    els.fontReset.classList.toggle("is-active", selected === "normal");

    if (announce) {
      const labels = {
        normal: t("textsize.normal"),
        large: t("textsize.large"),
        xlarge: t("textsize.xlarge"),
      };
      showToast(t("textsize.changed", { size: labels[selected] }));
    }
  }

  function applyContrast(value, announce = false) {
    const high = value === "high";
    els.html.dataset.contrast = high ? "high" : "normal";
    safeStorage.set(STORAGE.contrast, high ? "high" : "normal");
    els.contrastToggle.setAttribute("aria-pressed", String(high));
    if (announce) showToast(high ? t("contrast.high") : t("contrast.normal"));
  }

  function initPreferences() {
    const savedSize = safeStorage.get(STORAGE.textsize) || "normal";
    const savedContrast = safeStorage.get(STORAGE.contrast) || "normal";
    applyTextSize(savedSize);
    applyContrast(savedContrast);

    els.fontDecrease.addEventListener("click", () => {
      const current = els.html.dataset.textsize;
      applyTextSize(current === "xlarge" ? "large" : "normal", true);
    });

    els.fontReset.addEventListener("click", () => applyTextSize("normal", true));

    els.fontIncrease.addEventListener("click", () => {
      const current = els.html.dataset.textsize;
      applyTextSize(current === "normal" ? "large" : "xlarge", true);
    });

    els.contrastToggle.addEventListener("click", () => {
      applyContrast(els.html.dataset.contrast === "high" ? "normal" : "high", true);
    });
  }

  /* ----------------------------- Kunjungan ----------------------------- */

  async function initVisitorCounter() {
    const counter = config.counter || {};
    const namespace = counter.namespace || "hajikabblitar";
    const key = counter.key || "kunjungan";
    const endpoint = (counter.endpoint || "https://abacus.jasoncameron.dev").replace(/\/+$/, "");
    const seen = safeSession.get(STORAGE.visitSession) === "1";

    const cached = Number(safeStorage.get(STORAGE.cachedVisits));
    if (Number.isFinite(cached) && cached > 0) {
      state.visitorCount = cached;
      state.visitorMode = "cached";
      renderVisits();
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);

    try {
      const action = seen ? "get" : "hit";
      const response = await fetch(`${endpoint}/${action}/${encodeURIComponent(namespace)}/${encodeURIComponent(key)}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const count = Number(payload.value ?? payload.count);
      if (!Number.isFinite(count)) throw new Error(t("error.counter"));

      state.visitorCount = count;
      state.visitorMode = "online";
      safeStorage.set(STORAGE.cachedVisits, String(count));
      safeSession.set(STORAGE.visitSession, "1");
      renderVisits();
    } catch {
      if (!seen) {
        const local = (Number(safeStorage.get(STORAGE.localVisits)) || 0) + 1;
        safeStorage.set(STORAGE.localVisits, String(local));
        safeSession.set(STORAGE.visitSession, "1");
        state.visitorCount = local;
        state.visitorMode = "offline";
        renderVisits();
      } else if (state.visitorCount === null) {
        const local = Number(safeStorage.get(STORAGE.localVisits)) || 0;
        state.visitorCount = local;
        state.visitorMode = "offline";
        renderVisits();
      }
    } finally {
      window.clearTimeout(timer);
    }
  }

  /* ------------------------------ Pencarian UI ------------------------------ */

  function scrollToResults() {
    const section = document.getElementById("data");
    if (!section) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function applyQueryFromInput({ scroll = false } = {}) {
    state.query = els.input.value.trim();
    els.clearSearch.hidden = els.input.value.length === 0;

    if (!state.query) state.showAll = false;
    renderResults();
    if (scroll) scrollToResults();
  }

  function clearQuery({ focus = true, scroll = false } = {}) {
    els.input.value = "";
    state.query = "";
    state.showAll = false;
    els.clearSearch.hidden = true;
    renderResults();
    if (focus) els.input.focus();
    if (scroll) scrollToResults();
  }

  function initSearch() {
    const debouncedSearch = debounce(() => applyQueryFromInput(), 180);

    els.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = els.input.value.trim();
      const minChars = Number(config.searchMinChars) || 2;

      if (value.length > 0 && value.length < minChars) {
        showToast(t("search.minChars", { min: minChars }));
        els.input.focus();
        return;
      }

      state.query = value;
      if (!state.query) state.showAll = false;
      renderResults();
      scrollToResults();
    });

    els.input.addEventListener("input", () => {
      els.clearSearch.hidden = els.input.value.length === 0;
      debouncedSearch();
    });

    els.input.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && els.input.value) {
        event.preventDefault();
        clearQuery();
      }
    });

    els.clearSearch.addEventListener("click", () => clearQuery({ scroll: false }));

    [els.resetSearch, els.emptyReset].forEach((button) => {
      if (!button) return;
      button.addEventListener("click", () => clearQuery({ scroll: true }));
    });

    els.chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const query = chip.dataset.query || "";
        els.input.value = query;
        state.query = query;
        state.showAll = false;
        els.clearSearch.hidden = false;
        renderResults();
        scrollToResults();
      });
    });

    els.showAllBtn.addEventListener("click", () => {
      state.showAll = true;
      renderResults();
      els.showAllBtn.blur();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      if (["input", "textarea", "select"].includes(tag) || (target && target.isContentEditable)) return;
      event.preventDefault();
      els.input.focus();
    });
  }

  /* --------------------------- Aksi kartu --------------------------- */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error(t("error.copy")));
      } catch (error) {
        document.body.removeChild(area);
        reject(error);
      }
    });
  }

  function initCardActions() {
    els.resultsGrid.addEventListener("click", async (event) => {
      const copyButton = event.target.closest("[data-copy]");
      if (copyButton) {
        const code = copyButton.dataset.copy;
        try {
          await copyText(code);
          const original = copyButton.innerHTML;
          copyButton.textContent = t("copy.copied");
          showToast(t("copy.codeCopied", { code }));
          window.setTimeout(() => {
            copyButton.innerHTML = original;
          }, 1800);
        } catch {
          showToast(t("copy.failed"));
        }
        return;
      }

      const nikButton = event.target.closest(".nik-toggle");
      if (nikButton) {
        const box = nikButton.closest(".nik-box");
        const valueElement = box ? box.querySelector("[data-nik-value]") : null;
        if (!valueElement) return;
        const expanded = nikButton.getAttribute("aria-expanded") === "true";
        valueElement.textContent = expanded ? nikButton.dataset.nikMasked : nikButton.dataset.nikFull;
        nikButton.setAttribute("aria-expanded", String(!expanded));
        nikButton.textContent = expanded ? t("card.show") : t("card.hide");
      }
    });
  }

  function initDownload() {
    if (!els.downloadData) return;
    els.downloadData.addEventListener("click", downloadData);
  }

  /* ------------------------------ Pengaturan ------------------------------ */

  function fillSettings() {
    els.sheetUrlInput.value = getSavedSheetRaw();
    els.settingsStatus.textContent = "";
    els.settingsStatus.className = "settings-status";
    els.dialogSourceTitle.textContent = state.source === "sheet" ? t("source.dialogConnected") : t("source.dialogSample");
    els.dialogSourceDetail.textContent = t("settings.detail", {
      count: formatNumber(state.all.length),
      date: state.lastSync ? formatDate(state.lastSync) : t("source.notLoaded"),
    });
    setDot(els.dialogSourceDot, state.source === "sheet" ? "live" : state.loadError ? "offline" : "");
  }

  function openSettings() {
    if (!els.settingsDialog) return;
    fillSettings();
    if (typeof els.settingsDialog.showModal === "function") {
      els.settingsDialog.showModal();
    } else {
      els.settingsDialog.setAttribute("open", "");
    }
    window.setTimeout(() => els.sheetUrlInput.focus(), 50);
  }

  function closeSettings() {
    if (!els.settingsDialog) return;
    if (typeof els.settingsDialog.close === "function") {
      els.settingsDialog.close();
    } else {
      els.settingsDialog.removeAttribute("open");
    }
  }

  function setSettingsStatus(message, type = "") {
    els.settingsStatus.textContent = message;
    els.settingsStatus.className = "settings-status";
    if (type === "error") els.settingsStatus.classList.add("is-error");
    if (type === "success") els.settingsStatus.classList.add("is-success");
  }

  function setSettingsBusy(busy) {
    state.busy = busy;
    els.connectSheet.disabled = busy;
    els.resetSheet.disabled = busy;
    els.connectSheet.textContent = busy ? t("settings.busy") : t("settings.connect");
  }

  async function handleConnectSheet() {
    if (state.busy) return;
    const raw = els.sheetUrlInput.value.trim();

    if (!raw) {
      setSettingsStatus(t("settings.pasteFirst"), "error");
      els.sheetUrlInput.focus();
      return;
    }

    const normalized = normalizeSheetUrl(raw);
    if (!normalized) {
      setSettingsStatus(t("settings.invalidLink"), "error");
      els.sheetUrlInput.focus();
      return;
    }

    safeStorage.set(STORAGE.sheet, raw);
    safeStorage.remove("haji.forceSample");
    setSettingsBusy(true);
    setSettingsStatus(t("settings.connecting"));

    const result = await loadData();
    setSettingsBusy(false);

    if (result.ok) {
      fillSettings();
      setSettingsStatus(t("settings.connected", { count: formatNumber(result.count) }), "success");
      showToast(t("settings.toastConnected"));
      window.setTimeout(closeSettings, 1000);
      scrollToResults();
    } else {
      setSettingsStatus(
        t("settings.failed", {
          message: result.error ? result.error.message : t("error.genericLoad"),
        }),
        "error"
      );
    }
  }

  async function handleResetSheet() {
    if (state.busy) return;
    safeStorage.remove(STORAGE.sheet);
    safeStorage.set("haji.forceSample", "1");
    els.sheetUrlInput.value = "";
    setSettingsBusy(true);
    setSettingsStatus(t("settings.resetting"));
    const result = await loadData();
    setSettingsBusy(false);
    setSettingsStatus(t("settings.sampleLoaded", { count: formatNumber(result.count) }), "success");
    showToast(t("settings.toastSample"));
    window.setTimeout(closeSettings, 900);
  }

  function initSettings() {
    els.openSettings.addEventListener("click", openSettings);
    els.closeSettings.addEventListener("click", closeSettings);
    els.connectSheet.addEventListener("click", handleConnectSheet);
    els.resetSheet.addEventListener("click", handleResetSheet);

    els.settingsDialog.addEventListener("click", (event) => {
      if (event.target === els.settingsDialog) closeSettings();
    });

    els.sheetUrlInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleConnectSheet();
      }
    });
  }

  function initRetry() {
    els.retryData.addEventListener("click", async () => {
      if (state.busy) return;
      state.busy = true;
      els.retryData.disabled = true;
      els.retryData.textContent = t("settings.retryBusy");
      await loadData();
      els.retryData.disabled = false;
      els.retryData.textContent = t("settings.retry");
      state.busy = false;
    });
  }

  /* -------------------------------- Init -------------------------------- */

  function initChips() {
    const first = state.all[0];
    if (!first) return;
    const codeChip = document.querySelector('[data-code-example="true"]');
    const nameParts = first.nama.split(/\s+/);
    const firstName = nameParts[0] || "Ahmad";

    const firstNameChip = document.querySelector('.chip[data-query="Ahmad"]');
    if (firstNameChip) {
      firstNameChip.dataset.query = firstName;
      firstNameChip.textContent = firstName;
    }

    if (codeChip && first.kode_porsi) {
      codeChip.dataset.query = first.kode_porsi;
      codeChip.textContent = first.kode_porsi;
    }

    if (els.input && !els.input.value) {
      els.input.placeholder = t("search.placeholderExample", {
        name: firstName,
        code: first.kode_porsi || "1093413261",
      });
    }
  }

  function initQueryFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q");
    if (!query) return;
    els.input.value = query;
    state.query = query.trim();
    els.clearSearch.hidden = false;
  }

  function refreshForLanguage() {
    if (state.all.length) {
      initChips();
      renderAll();
    } else {
      renderLoading();
    }
  }

  function initLanguage() {
    if (!i18n) return;

    i18n.applyLanguage(i18n.detectLanguage(), { persist: false });

    const select = document.getElementById("languageSelect");
    if (select) {
      select.value = i18n.getLanguage();
      select.addEventListener("change", () => {
        i18n.applyLanguage(select.value);
      });
    }

    document.addEventListener("haji:languagechange", refreshForLanguage);
  }

  async function init() {
    cacheElements();
    initLanguage();
    initContacts();
    initPreferences();
    initSearch();
    initCardActions();
    initDownload();
    initSettings();
    initRetry();
    renderLoading();

    initVisitorCounter();

    try {
      await loadData();
      initChips();
      initQueryFromUrl();
      if (els.input.value.trim()) {
        state.query = els.input.value.trim();
        els.clearSearch.hidden = false;
        renderResults();
      } else if (state.query) {
        renderResults();
      }
    } catch (error) {
      renderFatal(error instanceof Error ? error : new Error(t("error.genericLoad")));
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
