// Tempel di Apps Script yang terikat ke Google Sheet (Extensions > Apps Script).
// Project Settings > Script properties: tambahkan SHARED_TOKEN (string acak panjang,
// nilainya sama dengan secret SHARED_TOKEN di Cloudflare).
// Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
// Setiap ubah kode, buat versi deployment baru. URL /exec dimasukkan ke secret APPS_SCRIPT_URL.

var SHEET = 'Pendaftaran';
var HEADER = ['Waktu', 'NIK', 'Nama', 'Email', 'No. HP', 'Gedung', 'Kamar', 'Jenis paket', 'Harga', 'Maks. device'];

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Cegah formula injection di Sheets
function safe(v) {
  v = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('SHARED_TOKEN');
    if (!token || d.token !== token) return out({ ok: false });

    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADER);
      sh.getRange('B:B').setNumberFormat('@'); // NIK sebagai teks
      sh.getRange('E:E').setNumberFormat('@'); // HP sebagai teks
      sh.setFrozenRows(1);
    }
    sh.appendRow([new Date(), safe(d.nik), safe(d.nama), safe(d.email), safe(d.hp),
                  safe(d.gedung), safe(d.kamar), safe(d.jenis), Number(d.harga), Number(d.device)]);
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
