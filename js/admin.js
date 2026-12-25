/* =========================================================
   SMP NEGERI 2 KRUI — admin.js v2.1
   Dilengkapi:
   - Navigasi top bar dropdown selaras tampilan web utama
   - Modal editor sticky header & sticky Simpan/Batal footer
   - Toolbar rich text lengkap ala MS Word (Quill Snow)
   - Filter Jabatan/Angkatan, Minimize/Maximize, & Pagination (6 Pegawai / 10 Alumni)
   - Pengaturan visibilitas menu web utama (kecuali Akun Saya)
   - Menu Pengumuman untuk Admin & semua Editor
   - Video YouTube beranda & Kalender sekolah
   - Upload Excel (.xlsx) & template untuk Pegawai dan Alumni
   - Foto default berbasis jenis kelamin + preview modal
========================================================= */

const DEFAULT_MALE = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 160 160\" role=\"img\" aria-label=\"Foto default laki-laki\">\n  <rect width=\"160\" height=\"160\" fill=\"#E6EFEA\"/>\n  <circle cx=\"80\" cy=\"158\" r=\"58\" fill=\"#163B3B\"/>\n  <path d=\"M58 106 L80 128 L102 106 L96 100 L64 100 Z\" fill=\"#FBFAF6\"/>\n  <path d=\"M77 112 L83 112 L84 134 L80 140 L76 134 Z\" fill=\"#C68A2E\"/>\n  <rect x=\"69\" y=\"88\" width=\"22\" height=\"18\" rx=\"8\" fill=\"#D9A886\"/>\n  <ellipse cx=\"80\" cy=\"64\" rx=\"26\" ry=\"30\" fill=\"#E2B493\"/>\n  <path d=\"M54 62 C53 38 66 28 82 28 C98 28 108 39 106 60 C103 48 94 42 82 43 C69 44 59 50 54 62 Z\" fill=\"#1C2826\"/>\n  <ellipse cx=\"70\" cy=\"65\" rx=\"2.6\" ry=\"2.8\" fill=\"#1C2826\"/>\n  <ellipse cx=\"90\" cy=\"65\" rx=\"2.6\" ry=\"2.8\" fill=\"#1C2826\"/>\n  <path d=\"M72 78 Q80 83 88 78\" fill=\"none\" stroke=\"#9B6848\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n  <ellipse cx=\"53\" cy=\"66\" rx=\"4\" ry=\"6\" fill=\"#D9A886\"/>\n  <ellipse cx=\"107\" cy=\"66\" rx=\"4\" ry=\"6\" fill=\"#D9A886\"/>\n</svg>");
const DEFAULT_FEMALE = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 160 160\" role=\"img\" aria-label=\"Foto default perempuan\">\n  <rect width=\"160\" height=\"160\" fill=\"#F2ECE0\"/>\n  <circle cx=\"80\" cy=\"158\" r=\"58\" fill=\"#1F4D4B\"/>\n  <path d=\"M40 72 C40 34 57 22 80 22 C103 22 120 34 120 72 C120 100 112 122 104 134 C94 124 86 118 80 118 C74 118 66 124 56 134 C48 122 40 100 40 72 Z\" fill=\"#C68A2E\"/>\n  <path d=\"M48 76 C48 44 61 32 80 32 C99 32 112 44 112 76 C112 96 104 112 96 118 L64 118 C56 112 48 96 48 76 Z\" fill=\"#163B3B\"/>\n  <ellipse cx=\"80\" cy=\"66\" rx=\"23\" ry=\"27\" fill=\"#E6B999\"/>\n  <ellipse cx=\"71\" cy=\"66\" rx=\"2.4\" ry=\"2.6\" fill=\"#1C2826\"/>\n  <ellipse cx=\"89\" cy=\"66\" rx=\"2.4\" ry=\"2.6\" fill=\"#1C2826\"/>\n  <path d=\"M73 79 Q80 84 87 79\" fill=\"none\" stroke=\"#9B6848\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>\n  <path d=\"M56 104 Q80 120 104 104 L98 118 Q80 128 62 118 Z\" fill=\"#D9A648\" opacity=\"0.35\"/>\n</svg>");

const PEGAWAI_PAGE_SIZE = 6;
const ALUMNI_PAGE_SIZE = 10;

const WORD_TOOLBAR = [
  [{ header: [1, 2, 3, false] }, { font: [] }, { size: ["small", false, "large", "huge"] }],
  ["bold", "italic", "underline", "strike"],
  [{ color: [] }, { background: [] }],
  [{ script: "sub" }, { script: "super" }],
  [{ align: [] }],
  [{ list: "ordered" }, { list: "bullet" }, { indent: "-1" }, { indent: "+1" }],
  ["blockquote", "link"],
  ["clean"]
];

let TOKEN = localStorage.getItem("admin_token") || "";
let CURRENT_ROLE = localStorage.getItem("admin_role") || "Admin";
let CURRENT_USERNAME = localStorage.getItem("admin_username") || "";
let GALERI_LABELS = [];
let MENU_SETTINGS = {};
const richEditors = {};
const RESOURCE_CACHE = {};

const ADMIN_PEGAWAI_STATE = { search: "", jabatan: "Semua", page: 1, minimized: false };
const ADMIN_ALUMNI_STATE = { search: "", year: "Semua", page: 1, minimized: false };
const MODAL_RESOURCES = ["pengumuman", "berita", "kalender", "karyamurid"];
let ACTIVE_MODAL_CTX = null;

const PROFIL_KEYS = ["NamaSekolah", "LogoURL", "NPSN", "JumlahSiswa", "Sejarah", "Visi", "Misi", "Alamat", "Telepon", "Email"];
const RICHTEXT_PROFIL_KEYS = ["Sejarah", "Visi", "Misi"];
const SETTINGS_KEYS = ["GoogleMapsEmbedURL", "GoogleCalendarEmbedURL", "Instagram", "Facebook", "YouTube", "EmailPPDB", "LinkPresensiGuru", "LinkERapor", "LinkUjian", "LinkELearning", "LinkSPMB", "IconWeb", "IconPresensi", "IconERapor", "IconUjian", "IconELearning", "IconSPMB"];
const MENU_ITEMS = [
  { key: "video", label: "Video Beranda", desc: "Pemutar dan playlist YouTube di halaman beranda." },
  { key: "profil", label: "Profil Sekolah", desc: "Sejarah, visi, misi, dan kepala sekolah." },
  { key: "pengumuman", label: "Pengumuman", desc: "Papan pengumuman resmi sekolah." },
  { key: "berita", label: "Berita", desc: "Liputan dan artikel kegiatan sekolah." },
  { key: "galeri", label: "Galeri Kegiatan", desc: "Dokumentasi foto kegiatan." },
  { key: "karyamurid", label: "Karya Murid", desc: "Halaman khusus tulisan hasil karya siswa per kategori." },
  { key: "ppdb", label: "SPMB Online", desc: "Formulir pendaftaran siswa baru." },
  { key: "civitas", label: "Civitas (Pegawai & Alumni)", desc: "Direktori pegawai dan alumni beserta testimoni." },
  { key: "sistem", label: "Akses Sistem Sekolah", desc: "Tautan Presensi, e-Rapor, dan Ujian." },
  { key: "kontak", label: "Kontak, Peta & Kalender", desc: "Informasi kontak, Google Maps, dan kalender." }
];

