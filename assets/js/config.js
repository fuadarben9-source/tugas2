/**
 * Konfigurasi utama website.
 * Ubah nilai di sini untuk mengganti kontak atau menghubungkan Google Spreadsheet.
 *
 * Cara mengisi sheetCsvUrl:
 * 1. Buka Google Spreadsheet berisi data jamaah.
 * 2. File -> Bagikan -> Publikasikan ke web.
 * 3. Pilih sheet data, format "Comma-separated values (.csv)", klik Publikasikan.
 * 4. Salin tautan, tempel di bawah (atau lewat menu "Pengaturan data" di website).
 */
window.HAJI_CONFIG = {
  appName: "Data Jamaah Haji Kabupaten Blitar",
  shortName: "Haji Kab. Blitar",
  // Sumber data aktif. Data diambil langsung dari Google Spreadsheet ini.
  // Ganti dengan link Spreadsheet lain bila perlu; pengunjung juga bisa mengganti lewat menu "Pengaturan data".
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/1AxFiGKk3SxdAv8fdAwKQEcvKqxgbO-QQ_NSv7JlTEvA/edit?usp=sharing",
  sheetLabel: "Data Jamaah Haji Kabupaten Blitar",
  sampleDataUrl: "data/jamaah.csv",

  // Penghitung kunjungan publik (tanpa API key). Dapat diganti dengan namespace sendiri.
  counter: {
    namespace: "hajikabblitar",
    key: "kunjungan",
    label: "Kunjungan website",
    endpoint: "https://abacus.jasoncameron.dev",
  },

  // Kontak dan tautan. Silakan sesuaikan dengan data resmi terbaru.
  contacts: {
    office: "Kantor Kementerian Agama Kabupaten Blitar",
    address: "Jl. Ahmad Yani No. 103, Blitar, Jawa Timur",
    phone: "0342-801221",
    phoneHref: "+62342801221",
    whatsapp: "0813-3100-889",
    whatsappHref: "628133100889",
    email: "kabblitar@kemenag.go.id",
    hours: "Senin–Jumat, 08.00–16.00 WIB",
    maps: "https://www.google.com/maps/search/?api=1&query=Kantor+Kementerian+Agama+Kabupaten+Blitar",
    website: "https://blitar.kemenag.go.id",
    instagram: "https://www.instagram.com/kemenhaj_blitar/",
    instagramHandle: "@kemenhaj_blitar",
    facebook: "https://www.facebook.com/p/Kemenag-Kab-Blitar-100075773306531/",
    facebookHandle: "Kemenag Kab. Blitar",
    tiktok: "https://www.tiktok.com/@kemenhaj_blitar",
    tiktokHandle: "@kemenhaj_blitar",
  },

  // Tampilan hasil.
  defaultVisible: 9,
  maxResults: 60,
  searchMinChars: 2,

  // Catatan sumber data contoh. Akan disembunyikan otomatis jika tersambung ke Spreadsheet.
  demoNote: "Data contoh bersifat fiktif untuk demonstrasi. Hubungkan Google Spreadsheet untuk menampilkan data resmi.",
};
