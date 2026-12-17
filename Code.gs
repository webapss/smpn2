/**
 * WEBSITE SEKOLAH - BACKEND (Google Apps Script)
 * ------------------------------------------------
 * Script ini berfungsi sebagai API + CMS sederhana berbasis Google Sheets
 * untuk website sekolah (frontend statis di GitHub Pages / Blogger).
 *
 * CARA PAKAI SINGKAT:
 * 1. Buat Google Spreadsheet baru, salin ID-nya ke CONFIG.SPREADSHEET_ID di bawah.
 * 2. Buka Extensions > Apps Script pada spreadsheet tsb, hapus isi default,
 *    lalu tempel seluruh isi file ini.
 * 3. Jalankan fungsi `setupSheets` sekali (pilih dari dropdown fungsi > Run)
 *    untuk membuat semua sheet + header secara otomatis. Izinkan akses saat diminta.
 * 4. Deploy > New deployment > Web app.
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Salin URL Web App yang muncul, tempel ke js/config.js (API_URL) di frontend.
 *
 * Detail lengkap ada di README.md.
 */

const CONFIG = {
  SPREADSHEET_ID: 'ISI_ID_SPREADSHEET_ANDA_DI_SINI'
};

// ================== ROUTER ==================

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'all';
  var result;
  try {
    switch (action) {
      case 'profil':   result = getProfil(); break;
      case 'berita':   result = getBerita(); break;
      case 'galeri':   result = getGaleri(); break;
      case 'pegawai':  result = getPegawai(); break;
      case 'alumni':   result = getAlumni(); break;
      case 'settings': result = getSettings(); break;
      case 'all':
        result = {
          profil: getProfil(),
          berita: getBerita(),
          galeri: getGaleri(),
          pegawai: getPegawai(),
          alumni: getAlumni(),
          settings: getSettings()
        };
        break;
      default:
        result = { error: 'Aksi tidak dikenal: ' + action };
    }
  } catch (err) {
    result = { error: err.toString() };
  }
  return jsonResponse(result);
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ success: false, message: 'Data tidak valid.' });
  }

  try {
    if (data.action === 'ppdb') {
      return handlePPDB(data);
    }
    return jsonResponse({ success: false, message: 'Aksi tidak dikenal: ' + data.action });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ================== HELPER SHEET ==================

function getSS() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

function getSheet(name) {
  return getSS().getSheetByName(name);
}

// Ubah sheet (header di baris 1) menjadi array of object
function sheetToObjects(sheetName) {
  var sheet = getSheet(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values.shift();
  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) {
      obj[h] = row[i];
    });
    return obj;
  }).filter(function (obj) {
    // lewati baris yang benar-benar kosong
    return Object.values(obj).some(function (v) { return v !== '' && v !== null; });
  });
}