const RESOURCES = {
  video: {
    sheet: "Video", idField: "ID", listAction: "videoAdmin", title: "Video YouTube",
    columns: [
      { key: "Judul", label: "Judul Video", type: "text", required: true },
      { key: "Urutan", label: "Urutan Tampil", type: "number" },
      { key: "YouTubeURL", label: "Link / Embed YouTube", type: "text", required: true, full: true },
      { key: "Deskripsi", label: "Deskripsi Singkat", type: "textarea", full: true },
      { key: "Status", label: "Status", type: "select", options: ["Aktif", "Nonaktif"] }
    ],
    tableColumns: ["Urutan", "Judul", "Status"]
  },
  pengumuman: {
    sheet: "Pengumuman", idField: "ID", listAction: "pengumumanAdmin", title: "Pengumuman",
    columns: [
      { key: "Judul", label: "Judul Pengumuman", type: "text", required: true, full: true },
      { key: "Tanggal", label: "Tanggal Post", type: "date", required: true },
      { key: "Status", label: "Status", type: "select", options: ["Publish", "Draft"] },
      { key: "Penulis", label: "Penulis", type: "text" },
      { key: "Gambar", label: "Gambar (Opsional)", type: "image", full: true },
      { key: "Isi", label: "Isi Pengumuman", type: "richtext", full: true }
    ],
    tableColumns: ["Judul", "Tanggal", "Penulis", "Status"]
  },
  berita: {
    sheet: "Berita", idField: "ID", listAction: "beritaAdmin", title: "Berita",
    columns: [
      { key: "Judul", label: "Judul", type: "text", required: true, full: true },
      { key: "Tanggal", label: "Tanggal", type: "date" },
      { key: "Status", label: "Status", type: "select", options: ["Publish", "Draft"] },
      { key: "Penulis", label: "Penulis", type: "text" },
      { key: "Gambar", label: "Gambar", type: "image", full: true },
      { key: "Isi", label: "Isi Berita", type: "richtext", full: true }
    ],
    tableColumns: ["Judul", "Tanggal", "Status"]
  },
  galeri: {
    sheet: "Galeri", idField: "ID", listAction: "galeriAdmin", title: "Foto Galeri",
    columns: [
      { key: "Judul", label: "Judul", type: "text", required: true },
      { key: "Kategori", label: "Label", type: "select-dynamic" },
      { key: "Tanggal", label: "Tanggal", type: "date" },
      { key: "URLGambar", label: "Foto", type: "image", required: true, full: true }
    ],
    tableColumns: ["Judul", "Kategori", "Tanggal"]
  },
  pegawai: {
    sheet: "Pegawai", idField: "ID", listAction: "pegawaiAdmin", title: "Pegawai",
    columns: [
      { key: "Nama", label: "Nama Lengkap", type: "text", required: true },
      { key: "NIP", label: "NIP / NUPTK", type: "text" },
      { key: "Jabatan", label: "Jabatan", type: "text" },
      { key: "JenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "Status", label: "Status", type: "select", options: ["Aktif", "Nonaktif"] },
      { key: "FotoURL", label: "Foto (opsional — kosong = avatar default gender)", type: "image", full: true }
    ],
    tableColumns: ["Nama", "Jabatan", "JenisKelamin", "Status"]
  },
  alumni: {
    sheet: "Alumni", idField: "ID", listAction: "alumniAdmin", title: "Alumni",
    columns: [
      { key: "Nama", label: "Nama Lengkap", type: "text", required: true },
      { key: "TahunLulus", label: "Tahun Lulus", type: "number" },
      { key: "KeteranganSaatIni", label: "Keterangan Saat Ini", type: "text" },
      { key: "JenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "FotoURL", label: "Foto (opsional — kosong = avatar default gender)", type: "image", full: true },
      { key: "Testimoni", label: "Testimoni", type: "textarea", full: true }
    ],
    tableColumns: ["Nama", "TahunLulus", "JenisKelamin", "KeteranganSaatIni"]
  },
  karyamurid: {
    sheet: "KaryaMurid", idField: "ID", listAction: "karyaMuridAdmin", title: "Karya Murid",
    columns: [
      { key: "Judul", label: "Judul Karya", type: "text", required: true, full: true },
      { key: "Kategori", label: "Jenis Karya (mis. Puisi, Cerpen, Esai, Pantun)", type: "text", required: true },
      { key: "Tanggal", label: "Tanggal Post", type: "date", required: true },
      { key: "Penulis", label: "Nama Penulis (siswa)", type: "text", required: true },
      { key: "Status", label: "Status", type: "select", options: ["Publish", "Draft"] },
      { key: "Gambar", label: "Gambar (Opsional)", type: "image", full: true },
      { key: "Isi", label: "Isi Karya", type: "richtext", full: true }
    ],
    tableColumns: ["Judul", "Kategori", "Penulis", "Tanggal", "Status"]
  },
  kalender: {
    sheet: "Kalender", idField: "ID", listAction: "kalenderAdmin", title: "Agenda Kalender",
    columns: [
      { key: "Judul", label: "Judul Agenda", type: "text", required: true, full: true },
      { key: "TanggalMulai", label: "Tanggal Mulai", type: "date", required: true },
      { key: "TanggalSelesai", label: "Tanggal Selesai", type: "date" },
      { key: "Waktu", label: "Waktu", type: "text" },
      { key: "Lokasi", label: "Lokasi", type: "text" },
      { key: "Keterangan", label: "Keterangan Agenda", type: "richtext", full: true }
    ],
    tableColumns: ["TanggalMulai", "Judul", "Waktu", "Lokasi"]
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
    document.getElementById("login-alert").innerHTML = alertBox("err", "API_URL belum diisi di js/config.js.");
    return;
  }
  if (TOKEN) showDashboard();
  initLoginForm();
  initTopNav();
  initLogout();
  initProfilForm();
  initMenuSaveButton();
  initPasswordForm();
  initAddButtons();
  initEditorModal();
  initAdminCivitasControls();
  initLogoUpload();
  initLabelForm();
  initAddUserButton();
  initExcelControls();
  document.querySelectorAll("[data-modal-close]").forEach((el) => el.addEventListener("click", () => {
    document.getElementById("admin-preview-modal").classList.remove("is-open");
  }));
});

async function apiGet(action, params = {}) {
  const qs = new URLSearchParams({ action, ...params }).toString();
  return (await fetch(API_URL + "?" + qs)).json();
}
async function apiPost(payload) {
  return (await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ token: TOKEN, ...payload })
  })).json();
}

