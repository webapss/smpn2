/* =========================================================
   ADMIN PANEL — admin.js
   Semua aksi tulis (simpan/hapus/upload) memerlukan token login
   yang didapat dari aksi 'login' dan disimpan di localStorage
   (aman di sini karena ini halaman statis biasa, bukan artifact).
========================================================= */

let TOKEN = localStorage.getItem("admin_token") || "";
let CURRENT_ROLE = localStorage.getItem("admin_role") || "Admin";
let CURRENT_NAMA = localStorage.getItem("admin_nama") || "";
let CURRENT_USERNAME = localStorage.getItem("admin_username") || "";
let GALERI_LABELS = [];

const PROFIL_KEYS = ["NamaSekolah", "LogoURL", "NPSN", "JumlahSiswa", "Sejarah", "Visi", "Misi", "Alamat", "Telepon", "Email"];
const RICHTEXT_PROFIL_KEYS = ["Sejarah", "Visi", "Misi"];
const richEditors = {};
const SETTINGS_KEYS = ["GoogleMapsEmbedURL", "Instagram", "Facebook", "YouTube", "EmailPPDB", "LinkPresensiGuru", "LinkERapor", "LinkUjian"];

// Definisi tiap jenis data yang dikelola lewat CRUD generik
const RESOURCES = {
  berita: {
    sheet: "Berita", idField: "ID", listAction: "beritaAdmin", title: "Berita",
    columns: [
      { key: "Judul", label: "Judul", type: "text", required: true },
      { key: "Tanggal", label: "Tanggal", type: "date" },
      { key: "Gambar", label: "Gambar", type: "image" },
      { key: "Isi", label: "Isi Berita", type: "richtext", full: true },
      { key: "Penulis", label: "Penulis", type: "text" },
      { key: "Status", label: "Status", type: "select", options: ["Publish", "Draft"] }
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
      { key: "Nama", label: "Nama", type: "text", required: true },
      { key: "NIP", label: "NIP", type: "text" },
      { key: "Jabatan", label: "Jabatan", type: "text" },
      { key: "FotoURL", label: "Foto", type: "image", full: true },
      { key: "Status", label: "Status", type: "select", options: ["Aktif", "Nonaktif"] }
    ],
    tableColumns: ["Nama", "Jabatan", "Status"]
  },
  alumni: {
    sheet: "Alumni", idField: "ID", listAction: "alumniAdmin", title: "Alumni",
    columns: [
      { key: "Nama", label: "Nama", type: "text", required: true },
      { key: "TahunLulus", label: "Tahun Lulus", type: "number" },
      { key: "KeteranganSaatIni", label: "Keterangan Saat Ini", type: "text" },
      { key: "FotoURL", label: "Foto", type: "image", full: true },
      { key: "Testimoni", label: "Testimoni", type: "textarea", full: true }
    ],
    tableColumns: ["Nama", "TahunLulus", "KeteranganSaatIni"]
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
    document.getElementById("login-alert").innerHTML = alertBox("err", "API_URL belum diisi di js/config.js.");
    return;
  }
  if (TOKEN) showDashboard();
  initLoginForm();
  initSidebar();
  initLogout();
  initProfilForm();
  initPasswordForm();
  initAddButtons();
  initLogoUpload();
  initLabelForm();
  initAddUserButton();
});

/* ---------------- HELPERS API ---------------- */
async function apiGet(action, params = {}) {
  const qs = new URLSearchParams({ action, ...params }).toString();
  const res = await fetch(`${API_URL}?${qs}`);
  return res.json();
}
async function apiPost(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ token: TOKEN, ...payload })
  });
  return res.json();
}
function alertBox(kind, text) {
  return `<div class="alert alert--${kind}">${escapeHTML(text)}</div>`;
}
function escapeHTML(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ---------------- LOGIN / LOGOUT ---------------- */
function initLoginForm() {
  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById("login-alert");
    alertEl.innerHTML = "";
    const data = await apiPost({
      action: "login",
      username: form.username.value.trim(),
      password: form.password.value
    });
    if (data.success) {
      TOKEN = data.token;
      CURRENT_ROLE = data.role || "Admin";
      CURRENT_NAMA = data.nama || "";
      CURRENT_USERNAME = data.username || "";
      localStorage.setItem("admin_token", TOKEN);
      localStorage.setItem("admin_role", CURRENT_ROLE);
      localStorage.setItem("admin_nama", CURRENT_NAMA);
      localStorage.setItem("admin_username", CURRENT_USERNAME);
      showDashboard();
    } else {
      alertEl.innerHTML = alertBox("err", data.message || "Login gagal.");
    }
  });
}

