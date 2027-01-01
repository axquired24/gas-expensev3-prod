# Gas Expense v3 (prod)

A mobile‑first expense dashboard served as an **Apps Script Web App**, built with **Preact** + **HTM** (no build step) and persisted in Google Sheets.

## Features
- Four views: **Transaksi**, **Utang**, **Tag**, and **Tambah pengeluaran**.
- Month and year picker with automatic loading, refresh, inline loading, and cached snapshots.
- Monthly expense summary, category breakdown, category/hashtag/debt filters, and a narrow transaction list that shows amount, date, description, and category.
- Dark theme by default with a saved Light/Dark switch; phone layout stays centered at up to 390px on wide screens.
- Month-scoped localStorage cache displays the last snapshot while fresh rows load in the background.
- Add Expense supports hashtag suggestions, explicit preview/edit/submit, and locally saved text presets. Applying a preset never submits it.
- Utang balances use the selected month. A confirmation sheet records a balancing row in that month after rechecking the fresh balance; no bank transfer occurs.

## Tech stack
- **Apps Script** (server: `doGet`, `getDevSheet`, `getSheetRows`)
- **Preact 10** + **HTM** (client, loaded via import map from esm.sh)
- **Bootstrap 5.3 CSS** + **Bootstrap Icons 1.13.2** from HTTPS CDN; custom CSS tokens and no Bootstrap JavaScript runtime
- **Flatpickr 4.6.13** for month selection
- **clasp** for push / version / deploy
- **Node script** (`scripts/deploy-webapp.mjs`) to create a version and update the web‑app deployment via the Apps Script API

## Local setup
```bash
npm install
npx clasp login          # one‑time
npx clasp clone <scriptId>
```

## Deploy
The project uses an `npm` pipeline:
```bash
git add . && git commit -m "..."
npx clasp push
npm run deploy           # creates version, updates web‑app, pushes to GitHub
```
`postdeploy` automatically force‑pushes the current commit to `github/main`.

## Config
- `config.js` — sheet ID, version, telegram keys, webhook URL.
- `expense_api.js` — server entry points.
- `Index.html` — single-page client (Preact + HTM, import map, inline styles).
- `scripts/test-settle-debt.mjs` — dependency-free Apps Script stub check for debt settlement logic (`bun scripts/test-settle-debt.mjs`).
- `scripts/test-tukang-webhook.mjs` — stub check for `#tukang` split + Hermes webhook signing (`bun scripts/test-tukang-webhook.mjs`).

## #tukang → Hermes webhook (`tukang_webhook.js`)
- Telegram messages containing a row tagged `#tukang` still log raw to `Chat History`, but that row is skipped from the monthly `Cashbot` sheet and chat summary.
- Each `#tukang` row is POSTed to `TUKANG_WEBHOOK_URL` (`https://tukang.dibantu.my.id/p/ijan/webhooks/tukang`) as `expense_created` with `X-Webhook-Timestamp`, `X-Webhook-Signature-V2` (HMAC-SHA256 of `timestamp + "." + rawBody`), and `X-Request-ID = record_id`. Payload carries `record_id`, `tanggal`, `nominal` (negative int), `deskripsi`, `timestamp` — no `kategori`; Hermes profile `ijan` decides the category.
- Route secret must be set as Apps Script Script Property `HERMES_TUKANG_SECRET`; it is never stored in source.

## Local preview and browser storage

The local preview uses `mock/sample_row.json`; mock submissions and debt settlements do not write to Google Sheets. Mock settlement changes are held in the browser session only.

The app stores month-scoped transaction snapshots, theme preference, and Add Expense presets in localStorage for the current browser origin. Clearing site storage removes those snapshots and presets.

Debt settlement targets the sheet for the month selected in **Utang**. It adds a positive balancing row with the actual payment date and a description containing the debt month and year. It does not move money between bank accounts.

## Versioning
Bump `APP_VERSION` in `config.js` and the inline `<span class="version-inline">` in `Index.html` before any deploy.