function defaultAvatar(gender) {
  const g = String(gender || "").toLowerCase();
  return g === "perempuan" || g === "p" ? DEFAULT_FEMALE : DEFAULT_MALE;
}

function normalizeGender(val) {
  const s = String(val || "").trim().toLowerCase();
  return ["p", "perempuan", "wanita", "f", "female"].includes(s) ? "Perempuan" : "Laki-laki";
}

function initLoginForm() {
  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    const data = await apiPost({ action: "login", username: form.username.value.trim(), password: form.password.value });
    btn.disabled = false;
    if (data.success) {
      TOKEN = data.token;
      CURRENT_ROLE = data.role || "Admin";
      CURRENT_USERNAME = data.username || "";
      localStorage.setItem("admin_token", TOKEN);
      localStorage.setItem("admin_role", CURRENT_ROLE);
      localStorage.setItem("admin_username", CURRENT_USERNAME);
      localStorage.setItem("admin_nama", data.nama || "");
      showDashboard();
    } else {
      document.getElementById("login-alert").innerHTML = alertBox("err", data.message || "Login gagal.");
    }
  });
}

function doLogout() {
  apiPost({ action: "logout" }).catch(() => {});
  ["admin_token", "admin_role", "admin_username", "admin_nama"].forEach((k) => localStorage.removeItem(k));
  TOKEN = "";
  location.reload();
}

function initLogout() {
  const b1 = document.getElementById("logout-btn");
  if (b1) b1.addEventListener("click", doLogout);
  const b2 = document.getElementById("logout-btn-mobile");
  if (b2) b2.addEventListener("click", doLogout);
}

// Panel yang boleh dibuka tiap peran non-Admin. Harus sejalan dengan
// ROLE_SHEETS di Code.gs (server tetap yang menentukan; ini hanya tampilan).
const ROLE_PANELS = {
  Editor: ["panel-pengumuman", "panel-galeri", "panel-akun"],
  PetugasGaleri: ["panel-pengumuman", "panel-galeri", "panel-akun"],
  PenulisKarya: ["panel-karyamurid", "panel-akun"]
};
const ROLE_LABELS = { Admin: "Admin", Editor: "Editor", PetugasGaleri: "Petugas Galeri", PenulisKarya: "Penulis Karya" };

function showDashboard() {
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("admin-shell").style.display = "block";
  const isAdmin = CURRENT_ROLE === "Admin";
  document.getElementById("admin-name").textContent = "Halo, " + (localStorage.getItem("admin_nama") || CURRENT_USERNAME);
  document.getElementById("role-badge").textContent = ROLE_LABELS[CURRENT_ROLE] || CURRENT_ROLE;
  document.querySelectorAll("[data-admin-only]").forEach((el) => { el.style.display = isAdmin ? "" : "none"; });
  document.querySelectorAll("[data-non-admin-only]").forEach((el) => { el.style.display = isAdmin ? "none" : ""; });

  const allowed = isAdmin ? null : (ROLE_PANELS[CURRENT_ROLE] || ["panel-akun"]);
  if (!isAdmin) {
    document.querySelectorAll("[data-panel]").forEach((btn) => {
      if (btn.classList.contains("admin-brand")) { btn.dataset.panel = allowed[0]; return; }
      if (!allowed.includes(btn.dataset.panel)) btn.style.display = "none";
    });
  }

  activatePanel(isAdmin ? "panel-profil" : allowed[0]);

  if (isAdmin || allowed.includes("panel-galeri")) { loadGaleriLabels(); loadResource("galeri"); }
  if (isAdmin || allowed.includes("panel-pengumuman")) loadResource("pengumuman");
  if (isAdmin || allowed.includes("panel-karyamurid")) loadResource("karyamurid");
  if (isAdmin) {
    initProfilRichEditors();
    loadProfilForm();
    loadResource("video");
    loadResource("berita");
    loadResource("pegawai");
    loadResource("alumni");
    loadResource("kalender");
    loadUserAccounts();
  }
}

function activatePanel(panelId) {
  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("is-active"));
  const target = document.getElementById(panelId);
  if (target) target.classList.add("is-active");

  document.querySelectorAll("[data-panel]").forEach((b) => {
    if (!b.classList.contains("admin-brand")) b.classList.toggle("is-active", b.dataset.panel === panelId);
  });
  document.querySelectorAll(".nav-dropdown").forEach((dd) => {
    dd.classList.remove("is-open");
    const hasActive = !!dd.querySelector('.nav-dropdown__menu button.is-active');
    const trig = dd.querySelector(".nav-dropdown__trigger");
    if (trig) {
      trig.classList.toggle("has-active", hasActive);
      trig.setAttribute("aria-expanded", "false");
    }
  });
  const drawer = document.getElementById("admin-mobile-drawer");
  if (drawer) drawer.classList.remove("is-open");
}

