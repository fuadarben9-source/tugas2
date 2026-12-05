# Data Jamaah Haji Kabupaten Blitar

Website pencarian data jamaah haji Kabupaten Blitar yang sederhana, cepat, dan ramah pengguna lansia. Data dapat dibaca langsung dari **Google Spreadsheet** yang dipublikasikan sebagai CSV, atau ditampilkan memakai **data contoh** bawaan.

Alamat website: <https://fuadarben9-source.github.io/tugas2/>

> **Penting:** data bawaan di repository ini adalah **data fiktif untuk demonstrasi**. Website ini juga **bukan situs resmi** Kementerian Agama. Untuk data resmi, hubungi Kantor Kementerian Agama Kabupaten Blitar.

## Fitur

- Pencarian instan berdasarkan **nama, nomor porsi, NIK, alamat, kecamatan, daerah, negara, kloter, status,** dan tahun keberangkatan.
- Nomor porsi dapat disalin dengan satu klik.
- Data yang tampil dapat **diunduh sebagai file CSV** melalui tombol **Unduh data**; file CSV bisa langsung dibuka di Google Sheets atau Excel.
- NIK ditampilkan dalam bentuk tersamarkan; tombol **Tampilkan** membuka NIK lengkap.
- Statistik jumlah data, status keberangkatan, kecamatan, rentang tahun, dan **penghitung kunjungan**.
- Kontrol **ukuran teks** (normal, besar, sangat besar) dan **mode kontras tinggi**.
- **Lima bahasa antarmuka**: Indonesia, Inggris, Jawa, Arab (tulisan kanan-ke-kiri), dan Mandarin. Pilihan bahasa tersimpan di browser dan ikut menentukan format angka, tanggal, judul halaman, serta judul kolom file CSV.
- Tampilan responsif untuk ponsel, tablet, dan komputer.
- Dapat dipasang di GitHub Pages tanpa proses build.

## Bahasa antarmuka

Pilihan bahasa ada di pojok kanan atas halaman (menu **Bahasa**). Bahasa awal adalah **Indonesia**; pilihan pengunjung disimpan di `localStorage` (`haji.language`) sehingga tetap berlaku saat halaman dibuka kembali. Bahasa Arab otomatis mengubah arah halaman menjadi kanan-ke-kiri (RTL).

Teks terjemahan disimpan di `assets/js/i18n.js` sebagai objek `window.HAJI_I18N`. Setiap teks statis di `index.html` ditandai atribut `data-i18n`, `data-i18n-html`, atau `data-i18n-attr`, sedangkan teks dinamis di `app.js` memakai fungsi `t("kunci")`. Untuk menambah atau memperbaiki terjemahan, cukup ubah kamus pada berkas tersebut — tidak perlu menyentuh logika pencarian.

## Data contoh

