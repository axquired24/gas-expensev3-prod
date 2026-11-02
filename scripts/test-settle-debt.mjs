import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = ['../config.js', '../spsheet.js', '../expense_api.js']
  .map((file) => readFileSync(new URL(file, import.meta.url), 'utf8'))
  .join('\n');
let rows = [{ Description: 'belanja #utangistri', Amount: -350000 }];
let appended = [];
let lockAvailable = true;
let sheetExists = true;
const sandbox = {
  SHEET_CONFIG: {
    monthlyExpensePrefix: 'Cashbot',
    monthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
  EXPENSE_SHEET_ID: 'test-sheet',
  LockService: { getScriptLock: () => ({ tryLock: () => lockAvailable, releaseLock() {} }) },
  SpreadsheetApp: {
    openById: () => ({ getSheetByName: (name) => name === 'Cashbot Oct 2026' && sheetExists
      ? {
        getLastRow: () => 15 + rows.length,
        getRange: () => ({ getValues: () => rows.map((r) => [r.Date || '2026-10-01', r.Amount, r.Description, r.Category || '']) }),
        appendRow: (row) => { appended.push(row); rows.push({ Date: row[0], Amount: row[1], Description: row[2], Category: row[3] }); },
      }
      : null }),
    flush() {},
  },
  Utilities: { formatDate: () => '2026-11-02' },
  Session: { getScriptTimeZone: () => 'Asia/Jakarta' },
  Logger: { log() {} },
};
runInNewContext(source, sandbox);

const settled = sandbox.settleDebt('202610', '#utangistri', 350000);
assert.equal(settled.success, true);
assert.equal(settled.sheetName, 'Cashbot Oct 2026');
assert.equal(settled.description, 'bayar #utangistri bulan oktober 2026');
assert.equal(JSON.stringify(appended[0]), JSON.stringify(['2026-11-02', 350000, 'bayar #utangistri bulan oktober 2026', '']));

rows = [{ Description: 'belanja #utangistri', Amount: -350000 }];
appended = [];
assert.equal(sandbox.settleDebt('202610', '#utangistri', 349999).conflict, true);
assert.equal(appended.length, 0);
assert.equal(sandbox.settleDebt('202613', '#utangistri', 350000).success, false);
assert.equal(sandbox.settleDebt('202610', '#lain', 350000).success, false);
assert.equal(sandbox.settleDebt('202610', '#utangistri', 0).success, false);

const once = sandbox.settleDebt('202610', '#utangistri', 350000);
assert.equal(once.success, true);
assert.equal(sandbox.settleDebt('202610', '#utangistri', 350000).success, false);
assert.equal(appended.length, 1);

lockAvailable = false;
assert.equal(sandbox.settleDebt('202610', '#utangistri', 1).success, false);
lockAvailable = true;
sheetExists = false;
assert.equal(sandbox.settleDebt('202610', '#utangistri', 1).success, false);

console.log('settleDebt checks passed');