function initTopNav() {
  document.querySelectorAll(".nav-dropdown__trigger").forEach((trig) => {
    trig.addEventListener("click", (e) => {
      e.stopPropagation();
      const dd = trig.closest(".nav-dropdown");
      const willOpen = !dd.classList.contains("is-open");
      document.querySelectorAll(".nav-dropdown").forEach((other) => {
        other.classList.remove("is-open");
        const ot = other.querySelector(".nav-dropdown__trigger");
        if (ot) ot.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        dd.classList.add("is-open");
        trig.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.querySelectorAll("[data-panel]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (btn.tagName === "A") e.preventDefault();
      activatePanel(btn.dataset.panel);
    });
  });

  const mobileToggle = document.getElementById("admin-mobile-toggle");
  const mobileDrawer = document.getElementById("admin-mobile-drawer");
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => mobileDrawer.classList.toggle("is-open"));
  }

  document.addEventListener("click", () => {
    document.querySelectorAll(".nav-dropdown").forEach((dd) => {
      dd.classList.remove("is-open");
      const t = dd.querySelector(".nav-dropdown__trigger");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".nav-dropdown").forEach((dd) => dd.classList.remove("is-open"));
      if (mobileDrawer) mobileDrawer.classList.remove("is-open");
      closeEditorModal();
    }
  });
}

function initProfilRichEditors() {
  RICHTEXT_PROFIL_KEYS.forEach((key) => {
    if (richEditors[key] || typeof Quill === "undefined") return;
    richEditors[key] = new Quill(document.getElementById("editor-" + key), {
      theme: "snow",
      modules: { toolbar: WORD_TOOLBAR }
    });
    richEditors[key].on("text-change", () => {
      document.querySelector('#profil-form [name="' + key + '"]').value = richEditors[key].root.innerHTML;
    });
  });
}

async function loadProfilForm() {
  const [rawProfil, settings] = await Promise.all([
    apiGet("profilAdmin", { token: TOKEN }),
    apiGet("settings")
  ]);
  const form = document.getElementById("profil-form");
  [...PROFIL_KEYS, ...SETTINGS_KEYS].forEach((k) => {
    const input = form.querySelector('[name="' + k + '"]');
    if (!input) return;
    const val = (PROFIL_KEYS.includes(k) ? rawProfil[k] : settings[k]) || "";
    input.value = val;
    if (k.startsWith("Icon") && val) apiPost({ action: "backupFile", id: val }).then((r) => {
      if (r.success) document.getElementById("preview-" + k).src = "data:" + r.file.mimeType + ";base64," + r.file.base64;
    });
    if (richEditors[k]) richEditors[k].root.innerHTML = val;
  });
  MENU_SETTINGS = {};
  MENU_ITEMS.forEach((m) => {
    const raw = settings["Menu_" + m.key];
    MENU_SETTINGS["Menu_" + m.key] = raw === undefined || raw === "" || String(raw).toLowerCase() !== "false";
  });
  renderMenuToggles();
  if (rawProfil.NamaSekolah) document.querySelectorAll("[data-nama-sekolah]").forEach((el) => el.textContent = rawProfil.NamaSekolah);
}

function renderMenuToggles() {
  const container = document.getElementById("menu-toggle-list");
  if (!container) return;
  container.innerHTML = MENU_ITEMS.map((m) => {
    const isOn = MENU_SETTINGS["Menu_" + m.key] !== false;
    return `
      <div class="toggle-row">
        <div><b>${escapeHTML(m.label)}</b><span>${escapeHTML(m.desc)}</span></div>
        <button type="button" class="switch-btn ${isOn ? "is-on" : ""}" data-toggle-menu="${m.key}">${isOn ? "Aktif" : "Nonaktif"}</button>
      </div>`;
  }).join("") + `
    <div class="toggle-row">
      <div><b>Akun Saya</b><span>Terkunci aktif agar Admin dan Editor selalu bisa mengelola akun.</span></div>
      <button type="button" class="switch-btn is-on" disabled>Selalu Aktif</button>
    </div>`;
  container.querySelectorAll("[data-toggle-menu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = "Menu_" + btn.dataset.toggleMenu;
      MENU_SETTINGS[key] = !MENU_SETTINGS[key];
      renderMenuToggles();
    });
  });
}

function initMenuSaveButton() {
  const btn = document.getElementById("save-menus-btn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    const values = {};
    MENU_ITEMS.forEach((m) => { values["Menu_" + m.key] = MENU_SETTINGS["Menu_" + m.key] ? "true" : "false"; });
    const res = await apiPost({ action: "saveKeyValue", sheet: "Settings", values });
    btn.disabled = false;
    document.getElementById("menu-alert").innerHTML = res.success
      ? alertBox("ok", "Pengaturan visibilitas menu web utama disimpan.")
      : alertBox("err", res.message || "Gagal menyimpan.");
  });
}

function initLogoUpload() {
  const input = document.getElementById("upload-LogoURL");
  if (!input) return;
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const status = document.getElementById("status-LogoURL");
    status.textContent = "Mengunggah…";
    try {
      const img = await compressImage(file, 500, 0.9);
      const data = await apiPost({ action: "uploadImage", ...img, category: "profil" });
      if (data.success) {
        document.querySelector('#profil-form [name="LogoURL"]').value = data.id;
        document.getElementById("preview-LogoURL").src = "data:" + img.mimeType + ";base64," + img.base64;
        status.textContent = "Berhasil diunggah. Klik Simpan Perubahan.";
      } else { status.textContent = "Gagal: " + (data.message || "error"); }
    } catch (err) { status.textContent = err.message; }
  });
}

function initProfilForm() {
  const form = document.getElementById("profil-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("save-profil-btn");
    btn.disabled = true;
    const profilValues = {}; const settingsValues = {};
    PROFIL_KEYS.forEach((k) => profilValues[k] = form.querySelector('[name="' + k + '"]').value);
    SETTINGS_KEYS.forEach((k) => settingsValues[k] = form.querySelector('[name="' + k + '"]').value);
    const [r1, r2] = await Promise.all([
      apiPost({ action: "saveKeyValue", sheet: "Profil", values: profilValues }),
      apiPost({ action: "saveKeyValue", sheet: "Settings", values: settingsValues })
    ]);
    btn.disabled = false;
    document.getElementById("profil-alert").innerHTML = (r1.success && r2.success)
      ? alertBox("ok", "Perubahan disimpan.")
      : alertBox("err", r1.message || r2.message || "Gagal menyimpan.");
  });
}

function initPasswordForm() {
  const form = document.getElementById("password-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = await apiPost({ action: "changePassword", oldPassword: form.oldPassword.value, newPassword: form.newPassword.value });
    document.getElementById("akun-alert").innerHTML = data.success
      ? alertBox("ok", "Password berhasil diganti.")
      : alertBox("err", data.message || "Gagal mengganti password.");
    if (data.success) form.reset();
  });
}

/* ADMIN CIVITAS FILTER / COLLAPSE / PAGINATION */
function initAdminCivitasControls() {
  const ps = document.getElementById("admin-pegawai-search");
  if (ps) ps.addEventListener("input", () => { ADMIN_PEGAWAI_STATE.search = ps.value; ADMIN_PEGAWAI_STATE.page = 1; drawAdminPersonTable("pegawai"); });
  const pj = document.getElementById("admin-pegawai-jabatan");
  if (pj) pj.addEventListener("change", () => { ADMIN_PEGAWAI_STATE.jabatan = pj.value; ADMIN_PEGAWAI_STATE.page = 1; drawAdminPersonTable("pegawai"); });
  const pt = document.getElementById("admin-pegawai-toggle");
  if (pt) pt.addEventListener("click", () => { ADMIN_PEGAWAI_STATE.minimized = !ADMIN_PEGAWAI_STATE.minimized; drawAdminPersonTable("pegawai"); });

  const as = document.getElementById("admin-alumni-search");
  if (as) as.addEventListener("input", () => { ADMIN_ALUMNI_STATE.search = as.value; ADMIN_ALUMNI_STATE.page = 1; drawAdminPersonTable("alumni"); });
  const ay = document.getElementById("admin-alumni-year");
  if (ay) ay.addEventListener("change", () => { ADMIN_ALUMNI_STATE.year = ay.value; ADMIN_ALUMNI_STATE.page = 1; drawAdminPersonTable("alumni"); });
  const at = document.getElementById("admin-alumni-toggle");
  if (at) at.addEventListener("click", () => { ADMIN_ALUMNI_STATE.minimized = !ADMIN_ALUMNI_STATE.minimized; drawAdminPersonTable("alumni"); });
}

