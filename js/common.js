/* Ikon web (diunggah admin) */
const ICONS = !document.getElementById("admin-shell") && API_URL.indexOf("ISI_URL_") !== 0
  ? fetch(API_URL + "?action=icons").then((r) => r.json()).catch(() => ({})) : Promise.resolve({});
ICONS.then((i) => {
  if (!i.IconWeb) return;
  const l = document.createElement("link"); l.rel = "icon"; l.href = i.IconWeb; document.head.appendChild(l);
});

/* Pengunjung online & tombol bagikan (dipakai semua halaman) */
(function () {
  let sid;
  try { sid = sessionStorage.getItem("sid"); } catch (e) {}
  if (!sid) { sid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem("sid", sid); } catch (e) {} }
  async function ping() {
    if (document.hidden || !API_URL || API_URL.indexOf("ISI_URL_") === 0) return;
    let token = "";
    if (document.getElementById("admin-shell") && !(typeof TOKEN !== "undefined" && TOKEN)) return;
    if (document.getElementById("admin-shell")) token = typeof TOKEN !== "undefined" && TOKEN ? TOKEN : "";
    try {
      const r = await (await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "ping", sid, token }) })).json();
      const el = document.getElementById("online-info");
      if (r.success && el) el.textContent = "● Online: " + r.web + " di web utama" + (token ? " · " + r.admin + " di admin" : " · " + r.admin + " admin");
    } catch (e) {}
  }
  document.addEventListener("DOMContentLoaded", () => { ping(); setInterval(ping, 60000); });
  document.addEventListener("visibilitychange", ping);
})();

function shareButtons(url, title) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const a = (href, label) => `<a class="btn-share" target="_blank" rel="noopener" href="${href}">${label}</a>`;
  return `<div class="share-row">${a("https://wa.me/?text=" + t + "%20" + u, "WhatsApp")}${a("https://www.facebook.com/sharer/sharer.php?u=" + u, "Facebook")}${a("https://twitter.com/intent/tweet?text=" + t + "&url=" + u, "X")}${a("https://t.me/share/url?url=" + u + "&text=" + t, "Telegram")}<button type="button" class="btn-share" data-copy="${url}">Salin link</button></div>`;
}
function pageLink(page, key, id) {
  const u = new URL(page, location.href); u.search = ""; u.hash = ""; u.searchParams.set(key, id); return u.href;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "✓ Tersalin"; }
  catch (err) { prompt("Salin link ini:", b.dataset.copy); }
});
