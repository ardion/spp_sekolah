# Dokumentasi Sistem AmanahSPP

Sistem pencatatan SPP Pesantren Al-Amanah: panel Tata Usaha (admin) dan portal cek SPP untuk wali santri.
Dokumen ini menjelaskan cara kerja seluruh sistem: komponen, database Google Sheet, aturan tagihan,
alur tiap fitur, API, keamanan, dan perawatan.

Daftar isi:
1. [Gambaran umum](#1-gambaran-umum)
2. [Komponen & lokasi](#2-komponen--lokasi)
3. [Database Google Sheet](#3-database-google-sheet)
4. [Mesin tagihan (generate otomatis)](#4-mesin-tagihan-generate-otomatis)
5. [Status SPP](#5-status-spp)
6. [Alur fitur](#6-alur-fitur)
7. [Laporan bulanan](#7-laporan-bulanan)
8. [API](#8-api)
9. [Keamanan](#9-keamanan)
10. [Struktur kode](#10-struktur-kode)
11. [Operasional & perawatan](#11-operasional--perawatan)
12. [Batasan](#12-batasan)

---

## 1. Gambaran umum

```
Browser (admin / wali)
   │  HTML + JS statis (folder web/, di-hosting Vercel)
   │  fetch POST JSON
   ▼
Google Apps Script Web App  (/exec)
   │  Router → Controller → Service → Billing/Ledger → Repository
   ▼
Google Sheet  (7 tab = 7 tabel)
```

- **Frontend** tidak menyimpan data. Semua data dibaca dan ditulis lewat API.
- **Backend** berjalan di server Google atas nama pemilik script ("Execute as: Me").
- **Database** adalah satu Google Sheet. Isinya bisa dilihat dan diedit langsung, dengan aturan di [bagian 3](#3-database-google-sheet).

Pengguna:

| Pengguna | Akses | Bisa apa |
|---|---|---|
| Petugas TU | `/#/login` + password admin | Kelola santri, catat bayar, kuitansi, laporan |
| Wali santri | `/portal` (tanpa login) | Cek status & riwayat SPP berdasarkan NIS, unduh kuitansi, hubungi TU via WhatsApp |

## 2. Komponen & lokasi

| Komponen | Lokasi |
|---|---|
| Kode backend | `apps-script/*.gs` → di-upload ke project Apps Script dengan `clasp push` |
| ID project Apps Script | `.clasp.json` (tidak ikut ke Git) |
| URL API `/exec` | `web/assets/js/config.js` |
| Frontend | `web/` (Vercel: Root Directory = `web`) |
| Password admin | Apps Script → Project Settings → Script Properties → `ADMIN_PASSWORD` |
| Sesi login | CacheService Apps Script (hilang sendiri setelah 6 jam) |
| Tes & preview lokal | `dev/` |

## 3. Database Google Sheet

Ketujuh tab dan header-nya dibuat oleh fungsi `setup()`. Setiap sel header punya **note** penjelasan
(arahkan kursor ke sel header). Teks note ada di `apps-script/SheetNotes.gs`.

Kolom NIS dan bulan diformat sebagai teks agar Google Sheets tidak mengubahnya menjadi angka atau tanggal.
Format bulan selalu `YYYY-MM`, misalnya `2026-12`.

### 3.1 Santri — data induk (1 baris = 1 santri)

| Kolom | Isi | Diisi oleh |
|---|---|---|
| NIS | Nomor Induk Santri, 3–30 huruf/angka (contoh `20260118`). Kunci yang dipakai semua tab lain. | Form Tambah Santri. Tidak bisa diubah lewat aplikasi. |
| Nama | Nama lengkap | Form |
| Unit | Program/kelas, sesuai tab Unit | Form |
| Tarif | SPP per bulan (angka). **Angka inilah yang ditagih.** | Form |
| Status | `Aktif` / `Non-Aktif` | Otomatis (tombol Non-aktifkan / Aktifkan) |
| Mulai Tagih | Bulan pertama ditagih = bulan santri ditambahkan | Otomatis |
| Asrama/Kelas | Info tambahan, tampil di portal | Form |
| WA Wali | No. WhatsApp wali (hanya angka). Tidak pernah dikirim ke portal publik. | Form |
| Dibuat | Waktu input | Otomatis |

### 3.2 StatusLog — riwayat aktif / non-aktif

| Kolom | Isi |
|---|---|
| NIS | Santri |
| Berlaku Mulai | Bulan perubahan berlaku (`YYYY-MM`) |
| Status | `Aktif` / `Non-Aktif` |
| Waktu | Kapan perubahan dibuat |

Saat santri ditambahkan, dibuat entri `Aktif` mulai bulan itu. Tab ini menentukan bulan mana yang ditagih
(lihat [4.2](#42-bulan-mana-yang-ditagih)). Diisi otomatis. **Jangan diedit atau dihapus.**

### 3.3 Pembayaran — 1 baris = 1 kuitansi

| Kolom | Isi |
|---|---|
| No Kuitansi | `KW-YYYY-NNNN`, nomor urut per tahun (dari tahun tanggal bayar) |
| Tanggal Bayar | Tanggal uang diterima (tidak boleh di masa depan) |
| NIS | Pembayar |
| Periode | Teks bulan yang dibayar, misalnya `Nov 2026 – Jan 2027 (3 Bulan)` |
| Total Tagihan | Jumlah sisa tagihan bulan-bulan yang dipilih |
| Nominal Dibayar | Uang yang diterima (≤ Total Tagihan). Lebih kecil = dicicil. |
| Metode | `Transfer Bank` / `Tunai di TU` / `QRIS` |
| Catatan | Keterangan bebas (maks. 300 karakter) |
| Petugas | Nama yang diisi saat login |
| Dicatat Pada | Waktu input |

### 3.4 Alokasi — rincian uang per bulan

| Kolom | Isi |
|---|---|
| No Kuitansi | Kuitansi asal uang |
| NIS | Santri |
| Bulan | Bulan yang dibayar (`YYYY-MM`) |
| Tagihan | Tagihan bulan itu saat dibayar (tarif saat itu dikunci di sini) |
| Dibayar | Bagian uang yang masuk ke bulan itu |

Satu kuitansi untuk 3 bulan menjadi 3 baris Alokasi. Bulan yang dipilih tetapi tidak kebagian uang
(karena dicicil) tetap dicatat dengan `Dibayar = 0` agar periode kuitansi utuh.
**Status lunas, dicicil, dan tunggak dihitung dari tab ini.**

### 3.5 Unit, Tarif, Pengaturan — data master

| Tab | Kolom | Fungsi |
|---|---|---|
| Unit | Nama Unit | Pilihan dropdown unit di form santri. Isi awal: Tahfidz Putra A, Tahfidz Putri B, Bahasa Arab Intensif, Kitab Kuning Reguler. |
| Tarif | Label, Nominal | Pilihan dropdown SPP di form santri. Isi awal: Tahfidz 350.000, Intensif 275.000, Reguler 250.000, Subsidi 150.000. **Mengubah angka di sini tidak mengubah tarif santri yang sudah ada.** |
| Pengaturan | Kunci, Nilai | `nama_lembaga`, `nama_aplikasi`, `wa_tu` (No. WA TU untuk tombol "Hubungi TU" di portal), `info_pembayaran` (teks instruksi bayar di portal) |

### 3.6 Aturan mengedit Sheet langsung

| Aman diedit langsung | Jangan diedit langsung |
|---|---|
| Nama, Asrama/Kelas, WA Wali | NIS (memutus hubungan ke Pembayaran/Alokasi) |
| Kolom Nilai di Pengaturan | Nama tab, urutan kolom, baris header |
| Menambah baris di Unit/Tarif | Menghapus baris Pembayaran/Alokasi (merusak saldo & nomor kuitansi) |
| Tarif santri (dengan memahami [4.3](#43-nominal-tagihan-per-bulan)) | StatusLog dan kolom Status (pakai tombol di aplikasi) |

Tab `Sheet1` bawaan Google tidak dipakai dan aman dihapus.

## 4. Mesin tagihan (generate otomatis)

### 4.1 Prinsip

**Tagihan tidak disimpan di Sheet.** Setiap request API membaca seluruh Sheet, lalu menghitung tagihan
semua santri dari nol (`Ledger.load` → `Billing.account`).

Konsekuensinya:
- Ganti bulan → tagihan bulan baru muncul sendiri. Tidak ada tombol "generate", trigger, atau cron.
- Petugas tidak perlu mengisi tagihan apa pun. Sheet hanya bertambah ketika ada santri baru atau uang masuk.
- Tidak ada tagihan dobel atau terlewat, meskipun aplikasi lama tidak dibuka.

"Hari ini" diambil dari jam server Google dengan zona waktu `Asia/Jakarta` (`appsscript.json`).

### 4.2 Bulan mana yang ditagih

```
untuk setiap bulan m dari "Mulai Tagih" sampai bulan sekarang:
    ambil entri StatusLog santri ini dengan Berlaku Mulai ≤ m, pilih yang paling baru dibuat
    jika statusnya Aktif → bulan m ditagih
```

Kode: `Billing.account` (`Billing.gs`) dan `Ledger.isBilled` (`Ledger.gs`).

Efek tombol status:

| Aksi | Entri StatusLog | Efek |
|---|---|---|
| Tambah santri | `Aktif`, berlaku bulan ini | Ditagih mulai bulan ini |
| Non-aktifkan | `Non-Aktif`, berlaku **bulan depan** | Bulan ini tetap ditagih; bulan depan dan seterusnya tidak |
| Aktifkan kembali | `Aktif`, berlaku **bulan ini** | Ditagih lagi mulai bulan ini; bulan-bulan saat non-aktif tetap tidak ditagih |

Tunggakan dari sebelum santri non-aktif **tetap ada** dan masih bisa dilunasi.

### 4.3 Nominal tagihan per bulan

```
tagihan(bulan) = kolom "Tagihan" di Alokasi, jika bulan itu sudah pernah dibayar (walau sebagian)
               = kolom "Tarif" santri saat ini, jika belum pernah dibayar sama sekali
dibayar(bulan) = jumlah kolom "Dibayar" di Alokasi untuk NIS + bulan itu
sisa(bulan)    = tagihan − dibayar
```

Kode: `Ledger.due` dan `Ledger.paid` (`Ledger.gs`).

Setiap santri punya tarif sendiri. Kalau tarif santri diubah:
- Bulan yang sudah ada pembayarannya (termasuk yang baru dicicil) tetap memakai tarif lama.
- Bulan yang belum dibayar sama sekali, **termasuk tunggakan lama**, ikut memakai tarif baru.

### 4.4 Contoh perhitungan

Santri tarif 275.000, Mulai Tagih `2026-10`, selalu aktif. Dihitung pada 17 Desember 2026:

| Bulan | Tagihan | Dibayar (Alokasi) | Sisa |
|---|---|---|---|
| 2026-10 | 275.000 | 275.000 | 0 |
| 2026-11 | 275.000 | 0 | 275.000 |
| 2026-12 | 275.000 | 0 | 275.000 |

Hasil: **Tunggak 2 Bln, Rp 550.000**. Pada 1 Januari 2027 bulan `2027-01` otomatis ikut dihitung
dan hasilnya menjadi Tunggak 3 Bln, tanpa ada perubahan di Sheet.

## 5. Status SPP

Status santri dinilai untuk **bulan berjalan** (`Billing.status`). Aturan diperiksa berurutan dan yang
pertama cocok dipakai:

| # | Kondisi | Status (admin) | Status (portal wali) |
|---|---|---|---|
| 1 | Santri Non-Aktif | Non-Aktif (+ sisa tunggakan jika ada) | Non-Aktif |
| 2 | Ada sisa tagihan di bulan-bulan sebelumnya | Belum Bayar • Tunggak N bln | Tunggak N Bln |
| 3 | Bulan ini lunas, dibayar di muka pada bulan sebelumnya | Lunas (Di Muka) • Bln x/y | Lunas (Di Muka) |
| 4 | Bulan ini lunas lewat 1 kuitansi untuk beberapa bulan | Lunas (N Bln) | Lunas (N Bln) |
| 5 | Bulan ini lunas | Lunas | Lunas |
| 6 | Bulan ini dibayar sebagian | Dicicil • Sisa Rp … | Dicicil |
| 7 | Bulan ini belum dibayar, tanggal 1–10 | Jatuh Tempo | Jatuh Tempo |
| 8 | Bulan ini belum dibayar, lewat tanggal 10 | Belum Bayar • Tunggak 1 bln | Tunggak 1 Bln |

Tanggal jatuh tempo (10) diatur di `CONFIG.JATUH_TEMPO_TGL` (`Config.gs`).

## 6. Alur fitur

### 6.1 Login admin
1. Petugas mengisi **Nama Petugas** (bebas, dicatat di setiap kuitansi) dan **Password Admin**.
2. Password dicek terhadap Script Property `ADMIN_PASSWORD`. Semua petugas memakai satu password bersama.
3. Server membuat token acak yang berlaku 6 jam, disimpan di sessionStorage browser (hilang saat tab ditutup).
4. Setelah 10 kali gagal, login dikunci 15 menit untuk semua orang.

### 6.2 Daftar santri (`#/santri`)
- KPI: santri aktif, jumlah program, % lunas bulan ini, jumlah belum bayar + total tunggakan, pemasukan bulan ini vs target.
- Tab filter: Semua / Lunas / Dicicil / Jatuh Tempo / Belum Bayar / Non-Aktif, ditambah pencarian nama/NIS dan filter unit.
- Tombol per baris: **Catat Bayar** (atau **Lunasi Sisa** untuk yang dicicil) dan menu ⋮ berisi Edit dan Non-aktifkan / Aktifkan.

### 6.3 Tambah / edit santri
- Validasi: NIS 3–30 huruf/angka dan unik; nama, unit, dan tarif wajib.
- Tambah: santri berstatus Aktif dengan Mulai Tagih = bulan ini, plus satu entri StatusLog.
- Edit: mengubah Nama, Unit, Tarif, Asrama, dan WA. NIS terkunci.

### 6.4 Catat pembayaran (`#/bayar/:nis`)
1. Pilih santri. Semua tunggakan dan tagihan bulan ini otomatis tercentang.
2. Opsional: **bayar di muka** 0–6 bulan ke depan (bulan setelah bulan ini yang belum lunas). Santri non-aktif tidak bisa bayar di muka.
3. **Nominal** otomatis = total tagihan. Bisa diturunkan untuk mencicil, tetapi tidak bisa melebihi total.
4. Pilih metode, tanggal (tidak boleh di masa depan), dan catatan.
5. Simpan. Server membuat nomor kuitansi berikutnya, satu baris Pembayaran, dan satu baris Alokasi per bulan.

**Alokasi uang**: bulan-bulan dipilih diurutkan dari yang **paling lama**, lalu uang diisikan berurutan
sampai habis. Contoh: tunggakan Nov + Des (masing-masing 275.000) dibayar 400.000 →
Nov 275.000 (lunas), Des 125.000 (dicicil, sisa 150.000).

Penyimpanan memakai kunci (LockService) agar dua petugas yang menyimpan bersamaan tidak mendapat nomor kuitansi yang sama.

### 6.5 Kuitansi (`#/kuitansi/:no`)
- Menampilkan rincian per bulan, total, terbilang, metode, dan petugas.
- **Kirim via WhatsApp**: membuka WhatsApp ke nomor wali dengan teks kuitansi.
- **Unduh**: dialog cetak browser (bisa disimpan sebagai PDF).

### 6.6 Portal wali (`/portal?nis=…`)
- Tanpa login. Masukkan NIS → biodata singkat, kartu status bulan ini, dan riwayat.
- Riwayat: bulan yang belum dibayar di atas, lalu kuitansi dari terbaru ke terlama.
- Kuitansi hanya bisa dibuka jika NIS cocok dengan pemiliknya.
- Tombol konfirmasi / hubungi TU membuka WhatsApp ke `wa_tu` (tab Pengaturan).
- Data yang **tidak** tampil di portal: nomor WA wali.

## 7. Laporan bulanan

`#/laporan/:ym`, bisa memilih semua bulan sejak data paling awal (Mulai Tagih/transaksi terlama, minimal 12 bulan), dikelompokkan per tahun.

| Angka | Rumus |
|---|---|
| Santri ditagih | Santri yang aktif di bulan itu (StatusLog) |
| Target | Jumlah tagihan bulan itu dari semua santri yang ditagih |
| Lunas | Santri yang total Dibayar bulan itu ≥ tagihan |
| Rasio lunas | Lunas ÷ ditagih, dibandingkan dengan bulan sebelumnya |
| Total masuk | Jumlah `Nominal Dibayar` kuitansi yang **tanggal bayarnya** di bulan itu, termasuk pembayaran tunggakan dan bayar di muka |
| Per metode | Total masuk dikelompokkan per metode |
| Per program | Ditagih, lunas, dan uang masuk per unit |
| Tren | Total masuk 6 bulan terakhir |

"Lunas" dihitung **per bulan tagihan**, sedangkan "Total masuk" dihitung **per tanggal uang diterima**.
Karena itu keduanya bisa berbeda.

## 8. API

Satu endpoint: `POST <URL /exec>` dengan body `text/plain` berisi JSON (agar tidak memicu preflight CORS).

```json
// request
{ "action": "pembayaran.create", "token": "<dari auth.login>", "data": { ... } }
// sukses
{ "ok": true, "data": { ... } }
// gagal
{ "ok": false, "error": { "code": "VALIDATION", "message": "Pesan untuk pengguna" } }
```

| Action | Login | Fungsi |
|---|---|---|
| `app.bootstrap` | – | Nama lembaga, tanggal hari ini, bulan berjalan |
| `auth.login` / `auth.logout` | – | Masuk / keluar |
| `portal.cek` | – | Status & riwayat SPP per NIS |
| `portal.kuitansi` | – | Kuitansi milik NIS tertentu |
| `santri.list` | ✔ | Daftar santri + KPI |
| `santri.create` / `santri.update` | ✔ | Tambah / ubah santri |
| `santri.setStatus` | ✔ | Aktif / non-aktif |
| `pembayaran.form` | ✔ | Data form catat bayar |
| `pembayaran.create` | ✔ | Simpan pembayaran |
| `kuitansi.get` | ✔ | Kuitansi berdasarkan nomor |
| `laporan.bulanan` | ✔ | Laporan bulanan |

Kode error: `VALIDATION`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `RATE_LIMITED`, `BUSY`, `SETUP`, `INTERNAL`.
Error tak terduga selalu dikembalikan sebagai `INTERNAL` dengan pesan umum; detailnya hanya tercatat di
Apps Script → Executions.

## 9. Keamanan

- **Akses web app "Anyone"**: siapa pun yang tahu URL bisa memanggil API, tetapi semua action admin wajib token login.
- **Action yang tidak terdaftar ditolak**: fungsi `setup`, `isiDataContoh`, dan fungsi internal tidak bisa dipanggil lewat URL.
- **Password**: disimpan di Script Properties, tidak pernah di kode atau Sheet. Pembandingannya constant-time, dan login dikunci 15 menit setelah 10 kali gagal.
- **Injeksi formula**: teks dari pengguna yang diawali `= + - @` diberi awalan `'` sebelum ditulis ke Sheet.
- **XSS**: semua data dari server di-escape oleh template `html` di frontend.
- **Privasi portal**: nomor WA wali tidak dikirim ke portal. Kuitansi portal hanya terbuka jika NIS cocok.
- **Batas**: portal dirancang publik, jadi siapa pun yang tahu atau menebak NIS bisa melihat status SPP santri itu.

## 10. Struktur kode

### Backend (`apps-script/`)

| File | Lapisan | Isi |
|---|---|---|
| `Api.gs` | Router | `doPost`, daftar `ROUTES`, cek token, format respons |
| `Controllers.gs` | Controller | Ambil input request → panggil service; `Container.create()` merakit dependensi |
| `*Service.gs` | Use case | Santri, Payment, Receipt, Report, Portal, Auth |
| `Billing.gs` | Aturan bisnis | Hitung tagihan & status (fungsi murni, tanpa akses Sheet) |
| `Ledger.gs` | Read model | Snapshot semua data + indeks per NIS |
| `Repositories.gs` | Data | Satu-satunya file yang menyentuh `SpreadsheetApp` |
| `Presenters.gs` | Output | Bentuk data untuk frontend (menyaring data pribadi) |
| `Config.gs` | Konfigurasi | `CONFIG`, skema `SHEETS` |
| `SheetNotes.gs` | Dokumentasi | Teks note header Sheet |
| `Errors.gs`, `Utils.gs` | Pendukung | `AppError`; tanggal, format Rupiah, terbilang, lock |
| `Setup.gs` | Manual | `setup()`, `isiDataContoh()`; dijalankan dari editor, bukan lewat API |

Parameter yang bisa diubah di `Config.gs`:

| Kunci | Nilai | Arti |
|---|---|---|
| `JATUH_TEMPO_TGL` | 10 | Batas tanggal "Jatuh Tempo" |
| `MAKS_BAYAR_DI_MUKA` | 6 | Bulan maksimal bayar di muka |
| `METODE` | Transfer Bank, Tunai di TU, QRIS | Pilihan metode bayar |
| `SESI_DETIK` | 6 jam | Masa berlaku login |
| `LOGIN_MAKS_GAGAL` / `LOGIN_KUNCI_DETIK` | 10 / 15 menit | Batas percobaan login |
| `NIS_PATTERN` | 3–30 huruf/angka/titik/strip | Format NIS |

### Frontend (`web/assets/js/`)

| Folder | Isi |
|---|---|
| `core/` | `api.js` (klien API), `router.js` (hash router), `session.js`, `html.js` (template aman), `format.js`, `dom.js` |
| `services/` | Satu method per action API |
| `ui/` | Komponen bersama (badge, KPI card), layout, kartu kuitansi |
| `pages/<screen>/` | `*.page.js` = logika, `*.view.js` = tampilan, `*.model.js` = state form (pembayaran) |

Screen: `login`, `santri` (+ form modal), `pembayaran`, `kuitansi`, `laporan`, `portal` (+ kuitansi wali).

## 11. Operasional & perawatan

| Kebutuhan | Cara |
|---|---|
| Ganti password admin | Apps Script → ⚙️ Project Settings → Script Properties → edit `ADMIN_PASSWORD`. Sesi yang sedang aktif tetap berlaku sampai 6 jam. |
| Ubah nomor WA TU / nama lembaga | Edit kolom Nilai di tab Pengaturan |
| Tambah unit / pilihan tarif | Tambah baris di tab Unit / Tarif |
| Ubah kode backend | Edit `apps-script/*.gs` → `npx @google/clasp push` → `npx @google/clasp update-deployment <deploymentId>`. Lihat `deploymentId` dengan `npx @google/clasp list-deployments`. URL `/exec` tidak berubah. |
| Ubah teks note Sheet | Edit `SheetNotes.gs` → `clasp push` → jalankan `setup` di editor |
| Ubah frontend | Edit `web/` → push ke GitHub → Vercel deploy otomatis |
| Salah input pembayaran | Jangan hapus baris. Catat koreksi di kolom Catatan, atau hubungi pengembang untuk fitur pembatalan. |
| Backup | Google Sheet → File → Make a copy (atau Version history) |
| Lihat error server | Apps Script → Executions |
| Tes lokal | `node dev/test-logic.js`, `node dev/test-html.mjs` |
| Preview lokal (data tiruan) | `dev/build-preview.sh && node dev/serve.js` → `http://localhost:8765`, password `admin123` |
| Preview lokal (Sheet asli) | `node dev/serve.js live` → `http://localhost:8766` |

`setup()` aman dijalankan ulang: tidak menghapus data dan tidak mengganti password yang sudah ada.
`isiDataContoh()` hanya berjalan jika tab Santri kosong; selain itu ia menolak dengan pesan error.

## 12. Batasan

- **Kecepatan**: tiap aksi sekitar 2–8 detik (batasan Apps Script, ditambah setiap request membaca seluruh Sheet).
- **Skala**: nyaman untuk ratusan santri dan ribuan transaksi. Untuk puluhan ribu baris perlu cache atau arsip per tahun.
- **Konkurensi**: Apps Script melayani sekitar 30 eksekusi bersamaan. Penulisan diantrekan dengan lock (maks. 20 detik, lalu error `BUSY`).
- **Pembatalan kuitansi**: belum ada fitur void/refund.
- **Akun petugas**: satu password bersama; nama petugas tidak diverifikasi.
- **Tagihan non-SPP** (uang gedung, seragam, dll.): belum didukung.