Sumber data aktif saat ini adalah [Spreadsheet Data Jamaah Haji](https://docs.google.com/spreadsheets/d/1AxFiGKk3SxdAv8fdAwKQEcvKqxgbO-QQ_NSv7JlTEvA/edit) yang diatur pada `sheetCsvUrl` di `assets/js/config.js`. Isi Spreadsheet tersebut masih berlabel **DATA CONTOH (FIKTIF)**.

Berkas cadangan:

- `data/jamaah.csv` — 64 baris data fiktif.
- `assets/js/fallback-data.js` — salinan data yang dipakai saat file CSV tidak dapat diakses (misalnya ketika halaman dibuka lewat `file://`).

Untuk membuat ulang data contoh:

```bash
node scripts/generate-data.mjs
```

## Menghubungkan Google Spreadsheet

### 1. Siapkan Spreadsheet

Buat satu sheet dengan **baris pertama berisi nama kolom**. Kolom `nama` wajib ada. Kolom lain bersifat opsional dan boleh berbeda urutannya:

| Kolom | Contoh isi | Keterangan |
| --- | --- | --- |
| `nama` | Ahmad Fauzi | **Wajib** |
| `kode_porsi` | 1093413261 | Nomor porsi, boleh diawali angka 0 |
| `nik` | 3505012345670001 | Ditampilkan tersamarkan |
| `jenis_kelamin` | Laki-laki / Perempuan | |
| `usia` | 54 | |
| `alamat` | Jl. Contoh No. 1, RT 02 RW 03 | |
| `kecamatan` | Srengat | |
| `daerah` | Blitar | Daerah/kota asal (opsional) |
| `negara` | Indonesia | Negara asal (opsional) |
| `tahun_berangkat` | 2027 | |
| `status` | Berangkat / Menunggu / Tunda | |
| `kloter` | 12 | |
| `embarkasi` | Surabaya | |
| `keterangan` | Catatan tambahan | Beberapa catatan dipisahkan `;` |

Nama kolom juga dikenali dalam variasi umum, misalnya `nama jamaah`, `nomor porsi`, `no porsi`, `tahun keberangkatan`, atau `jenis kelamin`.

### 2. Publikasikan sebagai CSV

1. Buka Spreadsheet, pilih **File → Bagikan → Publikasikan ke web**.
2. Pilih sheet data, lalu format **Comma-separated values (.csv)**.
3. Klik **Publikasikan**, salin tautannya.

### 3. Sambungkan ke website

Cara termudah, tanpa mengubah kode:

1. Buka website, klik **Pengaturan data** di bagian footer (atau buka menu pengaturan).
2. Tempel tautan Google Spreadsheet atau tautan CSV yang sudah dipublikasikan.
3. Klik **Hubungkan & muat data**.

Tautan disimpan di browser pengunjung. Untuk menjadikannya bawaan bagi semua pengunjung, isi `sheetCsvUrl` di `assets/js/config.js`:

```js
sheetCsvUrl: "https://docs.google.com/spreadsheets/d/ID_SPREADSHEET/edit",
```

Jika memakai tautan **edit** biasa (bukan tautan publikasi), bagikan dulu Spreadsheet dengan opsi **Siapa saja yang memiliki link — Pelihat** agar website bisa membacanya.

Website menerima:

- tautan edit Spreadsheet biasa (otomatis diubah ke CSV),
- tautan `pubhtml` hasil publikasi,
- tautan CSV langsung,
- ID Spreadsheet saja.

### 4. Perbarui data

Setelah Spreadsheet diubah, pengunjung cukup memuat ulang halaman. Data diambil langsung dari Google, jadi tidak perlu mengunggah ulang website.

### 5. Mengunduh data ke Google Spreadsheet

Website ini bersifat **baca saja**: data diambil dari Google Spreadsheet dan tidak mengubah isi Spreadsheet. Untuk menyimpan data yang sedang tampil sebagai Spreadsheet:

1. Klik tombol **Unduh data** di atas daftar hasil. Jika sedang mencari, tombol berubah menjadi **Unduh hasil** dan hanya mengunduh data yang cocok.
2. File CSV akan terunduh dengan nama sesuai bahasa aktif, misalnya `data-jamaah-haji-blitar-TANGGAL.csv` (Indonesia) atau `blitar-hajj-pilgrim-data-TANGGAL.csv` (Inggris). Judul kolom juga mengikuti bahasa yang dipilih.
3. Buka [Google Sheets](https://sheets.google.com), pilih **File → Impor → Unggah**, lalu pilih file CSV tersebut.
4. Atau buka file CSV dengan Excel, lalu simpan sebagai `.xlsx`.

Untuk **menambah atau mengubah data**, edit langsung Google Spreadsheet sumbernya. Perubahan akan tampil di website setelah halaman dimuat ulang.

> **Peringatan privasi:** Spreadsheet yang dipublikasikan dapat diakses siapa saja. Jangan memublikasikan data pribadi yang sensitif. Pertimbangkan untuk menghapus kolom NIK atau hanya menampilkan data yang memang layak untuk publik.

## Menjalankan secara lokal

Buka terminal di folder proyek, lalu jalankan:

```bash
python -m http.server 8765
```

Buka `http://127.0.0.1:8765/` di browser. Membuka `index.html` langsung lewat klik dua kali juga bisa, karena ada data cadangan; namun server lokal lebih mendekati kondisi website sebenarnya.

## Struktur folder

```
.
├─ index.html                  Halaman utama
├─ assets/
│  ├─ css/style.css            Tampilan dan mode aksesibilitas
│  ├─ img/favicon.svg          Ikon website
│  └─ js/
│     ├─ config.js             Kontak, tautan Spreadsheet, penghitung
│     ├─ i18n.js               Kamus lima bahasa dan pengatur arah/RTL
│     ├─ app.js                Pencarian, pembacaan CSV, pengaturan
│     └─ fallback-data.js      Data cadangan (fiktif)
├─ data/jamaah.csv             Data contoh (fiktif)
├─ scripts/generate-data.mjs   Pembuat data contoh
└─ .nojekyll                   Agar GitHub Pages tidak memproses Jekyll
```

## Mengubah kontak

Semua kontak ada di `assets/js/config.js` bagian `contacts`. Ubah nomor telepon, WhatsApp, email, alamat, jam layanan, serta tautan media sosial sesuai informasi resmi terbaru.

## Publikasi ke GitHub Pages

1. Unggah seluruh berkas ke branch `main`.
2. Buka **Settings → Pages** di repository GitHub.
3. Pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu proses publikasi, lalu buka alamat yang ditampilkan GitHub.

## Penghitung kunjungan

Penghitung memakai layanan publik [Abacus](https://abacus.jasoncameron.dev) tanpa API key. Namespace dan key diatur di `assets/js/config.js`. Satu kunjungan dihitung sekali per sesi browser. Jika layanan tidak dapat dihubungi, website menampilkan penghitung lokal sebagai cadangan tanpa mengganggu pencarian.

## Lisensi dan tanggung jawab

Kode website boleh digunakan dan dimodifikasi untuk keperluan layanan informasi haji. Data contoh tidak menggambarkan orang sungguhan. Selalu verifikasi data jamaah melalui kantor resmi sebelum digunakan untuk keputusan penting.
