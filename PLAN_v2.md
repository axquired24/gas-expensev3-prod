# PLAN v2 — UI mobile EV Fam Tracker

Status: implementasi UI v2 selesai; verifikasi live Apps Script dan viewport 320px fisik masih perlu dilakukan.
Tanggal: 2 November 2026. Branch existing: `feature/refactor-js`.

## 1. Tujuan dan acuan

Buat aplikasi terasa seperti pencatat keuangan mobile yang matang: informasi utama mudah dipindai, aksi jelas, dan setiap layar punya komposisi yang disengaja. Fitur mengikuti `PLAN.md`; UX, struktur halaman, dan representasi transaksi boleh berubah.

- Satu viewport desain dan pemeriksaan utama: **320px**. Shell tumbuh sampai **390px**, lalu tetap berada di tengah layar lebar.
- Dark menjadi default; Light setara kualitasnya. Preferensi tema, cache, dan preset tetap tersimpan lokal.
- Fokus pada transaksi, utang, hashtag, dan tambah pengeluaran. Semua field/data existing tetap dapat dibaca.
- Prioritas implementasi: komposisi layar, CSS konsisten, daftar transaksi, lalu interaksi form dan konfirmasi.
- Tidak ada deployment dalam pekerjaan v2 ini.

Skill `ui-ux-pro-max` telah dibaca. Instalasi lokal masih berupa katalog tanpa data, template, atau `scripts/search.py`. Rencana memakai panduan design system umum, meneruskan izin pengguna sebelumnya; tidak mengklaim pencarian pattern library upstream.

## 2. Temuan dari screenshot dan kode sekarang

| Temuan | Dampak | Keputusan v2 |
| --- | --- | --- |
| Header memuat nama aplikasi, tema, bulan, Refresh dalam satu baris | Nama terpotong dan kontrol saling berebut ruang | Header dua tingkat, judul halaman hanya sekali |
| Refresh muncul di header dan hero | Aksi berulang memperberat komposisi | Satu tombol refresh di toolbar periode |
| Hero biru besar berisi jumlah transaksi, dibungkus kartu besar lain | Angka kurang bermakna mendominasi; kartu bertumpuk | Satu ringkasan pengeluaran bulanan, tanpa pembungkus kartu seluruh halaman |
| Judul Expenses muncul di header, hero, dan heading | Hierarki terasa berulang | Satu judul halaman; ringkasan punya label fungsional sendiri |
| Tabel empat kolom memerlukan scroll horizontal | Deskripsi/kategori sulit dipindai pada mobile | Daftar transaksi dua tingkat, semua field tetap terlihat |
| Loaded/Showing berada di bar navigasi | Navigasi terdesak dan teks membungkus | Jumlah hasil di atas daftar; nav khusus perpindahan halaman |
| FAB, tombol Add di hero, dan tab Add muncul bersamaan | Tiga akses tambah menguasai layar | Tambah utama lewat tab beraksen; empty state boleh punya CTA kontekstual |
| Sheet Target, versi, dan timestamp panjang berada sebelum konten | Metadata lebih menonjol daripada isi | Status waktu singkat; detail sumber dalam disclosure di bawah daftar |
| Ikon campuran karakter Unicode | Bentuk, ketebalan, dan alignment berbeda | Satu keluarga ikon Bootstrap Icons |
| CSS lama lalu Bootstrap lalu override baru | Warna/ukuran mudah bocor; class seperti `.toast` bentrok dengan Bootstrap | Bootstrap dahulu, satu stylesheet aplikasi sesudahnya; rapikan CSS lama dan nama class yang bentrok |

Screenshot browser memiliki sidebar Chrome di luar halaman. Sidebar tersebut bukan bagian dari desain aplikasi.

## 3. Arah visual yang dipilih

**Ledger personal modern:** latar gelap netral, permukaan lembut, nominal tegas, aksen biru secukupnya, dan daftar yang lapang tanpa memboroskan ruang.

Eksperimen yang dipertimbangkan:

