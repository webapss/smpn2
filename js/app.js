/* =========================================================
   SMP NEGERI 2 KRUI — app.js v2.1
========================================================= */

const DEFAULT_MALE = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 160 160\" role=\"img\" aria-label=\"Foto default laki-laki\">\n  <rect width=\"160\" height=\"160\" fill=\"#E6EFEA\"/>\n  <circle cx=\"80\" cy=\"158\" r=\"58\" fill=\"#163B3B\"/>\n  <path d=\"M58 106 L80 128 L102 106 L96 100 L64 100 Z\" fill=\"#FBFAF6\"/>\n  <path d=\"M77 112 L83 112 L84 134 L80 140 L76 134 Z\" fill=\"#C68A2E\"/>\n  <rect x=\"69\" y=\"88\" width=\"22\" height=\"18\" rx=\"8\" fill=\"#D9A886\"/>\n  <ellipse cx=\"80\" cy=\"64\" rx=\"26\" ry=\"30\" fill=\"#E2B493\"/>\n  <path d=\"M54 62 C53 38 66 28 82 28 C98 28 108 39 106 60 C103 48 94 42 82 43 C69 44 59 50 54 62 Z\" fill=\"#1C2826\"/>\n  <ellipse cx=\"70\" cy=\"65\" rx=\"2.6\" ry=\"2.8\" fill=\"#1C2826\"/>\n  <ellipse cx=\"90\" cy=\"65\" rx=\"2.6\" ry=\"2.8\" fill=\"#1C2826\"/>\n  <path d=\"M72 78 Q80 83 88 78\" fill=\"none\" stroke=\"#9B6848\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n  <ellipse cx=\"53\" cy=\"66\" rx=\"4\" ry=\"6\" fill=\"#D9A886\"/>\n  <ellipse cx=\"107\" cy=\"66\" rx=\"4\" ry=\"6\" fill=\"#D9A886\"/>\n</svg>");
const DEFAULT_FEMALE = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 160 160\" role=\"img\" aria-label=\"Foto default perempuan\">\n  <rect width=\"160\" height=\"160\" fill=\"#F2ECE0\"/>\n  <circle cx=\"80\" cy=\"158\" r=\"58\" fill=\"#1F4D4B\"/>\n  <path d=\"M40 72 C40 34 57 22 80 22 C103 22 120 34 120 72 C120 100 112 122 104 134 C94 124 86 118 80 118 C74 118 66 124 56 134 C48 122 40 100 40 72 Z\" fill=\"#C68A2E\"/>\n  <path d=\"M48 76 C48 44 61 32 80 32 C99 32 112 44 112 76 C112 96 104 112 96 118 L64 118 C56 112 48 96 48 76 Z\" fill=\"#163B3B\"/>\n  <ellipse cx=\"80\" cy=\"66\" rx=\"23\" ry=\"27\" fill=\"#E6B999\"/>\n  <ellipse cx=\"71\" cy=\"66\" rx=\"2.4\" ry=\"2.6\" fill=\"#1C2826\"/>\n  <ellipse cx=\"89\" cy=\"66\" rx=\"2.4\" ry=\"2.6\" fill=\"#1C2826\"/>\n  <path d=\"M73 79 Q80 84 87 79\" fill=\"none\" stroke=\"#9B6848\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>\n  <path d=\"M56 104 Q80 120 104 104 L98 118 Q80 128 62 118 Z\" fill=\"#D9A648\" opacity=\"0.35\"/>\n</svg>");

const PEGAWAI_PAGE_SIZE = 6;
const ALUMNI_PAGE_SIZE = 10;
const BERITA_PAGE_SIZE = 5;
const GALERI_PAGE_SIZE = 5; // maksimal 5 foto per halaman

let PENGUMUMAN_CACHE = [];
let BERITA_CACHE = [];
let GALERI_CACHE = [];
let VIDEO_CACHE = [];
let PEGAWAI_CACHE = [];
let ALUMNI_CACHE = [];
let ACTIVE_GALERI_FILTER = "Semua";
let ACTIVE_VIDEO_INDEX = 0;
let BERITA_PAGE = 1;
let GALERI_PAGE = 1;