function initLogout() {
  document.getElementById("logout-btn").addEventListener("click", () => {
    ["admin_token", "admin_role", "admin_nama", "admin_username"].forEach((k) => localStorage.removeItem(k));
    TOKEN = "";
    location.reload();
  });
}

function showDashboard() {
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("admin-shell").style.display = "grid";
  applyRoleRestrictions();

  loadGaleriLabels();
  loadResource("galeri");

  if (CURRENT_ROLE === "Admin") {
    initProfilRichEditors();
    loadProfilForm();
    loadResource("berita");
    loadResource("pegawai");
    loadResource("alumni");
    loadUserAccounts();
  }
}

// Petugas Galeri hanya boleh melihat/mengelola menu Galeri dan Akun Saya —
// menu lain disembunyikan di sini, DAN tetap ditolak di sisi server
// (lihat Code.gs) seandainya seseorang mencoba memanggil API-nya langsung.
function applyRoleRestrictions() {
  const isAdmin = CURRENT_ROLE === "Admin";
  const badge = document.getElementById("role-badge");
  if (badge) badge.textContent = isAdmin ? "Admin" : "Petugas Galeri";

  document.querySelectorAll("[data-admin-only]").forEach((el) => {
    el.style.display = isAdmin ? "" : "none";
  });

  if (!isAdmin) {
    document.querySelectorAll(".admin-nav button").forEach((b) => b.classList.remove("is-active"));
    document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("is-active"));
    document.querySelector('[data-panel="panel-galeri"]').classList.add("is-active");
    document.getElementById("panel-galeri").classList.add("is-active");
  }
}

function initProfilRichEditors() {
  RICHTEXT_PROFIL_KEYS.forEach((key) => {
    if (richEditors[key]) return; // jangan buat ulang kalau sudah ada
    const container = document.getElementById(`editor-${key}`);
    if (!container || typeof Quill === "undefined") return;
    richEditors[key] = new Quill(container, {
      theme: "snow",
      modules: { toolbar: [["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["clean"]] }
    });
    richEditors[key].on("text-change", () => {
      document.querySelector(`#profil-form [name="${key}"]`).value = richEditors[key].root.innerHTML;
    });
  });
}

/* ---------------- SIDEBAR NAV ---------------- */
function initSidebar() {
  const buttons = document.querySelectorAll(".admin-nav button");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("is-active"));
      document.getElementById(btn.dataset.panel).classList.add("is-active");
    });
  });
}

/* ---------------- PROFIL & KONTAK ---------------- */
async function loadProfilForm() {
  const [data, rawProfil] = await Promise.all([apiGet("all"), apiGet("profilAdmin", { token: TOKEN })]);
  const profil = data.profil || {};
  const settings = data.settings || {};
  const form = document.getElementById("profil-form");
  [...PROFIL_KEYS, ...SETTINGS_KEYS].forEach((key) => {
    const input = form.querySelector(`[name="${key}"]`);
    if (!input) return;
    // LogoURL disimpan sebagai ID file mentah di hidden input (dari profilAdmin),
    // supaya kalau disimpan ulang tanpa ganti foto, ID-nya tidak tertimpa data URI.
    const value = key === "LogoURL" ? (rawProfil.LogoURL || "") : (PROFIL_KEYS.includes(key) ? profil[key] : settings[key]) || "";
    input.value = value;
    if (richEditors[key]) richEditors[key].root.innerHTML = value;
  });

  const logoPreview = document.getElementById("preview-LogoURL");
  if (logoPreview) logoPreview.src = profil.LogoURL || ""; // versi sudah diresolusi (data URI), untuk pratinjau

  const schoolName = profil.NamaSekolah;
  if (schoolName) {
    document.querySelectorAll("[data-nama-sekolah]").forEach((el) => (el.textContent = schoolName));
  }
}

