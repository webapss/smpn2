/* =========================================================
   WEBSITE SEKOLAH — app.js
   Semua konten dinamis diambil dari Google Apps Script (API_URL
   didefinisikan di config.js) yang membaca data dari Google Sheets.
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initTabs();
  initPPDBForm();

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
    renderGaleri(data.galeri || []);
    renderPegawai(data.pegawai || []);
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
  setText("profil-nama-sekolah", profil.NamaSekolah, "Nama Sekolah");
  setText("profil-sejarah", profil.Sejarah, "Sejarah sekolah akan tampil di sini.");
  setText("profil-visi", profil.Visi, "Visi sekolah akan tampil di sini.");
  setText("profil-misi", profil.Misi, "Misi sekolah akan tampil di sini.");

  document.querySelectorAll("[data-nama-sekolah]").forEach((el) => {
    el.textContent = profil.NamaSekolah || el.textContent;
  });
}

/* ---------------- RENDER: BERITA ---------------- */
function renderBerita(list) {
  const el = document.getElementById("berita-list");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = emptyState("Belum ada berita yang dipublikasikan.");
    return;
  }
  el.innerHTML = list.slice(0, 6).map((b) => `
    <article class="card">
      <div class="card__media">
        ${b.Gambar ? `<img src="${escapeAttr(b.Gambar)}" alt="${escapeAttr(b.Judul || "")}" loading="lazy">` : ""}
      </div>
      <div class="card__body">
        <span class="card__date">${escapeHTML(b.Tanggal || "")}</span>
        <h3 class="card__title">${escapeHTML(b.Judul || "")}</h3>
        <p class="card__excerpt">${escapeHTML(truncate(b.Isi || "", 110))}</p>
      </div>
    </article>
  `).join("");
}

/* ---------------- RENDER: GALERI ---------------- */
function renderGaleri(list) {
  const el = document.getElementById("galeri-grid");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = emptyState("Belum ada foto kegiatan yang diunggah.");
    return;
  }
  el.innerHTML = list.slice(0, 8).map((g) => `
    <figure class="card">
      <div class="card__media">
        ${g.URLGambar ? `<img src="${escapeAttr(g.URLGambar)}" alt="${escapeAttr(g.Judul || "")}" loading="lazy">` : ""}
      </div>
      <figcaption class="galeri__caption">${escapeHTML(g.Judul || "")}</figcaption>
    </figure>
  `).join("");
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
        ${p.FotoURL ? `<img src="${escapeAttr(p.FotoURL)}" alt="${escapeAttr(p.Nama || "")}" loading="lazy">` : ""}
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
        ${a.FotoURL ? `<img src="${escapeAttr(a.FotoURL)}" alt="${escapeAttr(a.Nama || "")}" loading="lazy">` : ""}
      </div>
      <div>
        <div class="person-card__name">${escapeHTML(a.Nama || "")}</div>
        <div class="person-card__meta">Lulus ${escapeHTML(String(a.TahunLulus || ""))} · ${escapeHTML(a.KeteranganSaatIni || "")}</div>
      </div>
    </div>
  `).join("");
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
    el.innerHTML = emptyState("Tautan sistem belum diisi di sheet Settings.");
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
  if (mapEl && settings.GoogleMapsEmbedURL) {
    mapEl.innerHTML = `<iframe src="${escapeAttr(settings.GoogleMapsEmbedURL)}" loading="lazy" allowfullscreen title="Lokasi sekolah"></iframe>`;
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