| Arah | Pertimbangan | Keputusan |
| --- | --- | --- |
| Dashboard berisi banyak kartu dan hero berwarna besar | Terlalu dekat dengan masalah screenshot; konten utama terdorong ke bawah | Tidak dipakai |
| Ledger dengan satu ringkasan dan daftar transaksi | Cocok untuk data teks, nominal, serta viewport kecil | **Dipilih** |
| Glassmorphism dengan blur dan animasi dominan | Menambah dekorasi dan pengaturan rendering tanpa membantu pencatatan | Tidak dipakai |

Aturan komposisi:

- Satu area ringkasan utama per layar; halaman tidak dibungkus satu kartu raksasa.
- Warna biru untuk aksi utama, tab aktif, dan sedikit penekanan angka. Hindari memberi setiap panel latar biru.
- Border tipis pada input/kartu; separator ringan pada transaksi. Bayangan hanya untuk permukaan yang mengambang.
- Radius kartu 20px, input/tombol 12px, chip pill. Ukuran ikon 20–22px; area tombol ikon minimal 44px.
- Font sistem; angka memakai `font-variant-numeric: tabular-nums`. Tidak perlu CDN font tambahan.
- Semua teks antarmuka baru berbahasa Indonesia. Isi transaksi, hashtag, nama kategori, dan sheet tetap apa adanya.

### Token visual

| Token | Dark | Light |
| --- | --- | --- |
| Canvas | `#0D1118` | `#F4F6FA` |
| Surface | `#161D28` | `#FFFFFF` |
| Surface raised / input | `#1D2735` | `#EEF2F7` |
| Teks utama | `#F2F5FA` | `#172033` |
| Teks sekunder | `#A7B3C5` | `#59667B` |
| Border / separator | `#2A3648` | `#DCE3ED` |
| Aksen | `#8AAEFF` | `#285DE5` |
| Tombol utama + teks | `#285DE5` + putih | `#285DE5` + putih |
| Nominal negatif | `#FF9EA8` | `#B4233D` |
| Nominal positif | `#74DDB4` | `#087A54` |

Spacing: 4 / 8 / 12 / 16 / 24 / 32px. Padding shell 16px; gap antarbagian 24px; baris transaksi minimal 72px dan boleh tumbuh mengikuti deskripsi. Body/input 16px, metadata 12–13px, judul 24px, angka utama 30–32px. Nominal panjang boleh turun ke baris sendiri; tidak di-ellipsis.

## 4. Pilihan CSS/library dan CDN

**Keputusan: Bootstrap 5.3.8 CSS + CSS aplikasi yang ditulis ulang + Bootstrap Icons 1.13.2.** Preact, HTM, dan Flatpickr existing tetap digunakan.

Modernisasi ditentukan oleh desain dan struktur komponen. Bootstrap menyediakan fondasi form, tombol, spacing, dan spinner; tampilan akhir mengikuti token v2.

| Bagian | Pilihan | Cara pemakaian |
| --- | --- | --- |
| Fondasi CSS | Bootstrap **5.3.8** via jsDelivr | Satu stylesheet sebelum CSS aplikasi; pin versi dan SRI |
| Ikon | Bootstrap Icons **1.13.2** via jsDelivr | CSS icon font, tanpa script pemindaian DOM |
| Tema dan komposisi | CSS custom di `Index.html` | Token semantik dipetakan ke variabel Bootstrap dan komponen aplikasi |
| Render/state | Preact **10.23.1** + HTM **3.1.1** existing | Import map HTTPS existing; tidak migrasi framework |
| Bulan/tahun | Flatpickr **4.6.13** + monthSelect existing | Reuse lifecycle dan callback; stylenya mengikuti token tema |
| Overlay/editor/konfirmasi | State Preact dan markup existing yang dirapikan | Tidak memasang Bootstrap JS untuk mengelola node yang sama dengan Preact |
| Tipografi | System font | Tidak memerlukan request font eksternal |

CDN yang telah diperiksa mengembalikan HTTP 200 saat penyusunan rencana:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css"
  integrity="sha384-sRIl4kxILFvY47J16cr9ZwB07vP4J8+LH7qKQnuqkuIAvNWLzeN8tE5YBujZqJLB"
  crossorigin="anonymous"