function initLogoUpload() {
  const fileInput = document.getElementById("upload-LogoURL");
  if (!fileInput) return;
  const statusEl = document.getElementById("status-LogoURL");
  const previewImg = document.getElementById("preview-LogoURL");
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    statusEl.textContent = "Mengompres & mengunggah...";
    try {
      const { base64, mimeType, filename } = await compressImage(file, 500, 0.9);
      const data = await apiPost({ action: "uploadImage", base64, mimeType, filename, category: "profil" });
      if (data.success) {
        document.querySelector('#profil-form [name="LogoURL"]').value = data.id;
        previewImg.src = `data:${mimeType};base64,${base64}`;
        statusEl.textContent = "Berhasil diunggah. Klik \"Simpan Perubahan\" untuk menerapkan.";
      } else {
        statusEl.textContent = "Gagal: " + (data.message || "tidak diketahui.");
      }
    } catch (err) {
      statusEl.textContent = "Gagal memproses gambar: " + err.message;
    }
  });
}

function initProfilForm() {
  const form = document.getElementById("profil-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById("profil-alert");
    alertEl.innerHTML = "";
    const profilValues = {};
    const settingsValues = {};
    PROFIL_KEYS.forEach((k) => (profilValues[k] = form.querySelector(`[name="${k}"]`).value));
    SETTINGS_KEYS.forEach((k) => (settingsValues[k] = form.querySelector(`[name="${k}"]`).value));

    const r1 = await apiPost({ action: "saveKeyValue", sheet: "Profil", values: profilValues });
    const r2 = await apiPost({ action: "saveKeyValue", sheet: "Settings", values: settingsValues });

    if (r1.success && r2.success) {
      alertEl.innerHTML = alertBox("ok", "Perubahan berhasil disimpan.");
    } else {
      alertEl.innerHTML = alertBox("err", r1.message || r2.message || "Gagal menyimpan.");
    }
  });
}

/* ---------------- GANTI PASSWORD ---------------- */
function initPasswordForm() {
  const form = document.getElementById("password-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById("akun-alert");
    alertEl.innerHTML = "";
    const data = await apiPost({
      action: "changePassword",
      oldPassword: form.oldPassword.value,
      newPassword: form.newPassword.value
    });
    if (data.success) {
      alertEl.innerHTML = alertBox("ok", "Password berhasil diganti.");
      form.reset();
    } else {
      alertEl.innerHTML = alertBox("err", data.message || "Gagal mengganti password.");
    }
  });
}

/* ---------------- LABEL GALERI ---------------- */
async function loadGaleriLabels() {
  const list = await apiGet("galeriLabel");
  GALERI_LABELS = Array.isArray(list) ? list : [];
  renderLabelList();
}

function renderLabelList() {
  const el = document.getElementById("label-list");
  if (!el) return;
  if (!GALERI_LABELS.length) {
    el.innerHTML = `<span style="color:var(--ink-soft);font-size:0.85rem;">Belum ada label.</span>`;
    return;
  }
  el.innerHTML = GALERI_LABELS.map((l) => `
    <span style="display:inline-flex;align-items:center;gap:6px;background:var(--sage-50);border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:0.85rem;color:var(--teal-900);">
      ${escapeHTML(l.Nama)}
      <button type="button" data-delete-label="${escapeHTML(String(l.ID))}" style="background:none;border:none;cursor:pointer;color:var(--ink-soft);font-weight:700;line-height:1;">×</button>
    </span>
  `).join("");
  el.querySelectorAll("[data-delete-label]").forEach((btn) =>
    btn.addEventListener("click", () => deleteLabel(btn.dataset.deleteLabel))
  );
}

function initLabelForm() {
  const btn = document.getElementById("add-label-btn");
  if (!btn) return;
  const input = document.getElementById("new-label-input");
  btn.addEventListener("click", async () => {
    const nama = input.value.trim();
    if (!nama) return;
    const data = await apiPost({ action: "saveRow", sheet: "Label", idField: "ID", row: { Nama: nama } });
    if (data.success) {
      input.value = "";
      loadGaleriLabels();
    } else {
      alert(data.message || "Gagal menambah label.");
    }
  });
}