let PEGAWAI_STATE = { jabatan: "Semua", page: 1, minimized: false };
let ALUMNI_STATE = { year: "Semua", page: 1, minimized: false };

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initTabs();
  initCalendarTabs();
  initCivitasControls();
  initPPDBForm();
  ["article-modal", "galeri-modal", "person-modal"].forEach(initModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal.is-open").forEach((m) => m.classList.remove("is-open"));
    }
  });

  if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
    ["video-layout", "pengumuman-list", "berita-list", "galeri-grid", "pegawai-list", "alumni-list", "sistem-grid", "kalender-agenda-view"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = emptyState("API_URL belum diisi di js/config.js.");
    });
    return;
  }
  loadAllData();
});

async function loadAllData() {
  try {
    const res = await fetch(API_URL + "?action=all");
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    applyMenuVisibility(data.settings || {});
    renderProfil(data.profil || {});
    renderVideo(data.video || []);
    renderPengumuman(data.pengumuman || []);
    renderBerita(data.berita || []);
    renderGaleriFilter(data.galeriLabel || []);
    renderGaleri(data.galeri || []);
    renderPegawai(data.pegawai || []);
    renderPrincipal(data.pegawai || []);
    renderAlumni(data.alumni || []);
    renderSistem(data.settings || {});
    renderKontak(data.profil || {}, data.settings || {});
    renderKalender(data.kalender || [], data.settings || {});
  } catch (err) {
    console.error("Gagal memuat data:", err);
  }
}

function applyMenuVisibility(settings) {
  const keys = ["video", "profil", "pengumuman", "berita", "galeri", "karyamurid", "ppdb", "civitas", "sistem", "kontak"];
  keys.forEach((k) => {
    const raw = settings["Menu_" + k];
    const isVisible = raw === undefined || raw === "" || String(raw).toLowerCase() !== "false";
    document.querySelectorAll('[data-menu-key="' + k + '"]').forEach((el) => {
      el.style.display = isVisible ? "" : "none";
    });
  });
}

function resolvePersonPhoto(fotoUrl, gender) {
  if (fotoUrl && String(fotoUrl).trim()) return fotoUrl;
  const g = String(gender || "").toLowerCase();
  return g === "perempuan" || g === "p" ? DEFAULT_FEMALE : DEFAULT_MALE;
}

function renderProfil(profil) {
  const setText = (id, v, fb = "") => { const el = document.getElementById(id); if (el) el.textContent = v || fb; };
  const setHTML = (id, v, fb = "") => { const el = document.getElementById(id); if (el) el.innerHTML = sanitizeHTML(v || fb); };
  setText("profil-nama-sekolah", profil.NamaSekolah, "SMP Negeri 2 Krui");
  setHTML("profil-sejarah", profil.Sejarah, "<p>Sejarah sekolah akan tampil di sini.</p>");
  setHTML("profil-visi", profil.Visi, "<p>Visi sekolah akan tampil di sini.</p>");
  setHTML("profil-misi", profil.Misi, "<p>Misi sekolah akan tampil di sini.</p>");
  document.querySelectorAll("[data-nama-sekolah]").forEach((el) => { if (profil.NamaSekolah) el.textContent = profil.NamaSekolah; });
  setText("hero-jumlah-siswa", profil.JumlahSiswa, "-");
  const logo = document.getElementById("brand-logo");
  const mark = document.getElementById("brand-mark");
  if (logo && profil.LogoURL) {
    logo.src = profil.LogoURL;
    logo.style.display = "block";
    if (mark) mark.style.display = "none";
  }
}

function extractYouTubeId(input) {
  if (!input) return "";
  const raw = String(input).trim();
  const srcMatch = raw.match(/src=["']([^"']+)["']/i);
  const candidate = srcMatch ? srcMatch[1] : raw;
  if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) return candidate;
  const m = candidate.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : "";
}

function renderVideo(list) {
  const el = document.getElementById("video-layout");
  if (!el) return;
  VIDEO_CACHE = list.filter((v) => extractYouTubeId(v.YouTubeURL));
  if (!VIDEO_CACHE.length) {
    el.className = "empty-state";
    el.textContent = "Belum ada video yang ditambahkan melalui Panel Admin.";
    return;
  }
  ACTIVE_VIDEO_INDEX = 0;
  drawVideoPlayer();
}

