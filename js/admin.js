/* =========================================================
   ADMIN PANEL — admin.js
   Semua aksi tulis (simpan/hapus/upload) memerlukan token login
   yang didapat dari aksi 'login' dan disimpan di localStorage
   (aman di sini karena ini halaman statis biasa, bukan artifact).
========================================================= */

let TOKEN = localStorage.getItem("admin_token") || "";
let CURRENT_ROLE = localStorage.getItem("admin_role") || "";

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
      { key: "Kategori", label: "Kategori", type: "text" },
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
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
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
      CURRENT_ROLE = data.role || "editor";
      localStorage.setItem("admin_token", TOKEN);
      localStorage.setItem("admin_role", CURRENT_ROLE);
      localStorage.setItem("admin_name", data.name || data.username);
      localStorage.setItem("admin_username", data.username);
      showDashboard();
    } else {
      alertEl.innerHTML = alertBox("err", data.message || "Login gagal.");
    }
  });
}

function initLogout() {
  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_role");
    localStorage.removeItem("admin_name");
    localStorage.removeItem("admin_username");
    TOKEN = "";
    location.reload();
  });
}

function showDashboard() {
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("admin-shell").style.display = "grid";
  initProfilRichEditors();
  loadProfilForm();
  Object.keys(RESOURCES).forEach(loadResource);
  applyRoleUI();
  initMegaMenu();
  initUserManagement();
  initPhotoPreview();
}

function applyRoleUI() {
  document.querySelectorAll('[data-admin-only]').forEach(el => { el.hidden = CURRENT_ROLE !== 'admin'; });
  if (CURRENT_ROLE !== 'admin') {
    document.querySelectorAll('.admin-nav [data-panel], #admin-mega-menu [data-panel]').forEach(el => {
      if (!['panel-galeri', 'panel-akun'].includes(el.dataset.panel)) el.hidden = true;
    });
    activatePanel('panel-galeri');
  }
}

function initMegaMenu() {
  const toggle = document.getElementById('mega-menu-toggle');
  const menu = document.getElementById('admin-mega-menu');
  if (!toggle || toggle.dataset.ready) return;
  toggle.dataset.ready = '1';
  toggle.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    toggle.setAttribute('aria-expanded', String(!menu.hidden));
  });
  menu.querySelectorAll('[data-panel]').forEach(btn => btn.addEventListener('click', () => {
    activatePanel(btn.dataset.panel);
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }));
}

function activatePanel(panelId) {
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.toggle('is-active', p.id === panelId));
  document.querySelectorAll('.admin-nav [data-panel]').forEach(b => b.classList.toggle('is-active', b.dataset.panel === panelId));
}

function initUserManagement() {
  const form = document.getElementById('user-form');
  if (!form || form.dataset.ready) return;
  form.dataset.ready = '1';
  if (CURRENT_ROLE !== 'admin') return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const alert = document.getElementById('pengguna-alert'); alert.innerHTML = '';
    const data = await apiPost({ action:'createUser', username:form.username.value.trim(), name:form.name.value.trim(), password:form.password.value });
    if (data.success) { alert.innerHTML = alertBox('ok', data.message || 'Akun berhasil dibuat.'); form.reset(); loadUsers(); }
    else alert.innerHTML = alertBox('err', data.message || 'Gagal membuat akun.');
  });
  loadUsers();
}

async function loadUsers() {
  if (CURRENT_ROLE !== 'admin') return;
  const users = await apiGet('adminUsers', { token:TOKEN });
  const el = document.getElementById('users-table');
  if (!el) return;
  if (!Array.isArray(users)) { el.innerHTML = alertBox('err', users.message || users.error || 'Gagal memuat pengguna.'); return; }
  el.innerHTML = `<table class="admin-table"><thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Status</th><th></th></tr></thead><tbody>${users.map(u => `<tr><td>${escapeHTML(u.Username)}</td><td>${escapeHTML(u.Nama)}</td><td>${escapeHTML(u.Role)}</td><td>${escapeHTML(u.Status)}</td><td class="row-actions">${u.Username === localStorage.getItem('admin_username') ? '' : `<button class="action-delete" data-user-delete="${escapeHTML(u.Username)}">Hapus</button>`}</td></tr>`).join('')}</tbody></table>`;
  el.querySelectorAll('[data-user-delete]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm(`Hapus akun ${btn.dataset.userDelete}?`)) return;
    const result = await apiPost({action:'deleteUser', username:btn.dataset.userDelete});
    if (result.success) loadUsers(); else document.getElementById('pengguna-alert').innerHTML = alertBox('err', result.message || 'Gagal menghapus akun.');
  }));
}

function initPhotoPreview() {
  const modal = document.getElementById('photo-preview-modal');
  if (!modal || modal.dataset.ready) return;
  modal.dataset.ready = '1';
  const close = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden','true'); };
  modal.querySelector('.photo-preview-close').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('click', e => {
    const img = e.target.closest('[data-photo-preview]');
    if (!img) return;
    document.getElementById('photo-preview-image').src = img.dataset.photoPreview;
    document.getElementById('photo-preview-caption').textContent = img.dataset.photoCaption || '';
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden','false');
  });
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
      activatePanel(btn.dataset.panel);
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
            ${imageCol ? `<td>${item[imageCol.key + "Preview"] ? `<img class="thumb preview-click" data-photo-preview="${escapeHTML(item[imageCol.key + "Preview"])}" data-photo-caption="${escapeHTML(item.Judul || item.Nama || '')}" src="${escapeHTML(item[imageCol.key + "Preview"])}" alt="Pratinjau foto" title="Klik untuk memperbesar">` : ''}</td>` : ""}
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
