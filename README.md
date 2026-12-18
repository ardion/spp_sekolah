# AmanahSPP — Sistem SPP Pesantren (Vercel + Google Sheets + Apps Script)

Website admin TU + portal cek SPP wali santri.

Penjelasan lengkap cara kerja sistem (database Sheet, mesin tagihan, status, alur fitur, perawatan): **[docs/SISTEM.md](docs/SISTEM.md)**.

```
Browser ──fetch──▶ Apps Script API (apps-script/, doPost → JSON) ──▶ Google Sheet (database)
   ▲
web/ (HTML + ES modules statis, di-hosting di Vercel)
```

## Arsitektur

### Backend — `apps-script/` (berlapis, satu arah: atas memanggil bawah)

| File | Lapisan | Tugas |
|---|---|---|
| `Api.gs` | Router | Parse request, daftar endpoint (`ROUTES`), cek login, format respons & error |
| `Controllers.gs` | Controller + DI container | Ambil input request → panggil service. Tanpa logika bisnis |
| `SantriService.gs`, `PaymentService.gs`, `ReceiptService.gs`, `ReportService.gs`, `PortalService.gs`, `AuthService.gs` | Service (use case) | Alur aplikasi, validasi, lock saat menulis |
| `Billing.gs` | Domain | Aturan status SPP (pure function, mudah dites) |
| `Ledger.gs` | Read model | Snapshot data + indeks, dibaca sekali per request |
| `Repositories.gs` | Repository | Satu-satunya lapisan yang menyentuh `SpreadsheetApp`. Ganti database = ganti file ini |
| `Presenters.gs` | Presenter | Bentuk data untuk frontend (mis. data publik portal tanpa nomor WA wali) |
| `Config.gs`, `Errors.gs`, `Utils.gs` | Shared | Konstanta & skema sheet, `AppError`, helper tanggal/format/lock |
| `Setup.gs` | Admin | `setup()`, `isiDataContoh()` — hanya dari editor, tidak bisa dipanggil lewat API |

Kontrak API:

```
POST /exec   (Content-Type: text/plain)
{ "action": "santri.list", "token": "<dari auth.login>", "data": { ... } }

→ { "ok": true, "data": ... }
→ { "ok": false, "error": { "code": "VALIDATION" | "NOT_FOUND" | "UNAUTHORIZED" | ..., "message": "..." } }
```

Error bisnis (`AppError`) dikirim apa adanya; error lain dicatat di log Apps Script dan dikirim sebagai pesan umum (`INTERNAL`), tanpa detail internal.

### Frontend — `web/` (ES modules, tanpa build step)

```
web/
  index.html                 kerangka halaman
  vercel.json                rute /portal + header keamanan
  assets/css/app.css
  assets/js/
    config.js                URL API
    main.js                  composition root: rakit API → services → router → halaman
    core/  api.js            ApiClient + ApiError
           router.js         hash router (#/santri, #/bayar/:nis, ...), tombol Back berfungsi
           session.js        sesi login
           html.js           template html`` yang otomatis escape (anti-XSS)
           format.js, dom.js
    services/index.js        satu method = satu endpoint API
    ui/                      komponen bersama (badge, KPI card), layout, kartu kuitansi
    pages/                   satu folder per screen
      login/                 login.page.js, login.view.js
      santri/                santri.page.js, santri.view.js, santri-form.page.js, santri-form.view.js (modal)
      pembayaran/            pembayaran.page.js, pembayaran.view.js, pembayaran.model.js
      kuitansi/              kuitansi.page.js, kuitansi.view.js
      laporan/               laporan.page.js, laporan.view.js
      portal/                portal.page.js, portal-kuitansi.page.js, portal.view.js
```

Pola tiap screen:
- `*.view.js` — tampilan saja: fungsi yang menerima data dan mengembalikan HTML. Ubah desain di sini.
- `*.page.js` — logika: ambil data lewat `services`, pasang event, aksi tombol, navigasi.
- `*.model.js` — state form yang rumit (hanya Catat Pembayaran), tanpa DOM.

Halaman tidak memanggil `fetch` langsung; selalu lewat `services`. Hasil fetch yang datang setelah pengguna pindah halaman diabaikan (`ctx.alive()`).

URL:
- Panel admin TU: `https://<domain>/` → `#/santri`, `#/bayar/<nis>`, `#/kuitansi/<no>`, `#/laporan/<yyyy-mm>`
- Portal wali santri: `https://<domain>/portal`, link langsung per santri: `/portal?nis=20260118`

## Cara pasang

### 1. Backend: Google Sheet + Apps Script