function drawVideoPlayer() {
  const el = document.getElementById("video-layout");
  const active = VIDEO_CACHE[ACTIVE_VIDEO_INDEX] || VIDEO_CACHE[0];
  const activeId = extractYouTubeId(active.YouTubeURL);
  el.className = "video-layout";
  el.innerHTML = `
    <div class="video-player">
      <div class="video-player__frame">
        <iframe src="https://www.youtube-nocookie.com/embed/${escapeAttr(activeId)}?rel=0" title="${escapeAttr(active.Judul)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="video-player__meta">
        <h3>${escapeHTML(active.Judul || "")}</h3>
        <p>${escapeHTML(active.Deskripsi || "")}</p>
      </div>
    </div>
    <div class="video-list">
      ${VIDEO_CACHE.map((v, idx) => {
        const vid = extractYouTubeId(v.YouTubeURL);
        return `
        <button type="button" class="video-item ${idx === ACTIVE_VIDEO_INDEX ? "is-active" : ""}" data-video-idx="${idx}">
          <img class="video-item__thumb" src="https://i.ytimg.com/vi/${escapeAttr(vid)}/mqdefault.jpg" alt="${escapeAttr(v.Judul || "")}" loading="lazy">
          <div>
            <div class="video-item__title">${escapeHTML(v.Judul || "")}</div>
            <div class="video-item__sub">${idx === ACTIVE_VIDEO_INDEX ? "Sedang dipilih" : "Putar video"}</div>
          </div>
        </button>`;
      }).join("")}
    </div>
  `;
  el.querySelectorAll("[data-video-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ACTIVE_VIDEO_INDEX = Number(btn.dataset.videoIdx);
      drawVideoPlayer();
    });
  });
}

function renderPengumuman(list) {
  const el = document.getElementById("pengumuman-list");
  if (!el) return;
  PENGUMUMAN_CACHE = list;
  if (!list.length) { el.innerHTML = emptyState("Belum ada pengumuman yang dipublikasikan."); return; }
  el.innerHTML = list.slice(0, 8).map((p) => `
    <article class="announcement-row">
      <div>
        <div class="announcement-row__meta">${escapeHTML(p.Tanggal || "")}${p.Penulis ? " · " + escapeHTML(p.Penulis) : ""}</div>
        <h3 class="announcement-row__title">${escapeHTML(p.Judul || "")}</h3>
        <p class="announcement-row__excerpt">${escapeHTML(truncate(stripHTML(p.Isi || ""), 160))}</p>
        <button type="button" class="card__more" style="margin-top:8px;" data-open-pengumuman="${escapeAttr(String(p.ID))}">Baca pengumuman →</button>
      </div>
      ${p.Gambar ? `<img class="announcement-row__thumb" src="${escapeAttr(p.Gambar)}" alt="${escapeAttr(p.Judul || "")}" loading="lazy">` : ""}
    </article>
  `).join("");
  el.querySelectorAll("[data-open-pengumuman]").forEach((btn) => {
    btn.addEventListener("click", () => openArticleModal(PENGUMUMAN_CACHE, btn.dataset.openPengumuman));
  });
}

function renderBerita(list) {
  BERITA_CACHE = Array.isArray(list) ? list : [];
  BERITA_PAGE = 1;
  drawBerita();
}

function drawBerita() {
  const el = document.getElementById("berita-list");
  const pagEl = document.getElementById("berita-pagination");
  if (!el) return;
  if (!BERITA_CACHE.length) {
    el.innerHTML = emptyState("Belum ada berita yang dipublikasikan.");
    if (pagEl) pagEl.innerHTML = "";
    return;
  }
  const totalPages = Math.max(1, Math.ceil(BERITA_CACHE.length / BERITA_PAGE_SIZE));
  BERITA_PAGE = Math.min(Math.max(1, BERITA_PAGE), totalPages);
  const start = (BERITA_PAGE - 1) * BERITA_PAGE_SIZE;
  const paged = BERITA_CACHE.slice(start, start + BERITA_PAGE_SIZE);

  el.innerHTML = paged.map((b) => `
    <article class="card card--news">
      ${b.Gambar ? `<div class="card__media"><img src="${escapeAttr(b.Gambar)}" alt="${escapeAttr(b.Judul || "")}" loading="lazy"></div>` : ""}
      <div class="card__body">
        <span class="card__date">${escapeHTML(b.Tanggal || "")}</span>
        <h3 class="card__title">${escapeHTML(b.Judul || "")}</h3>
        <p class="card__excerpt">${escapeHTML(truncate(stripHTML(b.Isi || ""), 85))}</p>
        <button type="button" class="card__more" data-open-berita="${escapeAttr(String(b.ID))}">Baca →</button>
      </div>
    </article>
  `).join("");
  el.querySelectorAll("[data-open-berita]").forEach((btn) => {
    btn.addEventListener("click", () => openArticleModal(BERITA_CACHE, btn.dataset.openBerita));
  });
  renderPaginationBar(pagEl, BERITA_PAGE, BERITA_CACHE.length, BERITA_PAGE_SIZE, "berita", (next) => {
    BERITA_PAGE = next;
    drawBerita();
  });
}

