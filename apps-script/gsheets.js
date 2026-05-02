/**
 * Google Apps Script — VunVen Google Sheets Integration
 *
 * HƯỚNG DẪN DEPLOY:
 * 1. Mở Google Sheets → Extensions → Apps Script
 * 2. Paste toàn bộ code này
 * 3. Đổi SECRET bên dưới thành giá trị bí mật
 * 4. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy URL deployment → dùng làm scriptUrl trong API
 */

// ⚠️ ĐỔI TRƯỚC KHI DEPLOY
const SECRET = 'CHANGE_ME';

/**
 * POST — Ghi dữ liệu vào sheet
 * Body: { secret, sheetName?, fields: { key: value } }
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    if (body.secret !== SECRET) {
      return jsonResponse({ success: false, error: 'Invalid secret' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = body.sheetName ? ss.getSheetByName(body.sheetName) : ss.getSheets()[0];

    if (!sheet) {
      return jsonResponse({ success: false, error: 'Sheet not found: ' + body.sheetName });
    }

    const fields = body.fields || {};
    const fieldKeys = Object.keys(fields);

    // Auto-create header if sheet is empty
    if (sheet.getLastRow() === 0) {
      const headers = ['Timestamp', ...fieldKeys];
      sheet.appendRow(headers);
    }

    // Get existing headers
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    // Build row matching header order
    const row = headers.map(function(h) {
      if (h === 'Timestamp') return new Date();
      return fields[h] !== undefined ? fields[h] : '';
    });

    // Add any new fields not in header
    fieldKeys.forEach(function(key) {
      if (headers.indexOf(key) === -1) {
        headers.push(key);
        sheet.getRange(1, headers.length).setValue(key);
        row.push(fields[key]);
      }
    });

    sheet.appendRow(row);
    const rowNum = sheet.getLastRow();

    return jsonResponse({ success: true, row: rowNum });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

/**
 * GET — Đọc dữ liệu từ sheet
 * Params: secret, sheetName?, limit? (default 100), lastN? (boolean)
 */
function doGet(e) {
  try {
    const params = e.parameter || {};

    if (params.secret !== SECRET) {
      return jsonResponse({ success: false, error: 'Invalid secret' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = params.sheetName ? ss.getSheetByName(params.sheetName) : ss.getSheets()[0];

    if (!sheet) {
      return jsonResponse({ success: false, error: 'Sheet not found' });
    }

    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse({ success: true, data: [], total: 0 });
    }

    const limit = parseInt(params.limit) || 100;
    const lastN = params.lastN === 'true';
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const totalRows = lastRow - 1; // minus header

    var startRow, numRows;
    if (lastN && totalRows > limit) {
      startRow = lastRow - limit + 1;
      numRows = limit;
    } else {
      startRow = 2;
      numRows = Math.min(totalRows, limit);
    }

    const values = sheet.getRange(startRow, 1, numRows, headers.length).getValues();
    const data = values.map(function(row) {
      var obj = {};
      headers.forEach(function(h, i) {
        obj[h] = row[i];
      });
      return obj;
    });

    return jsonResponse({ success: true, data: data, total: totalRows });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
