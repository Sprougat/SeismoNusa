# SeismoNusa

**Dashboard Visualisasi Interaktif Persebaran dan Karakteristik Gempa Bumi di Indonesia Tahun 2023–2025**

Interactive Geospatial Analytics of Earthquakes in Indonesia 2023–2025  
CAK4XBB3 · Data Visualization · Faculty of Informatics · Telkom University

SeismoNusa menyajikan arsip gempa USGS sebagai atlas interaktif berbahasa Indonesia dan Inggris. Pengguna dapat menelusuri satu gempa, membandingkan dua periode, atau memeriksa kejadian di dalam area yang digambar sendiri. Analisis bersifat deskriptif. Katalog ini tidak menyediakan peringatan dini atau prediksi risiko.

## Menjalankan situs

Gunakan Node.js 22 atau lebih baru. Dari direktori yang berisi `index.html`, jalankan perintah berikut.

```powershell
npm.cmd start
```

Buka [atlas lokal](http://127.0.0.1:4173/#/). Pada macOS atau Linux gunakan `npm start`. Alternatifnya, jalankan `node tools/serve.cjs`. Server bawaan hanya mendengarkan di loopback. Hentikan dengan Ctrl+C. Port dapat diubah lewat variabel lingkungan `PORT`.

Tidak ada proses kompilasi untuk menjalankan situs. Aset hasil olahan dan pustaka sudah disertakan. Gunakan server HTTP karena modul ES dan permintaan GeoJSON memerlukan origin web. Pada localhost atau HTTPS, service worker mengisi cache luring di latar setelah tampilan awal muncul. Tunggu sampai pengisian selesai sebelum memutus jaringan. Jika Chart.js CDN tidak dapat dimuat, situs memakai berkas lokal identik.

## Menjelajahi arsip

| Halaman | Kegunaan |
| --- | --- |
| [Atlas](http://127.0.0.1:4173/#/) | Sorot pulau atau pilih nama wilayah. Buka cerita, geser foto, gunakan panah atau Esc. Angka di atlas dan cerita mencakup seluruh arsip. |
| [Ringkasan](http://127.0.0.1:4173/#/overview) | Enam indikator, peta, grafik, lima gempa terkuat, lima catatan terakhir dan temuan. Seret panel atau pakai kontrol lebar dan urutan. |
| [Peta](http://127.0.0.1:4173/#/map) | Titik, kepadatan, klaster, globe, hiposenter, linimasa dan dua peta dengan pembatas. Ubah warna, perbesar dan klik titik untuk detail. |
| [Analisis](http://127.0.0.1:4173/#/analytics) | Tab waktu, magnitudo, kedalaman, wilayah, statistik dan korelasi. |
| [Perbandingan](http://127.0.0.1:4173/#/comparison) | Dua pilihan independen, tabel selisih, distribusi, tren dan peta yang dapat digeser atau disandingkan. |
| [Data](http://127.0.0.1:4173/#/data) | Cari, urutkan dengan Shift+klik, atur kolom, pilih baris dan buka catatan asli. |
| [Laporan](http://127.0.0.1:4173/#/reports) | Pilih cakupan, unduh data atau susun pratinjau dan cetak ke PDF. |
| [Tentang](http://127.0.0.1:4173/#/about) | Kualitas data, kamus, metode, batasan, sumber dan kredit. |

- **Pintasan** · Ctrl+K atau ⌘+K membuka pencarian perintah, ID, lokasi, wilayah, tampilan tersimpan dan koordinat dalam urutan lintang, bujur. Gunakan ↑, ↓ dan Enter. Bantuan dan tur tersedia di bagian bawah halaman.
- **Filter** · Tahun tunggal mengganti syarat waktu sebelumnya. Filter lanjutan menerima beberapa tahun, bulan, triwulan, semester, jam UTC, tanggal inklusif, rentang angka, kelas, jenis magnitudo, zona, wilayah, teks, dan ID. Beberapa tahun digabung dengan logika ATAU. Antarkolom berlaku DAN. Hapus satu syarat lewat chip. Klik bulan pada grafik untuk menyaring semua halaman analisis.
- **Grafik** · Klik legenda untuk mengubah visibilitas lokal. Seret rentang untuk memperbesar, Shift+seret untuk menggeser, Ctrl+roda mouse untuk zoom. Buka menu tiga titik untuk PNG, layar penuh, reset, dan perubahan jenis bila didukung. Tabel nilai tersedia pada panel grafik utama. Warna legenda peta menjadi filter global.
- **Spasial** · Persegi panjang membutuhkan dua sudut, poligon minimal tiga titik lalu Selesai, radius satu pusat dan jarak dalam km. Ikon pensil menyunting koordinat. Pilih Statistik area untuk melihat hasil, menyimpan area atau mengekspor. Simpan dua area sebelum membandingkan. Penggaris memakai dua titik.
- **3D dan waktu** · Seret globe atau bidang untuk memutar. Pada kedalaman, skala vertikal dapat diatur dan irisan menampilkan episentrum dalam ±0,5° dari lintang pilihan. Putar menurut hari, minggu atau bulan. Gunakan mode kumulatif atau interval saat ini. Sorot M ≥ 6 mengikuti gempa terkuat yang memenuhi syarat dalam interval. Riak hanya menandai pilihan.
- **Penyimpanan** · Hash URL memuat filter, geometri, tab, mode, ID terpilih, dan kamera bila tersedia. Tema, bahasa, format, waktu tampilan, penanda, sesi terakhir, area bernomor, tata letak dan tampilan bernama tersimpan di localStorage per browser. Pilihan baris bersifat sementara. URL tanpa hash melanjutkan sesi, `#/` membuka atlas.
- **Gerak** · Pembukaan singkat dapat dilewati dan diputar ulang. Garis pantai, indikator wilayah, angka, grafik dan panel cerita menggunakan animasi CSS, Canvas dan requestAnimationFrame. Pengaturan animasi menghormati preferensi pengurangan gerak sistem secara bawaan.

## Sumber dan integritas

Berkas asli `USGS_Indonesia_2023-2025_M4p5.json` disimpan di akar. Aplikasi mengambil salinan identik [data/earthquakes.geojson](data/earthquakes.geojson). Nilai pemeriksaan SHA-256 kedua berkas adalah `CBE7C494E909364D24DD6148417B4E345C563D7A9BA03FA3D0F886B719A9D94D`.

Sumber utama adalah [katalog USGS](https://earthquake.usgs.gov/earthquakes/search/) dan [dokumentasi FDSN](https://earthquake.usgs.gov/fdsnws/event/1/). [Kueri awal](https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=2023-01-01T00:00:00&endtime=2025-12-31T23:59:59.999&minlatitude=-12&maxlatitude=7&minlongitude=94&maxlongitude=142&minmagnitude=4.5&eventtype=earthquake&orderby=time) didokumentasikan di metadata. Situs tidak mengirim permintaan untuk memperbarui katalog.

| Pemeriksaan | Hasil |
| --- | ---: |
| Hasil kueri awal menurut metadata | 2.700 |
| Dikecualikan saat seleksi asal | 594 |
| Kejadian valid dan ID unik | 2.106 |
| Duplikat, koordinat atau waktu tidak valid | 0 |
| 2023 / 2024 / 2025 dalam UTC | 799 / 620 / 687 |
| Bulan teramati | 36 |
| Magnitudo | 4,5 hingga 7,6 |
| Kedalaman | 3,291 hingga 650,655 km |

### Metode geografis

Koordinat GeoJSON berurutan bujur, lintang WGS84 dan kedalaman dalam km. Metadata mencatat uji titik dalam poligon pada daratan, laut teritorial 12 mil laut lalu perairan kepulauan. Bagian ZEE di luar wilayah tersebut dikecualikan. Geometri laut teritorial telah diperbaiki dengan `buffer(0)` pada pemrosesan awal. Aplikasi mempertahankan seleksi negara, zona dan nama lokasi asli. Sebuah kota acuan USGS dapat berada di negara tetangga.

- Batas asli berasal dari [geoBoundaries gbOpen Indonesia ADM0](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM0/geoBoundaries-IDN-ADM0.geojson) · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) / Wambacher · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Flanders Marine Institute (2023), Marine Regions v4 · [laut teritorial 49204](https://www.marineregions.org/gazetteer.php?id=49204&p=details) dan [perairan kepulauan 49590](https://www.marineregions.org/gazetteer.php?id=49590&p=details) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Lima kelompok editorial menggunakan gabungan poligon provinsi [Natural Earth Admin 1 1:10 juta](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_1_states_provinces.geojson) dalam [regions.geojson](data/regions.geojson). Kode provinsi yang digabung tercantum dalam properti `codes`. Kelompok ini tidak dimaksudkan sebagai batas administrasi atau batas maritim resmi.
- Untuk setiap episentrum, Turf menguji poligon kepulauan. Jika tidak ada yang memuat titik, algoritma mencari segmen pantai terdekat pada bidang lokal dengan faktor cos(lintang) untuk bujur. Penyederhanaan garis pantai dapat memengaruhi pulau kecil dan selat. Zona sumber disimpan terpisah. Setiap ID hanya masuk satu wilayah.

| Kelompok analisis | Kejadian |
| --- | ---: |
| Sumatra | 261 |
| Jawa, Bali & Nusa Tenggara | 234 |
| Kalimantan | 8 |
| Sulawesi | 412 |
| Maluku & Papua | 1.191 |

Atlas dan peta 2D memakai proyeksi equirectangular. Jarak dan radius menggunakan Haversine melalui Turf. Pada globe, lintang dan bujur dikonversi menjadi koordinat bola. Pada bidang kedalaman, satu derajat acuan setara sekitar 111,195 km. Nilai sumbu vertikal negatif berasal dari kedalaman nyata dikalikan faktor yang ditampilkan. Titik penanda wilayah pada atlas merupakan acuan navigasi.

### Metode statistik

Waktu analitis selalu UTC. WIB, WITA dan WIT menambahkan 7, 8 dan 9 jam untuk tampilan detail. Frekuensi harian membagi jumlah kejadian dengan hari kalender yang dipilih, termasuk hari tanpa kejadian dan 29 Februari 2024. Perbandingan periode mengganti filter waktu global, sedangkan perbandingan wilayah atau area hanya mengganti syarat yang dibandingkan. Selisih adalah B − A, perubahan relatif adalah 100 × (B − A) / A. Jika A nol, persentase ditampilkan sebagai garis. Frekuensi tidak dinormalisasi luas area.

Kelas M memiliki batas bawah inklusif 4,5, 5, 5,5, 6, 6,5 dan 7. Batas atas setiap kelas eksklusif. Kedalaman dangkal <70 km, menengah 70–<300 km, dalam ≥300 km. Histogram kedalaman menggunakan interval 50 km. Kategori pada peta, grafik dan filter menggunakan model yang sama.

Simpangan baku memakai pembagi N. Kuantil menggunakan interpolasi linear pada indeks (N−1)p. Median = P50, Q1 = P25, Q3 = P75, IQR = Q3 − Q1. Diagram kotak membentang dari minimum hingga maksimum. Pearson r memakai pasangan magnitudo dan kedalaman yang valid. Varians nol menghasilkan nilai tak terdefinisi. Korelasi tidak menunjukkan sebab akibat. Sumber memakai beberapa jenis magnitudo dan tidak dilakukan konversi skala. Nilai kosong dipertahankan, termasuk `felt` yang kosong pada 1.844 kejadian. Nilai nol tetap sah.

## Format keluaran

CSV, JSON dan XLSX menyertakan ID serta kolom turunan. GeoJSON mempertahankan struktur Feature asli untuk ID terpilih. Pilihan ekspor mencakup seluruh arsip, seluruh hasil filter, pilihan baris lintas halaman, atau seluruh kejadian dalam geometri aktif. Pilihan area saja mengabaikan filter nonspasial. Gunakan hasil filter untuk irisan semua kriteria. Pencarian tabel bersifat lokal, gunakan Pilih hasil untuk mengekspor temuannya.

Simpan grafik atau peta lokal sebagai PNG. Pratinjau laporan dapat memuat judul, tanggal, cakupan, statistik, observasi, grafik pilihan, peta dan sumber. Gunakan **Cetak / Simpan PDF** dan pilih tujuan PDF di browser. Tata letak akhir mengikuti mesin cetak dan ukuran kertas.

## Arsitektur dan pengujian

Lihat [perbandingan performa](PERFORMANCE.md) untuk waktu muat, filter, pencarian, zoom, pemeriksaan tampilan dan cara mengulang pengukuran.

- `index.html`, `style.css` dan `app.js` menyediakan antarmuka statis HTML5, CSS3, JavaScript ES modules, navigasi hash serta daur hidup tampilan.
- `js/model.js` memvalidasi GeoJSON, mengelompokkan wilayah dan menghitung statistik. `js/core.js`, `js/config.js` dan `js/controls.js` memusatkan status, teks, preferensi dan kontrol.
- `js/regions.js` memverifikasi `data/region-index.json`. Jika indeks tidak tersedia atau tidak sesuai, `js/region-worker.js` mengelompokkan ulang kejadian di latar. Cache statistik mengikuti hasil filter yang aktif.
- `js/atlas.js`, `js/map.js` dan `js/scene.js` menangani SVG, Canvas 2D dan WebGL. `js/heat.js` menghitung intensitas heatmap dan menyimpan lapisan untuk pergeseran saat seluruh kejadian tetap terlihat. Three.js dimuat ketika membuka 3D. Tanpa WebGL2, aplikasi kembali ke peta titik.
- `js/charts.js` menggunakan [Chart.js 4.4.9 lewat CDN](https://cdn.jsdelivr.net/npm/chart.js@4.4.9/dist/chart.umd.js) dengan pemeriksaan integritas. `js/pages.js`, `js/compare.js` dan `js/exports.js` mengatur panel, komparasi dan ekspor. `sw.js` menyimpan aset statis lokal untuk akses luring.
- `vendor/` menyertakan Chart.js, Three.js dan OrbitControls, fungsi Turf, ikon Lucide, fflate dan [lisensi pustaka](vendor/LICENSES.txt). Font lokal Source Sans 3 dan IBM Plex Mono memakai SIL Open Font License.

Untuk menjalankan tes, pasang dependensi pengembangan dengan `npm.cmd ci`, jalankan server di satu terminal dan perintah di bawah pada terminal lain. Tes UI memakai Playwright dan Microsoft Edge. Gunakan variabel `CHANNEL=chrome` bila Google Chrome tersedia sebagai alternatif.

```powershell
npm.cmd test
npm.cmd run test:ui
node tests/flows.cjs
node tests/updates.cjs
node tests/offline.cjs
npm.cmd run profile -- current
node tests/map-performance.cjs map-current --paced
node tests/snap.cjs atlas:1440:810 atlas:390:844
```

Pengujian di Microsoft Edge dengan Playwright berhasil untuk sembilan ukuran layar, empat format data, peta 2D dan 3D, serta pemuatan ulang luring. Sepuluh tes model lulus. Tes model memeriksa identitas sumber, statistik, partisi semua kejadian, filter, kalender, koordinat, geometri dan ekspor. Tes browser memeriksa navigasi, interaksi utama, tujuh mode peta, unduhan dan lebar halaman di sembilan ukuran. Hasil tangkapan layar berada di `tests/output/` dan tidak ikut publikasi. Pengujian dengan emulasi sentuh dan WebGL perangkat lunak tidak menggantikan pengujian perangkat fisik.

### Aset dan kredit

Relief dan kontur laut diolah dari [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) dengan resolusi zoom 6. Kredit mencakup Mapzen, ETOPO1 dari NOAA, GMTED2010 dan SRTM dari USGS, serta © Commonwealth of Australia (Geoscience Australia) 2017. Lihat [daftar atribusi](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Daratan dunia memakai world-atlas dan [Natural Earth, domain publik](https://www.naturalearthdata.com/about/terms-of-use/). Motif garis di sudut, simbol gelombang dan riak penanda bersifat dekoratif.

Foto berikut diperkecil, dikonversi menjadi WebP dan ditampilkan dengan pemotongan sesuai layar atau bentuk pulau. Versi turunan CC BY-SA tetap menggunakan [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

| Lokasi | Foto dan pembuat | Lisensi |
| --- | --- | --- |
| Danau Toba | [Colourportal](https://commons.wikimedia.org/wiki/File:View_of_Lake_Toba.jpg) | Domain publik |
| Bromo dan Semeru | [Vberger](https://commons.wikimedia.org/wiki/File:Bromo-semeru-sunrise-landscape.jpg) | Domain publik |
| Sungai Sekonyer | [Charlsmile](https://commons.wikimedia.org/wiki/File:Sekonyer_River_at_Tanjung_Puting_National_Park.jpg) | CC BY-SA 4.0 |
| Karst Rammang-Rammang | [Mamansukirman06](https://commons.wikimedia.org/wiki/File:KARST_RAMMANG-RAMMANG.jpg) | CC BY-SA 4.0 |
| Piaynemo | [Rizalubun](https://commons.wikimedia.org/wiki/File:Pulau_Piaynemo,_Raja_Ampat.jpg) | CC BY-SA 4.0 |

Arah visual mengacu pada [Carbonmap dari MotionSites](https://www.motionsites.ai/design/halden-stories). Kode, logo dan tata letak SeismoNusa dibuat untuk proyek ini. Foto diam digunakan tanpa simulasi gerak lanskap. Peta dasar lokal tersedia dalam gaya atlas, terang, gelap dan medan. Citra satelit dan video tidak disertakan.

Jalankan `npm.cmd run optimize` bila katalog, bentuk daratan atau berkas `assets/relief.webp` berubah. Perintah lokal ini membuat ulang indeks wilayah dan `assets/land.webp` dari berkas proyek tanpa mengubah sumber USGS. Jika algoritme klasifikasi diubah, sesuaikan juga nilai `algorithm` di `js/regions.js`.

Untuk mereproduksi aset, simpan sumber geometri Natural Earth Admin 1 di `tools/cache/admin.json` dan jalankan `npm.cmd run prepareAssets`. Skrip `tools/terrain.cjs` mengambil ubin elevasi untuk `tools/relief.cjs`. Skrip `tools/photos.cjs` menyiapkan foto yang belum ada. Skrip ini hanya perlu dijalankan untuk regenerasi aset visual. Skrip tidak mengunduh atau mengganti catatan gempa.

## GitHub dan Vercel

1. Isi `project.team` dengan daftar nama dan NIM yang benar serta `project.repository` dengan URL repositori di [js/config.js](js/config.js). Nilai awal sengaja kosong.
2. Gunakan direktori ini sebagai akar repositori tersendiri. Pastikan `git rev-parse --show-toplevel` menunjuk ke folder proyek sebelum menambahkan berkas. Sertakan kedua data gempa, semua aset hasil olahan, `vendor`, sumber, konfigurasi dan tes. Abaikan cache, hasil tes lokal, dan `node_modules`.
3. Untuk GitHub Pages, pilih branch dan folder akar sebagai sumber. Referensi relatif dan rute hash mendukung subdirektori proyek.
4. Untuk Vercel, impor repositori dan gunakan preset **Other**. Direktori keluaran adalah `.` dan tidak diperlukan build. Konfigurasi ada di [vercel.json](vercel.json). Periksa atlas, tautan langsung `#/map`, pengunduhan GeoJSON, dan akses luring setelah pemasangan service worker. Naikkan versi cache di `sw.js` setiap merilis perubahan pada kode, data atau aset yang disimpan di cache. Service worker mengutamakan salinan lokal hingga versi berubah.

Proyek ini tidak memiliki backend, basis data, token atau URL publik bawaan.

