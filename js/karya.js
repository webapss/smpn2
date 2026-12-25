/* =========================================================
   SMP NEGERI 2 KRUI — karya.js
   Halaman khusus Karya Murid. Hanya memuat data yang dibutuhkan
   (karya + profil + pengaturan), bukan seluruh data situs, supaya cepat.
========================================================= */

const KARYA_PAGE_SIZE = 12;
let KARYA_CACHE = [];
let KARYA_FILTER = "Semua";
let KARYA_PAGE = 1;
let STATS = { likes: {}, comments: [] };
const liked = (id) => { try { return localStorage.getItem("suka_" + id) === "1"; } catch (e) { return false; } };
const commentsOf = (id) => STATS.comments.filter((c) => String(c.KaryaID) === String(id));
function socialRow(k) {
  return `<div class="share-row"><button type="button" class="btn-share ${liked(k.ID) ? "is-liked" : ""}" data-like="${escapeAttr(String(k.ID))}">♥ ${STATS.likes[k.ID] || 0}</button><button type="button" class="btn-share" data-comments="${escapeAttr(String(k.ID))}">💬 ${commentsOf(k.ID).length}</button></div>`;
}
async function post(payload) {
  const r = await (await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) })).json();
  if (!r.success) throw new Error(r.message);
  return r;
}
document.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-comments]");
  if (c) return openKarya(c.dataset.comments);
  const b = e.target.closest("[data-like]");
  if (!b || b.disabled) return;
  const id = b.dataset.like, delta = liked(id) ? -1 : 1;
  b.disabled = true;
  try {
    STATS.likes[id] = (await post({ action: "likeKarya", id, delta })).likes;
    try { localStorage.setItem("suka_" + id, delta === 1 ? "1" : "0"); } catch (err) {}
    b.classList.toggle("is-liked", delta === 1);
    drawList();
    b.textContent = "♥ " + STATS.likes[id];
  } catch (err) { alert("Gagal: " + err.message); }
  b.disabled = false;
});
function drawSocial(k) {
  const el = document.getElementById("karya-social");
  el.innerHTML = socialRow(k) + shareButtons(pageLink("karya.html", "karya", k.ID), k.Judul || "Karya Murid") +
    `<h4>Komentar</h4>${commentsOf(k.ID).map((c) => `<div class="comment"><strong>${escapeHTML(c.Nama)}</strong> <small>${escapeHTML(c.Tanggal)}</small><br>${escapeHTML(c.Isi)}</div>`).join("") || "<p>Belum ada komentar.</p>"}
    <form class="comment-form"><input name="nama" placeholder="Nama" maxlength="40" required><textarea name="isi" placeholder="Tulis komentar yang santun" maxlength="500" required></textarea><button class="btn btn--primary">Kirim komentar</button></form>`;
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector(".btn");
    btn.disabled = true;
    try {
      STATS.comments.push((await post({ action: "addComment", id: k.ID, nama: f.nama.value, isi: f.isi.value })).comment);
      drawSocial(k); drawList();
    } catch (err) { alert("Gagal: " + err.message); btn.disabled = false; }
  };
}

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  if (toggle && links) toggle.addEventListener("click", () => links.classList.toggle("is-open"));

  const modal = document.getElementById("article-modal");
  modal.querySelectorAll("[data-modal-close]").forEach((el) => el.addEventListener("click", () => modal.classList.remove("is-open")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("is-open"); });

  if (!API_URL || API_URL.indexOf("ISI_URL_") === 0) {
    document.getElementById("karya-list").innerHTML = emptyState("API_URL belum diisi di js/config.js.");
    return;
  }
  loadKarya();
});