/* EXCEL IMPORT & TEMPLATE */
function initExcelControls() {
  document.querySelectorAll("[data-template]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (typeof XLSX === "undefined") return;
      const type = btn.dataset.template;
      const sample = type === "pegawai"
        ? [{ Nama: "Ahmad Hidayat, S.Pd.", NIP: "19800101 200501 1 001", Jabatan: "Guru Matematika", JenisKelamin: "Laki-laki", Status: "Aktif", FotoURL: "" }]
        : [{ Nama: "Rizky Pratama", TahunLulus: 2020, KeteranganSaatIni: "Mahasiswa UNILA", JenisKelamin: "Laki-laki", Testimoni: "Sekolah terbaik di Krui.", FotoURL: "" }];
      const ws = XLSX.utils.json_to_sheet(sample);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, type === "pegawai" ? "Pegawai" : "Alumni");
      XLSX.writeFile(wb, "Template_" + type + ".xlsx");
    });
  });

  document.querySelectorAll("[data-import]").forEach((input) => {
    input.addEventListener("change", async () => {
      const file = input.files[0];
      if (!file || typeof XLSX === "undefined") return;
      const type = input.dataset.import;
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      const parsed = raw.map((r) => {
        const nama = String(r.Nama || r["Nama Lengkap"] || "").trim();
        if (!nama) return null;
        const jk = normalizeGender(r.JenisKelamin || r["Jenis Kelamin"] || r.JK || r.Gender);
        return type === "pegawai"
          ? { Nama: nama, NIP: String(r.NIP || "-"), Jabatan: String(r.Jabatan || "Guru"), JenisKelamin: jk, Status: String(r.Status || "Aktif"), FotoURL: String(r.FotoURL || "") }
          : { Nama: nama, TahunLulus: Number(r.TahunLulus || r["Tahun Lulus"] || new Date().getFullYear()), KeteranganSaatIni: String(r.KeteranganSaatIni || r["Keterangan Saat Ini"] || "-"), JenisKelamin: jk, Testimoni: String(r.Testimoni || ""), FotoURL: String(r.FotoURL || "") };
      }).filter(Boolean);

      const box = document.getElementById("import-" + type);
      if (!parsed.length) {
        box.innerHTML = alertBox("err", "Tidak ada baris valid dengan kolom Nama.");
        return;
      }
      box.innerHTML = `
        <div class="form-panel">
          <h3>Pratinjau Impor Excel (${parsed.length} baris)</h3>
          <div class="admin-table-wrap" style="margin-bottom:14px;">
            <table class="admin-table">
              <thead><tr><th>Nama</th><th>Jenis Kelamin</th><th>Keterangan</th></tr></thead>
              <tbody>${parsed.slice(0, 8).map((x) => `<tr><td>${escapeHTML(x.Nama)}</td><td>${escapeHTML(x.JenisKelamin)}</td><td>${escapeHTML(x.Jabatan || x.KeteranganSaatIni)}</td></tr>`).join("")}</tbody>
            </table>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn--primary" id="confirm-import-${type}">Simpan Semua ke Spreadsheet</button>
            <button type="button" class="btn btn--outline" id="cancel-import-${type}">Batal</button>
          </div>
        </div>`;
      document.getElementById("cancel-import-" + type).addEventListener("click", () => { box.innerHTML = ""; input.value = ""; });
      document.getElementById("confirm-import-" + type).addEventListener("click", async (e) => {
        e.target.disabled = true;
        const res = await apiPost({ action: "bulkSaveRows", sheet: type === "pegawai" ? "Pegawai" : "Alumni", rows: parsed });
        if (res.success) {
          box.innerHTML = alertBox("ok", res.inserted + " data berhasil diimpor.");
          loadResource(type);
        } else {
          box.innerHTML = alertBox("err", res.message || "Gagal impor.");
        }
        input.value = "";
      });
    });
  });
}

/* LABELS */
async function loadGaleriLabels() {
  const list = await apiGet("galeriLabel");
  GALERI_LABELS = Array.isArray(list) ? list : [];
  const el = document.getElementById("label-list");
  if (!el) return;
  el.innerHTML = GALERI_LABELS.map((l) => `
    <span style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--line);border-radius:6px;background:var(--sage-50);font-size:0.85rem;">
      ${escapeHTML(l.Nama)}
      <button type="button" data-del-label="${escapeAttr(String(l.ID))}" style="background:none;border:none;cursor:pointer;color:var(--ink-soft);font-weight:700;">&times;</button>
    </span>`).join("");
  el.querySelectorAll("[data-del-label]").forEach((btn) => btn.addEventListener("click", async () => {
    await apiPost({ action: "deleteRow", sheet: "Label", idField: "ID", id: btn.dataset.delLabel });
    loadGaleriLabels();
  }));
}
function initLabelForm() {
  const btn = document.getElementById("add-label-btn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const input = document.getElementById("new-label-input");
    const nama = input.value.trim();
    if (!nama) return;
    await apiPost({ action: "saveRow", sheet: "Label", idField: "ID", row: { Nama: nama } });
    input.value = "";
    loadGaleriLabels();
  });
}

/* USERS */
async function loadUserAccounts() {
  const users = await apiGet("users", { token: TOKEN });
  const list = Array.isArray(users) ? users : [];
  const el = document.getElementById("table-user");
  if (!el) return;
  el.innerHTML = `<div class="admin-table-wrap"><table class="admin-table">
    <thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th></th></tr></thead>
    <tbody>${list.map((u) => `
      <tr>
        <td>${escapeHTML(u.Username)}</td>
        <td>${escapeHTML(u.NamaPengguna || "-")}</td>
        <td>${escapeHTML(ROLE_LABELS[u.Role] || u.Role)}</td>
        <td class="row-actions">
          <button class="action-edit" data-edit-user="${escapeAttr(u.Username)}">Edit</button>
          ${u.Username === CURRENT_USERNAME ? "" : `<button class="action-delete" data-del-user="${escapeAttr(u.Username)}">Hapus</button>`}
        </td>
      </tr>`).join("")}</tbody></table></div>`;
  el.querySelectorAll("[data-edit-user]").forEach((b) => b.addEventListener("click", () => {
    openUserForm(list.find((u) => u.Username === b.dataset.editUser));
  }));
  el.querySelectorAll("[data-del-user]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm('Hapus akun "' + b.dataset.delUser + '"? Akun ini tidak bisa login lagi.')) return;
    const res = await apiPost({ action: "deleteUser", username: b.dataset.delUser });
    if (!res.success) alert(res.message || "Gagal menghapus akun.");
    loadUserAccounts();
  }));
}
const ROLE_OPTIONS_HTML = '<option value="Editor">Editor (Pengumuman &amp; Galeri)</option>' +
  '<option value="PetugasGaleri">Petugas Galeri (+ Pengumuman)</option>' +
  '<option value="PenulisKarya">Penulis Karya (hanya Karya Murid miliknya)</option>' +
  '<option value="Admin">Admin (Akses Penuh)</option>';