function openArticleModal(cache, id) {
  const item = cache.find((x) => String(x.ID) === String(id));
  if (!item) return;
  document.getElementById("modal-article-date").textContent = [item.Tanggal, item.Penulis].filter(Boolean).join(" · ");
  document.getElementById("modal-article-title").textContent = item.Judul || "";
  const img = document.getElementById("modal-article-img");
  if (item.Gambar) { img.src = item.Gambar; img.alt = item.Judul || ""; img.style.display = "block"; }
  else { img.style.display = "none"; }
  document.getElementById("modal-article-body").innerHTML = sanitizeHTML(item.Isi || "");
  document.getElementById("article-modal").classList.add("is-open");
}

function renderGaleri(list) { GALERI_CACHE = list; GALERI_PAGE = 1; renderGaleriGrid(); }
function renderGaleriGrid() {
  const el = document.getElementById("galeri-grid");
  const pagEl = document.getElementById("galeri-pagination");
  if (!el) return;
  const filtered = ACTIVE_GALERI_FILTER === "Semua" ? GALERI_CACHE : GALERI_CACHE.filter((g) => g.Kategori === ACTIVE_GALERI_FILTER);
  if (!filtered.length) {
    el.innerHTML = emptyState("Belum ada foto pada kategori ini.");
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / GALERI_PAGE_SIZE));
  GALERI_PAGE = Math.min(Math.max(1, GALERI_PAGE), totalPages);
  const start = (GALERI_PAGE - 1) * GALERI_PAGE_SIZE;
  const paged = filtered.slice(start, start + GALERI_PAGE_SIZE);

  el.innerHTML = paged.map((g) => `
    <figure class="card galeri-item" data-open-galeri="${escapeAttr(String(g.ID))}" tabindex="0" role="button">
      <div class="card__media"><img src="${escapeAttr(g.URLGambar || "")}" alt="${escapeAttr(g.Judul || "")}" loading="lazy"></div>
      <figcaption class="galeri__caption">${escapeHTML(g.Judul || "")}</figcaption>
    </figure>
  `).join("");
  el.querySelectorAll("[data-open-galeri]").forEach((card) => {
    card.addEventListener("click", () => {
      const item = GALERI_CACHE.find((g) => String(g.ID) === card.dataset.openGaleri);
      if (!item || !item.URLGambar) return;
      document.getElementById("modal-galeri-img").src = item.URLGambar;
      document.getElementById("modal-galeri-caption").textContent = [item.Judul, item.Kategori].filter(Boolean).join(" · ");
      document.getElementById("galeri-modal").classList.add("is-open");
    });
  });

  renderPaginationBar(pagEl, GALERI_PAGE, filtered.length, GALERI_PAGE_SIZE, "foto", (next) => {
    GALERI_PAGE = next;
    renderGaleriGrid();
  });
}

function renderGaleriFilter(labels) {
  const el = document.getElementById("galeri-filter");
  if (!el || !labels.length) return;
  const names = ["Semua", ...labels.map((l) => l.Nama).filter(Boolean)];
  el.innerHTML = names.map((n) => `<button type="button" class="${n === ACTIVE_GALERI_FILTER ? "is-active" : ""}" data-filter="${escapeAttr(n)}">${escapeHTML(n)}</button>`).join("");
  el.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ACTIVE_GALERI_FILTER = btn.dataset.filter;
      GALERI_PAGE = 1;
      el.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b.dataset.filter === ACTIVE_GALERI_FILTER));
      renderGaleriGrid();
    });
  });
}

function initCivitasControls() {
  const pSelect = document.getElementById("pegawai-jabatan-filter");
  if (pSelect) pSelect.addEventListener("change", () => { PEGAWAI_STATE.jabatan = pSelect.value; PEGAWAI_STATE.page = 1; drawPegawai(); });
  const pToggle = document.getElementById("pegawai-toggle-btn");
  if (pToggle) pToggle.addEventListener("click", () => { PEGAWAI_STATE.minimized = !PEGAWAI_STATE.minimized; drawPegawai(); });

  const aSelect = document.getElementById("alumni-year-filter");
  if (aSelect) aSelect.addEventListener("change", () => { ALUMNI_STATE.year = aSelect.value; ALUMNI_STATE.page = 1; drawAlumni(); });
  const aToggle = document.getElementById("alumni-toggle-btn");
  if (aToggle) aToggle.addEventListener("click", () => { ALUMNI_STATE.minimized = !ALUMNI_STATE.minimized; drawAlumni(); });
}

