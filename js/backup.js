/* Backup/restore database + moderasi komentar (khusus Admin) */
document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const status = (kind, t) => { $("backup-status").innerHTML = alertBox(kind, t); };
  const call = async (payload) => { const r = await apiPost(payload); if (!r.success) throw new Error(r.message); return r; };

  // Semua sel yang menyimpan ID file Google Drive: [sheet, baris, kolom]
  function imageCells(sheets) {
    const out = [];
    Object.entries(sheets).forEach(([name, rows]) => rows.slice(1).forEach((row) => row.forEach((v, i) => {
      const isImg = ["Gambar", "URLGambar", "FotoURL"].includes(rows[0][i]) || (name === "Profil" && row[0] === "LogoURL" && i === 1) || (name === "Settings" && String(row[0]).startsWith("Icon") && i === 1);
      if (isImg && /^[\w-]{20,}$/.test(String(v))) out.push([row, i]);
    })));
    return out;
  }
  async function busy(btn, fn) {
    btn.disabled = true;
    window.onbeforeunload = () => true;
    try { await fn(); } catch (err) { status("error", "Gagal: " + err.message); }
    btn.disabled = false;
    window.onbeforeunload = null;
  }

  $("btn-backup").onclick = (e) => busy(e.target, async () => {
    status("info", "Membaca database…");
    const { sheets } = await call({ action: "backupData" });
    const ids = [...new Set(imageCells(sheets).map(([r, i]) => String(r[i])))];
    const files = {}, missing = [];
    for (let n = 0; n < ids.length; n++) {
      status("info", `Mengambil foto ${n + 1} dari ${ids.length}…`);
      try { files[ids[n]] = (await call({ action: "backupFile", id: ids[n] })).file; } catch (err) { missing.push(ids[n]); }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: "smpn2-backup", version: 1, sheets, files })], { type: "application/json" }));
    a.download = "backup-sekolah-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    status(missing.length ? "error" : "success", missing.length ? `Backup diunduh, tetapi ${missing.length} foto TIDAK ikut (gagal diambil).` : "Backup berhasil diunduh.");
  });

  $("btn-restore").onclick = (e) => busy(e.target, async () => {
    const f = $("restore-file").files[0];
    if (!f) throw new Error("Pilih file backup dulu.");
    const data = JSON.parse(await f.text());
    if (data.format !== "smpn2-backup" || !data.sheets || !data.sheets.Admin) throw new Error("Bukan file backup yang valid.");
    if (prompt('Data saat ini akan ditimpa. Ketik RESTORE untuk lanjut.') !== "RESTORE") return;
    const ids = Object.keys(data.files || {}), map = {};
    for (let n = 0; n < ids.length; n++) {
      status("info", `Mengunggah foto ${n + 1} dari ${ids.length}…`);
      map[ids[n]] = (await call({ action: "restoreFile", file: data.files[ids[n]] })).id;
    }
    imageCells(data.sheets).forEach(([r, i]) => { if (map[r[i]]) r[i] = map[r[i]]; });
    status("info", "Menulis database…");
    await call({ action: "restoreData", sheets: data.sheets });
    status("success", "Restore selesai. Muat ulang halaman dan login dengan akun dari backup.");
  });

  async function loadComments() {
    const r = await (await fetch(API_URL + "?action=karyaStats")).json();
    $("comment-admin").innerHTML = (r.comments || []).reverse().map((c) =>
      `<div class="comment"><strong>${escapeHTML(c.Nama)}</strong> (karya #${escapeHTML(c.KaryaID)}): ${escapeHTML(c.Isi)} <button type="button" class="btn-share" data-del="${escapeAttr(String(c.ID))}">Hapus</button></div>`).join("") || "<p>Belum ada komentar.</p>";
  }
  $("load-comments").onclick = loadComments;
  $("comment-admin").onclick = async (e) => {
    const id = e.target.dataset.del;
    if (!id || !confirm("Hapus komentar ini?")) return;
    try { await call({ action: "deleteComment", id }); loadComments(); } catch (err) { alert(err.message); }
  };
});
