# Rencana pembaruan UI Gas Expense

Status: hasil review Ponytail; rencana implementasi mobile, belum mengubah kode aplikasi.

Branch: `feature/refactor-js`.
Baseline kode: `a5fc85a` (`refactor: centralize Apps Script config`).
Tanggal audit: 2 November 2026.

## 1. Tujuan dan status skill

Memperbarui UI sesuai gaya referensi dengan satu layout mobile. Pertahankan fitur existing, lalu tambahkan cache localStorage, switch Light/Dark (default Dark), preset Add Expense, dan pencatatan pelunasan utang ke bulan pilihan.

Prioritas: satu viewport kecil, shell yang sama terpusat pada layar lebar, dan alur yang langsung dapat dipakai di mobile. Inventaris bagian 3 adalah baseline sebelum fitur baru; perubahan yang disengaja dijelaskan setelah inventaris.

Skill yang diminta: `ui-ux-pro-max`, dibaca dari `/Users/albertseptiawan/.agents/skills/ui-ux-pro-max/SKILL.md`. Folder tersebut hanya berisi katalog `SKILL.md`; dataset, template, dan `scripts/search.py` upstream tidak tersedia. Pencarian pattern library UI/UX Pro Max lengkap belum aktif.

Pengguna telah menyetujui panduan design system umum. Review terbaru menggunakan skill **Ponytail full**: reuse kode existing, fitur platform native, dan perubahan minimum. Pattern library UI/UX Pro Max lengkap tidak digunakan.

## 2. Sumber audit

- `Index.html`: renderer Preact + HTM, state halaman, filter, kalkulasi, parser client, form, dan styling.
- `expense_api.js`: halaman Apps Script, pembacaan bulan, submit dari UI.
- `chatlogic.js`: parser server, kategori, transformasi baris, dan ringkasan.
- `spsheet.js`: pembacaan dan penulisan Google Sheets.
- `main.js` dan `telegram.js`: webhook Telegram dan respons bot.
- `config.js`: konfigurasi sheet, urutan aturan kategori, versi, serta konfigurasi Telegram.
- `mock/sample_row.json`: 20 transaksi contoh, termasuk empat transaksi utang.
- Gambar referensi dari pengguna: tiga tampilan aplikasi keuangan dengan latar terang dan aksen biru.

README dipakai sebagai konteks; perilaku yang dicatat di bawah mengikuti implementasi aktual jika deskripsinya berbeda.

## 3. Inventaris fitur existing

### 3.1 Navigasi dan perilaku global

| ID | Fitur | Perilaku aktual dan lokasi |
| --- | --- | --- |
| G01 | Empat halaman | Expenses, Utang, Hashtag, Add Expense; dikendalikan state `tab` di `Index.html`. |
| G02 | Menu halaman | Tombol hamburger menampilkan halaman aktif; menu menutup setelah memilih halaman atau klik di luar. |
| G03 | Bulan aktif | Default bulan berjalan menurut waktu browser; nilai internal `YYYY-MM`, request backend `YYYYMM`. |
| G04 | Pemilih bulan/tahun | Flatpickr + monthSelectPlugin, bukan input month native; perubahan pilihan langsung mengambil data. |
| G05 | Refresh manual | Memuat ulang bulan aktif; tombol disabled saat loading. |
| G06 | Pemicu pemuatan otomatis | Saat mount pertama, perubahan bulan, serta submit berhasil; tidak ditemukan polling berkala. |
| G07 | Perpindahan halaman | Memakai hasil data dan state filter yang sudah ada dalam sesi halaman. |
| G08 | Status data | Loading, kegagalan backend, tidak ada data, dan hasil berhasil ditampilkan berbeda. |
| G09 | Informasi sumber | Nama sheet target, versi aplikasi, jumlah baris Loaded dan Showing. |
| G10 | Tata letak perangkat kecil | Tema gelap saat ini, top bar dan bottom bar, safe-area perangkat, tabel scroll horizontal. |
| G11 | Format nominal | IDR memakai locale `id-ID`; tanda positif/negatif dan warna dibedakan. Format preview berbeda dari tabel data. |
| G12 | Sesi lokal | State aplikasi berada di memori halaman; tidak ditemukan penyimpanan filter/chat ke localStorage. |

