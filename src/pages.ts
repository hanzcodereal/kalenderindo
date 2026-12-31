const shell = (title: string, body: string) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="Kalender Indonesia: libur nasional, cuti bersama, weton, hitung mundur, dan harga emas.">
<link rel="icon" href="/images/icon.png">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/main.css">
</head>
<body>
<header class="nav"><div><a class="brand" href="/"><img src="/images/icon.png" alt="" width="40" height="40">kalenderindo</a><details class="menu"><summary aria-label="Menu">☰</summary><div><a href="/">Beranda</a><a href="/developer">Developer</a><a href="https://saweria.co/hanzreally" target="_blank" rel="noopener"><img src="/images/coffee.svg" alt="" width="18" height="18">Dukung</a></div></details></div></header>
<nav class="chips"><a href="/#fitur">🧭 Semua Fitur</a><a href="/#hari-ini">📅 Hari Ini</a><a href="/#libur">🏖️ Libur</a><a href="/#weton">🔮 Weton</a><a href="/#hitung">⏳ Hitung Mundur</a><a href="/#emas">🪙 Harga Emas</a></nav>
<main>
${body}
</main>
<footer>Dibuat oleh <a href="/developer">Hanz Dev Official</a>. Data dari kalenderindo.id.</footer>
<script type="module" src="/main.js"></script>
</body>
</html>
`;

export const pages: Record<string, string> = {
  "index.html": shell("kalenderindo", `<h1 class="sr">Kalender Indonesia</h1>
