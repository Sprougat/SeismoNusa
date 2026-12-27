# SeismoNusa · Heatmap dan perpindahan ke Peta

## Pemeriksaan lonjakan pada heatmap ponsel

Pada uji sebelumnya tanpa batas laju, zoom di langkah ke-81 memakan **252,1 ms**. Rekaman awal hanya menyimpan selang antarframe. Saat pengujian diulang, alat penelusuran Edge merekam jeda serupa sebesar **233,5 ms**. Sebanyak 229,5 ms berlalu sebelum fungsi gambar dipanggil, 3,9 ms untuk mengirim perintah gambar ke kanvas dan 0,1 ms hingga callback pengukuran. Timer halaman yang seharusnya berjalan tiap 8 ms hanya berjalan sekali selama jeda. Tidak ada tugas JavaScript panjang yang tercatat saat itu. Browser terlambat menjalankan frame. Pemicu persis jeda awal 252,1 ms tidak bisa dipastikan dari data tersebut.

Jeda lain dapat diulang pada langkah ke-19. Saat itu rekaman menunjukkan pekerjaan rasterisasi GPU yang lama. Jeda tetap muncul saat lapisan panas ditiadakan, lalu hilang ketika isian daratan dibagi menjadi kelompok poligon yang lebih kecil. Semua titik garis pantai dan cincin dalam tiap poligon dipertahankan. Pengelompokan hanya berlaku pada isian daratan mode heatmap.

Aplikasi kini membatalkan permintaan frame yang tertinggal ketika masukan baru sudah dapat digambar. Pemulihan resolusi penuh dihitung dari saat peta benar-benar digambar. Titik pusat zoom mengikuti kamera terbaru meski beberapa masukan tiba dalam satu frame. Perhitungan intensitas memakai fungsi pencampuran yang sama sejak titik pertama tanpa mengubah bobot, urutan titik, ukuran atau warna.

### Hasil pengujian ulang

Pengujian memakai Playwright dan Edge 159.0.4402.78 tanpa jendela. Ukuran tampilan simulasi ponsel adalah 390 × 844 dengan rasio piksel 2. Peta memuat seluruh 2.106 kejadian. Waktu dihitung dari pemberian masukan hingga callback frame berikutnya yang mencakup penggambaran kanvas. Angka ini tidak mengukur kapan piksel benar-benar tampil di layar ponsel fisik.

| Pengukuran pada simulasi ponsel | Sebelum | Sesudah |
| --- | ---: | ---: |
| Respons zoom terlama dalam uji awal yang diulang, 180 langkah | 252,1 ms | 36,5 ms |
| Persentil ke-95 zoom pada uji tersebut | 6,2 ms | 5,4 ms |
| Persentil ke-95 geser pada uji tersebut | 8,8 ms | 7,6 ms |
| Median langkah zoom ke-19 dalam lima pengulangan | 27,4 ms | 4,4 ms |
| Persentil ke-95 dari 9.000 langkah zoom | 6,1 ms | 5,9 ms |
| Respons melebihi 16,67 ms dari 9.000 langkah zoom | 10 | 5 |
| Respons terlama dari 9.000 langkah zoom | 40,7 ms | 38,1 ms |
| Respons dalam batas 16,67 ms selama satu menit pada 60 masukan per detik | 3.600 dari 3.600 | 3.599 dari 3.600 |

Uji 180 langkah dimulai setelah perpindahan dari Ringkasan ke Peta. Pada versi baru, waktu terlama terjadi pada langkah pertama setelah tangkapan layar, dengan 6,7 ms untuk menggambar dan 29,6 ms untuk menunggu setelahnya. Respons geser terlama mencapai 30,0 ms. Perbandingan nilai maksimum dari satu putaran tidak menjamin lonjakan langka telah hilang.

