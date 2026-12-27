# SeismoNusa

**Dashboard Visualisasi Interaktif Persebaran dan Karakteristik Gempa Bumi di Indonesia Tahun 2023–2025**

**[Buka SeismoNusa](https://seismonusa.vercel.app/)**

CAK4XBB3 · Data Visualization · Faculty of Informatics · Telkom University

**Anggota Kelompok**

| Nama | NIM |
| --- | --- |
| Rafaldo Al Maqdis | 2311102099 |
| Ja'far Suryadi    | 2311102101 |
| Naufal Zaki       | 2311102120 |
| Amelia Azmi       | 2311102135 |

SeismoNusa memetakan **2.106 gempa dengan magnitudo ≥ 4,5** dari arsip USGS. Telusuri satu kejadian, gambar area di peta, lalu bandingkan frekuensi dan kedalaman gempa antarwilayah atau antarperiode. Antarmuka tersedia dalam bahasa Indonesia dan Inggris.

[Mulai cepat](#mulai-cepat) · [Panduan eksplorasi](#panduan-eksplorasi) · [Data dan metode](#data-dan-metode) · [Pengujian](#pengujian) · [Publikasi](#publikasi) · [Performa](PERFORMANCE.md)

![Halaman Atlas SeismoNusa dengan peta Indonesia, lima wilayah interaktif, dan ringkasan arsip gempa](assets/atlas-preview.webp)

> Arsip ini mencakup 1 Januari 2023 hingga 31 Desember 2025 dalam UTC. Gunakan hasilnya untuk analisis historis. Aplikasi tidak memantau gempa secara langsung, memprediksi kejadian, atau mengeluarkan peringatan dini.

## Mulai cepat

Gunakan Node.js 22 atau lebih baru. Jika memakai arsip ZIP, ekstrak terlebih dahulu. Buka terminal di folder yang berisi `index.html` dan jalankan server lokal.

```sh
node tools/serve.cjs
```

Buka [Atlas SeismoNusa](http://127.0.0.1:4173/#/) dan hentikan server dengan **Ctrl+C** setelah selesai. Perintah yang setara adalah `npm.cmd start` di PowerShell atau `npm start` di macOS dan Linux.

Situs siap dijalankan tanpa instalasi dependensi, kompilasi, basis data, atau kunci API. Server bawaan hanya menerima koneksi dari komputer lokal. Gunakan alamat HTTP di atas karena modul JavaScript dan data GeoJSON perlu dimuat melalui server.

### Contoh analisis dalam tiga langkah

**Di mana gempa bermagnitudo 6 atau lebih tercatat pada 2025?** Tautan berikut langsung membuka pilihan yang dimaksud saat server lokal aktif.

1. Buka [Ringkasan 2025](http://127.0.0.1:4173/#/overview?years=%5B2025%5D). Total tahun tersebut adalah **687 kejadian**.
2. Buka [Peta Kepadatan dengan Min M 6](http://127.0.0.1:4173/#/map?mode=heat&years=%5B2025%5D&minMag=6). Tersisa **11 kejadian**. Beralih ke mode **Titik** untuk memeriksa lokasi setiap episentrum.
3. Buka [Data dengan filter yang sama](http://127.0.0.1:4173/#/data?years=%5B2025%5D&minMag=6). Lanjutkan ke **Laporan** dan pilih **Hasil filter** untuk mengunduh 11 catatan tersebut.

## Panduan eksplorasi

| Halaman | Yang dapat dilakukan |
| --- | --- |
| [Atlas](http://127.0.0.1:4173/#/) | Pilih satu dari lima wilayah untuk membuka cerita dan statistik seluruh arsip. Geser foto atau gunakan tombol panah dan Esc. |
| [Ringkasan](http://127.0.0.1:4173/#/overview) | Periksa enam indikator, pratinjau peta, grafik, lima gempa terkuat dan lima kejadian terakhir. Atur urutan dan lebar panel. |
| [Peta](http://127.0.0.1:4173/#/map) | Jelajahi tujuh mode, ukur jarak, gambar area, buka detail gempa, dan simpan peta sebagai PNG. |
| [Analisis](http://127.0.0.1:4173/#/analytics) | Pelajari pola waktu, kalender kejadian, distribusi magnitudo dan kedalaman, wilayah, statistik deskriptif, dan korelasi. |
| [Perbandingan](http://127.0.0.1:4173/#/comparison) | Bandingkan dua periode, wilayah, atau area tersimpan melalui tabel selisih, tren, distribusi, dan peta. |
| [Data](http://127.0.0.1:4173/#/data) | Cari catatan, atur kolom, urutkan beberapa kolom dengan Shift+klik, dan pilih baris lintas halaman. |
| [Laporan](http://127.0.0.1:4173/#/reports) | Unduh data, susun grafik dan peta untuk laporan, lalu cetak atau simpan sebagai PDF. |
| [Tentang](http://127.0.0.1:4173/#/about) | Periksa kamus data, metode, kualitas arsip, sumber, dan kredit proyek. |

### Tujuh mode peta

| Mode | Cara membaca tampilan |
| --- | --- |
| Titik | Ukuran penanda mengikuti magnitudo. Warna dapat mewakili tahun, kelas magnitudo, kelas kedalaman, atau zona. |
| Kepadatan | Warna menunjukkan konsentrasi relatif episentrum di layar. Hasil berubah saat skala peta berubah. Setiap kejadian memiliki bobot yang sama. |
| Klaster | Angka pada kelompok menunjukkan jumlah kejadian. Pilih kelompok untuk memperbesar peta. |
| Globe 3D | Putar bumi untuk melihat sebaran episentrum dari sudut pandang lain. |
| Kedalaman 3D | Amati hiposenter, ubah skala vertikal, atau tampilkan irisan ±0,5° dari lintang pilihan. |
| Linimasa | Putar kejadian per hari, minggu, atau bulan. Pilih satu interval atau akumulasi sejak awal periode. Aktifkan **Sorot M ≥ 6** untuk mengikuti gempa terkuat yang memenuhi ambang dalam interval. |
| Peta ganda | Geser pembatas untuk membandingkan dua tahun. Tahun A dan B menggantikan filter waktu global. |

Pada ponsel, geser dengan satu jari dan cubit dengan dua jari untuk memperbesar atau memperkecil peta 2D. Pilihan peta dasar mencakup atlas, terang, gelap, dan medan. Jika WebGL2 tidak tersedia, aplikasi kembali ke peta titik.

### Filter, pintasan, dan animasi

- **Filter global** berlaku di halaman dashboard. Beberapa tahun digabung dengan logika ATAU, sedangkan syarat antarkolom digabung dengan DAN. Memilih satu tahun dari bilah cepat mengganti syarat waktu sebelumnya. Hapus satu syarat melalui label filter aktif.
- **Grafik** mendukung pemilihan periode, pembesaran dengan menyeret, dan pergeseran dengan Shift+seret. Buka menu grafik untuk mengatur ulang tampilan atau menyimpan PNG. Legenda grafik mengubah tampilan grafik tersebut. Legenda kategori pada peta mengubah filter global.
- **Seleksi area** menggunakan dua sudut persegi panjang, minimal tiga titik poligon, atau pusat dan radius dalam km. Buka **Statistik area** untuk memeriksa atau menyimpan pilihan. Simpan dua area untuk membandingkannya. Gunakan penggaris untuk mengukur jarak antara dua titik.
- **Pencarian** dibuka dengan Ctrl+K atau ⌘+K. Masukkan lokasi, ID, wilayah, nama tampilan, atau koordinat dalam urutan lintang lalu bujur. Gunakan tombol panah dan Enter untuk memilih hasil.
- **Animasi** meliputi pembuka yang dapat dilewati dan diputar ulang, garis pantai, transisi Ringkasan ke Peta, panel cerita, dan pemutaran linimasa. Riak pada peta menandai pilihan. Pengaturan gerak bawaan mengikuti preferensi pengurangan gerak sistem.
- **Berbagi** menggunakan URL yang menyimpan filter, geometri, tab, mode, dan kamera jika tersedia. Bahasa, tema, format, penanda, area tersimpan, tata letak, dan tampilan bernama disimpan di `localStorage` browser. Pilihan baris bersifat sementara. Alamat tanpa fragmen melanjutkan sesi terakhir, sedangkan `#/` membuka Atlas.

### Ekspor

| Keluaran | Isi |
| --- | --- |
| CSV, JSON, XLSX | ID kejadian dan kolom data, termasuk hasil perhitungan aplikasi. |
| GeoJSON | Objek `Feature` asli untuk kejadian dalam cakupan ekspor. |
| PNG | Gambar grafik atau peta. Heatmap diekspor pada resolusi penuh, termasuk saat zoom berlangsung. |
| PDF | Pratinjau laporan dengan judul, tanggal, statistik, grafik, peta, dan sumber. Klik **Cetak / Simpan PDF**, lalu pilih tujuan PDF di dialog cetak browser. |

Pilih seluruh arsip, hasil filter, baris terpilih, atau seluruh area pilihan. **Seluruh area pilihan** mengabaikan filter lain. Gunakan **Hasil filter** jika tahun, magnitudo, atau syarat lain harus tetap berlaku di dalam area. Pencarian tabel hanya berlaku di tabel. Gunakan **Pilih hasil** untuk mengekspor hasil pencarian sebagai baris terpilih.

## Data dan metode

### Sumber dan integritas

Repositori menyimpan [berkas asli USGS](USGS_Indonesia_2023-2025_M4p5.json) dan [salinan GeoJSON yang dibaca aplikasi](data/earthquakes.geojson). Isi kedua berkas identik. Tes model memeriksa kesesuaian sumber serta keunikan ID.

**SHA-256 kedua berkas**

```text
CBE7C494E909364D24DD6148417B4E345C563D7A9BA03FA3D0F886B719A9D94D
```

Sumber utama adalah [katalog USGS](https://earthquake.usgs.gov/earthquakes/search/) dan [dokumentasi FDSN](https://earthquake.usgs.gov/fdsnws/event/1/). [Kueri awal](https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=2023-01-01T00:00:00&endtime=2025-12-31T23:59:59.999&minlatitude=-12&maxlatitude=7&minlongitude=94&maxlongitude=142&minmagnitude=4.5&eventtype=earthquake&orderby=time) didokumentasikan di metadata. Situs tidak mengirim permintaan untuk memperbarui katalog.

| Pemeriksaan | Hasil |
| --- | ---: |
| Hasil kueri awal menurut metadata | 2.700 |
| Di luar cakupan setelah seleksi geografis | 594 |
| Kejadian valid dan ID unik | 2.106 |
| Duplikat, koordinat atau waktu tidak valid | 0 |
| 2023 / 2024 / 2025 dalam UTC | 799 / 620 / 687 |
| Bulan teramati | 36 |
| Daratan / perairan kepulauan / laut teritorial | 388 / 1.574 / 144 |
| Magnitudo | 4,5 hingga 7,6 |
| Kedalaman | 3,291 hingga 650,655 km |

### Metode geografis

GeoJSON menyimpan koordinat dalam urutan `[bujur, lintang, kedalaman]`. Bujur dan lintang memakai WGS84, sedangkan kedalaman dinyatakan dalam km. Metadata mencatat uji titik dalam poligon pada daratan, laut teritorial 12 mil laut lalu perairan kepulauan. Bagian ZEE di luar wilayah tersebut dikecualikan. Geometri laut teritorial telah diperbaiki dengan `buffer(0)` pada pemrosesan awal. Aplikasi mempertahankan seleksi negara, zona dan nama lokasi asli. Sebuah kota acuan USGS dapat berada di negara tetangga.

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

Enam kelas magnitudo dimulai pada **4,5**, **5**, **5,5**, **6**, **6,5** dan **7**. Nilai tepat di batas masuk ke kelas yang lebih tinggi. Misalnya, M 6,0 masuk ke kelas 6,0 hingga kurang dari 6,5. Kedalaman dangkal kurang dari 70 km, menengah mulai 70 hingga kurang dari 300 km, dan dalam mulai 300 km. Histogram kedalaman menggunakan interval 50 km. Kategori pada peta, grafik dan filter menggunakan model yang sama.

Simpangan baku memakai pembagi N. Kuantil menggunakan interpolasi linear pada indeks (N−1)p. Median = P50, Q1 = P25, Q3 = P75, IQR = Q3 − Q1. Diagram kotak membentang dari minimum hingga maksimum. Pearson r memakai pasangan magnitudo dan kedalaman yang valid. Varians nol menghasilkan nilai tak terdefinisi. Korelasi tidak menunjukkan sebab akibat. Sumber memakai beberapa jenis magnitudo dan tidak dilakukan konversi skala. Nilai kosong dipertahankan, termasuk `felt` yang kosong pada 1.844 kejadian. Nilai nol tetap sah.

## Arsitektur

Aplikasi statis ini menjalankan pemrosesan data dan visualisasi di browser. Node.js dipakai untuk server lokal, pengujian, dan penyiapan aset.

| Berkas | Peran |
| --- | --- |
| [index.html](index.html), [style.css](style.css), [app.js](app.js) | HTML5, CSS, modul JavaScript, navigasi berbasis fragmen URL, dan transisi halaman. |
| [js/config.js](js/config.js), [js/core.js](js/core.js), [js/controls.js](js/controls.js) | Konfigurasi proyek, bahasa, preferensi, pencarian, filter, dan status aplikasi. |
| [js/model.js](js/model.js), [js/regions.js](js/regions.js), [js/region-worker.js](js/region-worker.js) | Validasi, statistik, operasi spasial Turf, dan pemeriksaan [indeks wilayah](data/region-index.json). Jika indeks tidak cocok, aplikasi menghitung ulang klasifikasi melalui Web Worker bila tersedia. |
| [js/atlas.js](js/atlas.js), [js/map.js](js/map.js), [js/heat.js](js/heat.js), [js/scene.js](js/scene.js) | Atlas SVG, peta Canvas 2D, perhitungan kepadatan, dan tampilan WebGL2. Three.js dimuat saat mode 3D dibuka. |
| [js/pages.js](js/pages.js), [js/charts.js](js/charts.js), [js/compare.js](js/compare.js), [js/exports.js](js/exports.js) | Panel dashboard, grafik Chart.js, perbandingan, dan ekspor. |
| [sw.js](sw.js), [vendor/](vendor/) | Cache luring dan salinan lokal pustaka. Aplikasi memeriksa integritas [Chart.js 4.4.9](https://cdn.jsdelivr.net/npm/chart.js@4.4.9/dist/chart.umd.js) dari CDN dan memakai salinan lokal jika diperlukan. |

### Performa heatmap

Heatmap memakai kembali lapisan saat peta bergeser pada skala yang sama dan seluruh titik tetap terlihat. Saat zoom, aplikasi mengelompokkan poligon daratan untuk meringankan pekerjaan GPU dan menggabungkan masukan yang berdekatan. Lapisan kepadatan dapat memakai setengah resolusi selama gerakan. Setelah gerakan berhenti atau saat ekspor PNG, peta digambar pada resolusi penuh.

Dalam [uji terakhir](PERFORMANCE.md) dengan Edge dan Playwright pada simulasi layar 390 × 844, rasio piksel 2, dan 60 masukan per detik selama satu menit, **3.599 dari 3.600 respons** selesai dalam batas 16,67 ms.

| Interaksi | Respons dalam batas | Persentil ke-95 | Respons terlama |
| --- | ---: | ---: | ---: |
| Zoom | 1.800 dari 1.800 | 10,5 ms | 16,2 ms |
| Geser | 1.799 dari 1.800 | 10,5 ms | 50,0 ms |

Pengukuran mencatat waktu dari masukan hingga panggilan frame sesudah penggambaran. Pada satu respons geser yang terlambat, 49,5 ms dihabiskan untuk menunggu browser setelah menggambar. Hasil simulasi ini tidak menjamin 60 FPS pada setiap ponsel. [Laporan performa](PERFORMANCE.md) memuat rincian lonjakan 252,1 ms pada uji tanpa batas laju, pengujian ulang, dan perbandingan visual.

## Pengujian

Untuk pengembangan, pasang dependensi dari [package-lock.json](package-lock.json) dengan `npm.cmd ci`. Di macOS dan Linux, ganti `npm.cmd` dengan `npm`. Tes model dapat dijalankan tanpa server. Untuk tes antarmuka, jalankan server di port 4173 pada terminal pertama dan gunakan terminal kedua. Skrip browser memakai Playwright dengan Microsoft Edge yang terpasang di komputer.

| Perintah di PowerShell | Pemeriksaan |
| --- | --- |
| `npm.cmd test` | Integritas data, filter, statistik, geometri, kalender, dan ekspor. |
| `npm.cmd run test:ui` | Navigasi, tujuh mode peta, gestur sentuh, unduhan, dan tata letak di sembilan ukuran layar. |
| `node tests/flows.cjs` | Filter gabungan, pemilihan area, kamera, ekspor, dan tampilan cadangan tanpa WebGL. |
| `node tests/updates.cjs` | Pembaruan grafik, pemulihan saat frame tertunda, transisi ke peta, riwayat kamera, dan PNG saat zoom. |
| `node tests/offline.cjs` | Muat ulang tanpa jaringan dan ketersediaan aset lokal. |
| `npm.cmd run profile -- current` | Profil pemuatan dan interaksi aplikasi. |
| `node tests/map-performance.cjs map-current --paced` | Respons navigasi, zoom, dan geser di tiga ukuran layar. |
| `node tests/snap.cjs atlas:1440:810 atlas:390:844` | Tangkapan layar atlas di desktop dan ponsel. |

Untuk mengulang uji satu menit pada simulasi ponsel, jalankan perintah berikut di PowerShell.

```powershell
$env:MAP_STEPS = 1800
node tests/map-performance.cjs mobile-minute --mobile --paced
$env:MAP_STEPS = $null
```

Hasil per langkah tersimpan di `tests/output/mobile-minute/map.json`. Ganti label `mobile-minute` untuk mempertahankan hasil sebelumnya. Pada pengujian terakhir, seluruh 10 tes model lulus. Pemeriksaan browser mencakup sembilan ukuran layar, empat format data, gestur cubit dan geser, pemulihan resolusi penuh, serta akses luring. Piksel RGB pada 16 gambar pembanding akhir identik.

## Konfigurasi tim

Halaman **Tentang** menampilkan nama dan NIM anggota dari `project.team` di [js/config.js](js/config.js). Tautan GitHub diatur melalui `project.repository`.

```js
export const project = {
  repository: 'https://github.com/Sprougat/SeismoNusa',
  course: 'CAK4XBB3 · Data Visualization',
  faculty: 'Faculty of Informatics · Telkom University',
  team: [
    'Rafaldo Al Maqdis (2311102099)',
    "Ja'far Suryadi (2311102101)",
    'Naufal Zaki (2311102120)',
    'Amelia Azmi (2311102135)',
  ],
};
```

## Publikasi

Gunakan akar proyek yang memuat `index.html`. Sertakan `app.js`, `style.css`, `sw.js` serta folder `assets/`, `data/`, `js/`, dan `vendor/`. Semua rute menggunakan fragmen URL seperti `#/map?mode=heat` sehingga tautan langsung tidak memerlukan aturan pengalihan khusus.

| Tujuan | Pengaturan proyek |
| --- | --- |
| GitHub Pages | Pilih cabang yang memuat versi final dan folder akar `/ (root)` sebagai sumber situs. Jalur aset relatif mendukung subdirektori repositori. |
| Vercel | Gunakan preset **Other** dan direktori keluaran `.`. [vercel.json](vercel.json) menonaktifkan perintah instalasi dan build serta menetapkan tipe konten GeoJSON. [.vercelignore](.vercelignore) mengecualikan alat pengembangan, tes, arsip ZIP, dan duplikat sumber USGS. |

### Akses luring dan pemeliharaan

- Pada **kunjungan pertama** melalui HTTPS atau server lokal, service worker mengisi cache di latar setelah halaman awal tampil. Biarkan proses selesai sebelum memutus jaringan. Uji muat ulang Atlas dan Peta dalam keadaan luring.
- Bila **rilis baru** mengubah isi cache, naikkan `version` di [sw.js](sw.js) dan perbarui daftar `files` jika ada aset baru yang dibutuhkan aplikasi. Setelah rilis, periksa tautan langsung, grafik, dan unduhan GeoJSON.
- Jika **port lokal** 4173 digunakan, atur `$env:PORT = 4174` di PowerShell sebelum menjalankan server. Sesuaikan alamat di browser. Gunakan port 4173 untuk skrip pengujian yang memakai alamat tetap.
- Untuk membuat **paket sumber**, pasang dependensi pengembangan dan jalankan `node tools/package.cjs`. Skrip membuat `SeismoNusa-source.zip`, memeriksa isi arsip, dan memastikan kedua salinan data gempa identik. Paket tidak memuat `node_modules/`, cache pengolahan, atau hasil tes lokal.

### Regenerasi aset

Aset olahan sudah disertakan. Langkah berikut hanya diperlukan ketika memperbarui aset atau algoritme klasifikasi.

- Jalankan `npm.cmd run optimize` untuk membuat ulang indeks wilayah dan `assets/land.webp` dari data lokal, geometri daratan, dan `assets/relief.webp`. Jika klasifikasi berubah, sesuaikan juga nilai `algorithm` di [js/regions.js](js/regions.js).
- Untuk membangun kembali geometri dan pustaka, tempatkan GeoJSON Natural Earth Admin 1 di `tools/cache/admin.json` lalu jalankan `npm.cmd run prepareAssets`.
- [tools/terrain.cjs](tools/terrain.cjs) mengambil ubin elevasi yang dipakai [tools/relief.cjs](tools/relief.cjs). [tools/photos.cjs](tools/photos.cjs) menyiapkan foto wilayah. Skrip pengolahan aset tidak mengambil ulang katalog gempa.

## Aset dan kredit

Pustaka lokal meliputi Chart.js, Three.js, OrbitControls, fungsi Turf, ikon Lucide, dan fflate. Lihat [lisensi pihak ketiga](vendor/LICENSES.txt). Font Source Sans 3 dan IBM Plex Mono menggunakan SIL Open Font License.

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