async function deleteLabel(id) {
  if (!confirm("Hapus label ini? Foto yang sudah memakai label ini tidak ikut terhapus, hanya labelnya hilang dari daftar pilihan.")) return;
  const data = await apiPost({ action: "deleteRow", sheet: "Label", idField: "ID", id });
  if (data.success) loadGaleriLabels();
  else alert(data.message || "Gagal menghapus label.");
}

/* ---------------- AKUN PENGGUNA (hanya Admin) ---------------- */
async function loadUserAccounts() {
  const users = await apiGet("users", { token: TOKEN });
  renderUserTable(Array.isArray(users) ? users : []);
}

function renderUserTable(users) {
  const el = document.getElementById("table-user");
  if (!el) return;
  if (!users.length) {
    el.innerHTML = `<div class="empty-state">Belum ada akun pengguna.</div>`;
    return;
  }
  el.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th></th></tr></thead>
      <tbody>
        ${users.map((u) => `
          <tr>
            <td>${escapeHTML(u.Username)}</td>
            <td>${escapeHTML(u.NamaPengguna || "-")}</td>
            <td>${u.Role === "Admin" ? "Admin (akses penuh)" : "Petugas Galeri"}</td>
            <td class="row-actions">
              <button class="action-edit" data-reset-user="${escapeHTML(u.Username)}">Reset Password</button>
              ${u.Username === CURRENT_USERNAME ? "" : `<button class="action-delete" data-delete-user="${escapeHTML(u.Username)}">Hapus</button>`}
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
  el.querySelectorAll("[data-delete-user]").forEach((b) =>
    b.addEventListener("click", () => deleteUserAccount(b.dataset.deleteUser))
  );
  el.querySelectorAll("[data-reset-user]").forEach((b) =>
    b.addEventListener("click", () => resetUserPassword(b.dataset.resetUser))
  );
}

function initAddUserButton() {
  const btn = document.getElementById("add-user-btn");
  if (!btn) return;
  btn.addEventListener("click", () => openUserForm());
}

function openUserForm() {
  const container = document.getElementById("form-user");
  container.innerHTML = `
    <div class="form-panel">
      <h3>Tambah Pengguna</h3>
      <div class="crud-alert"></div>
      <form id="user-form">
        <div class="form-grid">
          <div class="field"><label>Username</label><input name="username" type="text" required></div>
          <div class="field"><label>Password</label><input name="password" type="password" required minlength="6"></div>
          <div class="field"><label>Nama Pengguna</label><input name="nama" type="text" required></div>
          <div class="field"><label>Peran</label>
            <select name="role">
              <option value="PetugasGaleri">Petugas Galeri (hanya kelola Galeri)</option>
              <option value="Admin">Admin (akses penuh)</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn--primary">Simpan</button>
          <button type="button" class="btn btn--outline" data-cancel>Batal</button>
        </div>
      </form>
    </div>
  `;
  const form = container.querySelector("form");
  form.querySelector("[data-cancel]").addEventListener("click", () => (container.innerHTML = ""));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = container.querySelector(".crud-alert");
    const data = await apiPost({
      action: "createUser",
      username: form.username.value.trim(),
      password: form.password.value,
      nama: form.nama.value.trim(),
      role: form.role.value
    });
    if (data.success) {
      container.innerHTML = "";
      loadUserAccounts();
    } else {
      alertEl.innerHTML = alertBox("err", data.message || "Gagal menambah pengguna.");
    }
  });
}

async function deleteUserAccount(username) {
  if (!confirm(`Hapus akun "${username}"? Pengguna ini tidak akan bisa login lagi.`)) return;
  const data = await apiPost({ action: "deleteUser", username });
  if (data.success) loadUserAccounts();
  else alert(data.message || "Gagal menghapus akun.");
}

async function resetUserPassword(username) {
  const newPassword = prompt(`Masukkan password baru untuk "${username}" (minimal 6 karakter):`);
  if (!newPassword) return;
  if (newPassword.length < 6) {
    alert("Password minimal 6 karakter.");
    return;
  }
  const data = await apiPost({ action: "resetUserPassword", username, newPassword });
  if (data.success) alert("Password berhasil direset. Beri tahu penggunanya.");
  else alert(data.message || "Gagal reset password.");
}

/* ---------------- CRUD GENERIK (Berita/Galeri/Pegawai/Alumni) ---------------- */
function initAddButtons() {
  document.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => openForm(btn.dataset.add, null));
  });
}

async function loadResource(key) {
  const res = RESOURCES[key];
  const items = await apiGet(res.listAction, { token: TOKEN });
  renderTable(key, Array.isArray(items) ? items : []);
}

function renderTable(key, items) {
  const res = RESOURCES[key];
  const container = document.getElementById(`table-${key}`);
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">Belum ada data ${res.title.toLowerCase()}.</div>`;
    return;
  }
  const imageCol = res.columns.find((c) => c.type === "image");
  container.innerHTML = `
    <table class="admin-table">
      <thead><tr>
        ${imageCol ? "<th></th>" : ""}
        ${res.tableColumns.map((c) => `<th>${c}</th>`).join("")}
        <th></th>
      </tr></thead>
      <tbody>
        ${items.map((item) => `
          <tr>
            ${imageCol ? `<td><img class="thumb" src="${escapeHTML(item[imageCol.key + "Preview"] || "")}" alt=""></td>` : ""}
            ${res.tableColumns.map((c) => `<td>${escapeHTML(item[c] ?? "")}</td>`).join("")}
            <td class="row-actions">
              <button class="action-edit" data-edit="${key}" data-id="${item[res.idField]}">Edit</button>
              <button class="action-delete" data-del="${key}" data-id="${item[res.idField]}">Hapus</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;

  container.querySelectorAll("[data-edit]").forEach((b) =>
    b.addEventListener("click", () => {
      const item = items.find((it) => String(it[res.idField]) === b.dataset.id);
      openForm(key, item);
    })
  );
  container.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", () => deleteItem(key, b.dataset.id))
  );
}