Uji lima pengulangan membuka heatmap secara langsung dan mengirim 1.800 langkah zoom secepat browser memberikan frame pada setiap putaran. Lima respons yang melewati 16,67 ms pada versi baru semuanya terjadi tepat setelah tangkapan layar. Uji kontrol tanpa penggambaran peta juga menunjukkan jeda awal 32,9 ms. Seluruh sampel tetap dihitung. Tanpa tangkapan layar, uji terpisah sebanyak 1.800 langkah zoom dan 1.800 langkah geser tanpa batas laju menghasilkan respons terlama 12,2 ms untuk zoom dan 19,6 ms untuk geser.

Pada uji satu menit dengan 60 masukan per detik, persentil ke-95 gabungan membaik dari 10,8 ke 10,5 ms. Semua 1.800 langkah zoom selesai dalam 16,67 ms, dengan maksimum 16,2 ms. Saat menggeser, satu langkah memerlukan 50,0 ms dibanding maksimum 15,7 ms sebelum perubahan. Sebanyak 0,1 ms terpakai sebelum menggambar, 0,4 ms untuk menggambar dan 49,5 ms menunggu callback berikutnya. Hasilnya mendekati target, tetapi masih ada jeda sesekali. Pada uji yang lebih pendek di tiga ukuran layar, 1.079 dari 1.080 respons memenuhi batas, termasuk seluruh 360 respons ponsel. Satu zoom awal desktop mencapai 16,9 ms.

### Pemeriksaan fungsi dan visual

Tes otomatis menahan callback selama 252 ms sambil tetap mengizinkan masukan baru. Peta membatalkan callback lama, langsung memproses zoom baru dan memulihkan tampilan resolusi penuh. Ini menguji cara aplikasi pulih ketika browser masih menerima masukan. Aplikasi tidak dapat menjalankan JavaScript selama browser menghentikan eksekusinya.

Dalam perbandingan akhir, piksel RGB identik pada 16 gambar kanvas. Pengujian mencakup empat kombinasi kamera, filter dan peta dasar saat diam dan saat zoom, masing-masing di desktop dan simulasi ponsel. Satu perbandingan desktop sebelumnya menunjukkan selisih maksimum 1 dari 255 per kanal. Ekspor PNG saat zoom cocok dengan gambar resolusi penuh setelah peta berhenti. Gestur cubit dan geser diperiksa menggunakan emulasi sentuh Edge. Data USGS tidak berubah.

### Mengulang pengujian

Jalankan `npm.cmd start` di folder proyek. Buka terminal kedua untuk mengukur versi saat ini. Ganti label keluaran bila hasil lama ingin dipertahankan.

```powershell
node tests/map-performance.cjs mobile-check --mobile
node tests/map-performance.cjs all-paced --paced
$env:MAP_STEPS = 1800
node tests/map-performance.cjs mobile-minute --mobile --paced
node tests/map-performance.cjs mobile-stress --mobile --no-screenshot
foreach ($i in 1..5) { node tests/map-performance.cjs "zoom-$i" --mobile --direct-zoom }
$env:MAP_STEPS = $null
node tests/updates.cjs
node tests/browser.cjs
```

Berkas `tests/output/<label>/map.json` menyimpan setiap selang waktu. Untuk respons di atas 16,67 ms, `stalls` mencatat waktu sebelum mulai menggambar, waktu pengiriman perintah gambar sampai lapisan panas, dan sisa waktu sampai callback berikutnya. Uji cubit menggunakan input sentuh browser. Pengukuran berulang memakai roda gulir untuk zoom dan gerakan penunjuk untuk geser agar lintasannya sama pada setiap putaran.

---

## Arsip optimasi peta sebelumnya

Pengujian ini membandingkan versi sesudah optimasi pertama (`1ed2242`) dengan optimasi lanjutan. Perbandingan awal seluruh aplikasi ada di bagian berikutnya.

### Respons pada laju 60 masukan per detik