### 3.2 Expenses

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| E01 | Daftar transaksi | Kolom Amount, Date, Description, Category. Seluruh hasil dapat diakses, tanpa pagination. |
| E02 | Urutan | Salinan array baris dibalik dengan `reverse()`; bukan sort eksplisit menurut tanggal. |
| E03 | Filter kategori | All + kategori unik yang diurutkan; kategori kosong/whitespace menjadi `No Category`. |
| E04 | Ringkasan kategori | Menjumlahkan hanya Amount negatif dari seluruh hasil bulan, dikelompokkan kategori; tidak mengikuti filter daftar. |
| E05 | Kolom nominal sticky | Amount tetap terlihat saat tabel digeser horizontal. |
| E06 | Tombol tambah | FAB `+` menuju Add Expense, tidak langsung menulis data. |

### 3.3 Utang

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| U01 | Daftar utang | Mengambil transaksi yang deskripsinya mengandung substring `#utang`, tanpa membedakan kapital. |
| U02 | Filter | All, `#utangistri`, `#utangsuami`. |
| U03 | Dua ringkasan | Istri dan suami dijumlahkan sendiri dari seluruh hasil bulan. Semua tanda nominal ikut dihitung, termasuk positif. |
| U04 | Tag ganda | Baris dengan kedua tag masuk ke kedua ringkasan; jangan otomatis dinetkan atau dideduplikasi. |
| U05 | Detail transaksi | Tetap memiliki nominal, tanggal, deskripsi, kategori, urutan reverse, dan jumlah Showing. |
| U06 | Dataset preview | Istri: dua baris, total −Rp280.000. Suami: dua baris, total −Rp102.500. Total baris utang: empat. |

### 3.4 Hashtag

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| H01 | Opsi hashtag | Semua hashtag hasil ekstraksi deskripsi menjadi opsi unik yang diurutkan. |
| H02 | All | Hanya transaksi yang memiliki sedikitnya satu hashtag yang ditampilkan. |
| H03 | Filter tag tertentu | Pencocokan substring pada deskripsi, case-insensitive. Jangan mengganti dengan exact-token matching dalam pekerjaan UI. |
| H04 | Ringkasan pilihan | Ditampilkan hanya saat memilih tag tertentu; hanya Amount negatif dijumlahkan. |
| H05 | Detail dan urutan | Empat field transaksi tetap tersedia, dengan reverse-array order dan jumlah baris. |

### 3.5 Add Expense: input dan preview

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| A01 | Input bebas multiline | Satu transaksi per baris; contoh `-31k makan #ngantor #utangsuami`. |
| A02 | Parsing nominal | Mendukung angka bertanda, akhiran lowercase `k`, dan penggantian koma menjadi titik untuk parsing. |
| A03 | Parsing deskripsi | Parser client menerima pemisah colon tertentu dan whitespace; parser server terpisah. Jangan disatukan diam-diam. |
| A04 | Kategori default client | Pengeluaran tanpa tag kategori otomatis ditambah `#bulanan`. |
| A05 | Tanggal preview | Tanggal awal memakai helper GMT+7 client. |
| A06 | Autocomplete | Saat mengetik `#`, muncul saran tag kategori dan utang yang cocok dengan prefix; pemilihan mengganti fragmen di caret dan memulihkan fokus. |
| A07 | Preview eksplisit | Tombol pesawat mem-parse input dan menampilkan preview; belum menyimpan ke sheet. |
| A08 | Input tidak valid | Baris tidak valid dilewati; jika seluruh input tidak valid, tampil toast berisi contoh format. |
| A09 | Daftar preview | Menampilkan Date, Amount, Cat, Utang. Setiap baris dapat dibuka untuk diedit. |

### 3.6 Editor baris preview

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| M01 | Buka dan tutup | Klik baris membuka modal; tombol close atau backdrop menutupnya. |
| M02 | Edit nominal | Input numerik bertanda, sanitasi karakter, dan preview Rupiah. |
| M03 | Edit tanggal | Field date mengubah tanggal pada state preview. Batas persistensi dicatat pada bagian 5. |
| M04 | Edit deskripsi | Field tanpa hashtag; saat Save direkonstruksi bersama tag pilihan. |
| M05 | Pilihan kategori | Radio no cat dan sepuluh tag kategori existing. |
| M06 | Pilihan utang | Radio not utang, `#utangistri`, `#utangsuami`. |
| M07 | Reset | Mengembalikan form edit ke nilai baris preview saat ini; bukan menghapus transaksi. |
| M08 | Save | Menyimpan perubahan ke state preview dan menutup modal; bukan menulis ke Google Sheets. |