function openForm(key, item) {
  const res = RESOURCES[key];
  const container = document.getElementById(`form-${key}`);
  const isEdit = !!item;

  container.innerHTML = `
    <div class="form-panel">
      <h3>${isEdit ? "Edit" : "Tambah"} ${res.title}</h3>
      <div class="crud-alert"></div>
      <form data-resource="${key}">
        <div class="form-grid">
          ${res.columns.map((col) => fieldHTML(col, item)).join("")}
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn--primary">Simpan</button>
          <button type="button" class="btn btn--outline" data-cancel>Batal</button>
        </div>
      </form>
    </div>
  `;

  const form = container.querySelector("form");
  res.columns.filter((c) => c.type === "image").forEach((col) => wireImageField(form, col, key));
  res.columns.filter((c) => c.type === "richtext").forEach((col) => wireRichTextField(form, col));
  form.querySelector("[data-cancel]").addEventListener("click", () => (container.innerHTML = ""));
  form.addEventListener("submit", (e) => submitForm(e, key, item, res));
}

function fieldHTML(col, item) {
  const value = item ? (item[col.key] ?? "") : "";
  const widthClass = col.full ? "field--full" : "";

  if (col.type === "textarea") {
    return `<div class="field ${widthClass}"><label>${col.label}</label><textarea name="${col.key}" rows="4">${escapeHTML(value)}</textarea></div>`;
  }
  if (col.type === "select-dynamic") {
    return `<div class="field ${widthClass}"><label>${col.label}</label>
      <select name="${col.key}">
        <option value="">— Pilih label —</option>
        ${GALERI_LABELS.map((l) => `<option value="${escapeHTML(l.Nama)}" ${value === l.Nama ? "selected" : ""}>${escapeHTML(l.Nama)}</option>`).join("")}
      </select>
    </div>`;
  }
  if (col.type === "select") {
    return `<div class="field ${widthClass}"><label>${col.label}</label>
      <select name="${col.key}">${col.options.map((o) => `<option value="${o}" ${value === o ? "selected" : ""}>${o}</option>`).join("")}</select>
    </div>`;
  }
  if (col.type === "richtext") {
    return `<div class="field ${widthClass}">
      <label>${col.label}</label>
      <div class="richtext-editor" data-richtext="${col.key}">${value}</div>
      <input type="hidden" name="${col.key}">
    </div>`;
  }
  if (col.type === "image") {
    const previewValue = item ? (item[col.key + "Preview"] || "") : "";
    return `<div class="field ${widthClass}">
      <label>${col.label}</label>
      <div class="img-field">
        <img class="img-preview" src="${escapeHTML(previewValue)}" alt="">
        <div>
          <input type="file" accept="image/*" data-image-input="${col.key}">
          <div class="upload-status" data-image-status="${col.key}"></div>
        </div>
      </div>
      <input type="hidden" name="${col.key}" value="${escapeHTML(value)}">
    </div>`;
  }
  return `<div class="field ${widthClass}"><label>${col.label}</label><input name="${col.key}" type="${col.type}" value="${escapeHTML(value)}" ${col.required ? "required" : ""}></div>`;
}