>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/font/bootstrap-icons.min.css"
>
```

Bootstrap Icons dimuat lewat font CSS, bukan sprite SVG lintas origin. Jika ikon gagal dimuat, label aksi/nav tetap menjelaskan fungsi. CDN belum diuji dalam deployment Apps Script nyata.

Pertimbangan alternatif: mengganti CSS framework belum diperlukan karena masalah sekarang berasal dari struktur layout dan override. Hindari menumpuk framework kedua, runtime Tailwind, atau kit komponen React baru di atas Preact.

Apps Script HTML Service memakai iframe dan mewajibkan HTTPS untuk script serta stylesheet eksternal. Semua URL di atas HTTPS, tanpa build npm/Sass untuk menyajikan UI. Dokumentasi resmi: [Bootstrap CDN](https://getbootstrap.com/docs/5.3/getting-started/introduction/), [color modes](https://getbootstrap.com/docs/5.3/customize/color-modes/), [Bootstrap Icons CDN](https://github.com/twbs/icons#cdn), [Apps Script restrictions](https://developers.google.com/apps-script/guides/html/restrictions).

## 5. Shell dan navigasi

- Header tingkat pertama: nama singkat **EV Fam** kiri, switch tema kanan. Tidak menggabungkan nama aplikasi dan nama halaman menjadi satu teks terpotong.
- Tingkat kedua: satu judul halaman. Pada halaman baca, toolbar bulan dan refresh berada pada baris berikutnya.
- Toolbar periode: ikon kalender + label bulan/tahun + chevron, tombol refresh ikon di kanan. Satu kontrol refresh; spinner menggantikan ikon saat request.
- Nav bawah empat item: **Transaksi / Utang / Tag / Tambah**. Ikon dan label, Tambah beraksen; tanpa FAB terpisah. Tinggi sekitar 68px ditambah safe-area.
- Nav, header, overlay, dan isi mengikuti shell yang sama maksimal 390px. Tidak ada tata letak desktop terpisah.
- Header boleh sticky; isi mengalir normal. Sisakan padding bawah untuk nav. Composer tidak lagi fixed menimpa nav.
- Detail sumber di disclosure “Info data”: nama sheet aktual, versi, waktu snapshot lengkap, Loaded/Showing. Tetap dapat diakses tanpa mendominasi layar.
- Judul halaman, CTA utama, dan status pemuatan masing-masing hanya punya satu lokasi.

## 6. Rancangan per layar

### 6.1 Transaksi

Urutan dari atas: header → judul → periode → ringkasan bulanan → filter/rincian kategori → jumlah hasil → daftar → info data.

Ringkasan utama memakai label **Pengeluaran bulan ini** atau **Pengeluaran [bulan pilihan]**, dengan nilai `abs(sum(Amount < 0))`. Ini penyajian ulang data pengeluaran existing, bukan saldo rekening. Jumlah transaksi menjadi metadata kecil. Ringkasan selalu seluruh bulan dan tidak berubah mengikuti filter.

- Satu ringkasan dengan latar surface dan aksen biru lembut; tanpa dua tombol di dalam hero.
- Filter kategori tetap All + kategori unik. Tampilan dapat berupa tombol filter yang membuka pilihan, memakai state `category` existing.
- Rincian kategori berupa disclosure dengan baris nama + nominal. Seluruh kategori tetap tersedia; tidak memerlukan grafik atau progress dengan target rekaan.
- Jumlah hasil ringkas: “4 dari 20 transaksi”, di atas daftar.
- Daftar memakai **reverse-array order existing**, tanpa sort atau pengelompokan tanggal yang mengubah urutan.
- Setiap item: deskripsi multiline, nominal bertanda, kemudian tanggal dan kategori. Semua empat field selalu terbaca; hashtag tetap bagian deskripsi.
- Tidak ada navigasi detail transaksi tersimpan, edit, atau delete baru. Daftar menggantikan presentasi tabel; fitur membaca data tetap sama.

Wireframe isi pada 320px:

```text
EV Fam                       [tema]
Transaksi
[kalender  Nov 2026       v] [↻]

Pengeluaran November
Rp 4.250.000
20 transaksi