function initAddUserButton() {
  const btn = document.getElementById("add-user-btn");
  if (!btn) return;
  btn.addEventListener("click", () => openUserForm(null));
}

// user = null -> tambah akun baru; user = {...} -> edit akun yang ada
function openUserForm(user) {
  const isEdit = !!user;
  const box = document.getElementById("form-user");
  box.innerHTML = `<div class="form-panel"><h3>${isEdit ? "Edit Pengguna" : "Tambah Pengguna"}</h3><div id="user-alert"></div>
    <form id="user-form"><div class="form-grid">
      <div class="field"><label>Username</label><input name="username" required ${isEdit ? "readonly" : ""}></div>
      <div class="field"><label>${isEdit ? "Password Baru (kosongkan jika tidak diganti)" : "Password (min. 6)"}</label><input name="password" type="password" minlength="6" ${isEdit ? "" : "required"} autocomplete="new-password"></div>
      <div class="field"><label>Nama Pengguna</label><input name="nama" required></div>
      <div class="field"><label>Peran</label><select name="role">${ROLE_OPTIONS_HTML}</select>
        ${isEdit && user.Username === CURRENT_USERNAME ? "<small>Peran akun Anda sendiri tidak dapat diturunkan.</small>" : ""}</div>
    </div><div class="form-actions"><button type="submit" class="btn btn--primary">Simpan</button><button type="button" class="btn btn--outline" data-cancel>Batal</button></div></form></div>`;

  const f = box.querySelector("form");
  if (isEdit) {
    f.elements.username.value = user.Username;
    f.elements.nama.value = user.NamaPengguna || "";
    f.elements.role.value = user.Role;
  }
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  box.querySelector("[data-cancel]").addEventListener("click", () => box.innerHTML = "");

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById("user-alert");
    const wantedRole = f.elements.role.value;
    const payload = isEdit
      ? { action: "updateUser", username: f.elements.username.value, nama: f.elements.nama.value.trim(), role: wantedRole, newPassword: f.elements.password.value }
      : { action: "createUser", username: f.elements.username.value.trim(), password: f.elements.password.value, nama: f.elements.nama.value.trim(), role: wantedRole };
    const res = await apiPost(payload);
    if (!res.success) { alertEl.innerHTML = alertBox("err", res.message || "Gagal menyimpan akun."); return; }

    // Verifikasi: pastikan peran yang tersimpan sama dengan yang dipilih
    // (kalau Code.gs di server masih versi lama, peran bisa tersimpan berbeda).
    const users = await apiGet("users", { token: TOKEN });
    const saved = (Array.isArray(users) ? users : []).find((u) => u.Username === f.elements.username.value.trim());
    if (saved && saved.Role !== wantedRole) {
      alertEl.innerHTML = alertBox("err", "Akun tersimpan, tetapi perannya menjadi \"" + saved.Role + "\", bukan \"" + (ROLE_LABELS[wantedRole] || wantedRole) + "\". Code.gs di Apps Script kemungkinan belum versi terbaru — tempel ulang Code.gs lalu Deploy sebagai New version, kemudian ubah peran akun ini lewat tombol Edit.");
      loadUserAccounts();
      return;
    }
    box.innerHTML = "";
    loadUserAccounts();
  });
}

/* STICKY-FOOTER EDITOR MODAL */
function initEditorModal() {
  const modal = document.getElementById("editor-modal");
  if (!modal) return;
  modal.querySelectorAll("[data-editor-close]").forEach((el) => el.addEventListener("click", closeEditorModal));
  document.getElementById("editor-modal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!ACTIVE_MODAL_CTX) return;
    const { key, item } = ACTIVE_MODAL_CTX;
    const res = RESOURCES[key];
    const form = e.target;
    const btn = document.getElementById("editor-modal-submit");
    btn.disabled = true;
    const rowData = {};
    res.columns.forEach((col) => rowData[col.key] = form.querySelector('[name="' + col.key + '"]').value);
    if (item) rowData[res.idField] = item[res.idField];
    const data = await apiPost({ action: "saveRow", sheet: res.sheet, idField: res.idField, row: rowData });
    btn.disabled = false;
    if (data.success) {
      closeEditorModal();
      loadResource(key);
    } else {
      document.getElementById("editor-modal-alert").innerHTML = alertBox("err", data.message || "Gagal menyimpan.");
    }
  });
}

function closeEditorModal() {
  const modal = document.getElementById("editor-modal");
  if (modal) modal.classList.remove("is-open");
  document.body.style.overflow = "";
  ACTIVE_MODAL_CTX = null;
}

/* GENERIC CRUD */
function initAddButtons() {
  document.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => openForm(btn.dataset.add, null)));
}
async function loadResource(key) {
  const res = RESOURCES[key];
  const items = await apiGet(res.listAction, { token: TOKEN });
  RESOURCE_CACHE[key] = Array.isArray(items) ? items : [];
  if (key === "pegawai" || key === "alumni") {
    populateAdminPersonFilter(key);
    drawAdminPersonTable(key);
  } else {
    renderTable(key, RESOURCE_CACHE[key]);
  }
}