async function loadKarya() {
  const list = document.getElementById("karya-list");
  try {
    const get = (action) => fetch(API_URL + "?action=" + action).then((r) => r.json());
    const [karya, settings, profil] = await Promise.all([get("karyaMurid"), get("settings"), get("profil")]);

    if (profil && profil.NamaSekolah) document.querySelectorAll("[data-nama-sekolah]").forEach((el) => el.textContent = profil.NamaSekolah);
    if (profil && profil.LogoURL) {
      const logo = document.getElementById("brand-logo");
      logo.src = profil.LogoURL; logo.style.display = "block";
      document.getElementById("brand-mark").style.display = "none";
    }

    const raw = settings && settings.Menu_karyamurid;
    if (raw !== undefined && raw !== "" && String(raw).toLowerCase() === "false") {
      list.innerHTML = emptyState("Halaman Karya Murid sedang tidak ditampilkan.");
      return;
    }
    if (karya && karya.error) throw new Error(karya.error);

    KARYA_CACHE = Array.isArray(karya) ? karya : [];
    drawFilter();
    drawList();
    openKarya(new URLSearchParams(location.search).get("karya"));
    get("karyaStats").then((s) => { if (s && s.likes) { STATS = s; drawList(); const k = KARYA_CACHE.find((x) => String(x.ID) === document.getElementById("karya-social").dataset.id); if (k && !document.querySelector("#karya-social textarea")?.value) drawSocial(k); } }).catch(() => {});
  } catch (err) {
    list.innerHTML = emptyState("Gagal memuat karya: " + err.message);
  }
}

function categoriesWithCount() {
  const map = new Map();
  KARYA_CACHE.forEach((k) => {
    const c = String(k.Kategori || "").trim() || "Lainnya";
    map.set(c, (map.get(c) || 0) + 1);
  });
  return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], "id"));
}

function drawFilter() {
  const el = document.getElementById("karya-filter");
  if (!KARYA_CACHE.length) { el.innerHTML = ""; return; }
  const cats = categoriesWithCount();
  const items = [["Semua", KARYA_CACHE.length]].concat(cats);
  el.innerHTML = items.map(([name, n]) =>
    `<button type="button" class="${name === KARYA_FILTER ? "is-active" : ""}" data-cat="${escapeAttr(name)}">${escapeHTML(name)} (${n})</button>`
  ).join("");
  el.querySelectorAll("[data-cat]").forEach((btn) => btn.addEventListener("click", () => {
    KARYA_FILTER = btn.dataset.cat;
    KARYA_PAGE = 1;
    drawFilter();
    drawList();
  }));
}

function catOf(k) { return String(k.Kategori || "").trim() || "Lainnya"; }

function drawList() {
  const el = document.getElementById("karya-list");
  const pagEl = document.getElementById("karya-pagination");
  let items = KARYA_FILTER === "Semua" ? KARYA_CACHE.slice() : KARYA_CACHE.filter((k) => catOf(k) === KARYA_FILTER);

  if (!items.length) {
    el.innerHTML = emptyState(KARYA_CACHE.length ? "Belum ada karya pada kategori ini." : "Belum ada karya yang dipublikasikan.");
    pagEl.innerHTML = "";
    return;
  }

  // Pada tampilan "Semua", urutkan per kategori (lalu terbaru) agar terkelompok rapi.
  if (KARYA_FILTER === "Semua") {
    items.sort((a, b) => catOf(a).localeCompare(catOf(b), "id") || new Date(b.Tanggal || 0) - new Date(a.Tanggal || 0));
  }

  const totalPages = Math.max(1, Math.ceil(items.length / KARYA_PAGE_SIZE));
  KARYA_PAGE = Math.min(Math.max(1, KARYA_PAGE), totalPages);
  const start = (KARYA_PAGE - 1) * KARYA_PAGE_SIZE;
  const paged = items.slice(start, start + KARYA_PAGE_SIZE);

  let html = "";
  let lastCat = null;
  let open = false;
  paged.forEach((k) => {
    const c = catOf(k);
    if (KARYA_FILTER === "Semua" && c !== lastCat) {
      if (open) html += "</div>";
      html += `<h2 class="karya-group-title">${escapeHTML(c)}</h2><div class="grid grid--4 karya-grid">`;
      open = true; lastCat = c;
    } else if (!open) {
      html += '<div class="grid grid--4 karya-grid">'; open = true;
    }
    html += `
      <article class="card karya-card">
        ${k.Gambar ? `<div class="card__media"><img src="${escapeAttr(k.Gambar)}" alt="${escapeAttr(k.Judul || "")}" loading="lazy"></div>` : ""}
        <div class="card__body">
          <span class="karya-badge">${escapeHTML(c)}</span>
          <h3 class="card__title">${escapeHTML(k.Judul || "")}</h3>
          <div class="card__date">${escapeHTML([k.Penulis, k.Tanggal].filter(Boolean).join(" · "))}</div>
          <p class="card__excerpt">${escapeHTML(truncate(stripHTML(k.Isi || ""), 110))}</p>
          <button type="button" class="card__more" data-open-karya="${escapeAttr(String(k.ID))}">Baca karya →</button>
          ${socialRow(k)}
          ${shareButtons(pageLink("karya.html", "karya", k.ID), k.Judul || "Karya Murid")}
        </div>
      </article>`;
  });
  if (open) html += "</div>";
  el.innerHTML = html;

  el.querySelectorAll("[data-open-karya]").forEach((btn) => btn.addEventListener("click", () => openKarya(btn.dataset.openKarya)));
  drawPagination(pagEl, KARYA_PAGE, items.length, totalPages);
}

