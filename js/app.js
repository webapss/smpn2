/* =========================================================
   WEBSITE SEKOLAH — app.js
   Semua konten dinamis diambil dari Google Apps Script (API_URL
   didefinisikan di config.js) yang membaca data dari Google Sheets.
========================================================= */

let BERITA_CACHE = [];
let GALERI_CACHE = [];
let ACTIVE_GALERI_FILTER = "Semua";

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initTabs();
  initPPDBForm();
  initModal("berita-modal");
  initModal("galeri-modal");
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal.is-open").forEach((m) => m.classList.remove("is-open"));
    }
  });

  if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
    console.warn("API_URL belum diisi di js/config.js — konten dinamis tidak akan dimuat.");
    showConfigWarning();
    return;
  }

  loadAllData();
});

function showConfigWarning() {
  const ids = ["berita-list", "galeri-grid", "pegawai-list", "alumni-list", "sistem-grid"];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = emptyState("Konten belum tersedia. Sambungkan API_URL di js/config.js ke Web App Apps Script Anda.");
    }
  });
}

function emptyState(text) {
  return `<div class="empty-state">${escapeHTML(text)}</div>`;
}

async function loadAllData() {
  try {
    const res = await fetch(`${API_URL}?action=all`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    renderProfil(data.profil || {});
    renderBerita(data.berita || []);
    renderGaleriFilter(data.galeriLabel || []);
    renderGaleri(data.galeri || []);
    renderPegawai(data.pegawai || []);
    renderPrincipal(data.pegawai || []);
    renderAlumni(data.alumni || []);
    renderSistem(data.settings || {});
    renderKontak(data.profil || {}, data.settings || {});
  } catch (err) {
    console.error("Gagal memuat data:", err);
  }
}

/* ---------------- NAV ---------------- */
function initNav() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    links.classList.toggle("is-open");
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => links.classList.remove("is-open"))
  );
}

/* ---------------- TABS (Civitas) ---------------- */
function initTabs() {
  const tabButtons = document.querySelectorAll(".tabs button");
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("is-active"));
      document.getElementById(btn.dataset.tab).classList.add("is-active");
    });
  });
}

/* ---------------- RENDER: PROFIL ---------------- */
function renderProfil(profil) {
  const setText = (id, value, fallback = "") => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || fallback;
  };
  // Sejarah/Visi/Misi disimpan sebagai HTML (dari editor rich text di admin),
  // jadi dirender dengan innerHTML, bukan textContent, agar format tampil rapi.
  const setHTML = (id, value, fallback = "") => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = value || fallback;
  };
  setText("profil-nama-sekolah", profil.NamaSekolah, "Nama Sekolah");
  setHTML("profil-sejarah", profil.Sejarah, "<p>Sejarah sekolah akan tampil di sini.</p>");
  setHTML("profil-visi", profil.Visi, "<p>Visi sekolah akan tampil di sini.</p>");
  setHTML("profil-misi", profil.Misi, "<p>Misi sekolah akan tampil di sini.</p>");

  document.querySelectorAll("[data-nama-sekolah]").forEach((el) => {
    el.textContent = profil.NamaSekolah || el.textContent;
  });

  const heroSiswa = document.getElementById("hero-jumlah-siswa");
  if (heroSiswa) heroSiswa.textContent = profil.JumlahSiswa || "–";

  const brandLogo = document.getElementById("brand-logo");
  const brandMark = document.getElementById("brand-mark");
  if (brandLogo) {
    if (profil.LogoURL) {
      brandLogo.src = profil.LogoURL;
      brandLogo.style.display = "block";
      if (brandMark) brandMark.style.display = "none";
    } else {
      brandLogo.style.display = "none";
      if (brandMark) brandMark.style.display = "flex";
    }
  }
}

