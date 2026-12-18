/**
 * Receives form submissions from the website and appends them to a Google Sheet.
 * One tab per form type (rsvp / travel / message). Setup: see docs/SETUP.md.
 */
var COLUMNS = {
  rsvp: ['submittedAt', 'name', 'contact', 'attending', 'events', 'extra', 'extraNames', 'dietary', 'message'],
  travel: ['submittedAt', 'name', 'contact', 'transport', 'arrivalPoint', 'arrival', 'arrivalTime', 'tripNo', 'needsPickup', 'departure', 'needsDrop', 'stayNeeds', 'notes'],
  message: ['submittedAt', 'name', 'contact', 'message'],
};

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var cols = COLUMNS[data.kind];
    if (!cols) throw new Error('Unknown kind');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(data.kind) || ss.insertSheet(data.kind);
    if (sheet.getLastRow() === 0) sheet.appendRow(cols);
    sheet.appendRow(cols.map(function (c) {
      var v = data[c];
      // Prefix a quote so spreadsheet formulas typed by guests are stored as text.
      return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : (v === undefined ? '' : v);
    }));
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  }
}