function renderPegawai(list) {
  PEGAWAI_CACHE = Array.isArray(list) ? list : [];
  const sel = document.getElementById("pegawai-jabatan-filter");
  if (sel) {
    const jabs = Array.from(new Set(PEGAWAI_CACHE.map((p) => String(p.Jabatan || "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, "id"));
    sel.innerHTML = '<option value="Semua">Semua Jabatan</option>' + jabs.map((j) => `<option value="${escapeAttr(j)}">${escapeHTML(j)}</option>`).join("");
    sel.value = jabs.includes(PEGAWAI_STATE.jabatan) ? PEGAWAI_STATE.jabatan : "Semua";
    PEGAWAI_STATE.jabatan = sel.value;
  }
  drawPegawai();
}

function drawPegawai() {
  const listEl = document.getElementById("pegawai-list");
  const pagEl = document.getElementById("pegawai-pagination");
  const countEl = document.getElementById("pegawai-count");
  const toggleBtn = document.getElementById("pegawai-toggle-btn");
  if (!listEl) return;

  const filtered = PEGAWAI_STATE.jabatan === "Semua"
    ? PEGAWAI_CACHE
    : PEGAWAI_CACHE.filter((p) => String(p.Jabatan || "").trim() === PEGAWAI_STATE.jabatan);

  if (countEl) countEl.textContent = filtered.length + " pegawai";
  if (toggleBtn) toggleBtn.textContent = PEGAWAI_STATE.minimized ? "Tampilkan Daftar" : "Sembunyikan Daftar";

  if (PEGAWAI_STATE.minimized) {
    listEl.className = "";
    listEl.innerHTML = '<div class="civitas-collapsed">Daftar pegawai sedang diperkecil (' + filtered.length + ' data). Klik <strong>Tampilkan Daftar</strong> untuk melihat.</div>';
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  listEl.className = "grid grid--3";
  if (!filtered.length) {
    listEl.innerHTML = emptyState("Data pegawai belum tersedia untuk filter ini.");
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PEGAWAI_PAGE_SIZE));
  PEGAWAI_STATE.page = Math.min(Math.max(1, PEGAWAI_STATE.page), totalPages);
  const start = (PEGAWAI_STATE.page - 1) * PEGAWAI_PAGE_SIZE;
  const paged = filtered.slice(start, start + PEGAWAI_PAGE_SIZE);

  listEl.innerHTML = paged.map((p) => {
    const photo = resolvePersonPhoto(p.FotoURL, p.JenisKelamin);
    return `
    <button type="button" class="person-card" data-open-pegawai="${escapeAttr(String(p.ID))}">
      <div class="person-card__photo"><img src="${escapeAttr(photo)}" alt="${escapeAttr(p.Nama || "")}"></div>
      <div>
        <div class="person-card__name">${escapeHTML(p.Nama || "")}</div>
        <div class="person-card__meta">${escapeHTML(p.Jabatan || "")}</div>
        <div class="person-card__hint">Klik lihat foto</div>
      </div>
    </button>`;
  }).join("");

  listEl.querySelectorAll("[data-open-pegawai]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PEGAWAI_CACHE.find((x) => String(x.ID) === btn.dataset.openPegawai);
      if (!p) return;
      openPersonModal({
        kicker: "Pegawai · " + (p.JenisKelamin || "Laki-laki"),
        name: p.Nama,
        meta: p.Jabatan || "",
        sub: p.NIP && p.NIP !== "-" ? "NIP: " + p.NIP : "",
        photo: resolvePersonPhoto(p.FotoURL, p.JenisKelamin),
        quote: ""
      });
    });
  });

  renderPaginationBar(pagEl, PEGAWAI_STATE.page, filtered.length, PEGAWAI_PAGE_SIZE, "pegawai", (next) => {
    PEGAWAI_STATE.page = next;
    drawPegawai();
  });
}

function renderAlumni(list) {
  ALUMNI_CACHE = Array.isArray(list) ? list : [];
  const sel = document.getElementById("alumni-year-filter");
  if (sel) {
    const years = Array.from(new Set(ALUMNI_CACHE.map((a) => String(a.TahunLulus || "").trim()).filter(Boolean))).sort((a, b) => Number(b) - Number(a));
    sel.innerHTML = '<option value="Semua">Semua Angkatan</option>' + years.map((y) => `<option value="${escapeAttr(y)}">Angkatan ${escapeHTML(y)}</option>`).join("");
    sel.value = years.includes(ALUMNI_STATE.year) ? ALUMNI_STATE.year : "Semua";
    ALUMNI_STATE.year = sel.value;
  }
  drawAlumni();
}

function drawAlumni() {
  const listEl = document.getElementById("alumni-list");
  const pagEl = document.getElementById("alumni-pagination");
  const countEl = document.getElementById("alumni-count");
  const toggleBtn = document.getElementById("alumni-toggle-btn");
  if (!listEl) return;

  const filtered = ALUMNI_STATE.year === "Semua"
    ? ALUMNI_CACHE
    : ALUMNI_CACHE.filter((a) => String(a.TahunLulus || "").trim() === ALUMNI_STATE.year);

  if (countEl) countEl.textContent = filtered.length + " alumni";
  if (toggleBtn) toggleBtn.textContent = ALUMNI_STATE.minimized ? "Tampilkan Daftar" : "Sembunyikan Daftar";

  if (ALUMNI_STATE.minimized) {
    listEl.className = "";
    listEl.innerHTML = '<div class="civitas-collapsed">Daftar alumni sedang diperkecil (' + filtered.length + ' data). Klik <strong>Tampilkan Daftar</strong> untuk melihat.</div>';
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  listEl.className = "grid grid--3";
  if (!filtered.length) {
    listEl.innerHTML = emptyState("Data alumni belum tersedia untuk angkatan ini.");
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / ALUMNI_PAGE_SIZE));
  ALUMNI_STATE.page = Math.min(Math.max(1, ALUMNI_STATE.page), totalPages);
  const start = (ALUMNI_STATE.page - 1) * ALUMNI_PAGE_SIZE;
  const paged = filtered.slice(start, start + ALUMNI_PAGE_SIZE);

  listEl.innerHTML = paged.map((a) => {
    const photo = resolvePersonPhoto(a.FotoURL, a.JenisKelamin);
    return `
    <button type="button" class="person-card" data-open-alumni="${escapeAttr(String(a.ID))}">
      <div class="person-card__photo"><img src="${escapeAttr(photo)}" alt="${escapeAttr(a.Nama || "")}"></div>
      <div>
        <div class="person-card__name">${escapeHTML(a.Nama || "")}</div>
        <div class="person-card__meta">Lulus ${escapeHTML(String(a.TahunLulus || ""))} · ${escapeHTML(a.KeteranganSaatIni || "")}</div>
        <div class="person-card__hint">Lihat foto &amp; testimoni</div>
      </div>
    </button>`;
  }).join("");

  listEl.querySelectorAll("[data-open-alumni]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const a = ALUMNI_CACHE.find((x) => String(x.ID) === btn.dataset.openAlumni);
      if (!a) return;
      openPersonModal({
        kicker: "Alumni · Angkatan " + (a.TahunLulus || "-"),
        name: a.Nama,
        meta: a.KeteranganSaatIni || "",
        sub: a.JenisKelamin || "",
        photo: resolvePersonPhoto(a.FotoURL, a.JenisKelamin),
        quote: a.Testimoni || ""
      });
    });
  });

  renderPaginationBar(pagEl, ALUMNI_STATE.page, filtered.length, ALUMNI_PAGE_SIZE, "alumni", (next) => {
    ALUMNI_STATE.page = next;
    drawAlumni();
  });
}

