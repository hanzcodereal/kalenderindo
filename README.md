<p align="center"><img src="public/images/icon.png" alt="Logo kalenderindo" width="128"></p>

# kalenderindo

Web kalender Indonesia berbasis TypeScript dan Vercel Functions. Developer: **Hanz Dev Official**.

## Kegunaan
| Fitur | Guna |
| --- | --- |
| Hari ini | Tanggal Masehi, Hijriah, Jawa, weton, zodiak, shio, fase bulan |
| Libur | Libur nasional, cuti bersama, long weekend 2025-2028 (2028 masih prediksi) |
| Cek tanggal | Detail penanggalan untuk satu tanggal |
| Arti weton | Neptu dan watak 35 kombinasi weton |
| Hitung mundur | Sisa hari menuju Lebaran, Natal, Imlek, dan lainnya |
| Hari kerja | Jumlah hari kerja antara dua tanggal |
| Umur | Umur dalam tahun, bulan, hari |
| Harga emas | Harga dari Logam Mulia atau Galeri 24 |

| Kalender | Ringkasan tahun dan bulan, unduhan ICS |
| Peringatan | Hari ini, daftar, detail, dan tanggal per tahun |
| Tanggal | Weton dari tanggal, tambah hari, selisih hari |

## Struktur
| Berkas | Isi |
| --- | --- |
| `src/pages.ts` | Beranda, developer, dan 404 |
| `src/main.ts` | Kalender bulanan, libur berikutnya, dan form fitur |
| `src/render.ts` | Mengubah data menjadi tampilan yang mudah dibaca |
| `build.ts` | Membuat hasil jadi di folder `dist` |
| `src/style.css` | Tema warna dan huruf dari kalenderindo.id |
| `lib/kalenderindo.ts` | Scraper data kalenderindo.id |
| `api/data.ts` | Endpoint `/api/data?fn=...`, perantara browser ke scraper |
| `public/images` | Ikon, foto profil, QR |
| `vercel.json` | Konfigurasi deploy |

## Endpoint
`fn`: `today`, `year`, `date`, `weton`, `countdown`, `gold`, `workdays`, `age`, `calendarYear`, `calendarMonth`, `ics`, `isHoliday`, `wetonDate`, `observancesToday`, `observances`, `observance`, `observanceYear`, `dateAdd`, `dateDiff`. Parameter isian: `a` dan `b`.

## Deploy ke Vercel
1. Ekstrak zip, lalu unggah isinya ke repositori GitHub.
2. Di vercel.com pilih **Add New > Project**, lalu impor repositori itu.
3. Biarkan pengaturan bawaan dan klik **Deploy**.

Lewat terminal: `npm i -g vercel` lalu `vercel --prod`.

## Menjalankan di komputer
`npm install`, lalu `npx vercel dev`. 

## Kontak
- Telegram: https://t.me/hanzdevoffc
- Email: hanzzcodee@gmail.com
- Dukung: https://saweria.co/hanzreally