/* ---------------- RENDER: BERITA ---------------- */
function renderBerita(list) {
  const el = document.getElementById("berita-list");
  if (!el) return;
  BERITA_CACHE = list;
  if (!list.length) {
    el.innerHTML = emptyState("Belum ada berita yang dipublikasikan.");
    return;
  }
  el.innerHTML = list.slice(0, 6).map((b) => {
    const excerpt = truncate(stripHTML(b.Isi || ""), 110);
    return `
    <article class="card">
      <div class="card__media">
        ${b.Gambar ? `<img src="${escapeAttr(b.Gambar)}" alt="${escapeAttr(b.Judul || "")}" loading="lazy" onerror="this.parentElement.style.display='none'">` : ""}
      </div>
      <div class="card__body">
        <span class="card__date">${escapeHTML(b.Tanggal || "")}</span>
        <h3 class="card__title">${escapeHTML(b.Judul || "")}</h3>
        <p class="card__excerpt">${escapeHTML(excerpt)}</p>
        <button type="button" class="card__more" data-open-berita="${escapeAttr(String(b.ID))}">Baca selengkapnya →</button>
      </div>
    </article>
  `;
  }).join("");

  el.querySelectorAll("[data-open-berita]").forEach((btn) =>
    btn.addEventListener("click", () => openBeritaModal(btn.dataset.openBerita))
  );
}

function stripHTML(html) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

function initModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.querySelectorAll("[data-modal-close]").forEach((el) =>
    el.addEventListener("click", () => modal.classList.remove("is-open"))
  );
}

function openBeritaModal(id) {
  const item = BERITA_CACHE.find((b) => String(b.ID) === String(id));
  if (!item) return;
  document.getElementById("modal-berita-date").textContent = item.Tanggal || "";
  document.getElementById("modal-berita-title").textContent = item.Judul || "";
  document.getElementById("modal-berita-body").innerHTML = item.Isi || "";
  document.getElementById("berita-modal").classList.add("is-open");
}

/* ---------------- RENDER: GALERI ---------------- */
function renderGaleri(list) {
  GALERI_CACHE = list;
  renderGaleriGrid();
}

function renderGaleriGrid() {
  const el = document.getElementById("galeri-grid");
  if (!el) return;
  const filtered = ACTIVE_GALERI_FILTER === "Semua"
    ? GALERI_CACHE
    : GALERI_CACHE.filter((g) => g.Kategori === ACTIVE_GALERI_FILTER);

  if (!filtered.length) {
    el.innerHTML = emptyState(GALERI_CACHE.length ? "Belum ada foto untuk label ini." : "Belum ada foto kegiatan yang diunggah.");
    return;
  }

  el.innerHTML = filtered.slice(0, 24).map((g) => `
    <figure class="card galeri-item" data-open-galeri="${escapeAttr(String(g.ID))}" tabindex="0" role="button" aria-label="Lihat foto ${escapeAttr(g.Judul || "")}">
      <div class="card__media">
        ${g.URLGambar ? `<img src="${escapeAttr(g.URLGambar)}" alt="${escapeAttr(g.Judul || "")}" loading="lazy" onerror="this.parentElement.style.display='none'">` : ""}
      </div>
      <figcaption class="galeri__caption">${escapeHTML(g.Judul || "")}</figcaption>
    </figure>
  `).join("");

  el.querySelectorAll("[data-open-galeri]").forEach((card) => {
    card.addEventListener("click", () => openGaleriModal(card.dataset.openGaleri));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openGaleriModal(card.dataset.openGaleri);
      }
    });
  });
}

function renderGaleriFilter(labels) {
  const el = document.getElementById("galeri-filter");
  if (!el) return;
  if (!labels.length) {
    el.innerHTML = "";
    return;
  }
  const names = ["Semua", ...labels.map((l) => l.Nama).filter(Boolean)];
  el.innerHTML = names.map((n) => `
    <button type="button" class="${n === ACTIVE_GALERI_FILTER ? "is-active" : ""}" data-filter="${escapeAttr(n)}">${escapeHTML(n)}</button>
  `).join("");

  el.querySelectorAll("[data-filter]").forEach((btn) =>
    btn.addEventListener("click", () => {
      ACTIVE_GALERI_FILTER = btn.dataset.filter;
      el.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b.dataset.filter === ACTIVE_GALERI_FILTER));
      renderGaleriGrid();
    })
  );
}

