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

## 0. Sudah Pernah Setup Sebelumnya? Lakukan Ini Dulu

Jika Anda sudah pernah deploy versi sebelumnya (tanpa logo/editor rich text/perbaikan foto & peta), lakukan langkah berikut supaya situs ter-update:

1. Buka Apps Script Anda, **hapus semua isi `Code.gs` lama**, tempel ulang dengan isi `apps-script/Code.gs` yang baru di paket ini.
2. Jalankan fungsi **`setupSheets`** lagi dari dropdown fungsi (aman — hanya menambah sheet/kolom baru yang belum ada, tidak menghapus data).
3. Jika sebelumnya ada foto yang tidak tampil (pegawai/alumni/berita), jalankan fungsi **`migrateDriveImageUrls`** sekali dari dropdown fungsi yang sama — ini otomatis memperbaiki URL foto lama ke format yang lebih stabil.
4. **Deploy → Manage deployments → ikon pensil (Edit) → Version: New version → Deploy.** (Bukan "New deployment" — supaya URL Web App tidak berubah dan `js/config.js` tidak perlu diganti.)
5. Unggah ulang semua file di repository GitHub Anda (termasuk `admin.html`, `css/admin.css`, `js/admin.js`, dan `index.html`/`css/style.css`/`js/app.js` yang sudah diperbarui).
6. Buka halaman admin → tab **Profil & Kontak** → cek field **URL Embed Google Maps**:
   - Jika sebelumnya Anda menempel kode `<iframe>` lengkap dan peta tidak tampil, sekarang seharusnya sudah tampil otomatis (sistem kini membaca URL dari dalam kode iframe juga).
   - Jika field ini masih berisi teks contoh `https://www.google.com/maps/embed?pb=...` (bukan link Maps sungguhan), **hapus dan ganti dengan link asli** dari Google Maps (*Share → Embed a map*) — teks contoh itu memang tidak valid dan tidak akan pernah menampilkan peta.

## 1. Struktur Folder

```
website-sekolah/
├── index.html
├── admin.html          ← halaman kelola konten (lihat bagian 6)
├── css/style.css
├── css/admin.css
├── js/config.js        ← isi URL Apps Script Anda di sini
├── js/app.js
├── js/admin.js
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
   - Ini otomatis membuat sheet: `Profil`, `Berita`, `Galeri`, `PPDB`, `Pegawai`, `Alumni`, `Settings`, `Admin` lengkap dengan header dan contoh data.
6. **Deploy → New deployment**:
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Klik **Deploy**, salin **URL Web app** yang muncul (diakhiri `/exec`).

## 3. Isi Data Awal di Spreadsheet

Buka kembali spreadsheet, isi/ubah data di setiap sheet:

| Sheet | Kolom | Keterangan |
|---|---|---|
| `Profil` | Key, Value | NamaSekolah, LogoURL, NPSN, Alamat, Telepon, Email, Sejarah, Visi, Misi |
| `Berita` | ID, Judul, Isi, Tanggal, Gambar, Penulis, Status | `Status` harus **`Publish`** agar tampil di web |
| `Galeri` | ID, Judul, URLGambar, Kategori, Tanggal | `URLGambar` boleh link Google Drive (publik) atau hosting gambar lain |
| `PPDB` | — | Terisi otomatis dari formulir di web, tidak perlu diisi manual |
| `Pegawai` | ID, Nama, NIP, Jabatan, FotoURL, Status | `Status` = `Aktif`/`Nonaktif` |
| `Alumni` | ID, Nama, TahunLulus, KeteranganSaatIni, FotoURL, Testimoni | |
| `Settings` | Key, Value | LinkPresensiGuru, LinkERapor, LinkUjian, GoogleMapsEmbedURL, EmailPPDB, Instagram, Facebook, YouTube |
| `Admin` | Username, PasswordHash | Dikelola lewat halaman admin, bukan diketik manual (lihat bagian 6) |

> Catatan: `Sejarah`, `Visi`, `Misi`, dan `Isi` (Berita) sekarang disimpan sebagai **HTML** karena diisi lewat editor rich text di halaman admin. Kalau diedit langsung di spreadsheet (bukan lewat admin), tulis sebagai teks biasa atau HTML sederhana (`<p>...</p>`, `<ul><li>...</li></ul>`) — jangan tulis teks biasa dengan baris baru manual karena tidak akan terformat di web.

**Tips foto, kalau tidak lewat halaman admin** (upload manual di Drive): klik kanan file → *Share* → *Anyone with the link*, salin ID file-nya, lalu pakai format:
`https://drive.google.com/thumbnail?id=FILE_ID&sz=w1600`
(Jangan pakai format lama `uc?export=view&id=...` — Google sering memblokirnya saat diakses berkali-kali sekaligus, menyebabkan foto gagal tampil terutama di Galeri.)

