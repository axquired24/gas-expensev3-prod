function doGet() {
  return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
      .setTitle('EV Fam Tracker')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function testFunc() {
  const result = getSheetRows("202601", EXPENSE_SHEET_ID)
  Logger.log(
    JSON.stringify(result, null, 2)
  )
}

function getDevSheet(monthYear="") {
  return getSheetRows(monthYear, EXPENSE_SHEET_ID)
}

function getSheetRows(monthYear, sheetId="") {
  const resp = {
    success: false,
    error: "",
    sheetName: "",
    rowLen: 0,
    rows: []
  }
  if(monthYear.length !== 6) {
    resp.error = "Bulan yang dipilih salah"
    return resp
  }

  const year = monthYear.substring(0, 4); // "2026"
  const monthIndex = parseInt(monthYear.substring(4, 6), 10) - 1; // 2 (representing March)

  // Validate monthIndex falls within 0-11 range
  if (monthIndex >= 0 && monthIndex < SHEET_CONFIG.monthNames.length) {
    resp.sheetName = `${SHEET_CONFIG.monthlyExpensePrefix} ${SHEET_CONFIG.monthNames[monthIndex] || ''} ${year}`;
  } else {
    resp.error = "Month Index not found: " + monthIndex
  }

  const rows = getSheetDataAsJson(resp.sheetName, sheetId);
  if(rows?.error) {
    resp.error = rows?.error
  } else {
    resp.success = true
    resp.rows = rows
    resp.rowLen = rows?.length
  }

  return resp
}

function settleDebt(monthYear, tag, confirmedAmount) {
  const validTags = ['#utangistri', '#utangsuami'];
  if (typeof monthYear !== 'string' || !/^\d{4}(0[1-9]|1[0-2])$/.test(monthYear)) {
    return { success: false, error: 'Bulan tujuan tidak valid.' };
  }
  if (!validTags.includes(tag)) {
    return { success: false, error: 'Tag utang tidak valid.' };
  }
  if (typeof confirmedAmount !== 'number' || !Number.isFinite(confirmedAmount) || confirmedAmount <= 0) {
    return { success: false, error: 'Nominal konfirmasi tidak valid.' };
  }

  const year = monthYear.substring(0, 4);
  const monthIndex = Number(monthYear.substring(4, 6)) - 1;
  const sheetName = `${SHEET_CONFIG.monthlyExpensePrefix} ${SHEET_CONFIG.monthNames[monthIndex]} ${year}`;
  const monthNamesId = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(10000)) {
    return { success: false, error: 'Aksi lain sedang diproses. Muat ulang saldo lalu coba lagi.' };
  }

  try {
    const current = getSheetRows(monthYear, EXPENSE_SHEET_ID);
    if (!current.success) {
      return { success: false, error: current.error || `Sheet '${sheetName}' tidak dapat dibaca.` };
    }

    const balance = current.rows.reduce((sum, row) => {
      return String(row.Description || '').toLowerCase().includes(tag) ? sum + row.Amount : sum;
    }, 0);

    if (balance >= 0) {
      return { success: false, error: 'Utang ini sudah lunas atau tidak memiliki saldo terutang.', conflict: true };
    }
    if (Math.abs(balance) !== confirmedAmount) {
      return { success: false, error: 'Saldo berubah sejak konfirmasi. Muat ulang dan konfirmasi nominal terbaru.', conflict: true, balance };
    }

    const spreadsheet = SpreadsheetApp.openById(EXPENSE_SHEET_ID);
    const sheet = spreadsheet.getSheetByName(sheetName);
    if (!sheet) {
      return { success: false, error: `Sheet '${sheetName}' tidak ditemukan.` };
    }

    const amount = Math.abs(balance);
    const paymentDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const description = `bayar ${tag} bulan ${monthNamesId[monthIndex]} ${year}`;
    sheet.appendRow([paymentDate, amount, description, '']);
    SpreadsheetApp.flush();

    return { success: true, monthYear, sheetName, tag, amount, paymentDate, description };
  } catch (e) {
    Logger.log('settleDebt error: ' + e.toString());
    return { success: false, error: e.message || String(e) };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Standardizes the JSON output with CORS support
 */
function createJsonResponse(data, statusCode) {
  const output = JSON.stringify(data);
  return ContentService.createTextOutput(output)
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Standard logic for Web Apps to handle CORS
 */
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}

/**
 * Handle expense input submitted from the web UI chat box.
 * Same parsing/saving logic as the Telegram doPost path, but
 * callable from google.script.run and returns a reply string.
 * doPost is untouched.
 */
function handleSubmitFromUIChat(chatText) {
  try {
    const parsedValues = formatMsg(chatText);
    if (!parsedValues || parsedValues.length === 0) {
      return { success: false, error: 'No valid entries parsed.' };
    }
    const dateSec = Math.floor(Date.now() / 1000);
    const sheetRows = prepareForSheetRows(parsedValues, dateSec, null);
    const sheetMonth = Utilities.formatDate(
      new Date(dateSec * 1000),
      Session.getScriptTimeZone(),
      'MMM yyyy'
    );
    const sheetName = `${SHEET_CONFIG.monthlyExpensePrefix} ${sheetMonth}`;
    sheetRows.forEach(row => appendRowToSheet(sheetName, row, EXPENSE_LOG_HEADERS));
    const reply = "(text) " + generateChatSummary(parsedValues)
      + "\n\nGoogle Sheet: " + sheetRows.length + " row(s) added.";
    return { success: true, reply, sheetRows: sheetRows.length, sheetName, parsedValues };
  } catch (e) {
    Logger.log('handleSubmitFromUIChat error: ' + e.toString());
    return { success: false, error: e.message || String(e) };
  }
}