<p class="legend"><span class="red">Libur nasional</span><span class="yellow">Cuti bersama</span><span class="green">Akhir pekan</span></p>
<h2 class="title">Libur Berikutnya</h2><div id="next" aria-live="polite"></div>
<section class="today" id="hari-ini"><h2 class="title">Hari Ini</h2><div id="today" aria-live="polite"></div></section>
<h2 class="title" id="fitur">Semua Fitur</h2>
<details id="libur"><summary><img src="/images/libur.webp" alt="">Libur, cuti bersama, dan long weekend</summary><form data-fn="year"><select name="a" aria-label="Tahun"><option value="2027">2027</option><option value="2026">2026</option><option value="2025">2025</option><option value="2028">2028 (prediksi)</option></select><button>Lihat libur</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/konversi-tanggal.webp" alt="">Cek tanggal</summary><form data-fn="date"><input type="date" name="a" aria-label="Tanggal" required><button>Cek tanggal</button></form><div aria-live="polite"></div></details>
<details id="weton"><summary><img src="/images/weton.webp" alt="">Arti weton</summary><form data-fn="weton"><select name="a" aria-label="Weton"><option value="senin-legi">Senin Legi</option><option value="senin-pahing">Senin Pahing</option><option value="senin-pon">Senin Pon</option><option value="senin-wage">Senin Wage</option><option value="senin-kliwon">Senin Kliwon</option><option value="selasa-legi">Selasa Legi</option><option value="selasa-pahing">Selasa Pahing</option><option value="selasa-pon">Selasa Pon</option><option value="selasa-wage">Selasa Wage</option><option value="selasa-kliwon">Selasa Kliwon</option><option value="rabu-legi">Rabu Legi</option><option value="rabu-pahing">Rabu Pahing</option><option value="rabu-pon">Rabu Pon</option><option value="rabu-wage">Rabu Wage</option><option value="rabu-kliwon">Rabu Kliwon</option><option value="kamis-legi">Kamis Legi</option><option value="kamis-pahing">Kamis Pahing</option><option value="kamis-pon">Kamis Pon</option><option value="kamis-wage">Kamis Wage</option><option value="kamis-kliwon">Kamis Kliwon</option><option value="jumat-legi">Jumat Legi</option><option value="jumat-pahing">Jumat Pahing</option><option value="jumat-pon">Jumat Pon</option><option value="jumat-wage">Jumat Wage</option><option value="jumat-kliwon">Jumat Kliwon</option><option value="sabtu-legi">Sabtu Legi</option><option value="sabtu-pahing">Sabtu Pahing</option><option value="sabtu-pon">Sabtu Pon</option><option value="sabtu-wage">Sabtu Wage</option><option value="sabtu-kliwon">Sabtu Kliwon</option><option value="minggu-legi">Minggu Legi</option><option value="minggu-pahing">Minggu Pahing</option><option value="minggu-pon">Minggu Pon</option><option value="minggu-wage">Minggu Wage</option><option value="minggu-kliwon">Minggu Kliwon</option></select><button>Lihat arti</button></form><div aria-live="polite"></div></details>
<details id="hitung"><summary><img src="/images/timeline.webp" alt="">Hitung mundur hari besar</summary><form data-fn="countdown"><select name="a" aria-label="Hari besar"><option value="lebaran">Lebaran</option><option value="idul-fitri">Idul Fitri</option><option value="idul-adha">Idul Adha</option><option value="natal">Natal</option><option value="tahun-baru">Tahun Baru</option><option value="imlek">Imlek</option><option value="nyepi">Nyepi</option><option value="waisak">Waisak</option><option value="kemerdekaan">Kemerdekaan</option><option value="maulid-nabi">Maulid Nabi</option></select><button>Hitung</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/kalkulator.webp" alt="">Hitung hari kerja</summary><form data-fn="workdays"><input type="date" name="a" aria-label="Mulai" required><input type="date" name="b" aria-label="Selesai" required><button>Hitung</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/kalender.webp" alt="">Hitung umur</summary><form data-fn="age"><input type="date" name="a" aria-label="Tanggal lahir" required><input type="date" name="b" aria-label="Dihitung per (opsional)"><button>Hitung umur</button></form><div aria-live="polite"></div></details>
<details id="emas"><summary><img src="/images/antam.svg" alt="">Harga emas</summary><form data-fn="gold"><select name="a" aria-label="Sumber"><option value="logammulia">Logam Mulia</option><option value="galeri24">Galeri 24</option></select><button>Lihat harga</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/kalender.webp" alt="">Ringkasan tahun</summary><form data-fn="calendarYear"><input type="number" name="a" min="2025" max="2028" value="2027" aria-label="Tahun" required><button>Lihat tahun</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/kalender.webp" alt="">Ringkasan bulan</summary><form data-fn="calendarMonth"><input type="number" name="a" min="2025" max="2028" value="2027" aria-label="Tahun" required><input type="number" name="b" min="1" max="12" value="1" aria-label="Bulan" required><button>Lihat bulan</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/libur.webp" alt="">Unduh kalender (ICS)</summary><form data-fn="ics"><input type="number" name="a" min="2025" max="2028" value="2027" aria-label="Tahun" required><select name="b" aria-label="Kategori"><option value="holidays">Libur nasional</option><option value="collectiveLeave">Cuti bersama</option><option value="longWeekends">Long weekend</option></select><button>Buat tautan</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/libur.webp" alt="">Apakah hari ini libur?</summary><form data-fn="isHoliday"><button>Cek</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/weton.webp" alt="">Weton dari tanggal</summary><form data-fn="wetonDate"><input type="date" name="a" aria-label="Tanggal" required><button>Cek weton</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/timeline.webp" alt="">Peringatan hari ini</summary><form data-fn="observancesToday"><button>Lihat</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/timeline.webp" alt="">Daftar hari peringatan</summary><form data-fn="observances"><button>Lihat daftar</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/timeline.webp" alt="">Detail peringatan</summary><form data-fn="observance"><input name="a" aria-label="Slug dari daftar peringatan" placeholder="Slug dari daftar peringatan" required><button>Lihat detail</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/timeline.webp" alt="">Peringatan per tahun</summary><form data-fn="observanceYear"><input name="a" aria-label="Slug dari daftar peringatan" placeholder="Slug dari daftar peringatan" required><input type="number" name="b" min="2025" max="2028" value="2027" aria-label="Tahun" required><button>Lihat tanggal</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/konversi-tanggal.webp" alt="">Tambah atau kurangi hari</summary><form data-fn="dateAdd"><input type="date" name="a" aria-label="Tanggal" required><input type="number" name="b" aria-label="Jumlah hari" placeholder="Jumlah hari" required><button>Hitung</button></form><div aria-live="polite"></div></details>
<details><summary><img src="/images/konversi-tanggal.webp" alt="">Selisih dua tanggal</summary><form data-fn="dateDiff"><input type="date" name="a" aria-label="Mulai" required><input type="date" name="b" aria-label="Selesai" required><button>Hitung</button></form><div aria-live="polite"></div></details>
<section><h2>Apa gunanya?</h2><ul>
<li>Merencanakan liburan dan pengajuan cuti dari daftar libur dan long weekend.</li>
<li>Mencari tanggal Hijriah, Jawa, dan weton untuk acara keluarga.</li>
<li>Menghitung hari kerja untuk tenggat proyek, serta umur dan sisa hari menuju hari besar.</li>
<li>Memantau harga emas sebelum membeli atau menjual.</li></ul></section>`),
  "developer.html": shell("Developer | kalenderindo", `<section class="center">
<img class="avatar" src="/images/developer.jpg" alt="Foto profil Hanz Dev Official" width="160" height="160">
<h1>Hanz Dev Official</h1><p>Developer kalenderindo</p>
<div class="actions"><a class="button" href="https://t.me/hanzdevoffc" target="_blank" rel="noopener">Telegram</a><a class="button" href="mailto:hanzzcodee@gmail.com">Email</a></div>
<p>hanzzcodee@gmail.com</p></section>
<section class="center"><h2>Dukung developer</h2><p>Pindai QR ini atau buka Saweria.</p>
<img class="qr" src="/images/qr-saweria.jpg" alt="QR Saweria hanzreally" width="900" height="896">
<p><a class="button coffee" href="https://saweria.co/hanzreally" target="_blank" rel="noopener"><img src="/images/coffee.svg" alt="" width="20" height="20">Traktir kopi</a></p></section>`),
  "404.html": shell("Halaman tidak ditemukan | kalenderindo", `<section class="center"><h1>404</h1><h2>Halaman tidak ditemukan</h2><p>Alamatnya salah ketik atau halamannya sudah dipindah.</p><a class="button" href="/">Kembali ke beranda</a></section>`)
};
