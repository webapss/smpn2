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
      case 'beritaAdmin':
        requireAuth(e.parameter.token);
        result = sheetToObjects('Berita').map(function (b) { b.Tanggal = formatTanggal(b.Tanggal); return b; });
        break;
      case 'pegawaiAdmin':
        requireAuth(e.parameter.token);
        result = sheetToObjects('Pegawai');
        break;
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
    switch (data.action) {
      case 'ppdb':         return handlePPDB(data);
      case 'login':        return doLogin(data);
      case 'changePassword': return doChangePassword(data);
      case 'saveKeyValue': return doSaveKeyValue(data);
      case 'saveRow':      return doSaveRow(data);
      case 'deleteRow':    return doDeleteRow(data);
      case 'uploadImage':  return doUploadImage(data);
      default:
        return jsonResponse({ success: false, message: 'Aksi tidak dikenal: ' + data.action });
    }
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

// ================== ADMIN: LOGIN & SESI ==================
// Token login disimpan sementara (6 jam) memakai CacheService, bukan
// disimpan permanen — jadi admin perlu login ulang setelah sesi habis.

function hashPassword(password) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password, Utilities.Charset.UTF_8);
  return digest.map(function (b) {
    return (b < 0 ? b + 256 : b).toString(16).padStart(2, '0');
  }).join('');
}

function doLogin(data) {
  var sheet = getSheet('Admin');
  var rows = sheet.getDataRange().getValues();
  var headers = rows.shift();
  var userCol = headers.indexOf('Username');
  var passCol = headers.indexOf('PasswordHash');
  var hashed = hashPassword(String(data.password || ''));

  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][userCol]) === String(data.username) && rows[i][passCol] === hashed) {
      var token = Utilities.getUuid();
      CacheService.getScriptCache().put('admin_' + token, String(data.username), 21600); // 6 jam
      return jsonResponse({ success: true, token: token, username: data.username });
    }
  }
  return jsonResponse({ success: false, message: 'Username atau kata sandi salah.' });
}

// Lempar error (ditangkap oleh try-catch pemanggil) jika token tidak valid/kedaluwarsa
function requireAuth(token) {
  var username = token && CacheService.getScriptCache().get('admin_' + token);
  if (!username) throw new Error('Sesi login tidak valid atau sudah habis. Silakan login kembali.');
  return username;
}

function doChangePassword(data) {
  var username = requireAuth(data.token);
  var sheet = getSheet('Admin');
  var rows = sheet.getDataRange().getValues();
  var headers = rows[0];
  var userCol = headers.indexOf('Username');
  var passCol = headers.indexOf('PasswordHash');

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][userCol]) === String(username)) {
      if (rows[i][passCol] !== hashPassword(String(data.oldPassword || ''))) {
        return jsonResponse({ success: false, message: 'Password lama tidak cocok.' });
      }
      sheet.getRange(i + 1, passCol + 1).setValue(hashPassword(String(data.newPassword)));
      return jsonResponse({ success: true });
    }
  }
  return jsonResponse({ success: false, message: 'Akun tidak ditemukan.' });
}

// ================== ADMIN: CRUD GENERIK ==================
// Dipakai oleh halaman admin untuk Berita, Galeri, Pegawai, Alumni
// supaya tidak perlu fungsi terpisah untuk tiap sheet.

function doSaveKeyValue(data) {
  requireAuth(data.token);
  var sheet = getSheet(data.sheet); // 'Profil' atau 'Settings'
  var lastRow = sheet.getLastRow();
  var rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 2).getValues() : [];

  Object.keys(data.values || {}).forEach(function (key) {
    var found = false;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][0] === key) {
        sheet.getRange(i + 2, 2).setValue(data.values[key]);
        found = true;
        break;
      }
    }
    if (!found) sheet.appendRow([key, data.values[key]]);
  });

  return jsonResponse({ success: true });
}

function doSaveRow(data) {
  requireAuth(data.token);
  var sheet = getSheet(data.sheet);
  var idField = data.idField;
  var rowData = data.row || {};
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var idCol = headers.indexOf(idField);

  var rowArray = headers.map(function (h) {
    return rowData.hasOwnProperty(h) ? rowData[h] : '';
  });

  var rowIndex = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idCol]) === String(rowData[idField])) { rowIndex = i; break; }
  }

  if (rowIndex === -1) {
    // Data baru: buat ID otomatis jika belum diisi
    if (!rowData[idField]) {
      var maxId = 0;
      for (var j = 1; j < values.length; j++) {
        maxId = Math.max(maxId, Number(values[j][idCol]) || 0);
      }
      rowArray[idCol] = maxId + 1;
    }
    sheet.appendRow(rowArray);
  } else {
    sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([rowArray]);
  }

  return jsonResponse({ success: true });
}

function doDeleteRow(data) {
  requireAuth(data.token);
  var sheet = getSheet(data.sheet);
  var idField = data.idField;
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var idCol = headers.indexOf(idField);

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idCol]) === String(data.id)) {
      sheet.deleteRow(i + 1);
      return jsonResponse({ success: true });
    }
  }
  return jsonResponse({ success: false, message: 'Data tidak ditemukan.' });
}