function openGaleriModal(id) {
  const item = GALERI_CACHE.find((g) => String(g.ID) === String(id));
  if (!item || !item.URLGambar) return;
  const img = document.getElementById("modal-galeri-img");
  img.src = item.URLGambar;
  img.alt = item.Judul || "";
  document.getElementById("modal-galeri-caption").textContent = [item.Judul, item.Kategori].filter(Boolean).join(" · ");
  document.getElementById("galeri-modal").classList.add("is-open");
}

/* ---------------- RENDER: PEGAWAI & ALUMNI ---------------- */
function renderPegawai(list) {
  const el = document.getElementById("pegawai-list");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = emptyState("Data pegawai belum tersedia.");
    return;
  }
  el.innerHTML = list.map((p) => `
    <div class="person-card">
      <div class="person-card__photo">
        ${p.FotoURL ? `<img src="${escapeAttr(p.FotoURL)}" alt="${escapeAttr(p.Nama || "")}" loading="lazy" onerror="this.style.display='none'">` : ""}
      </div>
      <div>
        <div class="person-card__name">${escapeHTML(p.Nama || "")}</div>
        <div class="person-card__meta">${escapeHTML(p.Jabatan || "")}</div>
      </div>
    </div>
  `).join("");
}

function renderAlumni(list) {
  const el = document.getElementById("alumni-list");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = emptyState("Data alumni belum tersedia.");
    return;
  }
  el.innerHTML = list.map((a) => `
    <div class="person-card">
      <div class="person-card__photo">
        ${a.FotoURL ? `<img src="${escapeAttr(a.FotoURL)}" alt="${escapeAttr(a.Nama || "")}" loading="lazy" onerror="this.style.display='none'">` : ""}
      </div>
      <div>
        <div class="person-card__name">${escapeHTML(a.Nama || "")}</div>
        <div class="person-card__meta">Lulus ${escapeHTML(String(a.TahunLulus || ""))} · ${escapeHTML(a.KeteranganSaatIni || "")}</div>
      </div>
    </div>
  `).join("");
}

// Foto kepala sekolah tidak diunggah terpisah — diambil otomatis dari data
// Pegawai yang Jabatan-nya mengandung "kepala sekolah". Jadi cukup kelola
// satu data di menu Pegawai, tidak perlu unggah foto dua kali.
function renderPrincipal(pegawaiList) {
  const el = document.getElementById("profil-leader");
  if (!el) return;
  const kepsek = pegawaiList.find((p) => String(p.Jabatan || "").toLowerCase().includes("kepala sekolah"));
  if (!kepsek) {
    el.style.display = "none";
    return;
  }
  const photo = document.getElementById("leader-photo");
  photo.src = kepsek.FotoURL || "";
  photo.style.display = kepsek.FotoURL ? "block" : "none";
  document.getElementById("leader-name").textContent = kepsek.Nama || "";
  document.getElementById("leader-jabatan").textContent = kepsek.Jabatan || "";
  el.style.display = "flex";
}

/* ---------------- RENDER: SISTEM AKSES ---------------- */
function renderSistem(settings) {
  const el = document.getElementById("sistem-grid");
  if (!el) return;
  const items = [
    { label: "Presensi Guru", url: settings.LinkPresensiGuru, desc: "Rekam kehadiran pegawai secara digital." },
    { label: "e-Rapor", url: settings.LinkERapor, desc: "Akses nilai dan rapor Kurikulum Merdeka." },
    { label: "Browser Ujian", url: settings.LinkUjian, desc: "Portal ujian sekolah berbasis komputer." }
  ].filter((i) => i.url);

  if (!items.length) {
    el.innerHTML = emptyState("Tautan sistem belum diisi di menu admin (Profil & Kontak).");
    return;
  }

  el.innerHTML = items.map((i) => `
    <a class="sistem__card" href="${escapeAttr(i.url)}" target="_blank" rel="noopener">
      <b>${escapeHTML(i.label)}</b>
      <span>${escapeHTML(i.desc)}</span>
      <em>Buka sistem →</em>
    </a>
  `).join("");
}

