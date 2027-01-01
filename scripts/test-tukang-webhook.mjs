import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHmac } from 'node:crypto';

const source = ['../config.js', '../chatlogic.js', '../spsheet.js', '../telegram.js', '../tukang_webhook.js', '../main.js']
  .map((file) => readFileSync(new URL(file, import.meta.url), 'utf8'))
  .join('\n');

const appended = {};
const fetches = [];
let secret = 'route-secret-123';
let hermesResponse = { code: 202, body: '{"status":"accepted","delivery_id":"d1"}' };

const push = (name, row) => {
  if (!appended[name]) appended[name] = [];
  appended[name].push(row);
};

const configRows = [
  ['key', 'value'],
  ['telegram_bot_token', 'tok'],
];

const configSheet = { getDataRange: () => ({ getValues: () => configRows }) };

const sandbox = {
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ({
      getSheetByName: (name) => (name === 'Config' ? configSheet : {
        appendRow: (row) => push(name, row),
      }),
      insertSheet: (name) => ({ appendRow: (row) => push(name, row) }),
    }),
    getUi: () => ({ alert() {}, ButtonSet: { OK: 'OK' } }),
  },
  Utilities: {
    formatDate: (date, tz, fmt) => (fmt === 'MMM yyyy' ? 'Jan 2027' : '2027-01-01'),
    computeHmacSha256Signature: (data, key) => {
      const digest = createHmac('sha256', key).update(data).digest();
      return Array.from(digest, (b) => (b > 127 ? b - 256 : b));
    },
  },
  Session: { getScriptTimeZone: () => 'Asia/Jakarta' },
  Logger: { log() {} },
  ContentService: { createTextOutput: (t) => ({ t }) },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (key) => (key === 'HERMES_TUKANG_SECRET' ? secret : null),
    }),
  },
  UrlFetchApp: {
    fetch: (url, options) => {
      fetches.push({ url, options });
      if (url.includes('api.telegram.org')) {
        return { getResponseCode: () => 200, getContentText: () => '{"ok":true}' };
      }
      return { getResponseCode: () => hermesResponse.code, getContentText: () => hermesResponse.body };
    },
  },
};
runInNewContext(source, sandbox);

const telegramUpdates = () => fetches.filter((f) => f.url.includes('api.telegram.org'));
const webhookCalls = () => fetches.filter((f) => f.url === 'https://tukang.dibantu.my.id/p/ijan/webhooks/tukang');
const reset = () => {
  for (const key of Object.keys(appended)) delete appended[key];
  fetches.length = 0;
};

const makeUpdate = (updateId, text) => ({
  postData: {
    contents: JSON.stringify({
      update_id: updateId,
      message: {
        message_id: 42,
        date: 1798761600,
        chat: { id: -1004291398699, type: 'supergroup', title: 'Kremesan Grup' },
        from: { first_name: 'Albert' },
        is_topic_message: true,
        message_thread_id: 543,
        text,
        reply_to_message: { forum_topic_created: { name: 'Keuangan' } },
      },
    }),
  },
});

// 1. Mixed message: #tukang rows forwarded, other rows stay in Cashbot sheet.
const mixedText = '-150k upah tukang #tukang\n-20k kopi #ngantor\n75k pasir #tukang\n100k gaji';
reset();
sandbox.doPost(makeUpdate(555, mixedText));

assert.equal(appended['Chat History'].length, 1);
assert.equal(appended['Chat History'][0][5], mixedText);

assert.equal(appended['Cashbot Jan 2027'].length, 2);
assert.deepEqual(appended['Cashbot Jan 2027'].map((r) => [r[1], r[2]]), [
  [-20000, 'kopi #ngantor'],
  [100000, 'gaji'],
]);

assert.equal(webhookCalls().length, 2);
assert.equal(telegramUpdates().length, 1);

const payloads = webhookCalls().map((call) => {
  const { options } = call;
  assert.equal(options.method, 'post');
  assert.equal(options.contentType, 'application/json');
  const ts = options.headers['X-Webhook-Timestamp'];
  assert.ok(Math.abs(Number(ts) - Date.now() / 1000) < 10);
  const expectedSig = createHmac('sha256', secret).update(ts + '.' + options.payload).digest('hex');
  assert.equal(options.headers['X-Webhook-Signature-V2'], expectedSig);

  const body = JSON.parse(options.payload);
  assert.equal(options.headers['X-Request-ID'], body.record_id);
  assert.equal(body.event_type, 'expense_created');
  assert.match(body.record_id, /^expense:555:\d+$/);
  assert.equal(body.tanggal, '2027-01-01');
  assert.equal(body.timestamp, 1798761600);
  assert.ok(Number.isInteger(body.nominal) && body.nominal < 0);
  assert.match(body.deskripsi, /#tukang/);
  return body;
});

assert.equal(new Set(payloads.map((p) => p.record_id)).size, 2);
assert.deepEqual(payloads.map((p) => [p.nominal, p.kategori]), [
  [-150000, 'jasa'],
  [-75000, 'material'],
]);

const telegramReply = JSON.parse(telegramUpdates()[0].options.payload);
assert.match(telegramReply.text, /#tukang: 2\/2 row diteruskan ke Hermes\./);
assert.match(telegramReply.text, /Google Sheet: 2 row\(s\) added\./);
assert.match(telegramReply.text, /Data Masuk: 2/);
assert.doesNotMatch(telegramReply.text, /150000|75000/);

// 2. Only #tukang rows: Cashbot sheet untouched, Chat History still logs raw.
reset();
const onlyTukang = '-10k besi #tukang';
sandbox.doPost(makeUpdate(556, onlyTukang));
assert.equal(appended['Chat History'][0][5], onlyTukang);
assert.equal(appended['Cashbot Jan 2027'], undefined);
assert.equal(webhookCalls().length, 1);

// 3. Missing secret: no HTTP call, reply reports failure, message still logged.
reset();
secret = null;
sandbox.doPost(makeUpdate(557, '-10k besi #tukang'));
assert.equal(webhookCalls().length, 0);
const noSecretReply = JSON.parse(telegramUpdates()[0].options.payload);
assert.match(noSecretReply.text, /#tukang: 0\/1 row diteruskan ke Hermes\. Gagal: 1\./);
assert.equal(appended['Chat History'].length, 1);
secret = 'route-secret-123';

// 4. Hermes 404: failure reported, no throw.
reset();
hermesResponse = { code: 404, body: '{"error":"Unknown route: tukang"}' };
sandbox.doPost(makeUpdate(558, '-10k besi #tukang'));
assert.equal(webhookCalls().length, 1);
const failedReply = JSON.parse(telegramUpdates()[0].options.payload);
assert.match(failedReply.text, /Gagal: 1\./);
hermesResponse = { code: 202, body: '{"status":"accepted"}' };

// 5. Plain message without #tukang behaves as before (no webhook).
reset();
sandbox.doPost(makeUpdate(559, '-20k kopi #ngantor'));
assert.equal(webhookCalls().length, 0);
assert.equal(appended['Cashbot Jan 2027'].length, 1);
const plainReply = JSON.parse(telegramUpdates()[0].options.payload);
assert.doesNotMatch(plainReply.text, /#tukang:/);

console.log('tukang webhook checks passed');