### 3.7 Submit dan feedback

| ID | Fitur | Perilaku yang harus dipertahankan |
| --- | --- | --- |
| S01 | Submit eksplisit | Tombol Submit to sheet memanggil `handleSubmitFromUIChat` melalui `google.script.run`. |
| S02 | Status proses | Spinner tampil; tombol submit dan preview dinonaktifkan selama submitting. |
| S03 | Payload | Preview direkonstruksi menjadi baris `amount description`, lalu diparse lagi oleh server. |
| S04 | Sukses | Chat menambah pesan user, ringkasan bot, dan aksi Check Expenses; toast jumlah row/sheet. |
| S05 | Reset setelah sukses | Input dan preview dikosongkan; data bulan aktif dimuat ulang. |
| S06 | Gagal | Toast error; alur tidak menjalankan reset sukses sehingga draft dapat dicoba kembali. |
| S07 | Chat sesi | Riwayat pesan hanya dalam state halaman; Check Expenses berpindah ke Expenses. |
| S08 | Toast | Pesan feedback hilang setelah sekitar 3,5 detik. |

### 3.8 Backend dan Telegram yang mendukung fitur existing

- Apps Script `doGet` menyajikan Index dengan judul aplikasi serta viewport.
- `getDevSheet`/`getSheetRows` membaca sheet bulanan dengan kontrak `success`, `error`, `sheetName`, `rowLen`, `rows`.
- Pembacaan transaksi mulai baris konfigurasi 16, mengambil empat kolom Date/Amount/Description/Category.
- Submit UI mem-parse input, menyiapkan row, menulis sheet bulan waktu submit, lalu mengembalikan ringkasan.
- Penulisan sheet dapat menyalin template bulanan, atau membuat sheet baru dan header ketika template tidak ada.
- Klasifikasi kategori server mengikuti urutan rule di `config.js`; rule cocok terakhir dapat menimpa kategori sebelumnya.
- Telegram menerima teks/caption, mencatat chat history, memproses expense, dan membalas pada message/topic terkait.
- Command Telegram `appversion` mengembalikan versi aplikasi.
- Helper Telegram tersedia untuk sendMessage, callback query, setWebhook, dan deleteWebhook. Caption gambar diproses sebagai teks; pemrosesan gambar belum aktif pada flow webhook.
- Konfigurasi Telegram dibaca dari sheet Config; konfigurasi sheet dan kategori berada di `config.js`.

## 4. Hasil review Ponytail

Rencana dipangkas menjadi satu alur implementasi. Tidak perlu banyak variasi tampilan atau infrastruktur baru.

| Rencana sebelumnya | Keputusan review |
| --- | --- |
| Matriks viewport dan layout desktop | Satu viewport acuan 320px; lebar shell maksimal 390px, terpusat pada browser lebar. |
| Tema terang tunggal | Diganti Light/Dark sesuai permintaan; default Dark. |
| Audit screen reader, live announcement, pola combobox ARIA, zoom, dan reduced motion terpisah | Dikeluarkan dari scope. Tidak menambah suara atau atribut ARIA/role yang tidak diperlukan. Pakai button, input, label, select, radio, dan title native sewajarnya. |
| Bootstrap JS dan adapter modal khusus | Bootstrap CSS + CSS tema; reuse state/modal Preact existing, konfirmasi native. |
| Retensi cache enam bulan dan pruning otomatis | Tidak diperlukan sekarang; cache per bulan ditimpa saat fetch sukses, tanpa TTL/pruning/polling. Tangani storage gagal tanpa merusak halaman. |
| Framework komponen, router/store, build Sass, service worker | Tidak ditambahkan. Tetap Preact + HTM dan Apps Script. |
| Rencana validasi sangat panjang | Pemeriksaan singkat flow existing, mobile, storage, dan pencatatan uang. |
| Seluruh backend dilarang berubah | Perubahan backend terbatas pada endpoint pelunasan yang menerima bulan tujuan; submit biasa/Telegram tetap memakai flow existing. |

