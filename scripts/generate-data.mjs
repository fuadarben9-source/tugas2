/**
 * Membuat data contoh jamaah haji Kabupaten Blitar.
 * Data ini FIKTIF dan hanya untuk demonstrasi tampilan website.
 *
 * Jalankan: node scripts/generate-data.mjs
 * Output:
 *   - data/jamaah.csv
 *   - assets/js/fallback-data.js
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

/* Pengacak deterministik agar data selalu sama saat dibuat ulang. */
function mulberry32(seed) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(35052026);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

const maleNames = [
  "Ahmad Fauzi", "Muhammad Ridwan", "Abdul Rochim", "Ali Mustofa", "Hasan Basri",
  "Imam Syafi'i", "Samsul Hadi", "Solehudin", "Bambang Supriyanto", "Joko Santoso",
  "Sutrisno", "Slamet Riyadi", "Agus Setiawan", "Budi Hartono", "Dwi Prasetyo",
  "Eko Wahyudi", "Hari Purnomo", "Yudi Kurniawan", "Rudi Hartanto", "Taufik Hidayat",
  "Zainal Abidin", "Khoirul Anwar", "Mukhlis Hidayat", "Ainul Yaqin", "Fatkhur Rohman",
  "Miftahul Huda", "Saiful Anam", "Rohmat Hidayat", "Purnomo", "Waluyo",
  "Sugeng Riyanto", "Kasdi", "Sukirman", "Parman", "Wagiman",
  "Suparman", "Tukimin", "Shodiq", "Mubarok", "Ma'ruf",
  "Umar Faruq", "Usman Hakim", "Yasin", "Abdullah", "Firmansyah",
  "Ramadhan", "Arifin", "Effendi", "Gunawan", "Mulyadi",
];

const femaleNames = [
  "Siti Aminah", "Sri Wahyuni", "Dewi Lestari", "Nur Aisyah", "Anisa Rahmawati",
  "Fatimah", "Khotimah", "Umi Kulsum", "Nurul Hidayah", "Lailatul Badriyah",
  "Ririn Wulandari", "Endang Suprapti", "Wagini", "Sumiati", "Tuti Handayani",
  "Yuliana", "Rina Puspita", "Diah Kurniawati", "Wiwik Sundari", "Puji Rahayu",
  "Solikhah", "Maimunah", "Zulaikha", "Mufidah", "Rofiqoh",
  "Sa'adah", "Muslikhah", "Kholifah", "Fitri Ningsih", "Wulandari",
  "Anggraini", "Puspitasari", "Sundari", "Handayani", "Kurniawati",
  "Setiawati", "Rahmawati", "Widyawati", "Siti Maryam", "Siti Khodijah",
  "Nur Jannah", "Laillatul Qodriyah", "Barokah", "Azizah", "Nisa Salsabila",
  "Sriyati", "Yanti", "Wati", "Sri Kusuma", "Pertiwi",
];

const kecamatan = [
  { nama: "Bakung", desa: ["Bakung", "Sumberdadi", "Lorejo", "Kedungbanteng"], kode: "01" },
  { nama: "Binangun", desa: ["Birowo", "Kedungwungu", "Salamrejo", "Binangun"], kode: "02" },
  { nama: "Doko", desa: ["Doko", "Sumberjo", "Ngadirejo", "Jambepawon"], kode: "03" },
  { nama: "Gandusari", desa: ["Gandusari", "Kotes", "Sukosewu", "Soso"], kode: "04" },
  { nama: "Garum", desa: ["Garum", "Bence", "Pojok", "Slorok"], kode: "05" },
  { nama: "Kademangan", desa: ["Kademangan", "Plosorejo", "Panggungduwet", "Krisik"], kode: "06" },
  { nama: "Kanigoro", desa: ["Kanigoro", "Satreyan", "Jatinom", "Gaprang"], kode: "07" },
  { nama: "Kesamben", desa: ["Kesamben", "Jugo", "Pagergunung", "Siraman"], kode: "08" },
  { nama: "Nglegok", desa: ["Nglegok", "Jiwut", "Penataran", "Bangsri"], kode: "09" },
  { nama: "Panggungrejo", desa: ["Panggungrejo", "Sumbersih", "Margomulyo", "Bale Kambang"], kode: "10" },
  { nama: "Ponggok", desa: ["Ponggok", "Bacem", "Candirejo", "Kawedusan"], kode: "11" },
  { nama: "Sanankulon", desa: ["Sanankulon", "Bendo", "Purworejo", "Tuliskriyo"], kode: "12" },
  { nama: "Selopuro", desa: ["Selopuro", "Jambewangi", "Mronjo", "Mandesan"], kode: "13" },
  { nama: "Selorejo", desa: ["Selorejo", "Ampelgading", "Ngreco", "Sidomulyo"], kode: "14" },
  { nama: "Srengat", desa: ["Srengat", "Dandong", "Kauman", "Togogan"], kode: "15" },
  { nama: "Sutojayan", desa: ["Sutojayan", "Kalipang", "Kembangarum", "Pandanarum"], kode: "16" },
  { nama: "Talun", desa: ["Talun", "Bajang", "Tugu", "Jeblog"], kode: "17" },
  { nama: "Udanawu", desa: ["Udanawu", "Bakung", "Mangunan", "Tunjung"], kode: "18" },
  { nama: "Wates", desa: ["Wates", "Ringinrejo", "Tulungrejo", "Mojorejo"], kode: "19" },
  { nama: "Wlingi", desa: ["Babadan", "Beru", "Wlingi", "Ngadirejo"], kode: "20" },
  { nama: "Wonodadi", desa: ["Wonodadi", "Kunir", "Kolomayan", "Rejosari"], kode: "21" },
  { nama: "Wonotirto", desa: ["Wonotirto", "Sumberboto", "Tambakrejo", "Gununggede"], kode: "22" },
];