[Kategori: Semua          v]
Rincian kategori                  v

20 dari 20 transaksi
belanja pio n buah
titip oma #utangistri    −Rp250.000
03 Jan · -Belanja Serumah
──────────────────────────────────
telor #utangistri        −Rp30.000
04 Jan · -Belanja Serumah

[Transaksi] [Utang] [Tag] [Tambah]
```

Wireframe menunjukkan struktur; contoh data dan periode harus konsisten pada preview final. Pada baris yang sempit, nominal turun ke baris sendiri dengan alignment yang tetap jelas.

### 6.2 Utang

- Header/periode sama dengan Transaksi; konteks bulan selalu terlihat sebelum melakukan pembayaran.
- Dua kartu **vertikal**, Istri kemudian Suami, agar nominal dan aksi tetap lapang pada 320px.
- Isi kartu: nama, hashtag kecil, saldo bertanda ukuran 26–28px, status “Belum lunas” / “Lunas” / “Saldo positif”, dan tombol ikon + teks **Lunasi**.
- Title tombol tetap **Lunasi Utang Istri** atau **Lunasi Utang Suami**. Saldo nol/positif tidak menghasilkan row pembayaran baru.
- Filter tiga segmen **Semua / Istri / Suami**, lalu daftar transaksi dengan pola item yang sama seperti Transaksi. Filter tidak mengubah saldo pada kedua kartu.
- Tidak menggabungkan saldo istri dan suami menjadi angka net baru.

Konfirmasi pelunasan menjadi sheet di dalam aplikasi dengan komposisi yang lebih jelas:

1. Klik Lunasi → ambil saldo terbaru; spinner kecil pada tombol dan cegah tap berulang.
2. Tampilkan tag, nominal, bulan/tahun, dan sheet tujuan aktual. Contoh: “Lunasi #utangistri sebesar Rp350.000?” lalu “Dicatat ke Cashbot Oct 2026. Tanggal pembayaran hari ini.”
3. Aksi **Batal** dan **Ya, catat pelunasan**. Tutup/batal tidak menulis data.
4. Kirim bulan/tag/nominal yang dikonfirmasi. Server tetap menghitung ulang di dalam lock, menolak konflik, lalu append satu row positif.
5. Berhasil: feedback inline, refresh bulan aktif, dan saldo terbaru tampil. Konflik/gagal: pesan tetap terlihat dengan opsi muat ulang; tidak retry penulisan otomatis.

Perubahan dari `window.confirm` ke sheet adalah perubahan presentasi. Validasi, nominal penyeimbang, description bulan Indonesia + tahun, tanggal aktual timezone script, dan tujuan sheet bulan pilihan tetap mengikuti `PLAN.md` bagian 9.

### 6.3 Tag

- Judul **Tag**, toolbar periode, lalu pemilih **Semua hashtag** atau tag aktif.
- Saat tag tertentu dipilih, tampil ringkasan pengeluaran negatif untuk tag tersebut. Saat Semua dipilih, tidak membuat agregat lintas tag yang dapat menghitung transaksi dua kali.
- Daftar memakai komponen item transaksi yang sama; seluruh hashtag dinamis tetap bisa dipilih.
- Pertahankan ekstraksi tag, substring matching case-insensitive, serta perhitungan negatif existing.

### 6.4 Tambah pengeluaran

Ganti halaman chat kosong dengan alur formulir yang jelas: **Tulis → Preview → Simpan**.

- Judul **Tambah pengeluaran**, petunjuk satu kalimat, textarea multiline dalam aliran halaman. Contoh format pendek muncul di bawah input.
- Tombol utama berlabel **Preview transaksi**, menggantikan ikon pesawat tanpa label.
- Saran hashtag tetap muncul dekat input; pemilihan mempertahankan caret/fokus dan aturan parser existing.
- Kontrol preset menjadi tombol **Preset tersimpan** dengan jumlah preset dan aksi **Simpan sebagai preset** dari teks saat ini.
- Pemilih preset berupa sheet berisi nama + cuplikan teks, tombol Pakai, serta Edit pada setiap item. Membuka sheet tidak menerapkan preset otomatis.
- Tambah/edit memakai form nama dan template multiline yang sama. Jika storage gagal, form tetap terbuka; teks tidak hilang.
- Memakai preset mengonfirmasi jika input/draft berbeda akan tertimpa, lalu mereset preview lama. Edit preset tidak diam-diam mengubah draft.
- Preview menjadi daftar draft yang menampilkan nominal, tanggal, kategori, dan tag utang. Klik item membuka editor existing yang diberi style sheet.
- Editor mempertahankan Amount, Date, Description, pilihan kategori, pilihan utang, Reset, Save, dan close/backdrop. Keterangan singkat: tanggal submit biasa tetap mengikuti waktu server; perubahan Date hanya preview sesuai batas existing.
- CTA **Simpan N transaksi** muncul setelah preview, dalam aliran halaman; disabled saat pending. Input dan draft tetap ada saat gagal.
- Setelah berhasil, tampil panel hasil: jumlah row, sheet tujuan, ringkasan respons server, dan **Lihat transaksi**. Riwayat pesan sesi existing bisa ditampilkan di disclosure “Aktivitas sesi”; isi tetap text, tanpa HTML dari server.
- Textarea, preview, CTA, dan editor tidak boleh tertutup nav atau keyboard. Tidak ada dua composer/bar fixed yang saling bertumpuk.

## 7. State, tema, dan cache

| Kondisi | Presentasi v2 |
| --- | --- |
| Cache bulan tersedia, fetch berjalan | Daftar/ringkasan langsung terlihat, spinner kecil di refresh, “Memperbarui…” |
| Belum ada cache | Placeholder ringkas di area isi; nav dan pemilih bulan tetap dapat dipakai |
| Fetch berhasil | Ganti snapshot bulan tersebut, tampil “Diperbarui HH.mm” |
| Fetch gagal, cache tersedia | Data lama tetap tampil; banner “Gagal memperbarui. Menampilkan data tersimpan.” + Coba lagi |
| Fetch gagal tanpa cache | Pesan error dan Coba lagi di area isi; tidak menampilkan angka nol sebagai hasil sukses |
| Bulan sukses tanpa transaksi | Empty state dengan bulan dan CTA Tambah; tanpa tabel header kosong |
| Filter tanpa hasil | “Tidak ada transaksi untuk filter ini” + Hapus filter; berbeda dari bulan kosong |
| Submit/pelunasan pending | Spinner pada aksi terkait, cegah submit berulang; bukan overlay loading full-screen |
| Storage tidak tersedia | Tema tetap bisa diganti untuk sesi; fetch tetap berjalan; kegagalan menyimpan preset jelas dan draft dipertahankan |

- Tema dibaca sebelum render visual pertama untuk menghindari flash; berlaku pada kalender, dropdown, input, daftar, overlay, dan feedback.
- Key cache/preferensi/preset existing dipertahankan agar redesign tidak menghapus data lokal.
- Snapshot harus cocok bulan dan nama sheet, dengan rows/nominal yang valid. Jangan menampilkan cache bulan lain.
- Abaikan respons request lama saat pindah bulan serta setelah penulisan. Invalidasi cache bulan yang benar-benar ditulis, lalu refresh bulan aktif.
- Setelah submit biasa, ikuti sheet tujuan dari respons server; jangan menganggap bulan filter sebagai bulan submit.
- Tidak ada TTL, polling, service worker, atau sinkronisasi lintas perangkat baru.

## 8. Pendekatan implementasi minimum

1. **Bereskan fondasi CSS dalam `Index.html`.** Bootstrap CDN dahulu; satukan style aplikasi dalam satu blok terurut: token → shell → komponen → state. Hapus selector/layout lama yang diganti. Gunakan class khusus seperti `.ev-toast` dan `.ev-overlay` agar tidak mewarisi perilaku tersembunyi `.toast`/`.modal-backdrop` Bootstrap.
2. **Terapkan shell dan tema.** Header dua tingkat, toolbar periode, empat item nav, safe-area, ikon seragam, dan aturan lebar semua permukaan. Pertahankan node month picker selama perpindahan halaman atau kelola lifecycle dengan benar bila dipindahkan.
3. **Bangun satu renderer item transaksi kecil.** Dipakai Transaksi, Utang, dan Tag dengan data/filter existing. Bukan paket komponen atau framework baru. Draft boleh punya varian kecil untuk klik editor.
4. **Terapkan hierarki data.** Ringkasan pengeluaran, rincian kategori, daftar, empty/error/cache states, metadata disclosure; hilangkan hero dan CTA duplikat.
5. **Tata ulang form dan sheet.** Preset, input, preview/editor, hasil submit, serta konfirmasi pelunasan. Reuse handler/parser/state existing; perubahan handler dibatasi pada pengelolaan sheet dan kegagalan penyimpanan yang diperlukan flow.
6. **Review kontinuitas data.** Cek invalidasi cache setelah submit/pelunasan, request terlambat, serta preset gagal simpan. Perbaiki cacat flow bila ditemukan; jangan mengubah kontrak/backend bisnis untuk kebutuhan styling.
7. **Validasi mock lalu dokumentasikan.** Perbarui README setelah implementasi v2. Catat keterbatasan verifikasi Apps Script live secara terpisah dari hasil browser mock.

File utama yang direncanakan berubah: `Index.html`, lalu `README.md`. `PLAN.md` tetap menjadi baseline fitur. Endpoint di `expense_api.js`, parser server, konfigurasi, dan integrasi Telegram tetap menjadi kontrak bisnis existing.

Setiap selesai mengubah file, restart preview server segera sesuai instruksi pengguna. Gunakan repo/state yang sudah ada; tidak perlu framework, folder komponen, build pipeline, atau dependency npm baru.

## 9. Kriteria selesai saat implementasi

- [ ] Pada 320px: header tidak terpotong, nominal panjang terbaca, transaksi tidak membutuhkan scroll horizontal, dan nav/keyboard tidak menutup form/aksi.
- [x] Pada layar lebar, shell terlihat terpusat dan batas lebar 390px melalui Chrome lokal.
- [x] Judul/Refresh/FAB duplikat serta metadata teknis di nav dihilangkan. Empty state memakai pesan dan CTA tanpa tabel kosong.
- [x] Dark/Light dan switch tersimpan digunakan; styling mencakup form, daftar, nav, kalender, dan sheet.
- [x] Navigasi Transaksi/Utang/Tag/Tambah, transaksi sample, utang, filter dasar, preview, preset reload/pakai, dan konfirmasi pelunasan diuji di mock Chrome.
- [ ] Cache cepat/fetch gagal/request lambat, semua kategori, autocomplete, edit preview, submit response, preset overwrite/error storage, serta rotasi bulan cepat belum diuji ulang pada UI v2.
- [x] Pelunasan bulan Januari menampilkan sheet dan nominal benar, lalu membuat satu row mock bertanggal aktual dan menyeimbangkan saldo menjadi nol.
- [x] `bun scripts/test-settle-debt.mjs` lulus: saldo penyeimbang, bulan lampau, validasi, konflik, request ulang, lock gagal, dan sheet hilang.
- [x] Screenshot UI dibandingkan dengan temuan bagian 2; struktur lebar, duplikasi kontrol, dan tabel horizontal telah diganti.
- [x] Browser embedded tidak tersedia; Chrome lokal digunakan. Deployment Apps Script nyata dan viewport 320px tetap perlu diperiksa.

## 10. Batas desain v2

Tidak menambah rekening/wallet, grafik, budget, login, pencarian transaksi, transfer bank, ekspor, pengeditan transaksi tersimpan, persistensi tanggal bebas, atau fitur hapus preset. Tidak ada proyek suara/screen reader terpisah atau atribut dekoratif berlebihan. Kontrol native, fokus yang terlihat, label yang jelas, dan validasi uang tetap dijaga.

Implementasi mengikuti rencana ledger v2. Aturan nominal, reverse-array order, substring hashtag, saldo per tag, kategori server, tujuan sheet, serta pencegahan kehilangan data tetap mengikuti baseline `PLAN.md`. E2E penulisan utang memakai mock; belum ada data produksi yang disentuh.