**Tips embed Google Maps**: field ini menerima dua bentuk — cukup URL-nya saja (dari dalam `src="..."` pada kode *Embed a map*), **atau** tempel seluruh kode `<iframe>...</iframe>` apa adanya. Keduanya akan otomatis dikenali.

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

## 6. Halaman Admin (`admin.html`)

Setelah langkah 2–5 di atas selesai, halaman admin otomatis aktif di:
`https://namauser.github.io/nama-repo/admin.html`

**Login default** (dibuat otomatis oleh `setupSheets`):
- Username: `admin`
- Password: `ganti-password-ini`

⚠️ **Segera login dan ganti password ini** lewat menu **Akun Saya** di sidebar admin — jangan biarkan password default aktif karena halaman admin bisa diakses siapa saja yang tahu URL-nya.

Yang bisa dikelola dari halaman admin:
- **Profil & Kontak** — teks profil, sejarah, visi-misi, alamat, telepon, email, link Maps, media sosial, dan tautan ke sistem presensi/e-rapor/ujian.
- **Berita** — tambah/edit/hapus, termasuk unggah gambar dan atur status Publish/Draft.
- **Galeri** — unggah foto kegiatan beserta judul & kategori.
- **Pegawai** — tambah/edit/hapus data guru & staf, termasuk foto.
- **Alumni** — tambah/edit/hapus data alumni, termasuk foto & testimoni.
- **Akun Saya** — ganti password login admin.

Catatan soal foto: saat diunggah, foto otomatis diperkecil di browser (maks. lebar 1200px) lalu disimpan ke folder **Google Drive bernama `WebsiteSekolah-Uploads`** (dibuat otomatis di Drive akun Anda) dengan akses "siapa saja yang punya link". Ini membuat halaman publik tetap ringan dibuka.

Sesi login admin tersimpan sementara (6 jam) di server — setelah itu admin perlu login ulang. Tidak ada batasan jumlah akun admin: untuk menambah admin lain, tambahkan baris baru di sheet `Admin` (Username, PasswordHash) — tapi nilai PasswordHash harus hasil SHA-256, jadi cara termudah adalah lewat form ganti password di halaman admin, bukan diketik manual di sheet.

## 7. Catatan Teknis

- Form PPDB mengirim data dengan header `Content-Type: text/plain` secara sengaja — ini trik umum agar Google Apps Script tidak terbentur mekanisme *CORS preflight* yang tidak ia dukung dengan baik untuk permintaan `POST`.
- Jika ingin menerima notifikasi email tiap ada pendaftar PPDB baru, isi `EmailPPDB` di sheet `Settings` dengan alamat email panitia.
- Jika suatu saat kunjungan web ramai, pertimbangkan migrasi backend dari Apps Script ke Firebase/Cloud Run — Apps Script punya kuota harian (umumnya cukup untuk skala satu sekolah).
- Foto (logo, berita, galeri, pegawai, alumni) otomatis diunggah dengan URL format `drive.google.com/thumbnail?id=...` yang lebih tahan terhadap pemblokiran Google dibanding format `uc?export=view` lama. Jika suatu saat ada foto yang kembali gagal tampil, jalankan ulang `migrateDriveImageUrls` di Apps Script.
- Editor Sejarah/Visi/Misi/Isi Berita memakai pustaka **Quill** (dimuat dari CDN jsDelivr) — hanya aktif di `admin.html`; halaman publik (`index.html`) tetap ringan karena cukup menampilkan HTML hasilnya tanpa memuat pustaka editor.

## 8. Yang Bisa Dikembangkan Lagi

- Kelola data pendaftar PPDB (lihat/ubah status "Baru" → "Diterima"/"Ditolak") langsung dari halaman admin tanpa buka spreadsheet.
- Halaman detail tersendiri per-berita dengan URL unik (saat ini "Baca selengkapnya" memakai modal pop-up di halaman yang sama).
- Paginasi galeri jika foto sudah banyak.
