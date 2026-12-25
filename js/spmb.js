const safe = (v) => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch (e) { return ""; } };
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

document.addEventListener("DOMContentLoaded", async () => {
  document.querySelector(".nav__toggle").onclick = () => document.getElementById("nav-links").classList.toggle("is-open");
  initPPDBForm();
  try {
    const get = (a) => fetch(API_URL + "?action=" + a).then((r) => r.json());
    const [profil, settings] = await Promise.all([get("profil"), get("settings")]);
    if (profil.NamaSekolah) document.querySelectorAll("[data-nama-sekolah]").forEach((el) => el.textContent = profil.NamaSekolah);
    if (profil.LogoURL) { const l = document.getElementById("brand-logo"); l.src = profil.LogoURL; l.style.display = "block"; document.getElementById("brand-mark").style.display = "none"; }
    if (String(settings.Menu_ppdb).toLowerCase() === "false") document.querySelector("#ppdb .wrap").innerHTML = '<div class="empty-state">Pendaftaran SPMB belum dibuka.</div>';
    else if (safe(settings.LinkSPMB)) {
      const a = Object.assign(document.createElement("a"), { href: safe(settings.LinkSPMB), target: "_blank", rel: "noopener", className: "btn btn--primary", textContent: "Buka portal SPMB resmi →" });
      document.getElementById("spmb-link").appendChild(a);
    }
  } catch (e) {}
});