function drawPagination(container, current, total, totalPages) {
  if (total <= KARYA_PAGE_SIZE) { container.innerHTML = "<span>Menampilkan " + total + " karya.</span>"; return; }
  const start = (current - 1) * KARYA_PAGE_SIZE + 1;
  const end = Math.min(total, current * KARYA_PAGE_SIZE);
  let btns = '<button type="button" class="pagination__btn" data-pg="' + (current - 1) + '"' + (current <= 1 ? " disabled" : "") + '>‹ Sebelumnya</button>';
  for (let p = 1; p <= totalPages; p++) btns += '<button type="button" class="pagination__btn' + (p === current ? " is-active" : "") + '" data-pg="' + p + '">' + p + "</button>";
  btns += '<button type="button" class="pagination__btn" data-pg="' + (current + 1) + '"' + (current >= totalPages ? " disabled" : "") + '>Berikutnya ›</button>';
  container.innerHTML = "<span>Menampilkan <strong>" + start + "–" + end + "</strong> dari <strong>" + total + "</strong> karya</span><div class=\"pagination__btns\">" + btns + "</div>";
  container.querySelectorAll("[data-pg]").forEach((b) => b.addEventListener("click", () => {
    const t = Number(b.dataset.pg);
    if (!b.disabled && t >= 1 && t <= totalPages) {
      KARYA_PAGE = t; drawList();
      document.getElementById("karya-filter").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }));
}

function openKarya(id) {
  const k = KARYA_CACHE.find((x) => String(x.ID) === String(id));
  if (!k) return;
  document.getElementById("modal-article-date").textContent = [catOf(k), k.Penulis, k.Tanggal].filter(Boolean).join(" · ");
  document.getElementById("modal-article-title").textContent = k.Judul || "";
  const img = document.getElementById("modal-article-img");
  if (k.Gambar) { img.src = k.Gambar; img.alt = k.Judul || ""; img.style.display = "block"; } else { img.style.display = "none"; }
  document.getElementById("modal-article-body").innerHTML = sanitizeHTML(k.Isi || "");
  document.getElementById("karya-social").dataset.id = String(k.ID);
  drawSocial(k);
  document.getElementById("article-modal").classList.add("is-open");
}

/* ---------- util ---------- */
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
  try { const u = new URL(String(val || "").trim()); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : ""; } catch { return ""; }
}
function emptyState(t) { return '<div class="empty-state">' + escapeHTML(t) + "</div>"; }
function stripHTML(h) { const d = document.createElement("div"); d.innerHTML = sanitizeHTML(h); return d.textContent || ""; }
function truncate(s, n) { return s.length > n ? s.slice(0, n).trim() + "…" : s; }
function escapeHTML(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function escapeAttr(s) { return escapeHTML(s).replace(/"/g, "&quot;"); }