// ================== ADMIN: UPLOAD FOTO ==================
// Foto dikirim sebagai base64 dari browser, disimpan ke Google Drive,
// lalu URL publiknya dikembalikan untuk disimpan di sheet terkait.

function doUploadImage(data) {
  requireAuth(data.token);
  var folder = getOrCreateUploadFolder();
  var bytes = Utilities.base64Decode(data.base64);
  var blob = Utilities.newBlob(bytes, data.mimeType || 'image/jpeg', data.filename || 'upload.jpg');
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  // Endpoint /thumbnail jauh lebih stabil untuk ditampilkan via <img> dibanding
  // /uc?export=view, yang sering diblokir Google saat diakses berkali-kali (mis.
  // galeri dengan banyak foto sekaligus) dan malah menampilkan ikon rusak.
  var url = 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1600';
  return jsonResponse({ success: true, url: url });
}

function getOrCreateUploadFolder() {
  var name = 'WebsiteSekolah-Uploads';
  var folders = DriveApp.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(name);
}

// ================== PERBAIKAN URL FOTO LAMA ==================
// Jalankan fungsi ini SEKALI secara manual dari editor Apps Script jika ada
// foto lama (diunggah sebelum perbaikan ini) yang tidak muncul di website —
// fungsi ini mengganti URL format lama (/uc?export=view) ke format
// /thumbnail yang lebih stabil, pada semua sheet yang menyimpan foto.

function migrateDriveImageUrls() {
  var targets = [
    { sheet: 'Berita', column: 'Gambar' },
    { sheet: 'Galeri', column: 'URLGambar' },
    { sheet: 'Pegawai', column: 'FotoURL' },
    { sheet: 'Alumni', column: 'FotoURL' },
    { sheet: 'Profil', column: null } // khusus: sheet Key-Value, ditangani terpisah
  ];
  var totalFixed = 0;

  targets.forEach(function (t) {
    if (t.column === null) return; // Profil ditangani di bawah
    var sheet = getSheet(t.sheet);
    if (!sheet || sheet.getLastRow() < 2) return;
    var values = sheet.getDataRange().getValues();
    var headers = values[0];
    var col = headers.indexOf(t.column);
    if (col === -1) return;
    for (var i = 1; i < values.length; i++) {
      var fixed = fixDriveUrl(values[i][col]);
      if (fixed && fixed !== values[i][col]) {
        sheet.getRange(i + 1, col + 1).setValue(fixed);
        totalFixed++;
      }
    }
  });

  // Sheet Profil (Key-Value): perbaiki nilai LogoURL jika ada
  var profilSheet = getSheet('Profil');
  if (profilSheet && profilSheet.getLastRow() > 1) {
    var rows = profilSheet.getRange(2, 1, profilSheet.getLastRow() - 1, 2).getValues();
    for (var j = 0; j < rows.length; j++) {
      if (rows[j][0] === 'LogoURL') {
        var fixedLogo = fixDriveUrl(rows[j][1]);
        if (fixedLogo && fixedLogo !== rows[j][1]) {
          profilSheet.getRange(j + 2, 2).setValue(fixedLogo);
          totalFixed++;
        }
      }
    }
  }

  Logger.log('Migrasi selesai. Total URL foto yang diperbaiki: ' + totalFixed);
}

function fixDriveUrl(value) {
  if (!value || typeof value !== 'string') return null;
  var match = value.match(/[?&]id=([a-zA-Z0-9_-]+)/) || value.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) return null;
  if (value.indexOf('/thumbnail') !== -1) return null; // sudah format baru
  return 'https://drive.google.com/thumbnail?id=' + match[1] + '&sz=w1600';
}

// ================== SETUP OTOMATIS ==================
// Jalankan fungsi ini SEKALI dari editor Apps Script untuk membuat
// seluruh sheet beserta header dan beberapa contoh data.

function setupSheets() {
  var ss = getSS();

  createSheetIfMissing(ss, 'Profil', ['Key', 'Value'], [
    ['NamaSekolah', 'SMP Negeri 2 Krui'],
    ['LogoURL', ''],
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

  createSheetIfMissing(ss, 'Admin', ['Username', 'PasswordHash'], [
    ['admin', hashPassword('ganti-password-ini')]
  ]);

  createSheetIfMissing(ss, 'Settings', ['Key', 'Value'], [
    ['LinkPresensiGuru', 'https://contoh-link-presensi-guru'],
    ['LinkERapor', 'https://contoh-link-e-rapor'],
    ['LinkUjian', 'https://contoh-link-browser-ujian'],
    ['GoogleMapsEmbedURL', ''],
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
  Logger.log('Login admin default -> Username: admin | Password: ganti-password-ini');
  Logger.log('SEGERA ganti password ini lewat halaman admin (menu Ganti Password) setelah login pertama kali.');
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