Tetap pertahankan validasi input server, penanganan error, konfirmasi nominal, serta pencegahan pelunasan ganda. Bagian ini diperlukan agar data uang tidak salah tulis.

## 5. Fondasi UI minimum

**Bootstrap 5.3 CSS + CSS tema aplikasi cukup sebagai fondasi visual.** Preact tetap mengelola state/render dan Apps Script tetap menjadi backend. Pin versi CDN saat implementasi; tanpa dependency npm atau build tambahan.

- Satu shell `width: 100%; max-width: 390px; margin-inline: auto`, dirancang pada lebar 320px.
- Pada layar lebar, tampilan tetap mobile dan berada di tengah. Nav bawah, FAB, composer, dan modal mengikuti batas shell.
- Padding 16px; jarak section 16–24px; kartu radius 16–20px; hero 24px; tombol/input mudah disentuh sekitar 44–48px.
- Font sistem; body/input 16px, metadata 13–14px, heading 22px, angka utama sekitar 32px. Nominal tidak dipotong.
- Ikon SVG inline untuk nav, refresh, tema, preset, tambah, dan pelunasan; title native untuk tombol ikon. Tidak memasang pustaka ikon.
- Gunakan Bootstrap cards, buttons, form-control, form-select, table, spinner, dan flex/spacing utilities. Tidak perlu membuat paket design system sendiri.
- Tidak ada grafik, wallet, saldo rekening, AI insight, transfer bank, atau identitas pengguna rekaan dari gambar referensi.