function renderPaginationBar(container, currentPage, total, pageSize, label, onChange) {
  if (!container) return;
  if (total <= pageSize) {
    container.innerHTML = "<span>Menampilkan " + total + " " + escapeHTML(label) + ".</span>";
    return;
  }
  const totalPages = Math.ceil(total / pageSize);
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(total, currentPage * pageSize);
  let btns = '<button type="button" class="pagination__btn" data-pg="' + (currentPage - 1) + '"' + (currentPage <= 1 ? " disabled" : "") + '>‹ Sebelumnya</button>';
  for (let p = 1; p <= totalPages; p++) {
    btns += '<button type="button" class="pagination__btn' + (p === currentPage ? " is-active" : "") + '" data-pg="' + p + '">' + p + '</button>';
  }
  btns += '<button type="button" class="pagination__btn" data-pg="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? " disabled" : "") + '>Berikutnya ›</button>';
  container.innerHTML = '<span>Menampilkan <strong>' + start + '–' + end + '</strong> dari <strong>' + total + '</strong> ' + escapeHTML(label) + ' (maks. ' + pageSize + '/halaman)</span><div class="pagination__btns">' + btns + '</div>';
  container.querySelectorAll("[data-pg]").forEach((b) => {
    b.addEventListener("click", () => {
      const target = Number(b.dataset.pg);
      if (!b.disabled && target >= 1 && target <= totalPages) onChange(target);
    });
  });
}

