/**
 * Receives RSVPs from the website and appends them to the "rsvp" tab of this
 * Google Sheet. Setup: see docs/SETUP.md.
 */
var HEADINGS = ['Submitted at', 'Name', 'Phone', 'Attending', 'Total guests', 'Guest names', 'Response ID'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse(e.postData.contents);
    // Bots fill in every field; people cannot see this one.
    if (data.website) return reply(true);
    var name = clean(data.name, 100);
    var phone = clean(data.phone, 25);
    var id = clean(data.id, 60);
    if (!name || !phone || !id) return reply(false);
    var guests = (data.attending && Array.isArray(data.guests) ? data.guests : [])
      .slice(0, 50).map(function (g) { return clean(g, 100); });

    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('rsvp') || ss.insertSheet('rsvp');
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADINGS);
    // A retry of a reply that already arrived must not add a second row.
    var last = sheet.getLastRow();
    var seen = last > 1 && sheet.getRange(2, HEADINGS.length, last - 1, 1).getValues()
      .some(function (row) { return row[0] === id; });
    if (!seen) {
      sheet.appendRow([
        new Date(), asText(name), "'" + phone, data.attending ? 'Yes' : 'No',
        data.attending ? guests.length + 1 : 0, asText(guests.join(', ')), asText(id),
      ]);
      SpreadsheetApp.flush();
    }
    return reply(true);
  } catch (err) {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}

function clean(value, max) {
  return String(value || '').trim().slice(0, max);
}

/** A leading quote stops anything a guest types from running as a formula. */
function asText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
