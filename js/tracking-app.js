/*
 * tracking-app.js - logika Vue.js (v2) untuk halaman tracking.html
 * Data mengikuti template dataBahanAjar.js dari dosen.
 */
var app = new Vue({
  el: '#app',

  data: {
    // ===== Data dari dataBahanAjar.js =====
    pengirimanList: [
      { kode: "REG", nama: "Reguler (3-5 hari)" },
      { kode: "EXP", nama: "Ekspres (1-2 hari)" }
    ],
    paket: [
      { kode: "PAKET-UT-001", nama: "PAKET IPS Dasar", isi: ["EKMA4116", "EKMA4115"], harga: 120000 },
      { kode: "PAKET-UT-002", nama: "PAKET IPA Dasar", isi: ["BIOL4201", "FISIP4001"], harga: 140000 }
    ],
    // Hanya untuk mencari nama mata kuliah dari kode isi paket
    stok: [
      { kode: "EKMA4116", judul: "Pengantar Manajemen" },
      { kode: "EKMA4115", judul: "Pengantar Akuntansi" },
      { kode: "BIOL4201", judul: "Biologi Umum (Praktikum)" },
      { kode: "FISIP4001", judul: "Dasar-Dasar Sosiologi" }
    ],
    tracking: {
      "DO2025-0001": {
        nim: "123456789",
        nama: "Rina Wulandari",
        status: "Dalam Perjalanan",
        ekspedisi: "JNE",
        tanggalKirim: "2025-08-25",
        paket: "PAKET-UT-001",
        total: 120000,
        perjalanan: [
          { waktu: "2025-08-25 10:12:20", keterangan: "Penerimaan di Loket: TANGSEL" },
          { waktu: "2025-08-25 14:07:56", keterangan: "Tiba di Hub: JAKSEL" },
          { waktu: "2025-08-26 08:44:01", keterangan: "Diteruskan ke Kantor Tujuan" }
        ]
      }
    },

    // ===== State antarmuka =====
    cari: '',
    filterStatus: '',
    terbuka: null,        // nomor DO yang sedang dibuka riwayatnya
    tampilForm: false,
    form: { nim: '', nama: '', ekspedisi: '', paket: '', tanggalKirim: '' },
    errors: {},
    pesan: '',
    pesanTimer: null
  },

  created: function () {
    // Tanggal kirim default = tanggal lokal hari ini
    this.form.tanggalKirim = this.hariIni();
  },

  /* ================= COMPUTED ================= */
  computed: {
    // Ubah object tracking menjadi array agar mudah di-render dengan v-for
    daftarDO: function () {
      var self = this;
      return Object.keys(this.tracking).map(function (nomor) {
        var d = self.tracking[nomor];
        return Object.assign({ nomor: nomor }, d);
      }).sort(function (a, b) {
        return b.nomor.localeCompare(a.nomor); // terbaru di atas
      });
    },

    daftarStatus: function () {
      var hasil = [];
      this.daftarDO.forEach(function (d) {
        if (hasil.indexOf(d.status) === -1) hasil.push(d.status);
      });
      return hasil;
    },

    doTampil: function () {
      var q = this.cari.toLowerCase();
      var status = this.filterStatus;
      return this.daftarDO.filter(function (d) {
        if (status && d.status !== status) return false;
        if (q && (d.nomor + ' ' + d.nim + ' ' + d.nama).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
    },

    // Nomor DO otomatis: "DO" + tahun berjalan + "-" + nomor urut (3 digit)
    nomorDOBaru: function () {
      var maks = 0;
      Object.keys(this.tracking).forEach(function (nomor) {
        var urut = parseInt(nomor.split('-')[1], 10);
        if (!isNaN(urut) && urut > maks) maks = urut;
      });
      var tahun = new Date().getFullYear();
      return 'DO' + tahun + '-' + String(maks + 1).padStart(3, '0');
    },

    paketTerpilih: function () {
      var kode = this.form.paket;
      return this.paket.find(function (p) { return p.kode === kode; }) || null;
    },

    // Total harga diambil dari paket -> harga
    totalHarga: function () {
      return this.paketTerpilih ? this.paketTerpilih.harga : 0;
    }
  },

  /* ================= WATCHERS ================= */
  watch: {
    // 1) NIM hanya boleh angka
    'form.nim': function (nilai) {
      var bersih = String(nilai).replace(/\D/g, '');
      if (bersih !== nilai) this.form.nim = bersih;
    },

    // 2) Saat paket dipilih, hapus pesan error paket
    'form.paket': function (nilai) {
      if (nilai && this.errors.paket) this.$delete(this.errors, 'paket');
    },

    // 3) Tutup detail riwayat bila DO yang dibuka tidak lagi tampil karena filter
    doTampil: function (daftar) {
      var buka = this.terbuka;
      if (buka && !daftar.some(function (d) { return d.nomor === buka; })) this.terbuka = null;
    },

    // 4) Pesan sukses hilang otomatis
    pesan: function (nilai) {
      var self = this;
      clearTimeout(this.pesanTimer);
      if (nilai) this.pesanTimer = setTimeout(function () { self.pesan = ''; }, 4000);
    }
  },

  /* ================= METHODS ================= */
  methods: {
    hariIni: function () {
      var t = new Date();
      var bln = String(t.getMonth() + 1).padStart(2, '0');
      var tgl = String(t.getDate()).padStart(2, '0');
      return t.getFullYear() + '-' + bln + '-' + tgl;
    },

    formatRupiah: function (angka) {
      return 'Rp ' + Number(angka).toLocaleString('id-ID');
    },

    formatTanggal: function (iso) {
      if (!iso) return '-';
      var bagian = iso.split('-');
      var bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      return parseInt(bagian[2], 10) + ' ' + bulan[parseInt(bagian[1], 10) - 1] + ' ' + bagian[0];
    },

    namaMK: function (kode) {
      var s = this.stok.find(function (x) { return x.kode === kode; });
      return s ? s.judul : '(tidak ditemukan)';
    },

    kelasStatus: function (status) {
      if (status === 'Diterima') return 'diterima';
      if (status === 'Dalam Perjalanan') return 'perjalanan';
      return 'diproses';
    },

    toggleDetail: function (nomor) {
      this.terbuka = this.terbuka === nomor ? null : nomor;
    },

    resetForm: function () {
      this.form = { nim: '', nama: '', ekspedisi: '', paket: '', tanggalKirim: this.hariIni() };
      this.errors = {};
    },

    validasi: function () {
      var f = this.form;
      var e = {};
      if (!f.nim) e.nim = 'NIM wajib diisi.';
      else if (!/^\d{9}$/.test(f.nim)) e.nim = 'NIM harus 9 digit angka.';

      if (!f.nama) e.nama = 'Nama wajib diisi.';
      else if (f.nama.length < 3) e.nama = 'Nama minimal 3 karakter.';
      else if (!/^[A-Za-z .,'-]+$/.test(f.nama)) e.nama = 'Nama hanya boleh berisi huruf.';

      if (!f.ekspedisi) e.ekspedisi = 'Pilih ekspedisi.';
      if (!f.paket) e.paket = 'Pilih paket bahan ajar.';
      if (!f.tanggalKirim) e.tanggalKirim = 'Tanggal kirim wajib diisi.';
      return e;
    },

    simpanDO: function () {
      this.errors = this.validasi();
      if (Object.keys(this.errors).length > 0) return;

      var f = this.form;
      var nomor = this.nomorDOBaru;
      var eks = this.pengirimanList.find(function (p) { return p.kode === f.ekspedisi; });

      // $set agar properti baru pada object tracking reaktif (Vue 2)
      this.$set(this.tracking, nomor, {
        nim: f.nim,
        nama: f.nama,
        status: 'Diproses',
        ekspedisi: eks ? eks.nama : f.ekspedisi,
        tanggalKirim: f.tanggalKirim,
        paket: f.paket,
        total: this.totalHarga,
        perjalanan: [
          { waktu: f.tanggalKirim + ' ' + new Date().toTimeString().slice(0, 8), keterangan: 'DO dibuat dan menunggu pengiriman' }
        ]
      });

      this.pesan = 'DO ' + nomor + ' berhasil dibuat.';
      this.terbuka = nomor;
      this.cari = '';
      this.filterStatus = '';
      this.resetForm();
      this.tampilForm = false;
    }
  }
});