function wireImageField(form, col, category) {
  const fileInput = form.querySelector(`[data-image-input="${col.key}"]`);
  const statusEl = form.querySelector(`[data-image-status="${col.key}"]`);
  const hiddenInput = form.querySelector(`[name="${col.key}"]`);
  const previewImg = fileInput.closest(".img-field").querySelector(".img-preview");

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    statusEl.textContent = "Mengompres & mengunggah...";
    try {
      const { base64, mimeType, filename } = await compressImage(file);
      const data = await apiPost({ action: "uploadImage", base64, mimeType, filename, category });
      if (data.success) {
        hiddenInput.value = data.id; // disimpan ke sheet sebagai ID file, bukan URL
        previewImg.src = `data:${mimeType};base64,${base64}`; // pratinjau dari data yang sudah ada di browser
        statusEl.textContent = "Berhasil diunggah.";
      } else {
        statusEl.textContent = "Gagal: " + (data.message || "tidak diketahui.");
      }
    } catch (err) {
      statusEl.textContent = "Gagal memproses gambar: " + err.message;
    }
  });
}

function wireRichTextField(form, col) {
  const container = form.querySelector(`[data-richtext="${col.key}"]`);
  const hiddenInput = form.querySelector(`[name="${col.key}"]`);
  if (!container || typeof Quill === "undefined") return;
  const quill = new Quill(container, {
    theme: "snow",
    modules: { toolbar: [["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["link"], ["clean"]] }
  });
  hiddenInput.value = quill.root.innerHTML;
  quill.on("text-change", () => (hiddenInput.value = quill.root.innerHTML));
}

// Perkecil gambar di browser dulu sebelum diunggah (hemat kuota & lebih cepat dibuka)
function compressImage(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({
          base64: dataUrl.split(",")[1],
          mimeType: "image/jpeg",
          filename: file.name.replace(/\.[^.]+$/, "") + ".jpg"
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function submitForm(e, key, item, res) {
  e.preventDefault();
  const form = e.target;
  const alertEl = form.closest(".form-panel").querySelector(".crud-alert");
  const rowData = {};
  res.columns.forEach((col) => (rowData[col.key] = form.querySelector(`[name="${col.key}"]`).value));
  if (item) rowData[res.idField] = item[res.idField];

  const data = await apiPost({ action: "saveRow", sheet: res.sheet, idField: res.idField, row: rowData });
  if (data.success) {
    document.getElementById(`form-${key}`).innerHTML = "";
    loadResource(key);
  } else {
    alertEl.innerHTML = alertBox("err", data.message || "Gagal menyimpan data.");
  }
}

async function deleteItem(key, id) {
  const res = RESOURCES[key];
  if (!confirm(`Hapus data ${res.title.toLowerCase()} ini? Tindakan tidak bisa dibatalkan.`)) return;
  const data = await apiPost({ action: "deleteRow", sheet: res.sheet, idField: res.idField, id });
  if (data.success) {
    loadResource(key);
  } else {
    alert(data.message || "Gagal menghapus data.");
  }
}