function populateAdminPersonFilter(key) {
  const items = RESOURCE_CACHE[key] || [];
  if (key === "pegawai") {
    const sel = document.getElementById("admin-pegawai-jabatan");
    if (!sel) return;
    const jabs = Array.from(new Set(items.map((p) => String(p.Jabatan || "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, "id"));
    sel.innerHTML = '<option value="Semua">Semua Jabatan</option>' + jabs.map((j) => `<option value="${escapeAttr(j)}">${escapeHTML(j)}</option>`).join("");
    sel.value = jabs.includes(ADMIN_PEGAWAI_STATE.jabatan) ? ADMIN_PEGAWAI_STATE.jabatan : "Semua";
    ADMIN_PEGAWAI_STATE.jabatan = sel.value;
  } else {
    const sel = document.getElementById("admin-alumni-year");
    if (!sel) return;
    const years = Array.from(new Set(items.map((a) => String(a.TahunLulus || "").trim()).filter(Boolean))).sort((a, b) => Number(b) - Number(a));
    sel.innerHTML = '<option value="Semua">Semua Angkatan</option>' + years.map((y) => `<option value="${escapeAttr(y)}">Angkatan ${escapeHTML(y)}</option>`).join("");
    sel.value = years.includes(ADMIN_ALUMNI_STATE.year) ? ADMIN_ALUMNI_STATE.year : "Semua";
    ADMIN_ALUMNI_STATE.year = sel.value;
  }
}

function drawAdminPersonTable(key) {
  const items = RESOURCE_CACHE[key] || [];
  const state = key === "pegawai" ? ADMIN_PEGAWAI_STATE : ADMIN_ALUMNI_STATE;
  const pageSize = key === "pegawai" ? PEGAWAI_PAGE_SIZE : ALUMNI_PAGE_SIZE;
  const countEl = document.getElementById("admin-" + key + "-count");
  const toggleBtn = document.getElementById("admin-" + key + "-toggle");
  const tableEl = document.getElementById("table-" + key);
  const pagEl = document.getElementById("pagination-" + key);
  if (!tableEl) return;

  const q = state.search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (key === "pegawai") {
      if (state.jabatan !== "Semua" && String(item.Jabatan || "").trim() !== state.jabatan) return false;
      if (!q) return true;
      return String(item.Nama || "").toLowerCase().includes(q) || String(item.Jabatan || "").toLowerCase().includes(q) || String(item.NIP || "").toLowerCase().includes(q);
    } else {
      if (state.year !== "Semua" && String(item.TahunLulus || "").trim() !== state.year) return false;
      if (!q) return true;
      return String(item.Nama || "").toLowerCase().includes(q) || String(item.KeteranganSaatIni || "").toLowerCase().includes(q) || String(item.TahunLulus || "").includes(q);
    }
  });

  if (countEl) countEl.textContent = filtered.length + " " + key;
  if (toggleBtn) toggleBtn.textContent = state.minimized ? "Tampilkan Daftar" : "Sembunyikan Daftar";

  if (state.minimized) {
    tableEl.innerHTML = '<div class="civitas-collapsed">Daftar ' + key + ' sedang diperkecil (' + filtered.length + ' data). Klik <strong>Tampilkan Daftar</strong> untuk membuka kembali.</div>';
    if (pagEl) pagEl.innerHTML = "";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  state.page = Math.min(Math.max(1, state.page), totalPages);
  const start = (state.page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  renderTable(key, paged);

  if (pagEl) {
    if (filtered.length <= pageSize) {
      pagEl.innerHTML = "<span>Menampilkan " + filtered.length + " " + key + ".</span>";
    } else {
      const end = Math.min(filtered.length, state.page * pageSize);
      let btns = '<button type="button" class="pagination__btn" data-apg="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + '>‹ Sebelumnya</button>';
      for (let p = 1; p <= totalPages; p++) {
        btns += '<button type="button" class="pagination__btn' + (p === state.page ? " is-active" : "") + '" data-apg="' + p + '">' + p + '</button>';
      }
      btns += '<button type="button" class="pagination__btn" data-apg="' + (state.page + 1) + '"' + (state.page >= totalPages ? " disabled" : "") + '>Berikutnya ›</button>';
      pagEl.innerHTML = '<span>Menampilkan <strong>' + (start + 1) + '–' + end + '</strong> dari <strong>' + filtered.length + '</strong> ' + key + ' (maks. ' + pageSize + '/halaman)</span><div class="pagination__btns">' + btns + '</div>';
      pagEl.querySelectorAll("[data-apg]").forEach((b) => {
        b.addEventListener("click", () => {
          const target = Number(b.dataset.apg);
          if (!b.disabled && target >= 1 && target <= totalPages) { state.page = target; drawAdminPersonTable(key); }
        });
      });
    }
  }
}

function renderTable(key, items) {
  const res = RESOURCES[key];
  const el = document.getElementById("table-" + key);
  if (!el) return;
  if (!items.length) { el.innerHTML = '<div class="empty-state">Belum ada data.</div>'; return; }
  const imgCol = res.columns.find((c) => c.type === "image");
  const isPerson = key === "pegawai" || key === "alumni";
  el.innerHTML = `<div class="admin-table-wrap"><table class="admin-table"><thead><tr>
    ${imgCol ? "<th>Foto</th>" : ""}${res.tableColumns.map((c) => "<th>" + escapeHTML(c) + "</th>").join("")}<th></th>
  </tr></thead><tbody>${items.map((item) => {
    const src = imgCol ? (item[imgCol.key + "Preview"] || (isPerson ? defaultAvatar(item.JenisKelamin) : "")) : "";
    return `<tr>
      ${imgCol ? `<td>${src ? `<img class="thumb ${isPerson ? "" : "thumb--rect"}" data-preview-idx="${item[res.idField]}" src="${escapeAttr(src)}" alt="">` : "-"}</td>` : ""}
      ${res.tableColumns.map((c) => "<td>" + escapeHTML(item[c] ?? "") + "</td>").join("")}
      <td class="row-actions">
        <button class="action-edit" data-edit="${key}" data-id="${item[res.idField]}">Edit</button>
        <button class="action-delete" data-del="${key}" data-id="${item[res.idField]}">Hapus</button>
      </td></tr>`;
  }).join("")}</tbody></table></div>`;

  el.querySelectorAll("[data-preview-idx]").forEach((img) => img.addEventListener("click", () => {
    const item = items.find((x) => String(x[res.idField]) === img.dataset.previewIdx);
    if (!item) return;
    document.getElementById("admin-preview-img").src = img.src;
    document.getElementById("admin-preview-title").textContent = item.Nama || item.Judul || "";
    document.getElementById("admin-preview-meta").textContent = item.Jabatan || item.KeteranganSaatIni || item.Tanggal || "";
    const quoteEl = document.getElementById("admin-preview-quote");
    if (key === "alumni" && item.Testimoni) { quoteEl.textContent = "“" + item.Testimoni + "”"; quoteEl.style.display = "block"; }
    else { quoteEl.style.display = "none"; }
    document.getElementById("admin-preview-modal").classList.add("is-open");
  }));
  el.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => openForm(key, items.find((x) => String(x[res.idField]) === b.dataset.id))));
  el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    await apiPost({ action: "deleteRow", sheet: res.sheet, idField: res.idField, id: b.dataset.id });
    loadResource(key);
  }));
}

