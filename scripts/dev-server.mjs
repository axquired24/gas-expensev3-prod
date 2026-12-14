// Local dev server: renders Index.html with a mock `google.script.run`.
// Serves the real client code unchanged; only the server bridge is faked.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const PORT = Number(process.env.PORT) || 4173;

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const mockRow = () => JSON.parse(read('mock/sample_row.json'));

const shim = () => `
<script>
(function () {
  const MOCK_ROW = ${JSON.stringify(mockRow())};
  const showMonth = (monthYear) => {
    const s = String(monthYear || '');
    const base = /^\\d{6}$/.test(s)
      ? new Date(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, 1)
      : new Date(2026, 0, 1);
    return 'Cashbot ' + base.toLocaleString('en-US', { month: 'short' }) + ' ' + base.getFullYear();
  };
  const rowsFor = (monthYear) => {
    const s = String(monthYear || '');
    const ym = /^\\d{6}$/.test(s) ? s.slice(0, 4) + '-' + s.slice(4, 6) : null;
    const rows = MOCK_ROW.rows.map(r => ym ? { ...r, Date: ym + '-' + String(r.Date || '').slice(8, 10) } : r);
    return { ...MOCK_ROW, sheetName: showMonth(monthYear), rows };
  };
  const later = (fn) => setTimeout(fn, 250);
  function runner() {
    let onOk = null, onFail = null;
    const call = (fn) => later(() => {
      try { onOk && onOk(fn()); } catch (e) { onFail && onFail(e); }
    });
    return {
      withSuccessHandler(fn) { onOk = fn; return this; },
      withFailureHandler(fn) { onFail = fn; return this; },
      getDevSheet(monthYear) { call(() => rowsFor(monthYear)); },
      settleDebt(monthYear, tag, amount) {
        call(() => ({ success: true, reply: '(mock) settlement recorded', monthYear, tag, amount }));
      },
      handleSubmitFromUIChat(text) {
        call(() => {
          const lines = String(text || '').split('\\n').map(s => s.trim()).filter(Boolean);
          if (!lines.length) return { success: false, error: 'No valid entries parsed.' };
          const now = new Date();
          const sheetName = 'Cashbot ' + now.toLocaleString('en-US', { month: 'short' }) + ' ' + now.getFullYear();
          return {
            success: true,
            reply: '(mock) ' + lines.length + ' row(s) staged\\n\\nGoogle Sheet: ' + lines.length + ' row(s) added.',
            sheetRows: lines.length,
            sheetName,
          };
        });
      },
    };
  }
  window.google = {
    script: {
      get run() { return runner(); },
    },
  };
})();
</script>`;

const server = createServer((req, res) => {
  const path = (req.url || '/').split('?')[0];
  if (path === '/' || path === '/index.html') {
    let html = read('Index.html');
    html = html.replace('<script type="importmap">', shim() + '\n    <script type="importmap">');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }
  if (path === '/mock/sample_row.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(read('mock/sample_row.json'));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`dev server: http://localhost:${PORT}/ (mock google.script.run)`);
});