// Admin kadang menempel seluruh kode <iframe ...> dari tombol "Embed a map"
// Google, bukan cuma URL-nya — fungsi ini menangani keduanya.
function extractMapSrc(value) {
  if (!value) return "";
  const str = String(value).trim();
  const match = str.match(/src=["']([^"']+)["']/i);
  const url = match ? match[1] : str;
  return /^https?:\/\//i.test(url) ? url : "";
}

/* ---------------- RENDER: KONTAK ---------------- */
function renderKontak(profil, settings) {
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "-";
  };
  setText("kontak-alamat", profil.Alamat);
  setText("kontak-telepon", profil.Telepon);
  setText("kontak-email", profil.Email);

  const mapEl = document.getElementById("kontak-map");
  const mapSrc = extractMapSrc(settings.GoogleMapsEmbedURL);
  if (mapEl) {
    mapEl.innerHTML = mapSrc
      ? `<iframe src="${escapeAttr(mapSrc)}" loading="lazy" allow="fullscreen" referrerpolicy="no-referrer-when-downgrade" title="Lokasi sekolah"></iframe>`
      : emptyState("Peta akan tampil setelah URL Google Maps diisi di menu admin (Profil & Kontak).");
  }

  const sosial = document.getElementById("sosial-links");
  if (sosial) {
    const links = [];
    if (settings.Instagram) links.push({ icon: "IG", url: settings.Instagram });
    if (settings.Facebook) links.push({ icon: "FB", url: settings.Facebook });
    if (settings.YouTube) links.push({ icon: "YT", url: settings.YouTube });
    sosial.innerHTML = links.map((l) => `<a href="${escapeAttr(l.url)}" target="_blank" rel="noopener">${l.icon}</a>`).join("");
  }
}

/* ---------------- FORM PPDB ---------------- */
function initPPDBForm() {
  const form = document.getElementById("ppdb-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const msg = document.getElementById("ppdb-msg");
    msg.textContent = "";
    msg.className = "form__msg";

    if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
      msg.textContent = "Formulir belum tersambung ke server. Hubungi admin.";
      msg.classList.add("form__msg--err");
      return;
    }

    const payload = {
      action: "ppdb",
      namaLengkap: form.namaLengkap.value.trim(),
      nisn: form.nisn.value.trim(),
      asalSekolah: form.asalSekolah.value.trim(),
      namaOrtu: form.namaOrtu.value.trim(),
      noHp: form.noHp.value.trim(),
      alamat: form.alamat.value.trim()
    };

    btn.disabled = true;
    btn.textContent = "Mengirim...";

    try {
      // Content-Type text/plain dipakai agar browser TIDAK mengirim
      // preflight OPTIONS (Apps Script tidak menanganinya dengan baik).
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        msg.textContent = "Pendaftaran berhasil dikirim. Terima kasih!";
        msg.classList.add("form__msg--ok");
        form.reset();
      } else {
        throw new Error(data.message || "Terjadi kesalahan.");
      }
    } catch (err) {
      msg.textContent = "Gagal mengirim formulir: " + err.message;
      msg.classList.add("form__msg--err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Kirim Pendaftaran";
    }
  });
}

/* ---------------- UTIL ---------------- */
function truncate(str, n) {
  return str.length > n ? str.slice(0, n).trim() + "…" : str;
}
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function escapeAttr(str) {
  return escapeHTML(str).replace(/"/g, "&quot;");
}