1. Buat Google Sheet baru, misal **"AmanahSPP Database"**.
2. Di Sheet: **Extensions → Apps Script**. Hapus file `Code.gs` bawaan.
3. Salin semua file `apps-script/*.gs` (klik **+ → Script**, beri nama sama tanpa `.gs`, tempel isinya).
   Atau pakai [clasp](https://github.com/google/clasp): buat file `.clasp.json` berisi
   `{"scriptId": "<ID dari Project Settings>", "rootDir": "apps-script"}`, lalu `npx @google/clasp login` dan `npx @google/clasp push` (mengunggah semua file sekaligus, termasuk manifest).
4. **Project Settings (ikon gear) → centang "Show appsscript.json"**, lalu ganti isinya dengan `apps-script/appsscript.json`.
5. Pilih fungsi **`setup`** (file `Setup.gs`) → **Run** → izinkan akses (Authorize).
   - Sheet `Santri, StatusLog, Pembayaran, Alokasi, Unit, Tarif, Pengaturan` otomatis dibuat.
   - Password admin awal tercetak di **Execution log**.
6. (Opsional) Run **`isiDataContoh`**: 10 santri contoh. Hanya jalan jika sheet Santri kosong.
7. **Deploy → New deployment → Web app**: Execute as **Me**, Who has access **Anyone**. Salin URL `.../exec`.

Setelah mengubah kode backend: **Deploy → Manage deployments → Edit → Version: New version → Deploy** (URL tetap).

### 2. Frontend: Vercel

1. Isi `web/assets/js/config.js` dengan URL `/exec` tadi.
2. Push repo ke GitHub, lalu di Vercel: **Import** repo → **Root Directory = `web`**, Framework = Other, tanpa build command.

URL `/exec` terlihat di `config.js`, itu wajar. Yang melindungi data:
- Hanya action di `ROUTES` (`Api.gs`) yang bisa dipanggil; `setup` dan fungsi internal ditolak.
- Semua action admin wajib token dari login (berlaku 6 jam, disimpan di CacheService).
- Password admin hanya ada di Script Properties, tidak pernah di frontend.
- Teks dari pengguna di-escape di frontend (anti-XSS) dan dinetralkan sebelum masuk Sheet (anti formula injection).

## Pengaturan

| Yang diatur | Di mana |
|---|---|
| Password admin | Apps Script → Project Settings → Script Properties → `ADMIN_PASSWORD` |
| Nama lembaga, nomor WA TU, info pembayaran | Sheet **Pengaturan** (`nama_lembaga`, `nama_aplikasi`, `wa_tu` mis. `081234567890`, `info_pembayaran`) |
| Daftar unit/program | Sheet **Unit** |
| Pilihan tarif SPP | Sheet **Tarif** (Label, Nominal) |

Jangan ubah sheet `StatusLog`, `Pembayaran`, `Alokasi` secara manual kecuali paham dampaknya — status dihitung dari sheet ini.

## Aturan bisnis yang diterapkan

- Masa bayar tgl 1–10: belum bayar = **Jatuh Tempo**; lewat tgl 10 = **Belum Bayar**.
- Ada tunggakan bulan lalu (penuh atau sisa cicilan) → **Belum Bayar** + "Tunggak N bln" / "Sisa Nov Rp 100 rb + Des".
- Bayar sebagian bulan ini → **Dicicil** + sisa tagihan.
- Bayar di muka maks. **6 bulan setelah bulan berjalan** → **Lunas (N Bln)** di bulan bayar, **Lunas (Di Muka)** + `Bln k/N` di bulan berikutnya, nominal Rp 0.
- Pembayaran dialokasikan ke bulan terlama dulu. Nominal tidak boleh melebihi total tagihan.
- Santri baru: tagihan mulai bulan didaftarkan.
- Non-aktifkan: tagihan berhenti **mulai bulan depan**; tunggakan lama tetap tercatat sampai lunas. Aktifkan: tagihan mulai lagi bulan ini.
- Nomor kuitansi otomatis `KW-YYYY-NNNN`, mencatat nama petugas yang login.

## Uji lokal (opsional, untuk developer)

Butuh Node.js 18+.

```bash
node dev/test-logic.js     # aturan bisnis + API end-to-end lewat doPost
node dev/test-html.mjs     # escape template (anti-XSS)
```

```bash
dev/build-preview.sh && node dev/serve.js
```

Buka `http://localhost:8765`. Preview menjalankan backend asli (`apps-script/*.gs`) di browser dengan database in-memory berisi data contoh (di-reset tiap reload); password lokal `admin123`.

Untuk mencoba frontend ke API Apps Script asli (URL di `web/assets/js/config.js`):

```bash
node dev/serve.js live
```

Buka `http://localhost:8766`. Data dibaca dan ditulis ke Google Sheet sungguhan.

## Batasan yang diketahui

- Satu password admin bersama; nama petugas diisi saat login (untuk kuitansi). 10× salah password → login dikunci 15 menit untuk semua.
- Portal publik: siapa pun yang tahu NIS bisa melihat status SPP santri tersebut (sesuai desain, tanpa login).
- "Unduh PDF" memakai dialog cetak browser (pilih *Save as PDF*).
- Tabel santri tanpa paginasi; nyaman sampai ±1.000 santri. Lebih dari itu, Apps Script mulai lambat membaca sheet.
- Tailwind dimuat dari CDN (tanpa build step). Untuk trafik besar, ganti ke Tailwind CLI agar CSS lebih kecil.
- Tiap aksi = 1 panggilan ke Apps Script (±1–2 detik). Apps Script membatasi ±30 eksekusi bersamaan; cukup untuk TU + wali santri satu pesantren.
