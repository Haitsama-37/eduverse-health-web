/**
 * Eduverse Health — Live Bridge Google Sheets <-> Nuxt 4 Dynamic Calendar
 * Spreadsheet: Rekap Kegiatan & Arsip Eduverse 2026-2027
 * Spreadsheet ID: 1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA
 * Tab: Rekap Detail Kegiatan
 *
 * Keunggulan: Spreadsheet tetap 100% PRIVAT (hanya ahmadhaitsam763@gmail.com & eduhealth.institute@gmail.com),
 * namun website Nuxt 4 tetap tersinkronisasi secara LIVE (PULL & PUSH real-time).
 *
 * Cara Pasang (1 Menit):
 * 1. Buka Google Spreadsheet "Rekap Kegiatan & Arsip Eduverse 2026-2027".
 * 2. Klik menu Extensions -> Apps Script.
 * 3. Hapus kode bawaan, tempel seluruh skrip ini (ganti WEBHOOK_URL & SYNC_SECRET sesuai yang tampil di /admin -> Tab Google Sheets).
 * 4. Klik Save.
 * 5. Untuk PULL otomatis dari Website:
 *    - Klik Deploy -> New deployment -> pilih tipe "Web app"
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    - Salin URL /exec lalu tempel ke /admin -> Tab Google Sheets -> Apps Script Web App URL.
 * 6. Untuk PUSH real-time langsung dari Spreadsheet:
 *    - Reload tab Google Spreadsheet -> akan muncul menu baru "Eduverse Calendar" di toolbar atas.
 *    - Klik "Eduverse Calendar -> Sinkronkan ke Website Sekarang", atau pasang Trigger onEdit/Time-driven.
 */

const EDUVERSE_CONFIG = {
  SHEET_NAME: 'Rekap Detail Kegiatan',
  WEBHOOK_URL: 'https://eduversehealth.id/api/webhooks/google-sheets',
  SYNC_SECRET: 'GANTI_DENGAN_SECRET_DARI_ADMIN_GOOGLE_SHEETS',
  SPREADSHEET_NAME: 'Rekap Kegiatan & Arsip Eduverse 2026-2027',
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Eduverse Calendar')
    .addItem('Sinkronkan ke Website Sekarang', 'syncEduverseCalendarToWebsite')
    .addToUi();
}

function readSheetValues_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(EDUVERSE_CONFIG.SHEET_NAME);
  if (!sheet) {
    throw new Error('Tab "' + EDUVERSE_CONFIG.SHEET_NAME + '" tidak ditemukan.');
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 35);
  if (lastRow < 5) return [];

  const range = sheet.getRange(1, 1, lastRow, lastCol);
  const displayValues = range.getDisplayValues();
  const rawValues = range.getValues();

  return displayValues.map(function (row, rIdx) {
    return row.map(function (cell, cIdx) {
      const raw = rawValues[rIdx][cIdx];
      if (raw instanceof Date && !isNaN(raw.getTime())) {
        return Utilities.formatDate(raw, 'Asia/Jakarta', 'yyyy-MM-dd');
      }
      return cell;
    });
  });
}

function doGet(e) {
  const provided = (e && e.parameter && e.parameter.secret) ? String(e.parameter.secret) : '';
  if (EDUVERSE_CONFIG.SYNC_SECRET && provided !== EDUVERSE_CONFIG.SYNC_SECRET) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unauthorized: sync secret tidak cocok.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const values = readSheetValues_();
  const payload = {
    ok: true,
    spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
    spreadsheetName: EDUVERSE_CONFIG.SPREADSHEET_NAME,
    sheetName: EDUVERSE_CONFIG.SHEET_NAME,
    generatedAt: new Date().toISOString(),
    values: values,
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function syncEduverseCalendarToWebsite() {
  const values = readSheetValues_();
  const response = UrlFetchApp.fetch(EDUVERSE_CONFIG.WEBHOOK_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-eduverse-sync-secret': EDUVERSE_CONFIG.SYNC_SECRET,
    },
    payload: JSON.stringify({
      spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
      spreadsheetName: EDUVERSE_CONFIG.SPREADSHEET_NAME,
      sheetName: EDUVERSE_CONFIG.SHEET_NAME,
      strategy: 'mirror-sheet',
      values: values,
    }),
    muteHttpExceptions: true,
  });

  const code = response.getResponseCode();
  const text = response.getContentText();
  if (code >= 200 && code < 300) {
    const res = JSON.parse(text);
    SpreadsheetApp.getActiveSpreadsheet().toast(
      'Berhasil sinkronisasi ' + (res.total || 0) + ' kegiatan (baru: ' + (res.added || 0) + ', update: ' + (res.updated || 0) + ').',
      'Eduverse Calendar Sync',
      6
    );
  } else {
    throw new Error('Gagal sinkronisasi (HTTP ' + code + '): ' + text);
  }
}