function openForm(key, item) {
  const res = RESOURCES[key];
  if (MODAL_RESOURCES.includes(key)) {
    ACTIVE_MODAL_CTX = { key, item };
    document.getElementById("editor-modal-title").textContent = (item ? "Edit " : "Tambah ") + res.title;
    document.getElementById("editor-modal-submit").textContent = "Simpan " + res.title;
    document.getElementById("editor-modal-alert").innerHTML = "";
    const fieldsBox = document.getElementById("editor-modal-fields");
    fieldsBox.innerHTML = res.columns.map((col) => fieldHTML(col, item, key)).join("");
    const form = document.getElementById("editor-modal-form");
    res.columns.filter((c) => c.type === "image").forEach((col) => wireImageField(form, col, key));
    res.columns.filter((c) => c.type === "richtext").forEach((col) => wireRichText(form, col, item ? item[col.key] : ""));
    document.getElementById("editor-modal").classList.add("is-open");
    document.body.style.overflow = "hidden";
    return;
  }

  const box = document.getElementById("form-" + key);
  box.innerHTML = `<div class="form-panel"><h3>${item ? "Edit" : "Tambah"} ${res.title}</h3><div class="crud-alert"></div>
    <form><div class="form-grid">${res.columns.map((col) => fieldHTML(col, item, key)).join("")}</div>
    <div class="form-actions"><button type="submit" class="btn btn--primary">Simpan</button><button type="button" class="btn btn--outline" data-cancel>Batal</button></div></form></div>`;
  const form = box.querySelector("form");
  res.columns.filter((c) => c.type === "image").forEach((col) => wireImageField(form, col, key));
  res.columns.filter((c) => c.type === "richtext").forEach((col) => wireRichText(form, col, item ? item[col.key] : ""));
  form.querySelector("[data-cancel]").addEventListener("click", () => box.innerHTML = "");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    const rowData = {};
    res.columns.forEach((col) => rowData[col.key] = form.querySelector('[name="' + col.key + '"]').value);
    if (item) rowData[res.idField] = item[res.idField];
    const data = await apiPost({ action: "saveRow", sheet: res.sheet, idField: res.idField, row: rowData });
    btn.disabled = false;
    if (data.success) { box.innerHTML = ""; loadResource(key); }
    else { box.querySelector(".crud-alert").innerHTML = alertBox("err", data.message || "Gagal menyimpan."); }
  });
}

function fieldHTML(col, item, key) {
  const val = item ? (item[col.key] ?? "") : "";
  const full = col.full ? "field--full" : "";
  if (col.type === "textarea") return `<div class="field ${full}"><label>${col.label}</label><textarea name="${col.key}" rows="4">${escapeHTML(val)}</textarea></div>`;
  if (col.type === "select") return `<div class="field ${full}"><label>${col.label}</label><select name="${col.key}">${col.options.map((o) => `<option value="${o}" ${val === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>`;
  if (col.type === "select-dynamic") return `<div class="field ${full}"><label>${col.label}</label><select name="${col.key}"><option value="">— Pilih Label —</option>${GALERI_LABELS.map((l) => `<option value="${escapeAttr(l.Nama)}" ${val === l.Nama ? "selected" : ""}>${escapeHTML(l.Nama)}</option>`).join("")}</select></div>`;
  if (col.type === "richtext") return `<div class="field ${full}"><label>${col.label}</label><div class="richtext-editor" data-richtext="${col.key}"></div><input type="hidden" name="${col.key}"></div>`;
  if (col.type === "image") {
    const isPerson = key === "pegawai" || key === "alumni";
    const preview = (item && item[col.key + "Preview"]) || (isPerson ? defaultAvatar(item ? item.JenisKelamin : "Laki-laki") : "");
    return `<div class="field ${full}"><label>${col.label}</label><div class="img-field"><img class="img-preview" src="${escapeAttr(preview)}" alt=""><div><input type="file" accept="image/*" data-image-input="${col.key}"><div class="upload-status" data-image-status="${col.key}"></div></div></div><input type="hidden" name="${col.key}" value="${escapeAttr(val)}"></div>`;
  }
  return `<div class="field ${full}"><label>${col.label}</label><input name="${col.key}" type="${col.type}" value="${escapeAttr(val)}" ${col.required ? "required" : ""}></div>`;
}

function wireImageField(form, col, category) {
  const input = form.querySelector('[data-image-input="' + col.key + '"]');
  const status = form.querySelector('[data-image-status="' + col.key + '"]');
  const hidden = form.querySelector('[name="' + col.key + '"]');
  const preview = input.closest(".img-field").querySelector(".img-preview");
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    status.textContent = "Mengunggah…";
    try {
      const img = await compressImage(file);
      const data = await apiPost({ action: "uploadImage", ...img, category });
      if (data.success) { hidden.value = data.id; preview.src = "data:" + img.mimeType + ";base64," + img.base64; status.textContent = "Berhasil diunggah."; }
      else { status.textContent = "Gagal: " + (data.message || "error"); }
    } catch (err) { status.textContent = err.message; }
  });
}

function wireRichText(form, col, initialHtml) {
  const container = form.querySelector('[data-richtext="' + col.key + '"]');
  const hidden = form.querySelector('[name="' + col.key + '"]');
  if (!container || typeof Quill === "undefined") return;
  const quill = new Quill(container, { theme: "snow", modules: { toolbar: WORD_TOOLBAR } });
  quill.root.innerHTML = initialHtml || "";
  hidden.value = quill.root.innerHTML;
  quill.on("text-change", () => hidden.value = quill.root.innerHTML);
}

function compressImage(file, maxWidth = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("Gagal membaca file."));
    r.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar valid."));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth; }
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        const url = c.toDataURL("image/jpeg", quality);
        resolve({ base64: url.split(",")[1], mimeType: "image/jpeg", filename: file.name.replace(/\.[^.]+$/, "") + ".jpg" });
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  });
}

function alertBox(kind, text) { return '<div class="alert alert--' + kind + '">' + escapeHTML(text) + "</div>"; }
function escapeHTML(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function escapeAttr(s) { return escapeHTML(s).replace(/"/g, "&quot;"); }

/* Unggah ikon (PNG agar latar transparan tetap terjaga) */
document.addEventListener("change", async (e) => {
  const key = e.target.dataset.icon, file = key && e.target.files[0];
  if (!file) return;
  const status = document.getElementById("status-" + key);
  status.textContent = "Mengunggah…";
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 192 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/png");
    const r = await apiPost({ action: "uploadImage", base64: url.split(",")[1], mimeType: "image/png", filename: key + ".png", category: "profil" });
    if (!r.success) throw new Error(r.message);
    document.querySelector('#profil-form [name="' + key + '"]').value = r.id;
    document.getElementById("preview-" + key).src = url;
    status.textContent = "Berhasil. Klik Simpan Perubahan.";
  } catch (err) { status.textContent = "Gagal: " + err.message; }
});
document.addEventListener("click", (e) => {
  const key = e.target.dataset.iconClear;
  if (!key) return;
  document.querySelector('#profil-form [name="' + key + '"]').value = "";
  document.getElementById("preview-" + key).removeAttribute("src");
  document.getElementById("status-" + key).textContent = "Dihapus. Klik Simpan Perubahan.";
});