const dusun = [
  "Krajan", "Ngasem", "Sukorejo", "Sidorejo", "Mangunrejo", "Sumberjaya",
  "Gondang", "Bendo", "Karangrejo", "Tambaksari", "Plandirejo", "Tegalsari",
  "Jatirejo", "Sidomulyo", "Sumberagung", "Kepuh", "Ngadirejo", "Sukomulyo",
];

const years = [
  ...Array(28).fill(2026),
  ...Array(16).fill(2027),
  ...Array(12).fill(2028),
  ...Array(6).fill(2029),
  ...Array(2).fill(2030),
];

const usedNames = new Set();
const usedCodes = new Set();
const people = [];

function makeCode() {
  const prefix = pick(["02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22", "24", "26", "28", "30", "32", "34", "36", "38"]);
  let code;
  do {
    code = prefix + String(between(10000000, 99999999));
  } while (usedCodes.has(code));
  usedCodes.add(code);
  return code;
}

function makeNik(kec, age, female, index) {
  const birthYear = 2026 - age;
  const day = between(1, 28) + (female ? 40 : 0);
  const month = between(1, 12);
  return `3505${kec.kode}${String(day).padStart(2, "0")}${String(month).padStart(2, "0")}${String(birthYear % 100).padStart(2, "0")}${String(index + 1).padStart(4, "0")}`;
}

for (let i = 0; i < years.length; i++) {
  const female = rand() < 0.5;
  let name;
  do {
    name = pick(female ? femaleNames : maleNames);
  } while (usedNames.has(name));
  usedNames.add(name);

  const umur = between(41, 79);
  const kec = pick(kecamatan);
  const desa = pick(kec.desa);
  const rt = String(between(1, 8)).padStart(2, "0");
  const rw = String(between(1, 8)).padStart(2, "0");
  const tahun = years[i];
  const status = tahun === 2026 ? (rand() < 0.88 ? "Berangkat" : rand() < 0.5 ? "Tunda" : "Menunggu") : "Menunggu";

  const notes = [];
  if (umur >= 65) notes.push("Lansia");
  if (umur >= 60 && umur < 65 && rand() < 0.5) notes.push("Pendamping lansia");
  if (status === "Tunda") notes.push("Menunggu pemulihan kesehatan");
  if (rand() < 0.55) notes.push("Rekam biometrik selesai");
  if (rand() < 0.5) notes.push("Vaksin meningitis selesai");
  if (rand() < 0.35) notes.push("Dokumen lengkap");

  people.push({
    no: i + 1,
    nama: name,
    kode_porsi: makeCode(),
    nik: makeNik(kec, umur, female, i),
    jenis_kelamin: female ? "P" : "L",
    usia: umur,
    alamat: `Dusun ${pick(dusun)}, RT ${rt}/RW ${rw}, Desa ${desa}`,
    kecamatan: kec.nama,
    tahun_berangkat: tahun,
    status,
    kloter: status === "Berangkat" ? `Kloter ${between(25, 52)}` : "",
    embarkasi: status === "Berangkat" ? "Surabaya (SUB)" : "",
    keterangan: notes.join("; "),
  });
}

people.sort((a, b) => a.tahun_berangkat - b.tahun_berangkat || a.nama.localeCompare(b.nama, "id"));
people.forEach((person, index) => {
  person.no = index + 1;
});

const headers = [
  "no", "nama", "kode_porsi", "nik", "jenis_kelamin", "usia", "alamat",
  "kecamatan", "tahun_berangkat", "status", "kloter", "embarkasi", "keterangan",
];

function csvCell(value) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

const csv = [headers.join(","), ...people.map((p) => headers.map((h) => csvCell(p[h])).join(","))].join("\r\n") + "\r\n";

const js = `/* Data contoh (fiktif) untuk mode demo. Dibuat otomatis oleh scripts/generate-data.mjs. */\nwindow.JAMAAH_FALLBACK_DATA = ${JSON.stringify(people, null, 2)};\n`;

await mkdir(resolve(root, "data"), { recursive: true });
await mkdir(resolve(root, "assets/js"), { recursive: true });
await writeFile(resolve(root, "data/jamaah.csv"), "\uFEFF" + csv, "utf8");
await writeFile(resolve(root, "assets/js/fallback-data.js"), js, "utf8");

console.log(`Dibuat ${people.length} data contoh.`);
console.log(`Kode contoh: ${people[0].kode_porsi} (${people[0].nama})`);
