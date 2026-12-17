# Website Sekolah — SMP Negeri 2 Krui

Website sekolah dengan arsitektur:
- **Frontend**: HTML/CSS/JS statis (ringan, tanpa framework) → di-hosting di **GitHub Pages**.
- **Backend + CMS**: **Google Apps Script** sebagai API, dengan **Google Sheets** sebagai database/konten yang bisa diedit siapa saja tanpa coding.

Kenapa kombinasi ini direkomendasikan (bukan Blogger)?
- GitHub Pages: gratis, cepat dibuka, kontrol penuh atas desain, mudah dihubungkan ke domain sekolah sendiri nantinya.
- Blogger: bagus untuk blog pribadi, tapi sulit dipakai untuk struktur multi-bagian (profil, PPDB, galeri, civitas, sistem) dengan tampilan yang konsisten dan form dinamis seperti PPDB.
- Google Sheets sebagai CMS artinya staf TU/operator bisa menambah berita, foto, data pegawai/alumni cukup dengan mengetik di spreadsheet — tidak perlu sentuh kode sama sekali.

> Jika suatu saat tetap ingin memakai Blogger, itu masih mungkin khusus untuk bagian **Berita** (ambil feed publik Blogger via `?alt=json`) sementara bagian lain tetap pakai Apps Script+Sheets. Beri tahu saya jika ingin dibuatkan versi itu.

---

## 1. Struktur Folder

```
website-sekolah/
├── index.html
├── css/style.css
├── js/config.js       ← isi URL Apps Script Anda di sini
├── js/app.js
└── apps-script/Code.gs ← tempel ke Google Apps Script
```

## 2. Setup Backend (Google Apps Script)

1. Buka [sheets.google.com](https://sheets.google.com), buat Spreadsheet baru. Beri nama misalnya "Data Website Sekolah". Salin **ID spreadsheet** dari URL-nya (bagian di antara `/d/` dan `/edit`).
2. Di spreadsheet tsb: **Extensions → Apps Script**.
3. Hapus isi default `Code.gs`, tempel seluruh isi file `apps-script/Code.gs` dari paket ini.
4. Ganti baris:
   ```js
   SPREADSHEET_ID: 'ISI_ID_SPREADSHEET_ANDA_DI_SINI'
   ```
   dengan ID spreadsheet Anda.
5. Pada dropdown fungsi di toolbar Apps Script, pilih **`setupSheets`**, lalu klik **Run**. Izinkan akses saat diminta (klik akun Anda → Advanced → Go to project (unsafe) → Allow — ini wajar karena ini skrip milik Anda sendiri).
   - Ini otomatis membuat sheet: `Profil`, `Berita`, `Galeri`, `PPDB`, `Pegawai`, `Alumni`, `Settings` lengkap dengan header dan contoh data.
6. **Deploy → New deployment**:
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Klik **Deploy**, salin **URL Web app** yang muncul (diakhiri `/exec`).

## 3. Isi Data Awal di Spreadsheet

Buka kembali spreadsheet, isi/ubah data di setiap sheet:

| Sheet | Kolom | Keterangan |
|---|---|---|
| `Profil` | Key, Value | NamaSekolah, NPSN, Alamat, Telepon, Email, Sejarah, Visi, Misi |
| `Berita` | ID, Judul, Isi, Tanggal, Gambar, Penulis, Status | `Status` harus **`Publish`** agar tampil di web |
| `Galeri` | ID, Judul, URLGambar, Kategori, Tanggal | `URLGambar` boleh link Google Drive (publik) atau hosting gambar lain |
| `PPDB` | — | Terisi otomatis dari formulir di web, tidak perlu diisi manual |
| `Pegawai` | ID, Nama, NIP, Jabatan, FotoURL, Status | `Status` = `Aktif`/`Nonaktif` |
| `Alumni` | ID, Nama, TahunLulus, KeteranganSaatIni, FotoURL, Testimoni | |
| `Settings` | Key, Value | LinkPresensiGuru, LinkERapor, LinkUjian, GoogleMapsEmbedURL, EmailPPDB, Instagram, Facebook, YouTube |

**Tips URL gambar Google Drive**: unggah gambar ke Drive, klik kanan → *Share* → *Anyone with the link*, lalu pakai format:
`https://drive.google.com/uc?export=view&id=FILE_ID`

**Tips embed Google Maps**: di Google Maps, cari lokasi sekolah → *Share* → tab *Embed a map* → salin URL di dalam `src="..."`.

## 4. Hubungkan Frontend ke Backend

Buka `js/config.js`, ganti baris:
```js
const API_URL = "ISI_URL_WEB_APP_APPS_SCRIPT_ANDA_DI_SINI";
```
dengan URL Web app dari langkah 2 (format `https://script.google.com/macros/s/xxxx/exec`).

## 5. Publikasikan ke GitHub Pages

1. Buat repository baru di GitHub (bisa publik atau privat jika punya GitHub Pro).
2. Unggah seluruh isi folder `website-sekolah/` (bukan foldernya, isinya) ke repository tsb.
3. Buka **Settings → Pages** pada repository.
4. Source: **Deploy from a branch** → Branch: `main` / folder `/ (root)` → Save.
5. Tunggu 1–2 menit, situs akan aktif di `https://namauser.github.io/nama-repo/`.
6. (Opsional) Hubungkan domain sendiri lewat menu **Custom domain** di halaman Pages yang sama.

Setiap kali Berita/Galeri/Pegawai/Alumni/Settings diubah di spreadsheet, perubahan **langsung tampil di web** tanpa perlu deploy ulang (karena diambil lewat API saat halaman dibuka).

## 6. Catatan Teknis

- Form PPDB mengirim data dengan header `Content-Type: text/plain` secara sengaja — ini trik umum agar Google Apps Script tidak terbentur mekanisme *CORS preflight* yang tidak ia dukung dengan baik untuk permintaan `POST`.
- Jika ingin menerima notifikasi email tiap ada pendaftar PPDB baru, isi `EmailPPDB` di sheet `Settings` dengan alamat email panitia.
- Jika suatu saat kunjungan web ramai, pertimbangkan migrasi backend dari Apps Script ke Firebase/Cloud Run — Apps Script punya kuota harian (umumnya cukup untuk skala satu sekolah).

## 7. Yang Bisa Dikembangkan Lagi

- Panel admin sederhana (login) untuk kelola PPDB tanpa buka spreadsheet langsung — bisa dibuatkan menyusul, mirip panel admin pada proyek presensi guru.
- Detail berita per-halaman (saat ini ringkasan di kartu; isi lengkap bisa ditambahkan sebagai modal/halaman detail).
- Paginasi galeri jika foto sudah banyak.
