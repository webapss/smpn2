let DATA = [];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
function clean(html) {
  const d = new DOMParser().parseFromString(String(html || ""), "text/html");
  d.querySelectorAll("script,style,iframe,object,embed").forEach((n) => n.remove());
  d.querySelectorAll("*").forEach((el) => Array.from(el.attributes).forEach((a) => {
    if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*(javascript|vbscript):/i.test(a.value))) el.removeAttribute(a.name);
  }));
  return d.body;
}
function draw() {
  const m = $("f-bulan").value, y = $("f-tahun").value;
  const items = DATA.filter((p) => (!y || String(p.Tanggal).slice(0, 4) === y) && (!m || String(p.Tanggal).slice(5, 7) === m));
  $("list").innerHTML = items.map((p) => `
    <article class="announcement-row"><div>
      <div class="announcement-row__meta">${esc([p.Tanggal, p.Penulis].filter(Boolean).join(" · "))}</div>
      <h3 class="announcement-row__title">${esc(p.Judul)}</h3>
      <p class="announcement-row__excerpt">${esc(clean(p.Isi).textContent.slice(0, 160))}</p>
      <button type="button" class="card__more" data-open="${esc(p.ID)}">Baca pengumuman →</button>
      ${shareButtons(pageLink("pengumuman.html", "id", p.ID), p.Judul || "Pengumuman")}
    </div>${p.Gambar ? `<img class="announcement-row__thumb" src="${esc(p.Gambar)}" alt="">` : ""}</article>`).join("")
    || '<div class="empty-state">Tidak ada pengumuman pada periode ini.</div>';
}
function openItem(id) {
  const p = DATA.find((x) => String(x.ID) === String(id));
  if (!p) return;
  $("modal-article-date").textContent = [p.Tanggal, p.Penulis].filter(Boolean).join(" · ");
  $("modal-article-title").textContent = p.Judul || "";
  $("modal-article-img").style.display = p.Gambar ? "block" : "none";
  if (p.Gambar) $("modal-article-img").src = p.Gambar;
  $("modal-article-body").innerHTML = clean(p.Isi).innerHTML;
  $("modal-share").innerHTML = shareButtons(pageLink("pengumuman.html", "id", p.ID), p.Judul || "Pengumuman");
  $("article-modal").classList.add("is-open");
}
document.addEventListener("DOMContentLoaded", async () => {
  document.querySelector(".nav__toggle").onclick = () => $("nav-links").classList.toggle("is-open");
  document.querySelectorAll("[data-modal-close]").forEach((el) => el.onclick = () => $("article-modal").classList.remove("is-open"));
  $("list").onclick = (e) => { const b = e.target.closest("[data-open]"); if (b) openItem(b.dataset.open); };
  BULAN.forEach((n, i) => $("f-bulan").add(new Option(n, String(i + 1).padStart(2, "0"))));
  $("f-bulan").onchange = $("f-tahun").onchange = draw;
  try {
    const get = (a) => fetch(API_URL + "?action=" + a).then((r) => r.json());
    const [list, profil, settings] = await Promise.all([get("pengumuman"), get("profil"), get("settings")]);
    if (profil.NamaSekolah) document.querySelectorAll("[data-nama-sekolah]").forEach((el) => el.textContent = profil.NamaSekolah);
    if (profil.LogoURL) { $("brand-logo").src = profil.LogoURL; $("brand-logo").style.display = "block"; $("brand-mark").style.display = "none"; }
    if (String(settings.Menu_pengumuman).toLowerCase() === "false") { $("list").innerHTML = '<div class="empty-state">Halaman ini sedang tidak ditampilkan.</div>'; return; }
    if (!Array.isArray(list)) throw new Error(list.error);
    DATA = list;
    [...new Set(list.map((p) => String(p.Tanggal).slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort().reverse().forEach((y) => $("f-tahun").add(new Option(y, y)));
    draw();
    openItem(new URLSearchParams(location.search).get("id"));
  } catch (err) { $("list").innerHTML = '<div class="empty-state">Gagal memuat pengumuman.</div>'; }
});
