// --- HERMES TUKANG WEBHOOK ---
// Sends #tukang rows to Hermes profile ijan per "Hermes Webhook API Contract — tukang".
const TUKANG_EVENT_TYPE = 'expense_created';

const TUKANG_CATEGORY_KEYWORDS = [
  { kategori: 'material', pattern: /\b(besi|semen|pasir|batu|bata|bata ringan|hebel|kayu|triplek|multiplek|paku|cat|pipa|kabel|keramik|granit|mortar|engsel|kusen|kunci|lampu|stopkontak|material|toko bangunan)\b/i },
  { kategori: 'jasa', pattern: /\b(tukang|upah|ongkos|jasa|borongan|mandor|kenek|arsitek)\b/i },
  { kategori: 'konsumsi', pattern: /\b(makan|minum|kopi|rokok|snack|konsumsi|nasi|air mineral|aqua|roti)\b/i }
];

function mapTukangKategori(desc = '') {
  const explicit = ['material', 'jasa', 'konsumsi', 'lainnya']
    .find((k) => new RegExp('#' + k + '\\b', 'i').test(desc));
  if (explicit) return explicit;
  const hit = TUKANG_CATEGORY_KEYWORDS.find(({ pattern }) => pattern.test(desc));
  return hit ? hit.kategori : 'lainnya';
}

function hexHmacSha256(secret, data) {
  return Utilities.computeHmacSha256Signature(data, secret)
    .map((b) => (b & 0xff).toString(16).padStart(2, '0'))
    .join('');
}

function sendTukangExpense(payload) {
  const secret = PropertiesService.getScriptProperties().getProperty(TUKANG_SECRET_PROPERTY);
  if (!secret) {
    Logger.log('Tukang webhook skipped: missing Script Property ' + TUKANG_SECRET_PROPERTY);
    return { ok: false, code: 0, error: 'missing secret' };
  }

  const body = JSON.stringify(payload);
  const ts = Math.floor(Date.now() / 1000).toString();
  const sig = hexHmacSha256(secret, ts + '.' + body);

  try {
    const res = UrlFetchApp.fetch(TUKANG_WEBHOOK_URL, {
      method: 'post',
      contentType: 'application/json',
      payload: body,
      headers: {
        'X-Webhook-Timestamp': ts,
        'X-Webhook-Signature-V2': sig,
        'X-Request-ID': payload.record_id
      },
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    const text = res.getContentText();
    Logger.log(`Tukang webhook ${payload.record_id}: HTTP ${code} ${text}`);
    return { ok: code === 202 || code === 200, code, text };
  } catch (err) {
    Logger.log('Tukang webhook error: ' + err.toString());
    return { ok: false, code: 0, error: err.toString() };
  }
}

/**
 * POST one Hermes payload per #tukang row.
 * @param {Array<{amount:number, amountStr:string, desc:string, raw:string}>} rows
 * @param {{updateId:string|number, tanggal:string, timestamp:number}} meta
 */
function forwardTukangRows(rows, meta) {
  let sent = 0;
  let failed = 0;
  rows.forEach((value, idx) => {
    const payload = {
      event_type: TUKANG_EVENT_TYPE,
      record_id: `expense:${meta.updateId}:${idx}`,
      tanggal: meta.tanggal,
      nominal: -Math.abs(Math.round(value.amount)),
      deskripsi: value.desc,
      kategori: mapTukangKategori(value.desc),
      timestamp: meta.timestamp
    };
    const res = sendTukangExpense(payload);
    if (res.ok) sent += 1;
    else failed += 1;
  });
  return { sent, failed };
}