function openPersonModal(info) {
  document.getElementById("modal-person-kicker").textContent = info.kicker || "";
  document.getElementById("modal-person-name").textContent = info.name || "";
  document.getElementById("modal-person-meta").textContent = info.meta || "";
  document.getElementById("modal-person-sub").textContent = info.sub || "";
  const img = document.getElementById("modal-person-img");
  img.src = info.photo || DEFAULT_MALE;
  img.alt = info.name || "";
  const quoteEl = document.getElementById("modal-person-quote");
  if (info.quote) {
    quoteEl.textContent = "“" + info.quote + "”";
    quoteEl.style.display = "block";
  } else {
    quoteEl.style.display = "none";
  }
  document.getElementById("person-modal").classList.add("is-open");
}

function renderPrincipal(pegawaiList) {
  const el = document.getElementById("profil-leader");
  if (!el) return;
  const kepsek = pegawaiList.find((p) => String(p.Jabatan || "").toLowerCase().includes("kepala sekolah"));
  if (!kepsek) { el.style.display = "none"; return; }
  document.getElementById("leader-photo").src = resolvePersonPhoto(kepsek.FotoURL, kepsek.JenisKelamin);
  document.getElementById("leader-name").textContent = kepsek.Nama || "";
  document.getElementById("leader-jabatan").textContent = kepsek.Jabatan || "";
  el.style.display = "flex";
}

function renderSistem(settings) {
  const el = document.getElementById("sistem-grid");
  if (!el) return;
  const items = [
    { label: "Presensi Guru", url: safeUrl(settings.LinkPresensiGuru), desc: "Kehadiran guru & staf digital." },
    { label: "e-Rapor", url: safeUrl(settings.LinkERapor), desc: "Pengolahan nilai & rapor siswa." },
    { label: "Browser Ujian", url: safeUrl(settings.LinkUjian), desc: "Ujian sekolah berbasis komputer." },
    { label: "e-Learning", url: safeUrl(settings.LinkELearning), desc: "Materi, tugas & belajar daring." },
    { label: "SPMB", url: safeUrl(settings.LinkSPMB), desc: "Seleksi Penerimaan Murid Baru." }
  ].filter((i) => i.url);
  if (!items.length) { el.innerHTML = emptyState("Tautan sistem belum diisi di menu admin."); return; }
  el.innerHTML = items.map((i) => `
    <a class="sistem__card" href="${escapeAttr(i.url)}" target="_blank" rel="noopener">
      <b>${escapeHTML(i.label)}</b><span>${escapeHTML(i.desc)}</span><em>Buka →</em>
    </a>`).join("");
}

function extractSafeEmbedSrc(value, hosts) {
  if (!value) return "";
  const str = String(value).trim();
  const match = str.match(/src=["']([^"']+)["']/i);
  const urlStr = match ? match[1] : str;
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "https:") return "";
    if (!hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) return "";
    return u.toString();
  } catch { return ""; }
}

function renderKontak(profil, settings) {
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v || "-"; };
  setText("kontak-alamat", profil.Alamat);
  setText("kontak-telepon", profil.Telepon);
  setText("kontak-email", profil.Email);

  const mapEl = document.getElementById("kontak-map");
  const mapSrc = extractSafeEmbedSrc(settings.GoogleMapsEmbedURL, ["google.com", "maps.google.com", "www.google.com"]);
  if (mapEl) {
    mapEl.innerHTML = mapSrc
      ? `<iframe src="${escapeAttr(mapSrc)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Lokasi sekolah"></iframe>`
      : emptyState("Peta tampil setelah URL Google Maps diisi di Admin.");
  }

  const sosial = document.getElementById("sosial-links");
  if (sosial) {
    const links = [
      { label: "Instagram", url: safeUrl(settings.Instagram) },
      { label: "Facebook", url: safeUrl(settings.Facebook) },
      { label: "YouTube", url: safeUrl(settings.YouTube) }
    ].filter((l) => l.url);
    sosial.innerHTML = links.map((l) => `<a href="${escapeAttr(l.url)}" target="_blank" rel="noopener">${l.label}</a>`).join("");
  }
}