Dalam pengujian lokal, **1.078 dari 1.080 pembaruan** masuk batas waktu 16,67 ms. Dua pembaruan yang lebih lambat terjadi pada langkah zoom pertama di dua ukuran desktop. Geser peta memenuhi batas waktu di seluruh 540 langkah.

| Pengukuran | Sebelum | Sesudah |
| --- | ---: | ---: |
| Median waktu sampai kontrol peta aktif dari Ringkasan | 22,5 ms | 10,8 ms |
| Median waktu sampai frame kedua Peta | 31,6 ms | 17,7 ms |
| Median waktu sampai animasi transisi selesai | 346,8 ms | 165,9 ms |
| Median respons zoom heatmap | 9,1 ms | 8,5 ms |
| Median respons geser heatmap | 10,9 ms | 4,2 ms |
| Persentil ke-95 gabungan zoom dan geser | 14,4 ms | 10,7 ms |
| Persentil ke-99 gabungan zoom dan geser | 15,5 ms | 11,9 ms |
| Respons terlama | 61,5 ms | 22,0 ms |
| Pembaruan melebihi batas waktu | 4 dari 1.080 | 2 dari 1.080 |

| Layar simulasi | Zoom p95 | Geser p95 | Langkah di atas 16,67 ms |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 11,1 ms | 4,5 ms | 1 dari 360 |
| 1920 × 1080 | 11,4 ms | 4,5 ms | 1 dari 360 |
| 390 × 844, rasio piksel 2 | 10,7 ms | 10,6 ms | 0 dari 360 |

P95 berarti 95% sampel selesai dalam waktu yang tertera atau lebih cepat. Pengukuran memakai Playwright dan Edge 159.0.4402.78 tanpa jendela pada server lokal, dengan seluruh 2.106 kejadian. Tes memberi 180 langkah zoom dan 180 langkah geser per ukuran layar. Setiap langkah memicu satu penggambaran peta. Waktu dihitung dari pemberian masukan hingga panggilan frame setelah kanvas digambar. Angka ini mengukur respons browser dalam simulasi. Tampilan fisik monitor, GPU dan ponsel pengguna bisa berbeda.

Tes perpindahan memakai 18 klik melalui navigasi dan tombol Jelajahi pada pratinjau. Waktu aktif menandai pemasangan kontrol setelah kanvas digambar. Tes khusus memastikan peta dapat menerima zoom pada saat itu. Waktu animasi mencakup semua animasi antarmuka berdurasi terbatas. Kontrol dapat dipakai sebelum animasi berakhir.

### Uji beban tambahan

Pada tes terpisah dengan masukan secepat browser meminta frame, p95 turun dari 9,3 menjadi 6,3 ms. Tiga dari 1.080 langkah melampaui 16,67 ms, semuanya pada emulasi ponsel. Jeda paling panjang naik dari 52,8 ke 252,1 ms. Pengukuran ulang beserta hasil penelusuran jeda tersebut tersedia di bagian pertama laporan ini.

Dalam tes tambahan selama satu menit pada emulasi ponsel, seluruh 3.600 masukan pada laju 60 per detik selesai dalam batas waktu. Selama 30 detik zoom, p95 mencapai 10,2 ms dengan waktu terlama 11,6 ms. Selama 30 detik geser, p95 mencapai 11,1 ms dengan waktu terlama 15,7 ms. Jeda panjang pada uji tanpa batas laju tidak terulang dalam tes ini.

### Perubahan dan pemeriksaan