Sumber Bootstrap yang sudah diperiksa: [CSS variables](https://getbootstrap.com/docs/5.3/customize/css-variables/) dan [CDN tanpa build](https://getbootstrap.com/docs/5.3/getting-started/introduction/).

### 5.1 Light / Dark Mode

| Elemen | Dark — default | Light |
| --- | --- | --- |
| Latar | `#10141D` | `#F5F7FA` |
| Kartu/nav/modal | `#1B2230` | `#FFFFFF` |
| Teks | `#F3F5FA` | `#111827` |
| Metadata | `#AFBACB` | `#596579` |
| Border | `#344055` | `#E3E8EF` |
| Aksen utama | Biru `#245FE5` | Biru `#245FE5` |
| Nominal positif | `#53D6AC` | `#087F5B` |
| Nominal negatif | `#FF8994` | `#B42332` |

- Switch Light/Dark tersedia pada header di semua halaman; tidak memerlukan halaman Settings.
- Kunjungan pertama, preferensi tidak valid, atau localStorage tidak tersedia: pilih Dark. Tidak mengikuti tema OS atau menambah mode Auto.
- Simpan pilihan di key tema aplikasi. Saat reload, baca sebelum render utama agar pilihan tersimpan tidak berkedip ke tema lain.
- Pakai `data-bs-theme` yang memang diperlukan Bootstrap dan token CSS aplikasi; seluruh kartu, tabel, input, kalender, modal, toast, dan nav ikut berubah.
- Jika menyimpan preferensi gagal, switch tetap bekerja untuk sesi berjalan.

## 6. Rencana UI per halaman

### 6.1 Shell bersama

- Header: identitas EV Fam Tracker, judul halaman, switch tema.
- Untuk halaman baca: pill bulan/tahun Flatpickr dan Refresh; selama fetch tampil spinner kecil dekat Refresh. Node month picker tetap terpasang supaya ref/lifecycle existing tidak putus.
- Nav bawah: Expenses, Utang, Hashtag, Add Expense. Ikon + teks, item aktif biru; tidak ada sidebar desktop.
- Metadata versi, nama sheet aktual, Loaded dan Showing tetap tersedia dengan gaya ringkas.
- Loading/error/toast bersifat inline; tidak memakai overlay full-screen. Safe-area dan keyboard tidak boleh menutup aksi/form.

### 6.2 Expenses

- Hero biru: bulan dan jumlah transaksi dimuat; tidak diberi label saldo rekening.
- Ringkasan kategori memakai data `categorySums` existing, wrap sebagai kartu/pill.
- Filter kategori tetap select. Nilai ringkasan tetap seluruh bulan, bukan hanya hasil filter.
- Satu tabel bersama: Amount, Date, Description, Category; wrapper scroll horizontal, Amount sticky. Urutan tetap reverse-array.
- FAB plus menuju Add Expense; tidak menulis data langsung.

### 6.3 Utang

- Dua kartu: Utang Istri dan Utang Suami, dengan nominal bertanda serta tag masing-masing.
- Filter All/Istri/Suami memakai tiga tombol sederhana yang mengubah `utangFilter`.
- Daftar, perhitungan saldo, dan aturan tag ganda tetap existing.
- Setiap kartu memiliki tombol ikon bertitle **Lunasi Utang Istri** atau **Lunasi Utang Suami**. Flow rinci ada di bagian 9.

### 6.4 Hashtag

- Select All + hashtag dinamis, daftar transaksi bertag, dan ringkasan tag pilihan.
- Pertahankan substring matching dan sum hanya nominal negatif pada tag terpilih.
- Tidak menambah search, klik-tag baru, atau grafik.

### 6.5 Add Expense dan editor

- Tambahkan kontrol preset ringkas di atas textarea, sesuai bagian 8.
- Textarea multiline + tombol Preview, autocomplete tag existing, tabel draft, dan Submit to sheet tetap tersedia.
- Preview tidak menulis ke sheet; klik row membuka editor existing: amount, date, description, kategori, utang, Reset, Save.
- Modal tetap memakai state Preact existing dengan styling Bootstrap; tidak menambah adapter plugin atau komponen modal baru.
- Tanggal editor masih sebatas preview karena payload existing hanya mengirim nominal/deskripsi. Beri keterangan singkat; jangan sekalian mengubah persistensi tanggal submit biasa.
- Setelah sukses, chat/ringkasan, Check Expenses, reset draft, dan load existing tetap berjalan. Saat gagal, draft dipertahankan.

## 7. Cache transaksi localStorage

Alur sederhana: **baca snapshot bulan aktif → tampilkan → ambil data terbaru → ganti snapshot**.

- Key dipisah per aplikasi/sumber, mode mock/produksi, dan `YYYYMM`, misalnya `evfam:v1:<source>:transactions:<YYYYMM>`.
- Simpan respons sukses untuk satu bulan beserta timestamp. Ringkasan tetap dihitung dari rows, bukan disimpan terpisah.
- Baca/parse dengan try/catch; cek bulan, bentuk respons, rows, dan nominal finite. Cache invalid dilewati. Jangan pernah menampilkan cache bulan A sebagai bulan B.
- Saat snapshot tersedia, biarkan daftar/ringkasan terlihat dan filter tetap bisa dipakai. Tampilkan spinner kecil + Memperbarui data dan waktu snapshot; tidak ada overlay/blur layar.
- Saat tidak ada cache, tampilkan loading inline. Respons sukses kosong mengganti cache lama seperti respons sukses lainnya.
- Fetch gagal: pertahankan snapshot bulan sesuai dan tampilkan pesan gagal memperbarui. Tanpa snapshot, tampilkan error biasa.
- Gunakan nomor request/ref sederhana untuk mengabaikan respons yang terlambat setelah pindah bulan atau setelah suatu penulisan data berhasil.
- Storage tidak tersedia/quota penuh tidak boleh menggagalkan fetch/submit. Tidak ada localStorage.clear(), TTL, pruning otomatis, polling, atau sinkronisasi offline.
- Setelah submit atau pelunasan sukses: invalidasi cache bulan yang benar-benar ditulis dan reload bulan aktif. Respons fetch sebelum penulisan tidak boleh mengembalikan snapshot lama.
- localStorage hanya menyimpan cache transaksi, preferensi tema, dan preset; tidak menyimpan token Telegram/config backend. Tema/preset memakai key sendiri agar invalidasi transaksi tidak menghapusnya.
- Cache berlaku pada origin/browser yang sama; tidak menjanjikan sinkronisasi perangkat. Jika browser membatasi storage iframe Apps Script, aplikasi tetap berjalan dengan state sesi dan RPC.
- Mock sekarang selalu menjawab Januari; jangan menyimpan respons itu sebagai bulan lain. Nama sheet balasan harus cocok dengan bulan cache.

## 8. Preset Add Expense

Preset adalah **template free text**, bukan transaksi tersimpan atau perintah submit otomatis.

- Kontrol minimum: select preset, tombol Pakai, Simpan preset dari input, dan Edit preset terpilih.
- Data localStorage: daftar `{ id, name, text }`, dipisah dari cache transaksi dan source mock/produksi.
- Tambah: form kecil berisi nama dan textarea template multiline; nilai awal template berasal dari textarea Add Expense. Nama dan isi tidak boleh kosong.
- Edit: buka form yang sama dengan isi preset, ubah nama/text manual, lalu Simpan atau Batal. Tidak perlu halaman pengelolaan baru.
- Pakai: salin text preset ke textarea Add Expense, bukan langsung ke sheet. Jika ada input/draft berbeda yang akan tertimpa, gunakan konfirmasi native dahulu.
- Saat preset diterapkan, kosongkan preview sebelumnya agar Submit tidak menyimpan draft lama yang berbeda dari teks baru. Pengguna tetap menekan Preview, memeriksa row, lalu Submit.
- Mengedit saved preset tidak diam-diam mengganti input/draft yang sedang digunakan. Preset tersimpan tetap ada setelah submit atau reload.
- Pertahankan line break, nominal, deskripsi, dan hashtag sesuai teks; render sebagai text/value input, bukan HTML.
- JSON storage rusak dilewati. Jika penulisan preset gagal, pertahankan form dan tampilkan gagal menyimpan; jangan menutup form seolah berhasil.
- Tidak ada auto-insert saat membuka halaman, placeholder variabel, jadwal, import/export, atau sinkronisasi akun.

## 9. Auto Bayar / Lunasi Utang

Ini mencatat pelunasan dalam tracker dan menambah satu row penyeimbang; tidak melakukan transfer bank.

### 9.1 Aturan nominal dan bulan

- Konteks target adalah **bulan yang sedang dipilih pada halaman Utang**, bukan bulan kalender saat tombol diklik.
- Asumsi mengikuti dataset existing: saldo utang negatif berarti belum lunas. Pembayaran adalah nilai positif sebesar kebalikan saldo agar total tag pada bulan tersebut menjadi nol.
- Contoh: saldo `#utangistri` Oktober 2026 = −350000 → append Amount `+350000`, Description `bayar #utangistri bulan oktober 2026`, Category kosong.
- Sheet tujuan `Cashbot Oct 2026` walaupun hari pembayaran berada di November. Tahun disertakan agar Oktober tahun lain tidak ambigu.
- Keputusan tanggal: kolom Date mencatat **tanggal aktual pelunasan** menurut timezone script; sheet tujuan tetap bulan utang. Tidak membuat tanggal bayar mundur secara otomatis.
- Saldo nol: tampilkan sudah lunas, tanpa row baru. Saldo positif: tidak membuat pembayaran negatif/arus balik otomatis.
- Setiap aksi hanya berlaku satu tag (`#utangistri` atau `#utangsuami`); tidak melunasi keduanya sekaligus dan tidak menggunakan jumlah row yang sedang terfilter sebagai saldo.
- Baris dengan kedua tag tetap mengikuti perhitungan saldo existing; pelunasan masing-masing menghasilkan row dengan satu tag target.

### 9.2 Flow mobile

1. Pengguna memilih bulan dan menekan ikon Lunasi Utang pada kartu istri/suami.
2. Ambil data bulan tersebut dari server melalui pembacaan existing, bukan mengandalkan saldo cache. Tampilkan spinner kecil pada tombol; jika pembacaan gagal, jangan lanjut ke konfirmasi.
3. Bila saldo negatif, tampilkan `window.confirm`: **Lunasi #utangistri sebesar Rp 350.000 untuk Oktober 2026?** Sebutkan bahwa pencatatan masuk sheet Oktober, meskipun pembayaran dilakukan bulan berjalan.
4. Batal: tidak memanggil endpoint penulisan. Ya: kirim bulan, tag, dan nominal yang baru dikonfirmasi ke endpoint pelunasan.
5. Saat pending, disable tombol pelunasan agar tap berulang tidak membuat request baru. Aksi memakai bulan/tag yang ditangkap sebelum konfirmasi; perubahan filter/bulan berikutnya tidak mengubah tujuan request.
6. Sukses: tampilkan hasil, invalidasi cache bulan target, lalu refresh data. Tabel menampilkan row bayar dan saldo utang target menjadi nol bila tidak ada transaksi baru.
7. Gagal atau saldo berubah sejak konfirmasi: tampilkan pesan, refresh nilai, dan minta konfirmasi ulang sebelum pencatatan baru. Tidak retry penulisan otomatis.

### 9.3 Endpoint dan penulisan yang aman

- Tambahkan satu endpoint khusus, misalnya `settleDebt(monthYear, tag, confirmedAmount)`, di `expense_api.js`. Jangan merutekan pembayaran historis lewat submit free text existing karena endpoint itu selalu memilih bulan berjalan.
- Validasi server: `YYYYMM` enam digit dengan bulan 01–12, tag tepat dari whitelist dua tag utang, dan confirmedAmount angka finite positif. Jangan menerima sheetName, nominal row final, atau description final dari client.
- Bentuk nama sheet sendiri memakai konfigurasi existing. Baca dan tulis **spreadsheet `EXPENSE_SHEET_ID` yang sama**. Tolak jika sheet target tidak ada atau datanya gagal dibaca; jangan membuat sheet pelunasan kosong dari input client.
- Gunakan script lock pada proses baca saldo ulang → cek nominal → append row → flush. Ini menyerialkan request pelunasan dalam script, termasuk dari dua tab yang menekan Ya bersamaan.
- Server menghitung ulang saldo dari semua row tag pada sheet target dengan aturan existing. Jika saldo sudah nol/positif, jangan append. Jika nominal aktual berbeda dari yang dikonfirmasi, kembalikan konflik tanpa menulis dan minta konfirmasi ulang.
- Server menentukan amount positif, deskripsi bulan Indonesia, kategori kosong, serta tanggal aktual. Append satu row ke sheet bulan target, lalu kembalikan sukses hanya setelah penulisan berhasil.
- Reuse pembacaan sheet, konfigurasi nama bulan, dan formatter/transformasi row yang sudah cocok. Jangan memaksa reuse helper yang menelan error: `appendRowToSheet()` saat ini hanya log error dan memakai active spreadsheet. Untuk endpoint baru, append langsung pada sheet target eksplisit dengan error yang diteruskan; tidak perlu merombak flow Telegram/submit biasa.
- Kembalikan `success`, bulan tujuan, sheetName, tag, amount, dan pesan yang cukup untuk refresh/feedback. Response timeout tidak boleh langsung ditafsir sebagai belum tersimpan; baca ulang sebelum percobaan berikutnya.
- Lock ini melindungi antar-request pelunasan pada script. Edit Google Sheets langsung atau transaksi baru dari sumber lain tetap dapat mengubah saldo sesudah pembayaran; UI harus selalu revalidate.

## 10. Batas perilaku existing yang perlu diingat

- Submit Add Expense biasa dan Telegram tetap memakai bulan saat submit. Hanya endpoint pelunasan baru yang menulis bulan pilihan.
- Edit Date pada preview biasa belum masuk payload server. Rencana ini tidak menambah persistensi tanggal bebas.
- Perhitungan kategori/hashtag/utang, tanda uang, substring matching, dan reverse-array order dipertahankan.
- Ringkasan kategori menghitung negatif seluruh bulan; utang menghitung semua tanda per tag; hashtag pilihan menghitung negatif saja. Pembayaran utang positif tidak menambah total pengeluaran negatif.
- Tidak ada polling berkala. Cache/revalidasi memakai mount, pilihan bulan, Refresh, dan setelah penulisan berhasil.
- Tampilan mock tidak membuktikan penulisan Sheets. Shim preview lokal mengubah row hanya di memori browser selama sesi; reload mengembalikan sample fixture.

## 11. File dan urutan implementasi minimum

| Urutan | File | Perubahan |
| --- | --- | --- |
| 1 | `Index.html` | Bootstrap CSS, tema Dark/Light, satu shell mobile, empat halaman dan styling modal existing. |
| 2 | `Index.html` | Helper storage kecil yang dipakai cache/preferensi/preset; alur tampilkan cache lalu fetch dan spinner inline. |
| 3 | `Index.html` | Kontrol tambah/edit/pakai preset dan persistensi text. |
| 4 | `expense_api.js` + `Index.html` | Endpoint pelunasan bulan target dan ikon/konfirmasi/feedback pada kartu utang. |
| 5 | Mock lokal dan satu pemeriksaan logika | Tambahkan simulasi pelunasan yang mengubah rows pada sesi mock, agar saldo nol dan double-submit dapat diamati tanpa data produksi. |
| 6 | `README.md` | Dokumentasikan tema, storage/preset, pelunasan bulan pilihan, dan batas mock setelah implementasi. |

- Tidak membuat struktur folder/framework komponen baru atau memecah file hanya untuk merapikan layout.
- Pertahankan branch `feature/refactor-js` dan baseline backend yang sudah di-commit, kecuali endpoint baru yang direncanakan.
- Restart preview server segera setiap selesai mengubah file, sesuai instruksi pengguna.
- Setelah perubahan file, preview lokal direstart sesuai instruksi pengguna.

## 12. Pemeriksaan selesai yang cukup

- [ ] Pada viewport 320px, empat halaman, tabel sticky, filter, kalender, editor, input, dan nav berjalan; konten tidak tertutup FAB/composer/keyboard. Cukup satu pemeriksaan tambahan bahwa shell sama tetap terpusat di layar lebar.
- [x] Dark menjadi default; switch Light/Dark tersimpan setelah reload. Chrome E2E memeriksa perubahan tema dan preferensi tersimpan.
- [x] Preset dapat ditambah, diedit manual, dipakai tanpa auto-submit, dan tetap ada setelah reload. Preview lama direset saat menerapkan preset; konfirmasi overwrite belum diuji.
- [ ] Cache bulan sesuai langsung tampil saat fetch lambat, dengan spinner kecil; fetch sukses mengganti snapshot, fetch gagal mempertahankannya. JSON rusak/quota penuh tidak membuat halaman blank.
- [ ] Ganti bulan cepat tidak menampilkan respons lama pada bulan baru. Setelah submit/pelunasan, cache bulan tujuan diinvalidasi dan respons fetch sebelumnya diabaikan.
- [ ] Nominal/filter/sum/urutan serta flow preview → edit → submit existing tetap sama.
- [x] Di mock, pelunasan Januari saat bulan aktif November menambah satu row positif bertanggal aktual, deskripsi menyebut Januari 2026, dan saldo tag menjadi nol. Tidak menulis ke Google Sheets.
- [ ] Konfirmasi Batal, saldo nol/positif, sheet hilang, bulan/tag/nominal invalid, saldo berubah, dan gagal tulis tidak menghasilkan pembayaran palsu atau sukses palsu.
- [ ] Dua request pelunasan bersamaan atau retry setelah timeout tidak menambah pembayaran kedua untuk saldo yang sama.
- [x] `bun scripts/test-settle-debt.mjs` memeriksa nominal penyeimbang, bulan lampau, validasi, saldo berubah, request berulang, lock gagal, dan sheet hilang menggunakan stub.
- [ ] Pemeriksaan backend nyata hanya memakai sheet uji yang diotorisasi; catat bagian yang masih sebatas mock.

## 13. Status review

- [x] Inventaris fitur existing dipertahankan sebagai baseline.
- [x] Rencana dipangkas dengan Ponytail; satu viewport dan tanpa proyek aksesibilitas tambahan.
- [x] Cache tetap menampilkan data lama saat revalidasi dengan ikon loading kecil.
- [x] Ditambahkan rencana Light/Dark default Dark, preset lokal, dan pelunasan ke bulan pilihan.
- [x] Implementasi UI/fitur, dokumentasi, mock browser, dan pemeriksaan logika pelunasan selesai.
- [ ] E2E embedded browser tidak tersedia di sesi ini; alur utama diuji di Chrome lokal.

Perubahan belum di-commit. Google Apps Script / Google Sheets live belum diuji; pelunasan hanya diverifikasi dengan stub dan mock lokal.