function renderKalender(events, settings) {
  const agendaEl = document.getElementById("kalender-agenda-view");
  if (agendaEl) {
    if (!events.length) {
      agendaEl.innerHTML = emptyState("Belum ada agenda kegiatan di kalender sekolah.");
    } else {
      agendaEl.innerHTML = `<div class="kalender-list">${events.map((k) => `
        <div class="kalender-card">
          <div class="kalender-card__date">${escapeHTML(k.TanggalMulai)}${k.TanggalSelesai && k.TanggalSelesai !== k.TanggalMulai ? " – " + escapeHTML(k.TanggalSelesai) : ""}</div>
          <div class="kalender-card__title">${escapeHTML(k.Judul || "")}</div>
          <div class="kalender-card__meta">${[k.Waktu, k.Lokasi].filter(Boolean).map(escapeHTML).join(" · ")}</div>
          ${k.Keterangan ? `<div class="richtext-output" style="font-size:0.86rem;margin-top:8px;">${sanitizeHTML(k.Keterangan)}</div>` : ""}
        </div>`).join("")}</div>`;
    }
  }

  const embedEl = document.getElementById("kalender-embed-view");
  const calSrc = extractSafeEmbedSrc(settings.GoogleCalendarEmbedURL, ["calendar.google.com", "www.google.com"]);
  if (embedEl) {
    embedEl.innerHTML = calSrc
      ? `<div class="kalender-embed"><iframe src="${escapeAttr(calSrc)}" loading="lazy" title="Google Calendar Sekolah"></iframe></div>`
      : emptyState("Google Calendar tampil setelah URL embed diisi di Admin (Profil & Kontak).");
  }
}

function initNav() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("is-open"));
  links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => links.classList.remove("is-open")));
}

function initTabs() {
  const btns = document.querySelectorAll("#civitas .tabs button");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      btns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      document.querySelectorAll("#civitas .tab-panel").forEach((p) => p.classList.remove("is-active"));
      document.getElementById(btn.dataset.tab).classList.add("is-active");
    });
  });
}

function initCalendarTabs() {
  const btns = document.querySelectorAll("[data-cal-tab]");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      btns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      document.getElementById("kalender-agenda-view").style.display = btn.dataset.calTab === "agenda" ? "block" : "none";
      document.getElementById("kalender-embed-view").style.display = btn.dataset.calTab === "embed" ? "block" : "none";
    });
  });
}

function initModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.querySelectorAll("[data-modal-close]").forEach((el) => el.addEventListener("click", () => modal.classList.remove("is-open")));
}

function initPPDBForm() {
  const form = document.getElementById("ppdb-form");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const msg = document.getElementById("ppdb-msg");
    msg.textContent = "";
    msg.className = "form__msg";
    btn.disabled = true;
    btn.textContent = "Mengirim…";
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "ppdb",
          namaLengkap: form.namaLengkap.value.trim(),
          nisn: form.nisn.value.trim(),
          asalSekolah: form.asalSekolah.value.trim(),
          namaOrtu: form.namaOrtu.value.trim(),
          noHp: form.noHp.value.trim(),
          alamat: form.alamat.value.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        msg.textContent = "Pendaftaran berhasil dikirim. Terima kasih!";
        msg.classList.add("form__msg--ok");
        form.reset();
      } else { throw new Error(data.message || "Gagal mengirim."); }
    } catch (err) {
      msg.textContent = "Gagal mengirim: " + err.message;
      msg.classList.add("form__msg--err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Kirim Pendaftaran";
    }
  });
}

function sanitizeHTML(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) el.removeAttribute(attr.name);
      if (name === "href" && !safeUrl(attr.value)) el.removeAttribute(attr.name);
      if (name === "style" && /url\s*\(|expression\s*\(/i.test(attr.value)) el.removeAttribute(attr.name);
    });
  });
  return doc.body.innerHTML;
}

function safeUrl(val) {
  try {
    const u = new URL(String(val || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch { return ""; }
}
function emptyState(text) { return '<div class="empty-state">' + escapeHTML(text) + "</div>"; }
function stripHTML(html) { const d = document.createElement("div"); d.innerHTML = sanitizeHTML(html); return d.textContent || ""; }
function truncate(s, n) { return s.length > n ? s.slice(0, n).trim() + "…" : s; }
function escapeHTML(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function escapeAttr(s) { return escapeHTML(s).replace(/"/g, "&quot;"); }