- Transisi dari Ringkasan sekarang menganimasikan kanvas peta secara langsung. Filter dan urutan titik dipakai kembali. Animasi halaman dan tombol aktif yang tumpang tindih disatukan, dan masukan pengguna dapat langsung menghentikan transisi.
- Heatmap melewati piksel transparan, menggunakan kembali posisi dan penampung piksel, serta memindahkan lapisan resolusi penuh bila semua titik masih terlihat pada tingkat zoom yang sama. Perubahan cepat digabungkan dalam satu frame. Posisi kamera bisa langsung dipakai untuk berbagi dan disimpan ke riwayat setelah gerakan berhenti atau sebelum berpindah halaman.
- Resolusi saat bergerak tidak dikurangi lagi. Penghitungan ulang saat zoom menggunakan skala gerak yang sama dengan versi awal. Saat berhenti atau mengekspor PNG, skala penuh selalu dipakai.
- Empat kondisi kamera, filter dan peta dasar diperiksa pada desktop dan emulasi ponsel. Pada kanvas resolusi penuh, seluruh piksel desktop identik dan selisih terbesar di ponsel adalah 7 dari 255 per kanal RGB. PNG yang diambil saat zoom sama persis dengan hasil setelah peta diam. Filter tahun dan kamera tetap tersimpan ketika berpindah halaman lalu kembali.
- Pengujian fungsi mencakup sepuluh tes model, tujuh mode peta, sembilan ukuran layar, ekspor, navigasi sentuh, akses luring serta perilaku cadangan saat WebGL atau CDN tidak tersedia.

### Cara mengulangi

Nyalakan server lewat `npm.cmd start`. Di terminal kedua jalankan perintah berikut dari folder proyek. Dua baris pertama memakai versi Git acuan, sehingga memerlukan riwayat repositori. Hapus variabel lingkungan tersebut sebelum mengukur versi saat ini.

```powershell
$env:MAP_BASELINE = '1ed2242'
node tests/map-performance.cjs map-60-before --paced
$env:MAP_BASELINE = $null
node tests/map-performance.cjs map-60-after --paced
node tests/map-performance.cjs map-after
$env:MAP_STEPS = 1800
node tests/map-performance.cjs map-mobile-minute --paced --mobile
$env:MAP_STEPS = $null
```

Hasil per langkah tersimpan di `tests/output/<label>/map.json`. Tes tanpa `--paced` juga menyimpan tangkapan layar. Ganti label bila ingin mempertahankan hasil terdahulu.

---

## Arsip optimasi pertama

Berikut ringkasan pengukuran terdahulu yang membandingkan kode `9c984ce` dan hasil optimasi pertama. Angka di bagian ini memakai skenario berbeda dari uji heatmap lanjutan. Gunakan tabel pertama untuk membandingkan perubahan terbaru.

| Median pada Edge lokal, 1440 × 900 | Awal | Setelah optimasi pertama |
| --- | ---: | ---: |
| Frame kedua atlas pada kunjungan pertama | 677 ms | 340 ms |
| Pembuka selesai | 3.362 ms | 1.797 ms |
| Frame kedua atlas pada muat ulang | 652 ms | 232 ms |
| Aset lokal kunjungan pertama, termasuk persiapan luring | 11,91 MB | 6,03 MB |
| Aset lokal saat muat ulang dengan cache terisi | 5,52 MB | 0 B |
| Filter tahun Ringkasan sampai animasi selesai | 687 ms | 191 ms |
| Filter tahun Analisis Waktu sampai animasi selesai | 703 ms | 204 ms |
| Respons pencarian tabel | 177 ms | 51 ms |
| Jeda antarframe saat zoom heatmap tanpa batas laju, 50 langkah | 18 ms | 10 ms |

Tes awal memakai tiga sesi baru beserta muat ulang, tujuh pergantian tahun per halaman dan enam kueri tabel. Ukuran unduhan dihitung dari isi berkas lokal untuk respons 200 di luar cache service worker, termasuk permintaan yang berulang. Perhitungan ini mengecualikan header, CDN dan kompresi produksi. Pengujian memakai salinan lokal Chart.js 4.4.9 yang sama. Hasil bergantung pada perangkat dan beban sistem.

Untuk mengulang pengujian aplikasi penuh, gunakan `npm.cmd run profile -- current` dan bandingkan dua direktori hasil lewat `node tests/compare-performance.cjs before current`. Hasil mentah di `tests/output/` bersifat lokal dan tidak ikut dalam arsip sumber.