// Ubah sheet 2 kolom (Key, Value) menjadi object key-value
function sheetToKeyValue(sheetName) {
  var sheet = getSheet(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return {};
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  var obj = {};
  values.forEach(function (row) {
    if (row[0]) obj[row[0]] = row[1];
  });
  return obj;
}

function formatTanggal(d) {
  if (!d) return '';
  if (Object.prototype.toString.call(d) !== '[object Date]') return d;
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

// ================== DATA GETTERS ==================

function getProfil() {
  return sheetToKeyValue('Profil');
}

function getSettings() {
  return sheetToKeyValue('Settings');
}

function getBerita() {
  return sheetToObjects('Berita')
    .filter(function (b) { return String(b.Status).toLowerCase() === 'publish'; })
    .map(function (b) { b.Tanggal = formatTanggal(b.Tanggal); return b; })
    .sort(function (a, b) { return new Date(b.Tanggal) - new Date(a.Tanggal); });
}

function getGaleri() {
  return sheetToObjects('Galeri')
    .map(function (g) { g.Tanggal = formatTanggal(g.Tanggal); return g; })
    .sort(function (a, b) { return new Date(b.Tanggal) - new Date(a.Tanggal); });
}

function getPegawai() {
  return sheetToObjects('Pegawai')
    .filter(function (p) { return String(p.Status).toLowerCase() !== 'nonaktif'; });
}

function getAlumni() {
  return sheetToObjects('Alumni')
    .sort(function (a, b) { return Number(b.TahunLulus) - Number(a.TahunLulus); });
}

// ================== PPDB ==================

function handlePPDB(data) {
  var sheet = getSheet('PPDB');
  var timestamp = new Date();
  sheet.appendRow([
    timestamp,
    data.namaLengkap || '',
    data.nisn || '',
    data.asalSekolah || '',
    data.namaOrtu || '',
    data.noHp || '',
    data.alamat || '',
    'Baru'
  ]);

  // Opsional: kirim notifikasi email ke panitia PPDB.
  // Isi EMAIL_PANITIA di sheet Settings (key: EmailPPDB) untuk mengaktifkan.
  try {
    var emailTujuan = getSettings().EmailPPDB;
    if (emailTujuan) {
      MailApp.sendEmail(emailTujuan,
        'Pendaftar PPDB Baru: ' + (data.namaLengkap || '-'),
        'Nama: ' + data.namaLengkap + '\n' +
        'NISN: ' + data.nisn + '\n' +
        'Asal Sekolah: ' + data.asalSekolah + '\n' +
        'No HP: ' + data.noHp + '\n' +
        'Alamat: ' + data.alamat
      );
    }
  } catch (e) {
    // jangan gagalkan pendaftaran hanya karena email gagal terkirim
  }

  return jsonResponse({ success: true, message: 'Pendaftaran berhasil dikirim.' });
}

// ================== SETUP OTOMATIS ==================
// Jalankan fungsi ini SEKALI dari editor Apps Script untuk membuat
// seluruh sheet beserta header dan beberapa contoh data.

function setupSheets() {
  var ss = getSS();

  createSheetIfMissing(ss, 'Profil', ['Key', 'Value'], [
    ['NamaSekolah', 'SMP Negeri 2 Krui'],
    ['NPSN', ''],
    ['Alamat', ''],
    ['Telepon', ''],
    ['Email', ''],
    ['Sejarah', 'Tulis sejarah singkat sekolah di sini.'],
    ['Visi', 'Tulis visi sekolah di sini.'],
    ['Misi', 'Tulis misi sekolah di sini (pisahkan poin dengan baris baru).']
  ]);

  createSheetIfMissing(ss, 'Berita', ['ID', 'Judul', 'Isi', 'Tanggal', 'Gambar', 'Penulis', 'Status'], [
    [1, 'Selamat Datang di Website Baru Kami', 'Isi berita contoh...', new Date(), '', 'Admin', 'Publish']
  ]);

  createSheetIfMissing(ss, 'Galeri', ['ID', 'Judul', 'URLGambar', 'Kategori', 'Tanggal'], [
    [1, 'Contoh Kegiatan', 'https://via.placeholder.com/600x400', 'Kegiatan', new Date()]
  ]);

  createSheetIfMissing(ss, 'PPDB', ['Timestamp', 'NamaLengkap', 'NISN', 'AsalSekolah', 'NamaOrtu', 'NoHP', 'Alamat', 'Status']);

  createSheetIfMissing(ss, 'Pegawai', ['ID', 'Nama', 'NIP', 'Jabatan', 'FotoURL', 'Status'], [
    [1, 'Nama Kepala Sekolah', '-', 'Kepala Sekolah', '', 'Aktif']
  ]);

  createSheetIfMissing(ss, 'Alumni', ['ID', 'Nama', 'TahunLulus', 'KeteranganSaatIni', 'FotoURL', 'Testimoni'], [
    [1, 'Nama Alumni', 2020, 'Mahasiswa / Bekerja di ...', '', '']
  ]);

  createSheetIfMissing(ss, 'Settings', ['Key', 'Value'], [
    ['LinkPresensiGuru', 'https://contoh-link-presensi-guru'],
    ['LinkERapor', 'https://contoh-link-e-rapor'],
    ['LinkUjian', 'https://contoh-link-browser-ujian'],
    ['GoogleMapsEmbedURL', 'https://www.google.com/maps/embed?pb=...'],
    ['EmailPPDB', ''],
    ['Instagram', ''],
    ['Facebook', ''],
    ['YouTube', '']
  ]);

  // hapus sheet default "Sheet1" bila masih ada dan kosong
  var sheet1 = ss.getSheetByName('Sheet1');
  if (sheet1 && sheet1.getLastRow() === 0) ss.deleteSheet(sheet1);

  SpreadsheetApp.flush();
  Logger.log('Setup selesai. Semua sheet berhasil dibuat.');
}

function createSheetIfMissing(ss, name, headers, sampleRows) {
  var sheet = ss.getSheetByName(name);
  if (sheet) return sheet;
  sheet = ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  if (sampleRows && sampleRows.length) {
    sheet.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);
  }
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);
  return sheet;
}
