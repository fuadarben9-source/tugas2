/*
 * stok-app.js - logika Vue.js (v2) untuk halaman stok.html
 * Data awal mengikuti template dataBahanAjar.js dari dosen
 * (4 data pertama adalah data asli; sisanya tambahan agar filter terlihat jelas).
 */
var app = new Vue({
  el: '#app',

  data: {
    // ===== Data dari dataBahanAjar.js =====
    upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
    kategoriList: ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],
    stok: [
      { kode: "EKMA4116", judul: "Pengantar Manajemen", kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A3", harga: 65000, qty: 28, safety: 20, catatanHTML: "<em>Edisi 2024, cetak ulang</em>" },
      { kode: "EKMA4115", judul: "Pengantar Akuntansi", kategori: "MK Wajib", upbjj: "Jakarta", lokasiRak: "R1-A4", harga: 60000, qty: 7, safety: 15, catatanHTML: "<strong>Cover baru</strong>" },
      { kode: "BIOL4201", judul: "Biologi Umum (Praktikum)", kategori: "Praktikum", upbjj: "Surabaya", lokasiRak: "R3-B2", harga: 80000, qty: 12, safety: 10, catatanHTML: "Butuh <u>pendingin</u> untuk kit basah" },
      { kode: "FISIP4001", judul: "Dasar-Dasar Sosiologi", kategori: "MK Pilihan", upbjj: "Makassar", lokasiRak: "R2-C1", harga: 55000, qty: 2, safety: 8, catatanHTML: "Stok <i>menipis</i>, prioritaskan reorder" },
      // ----- data tambahan (contoh) -----
      { kode: "STSI4209", judul: "Pemrograman Web", kategori: "MK Pilihan", upbjj: "Jakarta", lokasiRak: "R2-B1", harga: 85000, qty: 0, safety: 10, catatanHTML: "<strong>Stok habis</strong>, menunggu cetak ulang" },
      { kode: "STSI4203", judul: "Basis Data", kategori: "MK Wajib", upbjj: "Surabaya", lokasiRak: "R2-B2", harga: 80000, qty: 35, safety: 15, catatanHTML: "-" },
      { kode: "MATA4101", judul: "Matematika Dasar", kategori: "MK Wajib", upbjj: "Surabaya", lokasiRak: "R1-C2", harga: 60000, qty: 45, safety: 25, catatanHTML: "-" },
      { kode: "HKUM4201", judul: "Pengantar Ilmu Hukum", kategori: "MK Pilihan", upbjj: "Makassar", lokasiRak: "R4-A1", harga: 68000, qty: 0, safety: 8, catatanHTML: "<strong>Kosong</strong>" },
      { kode: "EKMA4111", judul: "Pengantar Ekonomi Makro", kategori: "MK Wajib", upbjj: "Padang", lokasiRak: "R5-B1", harga: 72000, qty: 18, safety: 15, catatanHTML: "<em>Edisi 2023</em>" },
      { kode: "PAUD4401", judul: "Perkembangan Anak Usia Dini", kategori: "Problem-Based", upbjj: "Padang", lokasiRak: "R5-B3", harga: 58000, qty: 4, safety: 10, catatanHTML: "<strong>Menipis</strong>" },
      { kode: "STSI4201", judul: "Analisis dan Perancangan SI", kategori: "MK Wajib", upbjj: "Denpasar", lokasiRak: "R6-A1", harga: 90000, qty: 30, safety: 15, catatanHTML: "<em>Cetakan baru</em>" },
      { kode: "BIOL4202", judul: "Praktikum Biologi Lanjut", kategori: "Praktikum", upbjj: "Denpasar", lokasiRak: "R6-A2", harga: 78000, qty: 14, safety: 14, catatanHTML: "Tepat di batas aman" }
    ],

    // ===== State antarmuka =====
    filter: { upbjj: '', kategori: '', reorder: false, cari: '' },
    sort: { by: '', arah: 'asc' },

    tampilForm: false,
    formBaru: { kode: '', judul: '', kategori: '', upbjj: '', lokasiRak: '', harga: '', qty: '', safety: '', catatanHTML: '' },
    errors: {},

    editItem: null,
    editForm: {},
    editErrors: {},

    pesan: '',
    pesanTimer: null
  },

  /* ================= COMPUTED (di-cache, tidak dihitung ulang jika dependensi tidak berubah) ================= */
  computed: {
    // Dependent options: kategori hanya yang tersedia pada UT-Daerah terpilih
    kategoriTersedia: function () {
      var daerah = this.filter.upbjj;
      var hasil = [];
      this.stok.forEach(function (s) {
        if (s.upbjj === daerah && hasil.indexOf(s.kategori) === -1) hasil.push(s.kategori);
      });
      return hasil;
    },

    // Hasil akhir: filter -> sort
    stokTampil: function () {
      var f = this.filter;
      var self = this;
      var cari = f.cari.toLowerCase();

      var hasil = this.stok.filter(function (s) {
        if (f.upbjj && s.upbjj !== f.upbjj) return false;
        if (f.upbjj && f.kategori && s.kategori !== f.kategori) return false;
        if (f.reorder && !(s.qty === 0 || s.qty < s.safety)) return false;
        if (cari && (s.kode + ' ' + s.judul).toLowerCase().indexOf(cari) === -1) return false;
        return true;
      });

      if (this.sort.by) {
        var kunci = this.sort.by;
        var arah = this.sort.arah === 'asc' ? 1 : -1;
        hasil = hasil.slice().sort(function (a, b) {
          if (kunci === 'judul') return a.judul.localeCompare(b.judul, 'id') * arah;
          return (a[kunci] - b[kunci]) * arah;
        });
      }
      return hasil;
    },

    ringkasan: function () {
      var r = { aman: 0, menipis: 0, kosong: 0 };
      var self = this;
      this.stokTampil.forEach(function (s) {
        r[self.statusInfo(s.qty, s.safety).kelas]++;
      });
      return r;
    }
  },

  /* ================= WATCHERS ================= */
  watch: {
    // 1) Saat UT-Daerah berubah, kategori yang lama tidak valid lagi -> reset
    'filter.upbjj': function () {
      this.filter.kategori = '';
    },

    // 2) Jika urutan dimatikan, arah dikembalikan ke default
    'sort.by': function (nilai) {
      if (!nilai) this.sort.arah = 'asc';
    },

    // 3) Kode mata kuliah otomatis huruf kapital
    'formBaru.kode': function (nilai) {
      var besar = String(nilai).toUpperCase();
      if (besar !== nilai) this.formBaru.kode = besar;
    },

    // 4) Pesan sukses hilang otomatis setelah 4 detik
    pesan: function (nilai) {
      var self = this;
      clearTimeout(this.pesanTimer);
      if (nilai) {
        this.pesanTimer = setTimeout(function () { self.pesan = ''; }, 4000);
      }
    }
  },

  /* ================= METHODS ================= */
  methods: {
    formatRupiah: function (angka) {
      return 'Rp ' + Number(angka).toLocaleString('id-ID');
    },

    // Status stok: Aman / Menipis / Kosong
    statusInfo: function (qty, safety) {
      var q = Number(qty) || 0;
      var s = Number(safety) || 0;
      if (q === 0) return { label: 'Kosong', kelas: 'kosong', ikon: '⛔' };
      if (q < s) return { label: 'Menipis', kelas: 'menipis', ikon: '⚠️' };
      return { label: 'Aman', kelas: 'aman', ikon: '✅' };
    },

    resetFilter: function () {
      this.filter = { upbjj: '', kategori: '', reorder: false, cari: '' };
      this.sort = { by: '', arah: 'asc' };
    },

    // ----- validasi angka bersama -----
    cekAngka: function (nilai, nama, min) {
      if (nilai === '' || nilai === null || isNaN(nilai)) return nama + ' wajib diisi dengan angka.';
      if (!Number.isInteger(Number(nilai))) return nama + ' harus bilangan bulat.';
      if (Number(nilai) < min) return nama + ' minimal ' + min + '.';
      return '';
    },

    // ----- TAMBAH DATA -----
    bukaFormTambah: function () {
      this.tampilForm = true;
      this.errors = {};
      this.$nextTick(function () {
        var el = document.getElementById('nKode');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
      });
    },

    validasiBaru: function () {
      var f = this.formBaru;
      var e = {};

      if (!f.kode) e.kode = 'Kode wajib diisi.';
      else if (!/^[A-Z]{4}\d{4}$/.test(f.kode)) e.kode = 'Format: 4 huruf + 4 angka (mis. EKMA4116).';

      if (!f.judul) e.judul = 'Judul wajib diisi.';
      else if (f.judul.length < 3) e.judul = 'Judul minimal 3 karakter.';

      if (!f.kategori) e.kategori = 'Pilih kategori.';
      if (!f.upbjj) e.upbjj = 'Pilih UT-Daerah.';

      if (!f.lokasiRak) e.lokasiRak = 'Lokasi rak wajib diisi.';
      else if (f.lokasiRak.length > 10) e.lokasiRak = 'Maksimal 10 karakter.';

      var eh = this.cekAngka(f.harga, 'Harga', 1);
      if (eh) e.harga = eh;
      var eq = this.cekAngka(f.qty, 'Jumlah stok', 0);
      if (eq) e.qty = eq;
      var es = this.cekAngka(f.safety, 'Stok safety', 0);
      if (es) e.safety = es;

      // Tidak boleh dobel (kode sama di UT-Daerah yang sama)
      if (!e.kode && !e.upbjj) {
        var ada = this.stok.some(function (s) { return s.kode === f.kode && s.upbjj === f.upbjj; });
        if (ada) e.kode = 'Kode ini sudah ada di UT-Daerah ' + f.upbjj + '.';
      }
      return e;
    },

    simpanBaru: function () {
      this.errors = this.validasiBaru();
      if (Object.keys(this.errors).length > 0) return;

      var f = this.formBaru;
      this.stok.push({
        kode: f.kode,
        judul: f.judul,
        kategori: f.kategori,
        upbjj: f.upbjj,
        lokasiRak: f.lokasiRak,
        harga: Number(f.harga),
        qty: Number(f.qty),
        safety: Number(f.safety),
        catatanHTML: f.catatanHTML || '-'
      });
      this.pesan = 'Bahan ajar ' + f.kode + ' berhasil ditambahkan.';
      this.formBaru = { kode: '', judul: '', kategori: '', upbjj: '', lokasiRak: '', harga: '', qty: '', safety: '', catatanHTML: '' };
      this.errors = {};
      this.tampilForm = false;
    },

    // ----- EDIT DATA -----
    bukaEdit: function (item) {
      this.editItem = item;
      this.editErrors = {};
      this.editForm = {
        qty: item.qty,
        safety: item.safety,
        harga: item.harga,
        lokasiRak: item.lokasiRak,
        catatanHTML: item.catatanHTML
      };
    },

    tutupEdit: function () {
      this.editItem = null;
      this.editErrors = {};
    },

    simpanEdit: function () {
      var f = this.editForm;
      var e = {};
      var eq = this.cekAngka(f.qty, 'Jumlah stok', 0);
      if (eq) e.qty = eq;
      var es = this.cekAngka(f.safety, 'Stok safety', 0);
      if (es) e.safety = es;
      var eh = this.cekAngka(f.harga, 'Harga', 1);
      if (eh) e.harga = eh;
      if (!f.lokasiRak) e.lokasiRak = 'Lokasi rak wajib diisi.';
      this.editErrors = e;
      if (Object.keys(e).length > 0) return;

      this.editItem.qty = Number(f.qty);
      this.editItem.safety = Number(f.safety);
      this.editItem.harga = Number(f.harga);
      this.editItem.lokasiRak = f.lokasiRak;
      this.editItem.catatanHTML = f.catatanHTML || '-';
      this.pesan = 'Data ' + this.editItem.kode + ' (' + this.editItem.upbjj + ') berhasil diperbarui.';
      this.tutupEdit();
    }
  }
});
